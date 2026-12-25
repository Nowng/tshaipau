import { randomUUID } from "node:crypto";
import type { BLOCK_KEY, CanvasItem } from "../schema/bm_schemas.js";

/** Canvas shape owned here so the session store can type its state without
 *  importing canvas_manager (which depends on session); Task 3 refines as needed. */
export interface Canvas {
  canvas_id: string;
  session_handle: string;
  metadata: { title: string; industry: string; version: number; updated_at: string };
  blocks: Record<BLOCK_KEY, CanvasItem[]>;
}

/** v1.1 Task 4: state of the single-file HTML report for a session. */
export interface ReportState {
  version: number;
  generated_at: string;
  finalized: boolean;
  finalized_at: string | null;
  html: string;
}

export interface SessionState {
  handle: string;
  createdAt: number;
  canvas: Canvas | null;
  /** Additive (v1.1 Task 4): the latest generated report, if any. Sessions
   *  that never generated a report simply do not carry this field. */
  report?: ReportState;
}

/** Spec §三: TTL 24h; "more than 24h without activity" is expired. */
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const sessions = new Map<string, SessionState>();

export function createSession(): string {
  const handle = `bmsess_${randomUUID()}`;
  sessions.set(handle, { handle, createdAt: Date.now(), canvas: null });
  return handle;
}

export function getSession(handle: string): SessionState | null {
  return sessions.get(handle) ?? null;
}

export function touchSession(handle: string): void {
  const s = sessions.get(handle);
  if (s) s.createdAt = Date.now();
}

export function isExpired(s: SessionState, now: number = Date.now()): boolean {
  return now - s.createdAt > SESSION_TTL_MS;
}

/** v1.2 Task 3: snapshot of every session currently in the store. The
 *  resources/list handler enumerates canvas/report URIs from this; purely
 *  additive, existing call sites are untouched. */
export function listSessions(): SessionState[] {
  return [...sessions.values()];
}