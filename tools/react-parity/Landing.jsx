import { useState } from "react";
import { createRoot } from "react-dom/client";

// Only the landing page runs in React. The next page loads the Angular build.
function start() {
  if (sessionStorage.getItem("foi-request") === null) {
    sessionStorage.setItem("foi-request", JSON.stringify({ requestData: {} }));
  }
  window.location.assign("/getting-started1");
}

function Landing() {
  const [noticeOpen, setNoticeOpen] = useState(false);

  function dismiss(event) {
    event.preventDefault();
    setNoticeOpen(false);
  }

  return (
    <>
      <div className="wrap">
        <header>
          <div className="container">
            <a href="http://www2.gov.bc.ca/" tabIndex="-1">
              <img
                className="header-logo"
                tabIndex="-1"
                alt="B.C. Government Logo"
                src="/assets/images/gov3_bc_logo.png"
              />
            </a>
            <span className="title" role="banner">
              Request records from the B.C. Government
            </span>
          </div>
        </header>
        <div className="container">
          <div className="row">
            <div className="col-md-8">
              <div className="foi-content">
                <div className="landing-container">
                  <div className="landing-content">
                    <p className="landing-header">
                      The{" "}
                      <a
                        href="http://www.bclaws.ca/EPLibraries/bclaws_new/document/ID/freeside/96165_00"
                        target="_blank"
                        rel="noopener"
                      >
                        Freedom of Information and Protection of Privacy Act (FOIPPA)
                      </a>{" "}
                      gives you the right to access records held by the B.C. government.
                    </p>
                    <p>
                      Anyone can request records. There are no restrictions on your age or where you live.
                    </p>
                    <p>
                      This service can help you determine if you should request records from government, and
                      when you’re ready, it can help you submit your application.
                    </p>
                    <div>
                      <button
                        type="button"
                        className="btn btn-primary btn-wide"
                        onClick={() => setNoticeOpen(true)}
                      >
                        Start
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-4 infoside">
              <div className="sidebar">
                <h2>More information</h2>
                <h3>Learn more about:</h3>
                <ul>
                  <li>
                    <a
                      href="https://www2.gov.bc.ca/gov/content/governments/organizational-structure/ministries-organizations"
                      target="_blank"
                      rel="noopener"
                    >
                      B.C. Government’s ministries & agencies
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www2.gov.bc.ca/gov/content/governments/about-the-bc-government/open-government/open-information"
                      target="_blank"
                      rel="noopener"
                    >
                      Open Information
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://www2.gov.bc.ca/gov/content/data/about-data-management/databc"
                      target="_blank"
                      rel="noopener"
                    >
                      {" "}
                      Open Data
                    </a>
                  </li>
                </ul>
                <h3>What is a record?</h3>
                <p>
                  Records are anything on which information is recorded or stored. They can be graphic,
                  electronic or mechanical, and may include books, documents, maps, drawings, letters,
                  vouchers, papers or other materials.
                </p>
                <h3>How are records stored?</h3>
                <p>
                  B.C. Government records are typically stored and organized by subject, not by name. It’s
                  important to provide the subject you're requesting records about so that we can help you
                  find the right records.
                </p>
              </div>
            </div>
          </div>
        </div>
        {noticeOpen && (
          <div className="row panel-frame">
            <div className="col-md-1 col-lg-2"></div>
            <div className="col-12 col-sm-12 col-md-10 col-lg-8">
              <div className="personInfoPanel">
                <div className="personInfoContent">
                  <div className="personInfoHeader">Information Collection Notice</div>
                  <p>
                    Personal information contained on this form is collected under the{" "}
                    <a
                      style={{ color: "white", fontWeight: 800, textDecoration: "underline" }}
                      href="http://www.bclaws.ca/EPLibraries/bclaws_new/document/ID/freeside/96165_00"
                      target="_blank"
                      rel="noopener"
                    >
                      Freedom of Information and Protection of Privacy Act
                    </a>{" "}
                    and will be used only for the purpose of responding to your request. If you have any
                    questions about the collection, use or disclosure of this information, please call the
                    Access & Information Management Branch at 250-387-1321.
                  </p>
                  <p>
                    You may make a request for access to records without using this form, provided you do so
                    in writing. Including the relevant information requested on the form will enable us to
                    respond to your request more quickly.
                  </p>
                  <div className="personInfoFooter">
                    <a className="btn btn-light" href="#" onClick={dismiss}>
                      No thank you
                    </a>

                    <button
                      id="panel-continue-btn"
                      type="button"
                      className="btn btn-secondary"
                      onClick={start}
                    >
                      Continue
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-1 col-lg-2"></div>
          </div>
        )}
        <div className="pad" />
      </div>
      <footer className="footer">
        {/* Without Angular's scoped selectors Bootstrap adds 16px of vertical padding. */}
        <nav className="navbar navbar-expand-md navbar-dark p-0">
          <div className="container">
            <ul className="navbar-nav">
              {["Disclaimer", "Privacy", "Accessibility", "Copyright"].map((label) => (
                <li className="nav-item" key={label}>
                  <a
                    className="nav-link"
                    href={`http://www2.gov.bc.ca/gov/content/home/${label.toLowerCase()}`}
                    target="_blank"
                    rel="noopener"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")).render(<Landing />);
