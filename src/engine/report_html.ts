import type { BLOCK_KEY } from "../schema/bm_schemas.js";
import { renderCanvasSvg } from "./canvas_svg.js";
import type { Canvas, ReportState, SessionState, VpcCanvas } from "./session.js";
import { renderVpcSvg } from "./vpc_svg.js";

/**
 * engine/report_html.ts — pure HTML report generator (v1.1 Task 4).
 *
 * generateReportHtml() is a pure string function: it reads the session's
 * canvas and assembles a single-file HTML document — embedded nine-block SVG
 * (Task 3's renderCanvasSvg), an inline <style> (no external stylesheet),
 * 繁體中文 labels, and A4-friendly @media print rules. No external resource
 * is ever referenced, and every dynamic string goes through escapeHtml, so
 * hostile item text can never inject markup.
 *
 * v1.8 T4 (bm-req-vpc-render): when session.vpc exists, an additive VPC
 * section (embedded renderVpcSvg) follows the BMC sections; sessions
 * without a VPC produce byte-identical HTML to v1.7 (design goal 4 — pure
 * additive integration, no golden file needed).
 *
 * The module also owns finalizeReport() (pure lock + timestamp) so the tool
 * handler stays a thin state machine.
 */

/** Top row of the canvas, left to right — mirrors canvas_svg.ts layout. */
export const REPORT_TOP_ROW: readonly BLOCK_KEY[] = [
  "KEY_PARTNERS",
  "KEY_ACTIVITIES",
  "VALUE_PROPOSITION",
  "CUSTOMER_RELATIONSHIPS",
  "CUSTOMER_SEGMENTS"
];

/** Bottom row of the canvas, left to right (standard Osterwalder order). */
export const REPORT_BOTTOM_ROW: readonly BLOCK_KEY[] = [
  "KEY_RESOURCES",
  "CHANNELS",
  "REVENUE_STREAMS",
  "COST_STRUCTURE"
];

/** Canonical report section order: top row, then bottom row. */
export const REPORT_BLOCK_ORDER: readonly BLOCK_KEY[] = [
  ...REPORT_TOP_ROW,
  ...REPORT_BOTTOM_ROW
];

/** 繁體中文 labels — same wording as canvas_svg.ts and the tool descriptions. */
const BLOCK_LABELS: Record<BLOCK_KEY, string> = {
  KEY_PARTNERS: "關鍵夥伴",
  KEY_ACTIVITIES: "關鍵活動",
  VALUE_PROPOSITION: "價值主張",
  CUSTOMER_RELATIONSHIPS: "顧客關係",
  CUSTOMER_SEGMENTS: "目標客群",
  KEY_RESOURCES: "關鍵資源",
  CHANNELS: "通路",
  REVENUE_STREAMS: "收益流",
  COST_STRUCTURE: "成本結構"
};

/** Shown in place of an item list when a block holds no items. */
const EMPTY_BLOCK_TEXT = "（空白區塊）";

/** Base screen styles — inline so the report stays one self-contained file. */
const BASE_CSS = `
      body { font-family: "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", Arial, sans-serif; margin: 24px; color: #222222; background: #ffffff; }
      h1 { font-size: 22px; margin: 0 0 4px; }
      h2 { font-size: 17px; margin: 24px 0 8px; }
      h3 { font-size: 14px; margin: 0 0 8px; }
      .meta { color: #555555; font-size: 13px; margin: 0 0 16px; }
      .canvas svg { max-width: 100%; height: auto; }
      main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
      .block { border: 1px solid #cccccc; border-radius: 6px; padding: 10px 12px; background: #fafafa; }
      .block ul { margin: 0; padding-left: 18px; font-size: 13px; }
      .block li { margin-bottom: 4px; }
      footer { margin-top: 24px; color: #888888; font-size: 12px; }
`;

/**
 * Print CSS: A4 page setup plus @media print refinements. Exported so tests
 * (and any future consumer) can pin the print contract.
 */
export const PRINT_CSS = `
      @page { size: A4; margin: 12mm; }
      @media print {
        body { margin: 0; }
        main { grid-template-columns: repeat(2, 1fr); }
        .block { break-inside: avoid; }
      }
`;

/**
 * Escape a raw string for inclusion in HTML text content.
 * `&` must be replaced first so later replacements are not double-escaped.
 * Apostrophes use the numeric reference &#39; (valid in both HTML4 and HTML5).
 */
export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}

/** Render one report section: block title (繁中 label + key) and item list. */
function renderSection(canvas: Canvas, key: BLOCK_KEY): string {
  const items = canvas.blocks[key];
  const listItems =
    items.length === 0
      ? `        <li>${EMPTY_BLOCK_TEXT}</li>`
      : items.map((item) => `        <li>${escapeHtml(item.text)}</li>`).join("\n");
  return [
    `    <article class="block">`,
    `      <h3>${BLOCK_LABELS[key]} ${key}</h3>`,
    "      <ul>",
    listItems,
    "      </ul>",
    "    </article>"
  ].join("\n");
}

/**
 * v1.8 T4 (bm-req-vpc-render): the additive VPC report section. Embeds the
 * three-column VPC SVG (pre-escaped by renderVpcSvg, exactly like the canvas
 * section embeds renderCanvasSvg). Reuses the .canvas class so the existing
 * `svg { max-width: 100% }` rule scales it without touching BASE_CSS — the
 * no-VPC path must stay byte-identical to v1.7 (design goal 4).
 */
function renderVpcSection(vpc: VpcCanvas): string {
  return [
    '  <section class="canvas vpc">',
    "    <h2>價值主張圖板（VPC）</h2>",
    renderVpcSvg(vpc),
    "  </section>"
  ].join("\n");
}

/**
 * Render the session's canvas state as a complete single-file HTML document.
 *
 * The output starts with `<!DOCTYPE html>`, embeds the Task 3 SVG canvas,
 * carries all styles inline, and references no external resource. Every
 * user-supplied string (canvas metadata, item text, session handle) goes
 * through escapeHtml. Throws when the session has no canvas — the tool layer
 * gates that case with 4003 before calling in.
 */
export function generateReportHtml(session: SessionState): string {
  const canvas = session.canvas;
  if (canvas === null) {
    throw new Error("generateReportHtml: session has no canvas");
  }

  const title = escapeHtml(canvas.metadata.title);
  const industry = escapeHtml(canvas.metadata.industry);
  const version = escapeHtml(String(canvas.metadata.version));
  const updatedAt = escapeHtml(canvas.metadata.updated_at);

  const sections = REPORT_BLOCK_ORDER.map((key) => renderSection(canvas, key)).join("\n");

  return [
    "<!DOCTYPE html>",
    '<html lang="zh-Hant">',
    "<head>",
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `  <title>商業模式圖板報告 — ${title}</title>`,
    "  <style>",
    BASE_CSS,
    PRINT_CSS,
    "  </style>",
    "</head>",
    "<body>",
    "  <header>",
    "    <h1>商業模式圖板報告</h1>",
    `    <p class="meta">專案：${title}　｜　產業：${industry}　｜　圖板版本：${version}　｜　更新時間：${updatedAt}</p>`,
    "  </header>",
    '  <section class="canvas">',
    "    <h2>九宮格總覽</h2>",
    renderCanvasSvg(canvas),
    "  </section>",
    "  <main>",
    sections,
    "  </main>",
    // v1.8 T4 (bm-req-vpc-render): purely additive — the VPC section is
    // present only when the session carries a VPC; without one the HTML is
    // byte-identical to the v1.7 output (design goal 4).
    ...(session.vpc !== undefined ? [renderVpcSection(session.vpc)] : []),
    "  <footer>",
    `    <p>session：${escapeHtml(session.handle)}</p>`,
    "  </footer>",
    "</body>",
    "</html>",
    ""
  ].join("\n");
}

/**
 * Finalize a generated report: lock it (finalized = true) and stamp the
 * finalization time. Pure — returns a new ReportState; the input is not
 * mutated.
 */
export function finalizeReport(report: ReportState): ReportState {
  return {
    ...report,
    finalized: true,
    finalized_at: new Date().toISOString()
  };
}