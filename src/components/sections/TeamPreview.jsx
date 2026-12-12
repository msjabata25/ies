import Button from '@/components/ui/Button';
import { AnimatedTooltip } from '@/components/ui/animated-tooltip';
import { initialsOf } from '@/data/team';
import { useI18n } from '@/i18n/context';
import { useTeam } from '@/lib/useTeam';

/* Board members lead the preview; fill up to six with the rest of the team. */
function leadersOf(team) {
  return [...team.filter((m) => m.committee === 'Board'), ...team.filter((m) => m.committee !== 'Board')].slice(0, 6);
}

export default function TeamPreview() {
  const { t, pick } = useI18n();
  const { members, status } = useTeam();
  const items = leadersOf(members).map((m) => ({
    id: m.id,
    name: pick(m, 'name'),
    designation: pick(m, 'role'),
    initials: initialsOf(pick(m, 'name')),
    image: m.photo ?? '',
  }));

  return (
    <section className="w-full px-4 md:px-14 max-w-7xl mx-auto py-20 overflow-visible">
      <div className="flex items-center gap-4 mb-8">
        <span aria-hidden="true" className="material-symbols-outlined text-primary text-3xl">group</span>
        <h2 className="section-title">
          {t('teamPreview.title')}<span className="cursor-blink font-mono">_</span>
        </h2>
        <div className="h-px bg-accent/30 flex-grow ms-4"></div>
      </div>

      {/* min height keeps the button from jumping while the team loads */}
      <div className="flex justify-center items-center mb-12 min-h-14">
        {status === 'loading' ? (
          <p role="status" className="font-mono text-[14px] text-muted animate-pulse">{t('team.loading')}</p>
        ) : (
          <AnimatedTooltip items={items} />
        )}
      </div>

      <div className="text-center">
        <Button to="/team" variant="secondary" className="max-w-full">
          {t('teamPreview.cta')}
        </Button>
      </div>
    </section>
  );
}
