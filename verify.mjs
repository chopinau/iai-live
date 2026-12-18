import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const {
  vars: { PUBLIC_ORIGIN: base },
} = JSON.parse(readFileSync("wrangler.jsonc"));
if (!base) throw Error("Run npm run configure first.");
for (const path of ["/", "/privacy", "/api/health", "/api/v1/session"]) {
  const r = await fetch(base + path, { signal: AbortSignal.timeout(12000) });
  assert.equal(r.ok, true, path + " returned " + r.status);
  if (path === "/api/health") assert.equal((await r.json()).ok, true);
  else if (path === "/api/v1/session")
    assert.equal((await r.json()).user, null);
  else assert.ok((await r.text()).includes("iai.pet"));
  console.log("PASS", path);
}
console.log("请再使用两个真实客户账户核对登录、回赠与解除好友。");
