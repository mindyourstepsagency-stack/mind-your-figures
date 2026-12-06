import { describe, expect, it } from "vitest";
import { createLeadPlan, readLeadPlan } from "@/lib/lead-plan";

describe("lead and client plan together", () => {
  it("keeps the complete matching plan and situation when a new lead is saved", () => {
    const saved = createLeadPlan({ name: "Testbedrijf", sector: "bouw", hasWebsite: false, pains: ["review"], channels: ["E-mail"], ai: "Anthropic" });
    const restored = readLeadPlan(JSON.parse(JSON.stringify(saved)));
    expect(restored?.input).toEqual({ name: "Testbedrijf", sector: "bouw", hasWebsite: false, pains: ["review"], channels: ["E-mail"], ai: "Anthropic" });
    expect(restored?.plan.steps.map((s) => s.d)).toEqual(["Diagnose", "Website", "Automations", "Onderhoud"]);
    expect(restored?.plan.workflows.map((w) => w[1])).toEqual(["mys-afspraak-voltooid"]);
    expect(restored?.plan.text).toBe(saved.plan.text);
  });
  it("supports older leads without a saved plan", () => {
    expect(readLeadPlan(null)).toBeNull();
    expect(readLeadPlan({ input: {} })).toBeNull();
  });
});