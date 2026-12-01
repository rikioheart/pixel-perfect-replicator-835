import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { refreshRegistrations } from "./registration-cache";

it("invalidates the member list, agenda, validator queue and available places together", async () => {
  const client = new QueryClient();
  const keys = ["my-participations", "shared-calendar", "registrations-to-validate", "spots"];
  for (const key of keys) client.setQueryData([key, "member"], { old: true });
  client.setQueryData(["unrelated"], { unchanged: true });
  await refreshRegistrations(client);
  for (const key of keys) expect(client.getQueryState([key, "member"])?.isInvalidated).toBe(true);
  expect(client.getQueryState(["unrelated"])?.isInvalidated).toBe(false);
});