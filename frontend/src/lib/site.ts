const DEFAULT_SITE_URL = "http://localhost:3000";

/** Public site origin without a trailing slash. */
export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");
}
