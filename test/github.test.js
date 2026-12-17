import assert from 'node:assert/strict'
import test from 'node:test'
import { githubAction } from '../github.js'

const token = 'offline-fixture-only'
const repo = 'example-org/sample.repo'
const root = `/repos/${repo}`
const sha = '1a'.repeat(20)
const next = { link: '<https://invalid.example/page>; rel="next", <https://invalid.example/last>; rel="last"' }
const user = { login: 'tester' }
const repository = {
  full_name: repo, owner: user, name: 'sample.repo', private: true, archived: false,
  description: null, default_branch: 'main', html_url: `https://github.com/${repo}`,
  clone_url: `https://github.com/${repo}.git`, ssh_url: `git@github.com:${repo}.git`,
}
const issue = { number: 7, title: '测试', body: '中文 😄', state: 'open', user, labels: [{ name: 'enhancement' }] }
const pull = { ...issue, number: 9, head: { ref: 'topic', sha }, base: { ref: 'main' }, draft: false, merged: false, merged_at: null }

// Every call injects a fake fetch. Assert on the captured request outside the adapter's error handling.
async function run(action, data, expectedPath, method = 'GET', body, query, headers) {
  const calls = []
  const value = await githubAction(action, token, async (url, options) => {
    calls.push({ url: new URL(url), options })
    return data instanceof Response ? data : Response.json(data, { headers })
  })
  assert.equal(calls.length, 1)
  const [{ url, options }] = calls
  assert.equal(url.origin, 'https://api.github.com')
  assert.equal(url.pathname, expectedPath)
  assert.deepEqual(Object.fromEntries(url.searchParams), query ? { per_page: '30', page: '1', ...query } : {})
  assert.equal(options.method, method)
  assert.equal(options.redirect, 'error')
  assert.equal(options.credentials, 'omit')
  assert.equal(options.headers.Authorization, `Bearer ${token}`)
  assert.equal(options.headers.Accept, 'application/vnd.github+json')
  assert.equal(options.headers['Content-Type'], body ? 'application/json' : undefined)
  assert.deepEqual(options.body && JSON.parse(options.body), body)
  assert.ok(!url.href.includes(token) && !options.body?.includes(token))
  return value
}

test('identity, owned repositories, safe links and server pagination', async () => {
  assert.deepEqual(await run({ op: 'me' }, { ...user, email: 'not-returned', token }, '/user'), user)
  const list = await run({ op: 'repos', page: 2 }, [{ ...repository, extra: 1 }], '/user/repos', 'GET', undefined,
    { page: '2', affiliation: 'owner', visibility: 'all', sort: 'pushed', direction: 'desc' }, next)
  assert.deepEqual(list, { items: [repository], more: true })
  const row = await run({ op: 'repo', repo }, { ...repository, html_url: 'javascript:bad', clone_url: 'https://invalid.example', ssh_url: 'x' }, root)
  assert.equal(row.html_url, undefined)
  assert.equal(row.clone_url, undefined)
  assert.equal(row.ssh_url, undefined)
})

test('create and patch repositories without changing unspecified settings', async () => {
  const payload = { name: 'sample.repo', private: true, description: '示例' }
  assert.deepEqual(await run({ op: 'createRepo', ...payload, autoInit: false, unexpected: 'skip' }, repository,
    '/user/repos', 'POST', { ...payload, auto_init: false }), repository)
  for (const changes of [{ name: 'renamed' }, { description: '' }, { private: false }, { archived: true }, { archived: false }]) {
    await run({ op: 'editRepo', repo, ...changes, unexpected: true }, repository, root, 'PATCH', changes)
  }
})

test('issue filtering retains next-page links even when all entries are pull requests', async () => {
  const pr = { ...issue, pull_request: {} }
  const query = { state: 'open', sort: 'updated', direction: 'desc' }
  const page = await run({ op: 'issues', repo }, [pr, issue], `${root}/issues`, 'GET', undefined, query)
  assert.deepEqual(page, { items: [issue], more: false })
  const empty = await run({ op: 'issues', repo }, [pr], `${root}/issues`, 'GET', undefined, query, next)
  assert.deepEqual(empty, { items: [], more: true })
  const prs = await run({ op: 'pulls', state: 'closed', repo }, [pull], `${root}/pulls`, 'GET', undefined, { ...query, state: 'closed' })
  assert.deepEqual(prs, { items: [pull], more: false })
  const branches = await run({ op: 'branches', repo }, [{ name: 'main', commit: { sha } }], `${root}/branches`, 'GET', undefined, {})
  assert.deepEqual(branches, { items: [{ name: 'main' }], more: false })
})

test('issue and PR details, creation and partial updates preserve Markdown', async () => {
  for (const [kind, item, options] of [['Issue', issue, {}], ['Pull', pull, { head: 'tester:feature/a', base: 'main', draft: true }]]) {
    const path = `${root}/${kind.toLowerCase()}s`
    const number = item.number
    const result = await run({ op: kind.toLowerCase(), repo, number }, { ...item, user: { ...user, email: token } }, `${path}/${number}`)
    assert.deepEqual(result, item)
    const payload = { title: '测试', body: '  Markdown\n    example\n', ...options }
    await run({ op: `create${kind}`, repo, ...payload, state: 'closed' }, item, path, 'POST', payload)
    for (const patch of [{ state: 'closed' }, { state: 'open' }, { title: '新标题', body: '' }]) {
      await run({ op: `edit${kind}`, repo, number, ...patch }, item, `${path}/${number}`, 'PATCH', patch)
    }
  }
})

test('shared comments, PR files, merge with exact reviewed SHA', async () => {
  const params = { repo, number: 9 }
  const comment = { id: 1, user, body: '回复' }
  const path = `${root}/issues/9/comments`
  const result = await run({ op: 'comments', ...params }, [comment], path, 'GET', undefined, {})
  assert.deepEqual(result, { items: [comment], more: false })
  assert.deepEqual(await run({ op: 'comment', ...params, body: comment.body }, comment, path, 'POST', { body: comment.body }), comment)
  const file = { filename: 'a.js', additions: 3, deletions: 0, status: 'added', patch: '+test' }
  const files = await run({ op: 'pullFiles', ...params }, [{ ...file, raw_url: 'skip' }], `${root}/pulls/9/files`, 'GET', undefined, {})
  assert.deepEqual(files, { items: [file], more: false })
  for (const method of ['merge', 'squash', 'rebase']) {
    const merged = { merged: true, sha, message: 'merged' }
    assert.deepEqual(await run({ op: 'mergePull', ...params, method, sha }, merged, `${root}/pulls/9/merge`, 'PUT',
      { merge_method: method, sha }), merged)
  }
  await assert.rejects(githubAction({ op: 'mergePull', ...params, sha, method: 'merge' }, token,
    async () => Response.json({ merged: false, message: token })), /未能合并/)
})

test('workflow runs and empty rerun response', async () => {
  const row = { id: 1234, name: 'CI', status: 'completed', conclusion: 'failure', actor: user, head_sha: sha }
  const result = await run({ op: 'actions', repo }, { workflow_runs: [row] }, `${root}/actions/runs`, 'GET', undefined, {}, next)
  assert.deepEqual(result, { items: [row], more: true })
  const rerun = await run({ op: 'rerun', repo, id: row.id }, new Response(null, { status: 201 }), `${root}/actions/runs/1234/rerun`, 'POST')
  assert.deepEqual(rerun, { ok: true })
})

test('invalid paths, IDs, tokens, flags and mutations never reach the transport', async () => {
  let calls = 0
  const trap = () => { calls++ }
  for (const bad of ['', null, 'a\nb', 'a b']) await assert.rejects(githubAction({ op: 'me' }, bad, trap), /令牌/)
  const actions = [
    ...['..', 'a/.', 'a/..', 'x/y/z', 'x/%2e%2e', 'x/a?b', 'x/y#z', 'https://github.com/x/y', 'x/y\\z'].map(repo => ({ op: 'repo', repo })),
    { op: 'unknown' }, { op: 'repos', page: 0 }, { op: 'issue', number: -1 }, { op: 'comments', number: '1' },
    { op: 'rerun', id: 1.5 }, { op: 'rerun', id: Number.MAX_SAFE_INTEGER + 1 }, { op: 'issues', state: 'all' },
    { op: 'createRepo', name: 'project', autoInit: true }, { op: 'editRepo', archived: 'true' }, { op: 'editRepo' },
    { op: 'editRepo', name: '../other' }, { op: 'editRepo', description: 'x'.repeat(351) },
    { op: 'createIssue', title: '  ' }, { op: 'editIssue', number: 1 }, { op: 'editPull', number: 1, state: 'merged' },
    { op: 'comment', body: '\n', number: 1 }, { op: 'comment', body: 'x'.repeat(65537), number: 1 },
    { op: 'mergePull', number: 9, method: 'merge', sha: 'short' }, { op: 'mergePull', number: 9, method: 'force', sha },
    ...['', 'dev..x', 'a:bad:name', 'topic/.hidden', 'topic\\x', 'a b', 'bad.lock', 'x@{y'].map(head =>
      ({ op: 'createPull', title: 'PR', base: 'main', head, draft: false })),
  ]
  for (const action of actions) await assert.rejects(githubAction({ repo, ...action }, token, trap), Error)
  assert.equal(calls, 0)
})

test('HTTP errors, redirects, network and decoding failures do not leak sensitive content', async () => {
  for (const [status, pattern] of [[302, /重定向/], [401, /令牌/], [403, /权限/], [404, /不存在/], [409, /冲突/], [422, /检查/], [429, /受限/], [503, /失败/]]) {
    await assert.rejects(githubAction({ op: 'me' }, token, async () => Response.json({ message: token }, { status })), error => {
      assert.doesNotMatch(error.stack, new RegExp(token))
      assert.match(error.message, pattern)
      return true
    })
  }
  for (const fake of [() => { throw new Error(token) }, () => new Response(token), () => Response.json({ unknown: token })]) {
    await assert.rejects(githubAction({ op: 'me' }, token, fake), error => !error.stack.includes(token) && !error.cause)
  }
})

test('response limits apply to advertised and streamed sizes', async () => {
  const oversized = 8 * 1024 * 1024 + 1
  const declared = Response.json(user, { headers: { 'content-length': String(oversized) } })
  const stream = new ReadableStream({ start(c) { c.enqueue(new Uint8Array(oversized - 1)); c.enqueue(new Uint8Array(1)); c.close() } })
  for (const response of [declared, new Response(stream)]) {
    await assert.rejects(githubAction({ op: 'me' }, token, async () => response), /8 MiB/)
  }
})

test('pre-cancellation, in-flight host cancellation and request timeout', async t => {
  const host = new AbortController()
  const wait = (_, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
  const pending = githubAction({ op: 'me' }, token, wait, host.signal)
  host.abort(new Error(token))
  await assert.rejects(pending, /已取消/)
  let calls = 0
  await assert.rejects(githubAction({ op: 'me' }, token, () => { calls++ }, host.signal), /已取消/)
  assert.equal(calls, 0)
  let expire, duration
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => { expire = fn; duration = ms })
  const deadline = githubAction({ op: 'me' }, token, wait, new AbortController().signal)
  assert.equal(duration, 20_000)
  expire()
  await assert.rejects(deadline, /超时/)
})
