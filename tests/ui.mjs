// Local Shopify OAuth simulation with isolated D1 only.
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
const issuer = "https://shopify.com/authentication/74952343803",
  origin = "https://test.example";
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
  const { chromium } = await import(
    process.env.PLAYWRIGHT_PATH || "playwright"
  );
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: [
      ...(process.env.NO_GL ? ["--disable-webgl"] : []),
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
    ],
  });
  const dir = process.env.QA_DIR || ".wrangler/ui";
  mkdirSync(dir, { recursive: true });
  let p;
  const errors = [];
  async function visit(width, height, role, href = origin + "/") {
    const ctx = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    if (role === "a")
      await ctx.addInitScript(() => {
        Object.defineProperty(navigator, "share", {
          value: async (data) => {
            window.testShare = data;
          },
        });
      });
    const page = await ctx.newPage();
    page.setDefaultTimeout(process.env.NO_GL ? 30000 : 90000);
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log("error", e.message);
    });
    await ctx.route("**/*", async (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (u.href.startsWith(issuer + "/authorize"))
        return route.fulfill({
          contentType: "text/html",
          body:
            "<script>location.replace(" +
            JSON.stringify(
              origin +
                "/auth/callback?state=" +
                u.searchParams.get("state") +
                "&code=" +
                role,
            ) +
            ")</script>",
        });
      if (u.origin !== origin) return route.abort();
      if (u.pathname.startsWith("/api/") || u.pathname === "/auth/callback") {
        const r = await mf.dispatchFetch(u.href, {
          method: req.method(),
          headers: await req.allHeaders(),
          body: req.postData() || undefined,
          redirect: "manual",
        });
        if (r.status >= 300) console.log(req.method(), u.pathname, r.status);
        const headers = Object.fromEntries(r.headers);
        delete headers["content-encoding"];
        delete headers["content-length"];
        return route.fulfill({
          status: r.status,
          headers,
          body: Buffer.from(await r.arrayBuffer()),
        });
      }
      const path = u.pathname === "/" ? "index.html" : u.pathname.slice(1);
      if (!/^[a-zA-Z0-9.\-_]+$/.test(path) || path === "favicon.ico")
        return route.abort();
      return route.fulfill({ path: "dist/" + path });
    });
    await page.goto(href);
    await page.locator("#postalLoading").waitFor({ state: "detached" });
    return page;
  }
  const shoot = async (n) => {
    await p.waitForTimeout(460);
    await p.screenshot({
      path: dir + "/year-" + n + ".jpg",
      quality: 85,
      fullPage: !(await p.locator("#letter").isVisible()),
    });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log(
      n,
      await p.evaluate(() => [
        innerWidth,
        document.documentElement.scrollWidth,
        document.body.scrollHeight,
      ]),
    );
  };
  const click = (id) => p.locator("#" + id).click();
  const wait = (id, t) =>
    p
      .locator("#" + id)
      .filter({ hasText: t })
      .waitFor({ state: "visible" });
  const login = async () => {
    await p.locator("#login .primary").click();
    await p.locator("#login").waitFor({ state: "hidden" });
  };
  try {
    const a = (p = await visit(1360, 860, "a"));
    await shoot("desktop");
    await p.setViewportSize({ width: 390, height: 844 });
    await shoot("mobile");
    await p.setViewportSize({ width: 320, height: 660 });
    await shoot("small");
    await p.setViewportSize({ width: 1280, height: 800 });
    await click("yearOpen");
    await p.getByText("See a sample yearbook").click();
    await shoot("sample");
    await click("unfold");
    await p.locator("#pockets button").first().click();
    await click("flipCard");
    await wait("journalNote", "hidden talent");
    await shoot("flip");
    await p.keyboard.press("Escape");
    await click("action");
    await p.fill("#petName", "Maple");
    await click("extraFields");
    await p.fill("#answer", "Pancakes");
    await click("confirm");
    await wait("action", "Tear open");
    await click("action");
    await wait("action", "Reveal card");
    await click("action");
    await wait("action", "Add to my cards");
    await click("action");
    await wait("position", "Maple");
    await shoot("insert");
    await wait("saveState", "Saved on this device");
    await click("keepClub");
    await login();
    await wait("action", "Invite a friend");
    await click("navTrees");
    await wait("contents", "Maple");
    await p.locator("#panel .close").click();
    await click("navYear");
    await wait("contents", "Friends’ yearbook");
    await p.locator("#panel .close").click();
    await click("action");
    await wait("openLetter", "Create private");
    await click("openLetter");
    await wait("openLetter", "Share invitation");
    await click("openLetter");
    const link = await p.inputValue("#postURL");
    assert.equal(await p.evaluate(() => window.testShare.url), link);
    console.log("private save then native share passed");
    const b = (p = await visit(390, 844, "b", link));
    await wait("postLead", "Maple");
    await shoot("invite");
    await click("navYear");
    await wait("contents", "Friends’ yearbook");
    await p.locator("#panel .close").click();
    await click("openLetter");
    await p.fill("#petName", "Holly");
    await click("extraFields");
    await p.fill("#answer", "Fish biscuits");
    await p.fill("#wish", "Let it snow!");
    await shoot("form");
    await click("confirm");
    await wait("openLetter", "Send my gift");
    await shoot("pair");
    await click("openLetter");
    await login();
    await wait("postKicker", "GIFT SENT");
    p = a;
    await p.bringToFront();
    await p.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await wait("postThird", "Holly");
    await wait("giftCount", "1");
    await click("postThird");
    await wait("action", "Tear open");
    await click("action");
    await wait("action", "Reveal card");
    await click("action");
    await wait("action", "Read the card");
    await click("action");
    await wait("position", "Holly");
    await p.keyboard.press("Escape");
    await click("navYear");
    await wait("journalTitle", "yearbook");
    await click("navHome");
    for (const [page, name, answer] of [
      [a, "Holly", "Fish biscuits"],
      [b, "Maple", "Pancakes"],
    ]) {
      p = page;
      await p.bringToFront();
      await p.goto(origin + "/");
      await wait("yearCount", "1 signed");
      await click("yearOpen");
      await wait("journalTitle", "yearbook");
      await click("unfold");
      await p.locator("#pockets button").first().click();
      await wait("position", name);
      await click("flipCard");
      await wait("journalNote", answer);
      await shoot("yearbook-" + name);
      await p.keyboard.press("Escape");
      await click("shelf");
      await wait("journalTitle", "My cards");
      await click("unfold");

      await p.locator("#pockets button").first().click();
      await wait("position", page === a ? "Maple" : "Holly");
      await wait("position", "1 / 1");
    }
    assert.deepEqual(errors, []);
    const { results } = await db
      .prepare(
        "SELECT length(data) bytes,json_array_length(data,'$.photos') photos FROM card_media",
      )
      .all();
    console.log(results);
    assert.equal(results.length, 2);
    assert.ok(results.every((r) => r.photos === 1 && r.bytes <= 160000));
    console.log("PASS private album and both signed yearbooks");
  } catch (e) {
    console.log(e.message.slice(0, 400));
    if (p) {
      console.log((await p.locator("body").innerText()).slice(-480));
      await shoot("err");
    }
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
} finally {
  await mf.dispose();
}
