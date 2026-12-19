// Local Shopify OAuth simulation with isolated D1 only.
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const issuer = "https://shopify.com/authentication/74952343803",
  origin = "https://test.example";
let mockMetadataError = 0;
const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: "worker.mjs",
    compatibilityDate: "2026-06-01",
    d1Databases: ["DB"],

    bindings: {
      PUBLIC_ORIGIN: origin,
      SHOPIFY_CLIENT_ID: "client",
      SHOPIFY_CLIENT_SECRET: "secret",
    },
    outboundService: async (req) => {
      if (req.url.includes("/.well-known/")) {
        assert.ok(req.headers.get("user-agent")?.includes("iai.pet"));
        assert.equal(req.headers.get("accept"), "application/json");
        if (mockMetadataError)
          return new Response("<html>not JSON</html>", { status: mockMetadataError });
      }
      if (req.url.endsWith("openid-configuration"))
        return Response.json({
          issuer,
          authorization_endpoint: issuer + "/authorize",
          token_endpoint: issuer + "/token",
        });
      if (req.url.endsWith("customer-account-api"))
        return Response.json({
          graphql_api:
            "https://shopify.com/74952343803/account/customer/api/2026-10/graphql",
        });
      if (req.url.endsWith("/token")) {
        assert.equal(
          req.headers.get("authorization"),
          "Basic " + btoa("client:secret"),
        );
        const params = new URLSearchParams(await req.text());
        assert.ok(params.get("code_verifier"));
        return Response.json({ access_token: params.get("code") });
      }
      return Response.json({
        data: {
          customer: {
            id:
              "gid://shopify/Customer/" +
              req.headers.get("authorization").charCodeAt(0),
          },
        },
      });
    },
  }),
);
try {
  const db = await mf.getD1Database("DB");
  const sql = readFileSync("migrations/0001_club.sql", "utf8").replace(
    /^--.*$/gm,
    "",
  );
  for (const part of sql
    .split(/;\n(?=(?:CREATE|PRAGMA|\s*$))/)
    .filter((x) => x.trim()))
    await db.prepare(part.trim() + ";").run();
  for (const q of readFileSync("migrations/0002_shopify.sql", "utf8")
    .split(";")
    .filter((x) => x.trim()))
    await db.prepare(q).run();
  await db.prepare(readFileSync("migrations/0003_media.sql", "utf8")).run();
  const call = async (
    cookie,
    path,
    method = "GET",
    data,
    invite,
    status = 200,
    custom = {},
  ) => {
    const r = await mf.dispatchFetch(origin + "/api/" + path, {
      method,
      headers: {
        origin,
        "content-type": "application/json",
        cookie,
        ...(invite ? { "x-invitation": invite } : {}),
        ...custom,
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    const j = await r.json();
    assert.equal(
      r.status,
      status,
      method + " " + path + " " + JSON.stringify(j).slice(0, 150),
    );
    return { ...j, cookie: r.headers.get("set-cookie")?.split(";")[0] };
  };
  for (const status of [403, 200]) {
    mockMetadataError = status;
    const bad = await call("", "auth/start", "POST", {}, null, 503);
    assert.ok(!bad.cookie && !bad.url);
  }
  mockMetadataError = 0;
  console.log("PASS Shopify metadata headers, rejected request and non-JSON response");
  async function login(name) {
    const start = await call("", "auth/start", "POST", {});
    const target = new URL(start.url);
    assert.equal(
      target.searchParams.get("redirect_uri"),
      origin + "/auth/callback",
    );
    const callback =
      origin +
      "/auth/callback?code=" +
      name +
      "&state=" +
      target.searchParams.get("state");
    const complete = (cookie) =>
      mf.dispatchFetch(callback, { headers: { cookie }, redirect: "manual" });
    assert.equal((await complete("")).status, 400);
    const res = await complete(start.cookie);
    assert.equal(res.status, 303);
    const cookie = res.headers.get("set-cookie").split(";")[0];
    assert.equal((await complete(start.cookie)).status, 400);
    return cookie;
  }
  const photo =
    "data:image/jpeg;base64," +
    readFileSync("tests/fixture.jpg").toString("base64");
  const card = (name) => ({
    name,
    photos: [photo],
    x: 0.5,
    y: 0.5,
    zoom: 1,
    finish: 1,
    secret: "private note",
    birthday: "2020-02-04",
  });
  const a = await login("a"),
    b = await login("b"),
    c = await login("c");
  console.log(
    "PASS Shopify OAuth simulation, cookie binding, replay prevention",
  );
  await call("", "trees", "POST", card("A"), null, 401);
  await call(a, "trees", "POST", card("A"), null, 403, {
    origin: "https://other.example",
  });
  const { id, invite } = await call(
    a,
    "trees",
    "POST",
    card("Maple"),
    null,
    201,
  );
  const path = "trees/" + id;
  await call("", path, "GET", null, null, 404);
  const preview = await call("", path, "GET", null, invite);
  assert.equal(preview.people.length, 1);
  const art = await call(
    "",
    path + "/art/" + preview.people[0].id,
    "GET",
    null,
    invite,
  );
  assert.equal(art.birthday, undefined);
  assert.equal(art.photos[0], photo);
  const gift = await call(b, path, "POST", card("Holly"), invite);
  await call("", path, "GET", null, invite, 404);
  await call(c, path, "POST", card("Pip"), invite, 404);
  const sealed = await call(a, path);
  assert.equal(sealed.people.length, 1);
  assert.equal(sealed.gifts.length, 1);
  const file = path + "/art/" + gift.pet;
  await call(a, file, "GET", null, null, 404);
  await call(b, path, "PATCH", { id: gift.pet, unwrap: true }, null, 403);
  assert.equal((await call(a, "v1/session")).friends.length, 0);
  console.log("PASS private preview, single use, sealed media and consent");
  await call(a, path, "PATCH", { id: gift.pet, unwrap: true });
  assert.equal((await call(a, file)).secret, "private note");
  const cInvite = (await call(a, path + "/invites", "POST", {})).invite;
  assert.equal((await call(c, path, "GET", null, cInvite)).people.length, 1);
  await call(c, file, "GET", null, cInvite, 404);
  const other = await call(c, path, "POST", card("Pip"), cInvite);
  await call(a, path, "PATCH", { id: other.pet, unwrap: true });
  assert.equal((await call(c, path)).people.length, 2);
  await call(c, file, "GET", null, null, 404);
  await call(c, path, "DELETE", { id: gift.pet }, null, 403);
  const b2 = await login("b");
  assert.equal((await call(b2, "v1/session")).friends.length, 1);
  assert.equal((await call(a, "v1/session")).friends.length, 2);
  assert.equal((await call(c, "v1/session")).friends.length, 1);
  const bt = await call(b2, "trees", "POST", card("Holly"), null, 201);
  assert.equal((await call(b2, "v1/session")).pets.length, 1);
  await call(a, "trees/" + bt.id, "POST", card("Maple"), bt.invite, 409);
  console.log(
    "PASS A–B and A–C isolated, cross-device recovery, stable pet IDs, reciprocal duplicates",
  );
  await call(b2, path, "DELETE", { id: gift.pet });
  await call(b, file, "GET", null, null, 404);
  await call(a, file, "GET", null, null, 404);
  const fresh = (await call(a, path + "/invites", "POST", {})).invite;
  await call(a, path + "/invites", "DELETE", {});
  await call("", path, "GET", null, fresh, 404);
  const again = (await call(a, path + "/invites", "POST", {})).invite;
  await db.prepare("UPDATE invites SET expires=0").run();
  await call("", path, "GET", null, again, 404);
  assert.equal((await call(c, "v1/session")).friends.length, 1);
  await call(c, "account", "DELETE", {});
  assert.equal((await call(c, "v1/session")).user, null);
  assert.equal((await call(a, "v1/session")).friends.length, 0);
  const d = await login("d"),
    e = await login("e");
  const last = (await call(a, path + "/invites", "POST", {})).invite;
  const race = await Promise.all(
    [d, e].map((cookie, i) =>
      mf.dispatchFetch(origin + "/api/" + path, {
        method: "POST",
        headers: {
          origin,
          cookie,
          "content-type": "application/json",
          "x-invitation": last,
        },
        body: JSON.stringify(card("Visitor" + i)),
      }),
    ),
  );
  assert.equal(race.filter((r) => r.ok).length, 1);
  assert.ok([404, 409].includes(race.find((r) => !r.ok).status));
  const waiting = (await call(a, path)).gifts;
  assert.equal(waiting.length, 1);
  await call(a, path, "DELETE", { id: waiting[0].id });
  assert.equal((await call(a, path)).gifts.length, 0);
  assert.equal(
    await db
      .prepare("SELECT 1 FROM card_media WHERE card=?")
      .bind(gift.pet)
      .first(),
    null,
  );
  console.log(
    "PASS simultaneous link claims, declining a gift, D1 photo cleanup",
  );
  await call(a, path, "DELETE", {});
  await call(a, path, "GET", null, null, 404);
  const privateCard = {
    ...card("Pine"),
    privateOnly: true,
    question: "My dream playdate",
    answer: "Beach walk",
  };
  await call(
    a,
    "trees",
    "POST",
    { ...privateCard, photos: [photo, photo] },
    null,
    400,
  );
  await call(
    a,
    "trees",
    "POST",
    { ...privateCard, answer: "a".repeat(49) },
    null,
    400,
  );
  const saved = await call(a, "trees", "POST", privateCard, null, 201);
  assert.equal(saved.invite, undefined);
  assert.equal(
    await db
      .prepare("SELECT 1 FROM invites WHERE tree=?")
      .bind(saved.id)
      .first(),
    null,
  );
  const privatePath = "trees/" + saved.id;
  const mine = (await call(a, privatePath)).people[0];
  const portrait = privatePath + "/art/" + mine.id;
  for (const who of ["", b]) {
    await call(who, privatePath, "GET", null, null, 404);
    await call(who, portrait, "GET", null, null, 404);
  }
  const signed = await call(a, portrait);
  assert.equal(signed.question, privateCard.question);
  assert.equal(signed.answer, privateCard.answer);
  assert.equal(signed.birthday, undefined);
  assert.equal(signed.photos.length, 1);
  console.log(
    "PASS private collection without invitation, one portrait, yearbook fields and access controls",
  );
  await call(b, "logout", "POST", {});
  assert.equal((await call(b, "v1/session")).user, null);
  console.log("PASS withdrawal, link cancellation, expiry, deletion, sign-out");
} finally {
  await mf.dispose();
}
