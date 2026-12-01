/** Opaque publishable keys are API keys, not bearer JWTs. Never strip a user's token. */
export function publicKeyFetch(key: string, transport: typeof fetch = fetch): typeof fetch {
  return (input, init) => {
    const headers = new Headers(input instanceof Request ? input.headers : undefined);
    new Headers(init?.headers).forEach((value, name) => headers.set(name, value));
    if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return transport(input, { ...init, headers });
  };
}