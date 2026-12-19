import assert from "node:assert/strict";
const { chromium } = await import(process.env.PLAYWRIGHT_PATH || "playwright");
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--disable-webgl"],
});
const p = await b.newPage({
  viewport: { width: 360, height: 740 },
  reducedMotion: "reduce",
  isMobile: true,
  hasTouch: true,
});
p.setDefaultTimeout(18000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const url = "http://127.0.0.1:8493/";
const click = (id) => p.locator("#" + id).click();
const wait = (id, t) =>
  p
    .locator("#" + id)
    .filter({ hasText: t })
    .waitFor({ state: "visible" });
const back = async () => {
  await p.goBack();
  await p.waitForTimeout(180);
  console.log(
    "back:",
    p.url(),
    await p.evaluate(() => [
      document.body.className,
      Array.from(document.querySelectorAll("dialog[open]")).map((x) => x.id),
    ]),
  );
};
try {
  await p.goto(url);
  await wait("action", "Create");
  await click("action");
  await p
    .locator("#upload")
    .setInputFiles(["assets/coco.jpg", "assets/miso.jpg"]);
  await p.locator("#photosRow button").nth(1).waitFor();
  await p.fill("#petName", "Skipper");
  await click("navYear");
  await wait("contents", "Friends’ yearbook");
  await back();
  assert.equal(await p.inputValue("#petName"), "Skipper");
  await back();
  await wait("continueWork", "Skipper");
  await click("continueWork");
  await click("confirm");
  await wait("action", "Tear open");
  await back();
  await wait("continueWork", "Skipper");
  await click("continueWork");
  await wait("action", "Tear open");
  await click("action");
  await wait("action", "Reveal");
  await click("action");
  await wait("action", "Add to my cards");
  await click("action");
  await wait("saveState", "Saved on this device");
  await click("navHome");
  await p.waitForTimeout(400);
  await p.reload();
  await wait("action", "Create");
  await click("navYear");
  await wait("contents", "Invite a friend");
  await p.getByRole("button", { name: "Invite a friend", exact: true }).click();
  await wait("contents", "Skipper");
  await p.locator("#contents .treeLink").first().click();
  await wait("postAccent", "Skipper");
  await click("navHome");
  await click("shelf");
  await wait("journalTitle", "My cards");
  await click("manageAlbum");
  await wait("contents", "Skipper");
  let item = p
    .locator("#contents article")
    .filter({ hasText: "Skipper" })
    .last();
  await item.locator("button.danger").click();
  await item.locator("button.danger").click();
  await p.waitForTimeout(350);
  await click("navHome");
  await p.reload();
  await wait("action", "Create");
  await click("shelf");
  await wait("contents", "first card");
  console.log("PASS multi photo / browser return / local invite / delete");
  await click("navHome");
  await p.goto(url + "#invite");
  await wait("openLetter", "Add my pet");
  await click("openLetter");
  await p.fill("#petName", "Sally");
  await click("confirm");
  await wait("openLetter", "Finish our card");
  const [dl] = await Promise.all([
    p.waitForEvent("download"),
    click("duoDownload"),
  ]);
  assert.equal(dl.suggestedFilename(), "christmas-together.png");
  await back();
  await wait("action", "Add my pet");
  await back();
  await wait("action", "Create");
  assert.deepEqual(errors, []);
  console.log("PASS preview download and Back");
  await click("action");
  await p.fill("#petName", "Lily");
  await click("confirm");
  for (const t of ["Tear open", "Reveal card", "Add to my cards"]) {
    await wait("action", t);
    await click("action");
  }
  await wait("saveState", "Saved on this device");
  await click("proceed");
  await wait("openLetter", "Invite a friend");
  await click("openLetter");
  await wait("openLetter", "Preview as a friend");
  await click("openLetter");
  await wait("postLead", "Lily");
  await click("openLetter");
  await p.fill("#petName", "Finn");
  await click("confirm");
  await wait("openLetter", "Finish our card");
  await click("openLetter");
  await wait("postNext", "Open our sample");
  await click("navHome");
  await click("navYear");
  await wait("contents", "Open our sample");
  await p.getByText("Open our sample yearbook", { exact: true }).click();
  await click("unfold");
  await p.getByRole("button", { name: "Finn’s card" }).click();
  await wait("position", "Finn");
  await click("navHome");
  await wait("action", "Create");
  assert.deepEqual(errors, []);
  console.log("PASS local host to guest to personalized sample yearbook");
} catch (e) {
  console.log(e.message.slice(0, 400));
  console.log((await p.locator("body").innerText()).slice(-500));
  console.log(errors);
  process.exitCode = 1;
} finally {
  await b.close();
}
