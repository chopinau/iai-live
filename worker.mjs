const enc = new TextEncoder();
const hex = (x) =>
  Array.from(new Uint8Array(x), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
const token = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const hash = async (s) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const day = 86400000;
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const missing = () =>
  fail(404, "This invitation expired, was used, or is no longer available.");
const conflict = () =>
  fail(
    409,
    "Already connected, invitation used, or tree full. Check My trees.",
  );
const json = (data, status = 200, headers = {}) =>
  new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...headers,
    },
  });
const stmt = (env, sql, ...params) => env.DB.prepare(sql).bind(...params);
const first = (...a) => stmt(...a).first();
const all = async (...a) => (await stmt(...a).all()).results;
const run = (...a) => stmt(...a).run();
function check(condition) {
  if (!condition) fail(400, "Check your details and try again.");
}
const local = (url) =>
  ["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol === "http:";
function cookie(url, value, ttl) {
  return {
    "Set-Cookie":
      (local(url) ? "club" : "__Host-club") +
      "=" +
      value +
      "; HttpOnly; Path=/; SameSite=Lax; Max-Age=" +
      ttl +
      (local(url) ? "" : "; Secure"),
  };
}
async function rate(env, key, max, window) {
  const now = Date.now(),
    k = await hash(key + ":" + Math.floor(now / window));
  const result = await first(
    env,
    "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n",
    k,
    now + window,
  );
  if (result.n > max) fail(429, "Too many requests. Please try again later.");
}
async function payload(req, max) {
  if (!req.body) return {};
  const reader = req.body.getReader(),
    decoder = new TextDecoder();
  let body = "",
    size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > max) {
      await reader.cancel();
      fail(413, "Please choose smaller photos.");
    }
    body += decoder.decode(value, { stream: true });
  }
  try {
    const data = JSON.parse(body + decoder.decode());
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {}
  fail(400, "Invalid request.");
}
const shop = "https://iai.pet";
const issuer = "https://shopify.com/authentication/74952343803";
async function shopMetadata(name) {
  const response = await fetch(shop + "/.well-known/" + name, {
    redirect: "manual",
    headers: { "User-Agent": "iai.pet Christmas Club", Accept: "application/json" },
  }).catch(() => null);
  const data = response?.ok ? await response.json().catch(() => null) : null;
  if (!data || typeof data !== "object") {
    console.error("Shopify metadata unavailable", name, response?.status || 0);
    fail(503, "Shopify sign-in is temporarily unavailable. Please try again.");
  }
  return data;
}
async function discovery() {
  const config = await shopMetadata("openid-configuration");
  if (
    config.issuer !== issuer ||
    ![config.authorization_endpoint, config.token_endpoint].every(
      (x) => typeof x === "string" && x.startsWith(issuer + "/"),
    )
  )
    fail(503, "Shopify login is unavailable.");
  return config;
}
async function oauth(env, url, req, ip) {
  const client = env.SHOPIFY_CLIENT_ID,
    secret = env.SHOPIFY_CLIENT_SECRET;
  if (!client || !secret || !env.PUBLIC_ORIGIN)
    fail(503, "Shopify sign-in is not configured yet.");
  const redirect_uri = env.PUBLIC_ORIGIN + "/auth/callback";
  if (url.pathname === "/api/auth/start") {
    await rate(env, "login" + ip, 40, 600000);
    const state = token(),
      browser = token(),
      verifier = token();
    const auth = new URL((await discovery()).authorization_endpoint);
    const challenge = btoa(
      String.fromCharCode(
        ...new Uint8Array(
          await crypto.subtle.digest("SHA-256", enc.encode(verifier)),
        ),
      ),
    )
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
    auth.search = new URLSearchParams({
      client_id: client,
      scope: "openid email customer-account-api:full",
      response_type: "code",
      redirect_uri,
      state,
      nonce: token(),
      code_challenge: challenge,
      code_challenge_method: "S256",
    });
    await run(
      env,
      "INSERT INTO oauth_flows VALUES(?,?,?,?)",
      await hash(state),
      await hash(browser),
      verifier,
      Date.now() + 600000,
    );
    return json({ url: auth.href }, 200, {
      "Set-Cookie":
        "__Host-shopflow=" +
        browser +
        "; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=600",
    });
  }
  const state = url.searchParams.get("state"),
    code = url.searchParams.get("code");
  const browser = req.headers
    .get("Cookie")
    ?.match(/(?:^|;\s*)__Host-shopflow=([a-f0-9]{48})(?:;|$)/)?.[1];
  if (!browser || !code || !state)
    fail(400, "Sign-in cancelled. Return to the card and try again.");
  const flow = await first(
    env,
    "DELETE FROM oauth_flows WHERE state=? AND browser=? AND expires>? RETURNING verifier",
    await hash(state),
    await hash(browser),
    Date.now(),
  );
  if (!flow) fail(400, "Sign-in expired. Return to your card and try again.");
  const config = await discovery();
  const exchange = await fetch(config.token_endpoint, {
    method: "POST",
    redirect: "manual",
    headers: {
      Authorization: "Basic " + btoa(client + ":" + secret),
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "iai.pet Christmas Club",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: client,
      redirect_uri,
      code,
      code_verifier: flow.verifier,
    }),
  });
  if (!exchange.ok)
    fail(401, "Shopify sign-in failed. Close this window and try again.");
  const { access_token } = await exchange.json();
  // Only trust the authenticated Customer API response. Never accept browser IDs or decode unsigned token claims.
  const api = await shopMetadata("customer-account-api");
  if (
    !access_token ||
    !api.graphql_api?.startsWith(
      "https://shopify.com/74952343803/account/customer/api/",
    )
  )
    fail(503, "Customer API unavailable.");
  const response = await fetch(api.graphql_api, {
    method: "POST",
    redirect: "manual",
    headers: {
      Authorization: access_token,
      "Content-Type": "application/json",
      "User-Agent": "iai.pet Christmas Club",
    },
    body: JSON.stringify({ query: "query ClubIdentity { customer { id } }" }),
  });
  const id = (await response.json()).data?.customer?.id;
  if (!response.ok || !/^gid:\/\/shopify\/Customer\/\d+$/.test(id))
    fail(403, "Unable to verify the Shopify customer.");
  const key = issuer + "|" + id,
    session = token();
  await env.DB.batch([
    stmt(
      env,
      "INSERT INTO users VALUES(?,?,?) ON CONFLICT(identity_key) DO NOTHING",
      token(),
      key,
      Date.now(),
    ),
    stmt(
      env,
      "INSERT INTO sessions SELECT ?,id,? FROM users WHERE identity_key=?",
      await hash(session),
      Date.now() + day * 30,
      key,
    ),
  ]);
  return new Response(null, {
    status: 303,
    headers: {
      ...cookie(url, session, 30 * 86400),
      Location: "/signed-in.html",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
function jpeg(p) {
  check(
    typeof p === "string" &&
      p.length <= 82000 &&
      p.startsWith("data:image/jpeg;base64,/9j/") &&
      p.length > 100,
  );
  let bytes;
  try {
    bytes = atob(p.slice(23));
  } catch {
    fail(400, "Invalid photo.");
  }
  const b = (i) => bytes.charCodeAt(i),
    u = (i) => b(i) * 256 + b(i + 1);
  check(u(bytes.length - 2) === 0xffd9);
  for (let i = 2; i + 9 < bytes.length && i < 65536;) {
    check(b(i) === 255);
    const tag = b(i + 1),
      size = u(i + 2);
    check(size >= 2);
    if ([192, 193, 194].includes(tag)) {
      check(
        u(i + 5) > 0 && u(i + 5) <= 1200 && u(i + 7) > 0 && u(i + 7) <= 1200,
      );
      return;
    }
    i += 2 + size;
  }
  fail(400, "Please choose a different photo.");
}
function card(raw) {
  const { photos, mask, x, y, zoom, finish, stamp, design } = raw;
  function field(k, n) {
    const v = raw[k] ?? "";
    check(typeof v === "string" && v.length <= n);
    return v.trim();
  }
  const name = field("name", 20).normalize("NFC");
  check(name && !/[\u0000-\u001f]/.test(name));
  check(Array.isArray(photos) && photos.length === 1);
  for (const p of photos) jpeg(p);
  check(
    !mask ||
      (typeof mask === "string" &&
        mask.length <= 70000 &&
        /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(mask)),
  );
  if (mask) {
    let head;
    try {
      head = atob(mask.slice(22, 54));
    } catch {
      fail(400, "Invalid mask.");
    }
    check(head.slice(16, 24) === "\x00\x00\x01\x20\x00\x00\x01\x20");
  }
  check(
    [x, y, zoom].every(Number.isFinite) &&
      x >= 0 &&
      x <= 1 &&
      y >= 0 &&
      y <= 1 &&
      zoom >= 1 &&
      zoom <= 3,
  );
  check(Number.isInteger(finish) && finish >= 0 && finish <= 6);
  return {
    name,
    photos,
    mask: mask || null,
    x,
    y,
    zoom,
    finish,
    stamp: Number.isInteger(stamp) && stamp >= 0 && stamp < 9 ? stamp : 0,
    design: design === "portrait" ? "portrait" : "winter",
    wish: field("wish", 120),
    secret: field("secret", 80),
    to: field("to", 24),
    question: [
      "My favorite treat",
      "My hidden talent",
      "My dream playdate",
    ].includes(raw.question)
      ? raw.question
      : "My favorite treat",
    answer: field("answer", 48),
    trait: field("trait", 30),
    serial: /^[0-9A-F]{6}$/.test(raw.serial)
      ? raw.serial
      : token().slice(0, 6).toUpperCase(),
    made: Date.now(),
  };
}
async function cleanup(env) {
  const rows = await all(
    env,
    "SELECT id FROM cleanup WHERE due<=? LIMIT 80",
    Date.now(),
  );
  if (!rows.length) return;
  await env.DB.batch(
    rows.map((r) => stmt(env, "DELETE FROM cleanup WHERE id=?", r.id)),
  );
}
async function upload(env, user, raw, tree, invite) {
  const data = card(raw),
    now = Date.now(),
    id = token(),
    tid = tree?.id || token();
  const name = data.name.toLowerCase(),
    uid = user.id;
  const existing = await first(
    env,
    "SELECT id FROM pets WHERE uid=? AND normalized=?",
    uid,
    name,
  );
  const pet = existing?.id || token();
  const qty = await first(
    env,
    "SELECT count(*) AS n FROM cards WHERE uid=?",
    uid,
  );
  if (qty.n >= 60)
    fail(
      409,
      "Your account has reached 60 cards. Remove a tree or reply first.",
    );
  if (tree && (!invite || tree.uid === uid))
    fail(403, "Ask your friend for a fresh invitation.");
  const ops = [];
  if (!existing)
    ops.push(
      stmt(env, "INSERT INTO pets VALUES(?,?,?,?)", pet, uid, data.name, name),
    );
  if (!tree)
    ops.push(
      stmt(env, "INSERT INTO trees VALUES(?,?,?,1,?)", tid, uid, pet, now),
    );
  if (tree) {
    // The NOT NULL constraint rolls back the entire batch if another person
    // claimed the invitation, the owner revoked it, or capacity was reached.
    ops.push(
      stmt(
        env,
        `INSERT INTO cards VALUES(?,(SELECT tree FROM invites WHERE hash=? AND tree=? AND used=0 AND expires>? AND (SELECT count(*) FROM cards WHERE tree=?)<60),?,?,?,0,0,?)`,
        id,
        invite,
        tid,
        Date.now(),
        tid,
        uid,
        pet,
        [tree.host, pet].sort().join("/"),
        now,
      ),
    );
    ops.push(stmt(env, "UPDATE invites SET used=1 WHERE hash=?", invite));
  } else
    ops.push(
      stmt(
        env,
        "INSERT INTO cards VALUES(?,?,?,?,NULL,1,0,?)",
        id,
        tid,
        uid,
        pet,
        now,
      ),
    );
  // Keep each D1 row below the value limit. Transaction includes the parent card.
  const encoded = JSON.stringify(data);
  for (let i = 0; i < encoded.length; i += 350000) {
    ops.push(
      stmt(
        env,
        "INSERT INTO card_media VALUES(?,?,?)",
        id,
        i,
        encoded.slice(i, i + 350000),
      ),
    );
  }
  try {
    await env.DB.batch(ops);
  } catch (err) {
    if (/constraint|unique/i.test(err.message)) conflict();
    throw err;
  }
  return tid;
}
async function invitation(env, tree) {
  const secret = token();
  await run(
    env,
    "INSERT INTO invites VALUES(?,?,?,0)",
    await hash(secret),
    tree,
    Date.now() + 7 * day,
  );
  return secret;
}
async function route(req, env, ctx) {
  const url = new URL(req.url),
    path = url.pathname,
    method = req.method,
    now = Date.now();
  if (!path.startsWith("/api/") && path !== "/auth/callback")
    return env.ASSETS.fetch(req);
  if (
    (env.PUBLIC_ORIGIN && url.origin !== env.PUBLIC_ORIGIN) ||
    (!env.PUBLIC_ORIGIN && !local(url))
  )
    fail(403, "This address is not configured.");
  if (
    method !== "GET" &&
    (req.headers.get("Origin") !== url.origin ||
      req.headers.get("content-type")?.split(";")[0] !== "application/json")
  )
    fail(403, "Please reload this page.");
  const ip = req.headers.get("cf-connecting-ip") || "local";
  if (
    (method === "POST" && path === "/api/auth/start") ||
    (method === "GET" && path === "/auth/callback")
  )
    return oauth(env, url, req, ip);
  if (path === "/api/health" && method === "GET") {
    const ready = !!(
      env.SHOPIFY_CLIENT_ID &&
      env.SHOPIFY_CLIENT_SECRET &&
      env.SUPPORT_EMAIL &&
      env.PUBLIC_ORIGIN
    );
    await first(env, "SELECT 1 FROM trees LIMIT 1");
    await first(env, "SELECT 1 FROM card_media LIMIT 1");
    return json({ ok: ready }, ready ? 200 : 503);
  }
  const session = (req.headers.get("cookie") || "").match(
    local(url)
      ? /(?:^|;\s*)club=([a-f0-9]{48})(?:;|$)/
      : /(?:^|;\s*)__Host-club=([a-f0-9]{48})(?:;|$)/,
  )?.[1];
  const sessionHash = session ? await hash(session) : "";
  const user = session
    ? await first(
        env,
        "SELECT u.id FROM users u JOIN sessions s ON u.id=s.uid WHERE s.hash=? AND s.expires>?",
        sessionHash,
        now,
      )
    : null;
  const uid = user?.id || "";
  const requireUser = () => {
    if (!user) fail(401, "Please sign in again.");
  };
  if (path === "/api/v1/session" && method === "GET") {
    const trees = user
      ? await all(
          env,
          `SELECT t.id,p.name,t.uid=? AS admin,c.id AS mine,c.accepted,
      (SELECT count(*) FROM cards f WHERE f.tree=t.id AND f.accepted=0 AND t.uid=?) AS pending
      FROM cards c JOIN trees t ON t.id=c.tree JOIN pets p ON p.id=t.host WHERE c.uid=? ORDER BY t.created DESC`,
          uid,
          uid,
          uid,
        )
      : [];
    const pets = user
      ? await all(
          env,
          "SELECT id,name FROM pets WHERE uid=? ORDER BY name",
          uid,
        )
      : [];
    const friends = user
      ? await all(
          env,
          `SELECT DISTINCT t.id AS tree, a.name AS host, b.name AS guest,c.created AS signedAt,c.id AS card,t.uid=? AS admin FROM cards c JOIN trees t ON c.tree=t.id JOIN pets a ON a.id=t.host JOIN pets b ON b.id=c.pet WHERE c.pair IS NOT NULL AND c.accepted=1 AND (c.uid=? OR t.uid=?) ORDER BY c.created DESC`,
          uid,
          uid,
          uid,
        )
      : [];
    return json({
      user,
      trees,
      pets,
      friends,
      signup: true,
      film: false,
      support: env.SUPPORT_EMAIL || "",
    });
  }
  if (method === "GET" && path === "/api/v1/film/balance")
    return json({ enabled: false, available: 0, reserved: 0 });
  if (method === "GET" && path === "/api/v1/film/ledger")
    return json({ items: [], cursor: null });
  if (
    method === "POST" &&
    ["/api/v1/film/checkout", "/api/v1/creations"].includes(path)
  )
    return json(
      { code: "DISABLED", message: "Paid features are not available." },
      501,
    );
  if (path === "/api/logout" && method === "POST") {
    await run(env, "DELETE FROM sessions WHERE hash=?", sessionHash);
    return json({}, 200, cookie(url, "", 0));
  }
  if (path === "/api/account" && method === "DELETE") {
    requireUser();
    await env.DB.batch([stmt(env, "DELETE FROM users WHERE id=?", uid)]);
    ctx.waitUntil(cleanup(env));
    return json({}, 200, cookie(url, "", 0));
  }
  if (path === "/api/trees" && method === "POST") {
    requireUser();
    await rate(env, "post" + uid, 20, 3600000);
    const input = await payload(req, 160000);
    const id = await upload(env, user, input);
    if (input.privateOnly === true) return json({ id, admin: true }, 201);
    return json({ id, admin: true, invite: await invitation(env, id) }, 201);
  }
  const match = path.match(
    /^\/api\/trees\/([a-f0-9]{48})(?:\/(invites|art\/([a-f0-9]{48})))?$/,
  );
  if (!match) missing();
  const [, id, action, art] = match;
  const t = await first(env, "SELECT * FROM trees WHERE id=?", id);
  if (!t) missing();
  const owner = t.uid === uid;
  const mine =
    uid && !owner
      ? await first(env, "SELECT id FROM cards WHERE tree=? AND uid=?", id, uid)
      : null;
  let invite;
  if (!owner && !mine) {
    const code = req.headers.get("x-invitation");
    if (!code || !/^[0-9a-f]{48}$/.test(code)) missing();
    invite = await hash(code);
    if (
      !(await first(
        env,
        "SELECT 1 FROM invites WHERE hash=? AND tree=? AND expires>? AND used=0",
        invite,
        id,
        now,
      ))
    )
      missing();
  }
  if (art && method === "GET") {
    const visible = await first(
      env,
      "SELECT 1 FROM cards WHERE tree=? AND id=? AND (pair IS NULL OR uid=? OR (?=1 AND accepted=1))",
      id,
      art,
      uid,
      Number(owner),
    );
    if (!visible) missing();
    const parts = await all(
      env,
      "SELECT data FROM card_media WHERE card=? ORDER BY part",
      art,
    );
    if (!parts.length) missing();
    return new Response(parts.map((p) => p.data).join(""), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "private,no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  if (action === "invites" && owner) {
    if (method === "DELETE") {
      await run(env, "DELETE FROM invites WHERE tree=?", id);
      return json({ ok: true });
    }
    if (method === "POST") {
      await rate(env, "new" + uid, 60, 3600000);
      return json({ invite: await invitation(env, id) });
    }
  }
  if (action) missing();
  if (method === "GET" && req.headers.get("if-none-match") === String(t.rev))
    return json(null, 204);

  if (method !== "GET") {
    requireUser();
    if (method === "POST") {
      await rate(env, "post" + uid, 20, 3600000);
      await upload(env, user, await payload(req, 160000), t, invite);
    } else {
      const body = await payload(req, 1024);
      if (method === "DELETE" && !body.id && owner) {
        await run(env, "DELETE FROM trees WHERE id=? AND uid=?", id, uid);
        ctx.waitUntil(cleanup(env));
        return json({ ok: true });
      }
      if (!body.id || (!owner && mine?.id !== body.id))
        fail(403, "Only the owner or sender can do that.");
      if (method === "DELETE") {
        await run(
          env,
          "DELETE FROM cards WHERE tree=? AND id=? AND pair IS NOT NULL",
          id,
          body.id,
        );
        ctx.waitUntil(cleanup(env));
        if (!owner) return json({ left: true });
      } else if (method === "PATCH" && owner) {
        if (body.unwrap === true)
          await run(
            env,
            "UPDATE cards SET accepted=1 WHERE tree=? AND id=? AND pair IS NOT NULL",
            id,
            body.id,
          );
        else if (typeof body.hidden === "boolean")
          await run(
            env,
            "UPDATE cards SET hidden=? WHERE tree=? AND id=? AND accepted=1 AND pair IS NOT NULL",
            Number(body.hidden),
            id,
            body.id,
          );
        else fail(400, "Invalid action.");
      } else fail(403, "Only the tree owner can accept a gift.");
    }
  }
  const rows = await all(
    env,
    `SELECT c.id,c.uid,c.pet AS petId,p.name,c.accepted,c.hidden,c.pair,t.rev
  FROM cards c JOIN trees t ON t.id=c.tree JOIN pets p ON p.id=c.pet
  WHERE c.tree=? AND (c.pair IS NULL OR c.uid=? OR ?=1) ORDER BY c.pair IS NOT NULL,c.created`,
    id,
    uid,
    Number(owner),
  );
  if (!rows.length) missing();
  const pet = rows.find((c) => c.uid === uid && c.pair)?.id;
  return json({
    id,
    rev: rows[0].rev,
    owner,
    pet,
    key: !!pet,
    gifts: owner
      ? rows.filter((c) => !c.accepted).map(({ id, name }) => ({ id, name }))
      : [],
    people: rows
      .filter((c) => c.accepted || c.uid === uid)
      .map((c) => ({
        id: c.id,
        petId: c.petId,
        hidden: owner && !!c.hidden,
        sealed: !c.accepted,
      })),
  });
}
export default {
  async fetch(req, env, ctx) {
    try {
      return await route(req, env, ctx);
    } catch (e) {
      if (!e.status) console.error("Club request failed", e.name);
      return json(
        {
          message: e.status
            ? e.message
            : "Could not complete this request. Try again.",
        },
        e.status || 500,
      );
    }
  },
  async scheduled(event, env) {
    const now = Date.now();
    await env.DB.batch(
      ["sessions", "oauth_flows", "limits", "invites"].map((table) =>
        stmt(env, "DELETE FROM " + table + " WHERE expires<=?", now),
      ),
    );
    await cleanup(env);
  },
};
