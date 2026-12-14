/**
 * Build the public QR code from the official website URL.
 *
 * Usage:
 *   cd site/tools && npm install
 *   node make-qr.mjs https://your-official-domain.example
 *
 * It writes site/assets/qr.svg and updates canonicalUrl + qrImage in
 * site/download/release.json. Use the final public URL only, never
 * localhost, a LAN IP or a temporary preview URL.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const here = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(here, '..');
const url = process.argv[2];

if (!url) {
  console.error('Pass the final https URL of the site, for example:');
  console.error('  node make-qr.mjs https://uniway.example.edu.eg');
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(url);
} catch {
  console.error('Not a valid URL: ' + url);
  process.exit(1);
}

const LOCAL = /^(localhost|127\.|0\.0\.0\.0$|::1$|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|(\.local|\.localhost|\.internal|\.lan)$/i;
if (LOCAL.test(parsed.hostname)) {
  console.error('Refused: the URL is local. The public QR must not point to a local address.');
  process.exit(1);
}

if (parsed.protocol !== 'https:') {
  console.error('Refused: use the final https URL. Local and plain http addresses are not allowed.');
  process.exit(1);
}

if (!parsed.hostname.includes('.')) {
  console.error('Refused: the host name is not a public domain: ' + parsed.hostname);
  process.exit(1);
}

const svgPath = path.join(siteDir, 'assets', 'qr.svg');
await QRCode.toFile(svgPath, url, {
  type: 'svg',
  errorCorrectionLevel: 'M',
  margin: 1,
  width: 640,
  color: { dark: '#303247', light: '#FFFFFF' }
});

const releasePath = path.join(siteDir, 'download', 'release.json');
const release = JSON.parse(fs.readFileSync(releasePath, 'utf8'));
release.canonicalUrl = url;
release.qrImage = 'assets/qr.svg';
fs.writeFileSync(releasePath, JSON.stringify(release, null, 2) + '\n');

console.log('QR written:', path.relative(process.cwd(), svgPath));
console.log('Points to:', url);
