import { expect, it, vi } from "vitest";
import { publicKeyFetch } from "./public-key-fetch";

it("removes an opaque key from Authorization while retaining apikey", async () => {
  const transport = vi.fn<typeof fetch>().mockResolvedValue(new Response());
  await publicKeyFetch("sb_publishable_test", transport)("https://example.test", {
    headers: { Authorization: "Bearer sb_publishable_test" },
  });
  const headers = new Headers(transport.mock.calls[0]?.[1]?.headers);
  expect(headers.has("Authorization")).toBe(false);
  expect(headers.get("apikey")).toBe("sb_publishable_test");
});

it("preserves a real bearer token", async () => {
  const transport = vi.fn<typeof fetch>().mockResolvedValue(new Response());
  await publicKeyFetch("sb_publishable_test", transport)("https://example.test", {
    headers: { Authorization: "Bearer user-session" },
  });
  expect(new Headers(transport.mock.calls[0]?.[1]?.headers).get("Authorization")).toBe("Bearer user-session");
});