import { describe, it, expect } from "vitest";
import { canAcceptOperationalShifts, SAHA_AVAILABILITY_STATES } from "../pages/SahaDashboardPage";
import fs from "node:fs";
import path from "node:path";

describe("lifesakhi-saha — Verification, Availability States & Security", () => {
  it("blocks unverified Saha applicants from operational shift check-ins", () => {
    expect(canAcceptOperationalShifts("pending")).toBe(false);
    expect(canAcceptOperationalShifts("rejected")).toBe(false);
    expect(canAcceptOperationalShifts(null)).toBe(false);
    expect(canAcceptOperationalShifts("verified")).toBe(true);
  });

  it("supports all 8 canonical availability states", () => {
    expect(SAHA_AVAILABILITY_STATES).toEqual([
      "available",
      "busy",
      "on_break",
      "on_leave",
      "unavailable",
      "pending_confirmation",
      "offline",
      "emergency",
    ]);
  });

  it("never exposes service_role keys in frontend env example", () => {
    const envEx = fs.readFileSync(path.resolve(process.cwd(), ".env.example"), "utf-8");
    expect(envEx).not.toContain("SERVICE_ROLE");
  });
});
