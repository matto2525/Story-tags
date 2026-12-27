# Story Pips

Live at https://storypips.com (store website), https://storypips.com/help (guide), https://storypips.com/admin (admin). The old domain tapsakes.com stays attached and redirects here.

Tap an NFC tag on a scrapbook page and hear the story behind it. No app needed.

- **Listeners** tap the tag and get a page with a big play button.
- **Makers** tap a blank tag, enter the code from their pack card once, and record the story in the browser (or upload an audio file). They can re-record or remove a story any time.
- **You** create pack codes and print insert cards from the admin page.

Built on Cloudflare Workers (app), D1 (database) and R2 (audio storage). At small scale this runs on Cloudflare's free tier, and R2 has no download fees, which matters when people replay stories.

---

## 1. Deploy (about 15 minutes, on a computer)

You need a free Cloudflare account and Node.js 18+.

```bash
npm install
npx wrangler login

# Create the database and copy the database_id it prints into wrangler.toml
npx wrangler d1 create story-tags
npx wrangler d1 execute story-tags --remote --file=schema.sql

# Create the audio bucket
npx wrangler r2 bucket create story-tags-audio

# Set the owner's admin email (sign-in codes go there)
npx wrangler d1 execute story-tags --remote --command "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL); INSERT OR REPLACE INTO settings (key, value) VALUES ('admin_email', 'you@example.com')"

# Go live
npx wrangler deploy
```

Wrangler prints your app address, like `https://story-tags.yourname.workers.dev`.

**Use your own domain before you encode any tags.** The URL is printed into every chip, so it can never change. In the Cloudflare dashboard: Workers & Pages > story-tags > Settings > Domains & Routes > add a custom domain such as `tap.yourbrand.com`. Pick a domain you will keep for decades.

To change the name shown in the app, edit `APP_NAME` in `wrangler.toml` and deploy again.

## 2. Make pack codes and insert cards

1. Open `https://YOUR-DOMAIN/admin` and sign in
2. Choose 10 or 20 tags, how many packs, and a batch name. Click **Create packs**.
3. The printable card sheet opens. Print on cardstock (business-card size, 10 per sheet) and cut.

Each card has the pack code and a QR code. Scanning the QR signs the customer into their pack on that phone.

The admin page also shows totals (packs in use, stories recorded, plays, storage used) and a CSV export of every pack code.

## 3. Encode the NFC tags

Use **NTAG213** stickers (works with every NFC iPhone and Android). Two options:

**Option A (recommended): one URL for every tag, with UID mirror**

Every tag gets the same URL, and the chip inserts its own serial number:

```
https://YOUR-DOMAIN/t/00000000000000
```

Ask your tag supplier (GoToTags and similar) to encode that URL with **UID mirror** over the 14 zeros. Or do it yourself with the free NXP "TagWriter" app on Android.

Why this is best for fulfillment: any tag works with any pack. Packing is just "10 stickers + 1 card" with nothing to match up.

**Option B: unique serial URLs**

Download a list of unique URLs from the admin page (Option B form) and give the CSV to your supplier. Also works with any pack.

Either way, ask the supplier to **lock** the tags after writing so nobody can rewrite them.

## 4. Fulfillment checklist (per pack)

- 10 or 20 NFC stickers
- 1 printed pack card (code + QR)
- Optional: a small instruction slip with "Hold the top of your phone flat on the tag"

## How it works

| Situation | What happens |
|---|---|
| Tag has a story | Anyone who taps it hears it |
| Blank tag, phone not signed in | Asks for the pack code, then opens the recorder |
| Blank tag, phone signed in to a pack with tags left | Opens the recorder |
| Pack already used all its tags | Tells them the pack is full |
| Tag owner taps their own tag | Sees the player plus "Record a new version" |

Limits: recordings up to 5 minutes (`MAX_SECONDS` in `wrangler.toml`) and 25 MB per upload.

## Notes and next steps

- **iPhone vs Android audio.** iPhones record AAC (.m4a), which plays everywhere. Recent Chrome on Android also records AAC. Older Android browsers record WebM/Opus, which very old iPhones may not play. If that shows up in testing, add server-side conversion to AAC.
- **Arweave "make it permanent" upgrade.** The `arweave_tx` column is reserved for this. Plan: upload the audio through ArDrive Turbo (pay by card, about a few cents per story), save the transaction ID, and stream from Arweave if R2 is ever unavailable. Remember Arweave files are public and cannot be deleted, so make it an opt-in.
- **Backups.** `npx wrangler d1 export story-tags --remote --output=backup.sql` saves the database. Run it regularly.
- **Lost pack card.** Find the code in the admin CSV export by date or batch, or add a "recover by email" field later.

## Files

- `src/index.js` the whole app (pages, recorder, player, admin)
- `src/admin-ui.js` how the admin looks (side menu, top bar, tables, chart)
- `schema.sql` database tables
- `wrangler.toml` Cloudflare settings

## Store and settings (wrangler.toml [vars])

- `PRICE_10`, `PRICE_20`: prices shown on the website.
- `BUY_URL_10`, `BUY_URL_20`: Stripe Payment Link URLs for the Buy buttons. While empty, the site shows a "Notify me" email signup (saved in the `signups` table).
- `SUPPORT_CONTACT`: email or phone shown on the help page and footer.

Pushing to the `main` branch on GitHub redeploys automatically.

## Admin sign-in

The owner signs in at `/admin` with a code emailed to the address in the `settings` table, key `admin_email`. To change it:
`INSERT OR REPLACE INTO settings (key, value) VALUES ('admin_email', 'you@example.com')`. Keep the address out of this repo.

Other admins use their own password, made and removed under Settings, "Admin people". Sign-ins last 30 days on each device.
