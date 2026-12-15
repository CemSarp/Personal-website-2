# How Portfolio Q&A works

[Open the portfolio](https://cemsarptakim.com/) and select **Portfolio Q&A**. Try “Tell me about SemEval”, then “What was the score?” and “Where is the live demo?” The first answer identifies a project, the second selects a measured result, and the third retrieves the demo URL from that project's links.

The chatbot searches a small collection of public portfolio records in the browser. MiniLM maps text to vectors so paraphrases can match related passages. The application chooses the words and links visitors see from the records and formatting rules. There is no generative model or remote chat completion call. This keeps dates, numerical results and links traceable to their sources. It also limits the assistant to what the portfolio actually covers.

## From question to answer

```mermaid
flowchart TD
    Q[Question and previous topic] --> B[Build a keyword or rule-based answer]
    B --> G{Grounded, blocked, suggested or worker unavailable?}
    G -->|Yes| F[Show the initial answer]
    G -->|Eligible for further search| T[Correct unambiguous typos and retry rules]
    T -->|Resolved| R[Show corrected result]
    T -->|Still eligible| S[Embed question in worker]
    S --> H[Rank passages by cosine and term overlap]
    H -->|Strong distinct match| A[Return owning record and link]
    H -->|Weak, ambiguous or failed| F
```

### 1. Establish scope and context

[ChatWidget.jsx](../src/chatbot/ChatWidget.jsx) accepts up to 300 characters, ignores blank submissions and serializes requests. It passes the last exchange's topic to [answerBuilder.js](../src/chatbot/answerBuilder.js). A single identified project or internship can carry its ID forward. A new named subject takes precedence. A turn without a topic clears that context. There is no transcript search or persistent conversation memory.

The builder checks unsupported requests, finds named entries and tests whether a proposed use is supported by the record. [exactFacts.js](../src/chatbot/exactFacts.js) handles common facts such as degrees and contact routes. [answerFormatters.js](../src/chatbot/answerFormatters.js) formats project and experience records. Specific requests for metrics, releases, demos and repositories use record fields. A missing verified detail can produce an explicit unknown answer.

- `grounded` stops additional matching. Suggested questions also use the initial answer directly.
- `blocked` prevents a similar passage from reviving a rejected request. The narrow `checkSpelling` exception allows a corrected lookup for a possible misspelled name. If unresolved, it stays blocked.
- Other answers are provisional. They remain usable during startup, after opt-out, or when semantic search finds no confident replacement.

### 2. Retrieve by words and spelling

[knowledge.js](../src/chatbot/knowledge.js) builds the keyword collection. [retrieval.js](../src/chatbot/retrieval.js) lowercases text, folds accents and Turkish dotless i, handles dotted initials, removes generic terms and simplifies some plurals. Names and aliases help resolve abbreviations. The keyword score adds eight points per matching unique term to the entry priority, with an additional eight for qualifying technology lookups. Filters constrain project, internship and paired technology requests. Ties can return several entries.

[semantic.js](../src/chatbot/semantic.js) derives a vocabulary from the passages and a few common portfolio terms. An unknown word of at least five characters is corrected only when exactly one eligible candidate is one insertion, deletion, substitution or adjacent swap away. A changed query runs through the builder again. This can resolve a typo without inference.

### 3. Build the searchable passages

[content/index.js](../src/content/index.js) imports [projects](../src/content/projects/) and [experience](../src/content/experiences/) with Vite. [profile.js](../src/content/profile.js) supplies education and public contact details. [evidence.js](../src/chatbot/evidence.js) calls [tools.js](../src/chatbot/tools.js) locally and adds skills, coursework and activities. The separate [HTTP endpoint](../api/portfolio-tools.js) exposes read-only records to other clients. The widget does not send it questions.

Each summary, bullet and optional search description becomes a passage pointing to its owning record. For example, a description about the footwear market helps a paraphrase match SoleVault. Visitors get the project record and its link. Search descriptions are never displayed as evidence. A combined education passage supports broad degree questions.

[build-search-index.mjs](../scripts/build-search-index.mjs) runs before both development and production builds.

1. Load the same ordered passage list through Vite's server-side module loader.
2. Download the pinned [Xenova/all-MiniLM-L6-v2 revision](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9) on a cache miss. Cache the quantized ONNX weights and tokenizer files under `node_modules/.cache/portfolio/<revision>/`. Stage them in the ignored `.vite/` directory for Vite. The model's [Apache 2.0 license](../public/minilm-LICENSE.txt) ships with the site.
3. [encoder.js](../src/chatbot/encoder.js) tokenizes one unpadded sequence at a time, keeps up to 256 token IDs and supplies an all-ones attention mask and zero token types. It sums the final hidden states and normalizes the vector to length one. For a single sequence this gives the same direction as mean pooling.
4. Check dimensions and finite values, then write contiguous Float32 rows to `.vite/portfolio-index.bin`. With 68 passages the size is 68 × 384 × 4 = 104,448 bytes. The model weights are quantized. Passage vectors retain Float32 precision.

Row position is the join between scores and records. The worker checks the length, which cannot detect a reorder with the same count. Always regenerate the index and deploy the matching code and assets together.

### 4. Rank competing records

[embedding.worker.js](../src/chatbot/embedding.worker.js) uses the same encoder to embed just the query. A dot product with each normalized row gives cosine similarity. A linear scan is practical at this size. The main thread combines these scores with distinct keyword overlap. Some conversational prefixes are simplified for the embedding query. Lexical scoring uses the corrected question.

For N passages and document frequency df(t), the implementation uses natural logarithms.

```text
weight(t) = ln((N + 1) / (df(t) or 1))
overlap   = sum(weights of shared terms) / max(4, sum(weights of query terms))
score     = cosine + 0.14 × overlap
```

A rare shared term contributes more than a common term. The floor of four dampens short queries. A passage must meet **all three** criteria.

| Check | Minimum |
| --- | ---: |
| Raw cosine | 0.31 |
| Combined score | 0.43 |
| Lead over the best passage belonging to another record | 0.04 |

For example, cosine 0.40 and overlap 0.50 give 0.47. A different project scoring 0.45 makes that match too close to accept. Two strong passages from the same project do not compete for this margin. A further check for certain prediction questions requires evidence for the target in the answer. These thresholds are heuristics. A confident match can still be wrong, and a valid paraphrase can fall below the cutoff.

## Startup, data use and failure handling

Semantic search starts automatically after the window load event, even if the panel stays closed. The first visit can fetch about **35 MB of uncompressed assets**. The weights account for about 23 MB and WebAssembly about 11 MB. Compression, caching and network speed affect actual transfer and startup. Precomputing the corpus saves browser computation. The query encoder still needs its weights.

- The worker requests the tokenizer, weights, WebAssembly and index concurrently from the portfolio origin. It passes the runtime bytes to ONNX Runtime through `env.wasm.wasmBinary`, avoiding a second download phase after the weights arrive. Inference runs on one worker thread.
- Vite gives generated assets content-based filenames. [vercel.json](../vercel.json) allows a year of immutable caching under `/assets/`. Keep mutable files outside that path. A content-only update can reuse unchanged weights. Browser eviction and private browsing can cause another download.
- **Turn off** aborts pending work and disposes of the worker. The preference `portfolio-auto-semantic=off` in local storage suppresses future startup. Re-enabling clears it. Storage restrictions can limit this choice to the page. Turning off cannot recover data already transferred.
- [localModel.js](../src/chatbot/localModel.js) limits initialization to 120 seconds and each search to eight seconds. Worker failures leave the initial answer available. The visitor can retry from the panel. A question submitted during loading is answered immediately and is not replayed later.
- Questions and exchanges stay in page memory. The host still sees ordinary asset requests. Same-origin hosting moves model bandwidth to the portfolio's hosting account. Public assets and the tools endpoint can receive automated traffic independently of the widget. Crawler preferences do not enforce rate limits.

## Development and verification

Use Node.js 22.12 or later on a supported LTS release. A clean build needs access to the pinned files.

```sh
npm ci
npm test
npm run build
npm run preview
```

For development use `npm run dev`. Restart it after editing passage content. Use `npm run index:search` to rebuild the generated files alone. For content conventions see [the architecture guide](PORTFOLIO_ARCHITECTURE.md).

| Change | Where to start | What to verify |
| --- | --- | --- |
| New project or link | Project JSON | Stable filename, project card, direct and follow-up link requests |
| Incorrect fact | Profile, project or experience record, then exact facts | Dates, measured results and attribution |
| Missed paraphrase | Passage coverage, vocabulary and competing records | Unseen variants, unrelated topics and ambiguous matches |
| New encoder | Build revision, tokenizer, dimensions and pooling | Regenerate all rows, reevaluate thresholds and compare downloads |

[Answer tests](../test/portfolio-answers.test.mjs) cover routing, follow-ups, blocked prompts and ranking with controlled scores. [Deployment tests](../test/deployment-routing.test.mjs) check policy configuration. Neither substitutes for loading real weights in a browser.

For a browser regression check, use the same prompts in the same order on both builds. Reset context between independent prompts and preserve it for follow-ups. Check the full answer and links. Include greetings, typos, unknown employers, unsupported claims and questions that require paraphrase matching.

1. Start a fresh browser context and measure navigation to **Semantic search ready**. Inspect the worker requests for one transfer per asset and overlapping start times. Repeat across fresh contexts and report the median separately from reloads.
2. Once ready, go offline and submit questions. Measure form submission to the new answer appearing. **AI-assisted match** marks accepted semantic results. A search can run and still keep the initial answer.
3. Reload online, turn search off and reload again. Confirm keyword answers work and no model request starts. Separately block the model request in a fresh context to check error recovery.
4. If search fails, inspect HTTP status, the worker's content security policy, the WebAssembly response and the index byte count. If scores change unexpectedly, compare the model revision, passage order and index checksum before tuning thresholds.

The 84-question regression set used during development includes questions previously used for tuning. Its score measures repeatability on those prompts. Use a separate unseen set when estimating performance on new questions.
