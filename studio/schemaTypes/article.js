import { defineArrayMember, defineField, defineType } from 'sanity';

/*
 * A research paper or an article by the chapter, shown on the site's
 * /publications page. Keep the kinds in step with ARTICLE_KINDS in the site's
 * src/data/articles.js, and the fields in step with the queries and mapping in
 * src/lib/sanity.js.
 *
 * The body is rich text: pasting from Word, Google Docs or a web page keeps
 * headings, bold and italic, lists, links and quotes. Pictures and code are
 * added with the + button in the body's toolbar (pasted pictures can't come
 * along, because they live on the other site).
 */

const LINK_SCHEMES = ['http', 'https', 'mailto'];

/* A page of this site, like /events. "//x" or "/\\x" would be read as another site's address, as on the website. */
const SITE_PATH = /^\/(?![/\\\s])/;

const hasText = (value) => typeof value === 'string' && value.trim() !== '';

/** Whether a body entry would show anything on the website. */
function showsSomething(item) {
  if (item?._type === 'block') return (item.children ?? []).some((c) => hasText(c?.text));
  if (item?._type === 'image') return Boolean(item.asset);
  if (item?._type === 'code') return hasText(item.code);
  return false;
}

/** A code snippet, kept as plain text so the website can show it exactly as written. */
export const codeBlock = defineType({
  name: 'code',
  title: 'Code',
  type: 'object',
  fields: [
    defineField({
      name: 'language',
      title: 'Language',
      type: 'string',
      description: 'Optional. Shown above the code, for example Python, C or MATLAB.',
      validation: (rule) => rule.max(30),
    }),
    defineField({
      name: 'code',
      title: 'Code',
      type: 'text',
      rows: 12,
      description: 'Paste the code here. Spacing and line breaks are kept as they are.',
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { language: 'language', code: 'code' },
    prepare: ({ language, code }) => ({
      title: (code ?? '').split('\n').find((line) => line.trim()) ?? 'Empty code block',
      subtitle: language ? `Code · ${language}` : 'Code',
    }),
  },
});

export const article = defineType({
  name: 'article',
  title: 'Research & articles',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required().max(160),
    }),
    defineField({
      name: 'slug',
      title: 'Web address',
      type: 'slug',
      description: 'The end of this article\'s link on the website (/publications/this-part). Press Generate to make it from the title. Changing it later breaks links people already shared.',
      options: { source: 'title', maxLength: 80 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'kind',
      title: 'Type',
      type: 'string',
      options: {
        list: [
          { title: 'Research', value: 'research' },
          { title: 'Article', value: 'article' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'article',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'language',
      title: 'Written in',
      type: 'string',
      description: 'So Arabic text reads right to left on the website.',
      options: {
        list: [
          { title: 'English', value: 'en' },
          { title: 'Arabic', value: 'ar' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'en',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'authors',
      title: 'Authors',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'string',
          validation: (rule) => rule.custom((name) => (hasText(name) ? true : 'Write a name, or remove this empty entry')),
        }),
      ],
      description: 'One name per entry, in the order they should appear.',
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'date',
      title: 'Date',
      type: 'date',
      description: 'When it was written or published. The newest shows first on the website.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'summary',
      title: 'Summary',
      type: 'text',
      rows: 3,
      description: 'Two or three sentences (or the abstract\'s first lines). Shown on the list page and under the title.',
      validation: (rule) => rule.required().max(400),
    }),
    defineField({
      name: 'coverImage',
      title: 'Cover image',
      type: 'image',
      description: 'Optional. Shown on the list page and at the top of the article, cropped to a wide 16:9 shape. Use the crop tool to pick the part that matters.',
      options: { hotspot: true },
    }),
    defineField({
      name: 'body',
      title: 'Text',
      type: 'array',
      description: 'Paste the article here. Use the + button for pictures and code. For a paper you only have as a PDF, you can leave this empty and upload the PDF below.',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Heading', value: 'h2' },
            { title: 'Subheading', value: 'h3' },
            { title: 'Small heading', value: 'h4' },
            { title: 'Quote', value: 'blockquote' },
          ],
          lists: [
            { title: 'Bullets', value: 'bullet' },
            { title: 'Numbers', value: 'number' },
          ],
          marks: {
            decorators: [
              { title: 'Bold', value: 'strong' },
              { title: 'Italic', value: 'em' },
              { title: 'Underline', value: 'underline' },
              { title: 'Strike', value: 'strike-through' },
              { title: 'Code', value: 'code' },
            ],
            annotations: [
              defineArrayMember({
                name: 'link',
                title: 'Link',
                type: 'object',
                fields: [
                  defineField({
                    name: 'href',
                    title: 'Address',
                    type: 'url',
                    description: 'A web address, an email (mailto:name@example.com), or a page of this site such as /events.',
                    validation: (rule) =>
                      rule
                        .required()
                        .uri({ scheme: LINK_SCHEMES, allowRelative: true })
                        .custom((href) =>
                          !href || /^[a-z][a-z0-9+.-]*:/i.test(href) || href === '/' || SITE_PATH.test(href)
                            ? true
                            : 'Other sites need https:// (or mailto:). Pages of this site start with one /, for example /events'
                        ),
                  }),
                ],
              }),
            ],
          },
        }),
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              title: 'Description for screen readers',
              type: 'string',
              description: 'What the picture shows, in a few words. Leave empty if it is only decoration.',
            }),
            defineField({
              name: 'caption',
              title: 'Caption',
              type: 'string',
              description: 'Optional. Shown under the picture, for example "Figure 2: Motor speed response".',
            }),
          ],
        }),
        defineArrayMember({ type: 'code' }),
      ],
      validation: (rule) =>
        rule.custom((body, { document }) =>
          (Array.isArray(body) && body.some(showsSomething)) || document?.pdf?.asset || hasText(document?.externalUrl)
            ? true
            : 'Paste the text, or add a PDF or a link below'
        ),
    }),
    defineField({
      name: 'pdf',
      title: 'PDF',
      type: 'file',
      description: 'Optional. The full paper as a PDF. Visitors get a download button.',
      options: { accept: 'application/pdf' },
    }),
    defineField({
      name: 'externalUrl',
      title: 'Link to the paper elsewhere',
      type: 'url',
      description: 'Optional. For example its IEEE Xplore page or DOI link.',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
  ],
  orderings: [
    { title: 'Date, newest first', name: 'dateDesc', by: [{ field: 'date', direction: 'desc' }] },
  ],
  preview: {
    select: { title: 'title', date: 'date', kind: 'kind', author: 'authors.0', media: 'coverImage' },
    prepare: ({ title, date, kind, author, media }) => ({
      title,
      subtitle: [kind === 'research' ? 'Research' : 'Article', author, date].filter(Boolean).join(' · '),
      media,
    }),
  },
});
