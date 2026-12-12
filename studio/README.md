# IES JUST — Sanity Studio

The editing app where chapter members add, change and remove **events**,
**research & articles** and the **home page stats**. What they publish shows on the website within a minute or
so, with no code change and no Netlify deploy (so it costs no Netlify credits).
The team page is not here: it still comes from the team Google Sheet.

## One-time setup (webmaster)

1. Sign in at https://www.sanity.io/manage with the chapter's shared email
   (not a personal one, so the project outlives any one webmaster) and create a
   project on the Free plan. Keep the dataset name `production` and leave it public.
2. In the project's **API → CORS origins**, add the site's address (for example
   `https://your-site.netlify.app`) and `http://localhost:5173` for local work.
   Leave "Allow credentials" off.
3. Deploy the Studio (needs Node.js 22.21 or newer):

   First set the project id for this terminal window:

   ```bash
   export SANITY_STUDIO_PROJECT_ID=<project id>      # macOS / Linux
   $env:SANITY_STUDIO_PROJECT_ID = "<project id>"    # Windows PowerShell
   ```

   Then:

   ```bash
   cd studio
   npm install
   npx sanity login
   npm run deploy
   ```

   Pick a hostname when asked; editors then use `https://<hostname>.sanity.studio`.
   On Windows, if PowerShell says running scripts is disabled, use `npm.cmd` and
   `npx.cmd`, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.
4. Copy the site's current events and stats into Sanity, so nothing disappears
   when the site switches over:

   ```bash
   node scripts/seed.mjs
   npx sanity dataset import seed.ndjson --dataset production
   ```

5. In Netlify, add the environment variable `VITE_SANITY_PROJECT_ID` with the
   project id (and `VITE_SANITY_DATASET` only if you didn't use `production`),
   then trigger one deploy. That's the last deploy content needs. From then on
   the site shows the events that are published in Sanity, and only those.
6. Invite editors from the project's **Members** page. The Free plan has 20 seats
   and two roles: **Administrator** and **Viewer**. Editors need Administrator,
   which also lets them invite people and change project settings, so only
   invite people you trust with that.

If Sanity can't be reached, visitors see the last copy their browser loaded, or
else the built-in lists in `src/data/`. To switch Sanity off, remove
`VITE_SANITY_PROJECT_ID` in Netlify and deploy once.

## For editors

- **Events**: click **+**, fill in the title, date, type and description, add the
  Arabic versions if you have them, then **Publish**. Upcoming / Active / Past is
  worked out from the dates, so there's nothing to update when an event ends.
  To remove an event, open it and choose **Delete**.
- **Research & articles**: click **+** and fill in:
  - **Title**, then press **Generate** next to **Web address**. That makes the
    article's link, `/publications/<web address>`, which you can share once it's
    published. Changing it later breaks links people already shared.
  - **Type** (Research or Article), **Written in** (English or Arabic, so Arabic
    reads right to left), **Authors** (one name per entry), **Date** and a short
    **Summary**.
  - **Cover image** (optional): shown on the list and at the top of the article,
    cut to a wide 16:9 shape.
  - **Text**: copy the article from Word, Google Docs or a web page and paste it
    in. Headings, bold and italic, lists, links and quotes come along. Pictures
    don't (they live in the original file), so add each one with the **+** button
    in the text's toolbar, with a short description and an optional caption. Use
    **+ → Code** for code, so its spacing stays exact.
  - **PDF** (optional): the full paper; visitors get an **Open PDF** button. For a
    paper you only have as a PDF, the Text can stay empty.
  - **Link to the paper elsewhere** (optional): its IEEE Xplore or DOI page.

  Then **Publish**. To take one down, open it and choose **Unpublish** (keeps it
  in the Studio) or **Delete**.
- **Home stats**: change a number and **Publish**. An empty box keeps the number
  built into the site.
- Nothing shows on the website until you press **Publish**.

## Changing the fields

The schemas are in `schemaTypes/`. If you change a field, also change the query
and the mapping in the site's `src/lib/sanity.js`, and keep the event types in
`schemaTypes/event.js` the same as `EVENT_TYPES` in `src/data/events.js`.
Changing the Studio needs `npm run deploy` here, not a Netlify deploy.
