import { defineField, defineType } from 'sanity';

/*
 * Matches the event shape in the site's src/data/events.js. Keep the type list
 * in step with EVENT_TYPES there: the website ignores events of any other type.
 * There is no status field on purpose: the site works out Upcoming / Active /
 * Past from the dates.
 */
export const event = defineType({
  name: 'event',
  title: 'Event',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      description: 'The site\'s style is short and terminal-like, for example PCB_DESIGN_WORKSHOP.',
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: 'titleAr',
      title: 'Title (Arabic)',
      type: 'string',
      description: 'Optional. Casual Jordanian Arabic. Empty means the English title shows.',
      validation: (rule) => rule.max(60),
    }),
    defineField({
      name: 'date',
      title: 'Date',
      type: 'date',
      description: 'The day it starts.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'endDate',
      title: 'End date',
      type: 'date',
      description: 'Only for events that run over several days.',
      validation: (rule) =>
        rule.custom((endDate, { document }) =>
          !endDate || !document?.date || endDate >= document.date ? true : 'The end date is before the start date'
        ),
    }),
    defineField({
      name: 'type',
      title: 'Type',
      type: 'string',
      options: {
        list: ['Workshop', 'Seminar', 'Hackathon', 'Expo'],
        layout: 'radio',
        direction: 'horizontal',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 3,
      description: 'One or two short sentences.',
      validation: (rule) => rule.required().max(280),
    }),
    defineField({
      name: 'descriptionAr',
      title: 'Description (Arabic)',
      type: 'text',
      rows: 3,
      description: 'Optional. Empty means the English description shows.',
      validation: (rule) => rule.max(280),
    }),
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      description: 'Optional. Shown at the top of the event card, cropped to a wide 16:9 shape, so a landscape photo works best. Use the crop tool to pick the part that matters.',
      options: { hotspot: true },
    }),
  ],
  orderings: [
    { title: 'Date, newest first', name: 'dateDesc', by: [{ field: 'date', direction: 'desc' }] },
  ],
  preview: {
    select: { title: 'title', date: 'date', type: 'type', media: 'image' },
    prepare: ({ title, date, type, media }) => ({ title, subtitle: [date, type].filter(Boolean).join(' · '), media }),
  },
});
