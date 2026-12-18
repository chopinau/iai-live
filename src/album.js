export const pageSize = 10;
export const pageCount = (count) => Math.max(1, Math.ceil(count / pageSize));
export const lastPage = (count) => pageCount(count) - 1;
export const nextPage = (current, count) => (current + 1) % pageCount(count);
export function pageOf(pets, page) {
  return pets.slice(page * pageSize, (page + 1) * pageSize);
}
export function pageAfterSync(current, before, after) {
  return after > before ? lastPage(after) : Math.min(current, lastPage(after));
}
