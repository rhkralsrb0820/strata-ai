// Smoke test: node e2e/smoke.mjs [baseUrl] [screenshotDir]
// Run against a server started with STRATA_DB_PATH pointing at a COPY of the DB (the HITL click writes).
import { chromium } from "playwright";
import assert from "node:assert/strict";

const BASE = process.argv[2] ?? "http://localhost:3100";
const SHOTS = process.argv[3];
const ROUTES = ["/", "/companies", "/competitive", "/customer-voice", "/models", "/financial", "/trends",
  "/opportunities", "/strategy", "/reports", "/data-sources", "/settings"];

const browser = await chromium.launch();
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("console", (m) => m.type() === "error" && errors.push(`${page.url()}: ${m.text()}`));
page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));

for (const r of ROUTES) {
  const res = await page.goto(BASE + r);
  assert.equal(res.status(), 200, r);
  await page.locator("h1").waitFor();
  await page.locator("#f-company").waitFor(); // global filter bar rendered (DB-backed)
}
await page.goto(BASE + "/nope");
await page.getByText("페이지를 찾을 수 없습니다").waitFor(); // streamed: HTTP 200 by design (Cache Components)

// Competitive: feature matrix rows + 4 charts rendered
await page.goto(BASE + "/competitive");
await page.getByText("기능 비교 매트릭스").waitFor();
assert.equal(await page.locator("table").first().locator("tbody tr").count(), 24, "24 features");
await page.waitForFunction(() => document.querySelectorAll("canvas").length >= 4);
if (SHOTS) await page.screenshot({ path: `${SHOTS}/competitive-light.png`, fullPage: true });

// Data Sources: verification status, sample table, filters
await page.goto(BASE + "/data-sources");
await page.getByText("실패 0").waitFor();
const rows = page.locator("table").first().locator("tbody tr");
assert.equal(await rows.count(), 6, "6 product×month cells");
if (SHOTS) await page.screenshot({ path: `${SHOTS}/data-sources-light.png`, fullPage: true });

await page.selectOption("#f-product", "pr:codex");
await page.waitForURL(/product=pr%3Acodex|product=pr:codex/);
await page.waitForFunction(() => document.querySelector("table tbody")?.querySelectorAll("tr").length === 3);

// Filters persist across navigation
await page.getByRole("link", { name: /경쟁 인텔리전스/ }).click();
await page.waitForURL(/competitive\?product=/);
await page.goto(BASE + "/data-sources");

// Theme toggle persists
await page.getByRole("button", { name: "라이트/다크 모드 전환" }).click();
assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
await page.reload();
assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
await page.getByText("실패 0").waitFor();
if (SHOTS) await page.screenshot({ path: `${SHOTS}/data-sources-dark.png`, fullPage: true });

// HITL: confirm one transcribed fact -> pending count drops by 1
const pendingText = async () => Number((await page.locator("h2", { hasText: "PM 확인 대기" }).textContent()).match(/\((\d+)\)/)[1]);
const before = await pendingText();
await page.getByRole("button", { name: "확인", exact: true }).first().click();
await page.waitForFunction((b) => {
  const h = [...document.querySelectorAll("h2")].find((x) => x.textContent.includes("PM 확인 대기"));
  return h && Number(h.textContent.match(/\((\d+)\)/)[1]) === b - 1;
}, before);

// Customer Voice HITL: correct one issue (change severity) -> moves from 미검토 to PM 수정
await page.goto(BASE + "/customer-voice");
await page.waitForFunction(() => document.querySelectorAll("canvas").length >= 3); // Pareto, heatmap, severity
if (SHOTS) await page.screenshot({ path: `${SHOTS}/customer-voice-charts.png`, fullPage: false });
const tabCount = async (label) => Number((await page.getByRole("link", { name: label }).textContent()).match(/(\d+)$/)[1]);
const unrev = await tabCount("미검토"), corr = await tabCount("PM 수정");
const first = page.locator("li[data-issue]").first();
const id = await first.getAttribute("data-issue");
const sev = first.locator("select[name=severity]");
const cur = await sev.inputValue();
await sev.selectOption(cur === "1" ? "2" : "1");
await first.locator("select[name=category]").selectOption("ui_ux");
await first.getByRole("button", { name: /저장/ }).click();
await page.waitForFunction(([u, i]) => !document.querySelector(`li[data-issue="${i}"]`) &&
  [...document.querySelectorAll("nav a")].some((a) => a.textContent.startsWith("미검토") && a.textContent.endsWith(String(u - 1))), [unrev, id]);
assert.equal(await tabCount("PM 수정"), corr + 1);
if (SHOTS) await page.screenshot({ path: `${SHOTS}/customer-voice-light.png` });

// Mobile: no horizontal page scroll, menu toggles
const m = await browser.newPage({ viewport: { width: 375, height: 800 } });
await m.goto(BASE + "/data-sources");
await m.getByText("실패 0").waitFor();
assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no horizontal scroll");
await m.goto(BASE + "/customer-voice");
await m.locator("li[data-issue]").first().waitFor();
assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no horizontal scroll (customer-voice)");
await m.goto(BASE + "/data-sources");
await m.getByRole("button", { name: "메뉴" }).click();
await m.getByRole("link", { name: /기회 분석/ }).waitFor();
if (SHOTS) await m.screenshot({ path: `${SHOTS}/data-sources-mobile.png`, fullPage: true });

await browser.close();
assert.deepEqual(errors, [], "console errors");
console.log("smoke OK:", ROUTES.length, "routes, filters, theme, HITL x2, mobile");
