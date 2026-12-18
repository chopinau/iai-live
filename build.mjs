import { build } from "esbuild";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  copyFileSync,
  rmSync,
} from "node:fs";
const read = (p) => readFileSync(p, "utf8");
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
await build({
  entryPoints: ["src/app.js"],
  bundle: true,
  outfile: "dist/club.js",
  format: "iife",
  minify: true,
  target: "es2021",
  loader: { ".jpg": "file" },
  assetNames: "[name]-[hash]",
  publicPath: "/",
});
const notices = readdirSync("licenses")
  .map((f) => read("licenses/" + f))
  .join("\n");
for (const name of ["italic.ttf", "serif.ttf"])
  copyFileSync("assets/" + name, "dist/" + name);
for (const name of [
  "vision_wasm_internal.js",
  "vision_wasm_internal.wasm",
  "deeplab_v3.tflite",
])
  copyFileSync("vendor/vision/" + name, "dist/" + name);
for (const name of ["style.css", "privacy.html", "_headers"])
  copyFileSync("src/" + name, "dist/" + name);
writeFileSync(
  "dist/index.html",
  read("src/page.html")
    .replace(
      "<style>STYLE_HERE</style>",
      '<link rel="stylesheet" href="/style.css">',
    )
    .replace("<script>SCRIPT_HERE</script>", '<script src="/club.js"></script>')
    .replace("LICENSES_HERE", () => notices),
);
writeFileSync(
  "dist/support.js",
  'fetch("/api/v1/session").then(r=>r.json()).then(({support})=>{if(support){const a=document.querySelector("#help");a.textContent=support;a.href="mailto:"+support}})',
);

writeFileSync("dist/signed-in.html",'<html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Signed in · iai.pet</title><body style="background:#123b32;color:ivory;text-align:center;padding:15vh 5vw"><h1>You’re signed in.</h1><p>Close this tab to return to your card.</p></body></html>');
