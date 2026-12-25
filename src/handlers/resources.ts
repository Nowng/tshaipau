import { renderCanvasSvg } from "../engine/canvas_svg.js";
import { isExpired, type SessionState } from "../engine/session.js";

/**
 * v1.2 Task 3: native MCP resources for canvas snapshots and the latest
 * report. Pure functions only — the server wiring (src/server.ts) supplies
 * the session source and maps errors onto the MCP standard error path.
 */

/** One entry of a resources/list response. */
export interface ResourceEntry {
  uri: string;
  name: string;
  mimeType: string;
  description?: string;
}

/**
 * Raised for unknown URIs, unknown handles, null canvases, and missing
 * reports. The SDK's ErrorCode has no ResourceNotFound member, so per the
 * brief this plain Error is mapped by the handler to McpError(InvalidParams)
 * — the SDK's own "resource not found" convention — introducing no new
 * error code.
 */
export class ResourceNotFoundError extends Error {
  constructor(uri: string) {
    super(`找不到資源：${uri}`);
    this.name = "ResourceNotFoundError";
  }
}

const CANVAS_URI = /^tshaipau:\/\/canvas\/([^/]+)\/(svg|json)$/;
const REPORT_URI = /^tshaipau:\/\/report\/([^/]+)\/latest\.html$/;

/**
 * List resources for the given sessions.
 *
 * Expired sessions (isExpired) are skipped entirely. Per live session the
 * canvas svg + json URIs are always emitted; the report URI is emitted only
 * when the session actually carries a report (Q3 ratified: no dead URIs).
 */
export function listCanvasResources(
  sessions: SessionState[],
  now: number = Date.now()
): ResourceEntry[] {
  const entries: ResourceEntry[] = [];
  for (const session of sessions) {
    if (isExpired(session, now)) continue;
    const { handle } = session;
    entries.push(
      {
        uri: `tshaipau://canvas/${handle}/svg`,
        name: `圖板 SVG（${handle}）`,
        mimeType: "image/svg+xml",
        description: `會話 ${handle} 的商業模式圖板 SVG 快照`
      },
      {
        uri: `tshaipau://canvas/${handle}/json`,
        name: `圖板 JSON（${handle}）`,
        mimeType: "application/json",
        description: `會話 ${handle} 的商業模式圖板 JSON 快照`
      }
    );
    if (session.report) {
      entries.push({
        uri: `tshaipau://report/${handle}/latest.html`,
        name: `最新報告（${handle}）`,
        mimeType: "text/html",
        description: `會話 ${handle} 的最新單頁 HTML 報告`
      });
    }
  }
  return entries;
}

/**
 * Read a single resource URI.
 *
 * `lookup` resolves a handle to its session (null when unknown). Unknown
 * URI shapes, unknown handles, null canvases, and missing reports all
 * raise ResourceNotFoundError; the server maps it to the MCP standard
 * error path.
 */
export function readResourceUri(
  uri: string,
  lookup: (handle: string) => SessionState | null
): { mimeType: string; text: string } {
  const canvasMatch = CANVAS_URI.exec(uri);
  if (canvasMatch) {
    const [, handle, kind] = canvasMatch;
    const session = lookup(handle);
    if (!session || session.canvas === null) throw new ResourceNotFoundError(uri);
    if (kind === "svg") {
      return { mimeType: "image/svg+xml", text: renderCanvasSvg(session.canvas) };
    }
    return { mimeType: "application/json", text: JSON.stringify(session.canvas) };
  }
  const reportMatch = REPORT_URI.exec(uri);
  if (reportMatch) {
    const [, handle] = reportMatch;
    const session = lookup(handle);
    if (!session || !session.report) throw new ResourceNotFoundError(uri);
    return { mimeType: "text/html", text: session.report.html };
  }
  throw new ResourceNotFoundError(uri);
}