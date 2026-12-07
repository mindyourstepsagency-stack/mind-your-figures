import { describe, expect, it } from "vitest";
import { chatInput, companyPrompt, partsText } from "@/lib/company-chat";
describe("Company AI rules", () => {
  it("specialises MYS in client plans rather than trading", () => {
    expect(companyPrompt("mys")).toContain("klantplannen");
    expect(companyPrompt("mys")).not.toContain("Je bent LI Analist");
  });
  it("specialises Logic Investment in risk without live price claims", () => {
    expect(companyPrompt("li")).toContain("tradingjournalen");
    expect(companyPrompt("li")).toContain("geen live marktclaims");
    expect(companyPrompt("li")).not.toContain("Je bent MYS Adviseur");
  });
  it("requires a company and a real thread ID", () => {
    expect(chatInput.safeParse({ company: "alg", threadId: "123", text: "Hallo" }).success).toBe(
      false,
    );
    expect(
      chatInput.safeParse({
        company: "mys",
        threadId: "550e8400-e29b-41d4-a716-446655440000",
        text: "Hallo",
      }).success,
    ).toBe(true);
  });
  it("retains all text parts in conversation history", () => {
    expect(
      partsText([
        { type: "text", text: "Eerste" },
        { type: "text", text: "Tweede" },
      ]),
    ).toBe("Eerste\nTweede");
  });
});
