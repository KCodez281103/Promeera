# Promeera Deals

UK deals and price comparison site for www.promeera.com.

- `public/` static pages (deals homepage, About, Contact, Privacy).
- `api/deals.js` Vercel serverless function. Reads the public HotUKDeals RSS feeds, parses them (`lib/parse.js`)
  and returns JSON. Vercel's edge cache keeps it for 10 minutes.
- No build step and no dependencies.

## Local preview

    npm run dev              # live feed (needs internet access to hotukdeals.com)
    FIXTURE=1 npm run dev    # sample feed from test/fixture.xml
    npm test

## Deploy on Vercel

1. Vercel > Add New > Project > import this repo. Framework preset: **Other**. Leave build settings empty.
2. In the old Promeera project: Settings > Domains > remove `promeera.com` and `www.promeera.com`.
3. In this project: Settings > Domains > add `www.promeera.com` (and `promeera.com` redirecting to it). DNS already points at Vercel.
