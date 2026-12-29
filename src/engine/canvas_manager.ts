/**
 * canvas_manager.ts — Canvas lifecycle: creation, block mutation, and the
 * three business-integrity audit rules of the 框架庫 §一.2
 * (Business Model Canvas consistency invariants).
 *
 * Audit-rule interpretations (exact semantics implemented here):
 *
 *   Rule 1 — VALUE_PROPOSITION → CUSTOMER_SEGMENTS (STRICT):
 *     Every VALUE_PROPOSITION item must EXPLICITLY link to at least one
 *     CUSTOMER_SEGMENTS item (plan Global Constraints: "every VP links ≥1 CS";
 *     spec 框架庫 §一.2: 每項 VP 必須明確連結至少一個 CS). An item passes
 *     iff its link_to_block_id resolves to the id of an item in the
 *     CUSTOMER_SEGMENTS block. A missing link, a dangling link, or a link to
 *     a non-CS item → ToolError(4001). There is NO shared-canvas fallback:
 *     CS presence elsewhere on the canvas does not substitute for the link.
 *     Note on seeded canvases: createCanvas does not audit at creation, so a
 *     seeded VP (initial_value_proposition, unlinked) makes every later
 *     mutation fail with 4001 until the seed is dealt with. The escape path
 *     is: REMOVE the unlinked seed (rule 1 is vacuously true over an empty
 *     VP block) → ADD CS → ADD linked VP. Pinned by tests/canvas.test.ts.
 *
 *   Rule 2 — REVENUE_STREAMS needs VALUE_PROPOSITION + CHANNELS support:
 *     Canvas-level presence check: if REVENUE_STREAMS has ≥1 item, then both
 *     VALUE_PROPOSITION and CHANNELS must each have ≥1 item.
 *     Rationale: CanvasItem has a single link_to_block_id slot, so item-level
 *     dual support cannot be expressed; the brief's wording ("VP+CH support
 *     present") is read as block-level presence.
 *
 *   Rule 3 — KEY_ACTIVITIES / KEY_RESOURCES need a COST_STRUCTURE cost factor:
 *     Item-level BIDIRECTIONAL id match: a KA or KR item k passes iff there
 *     exists a COST_STRUCTURE item c with c.link_to_block_id === k.id OR
 *     k.link_to_block_id === c.id. Cost items themselves are not audited.
 *     Bidirectional because links may be authored from either side and the
 *     CanvasItem type exposes no directionality.
 *
 * Audit scope: the FULL canvas is audited after every mutation. On violation
 * the canvas is rolled back to its pre-mutation state (deep-copied snapshot)
 * before throwing ToolError(4001, "Canvas_Logic_Conflict").
 */

import { randomUUID } from "node:crypto";
import {
  BLOCK_KEYS,
  VPC_BLOCK_KEYS,
  type BLOCK_KEY,
  type CANVAS_ACTION,
  type CanvasItem,
  type VPC_BLOCK_KEY,
  type VpcItem
} from "../schema/bm_schemas.js";
import { ToolError } from "./errors.js";
import type { Canvas, SessionState, VpcCanvas } from "./session.js";

/** Canvas metadata supplied by the caller of createCanvas. */
export interface CanvasCreateInput {
  title: string;
  industry: string;
  initial_value_proposition?: string;
}

/** Deep-copy a blocks record so a failed audit can be rolled back. */
function cloneBlocks(blocks: Record<BLOCK_KEY, CanvasItem[]>): Record<BLOCK_KEY, CanvasItem[]> {
  const copy = {} as Record<BLOCK_KEY, CanvasItem[]>;
  for (const key of BLOCK_KEYS) {
    copy[key] = blocks[key].map((item) => ({ ...item, tags: item.tags ? [...item.tags] : undefined }));
  }
  return copy;
}

/**
 * Create an empty 9-block canvas attached to the given session.
 *
 * Pure: this function does NOT assign session.canvas — the MCP handler
 * (registerCanvasTools) owns that side effect. The optional
 * initial_value_proposition seeds the VALUE_PROPOSITION block with exactly
 * one item. No integrity audit runs at creation. NOTE: the seeded VP carries
 * no link, so under strict Rule 1 every later mutation fails with 4001 until
 * the seed is removed or replaced with a linked VP (see Rule 1 in the header).
 */
export function createCanvas(session: SessionState, input: CanvasCreateInput): Canvas {
  const blocks = {} as Record<BLOCK_KEY, CanvasItem[]>;
  for (const key of BLOCK_KEYS) {
    blocks[key] = [];
  }
  if (input.initial_value_proposition !== undefined) {
    blocks.VALUE_PROPOSITION = [{ id: randomUUID(), text: input.initial_value_proposition }];
  }
  const now = new Date().toISOString();
  return {
    canvas_id: randomUUID(),
    session_handle: session.handle,
    metadata: {
      title: input.title,
      industry: input.industry,
      version: 1,
      updated_at: now
    },
    blocks
  };
}

function idsOf(items: CanvasItem[]): Set<string> {
  return new Set(items.flatMap((item) => (item.id !== undefined ? [item.id] : [])));
}

/**
 * Rule 1 (STRICT, per plan Global Constraints + spec 框架庫 §一.2): every
 * VALUE_PROPOSITION item must explicitly link to a CUSTOMER_SEGMENTS item.
 * No shared-canvas fallback — an unlinked VP is a violation even when CS
 * items exist elsewhere on the canvas.
 */
function auditValuePropositionLinks(blocks: Record<BLOCK_KEY, CanvasItem[]>): void {
  const csIds = idsOf(blocks.CUSTOMER_SEGMENTS);
  for (const vp of blocks.VALUE_PROPOSITION) {
    if (vp.link_to_block_id === undefined || !csIds.has(vp.link_to_block_id)) {
      throw new ToolError(4001, "Canvas_Logic_Conflict");
    }
  }
}

/** Rule 2: REVENUE_STREAMS items require VALUE_PROPOSITION + CHANNELS support. */
function auditRevenueStreamSupport(blocks: Record<BLOCK_KEY, CanvasItem[]>): void {
  if (blocks.REVENUE_STREAMS.length === 0) return;
  if (blocks.VALUE_PROPOSITION.length === 0 || blocks.CHANNELS.length === 0) {
    throw new ToolError(4001, "Canvas_Logic_Conflict");
  }
}

/** Rule 3: every KEY_ACTIVITIES / KEY_RESOURCES item needs a matching cost factor. */
function auditActivityResourceCosts(blocks: Record<BLOCK_KEY, CanvasItem[]>): void {
  const costItems = blocks.COST_STRUCTURE;
  // ids that cost items link TO (direction B)
  const costLinked = new Set<string>(
    costItems.flatMap((c) => (c.link_to_block_id !== undefined ? [c.link_to_block_id] : []))
  );
  // ids of all cost items (direction A: KA/KR item links TO a cost item)
  const costIds = idsOf(costItems);
  for (const key of ["KEY_ACTIVITIES", "KEY_RESOURCES"] as const) {
    for (const item of blocks[key]) {
      const matched =
        (item.link_to_block_id !== undefined && costIds.has(item.link_to_block_id)) ||
        (item.id !== undefined && costLinked.has(item.id));
      if (!matched) {
        throw new ToolError(4001, "Canvas_Logic_Conflict");
      }
    }
  }
}

/** Full post-mutation audit (all three rules). Throws ToolError(4001). */
export function auditCanvasIntegrity(blocks: Record<BLOCK_KEY, CanvasItem[]>): void {
  auditValuePropositionLinks(blocks);
  auditRevenueStreamSupport(blocks);
  auditActivityResourceCosts(blocks);
}

/**
 * Mutate one block of the canvas, then run the full-canvas integrity audit.
 * On any violation (or on REMOVE of a nonexistent id) the canvas is restored
 * to its pre-mutation state and ToolError(4001, "Canvas_Logic_Conflict") is
 * thrown. Returns the post-mutation block contents.
 */
export function updateBlock(
  canvas: Canvas,
  blockKey: BLOCK_KEY,
  action: CANVAS_ACTION,
  items: CanvasItem[]
): CanvasItem[] {
  // Snapshot for rollback (deep enough: blocks, items, tags arrays).
  const snapshot = cloneBlocks(canvas.blocks);
  const previousUpdatedAt = canvas.metadata.updated_at;

  try {
    if (action === "REMOVE") {
      // Validate BEFORE mutating: every REMOVE item must carry an id that
      // exists in the target block.
      const target = canvas.blocks[blockKey];
      const existing = idsOf(target);
      for (const item of items) {
        if (item.id === undefined || !existing.has(item.id)) {
          throw new ToolError(4001, "Canvas_Logic_Conflict");
        }
      }
      const removing = new Set(items.map((item) => item.id));
      canvas.blocks[blockKey] = target.filter((item) => item.id === undefined || !removing.has(item.id));
    } else if (action === "ADD") {
      canvas.blocks[blockKey] = [
        ...canvas.blocks[blockKey],
        ...items.map((item) => (item.id === undefined ? { ...item, id: randomUUID() } : item))
      ];
    } else {
      // REPLACE_ALL
      canvas.blocks[blockKey] = items.map((item) => (item.id === undefined ? { ...item, id: randomUUID() } : item));
    }

    auditCanvasIntegrity(canvas.blocks);
    canvas.metadata.updated_at = new Date().toISOString();
    return canvas.blocks[blockKey];
  } catch (err) {
    // Roll back: restore the pre-mutation blocks and timestamp.
    canvas.blocks = snapshot;
    canvas.metadata.updated_at = previousUpdatedAt;
    if (err instanceof ToolError) {
      throw err;
    }
    throw new ToolError(4001, "Canvas_Logic_Conflict");
  }
}

/** One batch write-back entry (v1.1 Task 1) — mirrors canvasDiffSchema. */
export interface CanvasDiff {
  block_name: BLOCK_KEY;
  action: CANVAS_ACTION;
  items: CanvasItem[];
}

/**
 * Atomically apply 1–5 diffs to the canvas in a single call (v1.1 Task 1).
 *
 * Each diff is delegated to updateBlock (which does its own per-diff
 * rollback and integrity audit). If ANY diff fails — including a mid-batch
 * integrity-rule violation (4001) or a REMOVE of a nonexistent id — the
 * ENTIRE canvas is restored to its pre-batch snapshot (blocks AND
 * metadata.updated_at), so partial writes never become observable. Returns
 * the full post-batch blocks record as a defensive deep copy, so callers
 * cannot mutate the canvas through the returned value.
 */
export function applyBatchDiff(canvas: Canvas, diffs: CanvasDiff[]): Record<BLOCK_KEY, CanvasItem[]> {
  const snapshot = cloneBlocks(canvas.blocks);
  const previousUpdatedAt = canvas.metadata.updated_at;

  try {
    for (const diff of diffs) {
      updateBlock(canvas, diff.block_name, diff.action, diff.items);
    }
    return cloneBlocks(canvas.blocks);
  } catch (err) {
    // Whole-batch rollback: undo everything updateBlock already applied.
    canvas.blocks = snapshot;
    canvas.metadata.updated_at = previousUpdatedAt;
    if (err instanceof ToolError) {
      throw err;
    }
    throw new ToolError(4001, "Canvas_Logic_Conflict");
  }
}

// ---------------------------------------------------------------------------
// v1.8 T3 (bm-req-vpc-canvas): VPC engine — sibling to the BMC functions
// above, deliberately mirroring their mutation contracts:
//   - single-block REMOVE validates id existence first; failure restores the
//     pre-mutation state and throws 4001 Canvas_Logic_Conflict;
//   - batch diffs apply sequentially; any failure rolls back the ENTIRE
//     batch (blocks + updated_at) and re-throws 4001 (O2 documented
//     semantics — identical to applyBatchDiff).
// Two deliberate divergences (v1.8 design §5-1 / §5-4):
//   1. NO strict cross-item audit — reliever→pain / creator→gain / job_type
//      consistency is optional semantics; link_to_block_id may even point at
//      BMC item ids and is never validated. Structural validation only.
//   2. VPC is deliberately NOT covered by snapshot/rollback protection
//      (bm_canvas_snapshot captures BMC blocks only) — a v1.8 anti-goal,
//      documented here and in session.ts.
// ---------------------------------------------------------------------------

/** Deep-copy a VPC blocks record so a failed mutation can be rolled back. */
function cloneVpcBlocks(blocks: Record<VPC_BLOCK_KEY, VpcItem[]>): Record<VPC_BLOCK_KEY, VpcItem[]> {
  const copy = {} as Record<VPC_BLOCK_KEY, VpcItem[]>;
  for (const key of VPC_BLOCK_KEYS) {
    copy[key] = blocks[key].map((item) => ({ ...item, tags: item.tags ? [...item.tags] : undefined }));
  }
  return copy;
}

/**
 * Create an empty 7-block VPC for the given session.
 *
 * Pure — like createCanvas, this function does NOT assign session.vpc; the
 * MCP handler (registerVpcTools) owns that side effect, and only after the
 * first mutation succeeds (lazy creation, bm-req-vpc-canvas: there is no
 * standalone bm_vpc_create tool).
 */
export function createVpcCanvas(session: SessionState): VpcCanvas {
  const blocks = {} as Record<VPC_BLOCK_KEY, VpcItem[]>;
  for (const key of VPC_BLOCK_KEYS) {
    blocks[key] = [];
  }
  return {
    vpc_id: randomUUID(),
    session_handle: session.handle,
    blocks,
    updated_at: new Date().toISOString()
  };
}

/**
 * Mutate one VPC block (v1.8 T3) — mirrors updateBlock minus the integrity
 * audit (design §5-1: structural validation only). REMOVE validates that
 * every id exists in the target block BEFORE mutating; on failure the VPC is
 * restored to its pre-mutation state (blocks AND updated_at) and 4001 is
 * thrown. Returns the post-mutation block contents.
 */
export function updateVpcBlock(
  vpc: VpcCanvas,
  blockKey: VPC_BLOCK_KEY,
  action: CANVAS_ACTION,
  items: VpcItem[]
): VpcItem[] {
  // Snapshot for rollback (deep enough: blocks, items, tags arrays).
  const snapshot = cloneVpcBlocks(vpc.blocks);
  const previousUpdatedAt = vpc.updated_at;

  try {
    if (action === "REMOVE") {
      // Validate BEFORE mutating: every REMOVE item must carry an id that
      // exists in the target block (same contract as updateBlock).
      const target = vpc.blocks[blockKey];
      const existing = idsOf(target);
      for (const item of items) {
        if (item.id === undefined || !existing.has(item.id)) {
          throw new ToolError(4001, "Canvas_Logic_Conflict");
        }
      }
      const removing = new Set(items.map((item) => item.id));
      vpc.blocks[blockKey] = target.filter((item) => item.id === undefined || !removing.has(item.id));
    } else if (action === "ADD") {
      vpc.blocks[blockKey] = [
        ...vpc.blocks[blockKey],
        ...items.map((item) => (item.id === undefined ? { ...item, id: randomUUID() } : item))
      ];
    } else {
      // REPLACE_ALL
      vpc.blocks[blockKey] = items.map((item) => (item.id === undefined ? { ...item, id: randomUUID() } : item));
    }

    // No auditCanvasIntegrity here — the VPC has no cross-item audit rules
    // (design §5-1). Structural validation (zod) already ran at the handler.
    vpc.updated_at = new Date().toISOString();
    return vpc.blocks[blockKey];
  } catch (err) {
    // Roll back: restore the pre-mutation blocks and timestamp.
    vpc.blocks = snapshot;
    vpc.updated_at = previousUpdatedAt;
    if (err instanceof ToolError) {
      throw err;
    }
    throw new ToolError(4001, "Canvas_Logic_Conflict");
  }
}

/** One batch write-back entry (v1.8 T3) — mirrors vpcDiffSchema/VpcDiffInput. */
export interface VpcDiff {
  block_name: VPC_BLOCK_KEY;
  action: CANVAS_ACTION;
  items: VpcItem[];
}

/**
 * Apply 1–5 diffs to the VPC in a single call (v1.8 T3) — mirrors
 * applyBatchDiff: each diff is delegated to updateVpcBlock; if ANY diff
 * fails (including a mid-batch 4001 or a REMOVE of a nonexistent id) the
 * ENTIRE VPC is restored to its pre-batch snapshot (blocks AND updated_at).
 * Returns the full post-batch blocks record as a defensive deep copy, so
 * callers cannot mutate the VPC through the returned value.
 */
export function applyVpcBatchDiff(vpc: VpcCanvas, diffs: VpcDiff[]): Record<VPC_BLOCK_KEY, VpcItem[]> {
  const snapshot = cloneVpcBlocks(vpc.blocks);
  const previousUpdatedAt = vpc.updated_at;

  try {
    for (const diff of diffs) {
      updateVpcBlock(vpc, diff.block_name, diff.action, diff.items);
    }
    return cloneVpcBlocks(vpc.blocks);
  } catch (err) {
    // Whole-batch rollback: undo everything updateVpcBlock already applied.
    vpc.blocks = snapshot;
    vpc.updated_at = previousUpdatedAt;
    if (err instanceof ToolError) {
      throw err;
    }
    throw new ToolError(4001, "Canvas_Logic_Conflict");
  }
}
