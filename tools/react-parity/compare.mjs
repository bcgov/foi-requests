import assert from "node:assert/strict";
import { mkdirSync, readdirSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

// Reuse the baseline build's toolchain and styles for this experiment only.
const web = resolve(process.argv[2] ?? "../../web");
const dist = join(web, "dist/bcfoi");
const angular = createRequire(join(web, "package.json"));
const builder = createRequire(angular.resolve("@angular-devkit/build-angular/package.json"));
const sass = builder("sass");
const esbuild = builder("esbuild");
const styles = readdirSync(dist).find((name) => /^styles\..*css$/.test(name));
assert(styles, "Build Angular in production mode before running the comparison");
const css = [
  "core-header/core-header",
  "footer/footer",
  "utils-components/base/base",
  "route-components/landing/landing",
]
  .map(
    (component) =>
      sass.compile(join(web, "src/app", component + ".component.scss"), {
        loadPaths: [join(web, "node_modules")],
        logger: sass.Logger.silent,
      }).css,
  )
  .join("\n");
const script = esbuild.buildSync({
  entryPoints: ["Landing.jsx"],
  bundle: true,
  write: false,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
}).outputFiles[0].text;

const html = `<!doctype html><html lang="en"><head>
  <title>FOI Request | B.C. Government</title><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/${styles}"><style>${css}</style>
  </head><body><div id="root" style="display:contents"></div><script src="/pilot.js"></script></body></html>`;
const origin = "https://foi.invalid";
mkdirSync("dist", { recursive: true });

async function capture(browser, width, variant) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block" });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Serve both builds from disk. Block external resources, including analytics.
  await page.route("**/*", (route) => {
    const { origin: host, pathname } = new URL(route.request().url());
    if (host !== origin) return route.abort();
    if (pathname === "/api/v1/configs") return route.fulfill({ json: {} });
    if (pathname === "/" && variant === "react")
      return route.fulfill({ contentType: "text/html", body: html });
    if (pathname === "/pilot.js")
      return route.fulfill({ contentType: "application/javascript", body: script });
    const path = join(dist, ["/", "/getting-started1"].includes(pathname) ? "index.html" : pathname);
    if (existsSync(path)) return route.fulfill({ path });
    errors.push("Unexpected request " + pathname);
    return route.abort();
  });

  const button = (name) => page.getByRole("button", { name, exact: true });
  const snapshot = async (state) => {
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    return page.screenshot({
      path: `dist/${variant}-${width}-${state}.png`,
      fullPage: true,
      animations: "disabled",
    });
  };
  const draft = width === 768 ? { requestData: { requestType: { requestType: "personal" } } } : null;
  if (draft) {
    await page.addInitScript((value) => {
      if (location.pathname === "/") sessionStorage.setItem("foi-request", JSON.stringify(value));
    }, draft);
  }
  await page.goto(origin);
  await button("Start").waitFor();
  assert.equal(await page.title(), "FOI Request | B.C. Government");
  await page.locator("header img").evaluate((image) => image.decode());
  const landing = await snapshot("landing");
  await button("Start").click();
  await button("Continue").waitFor();
  const notice = await snapshot("notice");
  await page.getByText("No thank you", { exact: true }).click();
  await button("Continue").waitFor({ state: "hidden" });
  await button("Start").click();
  await button("Continue").waitFor();
  const links = await page.locator("a").evaluateAll((items) => items.map((a) => a.href));
  await button("Continue").click();
  await page.waitForURL(origin + "/getting-started1");
  await page.getByRole("heading", { name: "Do you need to submit a request for records?" }).waitFor();
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem("foi-request")));
  assert.deepEqual(saved, draft ?? { requestData: {} });
  assert.deepEqual(errors, []);
  await page.close();
  return { landing, notice, links };
}

const browser = await chromium.launch();
try {
  for (const width of [390, 768, 1440]) {
    const baseline = await capture(browser, width, "angular");
    const pilot = await capture(browser, width, "react");
    assert.deepEqual(pilot.links, baseline.links);
    for (const state of ["landing", "notice"]) {
      const matches = baseline[state].equals(pilot[state]);
      console.log(width, state, matches ? "identical" : "inspect screenshots in dist/");
      if (!matches) process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
