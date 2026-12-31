/** Yalnızca zararsız adreslere izin verir; "javascript:" gibi şemalar reddedilir. */
export function isSafeUrl(value: string): boolean {
  const url = value.trim();
  if (url === "") return true;
  if (/^(mailto:|tel:)\S+/i.test(url)) return true;
  if (/^#[\w-]*$/.test(url)) return true;
  if (/^\/(?![/\\])/.test(url)) return true;
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    return new URL(url).hostname.includes(".");
  } catch {
    return false;
  }
}

export function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/** "https://www.ornek.com/" yerine "ornek.com" yazar. */
export function displayUrl(url: string): string {
  return url
    .replace(/^(https?:\/\/|mailto:|tel:)/i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}
