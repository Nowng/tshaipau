/**
 * Custom tool-level error carrying a Spec §五 error code. Codes are frozen
 * by the v1.1 policy; messages split by cause since v1.6.1:
 * 4001 Canvas_Logic_Conflict (canvas domain) / Report_Already_Finalized /
 * Report_Not_Generated (report domain); 4002 Pattern_NotFound /
 * Snapshot_NotFound; 4003 Session_Not_Found / Session_Expired /
 * Session_No_Canvas.
 */
export class ToolError extends Error {
  constructor(
    public code: 4001 | 4002 | 4003,
    message: string
  ) {
    super(message);
    this.name = "ToolError";
  }
}