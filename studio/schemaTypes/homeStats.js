import { defineField, defineType } from 'sanity';

/* The numbers in the home page's scrolling stats bar. Matches STAT_KEYS in the site's src/data/stats.js. */
const stat = (name, title) =>
  defineField({
    name,
    title,
    type: 'number',
    description: 'Leave empty to keep the number built into the site.',
    validation: (rule) => rule.integer().min(0),
  });

export const homeStats = defineType({
  name: 'homeStats',
  title: 'Home stats',
  type: 'document',
  fields: [
    stat('members', 'Members recruited'),
    stat('events', 'Events held'),
    stat('workshops', 'Workshops run'),
    stat('projects', 'Projects launched'),
    stat('hackathonHours', 'Hackathon hours'),
    stat('speakers', 'Guest speakers'),
  ],
  preview: { prepare: () => ({ title: 'Home stats' }) },
});
