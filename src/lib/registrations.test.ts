import { describe, expect, it } from "vitest";
import { cancelReasonProblem, promoteFromWaitlist, registrationOutcome, registrationDecision } from "./registrations";

const base = { requiresValidation: false, capacity: 10, taken: 0, people: 1, waitlistEnabled: true };

it("includes the Bureau validator and date needed by the decision notification trigger", () => {
  expect(registrationDecision("CONFIRMED", "bureau-id", new Date("2026-12-01T19:00:00Z"))).toEqual({
    registration_status: "CONFIRMED", validated_by: "bureau-id", validated_at: "2026-12-01T19:00:00.000Z",
  });
});

describe("registrationOutcome", () => {
  it("confirme directement sans validation requise tant qu'il reste des places", () => {
    expect(registrationOutcome({ ...base, taken: 9 })).toBe("CONFIRMED");
  });
  it("passe en attente quand la validation est requise", () => {
    expect(registrationOutcome({ ...base, requiresValidation: true })).toBe("PENDING");
  });
  it("met sur liste d'attente quand c'est complet", () => {
    expect(registrationOutcome({ ...base, taken: 10 })).toBe("WAITLIST");
  });
  it("refuse quand c'est complet sans liste d'attente", () => {
    expect(registrationOutcome({ ...base, taken: 10, waitlistEnabled: false })).toBe("FULL");
  });
  it("sans limite de places, jamais de liste d'attente", () => {
    expect(registrationOutcome({ ...base, capacity: null, taken: 500 })).toBe("CONFIRMED");
  });
});

describe("promoteFromWaitlist", () => {
  it("promeut le premier arrivé quand une place se libère", () => {
    expect(promoteFromWaitlist([{ id: "a", people: 1 }, { id: "b", people: 1 }], 10, 9)).toEqual(["a"]);
  });
  it("respecte l'ordre d'arrivée : un foyer trop grand bloque les suivants", () => {
    expect(promoteFromWaitlist([{ id: "a", people: 3 }, { id: "b", people: 1 }], 10, 8)).toEqual([]);
  });
});

describe("cancelReasonProblem", () => {
  it("exige un motif", () => {
    expect(cancelReasonProblem("  ")).not.toBeNull();
    expect(cancelReasonProblem("Météo dangereuse")).toBeNull();
  });
});
