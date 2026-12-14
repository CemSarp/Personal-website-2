# Portfolio architecture and maintenance

The portfolio is a static React site built by Vite and hosted by Vercel. It has five public routes, a contact form that posts directly to Formspree, and a local portfolio Q&A. GitHub is the content editor.

## Application map

`index.html` loads `src/main.jsx`, which mounts React Router and imports the shared stylesheet. `src/App.jsx` owns the route table, site navigation, footer, titles, anchor navigation, and Vercel Analytics and Speed Insights.

| Route | Owns | Source |
| --- | --- | --- |
| `/` | Short introduction and selected work | Shared profile, portrait, featured projects and latest experience |
| `/projects` | Full catalogue and permanent project anchors | `src/content/projects/` |
| `/experience` | Internship records and dates | `src/content/experiences/` |
| `/about` | Education, skills, CV link, and Portfolio Q&A | Shared profile and education, skill list, and local answers |
| `/contact` | Accessible message form and profile links | `src/contact.js` posts to Formspree |

The only verified message delivery signal in the UI is Formspree returning success. A failed request leaves the draft available for retry. The hidden `_gotcha` field goes to Formspree with the message.

### Content and Q&A flow

`src/content/index.js` loads the project and experience JSON at build time, derives IDs from filenames, and sorts by date. Home selects featured project IDs in the same module. Projects links each entry as `/projects#<filename-without-.json>`.

The Home and About pages and the Q&A share `src/content/profile.js` for identity and education. The Q&A checks exact education and other known facts before scoring matching entries from the same project and experience collections. Skills, coursework, volunteering and FAQ entries sit next to the Q&A. Questions and answers stay in memory inside the visitor’s browser.

## Editing content

Edit the JSON in GitHub on a branch, check the preview, and merge to publish. Keep the filename of an existing project to preserve its deep link.

- A project requires `title`, `date` as `YYYY-MM-DD`, `category`, `summary`, non-empty `highlights` and `tags`, and a `links` list. Each link has a label and an HTTPS or site-relative URL.
- An experience requires `title`, `company`, `type`, `location`, `startDate` as `YYYY-MM-DD`, `summary`, and non-empty `highlights` and `tags`. `endDate` is optional.
- Edit education and public profile links in `src/content/profile.js`. Keep the public CV at `/Cem-Sarp-Takim-CV.pdf` and check that the former `/Cem-Sarp-Takim.pdf` redirects there. Verify the public PDF contains only the web contact link, including in extracted text and embedded links. Older Git revisions can still contain the previous public PDFs.
- Put public reports in `public/reports/`. Keep third-party project pages as links rather than embedding them.

## Build and release checklist

1. Run `npm ci`, `npm test`, and `npm run build`. The build validates content before Vite emits `dist/`.
2. Verify a protected Vercel preview on desktop and mobile. Open and refresh every route, open project anchors from Home, and verify both CV URLs and the PURE report. Mock Formspree acceptance and failure to check confirmation, focus, and draft preservation.
3. Check the CSP in report-only mode before enforcing policy changes. The same HTML shell supports client-side navigation to Contact, so the shell permits Formspree for connections and form submissions. The app loads its scripts, styles and imagery locally. Verify analytics scripts and asset requests with enforcement on.
4. Verify unknown paths and the retired admin and OAuth URLs return HTTP 404 with the custom error page. Verify the release serves the intended CSP, frame denial, MIME protection, referrer and permissions policies. Confirm HTTPS and the HSTS header at the production domain.
5. After production cutover, revoke the dedicated GitHub OAuth grant in your GitHub account and remove `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET` from the Vercel project. Keep protection on historical generated deployment URLs. The retired CMS should also disappear from public routing.
6. To roll back content or UI, revert the responsible commit and redeploy. Keep the admin retirement in any rollback commit.

Git history records the previous admin architecture on `main` at `b24ae17`.

### Production header baseline

On December 14, 2026, an uncached browser navigation to the existing production homepage returned `Strict-Transport-Security: max-age=63072000` and `Access-Control-Allow-Origin: *`. The latter was present on a Vercel-served static HTML response. The production repository configuration had no CORS rule and Vercel listed no project-level transform rules.
