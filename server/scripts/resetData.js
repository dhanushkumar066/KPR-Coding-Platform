/**
 * Clear the exam data, to hand a deployment over clean.
 *
 *   npm run reset -- --yes
 *   npm run reset -- --yes --keep-staff
 *
 * A machine that has been rehearsed on carries the rehearsal: practice tests,
 * invented students, half-finished attempts. None of that should greet a real
 * class, and on a laptop used for demos it is the first thing a teacher sees.
 *
 * This deletes data, so it is deliberately awkward:
 *
 *   --yes              required; without it this only reports what it would do
 *   --keep-staff       keep admin and teacher accounts, and their departments
 *   --discard-results  additionally required if any attempt has been submitted,
 *                      because that is somebody's graded paper
 *
 * The question library is deleted too — `npm run seed` puts the samples back.
 * Nothing here touches .env, uploads on disk, or the accounts' sign-in method.
 */
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';

const args = process.argv.slice(2);
const has = (f) => args.includes(f);

const MODELS = ['Attempt', 'Submission', 'Test', 'Question'];

async function load(name) {
  const mod = await import(`../src/models/${name}.js`);
  return mod[name];
}

async function main() {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 });
  console.log(`\n  Database: ${mongoose.connection.name}\n`);

  const { User } = await import('../src/models/User.js');
  const counts = {};
  for (const name of MODELS) counts[name] = await (await load(name)).countDocuments({});

  const staffFilter = { role: { $in: ['admin', 'teacher'] } };
  const staff = await User.countDocuments(staffFilter);
  const students = await User.countDocuments({ role: { $nin: ['admin', 'teacher'] } });

  for (const [k, v] of Object.entries(counts)) console.log(`    ${k.padEnd(12)} ${v}`);
  console.log(`    ${'Students'.padEnd(12)} ${students}`);
  console.log(`    ${'Staff'.padEnd(12)} ${staff}${has('--keep-staff') ? '  (keeping)' : ''}`);

  /*
   * A submitted attempt is a graded paper. Deleting one because somebody was
   * tidying up before a demo is not a mistake you can walk back, so it needs
   * its own acknowledgement rather than riding along on --yes.
   */
  const Attempt = await load('Attempt');
  const submitted = await Attempt.countDocuments({ submittedAt: { $ne: null } });
  if (submitted && !has('--discard-results')) {
    console.log(
      `\n  ${submitted} attempt(s) have been submitted — those are graded papers.\n` +
        '  Export the marks first if anyone may want them, then re-run with --discard-results.\n'
    );
    await mongoose.disconnect();
    process.exit(1);
  }

  if (!has('--yes')) {
    console.log('\n  Dry run. Nothing was deleted. Add --yes to do it.\n');
    await mongoose.disconnect();
    return;
  }

  for (const name of MODELS) {
    const res = await (await load(name)).deleteMany({});
    console.log(`  deleted ${res.deletedCount} ${name}`);
  }

  if (has('--keep-staff')) {
    const res = await User.deleteMany({ role: { $nin: ['admin', 'teacher'] } });
    console.log(`  deleted ${res.deletedCount} student accounts, kept ${staff} staff`);
  } else {
    const res = await User.deleteMany({});
    console.log(`  deleted ${res.deletedCount} accounts`);
    console.log('\n  No accounts remain. The first address in ADMIN_EMAILS becomes');
    console.log('  head of department again on their next sign-in.');
  }

  console.log('\n  Clean. Run `npm run seed` to restore the sample question library.\n');
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('reset failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
