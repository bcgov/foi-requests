# FOIMOD-5536 – Evaluating Rust and React for FOI modernization

**Status:** experiment. No production change is proposed for the API, and both deployable services are unchanged.

This work answers two separate questions:

1. **Rust:** could it become the common backend language for FOI services, with good performance and a codebase the team can maintain?
2. **React:** can it replace Angular in the public request form without changing the applicant experience?

Either answer can be yes without the other.

## Why now

- **Several backend languages.** FOI services currently use Python, Node.js, Go and .NET. A common language would let the team share libraries, tooling and skills across services.
- **An unsupported frontend framework.** The form uses Angular 18, which [left support in November 2025](https://endoflife.date/angular). FOI Flow and the document reviewer already use React.

The frontend would remain TypeScript, so the language goal applies to backend services only.

## Rust evaluation

### Why start with this API

The FOI Requests API is small and has a clear contract, which makes it a good place to learn the language. It is not a good performance test: it spends most of its time waiting for FOI Flow and email, so a faster language would make little difference to applicants. Performance needs a separate test on a document worker.

### Go is the main alternative

Compression, OCR and publication already run in Go. Rust has to offer enough over Go to justify adding another language.

| | Rust | Go |
| --- | --- | --- |
| CPU and memory efficiency | Expected to be the strongest; to be measured | Expected to be good enough for most services; to be measured |
| Learning curve | Steeper, mainly ownership and async code | Gentler |
| Current use in FOI services | None | Several services |

### Stage 1: learn the language

The [current prototype](../tools/rust-api/README.md) covers the public configuration response, multipart upload limits, the payment decision and static file serving. Downstream responses are hardcoded. Extend it with the work a real service does:

- Verify a signed token and reject invalid or expired ones.
- Call a mock FOI Flow service over HTTP, with timeouts and error responses such as 409 and 503.
- Send email to a local test server, including retries.
- Add structured logs, configuration and a container image.

Record how long each part took, what was difficult and which libraries were used.

### Stage 2: measure performance

Build the core of `PageCountCalculator` from the document reviewer in both Rust and Go, then compare them with the current Python version. It is small, and its PDF work uses a single library. Compression is a poor candidate because much of its work happens in Ghostscript, whatever language calls it.

Use the same synthetic PDFs, container limits and concurrency for all three. Include large, encrypted and damaged files, and require matching page counts before comparing speed. Report:

- files processed per minute and 95th percentile time per file
- peak memory
- container image size and start-up time
- development time and lines of code

The PDF library can affect results as much as the language, so name the library and version used in each.

### Stage 3: decide

Agree on the thresholds before running the benchmark. Proposed criteria:

| Criterion | Rust is a candidate if |
| --- | --- |
| Performance | It has a meaningful advantage over Go, not only over Python. The team sets the threshold. |
| Maintainability | At least two or three people can review and support it. |
| Libraries | Maintained options exist for PDF, PostgreSQL, Redis Streams, S3 and token verification. |
| Migration | There is a realistic order and cost for moving existing services. |

If Rust does not meet all four, Go is the default choice for a common backend language. Until services are migrated, adopting Rust increases the number of languages the team supports.

## React evaluation

The [React pilot](../tools/react-parity/Landing.jsx) reproduces the landing page and collection notice, one of the form's 29 routed components. That page has no form fields, so the pilot shows that the existing styles can be reused but does not test the harder parts of a migration.

Before choosing React, estimate the cost of upgrading Angular to a supported version. Then build one demanding journey: a paid general request with an upload, a PayBC return and a receipt. Use the current Node API so that only the frontend changes.

If React goes ahead, the [Angular routes](../web/src/app/app-routing.module.ts) and [form navigation tree](../web/src/app/services/data.json) define the scope: 262 distinct paths.

| Journey | What to verify |
| --- | --- |
| Getting started | Collection notice, mobile layout, zoom, keyboard focus, screen reader labels, BC Services Card sign-in and continuing without signing in |
| General requests | Ministry selection, fees, Indigenous governing entity exemptions and law firm questions |
| Personal requests | Requests for self, a child, another person and combinations, plus consent and supporting files |
| Review and submission | Editing answers, attachments, visual and audio CAPTCHA, confirmation and email |
| Payment | PayBC redirect, return, cancel, retry, refresh and one receipt per completed payment |

## API Program Services integration

[B.C. API Program Services (APS)](https://digital.gov.bc.ca/bcgov-common-components/api-program-services/) could provide rate limits and service metrics. It works with the current Node API, so it does not depend on either evaluation. Confirm with the APS team:

- how the form's existing `/api` paths map to an APS endpoint
- the maximum request size, since three attachments can total about 15 MiB
- how to prevent callers from reaching the API directly and bypassing the gateway

## What the prototypes show

| Experiment | Local result | Not covered |
| --- | --- | --- |
| [Rust API and static files](../tools/rust-api/README.md) | Ten tests passed with a small fixture and again with the Angular build. Four synthetic cases matched the Node handler's payment decision and response format. | Sign-in, CAPTCHA, payments, receipts, email, FOI Flow errors and performance |
| [React landing page](../tools/react-parity/Landing.jsx) | Six screenshot pairs matched Angular at three widths. Continue opened the first Angular screen and preserved the draft. | Form fields, validation, accessibility, uploads and payment |

## If a production change is proposed later

A separate proposal would need to cover:

- **Sessions in progress.** Drafts, attachments and pending PayBC returns must finish on the version that started them, with a defined way to route them there.
- **Nginx behaviour.** Any replacement must keep the security header added in FOIMOD-5533, along with caching and compression.
- **Audio CAPTCHA.** The API generates speech in English, French, Punjabi and Mandarin using a Node library. A Rust service would need an equivalent.
- **Rollback.** Rehearse it with synthetic requests, including a payment in progress.

## Reproduce the visual experiment

The [comparison](../tools/react-parity/compare.mjs) uses Chromium with external requests blocked and public configuration stubbed. It compares full-page screenshots at 390, 768 and 1440 CSS pixels, and checks the title, links, notice behaviour and draft state.

From the repository root with Node 22 and npm 10, run the following in a clean checkout.

```sh
cd web
npm ci --legacy-peer-deps --ignore-scripts
./node_modules/.bin/ng build --configuration=production
cd ../tools/react-parity
npm ci --ignore-scripts
npx playwright install chromium
npm test
```

The screenshots are written to the ignored `tools/react-parity/dist/` directory. To use another baseline, pass an absolute path to its built web project via `npm test -- /path/to/web`.
