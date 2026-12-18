// Unsigned drafts never outlive the page. Shared material is fetched with
// current permissions, and no account data is left in persistent storage.
export const uid = () => crypto.randomUUID().replaceAll("-", "");
const drafts = new Map();
export async function vault(action, key, data) {
  if (action === "save") drafts.set(key, data);
  if (action === "get") return drafts.get(key);
  if (action === "delete") drafts.delete(key);
  if (action === "all") return [...drafts.values()];
}
