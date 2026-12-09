// Makes the two settings the admin's sign-in needs. Run it on your own computer:
//   node scripts/admin-password.mjs
// It asks for the password twice (nothing is shown as you type) and prints two lines to paste into
// Vercel → this project → Settings → Environment Variables. The password itself is never stored anywhere.
import { createInterface } from 'node:readline';
import { randomBytes } from 'node:crypto';
import { makeHash } from '../lib/auth.js';

function ask(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => { if (!muted || s.includes(question)) rl.output.write(s); };
    rl.question(question, (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
    muted = true;
  });
}

const pw = await ask('New admin password (at least 12 characters): ');
if (pw.length < 12) { console.error('Too short: use at least 12 characters (a few words together work well).'); process.exit(1); }
if (await ask('The same password again: ') !== pw) { console.error('The two did not match. Nothing was made.'); process.exit(1); }

console.log(`
Add these two in Vercel → Settings → Environment Variables (Production), then redeploy:

ADMIN_PASSWORD_HASH=${await makeHash(pw)}
ADMIN_SESSION_SECRET=${randomBytes(32).toString('hex')}

Changing them later signs every device out.`);
