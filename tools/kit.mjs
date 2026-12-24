// Keeps this repo's copies of shared files the same as the masters in md-claude.
// Master copy: md-claude/kit/kit/kit.mjs. Don't edit it in a project.
//
//   node tools/kit.mjs check               fail if a copy was edited here (run by npm test; works offline)
//   node tools/kit.mjs sync                bring every file in kit.json up to md-claude's main
//   node tools/kit.mjs add <master> <here> start taking a file, e.g. add kit/deploy/deploy.sh tools/deploy/deploy.sh
//
// kit.json lists the files, a hash of each and the md-claude commit they came from. sync and
// add need md-claude cloned beside this repo, or its path in MD_CLAUDE. They read origin/main,
// so work that hasn't landed there can't spread, and they never overwrite an edited copy.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'

const LIST = 'kit.json'
const fail = (why) => {
  console.error(`kit: ${why}`)
  process.exit(1)
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const load = () => {
  if (!existsSync(LIST)) fail(`no ${LIST} here. Run this from the top of the repo.`)
  const list = JSON.parse(readFileSync(LIST, 'utf8'))
  if (!list.files || Object.keys(list.files).length === 0) fail(`${LIST} lists no files, so there is nothing to check.`)
  return list
}
/** Why this copy differs from what kit.json recorded, or null when it matches. */
const drift = (path, entry) => {
  if (!existsSync(path)) return 'missing'
  return hash(readFileSync(path)) === entry.sha256 ? null : 'edited here'
}

const [command, ...args] = process.argv.slice(2)

if (command === 'check') {
  const list = load()
  const bad = Object.entries(list.files).flatMap(([path, entry]) => {
    const why = drift(path, entry)
    return why ? [`  ${path}: ${why}. Its master is md-claude/${entry.master}`] : []
  })
  if (bad.length) fail(`shared files must match their masters:\n${bad.join('\n')}\nMake the change in md-claude, land it, then run: node tools/kit.mjs sync`)
  console.log(`kit: ${Object.keys(list.files).length} shared files match md-claude ${list.from.slice(0, 7)}`)
} else if (command === 'sync' || command === 'add') {
  const home = resolve(process.env.MD_CLAUDE ?? '../md-claude')
  if (!existsSync(home)) fail(`md-claude isn't at ${home}. Clone it there, or set MD_CLAUDE.`)
  const git = (...a) => execFileSync('git', ['-C', home, ...a], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] })
  let from
  try {
    git('fetch', '-q', 'origin', '+main:refs/remotes/origin/main')
    from = git('rev-parse', 'origin/main').toString().trim()
  } catch (e) {
    fail(`couldn't fetch md-claude's main: ${e.stderr ?? e.message}`)
  }

  let list
  if (command === 'add') {
    const [master, path] = args
    if (!master || !path || args.length !== 2) fail('usage: node tools/kit.mjs add <master path in md-claude> <path here>')
    if (!resolve(path).startsWith(resolve('.') + sep)) fail(`${path} is outside this repo.`)
    list = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : { from, files: {} }
    if (list.files[path]) fail(`${path} is already in ${LIST}. Use sync.`)
    list.files[path] = { master, sha256: existsSync(path) ? hash(readFileSync(path)) : null }
  } else list = load()

  // Read and check everything first, so a refusal leaves the repo as it was.
  const next = Object.entries(list.files).map(([path, entry]) => {
    let bytes
    try {
      bytes = git('show', `${from}:${entry.master}`)
    } catch {
      fail(`md-claude's main has no ${entry.master}. Nothing was changed.`)
    }
    const now = existsSync(path) ? hash(readFileSync(path)) : null
    const theirs = hash(bytes)
    const ours = command === 'add' && path === args[1] ? now === null : now === null || now === entry.sha256
    if (!ours && now !== theirs) fail(`${path} was edited here and differs from md-claude/${entry.master}. Move the change to md-claude or undo it, then try again. Nothing was changed.`)
    return { path, entry, bytes, theirs, changed: now !== theirs }
  })
  for (const { path, entry, bytes, theirs, changed } of next) {
    entry.sha256 = theirs
    if (!changed) continue
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, bytes)
    console.log(`kit: updated ${path}`)
  }
  list.from = from
  writeFileSync(LIST, JSON.stringify(list, null, 2) + '\n')
  console.log(`kit: ${next.length} shared files at md-claude ${from.slice(0, 7)}`)
} else fail('usage: node tools/kit.mjs check | sync | add <master> <here>')
