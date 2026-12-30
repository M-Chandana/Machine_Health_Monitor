// The browser is only a development preview, so localStorage stands in for SQLite.
const keysStartingWith = (prefix: string) =>
  Object.keys(localStorage).filter((key) => key.startsWith(prefix));

export async function getItem(key: string) {
  return localStorage.getItem(key);
}

export async function setItem(key: string, value: string) {
  localStorage.setItem(key, value);
}

export async function itemsStartingWith(prefix: string) {
  return keysStartingWith(prefix).map((key) => ({ key, value: localStorage.getItem(key)! }));
}

export async function removeStartingWith(prefix: string) {
  keysStartingWith(prefix).forEach((key) => localStorage.removeItem(key));
}
