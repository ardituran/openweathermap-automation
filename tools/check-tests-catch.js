#!/usr/bin/env node
/**
 * Proves the suite can still fail.
 *
 * A green run means nothing if the assertions stopped asserting. This script
 * breaks one thing on purpose, checks that the suite goes red, then puts it
 * back. Three mutations, because the UI layer, the single object contract, and
 * the list contract fail in different ways, and a broken assertion in one would
 * not show up in the other.
 *
 * Nothing here touches the network or a real API key.
 *
 * The two local servers are started once per mutation and shared by its run, so this
 * script sets PW_OWN_SERVERS and the Playwright config skips its own webServer.
 *
 * Usage: node tools/check-tests-catch.js
 */

const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const servers = [
  { script: 'tools/serve-fixture.js', url: 'http://127.0.0.1:8080/api' },
  { script: 'tools/serve-api-stub.js', url: 'http://127.0.0.1:8081/data/2.5/weather?q=London&appid=stub-key' },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(url, attempt = 0) {
  try {
    const response = await fetch(url);
    if (response.ok) return;
  } catch {
    // not up yet
  }
  if (attempt > 40) throw new Error(`server tidak siap: ${url}`);
  await sleep(250);
  return waitFor(url, attempt + 1);
}

function runPlaywright(args) {
  try {
    execFileSync('npx', ['playwright', 'test', ...args], {
      cwd: root,
      stdio: 'ignore',
      env: { ...process.env, PW_OWN_SERVERS: '1' },
    });
    return { failed: false };
  } catch {
    return { failed: true };
  }
}

function applyMutation(relativePath, mutate) {
  const target = path.join(root, relativePath);
  const original = fs.readFileSync(target, 'utf8');
  fs.writeFileSync(target, mutate(original));
  return () => fs.writeFileSync(target, original);
}

const mutations = [
  {
    name: 'fixture heading renamed',
    file: 'tests/ui/fixture/index.html',
    mutate: (html) => html.replace('Current Weather Data', 'Current Weather Datum'),
    args: ['--project=ui-desktop', '--grep', 'renders exactly the expected product cards'],
    covers: 'lapisan UI sadar ketika halaman berhenti sesuai daftar produk yang diharapkan',
  },
  {
    name: 'stub answers 200 for an unknown city',
    file: 'tools/serve-api-stub.js',
    mutate: (source) =>
      source.replace(
        "send(res, 404, { cod: '404', message: 'city not found' });",
        "send(res, 200, { cod: '200', message: 'city not found' });"
      ),
    args: ['--project=api-stub', '--grep', 'unknown city on current weather returns 404'],
    covers: 'lapisan contract sadar ketika server berhenti membalas status yang dijanjikan',
  },
  {
    name: 'forecast stub answers an empty slot list',
    file: 'tools/serve-api-stub.js',
    mutate: (source) =>
      source.replace(
        'const slots = Number.isFinite(requested) && requested > 0 ? Math.min(requested, 5) : 5;',
        'const slots = Number.isFinite(requested) && requested > 0 ? Math.min(requested, 5) : 0;'
      ),
    args: ['--project=api-stub', '--grep', 'a valid key and a known city return 200 with a list of slots'],
    covers: 'lapisan contract endpoint kedua sadar ketika daftar slot datang kosong',
  },
];

async function main() {
  let status = 0;

  console.log(`Memeriksa ${mutations.length} mutasi. Suite harus merah di tiap mutasi.\n`);

  try {
    for (const mutation of mutations) {
      // Order matters: the file is broken first, then the servers start, because
      // a server process keeps the code it was started with.
      const restore = applyMutation(mutation.file, mutation.mutate);
      const children = servers.map(({ script }) =>
        spawn('node', [script], { cwd: root, stdio: 'ignore' })
      );

      try {
        for (const server of servers) await waitFor(server.url);
        const result = runPlaywright(mutation.args);

        if (result.failed) {
          console.log(`OK    ${mutation.name}`);
          console.log(`      ${mutation.covers}`);
        } else {
          console.log(`GAGAL ${mutation.name}`);
          console.log(`      Suite tetap hijau padahal ${mutation.file} sudah dirusak.`);
          console.log('      Artinya ada assertion yang tidak menguji apa-apa.');
          status = 1;
        }
      } finally {
        for (const child of children) child.kill();
        restore();
        await sleep(500);
      }
      console.log('');
    }

    if (status === 0) {
      console.log('HASIL: semua mutasi tertangkap. Suite masih bisa gagal.');
    } else {
      console.log('HASIL: ada mutasi yang lolos. Perbaiki assertion yang bersangkutan.');
    }
  } finally {
    process.exit(status);
  }
}

main();
