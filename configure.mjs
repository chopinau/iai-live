import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
const path = "wrangler.jsonc";
const config = JSON.parse(readFileSync(path, "utf8"));
const validUUID = (s) =>
  /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s) &&
  !/^0{8}-0{4}/.test(s);
const email = (s) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s);
function verify() {
  const { SHOPIFY_CLIENT_ID, SUPPORT_EMAIL, PUBLIC_ORIGIN } = config.vars;
  if (!validUUID(config.d1_databases[0].database_id))
    throw Error("请先配置 D1 数据库 UUID");
  if (!SHOPIFY_CLIENT_ID.trim() || !email(SUPPORT_EMAIL))
    throw Error("请填写Shopify Client ID和支持邮箱");
  if (
    !/^https:\/\/[a-z0-9-]+\.(?:iai\.pet|[a-z0-9-]+\.workers\.dev)$/.test(
      PUBLIC_ORIGIN,
    ) ||
    /^https:\/\/(?:www|shop|store)\./.test(PUBLIC_ORIGIN)
  )
    throw Error("请使用独立活动子域名或自己的 workers.dev 地址");
  if (config.vars.LOCAL_MAIL) throw Error("线上配置中不能包含 LOCAL_MAIL");
  if (config.workers_dev !== PUBLIC_ORIGIN.endsWith(".workers.dev"))
    throw Error("域名配置不一致");
  if (
    config.workers_dev
      ? config.routes?.length
      : config.routes?.length !== 1 ||
        config.routes[0].pattern !== new URL(PUBLIC_ORIGIN).hostname ||
        !config.routes[0].custom_domain
  )
    throw Error("自定义域名配置不一致");
}
if (process.argv.includes("--check")) {
  verify();
  console.log("非敏感发布配置检查通过。仍需确认云服务与 Shopify 密钥可用。");
} else {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (title, fallback) =>
    (
      await rl.question(title + (fallback ? " [" + fallback + "]" : "") + " > ")
    ).trim() || fallback;
  try {
    const db = config.d1_databases[0];
    db.database_id = await ask(
      "Cloudflare D1 数据库 UUID",
      validUUID(db.database_id) ? db.database_id : "",
    );
    const host = (
      await ask(
        "独立活动域名，不带协议。请勿使用已有业务域名",
        config.vars.PUBLIC_ORIGIN?.slice(8) || "xmas.iai.pet",
      )
    ).toLowerCase();
    config.vars.PUBLIC_ORIGIN = "https://" + host;
    config.workers_dev = host.endsWith(".workers.dev");
    config.routes = config.workers_dev
      ? []
      : [{ pattern: host, custom_domain: true }];
    config.vars.SHOPIFY_CLIENT_ID = await ask(
      "Shopify Headless Client ID（非密钥）",
      config.vars.SHOPIFY_CLIENT_ID,
    );
    config.vars.SUPPORT_EMAIL = await ask(
      "公开的客服收件邮箱",
      config.vars.SUPPORT_EMAIL,
    );
    verify();
    writeFileSync(path, JSON.stringify(config, null, 2) + "\n");
    console.log("已保存本地配置，未发布。请在部署前确认域名空闲。");
  } finally {
    rl.close();
  }
}
