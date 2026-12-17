import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm, writeFile, readFile, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../index.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// Hermetic Git config for the real-repository test: ignore machine-wide
// url.*.insteadOf rewrites (same pattern as git.test.js; the file need not exist).
process.env.GIT_CONFIG_NOSYSTEM = '1'
process.env.GIT_CONFIG_GLOBAL = join(root, 'empty.gitconfig')
function harness() {
  const settings = { allowed: false, policy: 'danger-full-access', asks: 0 }
  const records = new Map()
  let route, tool, dispose
  apply({
    effect: setup => { dispose = setup() },
    credentials: {
      readRecord: async key => records.get(key),
      modifyRecord: async (key, fn) => records.set(key, await fn(records.get(key))),
      deleteRecord: async key => records.delete(key),
    },
    sandboxPolicy: { resolve: () => ({ mode: settings.policy }) },
    userQuestions: { async ask({ questions: [q] }) {
      settings.asks++
      assert.equal(q.intent.kind, 'approval')
      assert.ok(q.detail.includes('"op"'))
      return { answers: [{ id: q.id, selected: [settings.allowed ? q.intent.approve : q.intent.reject] }] }
    } },
    connection: { fetch: { register: value => { route = value } } },
    tools: { register: value => { tool = value } },
  })
  assert.equal(route.path, '/api/github-desk/run')
  assert.deepEqual(route.methods, ['POST'])
  const call = async payload => {
    const response = await route.fetch(new Request(`https://example.invalid${route.path}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'client-request', rpcId: 'test-1', method: 'github-desk/run', payload }),
    }))
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const json = await response.json()
    assert.equal(json.type, 'server-response')
    assert.equal(json.rpcId, 'test-1')
    if (!json.result.ok) throw Error(json.result.error.message)
    return json.result.value
  }
  const agent = async args => JSON.parse(await tool.execute(args, { signal: new AbortController().signal, agent: { session: {} } }))
  return { call, agent, route, settings, records, dispose, tool }
}

test('transport, credential isolation, persistence, disconnect, authorization and equivalent REST calls', async t => {
  const fixture = 'offline-fixture-for-tests'
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer ' + fixture)
    requests.push([url, options.method, options.body])
    if (url.endsWith('/user')) return Response.json({ login: 'example', ignored: fixture })
    if (url.endsWith('/repos/example/missing')) return new Response(fixture, { status: 404 })
    return Response.json({ number: 5, title: 'demo', user: { login: 'example' } })
  })
  const { call, agent, settings, records, dispose } = harness()
  assert.deepEqual(await call({ op: 'account' }), { login: '', saved: false })
  await assert.rejects(agent({ op: 'connect', token: fixture }), /不支持/)
  await assert.rejects(agent({ op: 'repos', token: fixture }), /不支持/)
  await assert.rejects(agent({ op: 'disconnect' }), /不支持/)
  assert.equal(settings.asks, 0)
  assert.deepEqual(await call({ op: 'connect', token: fixture }), { login: 'example', saved: false })
  assert.equal(records.size, 0)
  await assert.rejects(call({ op: 'repos', account: 'different' }), /账号已改变/)
  const write = { op: 'createIssue', repo: 'example/desk', title: 'demo', body: 'OK' }
  await assert.rejects(agent(write), /未获授权/)
  assert.equal(requests.length, 1)
  settings.allowed = true
  assert.deepEqual(await agent(write), await call(write))
  assert.deepEqual(requests[1], requests[2])
  for (const invoke of [call, agent]) await assert.rejects(invoke({ op: 'repo', repo: 'example/missing' }), e => /404/.test(e.message) && !e.message.includes(fixture))
  await call({ op: 'connect', token: fixture, save: true })
  assert.deepEqual(await call({ op: 'account' }), { login: 'example', saved: true })
  assert.equal(records.size, 1)
  await call({ op: 'disconnect' })
  assert.equal(records.size, 0)
  await assert.rejects(call({ op: 'me' }), /请先/)
  dispose()
  await assert.rejects(call({ op: 'account' }), /abort/i)
})

test('real Git repository: same reads, index changes and failures, denied before authorization in restricted mode', { timeout: 45000 }, async () => {
  const parent = await realpath(tmpdir())
  const dir = await mkdtemp(join(parent, 'ghd-host-test-'))
  try {
    const { call, agent, settings } = harness()
    const path = 'a file 中文.txt'
    await call({ op: 'init', dir })
    await writeFile(join(dir, path), 'hello\n')
    const status = { op: 'status', dir }
    settings.policy = 'workspace-write'
    await assert.rejects(agent(status), /完全访问/)
    assert.equal(settings.asks, 0)
    settings.policy = 'danger-full-access'; settings.allowed = true
    const read = await call(status)
    assert.equal(read.files[0].path, path)
    assert.deepEqual(read, await agent(status))
    const stage = { op: 'stage', dir, path, revision: read.revision }
    const byUI = await call(stage), afterUI = await call(status)
    await assert.rejects(call({ op: 'unstage', dir, path, revision: read.revision }), /仓库状态已改变/)
    await call({ op: 'unstage', dir, path, revision: afterUI.revision })
    assert.deepEqual(await agent(stage), byUI)
    assert.deepEqual(await agent(status), afterUI)
    assert.equal(afterUI.files[0].x, 'A')
    const bad = { op: 'discard', dir, path: 'not-a-change', revision: afterUI.revision }
    for (const invoke of [call, agent]) await assert.rejects(invoke(bad), /当前变更/)
    const write = async (op, args = {}) => call({ dir, op, ...args, revision: (await call(status)).revision })
    await write('identity', { name: 'Test Fixture', email: 'fixture@example.invalid' })
    await write('commit', { message: 'create test fixture' })
    await writeFile(join(dir, path), 'first\n')
    await write('stash', { message: 'same message' })
    const old = await call(status)
    await writeFile(join(dir, path), 'second\n')
    await write('stash', { message: 'same message' })
    await assert.rejects(call({ dir, op: 'stashDrop', ref: 'stash@{0}', revision: old.revision }), /状态已改变/)
    const saved = await call(status)
    assert.equal(saved.stashes.length, 2)
    await write('remoteAdd', { name: 'origin', url: 'https://github.com/example/first.git' })
    const reviewed = await call(status)
    await write('remoteSet', { name: 'origin', url: 'https://github.com/example/second.git' })
    await assert.rejects(call({ dir, op: 'remoteRemove', name: 'origin', revision: reviewed.revision }), /状态已改变/)
    assert.equal((await call(status)).remotes.length, 1)
  } finally {
    const actual = await realpath(dir)
    assert.equal(actual, dir)
    assert.equal(dirname(actual), parent)
    assert.ok(actual.startsWith(join(parent, 'ghd-host-test-')))
    await rm(actual, { recursive: true, force: true, maxRetries: 3 })
  }
})

test('check linked bundle manifest, locale resources, artwork and entry points', async () => {
  const text = name => readFile(join(root, name), 'utf8')
  const pkg = JSON.parse(await text('package.json'))
  assert.equal(pkg.engines.dsh, '>=0.2.3-alpha.3 <0.4.0-0')
  assert.ok((await text(pkg.dsh.bundle.patch)).includes(pkg.name))
  assert.ok((await text(pkg.exports['./client'])).includes(`id: '${pkg.name}'`))
  assert.ok(!pkg.scripts)
  for (const file of pkg.files.filter(x => !x.includes('*'))) assert.ok((await stat(join(root, file))).isFile())
  for (const lang of ['en', 'zh']) {
    const { meta } = JSON.parse(await text(pkg.exports['./locale/*.json'].replace('*', lang)))
    assert.ok(meta.title.includes('GitHub') && meta.description.length > 40)
  }
  const icon = await text(pkg.exports['./icon'])
  assert.ok(Buffer.byteLength(icon) < 256 * 1024)
  assert.match(icon, /viewBox="0 0 36 36"/)
  assert.doesNotMatch(icon, /<script|<style|href=|<text|<image|<foreignObject/i)
})
