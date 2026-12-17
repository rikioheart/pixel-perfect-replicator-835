import { describe, expect, it } from "vitest";
import { availableContacts, contactName, linkCapabilities, taskLinkColumn } from "./entity-links";

describe("liens entre fiches", () => {
  it("une activité se relie à un projet, un événement et des tâches, avec un référent", () => {
    expect(linkCapabilities("activity")).toEqual({ referent: true, project: true, event: true, tasks: true });
  });
  it("une idée reçoit un référent mais ni projet ni tâche", () => {
    expect(linkCapabilities("proposal")).toEqual({ referent: true, project: false, event: false, tasks: false });
  });
  it("un événement et une formation se relient à un projet et à des tâches", () => {
    expect(linkCapabilities("event").project).toBe(true);
    expect(linkCapabilities("formation").tasks).toBe(true);
    expect(linkCapabilities("formation").event).toBe(false);
  });
  it("chaque type de fiche a sa colonne de lien dans les tâches", () => {
    expect(taskLinkColumn("activity")).toBe("activity_id");
    expect(taskLinkColumn("event")).toBe("event_id");
    expect(taskLinkColumn("formation")).toBe("formation_id");
  });
});

describe("contacts d'un projet", () => {
  const people = [
    { id: "a", display_name: null, first_name: "Jeanne", last_name: "Martin", organization: null },
    { id: "b", display_name: "Mairie", first_name: null, last_name: null, organization: "Ville" },
    { id: "c", display_name: null, first_name: null, last_name: null, organization: "Clinique" },
  ];
  it("ne propose que des contacts sans compte et pas déjà identifiés", () => {
    expect(availableContacts(people, ["a", null], ["b"]).map((p) => p.id)).toEqual(["c"]);
  });
  it("affiche le nom, sinon la structure", () => {
    expect(contactName(people[0]!)).toBe("Jeanne Martin");
    expect(contactName(people[2]!)).toBe("Clinique");
  });
});
