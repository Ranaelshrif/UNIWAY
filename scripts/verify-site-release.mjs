// Verifies site/ before GitHub Pages packaging.
// - required files exist, release.json is valid JSON
// - no .env files
// - no APK/AAB except the exact file referenced by the active release channel
// - referenced APK size and SHA-256 match release.json
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const siteDir = process.cwd();

function fail(msg) {
  console.error(`::error::${msg}`);
  process.exit(1);
}

const required = ['index.html', 'styles.css', 'main.js', 'download/release.json', 'robots.txt'];
for (const f of required) {
  if (!existsSync(join(siteDir, f))) fail(`Missing required file: ${f}`);
}

const binaries = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full);
    else if (name === '.env' || name.startsWith('.env.')) fail(`Found env file in site/: ${relative(siteDir, full)}`);
    else if (name.endsWith('.apk') || name.endsWith('.aab')) binaries.push(relative(siteDir, full).replace(/\\/g, '/'));
  }
}
walk(siteDir);

let release;
try {
  release = JSON.parse(readFileSync(join(siteDir, 'download/release.json'), 'utf8'));
} catch (e) {
  fail(`download/release.json is not valid JSON: ${e.message}`);
}

const channels = release.channels || {};
const active = channels.official && channels.official.available
  ? channels.official
  : (channels.test && channels.test.available ? channels.test : null);

if (!active || !active.file) {
  if (binaries.length > 0) fail(`APK/AAB found but release.json has no active channel: ${binaries.join(', ')}`);
  console.log('Site validation passed. No APK published.');
  process.exit(0);
}

const expectedRel = `download/${active.file}`;
const extra = binaries.filter((p) => p !== expectedRel);
if (extra.length > 0) fail(`Unexpected APK/AAB files in site/: ${extra.join(', ')}`);

const apkPath = join(siteDir, expectedRel);
if (!existsSync(apkPath)) fail(`Missing APK referenced by release.json: ${expectedRel}`);

const buf = readFileSync(apkPath);
const sha = createHash('sha256').update(buf).digest('hex');
if (buf.length !== active.sizeBytes) fail(`APK size mismatch: file ${buf.length} vs release.json ${active.sizeBytes}`);
if (sha !== active.sha256) fail(`APK SHA-256 mismatch: file ${sha} vs release.json ${active.sha256}`);

console.log(`Site validation passed. APK verified: ${expectedRel} (${buf.length} bytes, sha256 ${sha})`);
