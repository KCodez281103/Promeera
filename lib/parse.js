// Parses the public HotUKDeals RSS feed into plain deal objects.
// No dependencies: the feed is regular, so a few targeted regexes are enough.

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", pound: "£" };

export function decode(s = "") {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

const stripTags = (s) => decode(s).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]).trim() : "";
};
const attr = (xml, el, name) => {
  const m = xml.match(new RegExp(`<${el}\\b[^>]*\\b${name}="([^"]*)"`));
  return m ? decode(m[1]) : "";
};

export function money(s) {
  if (!s) return null;
  const m = String(s).match(/£\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/);
  return m ? Number(m[1].replace(/,/g, "")) : null;
}

// Finds an earlier price the poster quoted ("down from £35", "was £49.99", "RRP £60").
export function previousPrice(text) {
  const m = text.match(/(?:down from|was|previously|reduced from|rrp(?: of)?|usually|normally)\s*:?\s*£\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/i);
  return m ? Number(m[1].replace(/,/g, "")) : null;
}

export function percentOff(text) {
  const m = text.match(/(\d{1,2})\s?%\s?off/i);
  return m ? Number(m[1]) : null;
}

export function parseItem(xml) {
  let title = tag(xml, "title");
  let heat = null;
  const h = title.match(/^(-?\d+)°\s*-\s*/);
  if (h) { heat = Number(h[1]); title = title.slice(h[0].length); }

  const link = (tag(xml, "link") || "").split("?")[0];
  const guid = tag(xml, "guid") || link;
  const retailer = attr(xml, "pepper:merchant", "name") || null;
  const price = money(attr(xml, "pepper:merchant", "price"));
  const description = stripTags(tag(xml, "description"));
  const was = previousPrice(description) ?? previousPrice(title);

  let discount = null;
  if (price != null && was != null && was > price) discount = Math.round((1 - price / was) * 100);
  else discount = percentOff(title);
  if (discount != null && (discount <= 0 || discount >= 100)) discount = null;

  const image = attr(xml, "media:content", "url") || attr(xml, "media:thumbnail", "url") || null;
  const pub = tag(xml, "pubDate");

  return {
    id: guid.replace(/^.*-(\d+)$/, "$1"),
    title,
    retailer,
    price,
    wasPrice: was != null && price != null && was > price ? was : null,
    discount,
    category: tag(xml, "category") || "Other",
    image: image ? image.replace("/re/150x150/", "/re/300x300/") : null,
    url: link,
    heat,
    postedAt: pub ? new Date(pub).toISOString() : null,
    summary: description.replace(/^£[\d,.]+\s*-\s*[^ ]+\s*/, "").slice(0, 160),
  };
}

export function parseFeed(xml) {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  return items.map(parseItem).filter((d) => d.title && d.url);
}

export function mergeDeals(lists) {
  const seen = new Map();
  for (const d of lists.flat()) if (!seen.has(d.id)) seen.set(d.id, d);
  return [...seen.values()].sort((a, b) => (b.postedAt || "").localeCompare(a.postedAt || ""));
}
