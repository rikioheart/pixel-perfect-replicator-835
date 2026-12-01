import type { QueryClient } from "@tanstack/react-query";

/** Refresh every surface affected by a registration or target cancellation. */
export async function refreshRegistrations(client: QueryClient) {
  await Promise.all([
    "participations", "my-participations", "event-participations", "spots",
    "registrations-to-validate", "shared-calendar", "activity", "event",
    "activities", "events", "inventory-reservations", "bureau-console-summary",
    "notifications", "in-app-notifications",
  ].map((key) => client.invalidateQueries({ queryKey: [key] })));
}