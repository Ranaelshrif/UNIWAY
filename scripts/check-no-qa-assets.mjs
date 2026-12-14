// Fails the build if QA tooling artifacts (_qa folders or *_qa* files) end up in dist/.
// QA tools live in qa-tools/ and must never be packaged into the web bundle or the APK.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = 'dist';

if (!existsSync(DIST)) {
  console.error(`check-no-qa-assets: ${DIST}/ does not exist. Run the build first.`);
  process.exit(1);
}

const offenders = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (name.includes('_qa')) offenders.push(relative(process.cwd(), full));
    if (statSync(full).isDirectory()) walk(full);
  }
}

walk(DIST);

if (offenders.length > 0) {
  console.error(`check-no-qa-assets: FAILED. ${offenders.length} QA asset(s) found under ${DIST}/:`);
  for (const p of offenders) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(`check-no-qa-assets: PASS. No QA assets under ${DIST}/.`);
