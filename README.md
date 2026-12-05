# Unit Watch

Installable electricity tracker for the Gruha Jyothi 200-unit free limit. Plain HTML, CSS and JavaScript. No build step, no server, no accounts. All data stays on the phone.

## Files

- `index.html` is the whole app.
- `manifest.webmanifest` and `icons/` make it installable.
- `sw.js` caches everything so it works offline.
- `fonts/` holds the three fonts, so nothing loads from the internet.
- `_headers` sets cache rules on Netlify and Cloudflare Pages. Other hosts ignore it.

## What it does

- Gauge, projection (recent pace or whole cycle), daily usage chart, and a faint line for the previous cycle.
- Warnings at your first and urgent levels, and when you pass the limit.
- Estimated bill if a cycle goes past 200 units. Set your load and charges in Settings, and check them against your bill.
- Edit or delete any reading, with Undo.
- Backup file (download or share), a backup nudge, and a request for the browser to protect the data.
- Home group (live sync): Settings > Home group. One phone creates a group and shares its code or link, the others join, and from then on a reading added anywhere shows up on every phone within about a minute, with the usual alerts. Needs the Netlify function below. Data is encrypted on the phone with a key made from the group code, so the server stores only scrambled text. Anyone with the code can read and change the readings.
- Sync between phones by hand: Settings > Sync and backup has Share link, Share code and Import. Importing shows a preview and merges by default, so readings added on both phones are kept, edits take the newer version and deleted readings stay deleted. Replace is also offered. Links and codes contain your readings and are not encrypted. On iPhone, links open in Safari, whose storage is separate from the installed app, so use the code or backup file inside the installed app.
- Repeating reminder as a calendar file, so your phone calendar does the alerting.
- Share status text for WhatsApp or any app.

## Deploy

It must be served over HTTPS for the install prompt to appear. Any static host works. All paths are relative, so a sub-folder URL is fine.

- **Netlify:** open app.netlify.com/drop and drop this folder or the zip.
- **Cloudflare Pages:** create a project, choose direct upload, upload this folder.
- **GitHub Pages:** put these files at the root of a repo, turn on Pages for the main branch.

## Install

- **Android, Chrome:** an Install card appears at the top. Or use the menu, then Install app.
- **iPhone, Safari:** tap Share, then Add to Home Screen.

## Changing the app later

Edit `index.html`, then change `VERSION` at the top of `sw.js` (it is `unit-watch-v5` now, so use `unit-watch-v6`) and deploy again. Installed copies show a Reload button and keep their readings.

## Run it locally

    python3 -m http.server 8080

Then open http://localhost:8080. Service workers also work on localhost.


## Home group sync: deploying the backend

Everything above works on any static host. Live sync between phones also needs the small function in `netlify/functions/sync.mjs`, which stores one encrypted string per group in Netlify Blobs.

Netlify Drop (drag and drop) does not deploy functions, so use one of these:

- Git: push this folder to a repository and connect it in Netlify. Netlify reads `netlify.toml` and `package.json`, installs `@netlify/blobs` and publishes the function at `/api/sync`.
- CLI: run `npm install`, then `npx netlify deploy --prod` (log in and link the site first).

No keys or environment variables are needed. If the function is not deployed, the app still works and "Create a group" says sync is not set up.

- GitHub Actions: `.github/workflows/deploy.yml` deploys on every push to `main`. It makes a Netlify draft deploy and puts the preview URL in the run summary. Production changes only after the `production` environment's reviewer approves, and then that exact draft is published. It needs the repository secret `NETLIFY_AUTH_TOKEN` (a Netlify personal access token) and the repository variable `NETLIFY_SITE_ID`. Don't also link the site to Git in Netlify, or each push deploys twice.

Notes:

- Netlify Blobs is shared by every deploy of the site, so a preview deploy talks to the same groups as production.
- Each group stores one blob of a few KB. The function limits a blob to 256 KB and does not rate limit, so treat the site as personal.
- Phones poll about once a minute while the app is open and also sync when it comes to the front, when the connection returns, and a moment after you save a reading.
- Deleting a group from Settings removes its blob. Erasing everything while in a group erases it for everyone in the group.
