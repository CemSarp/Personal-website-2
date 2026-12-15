# Portfolio architecture and maintenance

The portfolio is a React site built by Vite and hosted by Vercel. It has five public routes, a contact form that posts directly to Formspree, an on-device Q&A, and a read-only portfolio tools endpoint. GitHub is the content editor.

## Application map

`index.html` loads `src/main.jsx`, which mounts React Router and imports the shared stylesheet. `src/App.jsx` owns the route table, site navigation, footer, titles, anchor navigation, floating Portfolio Q&A, and Vercel Analytics and Speed Insights.

| Route | Owns | Source |
| --- | --- | --- |
| `/` | Short introduction and selected work | Shared profile, portrait, featured projects and latest experience |
| `/projects` | Full catalogue and permanent project anchors | `src/content/projects/` |
| `/experience` | Internship records and dates | `src/content/experiences/` |
| `/about` | Education, skills, and CV link | Shared profile and education, and skill list |
| `/contact` | Accessible message form and profile links | `src/contact.js` posts to Formspree |

The only verified message delivery signal in the UI is Formspree returning success. A failed request leaves the draft available for retry. The hidden `_gotcha` field goes to Formspree with the message.

### Content and Q&A flow

`src/content/index.js` loads the project and experience JSON at build time, derives IDs from filenames, and sorts by date. Home selects featured project IDs in the same module. Projects links each entry as `/projects#<filename-without-.json>`.

The Home and About pages and the Q&A share `src/content/profile.js` for identity and education. The Q&A checks named records and exact facts before scoring entries by shared terms. Supported follow-ups can reuse the immediately preceding project or internship when that answer resolved to a single record. Answers can link to their portfolio entry, repository, or another verified public page. Unsupported questions return a scope message. Skills, coursework, volunteering and FAQ entries sit next to the Q&A. Questions and answers stay in memory inside the visitor’s browser.

### On-device semantic search and optional Qwen

Semantic search runs the quantized all-MiniLM-L6-v2 encoder with ONNX Runtime Web in a dedicated worker. It starts automatically after page load and downloads approximately 35 MB on first use, including WebAssembly and tokenizer assets. Keyword answers work during startup. The worker indexes summaries, highlights and short search descriptions on the device. Unambiguous one-edit spelling corrections use vocabulary from the records. Cosine similarity and the margin over the next distinct record determine whether a match is strong enough. The UI displays the original public record. The browser can reuse the public passage vectors while the records and encoder are unchanged. Turning search off terminates the worker and remembers the opt-out where browser storage is available.

On WebGPU-capable browsers, selecting Qwen instead starts Qwen3.5-0.8B in a separate Web Worker. The first download is about 437 MB of model files plus the WebGPU runtime. Qwen always requires explicit activation. Questions, retrieved evidence, and tool calls stay inside the browser.

The agent ranks evidence built from the public profile and content collections, then asks the model which allowlisted read-only tools are relevant. Those tools use the same implementations as the public API for education, contact, projects and experience. A browser-only tool also reads skills, course lists and activities. A second constrained model call selects evidence IDs. The UI renders only the selected portfolio facts and trusted links, with verified answers available if the model abstains or fails. Explicit compound questions can be processed clause by clause. Unrecognized tool names and record IDs are ignored. See the [quantized model card](https://huggingface.co/mlc-ai/Qwen3.5-0.8B-q4f32_1-MLC).

A future agent can discover function definitions at `GET /api/portfolio-tools` and call the four read-only tools with `POST /api/portfolio-tools`. The server reads the same repository content as the site. Tool calls have no access to secrets, other sites, arbitrary files, or the contact submission service.

```json
{"name":"get_projects","arguments":{"id":"semeval-task-5"}}
```

Successful calls return `{"result": ...}`. Project and experience tools return their collection when `id` is omitted. A missing record returns 404. The other tools are `get_education` and `get_contact`. Both take an empty arguments object.

## Editing content

Edit the JSON in GitHub on a branch, check the preview, and merge to publish. Keep the filename of an existing project to preserve its deep link.

- A project requires `title`, `date` as `YYYY-MM-DD`, `category`, `summary`, non-empty `highlights` and `tags`, and a `links` list. Each link has a label and an HTTPS or site-relative URL.
- An experience requires `title`, `company`, `type`, `location`, `startDate` as `YYYY-MM-DD`, `summary`, and non-empty `highlights` and `tags`. `endDate` is optional.
- Edit education and public profile links in `src/content/profile.js`. Keep the public CV at `/Cem-Sarp-Takim-CV.pdf` and check that the former `/Cem-Sarp-Takim.pdf` redirects there. Verify the public PDF contains only the web contact link, including in extracted text and embedded links. Older Git revisions can still contain the previous public PDFs.
- Home and Projects share featured visuals from the project repositories. The artwork includes the [ICF overview](https://github.com/CemSarp/ICF-GUI/blob/main/docs/screenshots/overview-dark.jpg), the [SemEval confusion matrix](https://github.com/CemSarp/SemEval-Task-5-WSD/blob/6555f01346de187efe21c88b64460ca8e8985a2c/artifacts/figures/confusion_matrix_rounded_quadpool_semcor.png), and the [Label & Co. operations board](https://github.com/CemSarp/Label-Co/blob/6e680c5e5b625806b060d901a59d0fcd1cd50948/docs/screenshots/02-operations-board.png).
- Organization marks are stored in `public/logos/` and identify the institution listed beside each entry. Sources are the [University of Edinburgh site](https://www.ed.ac.uk/), [Sabancı brand guidelines](https://www.sabanciuniv.edu/en/institutional-brand-guidelines), [ASELSAN’s current mark](https://commons.wikimedia.org/wiki/File:ASELSAN_yeni_logo.svg), [IAS’s Canias materials](https://canias.com/wp-content/uploads/2024/08/CANIAS-ERP-Yazilim-Lisans-Kullanim-Kosullari-ve-Sartlari.pdf), and [BNT PRO’s site](https://www.bntpro.com/).
- Put public reports in `public/reports/`. Keep third-party project pages as links rather than embedding them.

## Search indexing

`src/content/sitePages.js` holds the public titles, descriptions and production origin. Vite emits route-specific HTML shells and `sitemap.xml` from it. Vercel serves those shells on the five public routes. The public `robots.txt` references the sitemap and asks bots to avoid the API and wait two seconds between requests. These requests are voluntary. Vercel enforces the API limit separately. Keep previews protected. After cutover, verify that the production HTML and sitemap are publicly reachable before submitting the sitemap in Google Search Console.

## Build and release checklist

1. Run `npm ci`, `npm test`, and `npm run build`. The build validates content before Vite emits `dist/`.
2. Verify a protected Vercel preview on desktop and mobile. Open and refresh every route, open project anchors from Home, and verify both CV URLs and the PURE report. Mock Formspree acceptance and failure to check confirmation, focus, and draft preservation.
3. Check the CSP in report-only mode before enforcing policy changes. The same HTML shell supports client-side navigation to Contact, so the shell permits Formspree for connections and form submissions. The app loads its scripts, styles and imagery locally. Verify analytics, both methods on the portfolio tools endpoint, and the dedicated model-worker response with enforcement on.
4. Verify unknown paths and the retired admin and OAuth URLs return HTTP 404 with the custom error page. Verify the release serves the intended CSP, frame denial, MIME protection, referrer and permissions policies. Confirm HTTPS and the HSTS header at the production domain.
5. After production cutover, revoke the dedicated GitHub OAuth grant in your GitHub account and remove `GITHUB_OAUTH_CLIENT_ID` and `GITHUB_OAUTH_CLIENT_SECRET` from the Vercel project. Keep protection on historical generated deployment URLs. The retired CMS should also disappear from public routing.
6. To roll back content or UI, revert the responsible commit and redeploy. Keep the admin retirement in any rollback commit.

Git history records the previous admin architecture on `main` at `b24ae17`.

### Production header baseline

On December 14, 2026, an uncached browser navigation to the existing production homepage returned `Strict-Transport-Security: max-age=63072000` and `Access-Control-Allow-Origin: *`. The latter was present on a Vercel-served static HTML response. The production repository configuration had no CORS rule and Vercel listed no project-level transform rules.
