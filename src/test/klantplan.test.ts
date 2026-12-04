import { describe, expect, it } from "vitest";
import { buildPlan, fillScript, searchKb } from "@/lib/klantplan";

const base = { name: "Bakkerij X", sector: "bouw", hasWebsite: true, pains: [], channels: ["SMS"], ai: "Anthropic" };
describe("klantplan", () => {
  it("no website adds the Website step", () => {
    expect(buildPlan({ ...base, hasWebsite: false }).steps.map((s) => s.d)).toEqual(["Diagnose", "Website", "Onderhoud"]);
  });
  it("lead pain adds booking + automations and workflows 01/02", () => {
    const p = buildPlan({ ...base, pains: ["lead"] });
    expect(p.steps.map((s) => s.d)).toEqual(["Diagnose", "Booking", "Automations", "Onderhoud"]);
    expect(p.workflows.map((w) => w[1])).toEqual(["mys-afspraak-gepland", "mys-lead-ontvangen"]);
  });
  it("zonwering adds extra diagnose questions", () => {
    expect(buildPlan({ ...base, sector: "Zonwering" }).questions).toHaveLength(7);
  });
});
describe("scripts and kennisbank", () => {
  it("fills placeholders", () => {
    expect(fillScript("{contact} van {bedrijf} {pijnpunt}", { contact: "Jan", bedrijf: "X", naam: "D", merk: "M" })).toBe("Jan van X ");
  });
  it("search needs every word", () => {
    const kb = [{ cat: "Klantvraag", title: "Wat kost het?", text: "domeinnaam" }, { cat: "Basis", title: "Privacy", text: "GDPR" }];
    expect(searchKb(kb, "kost domeinnaam")).toHaveLength(1);
    expect(searchKb(kb, "kost gdpr")).toHaveLength(0);
  });
});
