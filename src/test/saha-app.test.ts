import { describe, it, expect, beforeEach } from "vitest";
import { canAcceptOperationalShifts, SAHA_AVAILABILITY_STATES } from "../pages/SahaDashboardPage";
import { getSahaCopy, SAHA_LANGUAGES } from "../lib/sahaI18n";
import {
  clearSahaLocalCache,
  enqueueChecklistUpdate,
  getQueuedChecklists,
  removeQueuedChecklist,
} from "../lib/sahaOffline";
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

describe("lifesakhi-saha — Multilingual Support & Offline Sync Queue", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    };
    clearSahaLocalCache();
  });

  it("provides localized UI strings for English, Tamil, Kannada, Telugu & Malayalam", () => {
    expect(SAHA_LANGUAGES.map((l) => l.code)).toEqual(["en", "ta", "kn", "te", "ml"]);
    expect(getSahaCopy("en").greeting).toBe("Namaste");
    expect(getSahaCopy("ta").greeting).toBe("வணக்கம்");
    expect(getSahaCopy("kn").greeting).toBe("ನಮಸ್ಕಾರ");
    expect(getSahaCopy("te").greeting).toBe("నమస్కారం");
    expect(getSahaCopy("ml").greeting).toBe("നമസ്കാരം");
  });

  it("queues checklist completions without duplicates and clears cleanly after sync", () => {
    enqueueChecklistUpdate({
      booking_id: "BK-100",
      attendant_id: "SAHA-1",
      checklist_item_id: "item-1",
      item_label: "Arrival & safety greeting",
    });
    const deduped = enqueueChecklistUpdate({
      booking_id: "BK-100",
      attendant_id: "SAHA-1",
      checklist_item_id: "item-1",
      item_label: "Arrival & safety greeting",
    });
    expect(deduped).toHaveLength(1);
    removeQueuedChecklist(deduped[0].id);
    expect(getQueuedChecklists()).toHaveLength(0);
  });
});
