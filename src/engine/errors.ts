/**
 * Custom tool-level error carrying a Spec §五 error code:
 * 4001 Canvas_Logic_Conflict, 4002 Pattern_NotFound, 4003 Session_Expired.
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