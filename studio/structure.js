/** Studio's left-hand menu: Events, then the one "Home stats" document. */
export const structure = (S) =>
  S.list()
    .title('Website content')
    .items([
      S.documentTypeListItem('event').title('Events'),
      S.listItem()
        .title('Home stats')
        .id('homeStats')
        .child(S.document().schemaType('homeStats').documentId('homeStats').title('Home stats')),
    ]);
