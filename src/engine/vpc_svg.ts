import type { VPC_BLOCK_KEY } from "../schema/bm_schemas.js";
import type { VpcCanvas } from "./session.js";
import { escapeXml } from "./canvas_svg.js";

/**
 * engine/vpc_svg.ts — pure SVG renderer for the Value Proposition Canvas
 * (v1.8 T4, bm-req-vpc-render).
 *
 * renderVpcSvg() is a pure string function: it reads the VpcCanvas shape and
 * returns a self-contained SVG document. No DOM, no side effects — the same
 * output feeds the bm_vpc_render tool and (T4) the additive HTML report
 * section. Mirrors canvas_svg.ts contracts exactly: escapeXml on every
 * dynamic string, shading contract (empty block body #eeeeee, has-content
 * body #d4edda, title bar #f5f5f5), at most 6 items per block with a
 * 「⋯ 共 N 項」 overflow marker. Pixel details are free; the contract is not.
 *
 * Layout (three columns, design §4.7):
 *   left   (value map): PRODUCTS_SERVICES / PAIN_RELIEVERS / GAIN_CREATORS
 *                       stacked top to bottom
 *   middle (customer):  CUSTOMER_JOBS / PAINS / GAINS stacked top to bottom —
 *                       items carry a 【功能】/【社交】/【情感】 prefix when
 *                       job_type is present (optional semantics, never
 *                       enforced — design §5-1)
 *   right  (customer):  CUSTOMER_SEGMENTS — a single tall block spanning the
 *                       full stack height
 */

const DEFAULT_WIDTH = 1200;
const MARGIN = 20;
const COL_GAP = 10;
const ROW_GAP = 10;
const TITLE_BAR_HEIGHT = 28;
const BLOCK_PAD = 8;
const ITEM_LINE_HEIGHT = 18;
const MAX_ITEMS_PER_BLOCK = 6;

/** Fixed block height: same formula as canvas_svg.ts. */
const BLOCK_HEIGHT =
  TITLE_BAR_HEIGHT +
  BLOCK_PAD * 2 +
  (MAX_ITEMS_PER_BLOCK + 1) * ITEM_LINE_HEIGHT;

/** Left column (value map), top to bottom. */
const VALUE_COL: readonly VPC_BLOCK_KEY[] = [
  "PRODUCTS_SERVICES",
  "PAIN_RELIEVERS",
  "GAIN_CREATORS"
];

/** Middle column (customer side), top to bottom. */
const CUSTOMER_COL: readonly VPC_BLOCK_KEY[] = ["CUSTOMER_JOBS", "PAINS", "GAINS"];

/** 繁體中文 labels matching the wording used by the prompts and tool descriptions. */
const BLOCK_LABELS: Record<VPC_BLOCK_KEY, string> = {
  CUSTOMER_JOBS: "顧客任務",
  PAINS: "痛點",
  GAINS: "收益",
  CUSTOMER_SEGMENTS: "目標客群",
  PRODUCTS_SERVICES: "產品與服務",
  PAIN_RELIEVERS: "痛點緩解方案",
  GAIN_CREATORS: "收益創建方案"
};

/** job_type prefixes for CUSTOMER_JOBS items (design §4.7) — applied
 *  whenever job_type is present, in any block (structural, not enforced). */
const JOB_TYPE_PREFIXES: Record<string, string> = {
  functional: "【功能】",
  social: "【社交】",
  emotional: "【情感】"
};

const FILL_EMPTY = "#eeeeee";
const FILL_FILLED = "#d4edda";
const FILL_TITLE_BAR = "#f5f5f5";
const STROKE = "#999999";

/** Render one VPC block: body rect, title bar, up to 6 item lines, overflow marker. */
function renderBlock(
  vpc: VpcCanvas,
  key: VPC_BLOCK_KEY,
  x: number,
  y: number,
  w: number,
  h: number
): string {
  const items = vpc.blocks[key];
  const hasContent = items.length > 0;
  const bodyFill = hasContent ? FILL_FILLED : FILL_EMPTY;
  const shown = items.slice(0, MAX_ITEMS_PER_BLOCK);

  const lines: string[] = [
    "<g>",
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bodyFill}" stroke="${STROKE}" />`,
    `<rect x="${x}" y="${y}" width="${w}" height="${TITLE_BAR_HEIGHT}" fill="${FILL_TITLE_BAR}" stroke="${STROKE}" />`,
    `<text x="${x + BLOCK_PAD}" y="${y + 18}" font-size="12" font-weight="bold">${escapeXml(`${BLOCK_LABELS[key]} ${key}`)}</text>`
  ];

  shown.forEach((item, i) => {
    const prefix = item.job_type !== undefined ? JOB_TYPE_PREFIXES[item.job_type] : "";
    const baseline = y + TITLE_BAR_HEIGHT + BLOCK_PAD + (i + 0.75) * ITEM_LINE_HEIGHT;
    lines.push(
      `<text x="${x + BLOCK_PAD}" y="${baseline}" font-size="11">${escapeXml(`${prefix}${item.text}`)}</text>`
    );
  });

  if (items.length > MAX_ITEMS_PER_BLOCK) {
    const baseline =
      y + TITLE_BAR_HEIGHT + BLOCK_PAD + (MAX_ITEMS_PER_BLOCK + 0.75) * ITEM_LINE_HEIGHT;
    lines.push(
      `<text x="${x + BLOCK_PAD}" y="${baseline}" font-size="11">⋯ 共 ${items.length} 項</text>`
    );
  }

  lines.push("</g>");
  return lines.join("\n");
}

/**
 * Render the session's VPC as a complete SVG document string.
 *
 * The output starts with `<svg` and carries an explicit width/height/viewBox;
 * every user-supplied string (block labels are fixed, item text is not) goes
 * through escapeXml (canvas_svg's contract) so hostile item text can never
 * inject markup.
 */
export function renderVpcSvg(vpc: VpcCanvas): string {
  const width = DEFAULT_WIDTH;
  const colWidth = (width - MARGIN * 2 - COL_GAP * 2) / 3;
  const stackHeight = BLOCK_HEIGHT * 3 + ROW_GAP * 2;
  const height = MARGIN * 2 + stackHeight;

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, 'Noto Sans TC', sans-serif">`
  ];

  const colX = (col: number): number => MARGIN + col * (colWidth + COL_GAP);
  const rowY = (row: number): number => MARGIN + row * (BLOCK_HEIGHT + ROW_GAP);

  VALUE_COL.forEach((key, i) => {
    parts.push(renderBlock(vpc, key, colX(0), rowY(i), colWidth, BLOCK_HEIGHT));
  });
  CUSTOMER_COL.forEach((key, i) => {
    parts.push(renderBlock(vpc, key, colX(1), rowY(i), colWidth, BLOCK_HEIGHT));
  });
  // Right column: CUSTOMER_SEGMENTS as a single tall block spanning the stack.
  parts.push(renderBlock(vpc, "CUSTOMER_SEGMENTS", colX(2), MARGIN, colWidth, stackHeight));

  parts.push("</svg>");
  return parts.join("\n");
}