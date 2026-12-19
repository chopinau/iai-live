// Only a person's own explicitly collected card belongs on this device.
// Tree permissions, guest replies, sample data and drafts are never cached here.
export const uid = () => crypto.randomUUID().replaceAll("-", "");
const drafts = new Map();
let opening;
function database() {
  if (!opening)
    opening = new Promise((resolve, reject) => {
      const r = indexedDB.open("iai.pet-collection", 1);
      r.onupgradeneeded = () =>
        r.result.createObjectStore("cards", { keyPath: "id" });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.onblocked = () => reject(Error("Storage blocked"));
    });
  return opening;
}
async function local(action, value) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      "cards",
      action === "getAll" ? "readonly" : "readwrite",
    );
    const store = tx.objectStore("cards");
    const request = action === "getAll" ? store.getAll() : store[action](value);
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
export async function vault(action, key, data) {
  if (action === "all") {
    const rows = await local("getAll").catch(() => []);
    const all = new Map(rows.map((item) => ["card-" + item.id, item]));
    for (const [id, item] of drafts) all.set(id, item);
    return [...all.values()];
  }
  if (action === "get") return drafts.get(key);
  if (action === "delete") {
    drafts.delete(key);
    if (key.startsWith("card-"))
      await local("delete", key.slice(5)).catch(() => {});
  }
  if (action === "save") {
    drafts.set(key, data);
    if (key.startsWith("card-")) {
      try {
        await local("put", data);
        return true;
      } catch {
        return false;
      }
    }
  }
}
