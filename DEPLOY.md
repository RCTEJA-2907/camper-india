# Deploying Camper India

The production setup is:

| Piece | Service | Why |
|---|---|---|
| App | **Railway**, built from the `Dockerfile` | Long-running server, so the AI video builder (ffmpeg, yt-dlp, 30-60 s jobs) works. Vercel's serverless functions would time out. |
| Database | **Neon** Postgres | Managed Postgres with a free tier and backups. Supabase also works. |
| Photos and videos | **Cloudflare R2** | S3-compatible, no charge for downloads. AWS S3 also works. |
| Domain and DNS | **Cloudflare** | At-cost domain prices, free DNS, and the same account as R2. |

What the repo does for you:

- `Dockerfile` builds the app with ffmpeg and yt-dlp installed.
- On every start the container runs `scripts/migrate.mjs` (all SQL in `drizzle/`), then `next start`. Migrations are safe to re-run.
- `railway.json` tells Railway to build the Dockerfile and wait for `/api/health` before switching traffic.
- `/api/health` returns 200 when Postgres and upload storage are reachable, 503 otherwise.
- With `S3_BUCKET` set, uploads go to the bucket; without it, to `data/uploads` (development only).

## 1. Database: Neon

1. Sign up at neon.tech, create a project, region **AWS Asia Pacific (Singapore)** (closest to India).
2. Copy the connection string (Dashboard → Connect). It looks like `postgresql://user:pass@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`.
   This is `DATABASE_URL`.

## 2. Storage: Cloudflare R2

1. Sign up at dash.cloudflare.com. Open **R2 Object Storage** and enable it (needs a card; the free tier is 10 GB).
2. **Create bucket** named `camper-uploads`, location hint **Asia-Pacific**.
3. R2 → **Manage API tokens** → **Create API token**, permission **Object Read & Write**, limited to that bucket.
   Copy the **Access Key ID**, **Secret Access Key** and the **S3 endpoint** (`https://<account-id>.r2.cloudflarestorage.com`).
4. Optional, after the domain is live: bucket → Settings → **Custom domain** `media.camperindia.com`, and set `S3_PUBLIC_URL` to it so images load straight from Cloudflare's CDN.

## 3. App: Railway

1. Sign up at railway.com with GitHub. The Hobby plan ($5/month, usage included up to $5) is enough to start.
2. **New project → Deploy from GitHub repo → camper-india**. Pick the branch to deploy (`main` once the PRs are merged).
3. Service → **Variables**, add:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | from Neon |
   | `AUTH_SECRET` | output of `openssl rand -base64 32` |
   | `APP_URL` | `https://camperindia.com` (use the Railway URL until the domain is connected) |
   | `ANTHROPIC_API_KEY` | from console.anthropic.com |
   | `S3_BUCKET` | `camper-uploads` |
   | `S3_ENDPOINT` | R2 S3 endpoint |
   | `S3_REGION` | `auto` |
   | `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | from the R2 token |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | when ready (see README, Sign-in) |
   | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | when ready |

4. Service → **Settings → Networking → Generate Domain** to get a `*.up.railway.app` URL. Open `/api/health`; it should say `"ok": true`.
5. Region: Settings → **Region → Southeast Asia (Singapore)**, next to Neon.

Until the Google and WhatsApp keys are in, nobody can sign in on production. For a private preview you can set `DEMO_LOGIN=1`, which shows the one-click demo accounts. **Turn it off before sharing the link publicly**, since anyone could then log in as those accounts.

To load the demo vans into the production database once (this **wipes all data** in it, so only on an empty database):
`DATABASE_URL='<neon url>' npm run seed` from your Mac.

## 4. Domain: camperindia.com (bought on Cloudflare)

1. Railway service → Settings → Networking → **Custom Domain**: add `camperindia.com`, then `www.camperindia.com`. For each, Railway shows a CNAME target (like `abc123.up.railway.app`) and a TXT verification record.
2. Cloudflare → camperindia.com → **DNS → Records**, add what Railway shows:

   | Type | Name | Target | Proxy |
   |---|---|---|---|
   | CNAME | `@` | Railway's target for camperindia.com | DNS only (grey cloud) |
   | CNAME | `www` | Railway's target for www | DNS only (grey cloud) |
   | TXT | the name Railway gives | the value Railway gives | n/a |

   Cloudflare allows a CNAME on the root (`@`) and flattens it. Keep the grey cloud until Railway shows the certificate as issued. You can switch to orange (proxied) afterwards, with SSL/TLS mode **Full (strict)**.
3. Railway Variables: `APP_URL=https://camperindia.com`.
4. Google Cloud Console → Credentials → your OAuth client:
   - Authorised JavaScript origin: `https://camperindia.com`
   - Authorised redirect URI: `https://camperindia.com/api/auth/google/callback`
5. Optional: redirect `www` to the bare domain with a Cloudflare Redirect Rule (www.camperindia.com/* → https://camperindia.com/${1}, 301).

## Costs to expect at launch

Railway Hobby about $5-10/month, Neon free, R2 free up to 10 GB, domain about $10.50/year (camperindia.com at Cloudflare), plus Claude API usage per AI listing.

## Google Search Console (SEO)

The site serves `/robots.txt` and `/sitemap.xml` (guides, circuits, vans, stories and builder pages, built on every request). To get it into Google:

1. Open https://search.google.com/search-console, click **Add property** and choose **Domain**. Enter `camperindia.com`.
2. Google shows a `google-site-verification=…` TXT record. In Cloudflare, go to camperindia.com → **DNS** → **Add record**: type `TXT`, name `@`, content = that whole value. Save, wait a minute, then click **Verify** in Search Console.
3. In Search Console, open **Sitemaps** and submit `https://camperindia.com/sitemap.xml`.
4. Use **URL inspection** on `https://camperindia.com/spiti` (and the other guides) and click **Request indexing** to speed up the first crawl.

If you'd rather use the HTML-tag method (URL-prefix property), set the Railway variable `GOOGLE_SITE_VERIFICATION` to the tag's `content` value and redeploy.

Guides live in `lib/guides.ts` and are served at short URLs (`/spiti`, `/kerala`, `/coorg`, `/konkan`, `/rajasthan`); `/guides` lists them. Add a guide by adding an entry there.
