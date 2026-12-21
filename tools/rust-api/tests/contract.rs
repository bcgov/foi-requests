mod support;

use axum::{
    Router,
    body::{Body, to_bytes},
    http::{Request, StatusCode, header::CONTENT_TYPE},
    response::Response,
};
use serde_json::{Value, json};
use std::path::PathBuf;
use support::FILE_LIMIT;
use tower::ServiceExt;

fn dist() -> PathBuf {
    std::env::var_os("FOI_WEB_DIST")
        .map(PathBuf::from)
        .unwrap_or_else(|| "tests/site".into())
}

fn router() -> Router {
    support::app(
        &dist(),
        json!({
            "realm":"test", "url":"https://login.invalid", "clientId":"foi",
            "sslRequired":"external", "publicClient":"true",
            "buildLabel":"fixture", "environment":"local"
        }),
    )
}

async fn get(path: &str) -> Response {
    router()
        .oneshot(Request::get(path).body(Body::empty()).unwrap())
        .await
        .unwrap()
}

async fn json_body(response: Response) -> Value {
    assert_eq!(response.status(), StatusCode::OK);
    serde_json::from_slice(&to_bytes(response.into_body(), 4096).await.unwrap()).unwrap()
}

#[tokio::test]
async fn only_public_keycloak_settings_reach_the_browser() {
    assert_eq!(
        json_body(get("/api/v1/configs").await).await,
        json!({
            "realm":"test", "url":"https://login.invalid", "clientId":"foi",
            "sslRequired":"external", "publicClient":"true"
        })
    );
}

#[tokio::test]
async fn sign_in_form_and_payment_returns_load_the_same_app_without_redirects() {
    let index = std::fs::read(dist().join("index.html")).unwrap();
    for path in [
        "/",
        "/signin?state=fixture",
        "/personal/select-about",
        "/general/payment-complete/12345/67?pbcTxnNumber=test&trnAmount=10",
    ] {
        let response = get(path).await;
        assert_eq!(response.status(), StatusCode::OK, "{path}");
        assert_eq!(response.headers()[CONTENT_TYPE], "text/html");
        assert_eq!(
            to_bytes(response.into_body(), index.len()).await.unwrap(),
            index
        );
    }
}

#[tokio::test]
async fn serves_javascript_bytes_instead_of_html() {
    let path = std::fs::read_dir(dist())
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .find(|path| path.extension().is_some_and(|ext| ext == "js"))
        .expect("expected a JavaScript bundle in the frontend build");
    let asset = std::fs::read(&path).unwrap();
    let response = get(&format!("/{}", path.file_name().unwrap().to_str().unwrap())).await;
    assert_eq!(response.status(), StatusCode::OK);
    assert!(
        response.headers()[CONTENT_TYPE]
            .to_str()
            .unwrap()
            .contains("javascript")
    );
    assert_eq!(
        to_bytes(response.into_body(), asset.len()).await.unwrap(),
        asset
    );
}

#[tokio::test]
async fn unknown_api_and_missing_assets_do_not_return_the_app() {
    for path in [
        "/api",
        "/api/v1/missing",
        "/api/captcha/missing",
        "/assets/missing",
        "/missing.js",
    ] {
        assert_eq!(get(path).await.status(), StatusCode::NOT_FOUND, "{path}");
    }
}

// Mirror the multipart field order in web/src/app/transom-api-client.service.ts.
async fn submit(data: &str, sizes: &[usize]) -> Response {
    let mut body = format!(
        "--fixture\r\nContent-Disposition: form-data; name=\"requestData\"\r\n\r\n{data}\r\n"
    )
    .into_bytes();
    for (i, size) in sizes.iter().enumerate() {
        body.extend(
            format!(
                "--fixture\r\n\
             Content-Disposition: form-data; name=\"file{i}\"; filename=\"sample{i}.pdf\"\r\n\
             Content-Type: application/pdf\r\n\r\n"
            )
            .bytes(),
        );
        body.resize(body.len() + size, 0);
        body.extend(b"\r\n");
    }
    body.extend(b"--fixture--\r\n");
    let request = Request::post("/api/v1/fx/submitFoiRequest")
        .header(CONTENT_TYPE, "multipart/form-data; boundary=fixture")
        .body(Body::from(body))
        .unwrap();
    router().oneshot(request).await.unwrap()
}

const PERSONAL: &str = r#"{"requestType":{"requestType":"personal"},"contactInfo":{}}"#;

#[tokio::test]
async fn matches_node_submission_responses_for_all_payment_branches() {
    let cases: Vec<Value> = serde_json::from_str(include_str!("submissions.json")).unwrap();
    assert_eq!(cases.len(), 4);
    for case in cases {
        let data = case["request"].to_string();
        let result = json_body(submit(&data, &[]).await).await;
        assert_eq!(result, case["response"], "{}", case["name"]);
    }
}

#[tokio::test]
async fn accepts_three_attachments_larger_than_axums_default_body_limit() {
    let response = submit(PERSONAL, &[FILE_LIMIT - 1; 3]).await;
    assert_eq!(json_body(response).await["pendingPayment"], false);
}

#[tokio::test]
async fn checks_the_per_file_size_boundary() {
    for size in [FILE_LIMIT, FILE_LIMIT + 1] {
        assert_eq!(
            submit(PERSONAL, &[size]).await.status(),
            StatusCode::PAYLOAD_TOO_LARGE
        );
    }
}

#[tokio::test]
async fn rejects_a_fourth_file() {
    assert_eq!(
        submit(PERSONAL, &[1; 4]).await.status(),
        StatusCode::BAD_REQUEST
    );
}

#[tokio::test]
async fn rejects_invalid_json_and_unknown_request_types() {
    for data in [
        "{",
        "{}",
        r#"{"requestType":{"requestType":"other"},"contactInfo":{}}"#,
    ] {
        assert_eq!(submit(data, &[]).await.status(), StatusCode::BAD_REQUEST);
    }
}

#[tokio::test]
async fn limits_the_entire_multipart_request() {
    let too_large = " ".repeat(support::BODY_LIMIT);
    assert_eq!(
        submit(&too_large, &[]).await.status(),
        StatusCode::PAYLOAD_TOO_LARGE
    );
}
