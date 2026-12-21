# Rust backend experiment

This test-only Cargo project checks whether Axum can handle selected FOI Requests contracts and serve the existing web build without Nginx. It has no listening socket, deployment or live integrations. Use synthetic fixtures only.

## Run

With stable Rust and Cargo, run from this directory.

```sh
cargo test --locked
cargo fmt --check
cargo clippy --locked --tests -- -D warnings
```

By default the router serves a tiny local fixture. To repeat the tests against the Angular production build, first build the web project using the [frontend build instructions](../../docs/modernization-assessment.md#reproduce-the-visual-experiment), then run the following from this directory.

```sh
FOI_WEB_DIST=../../web/dist/bcfoi cargo test --locked
```

To check the same [submission fixtures](tests/submissions.json) against the current Node handler, use Node 22 with the API dependencies installed. The optional argument selects a different local API checkout.

```sh
node verify-node.cjs ../../api
```

## What passed

On 21 December 2026, all ten Rust tests passed with both the fixture and the Angular build using Rust 1.100.1 and Axum 0.8.9. All four Node comparisons passed on 22.24.0.

* [Tower HTTP](https://docs.rs/tower-http/latest/tower_http/services/struct.ServeDir.html) served the JavaScript bundle and returned the same HTML without redirects for the home page, sign-in, a form route and a PayBC return path. Unknown API and missing asset paths returned 404. These tests inspect HTTP responses without executing browser code.
* The config response includes the five public settings read by the current client.
* General requests with an unset or unchecked exemption returned a pending payment ID. Personal and Indigenous governing entity requests skipped payment. The Node check stubs Axios and SMTP and verifies the outgoing payment flag and mail count. Rust simulates successful downstream responses for these cases without applicant email.
* The multipart tests cover three attachments, individual file sizes and the total request size. The prototype uses a 16 MiB total budget for the form and its attachments.

## Scope

The [test router](tests/support/mod.rs) simulates downstream responses and counts uploaded bytes in memory. All requests use synthetic data. Live integrations, browser workflows, gateway routing and deployment are outside this experiment. See the [API Program Services proposal](../../docs/modernization-assessment.md#api-program-services-integration) for the next steps.
