// One static snapshot for every playtest script (run.cjs, kit.cjs, battle_kit.cjs, tests*.cjs,
// trainer_sight.cjs), built with vite.playtest.config.mjs and rebuilt only when it is stale.
//
//   const { snapshot } = require('./lib/snapshot.cjs')
//   const DIST = snapshot(args)          // → the directory to serve
//
// Default (no --dist): tools/playtest/out/dist is a symlink to out/snapshots/<id>. A stale or
// missing snapshot is built into a new out/snapshots/<id> under a lock, then the symlink is swapped
// atomically - a script that is already serving the previous snapshot keeps its files (it serves
// the resolved directory). The newest few snapshots are kept.
// --dist DIR: that directory is used as is and rebuilt in place when stale or missing.
// --no-build: reuse whatever exists (warns when it is older than the sources); builds only if missing.
// Staleness: the newest mtime under src/, public/ (not *.md), index.html, vite configs, package.json, tsconfig*
// against the stamp written into the snapshot when it was built.
'use strict'
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const ROOT = path.resolve(__dirname, '../../..')
const OUT = path.resolve(__dirname, '../out')
const DEFAULT = path.join(OUT, 'dist')
const STORE = path.join(OUT, 'snapshots')
const STAMP = '.snapshot.json'
const KEEP = 3

function newestMtime() {
  let newest = 0
  const visit = (p) => {
    let st
    try { st = fs.statSync(p) } catch { return }
    if (st.isDirectory()) {
      for (const e of fs.readdirSync(p)) if (e !== 'node_modules' && e !== '__tests__' && !e.startsWith('.')) visit(path.join(p, e)) // tests are not built
    } else if (st.mtimeMs > newest && !p.endsWith('.md')) newest = st.mtimeMs // docs (FLAGS.md) are not built
  }
  for (const p of ['src', 'public', 'index.html', 'vite.config.ts', 'package.json', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json', 'tools/playtest/vite.playtest.config.mjs']) visit(path.join(ROOT, p))
  return newest
}

function readStamp(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, STAMP), 'utf8')) } catch { return null }
}

function build(dir, sourceMtime) {
  console.log('building snapshot →', path.relative(ROOT, dir))
  execSync(`npx vite build --config tools/playtest/vite.playtest.config.mjs --outDir ${JSON.stringify(dir)} --logLevel warn`, { cwd: ROOT, stdio: 'inherit' })
  fs.writeFileSync(path.join(dir, STAMP), JSON.stringify({ sourceMtime, builtAt: new Date().toISOString() }))
}

function sleepSync(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms) }

/** A simple cross-process lock (another script may be building the default snapshot). */
function withLock(fn) {
  fs.mkdirSync(OUT, { recursive: true })
  const lock = path.join(OUT, '.snapshot.lock')
  const t0 = Date.now()
  for (;;) {
    try {
      fs.writeFileSync(lock, String(process.pid), { flag: 'wx' })
      break
    } catch {
      let age = 0
      try { age = Date.now() - fs.statSync(lock).mtimeMs } catch { continue }
      if (age > 10 * 60 * 1000) { try { fs.unlinkSync(lock) } catch { /* someone else */ } continue }
      if (Date.now() - t0 > 12 * 60 * 1000) throw new Error('snapshot lock held too long: ' + lock)
      sleepSync(1000)
    }
  }
  try { return fn() } finally { try { fs.unlinkSync(lock) } catch { /* gone */ } }
}

function fresh(dir, src) {
  const s = fs.existsSync(path.join(dir, 'index.html')) && readStamp(dir)
  return !!s && s.sourceMtime >= src
}

/** Resolve (and if needed build) the snapshot for this run. `args` = process.argv.slice(2). */
function snapshot(args, opts = {}) {
  const i = args.indexOf('--dist')
  const explicit = i >= 0 ? path.resolve(args[i + 1]) : opts.dist ? path.resolve(opts.dist) : null
  const noBuild = args.includes('--no-build')
  const src = newestMtime()
  if (explicit) {
    const have = fs.existsSync(path.join(explicit, 'index.html'))
    if (have && (noBuild || fresh(explicit, src))) {
      if (!fresh(explicit, src)) console.warn(`snapshot ${path.relative(ROOT, explicit)} is older than the sources (--no-build: reusing it)`)
      return explicit
    }
    build(explicit, src)
    return explicit
  }
  return withLock(() => {
    // a legacy real directory at out/dist: move it into the store so the symlink can take its place
    let st = null
    try { st = fs.lstatSync(DEFAULT) } catch { /* none */ }
    if (st && !st.isSymbolicLink()) {
      fs.mkdirSync(STORE, { recursive: true })
      fs.renameSync(DEFAULT, path.join(STORE, `legacy-${Date.now()}`))
      st = null
    }
    const cur = st ? fs.realpathSync(DEFAULT) : null
    if (cur && fs.existsSync(path.join(cur, 'index.html')) && (noBuild || fresh(cur, src))) {
      if (!fresh(cur, src)) console.warn('snapshot out/dist is older than the sources (--no-build: reusing it)')
      return cur
    }
    fs.mkdirSync(STORE, { recursive: true })
    const dir = path.join(STORE, `s-${Date.now()}`)
    build(dir, src)
    const tmp = `${DEFAULT}.tmp-${process.pid}`
    try { fs.unlinkSync(tmp) } catch { /* none */ }
    fs.symlinkSync(path.relative(OUT, dir), tmp)
    fs.renameSync(tmp, DEFAULT)
    // keep the newest few (older ones may still be served by a long run: only remove those > 3 h old)
    const old = fs.readdirSync(STORE).map((n) => path.join(STORE, n)).filter((p) => p !== dir)
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs).slice(KEEP - 1)
    for (const p of old) if (Date.now() - fs.statSync(p).mtimeMs > 3 * 3600 * 1000) fs.rmSync(p, { recursive: true, force: true })
    return dir
  })
}

module.exports = { snapshot, newestMtime, DEFAULT_DIST: DEFAULT }
