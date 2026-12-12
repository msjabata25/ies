import Button from '@/components/ui/Button';
import { HoverEffect } from '@/components/ui/card-hover-effect';
import { useEvents } from '@/lib/useEvents';
import { useI18n } from '@/i18n/context';

/* Local date as 'YYYY-MM-DD', comparable with event dates as plain strings. */
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* The two most relevant events: soonest upcoming first, topped up with the latest past ones. */
function pickPreview(events, t, pick) {
  const now = today();
  const upcoming = events.filter((e) => e.date >= now).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((e) => e.date < now).sort((a, b) => b.date.localeCompare(a.date));
  return [...upcoming.map((e) => ({ ...e, when: t('eventsPreview.next') })), ...past.map((e) => ({ ...e, when: t('eventsPreview.logged') }))]
    .slice(0, 2)
    .map((e) => ({
      title: pick(e, 'title'),
      // ⁦…⁩ isolates the date as LTR so it never reorders inside Arabic text
      description: `[${e.when} // ⁦${e.date}⁩] ${pick(e, 'description')}`,
      link: '/events',
    }));
}

export default function EventsPreview() {
  const { t, pick } = useI18n();
  const { events, status } = useEvents();
  const previewEvents = pickPreview(events, t, pick);

  return (
    <section className="w-full px-4 md:px-14 max-w-7xl mx-auto py-20 overflow-hidden">
      <div className="flex items-center gap-4 mb-8">
        <span aria-hidden="true" className="material-symbols-outlined text-primary text-3xl">terminal</span>
        <h2 className="section-title">
          {t('eventsPreview.title')}<span className="cursor-blink font-mono">_</span>
        </h2>
        <div className="h-px bg-accent/30 flex-grow ms-4"></div>
      </div>

      <div className="relative">
        {status === 'loading' ? (
          <p role="status" className="font-mono text-[14px] text-muted animate-pulse py-10">{t('events.loading')}</p>
        ) : (
          <HoverEffect items={previewEvents} />
        )}

        <div className="relative -mt-8 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-r rtl:bg-gradient-to-l from-transparent via-surface/60 to-surface z-10"></div>
          <div className="absolute inset-0 backdrop-blur-[2px] z-10 flex items-center justify-center">
            <Button to="/events" className="pointer-events-auto max-w-[calc(100%-2rem)] bg-surface">
              {t('eventsPreview.cta')}
            </Button>
          </div>
          <div aria-hidden="true" inert className="opacity-30 filter blur-[4px]">
            <HoverEffect items={[{
              title: t('eventsPreview.classifiedTitle'),
              description: t('eventsPreview.classified'),
              link: '/events',
            }]} />
          </div>
        </div>
      </div>
    </section>
  );
}
