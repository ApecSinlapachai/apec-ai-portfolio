const DEFAULT_SITE_URL = "https://apec-ai-portfolio.vercel.app";

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const SITE_URL = (
  rawSiteUrl && /^https?:\/\//i.test(rawSiteUrl)
    ? rawSiteUrl
    : DEFAULT_SITE_URL
).replace(/\/+$/, "");

export function getSiteHost(): string {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return "apec-ai-portfolio.vercel.app";
  }
}
