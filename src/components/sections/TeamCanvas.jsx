import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { initialsOf } from '@/data/team';
import { useTeam } from '@/lib/useTeam';
import { useI18n } from '@/i18n/context';
import { AnimatePresence, motion } from 'motion/react';
import StaticGrid from './StaticGrid';

const BUBBLE_SIZE = 88;

const COMMITTEE_COLORS = {
  Board: 'var(--color-primary)',
  Scientific: 'var(--color-accent)',
  Media: 'var(--color-media)',
  Web: 'var(--color-web)',
};
/*
 * Committees added in the sheet take these in turn: their own tokens, not the status colours,
 * so a committee never reads as an error or a state. Past the fourth, the colours repeat
 * at a lighter tint so neighbours still differ.
 */
const EXTRA_COLORS = ['var(--color-committee-5)', 'var(--color-committee-6)', 'var(--color-committee-7)', 'var(--color-committee-8)'];

/* Own keys only, so a sheet committee called "constructor" or "toString" isn't read as one of the four */
const builtInColor = (id) => (Object.hasOwn(COMMITTEE_COLORS, id) ? COMMITTEE_COLORS[id] : undefined);

function committeeColor(committee, committees = []) {
  if (builtInColor(committee)) return builtInColor(committee);
  const extras = committees.filter((c) => !builtInColor(c.id));
  const i = extras.findIndex((c) => c.id === committee);
  if (i < 0) return 'var(--color-primary)';
  const base = EXTRA_COLORS[i % EXTRA_COLORS.length];
  const round = Math.floor(i / EXTRA_COLORS.length);
  return round === 0 ? base : `color-mix(in oklab, ${base} ${Math.max(40, 100 - round * 30)}%, var(--color-fg))`;
}

/* Label for a committee: the sheet's own label, then the i18n string, then the id itself. */
function useCommitteeLabel(committees) {
  const { t, pick } = useI18n();
  return (id) => {
    const c = committees.find((x) => x.id === id);
    const fromData = c && pick(c, 'name');
    if (fromData) return fromData;
    const key = `team.committees.${id}`;
    const fromI18n = t(key);
    return fromI18n === key ? id : fromI18n;
  };
}

/* Committee colours are CSS variables, so they flip with the theme on their own; this fades one to an alpha */
const fade = (color, pct) => `color-mix(in oklab, ${color} ${pct}%, transparent)`;

function BubbleCircle({
  member,
  size,
  className,
  committees,
}) {
  const [imgError, setImgError] = useState(false);
  const color = committeeColor(member.committee, committees);
  const { pick } = useI18n();
  const name = pick(member, 'name');
  const initials = initialsOf(name);

  if (member.photo && !imgError) {
    return (
      <div
        className={`rounded-full overflow-hidden flex-shrink-0 ${className ?? ''}`}
        style={{ width: size, height: size, border: `2px solid ${fade(color, 38)}` }}
      >
        <img
          src={member.photo}
          alt={name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`rounded-full flex items-center justify-center flex-shrink-0 ${className ?? ''}`}
      style={{
        width: size,
        height: size,
        border: `2px solid ${fade(color, 38)}`,
        backgroundColor: 'var(--color-panel)',
      }}
    >
      <span className="font-mono font-bold" style={{ color, fontSize: size * 0.22 }}>
        {initials}
      </span>
    </div>
  );
}

function Bubble({ member, left, top, index, onClick, committees }) {
  const { pick } = useI18n();
  return (
    <motion.button
      type="button"
      layoutId={`team-bubble-${member.id}`}
      data-member-id={member.id}
      aria-label={`${pick(member, 'name')}, ${pick(member, 'role')}`}
      className="absolute cursor-pointer p-0 border-0 bg-transparent block"
      style={{ left, top, width: BUBBLE_SIZE, height: BUBBLE_SIZE }}
      onClick={onClick}
      exit={{ scale: 0, opacity: 0 }}
      whileHover={{ scale: 1.08 }}
    >
      {/* the idle float lives on an inner element so it never competes with the exit / layout animations */}
      <motion.span
        className="block"
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: index * 0.15 }}
      >
        <BubbleCircle member={member} size={BUBBLE_SIZE} committees={committees} />
      </motion.span>
    </motion.button>
  );
}

function separatePositions(positions, minDist, iterations) {
  const result = positions.map((p) => ({ ...p }));
  const minDistSq = minDist * minDist;

  for (let iter = 0; iter < iterations; iter++) {
    let moved = false;
    for (let i = 0; i < result.length; i++) {
      for (let j = i + 1; j < result.length; j++) {
        const dx = result[i].left - result[j].left;
        const dy = result[i].top - result[j].top;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDistSq && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const overlap = minDist - dist;
          const nx = dx / dist;
          const ny = dy / dist;
          result[i].left += nx * overlap * 0.5;
          result[i].top += ny * overlap * 0.5;
          result[j].left -= nx * overlap * 0.5;
          result[j].top -= ny * overlap * 0.5;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return result;
}

export default function TeamCanvas() {
  const { t, pick } = useI18n();
  const { members: team, committees, status } = useTeam();
  const committeeLabel = useCommitteeLabel(committees);
  const [chosenFilter, setActiveFilter] = useState('All');
  /* a filter for a committee that is no longer in the sheet falls back to All */
  const activeFilter = chosenFilter === 'All' || committees.some((c) => c.id === chosenFilter) ? chosenFilter : 'All';
  const filters = useMemo(() => ['All', ...committees.map((c) => c.id)], [committees]);
  const [expandedId, setExpandedId] = useState(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerElRef = useRef(null);
  const closeButtonRef = useRef(null);
  const lastOpenedIdRef = useRef(null);
  const containerRefCallback = useCallback((el) => {
    containerElRef.current = el;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      setContainerWidth(entries[0].contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const layout = useMemo(() => {
    const narrow = containerWidth < 640;
    const cols = narrow ? 3 : containerWidth < 1024 ? 4 : 5;
    const spacing = Math.min((containerWidth - 40) / cols, BUBBLE_SIZE * 1.8);
    /* On phones the 0.85 row pitch is below the bubble diameter, so rows would overlap */
    const rowPitch = narrow ? BUBBLE_SIZE + 16 : spacing * 0.85;
    return { narrow, cols, spacing, rowPitch };
  }, [containerWidth]);

  /* Only the members the filter keeps are laid out, so the canvas shrinks to fit them. */
  const visibleMembers = useMemo(
    () => (activeFilter === 'All' ? team : team.filter((m) => m.committee === activeFilter)),
    [activeFilter, team],
  );

  const bubblePositions = useMemo(() => {
    if (containerWidth === 0) return [];
    const { narrow, cols, spacing, rowPitch } = layout;
    const scatterScale = narrow ? 0.25 : 1;
    const n = visibleMembers.length;

    const raw = visibleMembers.map((m, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      /* a short last row is centred rather than left-aligned */
      const inRow = Math.min(cols, n - row * cols);
      const startX = (containerWidth - spacing * inRow) / 2;
      const left = startX + col * spacing + (m.scatter?.tx ?? 0) * scatterScale;
      const top = row * rowPitch + (m.scatter?.ty ?? 0) * scatterScale + 40;
      return { left, top };
    });

    return separatePositions(raw, BUBBLE_SIZE + 8, 30);
  }, [containerWidth, layout, visibleMembers]);

  const expandedMember = useMemo(() => {
    if (!expandedId) return null;
    return team.find((m) => m.id === expandedId) ?? null;
  }, [expandedId, team]);

  const handleExpand = useCallback((id) => {
    lastOpenedIdRef.current = id;
    setExpandedId(id);
  }, []);

  const handleCollapse = useCallback(() => {
    setExpandedId(null);
  }, []);

  const handleFilterChange = useCallback((value) => {
    setActiveFilter(value);
    setExpandedId(null);
  }, []);

  /* Modal: Escape closes, focus moves in and returns to the bubble, page scroll is locked. */
  const modalOpen = Boolean(expandedMember);
  useEffect(() => {
    if (!modalOpen) return;
    const html = document.documentElement;
    const prev = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
    html.style.scrollbarGutter = 'stable'; // keep the layout from jumping when the scrollbar goes
    html.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setExpandedId(null);
      } else if (e.key === 'Tab') {
        e.preventDefault(); // the close button is the only focusable control in the dialog
        closeButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      html.style.overflow = prev.overflow;
      html.style.scrollbarGutter = prev.gutter;
      /* the bubble remounts as the dialog closes, so look it up by id rather than keep a stale node */
      const id = lastOpenedIdRef.current;
      requestAnimationFrame(() => {
        containerElRef.current?.querySelector(`[data-member-id="${id}"]`)?.focus({ preventScroll: true });
      });
    };
  }, [modalOpen]);

  const canvasHeight = useMemo(() => {
    if (containerWidth === 0) return 600;
    const { cols, rowPitch } = layout;
    const rows = Math.max(1, Math.ceil(visibleMembers.length / cols));
    /* last bubble row (incl. ~35px scatter and the 5px float) + a little breathing room */
    return 40 + (rows - 1) * rowPitch + BUBBLE_SIZE + 35 + 16;
  }, [containerWidth, layout, visibleMembers]);

  if (status === 'loading') {
    return (
      <p role="status" className="font-mono text-[14px] text-muted py-16 text-center animate-pulse">
        {t('team.loading')}
      </p>
    );
  }

  if (team.length === 0) {
    return (
      <p role="status" className="font-mono text-[14px] text-muted py-16 text-center">
        {t('team.empty')}
      </p>
    );
  }

  return (
    <div>
      <div role="group" aria-label={t('team.title')} className="mb-6 flex flex-wrap gap-2">
        {filters.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={activeFilter === c}
            onClick={() => handleFilterChange(c)}
            className={`pill ${activeFilter === c ? 'pill-active' : ''}`}
          >
            {c === 'All' ? t('team.committees.All') : committeeLabel(c)}
          </button>
        ))}
      </div>

    <motion.div
      ref={containerRefCallback}
      className="relative w-full overflow-hidden"
      initial={false}
      animate={{ height: canvasHeight }}
      transition={{ duration: 0.4, ease: 'easeInOut' }}
    >
      <div className="absolute inset-0 z-0">
        <StaticGrid />
      </div>

      <div className="absolute inset-0 z-[1]">
        {bubblePositions.length > 0 && team.map((member) => {
          const vi = visibleMembers.indexOf(member);
          const pos = bubblePositions[vi];
          return (
            <AnimatePresence key={member.id}>
              {vi >= 0 && pos && expandedId !== member.id && (
                <Bubble
                  member={member}
                  left={pos.left}
                  top={pos.top}
                  index={vi}
                  onClick={() => handleExpand(member.id)}
                  committees={committees}
                />
              )}
            </AnimatePresence>
          );
        })}
      </div>

      <AnimatePresence>
        {expandedMember && (
          <motion.div
            key="backdrop"
            data-lenis-prevent
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleCollapse}
          >
            <motion.div
              layoutId={`team-bubble-${expandedMember.id}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="team-modal-title"
              className="bg-card border border-primary/30 p-6 w-full max-w-md mx-4 rounded-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-start mb-4">
                <span className="font-mono text-[11px] text-accent">
                  {committeeLabel(expandedMember.committee)} &mdash; {pick(expandedMember, 'role')}
                </span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={handleCollapse}
                  aria-label={t('team.close')}
                  className="text-body hover:text-primary transition-colors font-mono text-[16px] leading-none"
                >
                  ✕
                </button>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <BubbleCircle member={expandedMember} size={64} committees={committees} />
                <div>
                  <h3 id="team-modal-title" className="font-display text-[22px] text-primary tracking-wider">
                    {pick(expandedMember, 'name')}
                  </h3>
                  <p className="font-mono text-[13px] text-body mt-1">
                    {pick(expandedMember, 'role')}
                  </p>
                  <span
                    className="inline-block font-mono text-[10px] mt-1 px-2 py-0.5 border"
                    style={{
                      color: committeeColor(expandedMember.committee, committees),
                      borderColor: fade(committeeColor(expandedMember.committee, committees), 25),
                    }}
                  >
                    {committeeLabel(expandedMember.committee)}
                  </span>
                </div>
              </div>

              <p className="font-mono text-[13px] text-body leading-[170%]">
                {pick(expandedMember, 'bio')}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
    </div>
  );
}
