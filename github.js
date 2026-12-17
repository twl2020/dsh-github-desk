// Host-only adapter. No credentials, API URLs or pagination links come from the UI.
const PAGE_SIZE = 30
const MAX_BYTES = 8 * 1024 * 1024
const TIMEOUT_MS = 20_000
const OWNER = /^[a-z0-9](?:[a-z0-9_-]{0,37}[a-z0-9])?$/i
const NAME = /^[a-z0-9_.-]{1,100}$/i

class GitHubError extends Error {}

function check(valid, message = 'GitHub 返回了无法识别的数据。') {
  if (!valid) throw new GitHubError(message)
}

function positive(value, label) {
  check(Number.isSafeInteger(value) && value > 0, `${label}必须是正整数。`)
  return value
}

function repoName(name) {
  check(typeof name === 'string' && NAME.test(name) && name !== '.' && name !== '..',
    '仓库名须为 1 至 100 个字母、数字、点、横线或下划线。')
  return name
}

function repoPath(repo) {
  const parts = typeof repo === 'string' ? repo.split('/') : []
  check(parts.length === 2 && OWNER.test(parts[0]), '请按 owner/name 格式填写 GitHub 仓库。')
  return `/repos/${parts[0]}/${repoName(parts[1])}`
}

function bool(value, label) {
  check(typeof value === 'boolean', `${label}必须为布尔值。`)
  return value
}

function text(value, label, max, required = false, multiline = false) {
  check(typeof value === 'string' && value.length <= max && !value.includes('\0') &&
    (multiline || !/[\r\n]/.test(value)) && (!required || value.trim()),
    `请检查${label}：${required ? '不能为空，' : ''}最多 ${max} 个字符。`)
  return multiline ? value : value.trim()
}

function branch(value, allowFork) {
  const error = allowFork ? '请填写有效的源分支或 owner:branch。' : '请填写有效的目标分支。'
  check(typeof value === 'string' && value.length <= 1024, error)
  let ref = value
  if (allowFork && ref.includes(':')) {
    const index = ref.indexOf(':')
    check(OWNER.test(ref.slice(0, index)), error)
    ref = ref.slice(index + 1)
  }
  check(!ref.startsWith('-') && !ref.endsWith('.') && !ref.includes('..') && !ref.includes('@{') &&
    !/[\x00-\x20\x7f~^:?*\[\\]/.test(ref) &&
    ref.split('/').every(part => part && !part.startsWith('.') && !part.endsWith('.lock')), error)
  return value
}

function state(value) {
  check(value === 'open' || value === 'closed', '状态只能是 open 或 closed。')
  return value
}

function httpError(response) {
  const { status, headers } = response
  if (status === 429 || (status === 403 && (headers.get('x-ratelimit-remaining') === '0' || headers.has('retry-after')))) {
    return new GitHubError('GitHub 请求次数受限，请稍后再试。')
  }
  const reasons = {
    400: '请求无效，请检查输入。',
    401: '令牌无效或已过期，请重新连接。',
    403: '没有操作权限，请检查令牌权限、组织授权或仓库保护规则。',
    404: '资源不存在或不可访问，请确认仓库、编号及令牌权限。',
    405: '无法执行此操作，请检查合并条件和仓库规则。',
    409: '状态冲突或提交已更新，请刷新后重试。',
    410: '此功能已停用。',
    422: '请检查名称、分支、重复记录以及必填字段。',
  }
  return new GitHubError(`GitHub (${status})：${reasons[status] ?? '请求失败，请稍后再试。'}`)
}

// Count decoded bytes too: content-length may be absent or refer to compressed data.
async function readJson(response) {
  const tooLarge = 'GitHub 响应超过 8 MiB，请到 GitHub 网页查看。'
  check(Number(response.headers.get('content-length')) <= MAX_BYTES, tooLarge)
  check(response.body)
  const decoder = new TextDecoder()
  let size = 0, json = ''
  for await (const chunk of response.body) {
    size += chunk.byteLength
    check(size <= MAX_BYTES, tooLarge)
    json += decoder.decode(chunk, { stream: true })
  }
  try {
    return JSON.parse(json + decoder.decode())
  } catch {
    throw new GitHubError('GitHub 返回的内容不是有效的 JSON。')
  }
}

async function call(request, token, cancel, path, method, payload) {
  const controller = new AbortController()
  const signal = cancel ? AbortSignal.any([controller.signal, cancel]) : controller.signal
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    signal.throwIfAborted()
    const response = await request(`https://api.github.com${path}`, {
      method, signal, redirect: 'error', credentials: 'omit', cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'dsh-github-desk',
        ...(payload && { 'Content-Type': 'application/json' }),
      },
      body: payload && JSON.stringify(payload),
    })
    signal.throwIfAborted()
    check(!response.redirected && !(response.status >= 300 && response.status < 400),
      '已拒绝 GitHub 重定向，请核对仓库当前的名称。')
    // Never pass through a remote error body, fetch error, submitted data or headers.
    if (!response.ok) throw httpError(response)
    if (method === 'POST' && path.endsWith('/rerun')) return { data: { ok: true } }
    const data = await readJson(response)
    signal.throwIfAborted()
    const more = /;\s*rel="next"/i.test(response.headers.get('link') ?? '')
    return { data, more }
  } catch (error) {
    if (cancel?.aborted) throw new GitHubError('已取消 GitHub 请求，请刷新确认操作结果。')
    if (controller.signal.aborted) throw new GitHubError('连接 GitHub 超时，请刷新确认操作结果。')
    if (error instanceof GitHubError) throw error
    throw new GitHubError('无法连接 GitHub，请检查网络或仓库地址。')
  } finally {
    clearTimeout(timer)
    controller.abort() // Discard unread bodies on errors and empty command responses.
  }
}

// Return only the scalar fields the client uses, never raw REST objects.
function fields(row, names) {
  check(row && typeof row === 'object' && !Array.isArray(row))
  const result = {}
  for (const name of names.split(' ')) {
    const value = row[name]
    if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) result[name] = value
  }
  return result
}

function linked(row, names) {
  const result = fields(row, names)
  if (typeof row.html_url === 'string' && /^https:\/\/github\.com\//.test(row.html_url)) result.html_url = row.html_url
  return result
}

function user(row) {
  check(typeof row?.login === 'string' && row.login.length > 0)
  return { login: row.login }
}

function repository(row) {
  const result = linked(row, 'id full_name name private visibility description default_branch language created_at updated_at pushed_at stargazers_count open_issues_count forks_count archived fork disabled')
  check(typeof result.full_name === 'string')
  if (row.owner) result.owner = user(row.owner)
  if (row.clone_url === `https://github.com/${result.full_name}.git`) result.clone_url = row.clone_url
  if (row.ssh_url === `git@github.com:${result.full_name}.git`) result.ssh_url = row.ssh_url
  return result
}

function discussion(row) {
  const result = linked(row, 'id number title body state state_reason created_at updated_at closed_at comments draft merged merged_at mergeable mergeable_state changed_files additions deletions')
  result.user = row.user ? user(row.user) : null
  if (Array.isArray(row.labels)) result.labels = row.labels.map(label => fields(label, 'name color'))
  if (row.head) result.head = fields(row.head, 'ref sha label')
  if (row.base) result.base = fields(row.base, 'ref sha label')
  return result
}

function workflowRun(row) {
  const result = linked(row, 'id name display_title run_number run_attempt head_branch head_sha event status conclusion created_at updated_at run_started_at')
  result.actor = row.actor ? user(row.actor) : null
  return result
}

export async function githubAction(a, token, request = globalThis.fetch, signal) {
  check(typeof token === 'string' && /^[a-z0-9_.~+/=-]{1,1024}$/i.test(token), '请先连接 GitHub，检查令牌是否有效。')
  check(a && typeof a === 'object' && !Array.isArray(a) && typeof a.op === 'string', '请指定 GitHub 操作。')
  const one = async (path, map, method = 'GET', payload) => map((await call(request, token, signal, path, method, payload)).data)
  const list = async (path, map, query = {}) => {
    const page = positive(a.page === undefined ? 1 : a.page, '页码')
    const params = new URLSearchParams({ ...query, per_page: PAGE_SIZE, page })
    const { data, more } = await call(request, token, signal, `${path}?${params}`, 'GET')
    const rows = a.op === 'actions' ? data?.workflow_runs : data
    check(Array.isArray(rows))
    // The issues API mixes PRs into its pages. Preserve GitHub's next-page signal even on an empty filtered page.
    const visible = a.op === 'issues' ? rows.filter(row => !row?.pull_request) : rows
    return { items: visible.map(map), more }
  }

  const repo = () => repoPath(a.repo)
  const number = () => positive(a.number, 'Issue 或 PR 编号')
  const description = () => text(a.description, '仓库描述', 350)
  const title = () => text(a.title, '标题', 256, true)
  const body = () => text(a.body, '正文', 65536, a.op === 'comment', true)
  const privateFlag = () => bool(a.private, '私有设置')
  const pulls = ['pulls', 'pull', 'createPull', 'editPull'].includes(a.op)
  const collection = () => `${repo()}/${pulls ? 'pulls' : 'issues'}`

  switch (a.op) {
    case 'me': return one('/user', user)
    case 'repos': return list('/user/repos', repository, { affiliation: 'owner', visibility: 'all', sort: 'pushed', direction: 'desc' })
    case 'repo': return one(repo(), repository)
    case 'createRepo': return one('/user/repos', repository, 'POST', {
      name: repoName(a.name), description: a.description === undefined ? '' : description(),
      private: privateFlag(), auto_init: bool(a.autoInit, '初始化设置'),
    })
    case 'editRepo': {
      const payload = {}
      if (a.name !== undefined) payload.name = repoName(a.name)
      if (a.description !== undefined) payload.description = description()
      if (a.private !== undefined) payload.private = privateFlag()
      if (a.archived !== undefined) payload.archived = bool(a.archived, '归档设置')
      check(Object.keys(payload).length, '请指定要修改的仓库字段。')
      return one(repo(), repository, 'PATCH', payload)
    }
    case 'branches': return list(`${repo()}/branches`, row => fields(row, 'name'))
    case 'issues': case 'pulls':
      return list(collection(), discussion, { state: state(a.state === undefined ? 'open' : a.state), sort: 'updated', direction: 'desc' })
    case 'issue': case 'pull': return one(`${collection()}/${number()}`, discussion)
    case 'comments': return list(`${repo()}/issues/${number()}/comments`, discussion)
    case 'comment': return one(`${repo()}/issues/${number()}/comments`, discussion, 'POST', { body: body() })
    case 'createIssue': case 'createPull': {
      const payload = { title: title(), body: a.body === undefined ? '' : body() }
      if (pulls) {
        payload.head = branch(a.head, true)
        payload.base = branch(a.base, false)
        payload.draft = bool(a.draft, '草稿设置')
      }
      return one(collection(), discussion, 'POST', payload)
    }
    case 'editIssue': case 'editPull': {
      const payload = {}
      if (a.title !== undefined) payload.title = title()
      if (a.body !== undefined) payload.body = body()
      if (a.state !== undefined) payload.state = state(a.state)
      check(Object.keys(payload).length, '请指定要修改的标题、正文或状态。')
      return one(`${collection()}/${number()}`, discussion, 'PATCH', payload)
    }
    case 'pullFiles': return list(`${repo()}/pulls/${number()}/files`, row => fields(row, 'filename previous_filename additions deletions patch status'))
    case 'mergePull': {
      check(typeof a.sha === 'string' && /^[a-f0-9]{40}$/i.test(a.sha), '请刷新 PR，以获取完整的提交 SHA。')
      check(['merge', 'squash', 'rebase'].includes(a.method), '不支持此合并方式。')
      return one(`${repo()}/pulls/${number()}/merge`, row => {
        check(row?.merged === true, '未能合并，请检查冲突、审批和分支保护规则。')
        return fields(row, 'merged sha message')
      }, 'PUT', { sha: a.sha, merge_method: a.method })
    }
    case 'actions': return list(`${repo()}/actions/runs`, workflowRun)
    case 'rerun': return one(`${repo()}/actions/runs/${positive(a.id, '运行编号')}/rerun`, row => row, 'POST')
    default: throw new GitHubError('不支持此 GitHub 操作。')
  }
}
