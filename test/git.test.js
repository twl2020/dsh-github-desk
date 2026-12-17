import assert from 'node:assert/strict'
import childProcess, { execFileSync } from 'node:child_process'
import { syncBuiltinESMExports } from 'node:module'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import { gitAction } from '../git.js'

// Run this file in its own Node process. No local machine configuration,
// hooks, shared repositories, credentials or network calls are needed.
const temp = path.resolve(tmpdir())
const root = await mkdtemp(path.join(temp, 'dsh-git-test-'))
const env = { ...process.env }
for (const key of Object.keys(process.env)) if (key.startsWith('GIT_')) delete process.env[key]
process.env.GIT_CONFIG_NOSYSTEM = '1'
process.env.GIT_CONFIG_GLOBAL = path.join(root, 'empty.gitconfig')
const execFile = childProcess.execFile
const transports = []
childProcess.execFile = (exe, args, options, cb) => {
  if (options.env.GIT_ALLOW_PROTOCOL) {
    transports.push(args)
    return queueMicrotask(() => cb(null, 'simulated transport', ''))
  }
  return execFile(exe, args, options, cb)
}
syncBuiltinESMExports()
after(async () => {
  childProcess.execFile = execFile
  syncBuiltinESMExports()
  for (const key of Object.keys(process.env)) if (key.startsWith('GIT_')) delete process.env[key]
  for (const [key, value] of Object.entries(env)) if (key.startsWith('GIT_')) process.env[key] = value
  assert.equal(path.dirname(root), temp)
  assert.match(path.basename(root), /^dsh-git-test-[a-zA-Z0-9]{6}$/)
  await rm(root, { recursive: true, force: true, maxRetries: 3 })
})

const raw = (dir, ...args) => execFileSync('git', args, {
  cwd: dir, env: { ...process.env, GIT_ALLOW_PROTOCOL: '' }, windowsHide: true, encoding: 'utf8',
}).trim()

async function repo(initial = true) {
  const dir = await mkdtemp(path.join(root, '测试 仓库 '))
  const run = (op, args = {}) => gitAction({ dir, op, ...args })
  const write = (file, data) => writeFile(path.join(dir, file), data)
  const commit = async (message, data) => {
    if (data !== undefined) await write('one', data)
    await run('stageAll')
    await run('commit', { message })
    return raw(dir, 'rev-parse', 'HEAD')
  }
  assert.equal((await run('init')).dir, dir)
  await run('identity', { name: 'Git 测试员', email: 'test@example.invalid' })
  if (initial) await commit('首次提交', 'hello\n')
  return { dir, run, write, commit }
}

test('unborn HEAD, literal paths, stage/reset, previews, identity, rename and discard', async () => {
  const { dir, run, write } = await repo(false)
  const empty = await run('status')
  assert.equal(empty.branch, 'main')
  assert.equal(empty.head, '')
  assert.deepEqual(await run('log'), { commits: [], more: false })
  const file = { path: '-新建 [a].txt' }
  await write(file.path, '第一行\n')
  await write('-新建 a.txt', 'other\n')
  assert.match((await run('diff', { ...file, staged: false })).text, /\+第一行/)
  await assert.rejects(run('discard', file))
  await run('stage', file)
  const changes = (await run('status')).files
  assert.deepEqual(changes.find(f => f.path === file.path), { ...file, x: 'A', y: ' ' })
  assert.equal(changes.find(f => f.path !== file.path).x, '?')
  assert.match((await run('diff', { ...file, staged: true })).text, /\+第一行/)
  await run('unstage', file)
  await run('stageAll')
  await run('unstageAll')
  assert.ok((await run('status')).files.every(f => f.x + f.y === '??'))
  await run('stageAll')
  await run('commit', { message: '初次提交\n\n说明' })
  const { commits, more } = await run('log', { page: 1 })
  assert.equal(more, false)
  assert.equal(commits[0].subject, '初次提交')
  assert.equal(commits[0].author, 'Git 测试员')
  assert.equal(commits[0].hash, (await run('status')).head)
  assert.match((await run('show', commits[0])).text, /说明/)
  await write(file.path, 'staged\n')
  await run('stage', file)
  await write(file.path, 'unstaged\n')
  assert.match((await run('diff', { ...file, staged: false })).text, /\+unstaged/)
  await run('discard', file)
  assert.equal(await readFile(path.join(dir, file.path), 'utf8'), 'staged\n')
  await run('commit', { message: '修订', amend: true })
  assert.equal((await run('log')).commits.length, 1)
  await rename(path.join(dir, file.path), path.join(dir, 'new'))
  await run('stageAll')
  assert.deepEqual((await run('status')).files, [{ x: 'R', y: ' ', path: 'new', oldPath: file.path }])
  await run('unstage', { path: 'new' })
  assert.equal(raw(dir, 'diff', '--cached'), '')
})

test('local branches, tags, cherry-pick, revert and soft undo', async () => {
  const { dir, run, commit } = await repo()
  await run('branchCreate', { name: 'topic/patch' })
  const hash = await commit('工作项', 'content\n')
  await run('branchRename', { name: 'topic/patch', newName: 'patch' })
  await run('switch', { name: 'main' })
  await assert.rejects(run('branchDelete', { name: 'patch' }))
  await run('cherryPick', { hash })
  assert.equal(raw(dir, 'show', 'HEAD:one'), 'content')
  await run('revert', { hash })
  assert.equal(raw(dir, 'show', 'HEAD:one'), 'hello')
  await run('undoCommit')
  assert.equal((await run('status')).files[0].x, 'M')
  await run('unstageAll')
  await run('discard', { path: 'one' })
  await run('merge', { name: 'patch' })
  await run('branchDelete', { name: 'patch' })
  await run('tag', { name: 'v1.0' })
  assert.deepEqual((await run('status')).tags, ['v1.0'])
  await run('tagDelete', { name: 'v1.0' })
  raw(dir, 'switch', '-q', '--detach')
  assert.equal((await run('status')).branch, '')
})

test('conflicts: detect, abort merge and continue rebase without an editor', async () => {
  const { run, commit, write } = await repo()
  await run('branchCreate', { name: 'topic' })
  await commit('topic', 'topic\n')
  await run('switch', { name: 'main' })
  await commit('main', 'main\n')
  await assert.rejects(run('merge', { name: 'topic' }))
  const status = await run('status')
  assert.equal(status.operation, 'merge')
  assert.deepEqual(status.files, [{ x: 'U', y: 'U', path: 'one' }])
  await assert.rejects(run('discard', { path: 'one' }))
  await run('abort')
  await assert.rejects(run('rebase', { name: 'topic' }))
  assert.equal((await run('status')).operation, 'rebase')
  await write('one', 'resolved\n')
  await run('stage', { path: 'one' })
  await run('continue')
  assert.equal((await run('status')).operation, undefined)
  assert.equal((await run('log')).commits.length, 3)
})

test('stash contains untracked files; operations serialize after failures', async () => {
  const { run, write } = await repo()
  await write('test', 'untracked')
  const saved = { ref: 'stash@{0}' }
  await run('stash', { message: '保存进度' })
  const [stash] = (await run('status')).stashes
  assert.match(stash.message, /保存进度/)
  assert.match(stash.hash, /^[a-f0-9]{40,64}$/)
  await run('stashApply', saved)
  assert.equal((await run('status')).files[0].path, 'test')
  await run('stashDrop', saved)
  await run('stash')
  await run('stashPop', saved)
  const [failure, , result] = await Promise.all([
    assert.rejects(run('stage', { path: 'missing' })), run('stage', { path: 'test' }), run('status'),
  ])
  assert.equal(failure, undefined)
  assert.equal(result.files[0].x, 'A')
})

test('offline remotes: explicit URLs, tracking and rejection before transport', async () => {
  const { dir, run, commit } = await repo()
  const name = 'origin'
  const url = 'https://github.com/example/project.git'
  await run('remoteAdd', { name, url })
  assert.deepEqual((await run('status')).remotes, [{ name, url }])
  await run('remoteSet', { name, url: 'git@github.com:example/project.git' })
  await run('remoteSet', { name, url: 'ssh://git@github.com/example/project' })
  raw(dir, 'update-ref', 'refs/remotes/origin/topic', 'HEAD')
  await run('switch', { name: 'origin/topic' })
  await commit('local', 'local')
  const branches = await run('status')
  assert.deepEqual(branches.remoteBranches, ['origin/topic'])
  assert.equal(branches.upstream, 'origin/topic')
  assert.equal(branches.ahead, 1)
  await run('remoteSet', { name, url })
  await run('tag', { name: 'topic' })
  await run('fetch', { remote: name })
  await run('pull', { remote: name })
  await run('push', { remote: name })
  await run('clone', { dir: path.join(root, 'new-clone'), url })
  assert.equal(transports.length, 4)
  assert.ok(transports[1].includes('--ff-only'))
  assert.equal(transports[2].at(-1), 'refs/heads/topic:refs/heads/topic')
  raw(dir, 'config', 'remote.origin.pushurl', 'https://github.com/elsewhere/proj.git')
  await assert.rejects(run('push', { remote: name }), /改写/)
  raw(dir, 'config', 'url.file:///invalid/.insteadOf', 'https://github.com/')
  await assert.rejects(run('fetch', { remote: name }), /改写/)
  await assert.rejects(run('pull', { remote: name }), /改写/)
  await assert.rejects(run('clone', { dir: path.join(dir, 'no-clone'), url }), /改写/)
  raw(dir, 'config', 'remote.origin.url', 'https://user:dummy@github.com/example/project')
  assert.deepEqual((await run('status')).remotes, [{ name, url: '' }])
  await assert.rejects(run('tagPush', { remote: name, name: 'v1' }), /无凭据/)
  assert.equal(transports.length, 4)
  await run('remoteRemove', { name })
})

test('scp-style GitHub URLs survive cloning and remote creation with an HTTPS rewrite', async () => {
  const { dir, run } = await repo(false)
  const url = 'git@github.com:example-org/sample.repo.git'
  raw(dir, 'config', 'url.git@github.com:.insteadOf', 'https://github.com/')
  const target = path.join(dir, 'sample.repo')
  await run('clone', { dir: target, url })
  assert.deepEqual(transports.at(-1).slice(-3), ['--', url, target])
  await run('remoteAdd', { name: 'origin', url })
  assert.deepEqual((await run('status')).remotes, [{ name: 'origin', url }])
})

test('root-only operations, no arbitrary paths/arguments, bounded preview and cancellation', async () => {
  const { dir, run, write } = await repo()
  const sub = path.join(dir, 'sub')
  await mkdir(sub)
  await rename(path.join(dir, 'one'), path.join(sub, 'backup'))
  await mkdir(path.join(dir, 'one'))
  await write('one/untracked', 'preserve this')
  await assert.rejects(run('discard', { path: 'one' }), /目录/)
  assert.equal(await readFile(path.join(dir, 'one/untracked'), 'utf8'), 'preserve this')
  await assert.rejects(run('status', { dir: sub }))
  await assert.rejects(run('status', { dir: '..' }))
  await assert.rejects(run('init'))
  await assert.rejects(run('init', { dir: path.join(sub, 'missing') }))
  await assert.rejects(run('clone', { url: 'https://github.com/example/project' }))
  for (const url of ['file:///tmp/repo', 'https://token@github.com/example/project', 'https://github.com.bad/example/project', 'ext::something', '--upload-pack=foo', 'ssh://other@github.com/example/project']) {
    await assert.rejects(run('remoteAdd', { name: 'bad', url }), /无凭据/)
  }
  await assert.rejects(run('remoteAdd', { name: 'bad', url: 'git@github.com/example/project' }), /冒号/)
  for (const p of ['..', '.git/config', ':/*', '.', 'sub/../one']) await assert.rejects(run('stage', { path: p }))
  await assert.rejects(run('show', { hash: '--all' }))
  await assert.rejects(run('branchCreate', { name: '--detach' }))
  await assert.rejects(run('stashDrop', { ref: 'HEAD' }))
  await assert.rejects(run('log', { page: -3 }))
  await write('large', Buffer.alloc(2 ** 22))
  await assert.rejects(run('diff', { path: 'large', staged: false }), /2 MiB/)
  await assert.rejects(gitAction({ dir, op: 'stageAll' }, AbortSignal.abort()), { name: 'AbortError' })
  assert.equal(raw(dir, 'diff', '--cached'), '')
})
