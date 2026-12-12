/** Studio's left-hand menu: Events, Research & articles, then the one "Home stats" document. */
export const structure = (S) =>
  S.list()
    .title('Website content')
    .items([
      S.documentTypeListItem('event').title('Events'),
      S.documentTypeListItem('article').title('Research & articles'),
      S.listItem()
        .title('Home stats')
        .id('homeStats')
        .child(S.document().schemaType('homeStats').documentId('homeStats').title('Home stats')),
    ]);
