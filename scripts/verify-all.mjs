/**
 * Run every verification suite and report once.
 *
 *   npm run verify
 *
 * There are fourteen of these, each guarding a different way grading has gone
 * wrong before. Knowing all fourteen script names is not a reasonable thing to
 * ask of whoever deploys this, and a suite nobody runs guards nothing — so this
 * runs the lot and prints one verdict.
 *
 * Unlike `preflight`, this touches no deployment: it checks that the *code* is
 * correct, not that this machine is fit to run an exam. Run this after changing
 * anything; run preflight on the exam server the morning of the paper.
 *
 * The scripts are invoked directly rather than through `npm run`, which would
 * otherwise spawn two nested npm processes per suite — about ninety seconds of
 * pure startup across fourteen of them.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'server');

const SUITES = [
  ['compare', 'answer comparison across types', 'src/scripts/verifyCompare.js'],
  ['languages', 'language ids and boilerplate', 'src/scripts/verifyLanguages.js'],
  ['nodes', 'linked-list and tree parsing', 'src/scripts/verifyNodes.js'],
  ['types', 'type coercion at the boundary', 'src/scripts/verifyTypes.js'],
  ['classes', 'class-based question harnesses', 'src/scripts/verifyClasses.js'],
  ['native', 'native driver generation', 'src/scripts/verifyNative.js'],
  ['seed', 'the seeded question set', 'src/scripts/verifySeed.js'],
  ['signature', 'function signature parsing', 'src/scripts/verifySignature.js'],
  ['caseinput', 'test case input parsing', 'src/scripts/verifyCaseInput.js'],
  ['nat', 'numerical answer tolerance', 'src/scripts/verifyNat.js'],
  ['palette', 'question palette state', 'scripts/verifyPalette.js'],
  ['gate', 'GATE marking, including negatives', 'scripts/verifyGate.js'],
  ['scope', 'department scoping and ownership', 'scripts/verifyScope.js'],
  ['calculator', 'the exam scientific calculator', 'scripts/verifyCalculator.js'],
];

/*
 * Each suite prints its own format: some a "23 passed, 0 failed" tally, some
 * "25/25 passed", and the language ones a per-language line each followed by
 * "5 of 5 languages working". Picking the last line with a number in it lands
 * on a per-language line and reports the suite as though only C were tested —
 * so drop the per-item lines and the database chatter first.
 */
function summarise(output) {
  const lines = output
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^(PASS|FAIL|ok)\b/i.test(l) && !/^\[db\]/.test(l));
  const withNumbers = lines.filter((l) => /\d/.test(l));
  return (withNumbers[withNumbers.length - 1] || lines[lines.length - 1] || '').slice(0, 48);
}

const results = [];
for (const [name, what, script] of SUITES) {
  const t0 = Date.now();
  const run = spawnSync(process.execPath, [script], {
    cwd: SERVER,
    encoding: 'utf8',
  });
  results.push({
    name,
    what,
    ok: run.status === 0,
    ms: Date.now() - t0,
    tally: summarise(`${run.stdout || ''}${run.stderr || ''}`),
    output: `${run.stdout || ''}${run.stderr || ''}`,
  });
  process.stdout.write(run.status === 0 ? '.' : 'F');
}

console.log('\n');
const pad = (s, n) => String(s).padEnd(n);
for (const r of results) {
  console.log(`${r.ok ? '  ok  ' : ' FAIL '} ${pad(r.name, 12)} ${pad(r.what, 34)} ${r.tally}`);
}

const failed = results.filter((r) => !r.ok);
console.log('');
if (failed.length) {
  for (const r of failed) {
    console.log(`--- verify:${r.name} ---`);
    console.log(r.output.trim().split('\n').slice(-25).join('\n'));
    console.log('');
  }
  console.log(`  ${failed.length} of ${results.length} suites failed. Do not publish this.\n`);
  process.exit(1);
}
console.log(
  `  All ${results.length} suites passed in ${(results.reduce((a, r) => a + r.ms, 0) / 1000).toFixed(1)}s.\n`
);
