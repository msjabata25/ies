# IES JUST Student Chapter — Website

Website for the IEEE Industrial Electronics Society student chapter at Jordan University of Science and Technology.

Built with **React + Vite** (JavaScript), **Tailwind CSS v4**, **React Router**, and GSAP / Lenis / Motion / three.js for animation.

## Getting started

```bash
npm install
npm run dev       # dev server at http://localhost:5173
npm run build     # production build into dist/
npm run preview   # serve the production build locally
npm run lint
```

## Project structure

```
index.html              page title, meta description, Google Fonts
public/                 static files served as-is (logo, favicon, 3D model, team photos)
src/
  main.jsx              entry point
  App.jsx               routes: /, /about, /events, /team
  index.css             Tailwind + global styles and theme colors/fonts
  pages/                one component per route
  components/
    Layout.jsx          navbar + footer + smooth scrolling around every page
    sections/           big page sections (Hero, Join, TeamCanvas, ...)
    ui/                 small reusable animated components
  data/
    events.js           event list — edit this to add/change events
    team.js             built-in team list (fallback when the team sheet isn't connected)
  lib/utils.js          cn() helper for merging Tailwind classes
  lib/csv.js            small CSV parser for the Google Sheet tabs
  lib/teamSheet.js      reads the team (members and committees) from the Google Sheet
  lib/useTeam.js        hook every team component uses (sheet, cache, fallback)
```

Imports can use `@/` as a shortcut for `src/` (e.g. `import { cn } from '@/lib/utils'`).

## Updating the team

The team page reads members and committees from a Google Sheet in the browser, so
changes there show up within a few minutes without a deploy. The sheet's
"How to edit" tab explains it for editors.

The sheet's Members and Committees tabs are published to the web as CSV, and
their links are set in `src/lib/teamSheet.js`. To point a build at another
sheet, set `VITE_TEAM_MEMBERS_CSV` and `VITE_TEAM_COMMITTEES_CSV` (in Netlify or
`.env.local`); set `VITE_TEAM_MEMBERS_CSV` to an empty value to turn the sheet
off and use `src/data/team.js`.

If the sheet can't be loaded, the site shows the last copy the visitor's browser
saw, or else `src/data/team.js`.

## Adding a page

1. Create `src/pages/MyPage.jsx`.
2. Add a route for it in `src/App.jsx`.
3. Add a link in `navLinks` in `src/components/Navbar.jsx` (and the footer if wanted).

Use `<Link to="/my-page">` from `react-router-dom` for internal links, not `<a href>`, so the page doesn't fully reload.

## Deploying

This is a single-page app: the server must send `index.html` for every path (so `/about` works on refresh). Most hosts need a one-line rewrite rule for that — add it when a host is chosen.
