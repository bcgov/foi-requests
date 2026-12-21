# FOIMOD-5536 – Modernization with React, Rust and API Program Services

We propose a React form and a Rust API with [B.C. API Program Services (APS)](https://digital.gov.bc.ca/bcgov-common-components/api-program-services/) as the API gateway. Applicants should see the same layout, follow the same links and finish requests they have already started. This draft leaves both deployable services unchanged.

## Proposed architecture

| Area | Direction | What stays the same |
| --- | --- | --- |
| Frontend | Build a static React application with TypeScript, Vite and React Router. Reuse the existing assets, SCSS, layout and wording. | Screen order, notices, conditional questions, validation, keyboard navigation and progress |
| API | Evaluate Rust with Axum and Tokio. Compare responses with the [existing client contract](../web/src/app/transom-api-client.service.ts) using synthetic fixtures. | Public origin, API paths, request and response formats, and FOI-Flow integration |
| API gateway | Route API requests through APS to the Rust service. Use APS for rate limits and service metrics. | Anonymous and signed-in submissions, file uploads and receipt downloads |
| Frontend hosting | Serve the compiled React files and browser navigation routes from Axum, removing the need for a separate Nginx container. | Public URLs, sign-in redirects and PayBC return paths |

## API Program Services integration

Keep the form on its existing public hostname. Route browser navigation and static asset requests to the frontend. Forward requests under `/api` through APS to the Rust API. For example, a browser returning from PayBC should load the form at its original return URL. The form then sends its payment update through APS.

APS publishes APIs under `api.gov.bc.ca`. Confirm the mapping from the form’s existing `/api` paths to the APS endpoint with the platform team. Test this mapping in a sandbox before any traffic change.

1. Check that signed-in and anonymous applicants can complete a request without additional prompts.
2. Verify that the gateway preserves request paths, query parameters, headers, multipart uploads and PDF downloads.
3. Test the complete payment return and retry flow. Confirm that the applicant receives one receipt for each completed payment.

## What the prototypes demonstrate

| Experiment | Local result |
| --- | --- |
| [React landing page and collection notice](../tools/react-parity/Landing.jsx) | Six screenshot pairs matched the Angular build at three widths. The pilot hands off to Angular on Continue and preserves the draft. |
| [Rust API and static file serving](../tools/rust-api/README.md) | Ten tests passed with a small fixture and again with the Angular build. Four synthetic submission cases matched the Node handler’s response format and payment decision. |

The experiments run independently and do not connect to APS. The next step is to run a personal request and a paid general request through the gateway in a sandbox, then verify the experience from entry through receipt.

## Compatibility checks

Use the [Angular routes](../web/src/app/app-routing.module.ts) and [form navigation tree](../web/src/app/services/data.json) to map the 262 distinct paths to 29 routed components. Test each branch with the same synthetic data in both clients. Include direct links, Back, refresh, conditional steps and progress indicators.

| Journey | What to verify |
| --- | --- |
| Getting started | Collection notice, desktop and mobile layouts, zoom, keyboard focus, screen reader labels, BC Services Card sign-in and the option to continue without signing in |
| General requests | Ministry selection, fees per public body, Indigenous governing entity exemptions, law firm questions and conditional certification |
| Personal requests | Requests for self, a child, another person and combinations, topic selection, guardianship, consent and supporting files |
| Review and submission | Editing answers, date ranges, contact choices, file previews and removal, visual and audio CAPTCHA, confirmation and email delivery |
| Payment | PayBC redirect, return, cancel, retry, refresh, receipt download and one payment per completed transaction |

## Proposed rollout

1. **Verify the API with Angular.** Compare the existing API and the Rust API behind APS with the same synthetic fixtures. Exercise sign-in, submissions, uploads, payments, PDFs and email in a sandbox. Rehearse an API rollback with the existing client.
2. **Port the form by journey.** Build shared components, then compare each completed journey with Angular. Include accessibility checks and review any intentional changes to the layout or behavior.
3. **Start with new sessions.** Keep in-progress forms, attachments and pending payment returns on the version that started them. Keep both sets of frontend assets available through the transition.
4. **Expand gradually.** Compare completion, payment reconciliation and notification delivery with the baseline. To roll back, route new starts to the previous client while existing sessions finish on their original version.

## Reproduce the visual experiment

The [isolated React pilot](../tools/react-parity/Landing.jsx) implements the landing page and collection notice only. The [comparison](../tools/react-parity/compare.mjs) used Chromium 156 with external requests blocked and public config stubbed. All six full-page PNG pairs matched byte for byte at 390, 768 and 1440 CSS pixels. It also checked the title, links, dismissal, reopening, first Angular screen and fresh or existing synthetic draft state. The experiment shares the current global CSS and uses the Angular builder's Sass and esbuild packages. Full browser, accessibility and workflow comparisons are part of the proposed rollout.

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
