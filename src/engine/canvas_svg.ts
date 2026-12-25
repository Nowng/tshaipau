import type { BLOCK_KEY } from "../schema/bm_schemas.js";
import type { Canvas } from "./session.js";

/**
 * engine/canvas_svg.ts — pure SVG renderer for the Business Model Canvas (v1.1 Task 3).
 *
 * renderCanvasSvg() is a pure string function: it reads the Canvas shape and
 * returns a self-contained SVG document. No DOM, no side effects, no engine
 * imports beyond types — the same output feeds the bm_canvas_render tool and
 * (Task 4) the HTML report.
 *
 * Layout (classic Osterwalder BMC):
 *   top row:    KEY_PARTNERS | KEY_ACTIVITIES | VALUE_PROPOSITION |
 *               CUSTOMER_RELATIONSHIPS | CUSTOMER_SEGMENTS
 *   bottom row: KEY_RESOURCES | CHANNELS | REVENUE_STREAMS | COST_STRUCTURE
 *
 * Shading contract pinned by the plan: empty block body #eeeeee, has-content
 * body #d4edda, title bar #f5f5f5. Each block shows at most 6 items; when a
 * block holds more, a 「⋯ 共 N 項」 marker line replaces the overflow.
 */

/** Optional size overrides for the generated SVG document. */
export interface CanvasSvgOptions {
  width?: number;
  height?: number;
}

const DEFAULT_WIDTH = 1200;
const MARGIN = 20;
const COL_GAP = 10;
const ROW_GAP = 10;
const TITLE_BAR_HEIGHT = 28;
const BLOCK_PAD = 8;
const ITEM_LINE_HEIGHT = 18;
const MAX_ITEMS_PER_BLOCK = 6;

/** Fixed block height: title bar + top pad + 6 item lines + overflow line + bottom pad. */
const BLOCK_HEIGHT =
  TITLE_BAR_HEIGHT +
  BLOCK_PAD * 2 +
  (MAX_ITEMS_PER_BLOCK + 1) * ITEM_LINE_HEIGHT;

/** Top row, left to right. */
const TOP_ROW: readonly BLOCK_KEY[] = [
  "KEY_PARTNERS",
  "KEY_ACTIVITIES",
  "VALUE_PROPOSITION",
  "CUSTOMER_RELATIONSHIPS",
  "CUSTOMER_SEGMENTS"
];

/** Bottom row, left to right (standard Osterwalder order: CHANNELS sits
 *  between KEY_RESOURCES and REVENUE_STREAMS). */
const BOTTOM_ROW: readonly BLOCK_KEY[] = [
  "KEY_RESOURCES",
  "CHANNELS",
  "REVENUE_STREAMS",
  "COST_STRUCTURE"
];

/** 繁體中文 labels matching the wording used by the prompts and tool descriptions. */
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

const FILL_EMPTY = "#eeeeee";
const FILL_FILLED = "#d4edda";
const FILL_TITLE_BAR = "#f5f5f5";
const STROKE = "#999999";

/**
 * Escape a raw string for inclusion in XML text/attribute content.
 * `&` must be replaced first so later replacements are not double-escaped.
 */
export function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&apos;");
}

/** Render one block: body rect, title bar, up to 6 item lines, overflow marker. */
function renderBlock(canvas: Canvas, key: BLOCK_KEY, x: number, y: number, w: number): string {
  const items = canvas.blocks[key];
  const hasContent = items.length > 0;
  const bodyFill = hasContent ? FILL_FILLED : FILL_EMPTY;
  const shown = items.slice(0, MAX_ITEMS_PER_BLOCK);

  const lines: string[] = [
    "<g>",
    `<rect x="${x}" y="${y}" width="${w}" height="${BLOCK_HEIGHT}" fill="${bodyFill}" stroke="${STROKE}" />`,
    `<rect x="${x}" y="${y}" width="${w}" height="${TITLE_BAR_HEIGHT}" fill="${FILL_TITLE_BAR}" stroke="${STROKE}" />`,
    `<text x="${x + BLOCK_PAD}" y="${y + 18}" font-size="12" font-weight="bold">${escapeXml(`${BLOCK_LABELS[key]} ${key}`)}</text>`
  ];

  shown.forEach((item, i) => {
    const baseline = y + TITLE_BAR_HEIGHT + BLOCK_PAD + (i + 0.75) * ITEM_LINE_HEIGHT;
    lines.push(
      `<text x="${x + BLOCK_PAD}" y="${baseline}" font-size="11">${escapeXml(item.text)}</text>`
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
 * Render the session canvas as a complete SVG document string.
 *
 * The output starts with `<svg` and carries an explicit width/height/viewBox;
 * every user-supplied string (block labels are fixed, item text is not) goes
 * through escapeXml so hostile item text can never inject markup.
 */
export function renderCanvasSvg(canvas: Canvas, opts: CanvasSvgOptions = {}): string {
  const width = opts.width ?? DEFAULT_WIDTH;
  const height = opts.height ?? MARGIN * 2 + BLOCK_HEIGHT * 2 + ROW_GAP;

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, 'Noto Sans TC', sans-serif">`
  ];

  const topColWidth =
    (width - MARGIN * 2 - COL_GAP * (TOP_ROW.length - 1)) / TOP_ROW.length;
  const bottomColWidth =
    (width - MARGIN * 2 - COL_GAP * (BOTTOM_ROW.length - 1)) / BOTTOM_ROW.length;

  const topY = MARGIN;
  const bottomY = MARGIN + BLOCK_HEIGHT + ROW_GAP;

  TOP_ROW.forEach((key, i) => {
    parts.push(renderBlock(canvas, key, MARGIN + i * (topColWidth + COL_GAP), topY, topColWidth));
  });
  BOTTOM_ROW.forEach((key, i) => {
    parts.push(
      renderBlock(canvas, key, MARGIN + i * (bottomColWidth + COL_GAP), bottomY, bottomColWidth)
    );
  });

  parts.push("</svg>");
  return parts.join("\n");
}