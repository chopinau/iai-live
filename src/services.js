// Future adapters use first-party cookies. No credentials or balance are stored in the browser.
export function createServices(live, request = globalThis.fetch) {
  async function call(path, method = "GET", body, id) {
    if (!live) throw new Error("Accounts are disabled in this preview.");
    const response = await request("/api/v1/" + path, {
      method,
      credentials: "same-origin",
      headers: {
        "content-type": "application/json",
        ...(id ? { "Idempotency-Key": id } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok)
      throw Object.assign(new Error(result.message || "Feature unavailable"), {
        code: result.code,
      });
    return result;
  }
  return {
    session: () =>
      live
        ? call("session")
        : Promise.resolve({
            mode: "local",
            user: null,
            signup: false,
            film: false,
          }),

    balance: () => call("film/balance"),
    history: () => call("film/ledger"),
    checkout: (pack, id) => call("film/checkout", "POST", { pack }, id),
    generate: (feature, assetIds, id) => {
      if (!id) throw new Error("Request ID required");
      return call("creations", "POST", { feature, assetIds }, id);
    },
  };
}
