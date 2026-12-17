import { describe, expect, it } from "vitest";
import { availableContacts, contactName, duplicateEventIds, linkCapabilities, scheduleError, sharesSchedule, taskLinkColumn } from "./entity-links";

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

describe("sortie reliée à une entrée d'agenda", () => {
  it("la date et le lieu sont partagés quand la sortie est la seule reliée à l'événement", () => {
    expect(sharesSchedule(1)).toBe(true);
    expect(sharesSchedule(2)).toBe(false);
    expect(sharesSchedule(0)).toBe(false);
  });
  it("le calendrier n'affiche pas deux fois une sortie et son événement", () => {
    const ids = duplicateEventIds([{ event_id: "e1", day: "2027-01-10" }], [{ id: "e1", day: "2027-01-10" }, { id: "e2", day: "2027-01-10" }]);
    expect([...ids]).toEqual(["e1"]);
  });
  it("un événement qui regroupe plusieurs activités reste affiché", () => {
    const acts = [{ event_id: "e1", day: "2027-01-10" }, { event_id: "e1", day: "2027-01-10" }];
    expect(duplicateEventIds(acts, [{ id: "e1", day: "2027-01-10" }]).size).toBe(0);
  });
  it("un événement reste affiché si sa sortie n'est pas le même jour", () => {
    expect(duplicateEventIds([{ event_id: "e1", day: "2027-01-11" }], [{ id: "e1", day: "2027-01-10" }]).size).toBe(0);
  });
  it("la fin d'un événement ne précède pas son début", () => {
    expect(scheduleError("2027-01-10T10:00", "2027-01-10T09:00")).toBe("La fin ne peut pas précéder le début.");
    expect(scheduleError("2027-01-10T10:00", "")).toBeNull();
    expect(scheduleError("", "")).toBe("Indiquez la date et l'heure.");
  });
});
