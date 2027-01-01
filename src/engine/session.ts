import { randomUUID } from "node:crypto";
import type { BLOCK_KEY, CanvasItem, VPC_BLOCK_KEY, VpcItem } from "../schema/bm_schemas.js";
import type { SimulationRunParams, SimulationRunResult } from "./monte_carlo.js";
import type { MultiRevenueInput, MultiRevenueResult } from "./revenue_streams.js";

/** Canvas shape owned here so the session store can type its state without
 *  importing canvas_manager (which depends on session); Task 3 refines as needed. */
export interface Canvas {
  canvas_id: string;
  session_handle: string;
  metadata: { title: string; industry: string; version: number; updated_at: string };
  blocks: Record<BLOCK_KEY, CanvasItem[]>;
}

/** v1.8 T3 (bm-req-vpc-canvas): Value Proposition Canvas — a sibling canvas
 *  to Canvas, stored on SessionState.vpc. Created lazily by the
 *  bm_vpc_update_block handler on its first successful mutation (there is no
 *  standalone create tool); its 7 blocks follow the VPC convention (customer
 *  side + value map). Deliberately NOT covered by snapshot/rollback (v1.8
 *  anti-goal — see canvas_manager.ts VPC section). */
export interface VpcCanvas {
  vpc_id: string;
  session_handle: string;
  blocks: Record<VPC_BLOCK_KEY, VpcItem[]>;
  updated_at: string;
}

/** v1.1 Task 4: state of the single-file HTML report for a session. */
export interface ReportState {
  version: number;
  generated_at: string;
  finalized: boolean;
  finalized_at: string | null;
  html: string;
}

/** v1.2 Task 2: a named snapshot of one session's canvas blocks. Stored per
 *  session under SessionState.snapshots (keyed by label); `blocks` is a deep
 *  copy taken at snapshot time so later canvas mutations never alias it.
 *  The snapshot map is intentionally unbounded — a session expires after 24h
 *  of inactivity and leaves its snapshots behind with it. */
export interface SnapshotState {
  snapshot_id: string;
  label: string;
  description?: string;
  created_at: string;
  blocks: Record<BLOCK_KEY, CanvasItem[]>;
}

export interface SessionState {
  handle: string;
  createdAt: number;
  canvas: Canvas | null;
  /** Additive (v1.1 Task 4): the latest generated report, if any. Sessions
   *  that never generated a report simply do not carry this field. */
  report?: ReportState;
  /** Additive (v1.2 Task 2): named canvas snapshots, keyed by label. */
  snapshots?: Record<string, SnapshotState>;
  /** Additive (v1.8 T3, bm-req-vpc-canvas): the lazily created VPC —
   *  attached on the first successful bm_vpc_update_block; sessions that
   *  never ran it simply do not carry this field. Not covered by
   *  snapshot/rollback (v1.8 anti-goal, documented in canvas_manager.ts). */
  vpc?: VpcCanvas;
  /** Additive (v1.2 Task 2): the last successful cached-simulation params
   *  and result for this session. Written only when the call carries a
   *  session_handle; absent on sessions that never ran a cached simulation.
   *  v1.2 Task 5 (brief Step 4): widened to a union — bm_multi_revenue_simulation
   *  writes its composite shapes into the same fields. */
  last_simulation_params?: SimulationRunParams | MultiRevenueInput;
  last_simulation_result?: SimulationRunResult | MultiRevenueResult;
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

/** v2.1 R1 (bm-req-session-ttl-sweep): remove every session whose TTL has
 *  elapsed (24h of inactivity, same predicate as the lazy checks in the
 *  tools/resources handlers). Snapshots live inside SessionState and are
 *  released with it. Returns the number of sessions removed. Pure w.r.t.
 *  the injected clock — unit-testable without fake timers. */
export function sweepExpiredSessions(now: number = Date.now()): number {
  let removed = 0;
  for (const [handle, s] of sessions) {
    if (isExpired(s, now)) {
      sessions.delete(handle);
      removed++;
    }
  }
  return removed;
}

/** v1.2 Task 3: snapshot of every session currently in the store. The
 *  resources/list handler enumerates canvas/report URIs from this; purely
 *  additive, existing call sites are untouched. */
export function listSessions(): SessionState[] {
  return [...sessions.values()];
}

// ---------------------------------------------------------------------------
// v1.2 Task 2: snapshot helpers — plain map access over the session's
// snapshot store. Snapshot creation/rollback logic lives in the handler layer
// (handlers/tools.ts) so session.ts stays free of canvas semantics.
// ---------------------------------------------------------------------------

/** All snapshots of a session, in insertion order (empty when none). */
export function listSnapshots(session: SessionState): SnapshotState[] {
  return Object.values(session.snapshots ?? {});
}

/** The snapshot stored under `label`, or undefined when absent. The
 *  Object.hasOwn guard keeps prototype-chain labels ("toString",
 *  "constructor", "__proto__", …) from resolving to inherited members —
 *  they are reported as absent, never silently "found". */
export function getSnapshot(session: SessionState, label: string): SnapshotState | undefined {
  if (session.snapshots === undefined || !Object.hasOwn(session.snapshots, label)) {
    return undefined;
  }
  return session.snapshots[label];
}

/** Store `snapshot` under its label, overwriting any snapshot with the same
 *  label (v1.2 Task 2: same-label re-snapshot overwrites). */
export function setSnapshot(session: SessionState, snapshot: SnapshotState): void {
  if (session.snapshots === undefined) {
    session.snapshots = {};
  }
  // defineProperty instead of plain assignment: a label of "__proto__" would
  // otherwise trigger Object.prototype's __proto__ setter and mutate the map's
  // prototype instead of storing the snapshot as an own key.
  Object.defineProperty(session.snapshots, snapshot.label, {
    value: snapshot,
    writable: true,
    enumerable: true,
    configurable: true
  });
}