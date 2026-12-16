import { parseFeed, mergeDeals } from "../lib/parse.js";

const FEEDS = [
  "https://www.hotukdeals.com/rss/hot",
  "https://www.hotukdeals.com/rss/new",
];

export default async function handler(req, res) {
  const results = await Promise.allSettled(
    FEEDS.map(async (url) => {
      const r = await fetch(url, {
        headers: { "User-Agent": "PromeeraDeals/1.0 (+https://deals.promeera.com/about)" },
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw new Error(`${url} ${r.status}`);
      return parseFeed(await r.text());
    })
  );
  const ok = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
  if (!ok.length) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ error: "Deal sources are unavailable right now.", deals: [] });
  }
  const deals = mergeDeals(ok).slice(0, 80);
  // Shared cache: refresh at most every 10 minutes, serve stale for an hour while refreshing.
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=3600");
  res.status(200).json({ updatedAt: new Date().toISOString(), source: "HotUKDeals", deals });
}
