import { execFileSync } from "node:child_process";
let keys;
try {
  const data = execFileSync(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      "secret",
      "list",
      "--format",
      "json",
    ],
    { encoding: "utf8", env: { ...process.env, WRANGLER_HIDE_BANNER: "true" } },
  );
  keys = JSON.parse(data);
} catch {
  throw Error(
    "无法读取已登录的 Cloudflare Worker 密钥清单。请检查账户与 Worker 名称。",
  );
}
if (!Array.isArray(keys) || !keys.some((k) => k.name === "SHOPIFY_CLIENT_SECRET"))
  throw Error(
    "缺少Shopify 客户端密钥，请先运行 npx wrangler secret put SHOPIFY_CLIENT_SECRET。",
  );
console.log("已确认云端Shopify 客户端密钥名称。登录仍需正式环境验证。");
