import { describe, it, expect } from "vitest";
import {
  createSession,
  getSession,
  touchSession,
  isExpired
} from "../src/engine/session.js";
import { ToolError } from "../src/engine/errors.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("createSession", () => {
  it("returns a handle matching bmsess_<uuidv4> format", () => {
    const handle = createSession();
    expect(handle).toMatch(/^bmsess_[0-9a-f-]{36}$/);
  });

  it("returns a different handle on each call (uuid, not hardcoded)", () => {
    expect(createSession()).not.toBe(createSession());
  });

  it("registers a retrievable session with canvas null", () => {
    const handle = createSession();
    const s = getSession(handle);
    expect(s).not.toBeNull();
    expect(s!.handle).toBe(handle);
    expect(s!.canvas).toBeNull();
    expect(typeof s!.createdAt).toBe("number");
  });
});

describe("getSession", () => {
  it("returns null for an unknown handle (never invents a session)", () => {
    expect(getSession("bmsess_00000000-0000-4000-8000-000000000000")).toBeNull();
  });

  it("returns null for the empty string", () => {
    expect(getSession("")).toBeNull();
  });
});

describe("touchSession", () => {
  it("refreshes createdAt so an idle session survives past the TTL", () => {
    const handle = createSession();
    const s = getSession(handle)!;
    // Wind createdAt back past the TTL so the session would be expired.
    s.createdAt -= DAY_MS + 1000;
    expect(isExpired(getSession(handle)!, Date.now())).toBe(true);

    const before = Date.now();
    touchSession(handle);
    expect(getSession(handle)!.createdAt).toBeGreaterThanOrEqual(before);
    expect(isExpired(getSession(handle)!, before)).toBe(false);
  });

  it("is a no-op for an unknown handle (does not throw)", () => {
    expect(() => touchSession("bmsess_00000000-0000-4000-8000-000000000000")).not.toThrow();
  });
});

describe("isExpired", () => {
  const state = (createdAt: number) => ({
    handle: "bmsess_00000000-0000-4000-8000-000000000000",
    createdAt,
    canvas: null
  });

  it("is not expired at exactly 24h old (TTL is 'more than 24h')", () => {
    expect(isExpired(state(1_000_000), 1_000_000 + DAY_MS)).toBe(false);
  });

  it("is expired at 24h + 1s old (injected clock)", () => {
    expect(isExpired(state(1_000_000), 1_000_000 + DAY_MS + 1000)).toBe(true);
  });

  it("is not expired for a just-created session", () => {
    const now = Date.now();
    expect(isExpired(state(now), now)).toBe(false);
  });

  it("defaults the clock to Date.now() when no now is passed", () => {
    expect(isExpired(state(Date.now() - DAY_MS - 1))).toBe(true);
    expect(isExpired(state(Date.now()))).toBe(false);
  });
});

describe("ToolError", () => {
  it("carries the custom code and message on an Error instance", () => {
    const e = new ToolError(4003, "Session_Expired");
    expect(e).toBeInstanceOf(Error);
    expect(e.code).toBe(4003);
    expect(e.message).toBe("Session_Expired");
  });
});