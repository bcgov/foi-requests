//! In-process experiment only. No listener, authentication, persistence, or outbound calls.
use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, Multipart, Request},
    http::StatusCode,
    response::IntoResponse,
    routing::{get, post},
};
use serde::Deserialize;
use serde_json::{Value, json};
use std::path::Path;
use tower::ServiceExt;
use tower_http::services::{ServeDir, ServeFile};

pub const FILE_LIMIT: usize = 5 * 1024 * 1024;
const MAX_FILES: usize = 3;
// Experiment budget for the JSON field and multipart overhead beyond the files.
pub const BODY_LIMIT: usize = FILE_LIMIT * MAX_FILES + 1024 * 1024;

pub fn app(dist: &Path, config: Value) -> Router {
    let public = json!({
        "realm": config["realm"],
        "url": config["url"],
        "clientId": config["clientId"],
        "sslRequired": config["sslRequired"],
        "publicClient": config["publicClient"],
    });
    let api = Router::new()
        .route("/v1/configs", get(Json(public)))
        .route(
            "/v1/fx/submitFoiRequest",
            post(submit).layer(DefaultBodyLimit::max(BODY_LIMIT)),
        )
        .fallback(|| async { StatusCode::NOT_FOUND });

    // Use the same origin for client navigation and API requests. Missing assets
    // must never receive index.html, including after a frontend version change.
    let file = ServeFile::new(dist.join("index.html"));
    let index = get(move |request: Request| async move {
        let path = request.uri().path();
        if path.starts_with("/assets/") || path.contains('.') {
            return StatusCode::NOT_FOUND.into_response();
        }
        file.oneshot(request).await.unwrap().into_response()
    });
    Router::new()
        .nest("/api", api)
        .fallback_service(ServeDir::new(dist).fallback(index))
}

// Only the fields that the current payment decision reads.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RequestData {
    request_type: RequestType,
    contact_info: ContactInfo,
}

#[derive(Deserialize)]
struct RequestType {
    #[serde(rename = "requestType")]
    kind: Kind,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Kind {
    General,
    Personal,
}

#[derive(Deserialize)]
struct ContactInfo {
    #[serde(rename = "IGE")]
    ige: Option<bool>,
}

async fn submit(mut form: Multipart) -> Result<Json<Value>, StatusCode> {
    let mut data: Option<RequestData> = None;
    let mut files = 0;
    while let Some(mut field) = form.next_field().await.map_err(|e| e.status())? {
        if field.name() == Some("requestData") && field.file_name().is_none() && data.is_none() {
            let bytes = field.bytes().await.map_err(|e| e.status())?;
            data = Some(serde_json::from_slice(&bytes).map_err(|_| StatusCode::BAD_REQUEST)?);
            continue;
        }

        // DataService sends file0, file1, file2. Count the bytes without storing the documents.
        if files >= MAX_FILES
            || field.name() != Some(format!("file{files}").as_str())
            || field.file_name().is_none()
        {
            return Err(StatusCode::BAD_REQUEST);
        }
        let mut size = 0;
        while let Some(chunk) = field.chunk().await.map_err(|e| e.status())? {
            size += chunk.len();
            if size >= FILE_LIMIT {
                return Err(StatusCode::PAYLOAD_TOO_LARGE);
            }
        }
        files += 1;
    }

    let data = data.ok_or(StatusCode::BAD_REQUEST)?;
    let pending =
        matches!(data.request_type.kind, Kind::General) && data.contact_info.ige != Some(true);

    // Stub the successful FOI-Flow and mail outcomes for requests without applicant email.
    Ok(Json(if pending {
        json!({"result":"success", "id":12345, "pendingPayment":true})
    } else {
        json!({"EmailSuccess":true, "message":"success", "pendingPayment":false,
               "ApplicantEmailSuccess":"N/A", "ApplicantEmailMessage":"N/A"})
    }))
}
