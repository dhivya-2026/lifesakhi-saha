import { describe, it, expect } from "vitest";
import { canAcceptOperationalShifts } from "../pages/SahaDashboardPage";
import fs from "node:fs";
import path from "node:path";

describe("lifesakhi-saha — Verification & Security", () => {
  it("blocks unverified Saha applicants from operational shift check-ins", () => {
    expect(canAcceptOperationalShifts("pending")).toBe(false);
    expect(canAcceptOperationalShifts("rejected")).toBe(false);
    expect(canAcceptOperationalShifts(null)).toBe(false);
    expect(canAcceptOperationalShifts("verified")).toBe(true);
  });

  it("never exposes service_role keys in frontend env example", () => {
    const envEx = fs.readFileSync(path.resolve(process.cwd(), ".env.example"), "utf-8");
    expect(envEx).not.toContain("SERVICE_ROLE");
  });
});
