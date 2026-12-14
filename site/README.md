# UNIWAY public website (`site/`)

Static landing page for students: what UNIWAY does, the campus map, and the
Android download. No build step, no framework, no secrets.

## Preview locally

```bash
cd site
python -m http.server 8080 --bind 127.0.0.1
# open http://127.0.0.1:8080/
```

Test the English version with `http://127.0.0.1:8080/?lang=en`.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | The page. Arabic is the source text; every element with `data-en` has its English text. |
| `styles.css` | All styles. Brand tokens at the top. |
| `main.js` | Language switch, release info, QR state, copy checksum. |
| `assets/uniway-logo.png`, `assets/uniway-app-icon.png` | Brand files copied from `brand/`. |
| `assets/annex-floor-*.svg`, `assets/campus-ground.svg` | Map previews copied from `public/maps/`. Do not edit them here. |
| `download/release.json` | Version, checksum, file name and QR settings. The page reads it. |
| `download/uniway-1.0.0-test-debug.apk` | Test build only. Not the official release. |
| `tools/make-qr.mjs` | Builds `assets/qr.svg` from the official URL. |

## Publish the APK

1. Build a signed release APK (see the main report for what is missing).
2. Copy it to `site/download/` and get its hash:
   `sha256sum site/download/<file>.apk`
3. Edit `site/download/release.json`:
   - set `official.available` to `true`, `official.file`, `official.sha256`,
     `official.sizeBytes`;
   - update `versionName`, `versionCode`, `releaseDate`;
   - keep `channels.test` only if you still want the test build online.
4. Run `sha256sum` again on the file on the server and compare.

`*.apk` is in `.gitignore`, so APK files are not committed. Upload them to the
host separately.

## Add the QR code (after the domain exists)

The QR must point to the final public URL. Do not use localhost or a LAN IP.

```bash
cd site/tools
npm install
node make-qr.mjs https://<official-domain>
```

This writes `assets/qr.svg` and sets `canonicalUrl` and `qrImage` in
`release.json`. The page then shows the QR and the URL.

The script refuses localhost, `127.0.0.1`, private IP ranges
(`10.x`, `192.168.x`, `172.16-31.x`), `*.local`, plain `http` and non-https
URLs, and host names without a dot. It only accepts a public `https` URL.

## Deploy (static hosting)

`site/` is the deployable artifact. It has no build step. Keep this layout on the
server: `index.html` at `/`, then `assets/`, `download/`, `main.js`,
`styles.css`.

Do **not** upload `site/tools/node_modules` or `site/qa`.

### 1. Check the folder before upload

```bash
cd site
python -m http.server 8080 --bind 127.0.0.1     # preview at http://127.0.0.1:8080/
curl -s http://127.0.0.1:8080/download/release.json | head -12
sha256sum download/*.apk
find . -path ./tools/node_modules -prune -o -type f -print | sort
```

- `canonicalUrl` and `qrImage` must stay empty until the domain is approved.
- `channels.official.available` must stay `false` until a signed APK exists.
- The APK file name must match `channels.<name>.file` in `release.json`.

### 2. Upload

Pick one method:

```bash
# a) rsync over SSH (destructive: --delete removes files not in site/)
rsync -av --delete --exclude tools --exclude qa site/ user@host:/var/www/uniway/

# b) any panel or drag-and-drop client (FileZilla, hosting file manager)
#    upload the contents of site/, not the folder itself
```

Keep the previous version in a separate folder (for example
`/var/www/uniway-2026-12-14`) so you can roll back by repointing the web root.

### 3. Server settings

| Item | Value |
| --- | --- |
| Protocol | HTTPS only. The QR tool accepts `https` only. |
| `.apk` type | `application/vnd.android.package-archive` |
| `.svg` type | `image/svg+xml` |
| `.json` type | `application/json` |
| Cache | `index.html`, `release.json`: `no-cache`. `assets/`: 1 day or more. |

Example for nginx:

```nginx
types { application/vnd.android.package-archive apk; }
location = /index.html        { add_header Cache-Control "no-cache"; }
location = /download/release.json { add_header Cache-Control "no-cache"; }
```

Example for Apache (`.htaccess` in the site root):

```apache
AddType application/vnd.android.package-archive .apk
<FilesMatch "^(index\.html|release\.json)$">
  Header set Cache-Control "no-cache"
</FilesMatch>
```

### 4. Verify after upload

```bash
BASE=https://<your-domain>
curl -sI  $BASE/ | head -1                       # 200
curl -s   $BASE/download/release.json | head -12 # version + hashes
curl -sI  $BASE/download/<file>.apk | grep -i -E "HTTP/|content-type|content-length"
curl -s   $BASE/?lang=en | grep -o "<html[^>]*>" # lang="en" dir="ltr" after JS
curl -s   $BASE/assets/annex-floor-1.svg -o /dev/null -w "%{http_code}
"
```

Then on a phone, not on the desktop:

1. Open `BASE` and `BASE/?lang=en`.
2. Scan the QR (after it is generated) and check the target URL.
3. Download the APK, compare the SHA-256 shown on the page with the file.
4. Install, open the app, and check the map, one room search, and the schedule.

### 5. Generate the QR last

Only after step 4 passes and the domain is approved:

```bash
cd site/tools && npm install
node make-qr.mjs https://<your-domain>
```

This writes `assets/qr.svg` and fills `canonicalUrl` and `qrImage`. Upload
`assets/qr.svg` and `download/release.json` again.

### 6. Rollback

Point the web root back to the previous folder, or re-upload the previous
`index.html`, `styles.css`, `main.js` and `download/release.json`. The site
holds no server state and no database, so a rollback needs no migration.

## Still open before public release

- No domain or hosting is configured in this repository.
- No signing key is configured, so there is no official release APK yet.
- The test APK is a debug build. Read `../UNIWAY_RELEASE_SIGNING_REQUIREMENTS.md` (repository root).
