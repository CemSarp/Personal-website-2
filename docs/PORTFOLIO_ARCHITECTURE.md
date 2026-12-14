# Portfolio Architecture and Content Admin

## Application Map

This map starts at GitHub commit `b24ae17`. `index.html` loads `src/main.jsx`, which mounts the React Router app and imports the global styles. Vite emits the production site into `dist/`.

| Route | Owns | Reads or calls |
| --- | --- | --- |
| `/` and `/about` | Introduction, biography, CV links | Page-local copy and public CV assets |
| `/projects` | Project catalogue | `src/content/projects/` |
| `/experience` | Internship timeline | `src/content/experiences/` |
| `/contact` | Validated message form | Formspree from the browser |
| `/admin/` | Decap editor | GitHub API using the access token from `/api/auth` and `/api/callback` |

The local chatbot loads the portfolio collections, education, skills, coursework, and FAQ data. Its flow is exact-fact lookup, keyword retrieval, then answer formatting. Education copy in Home, About, and the chatbot can currently drift. The Vercel rewrite serves the React shell for all unmatched paths.

`src/main.jsx` mounts React Router and `src/App.jsx` provides the shared navigation, footer, analytics, visual grid, and chatbot. The public routes are Home, About, Experience, Projects, and Contact. Vercel serves the Vite build and preserves client-side routes with the rewrite in `vercel.json`.

Projects and Experience are the editable portfolio boundary. Their JSON files live under `src/content/projects/` and `src/content/experiences/`; `src/content/index.js` loads each folder at build time, derives its stable ID from its filename, and sorts entries newest-first. `src/content/utils.js` formats timeline dates for the Experience page.

The chatbot imports that same content module. `knowledge.js` turns the entries into searchable knowledge, and `exactFacts.js` derives the internship-company answer. Do not restore page-local arrays or a second chatbot copy of this content.

## Content Schema

Every project JSON file requires `title`, `date` (`YYYY-MM-DD`), `category`, `accentColor` (`#RRGGBB`), `emoji`, `summary`, non-empty `highlights`, non-empty `tags`, and a `links` array. Each link has a visible `label` and an HTTPS or root-relative `url`.

Every experience JSON file requires `title`, `company`, `type`, `startDate`, `location`, `accentColor`, `emoji`, `summary`, non-empty `highlights`, and non-empty `tags`. `endDate` is optional and renders as `Present` when empty.

`npm run validate:content` is the schema gate. It runs before every production build and reports malformed dates, colors, links, lists, or duplicate IDs. Use `npm test` for the validator, sorting/date, and OAuth boundary checks.

## Editing Content

Open `https://cemsarptakim.com/admin` and sign in with GitHub account `CemSarp`. Create or edit an entry in the corresponding Decap collection and save it. Decap commits the JSON file directly to `main`; Vercel then builds and publishes the site. New entries automatically reach the public page and chatbot.

The CMS intentionally has no media upload flow. Use an HTTPS URL for an external asset or a root-relative path for a file already in `public/`. The existing PURE report is `/reports/pure-csr-report.pdf`.

If the CMS is unavailable, edit or add the JSON file through GitHub, run `npm run build`, and merge the commit to `main`. To undo a content change, revert its Git commit; no database recovery is needed.

## OAuth and Deployment Setup

Create a GitHub OAuth App with:

- Homepage URL: `https://cemsarptakim.com`
- Authorization callback URL: `https://cemsarptakim.com/api/callback`

Add the app credentials to the Vercel Production environment as `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET`. Never add either value to this repository.

`api/auth.js` starts OAuth and creates a short-lived, HttpOnly state cookie. `api/callback.js` validates that state, exchanges the authorization code server-side, verifies the GitHub login is exactly `CemSarp`, and completes Decap’s popup handshake. The access token is never persisted by the site.

The admin is intentionally absent from the public navigation. Its static shell pins Decap CMS to version 3.15.1; future upgrades should be tested with `npm test` and `npm run build` before changing that version.

## Verification Commands

```bash
npm test
npm run validate:content
npm run build
```

After configuring Vercel credentials, test the live admin by editing one entry, confirming the GitHub commit lands on `main`, waiting for the Vercel deployment, and checking the public page plus the chatbot response.
