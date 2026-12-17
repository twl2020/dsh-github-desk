import { AsyncLocalStorage } from 'node:async_hooks'
import { execFile } from 'node:child_process'
import { access, lstat, realpath, stat } from 'node:fs/promises'
import path from 'node:path'

// Only operate on explicitly selected, trusted worktrees. Git itself runs the
// user's normal hooks, signing tools, filters and credential helpers.
const windows = process.platform === 'win32'
const queues = new Map()
const cancellation = new AsyncLocalStorage()
const pageSize = 30
const github = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)[a-z\d][a-z\d-]{0,38}\/(?!\.{1,2}\/?$)[a-z\d_.-]{1,104}\/?$/i
const remoteName = /^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,99}$/

function requireThat(ok, reason) {
  if (!ok) throw new Error(reason)
}

function text(value, label, max = 255) {
  requireThat(typeof value === 'string' && value.length <= max && value.trim() && !value.includes('\0'), `${label}无效`)
  return value
}

function redact(s) {
  return s.replace(/(https?:\/\/)[^\s/]+@/gi, '$1***@')
    .replace(/\b(?:github_pat_|gh[pousr]_)[\w-]+/gi, '***')
    .replace(/\b(?:authorization|password|token|access_token)\s*[:=]\s*[^\r\n]+/gi, '***')
    .replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '')
}

// On Windows libuv can resolve git.exe against the checkout before PATH.
// Resolve once, from absolute PATH entries only, never from the selected dir.
let executable
async function locateGit() {
  for (const entry of (process.env.PATH || '').split(path.delimiter)) {
    const dir = entry.replace(/^"|"$/g, '')
    if (!path.isAbsolute(dir)) continue
    const file = path.join(dir, windows ? 'git.exe' : 'git')
    try {
      await access(file, 1)
      return file
    } catch { /* try the next PATH entry */ }
  }
  throw new Error('找不到 Git，请安装 Git 并将它加入 PATH。')
}

async function git(cwd, args, { accept = [], network = false, preview = false } = {}) {
  const exe = await (executable ??= locateGit())
  const signal = cancellation.getStore()
  signal?.throwIfAborted()
  const env = { ...process.env }
  // Do not inherit a repository, alternate index, pathspec mode or command
  // overrides from the process which started the desktop application.
  for (const key of Object.keys(env)) {
    if (/^GIT_(?:DIR|WORK_TREE|COMMON_DIR|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|NAMESPACE|PREFIX|EXEC_PATH|CONFIG|CONFIG_PARAMETERS|CONFIG_COUNT|CONFIG_(?:KEY|VALUE)_\d+|.*PATHSPECS|TRACE.*|CURL_VERBOSE|DIFF_OPTS|EXTERNAL_DIFF|REPLACE_REF_BASE|SSH_COMMAND|PROTOCOL_FROM_USER)$/i.test(key)) delete env[key]
  }
  Object.assign(env, {
    LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_EDITOR: ':', GIT_SEQUENCE_EDITOR: ':',
    GIT_MERGE_AUTOEDIT: 'no', GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: network ? 'https:ssh' : '',
  })
  const flags = ['--no-pager', '--no-optional-locks', '-c', 'color.ui=false', '-c', 'core.quotepath=false',
    '-c', 'core.fsmonitor=false', '-c', 'submodule.recurse=false', '-c', 'http.followRedirects=false']
  return new Promise((resolve, reject) => {
    execFile(exe, [...flags, ...args], {
      cwd, env, signal, shell: false, windowsHide: true, encoding: 'utf8',
      timeout: network ? 120_000 : 30_000, maxBuffer: preview ? 512 * 1024 : 4 * 1024 * 1024,
    }, (err, stdout, stderr) => {
      if (!err || accept.includes(err.code)) return resolve({ stdout, stderr, code: err?.code ?? 0 })
      // Never return err.message: execFile includes the command and its arguments.
      if (err.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
        if (preview && !stderr) return resolve({ stdout: stdout + '\n…（内容过长，已截断）' })
        return reject(new Error('Git 输出过大，请缩小操作范围。'))
      }
      if (err.killed || err.signal) return reject(new Error('Git 操作超时或中断，请刷新并核对仓库状态。'))
      reject(new Error(redact(stderr || stdout).trim().slice(0, 1800) || `Git 运行失败 (${err.code})`))
    })
  })
}

async function exists(file) {
  try { await lstat(file); return true } catch (err) {
    if (err.code === 'ENOENT') return false
    throw err
  }
}

function absolute(dir) {
  text(dir, '仓库目录', 32767)
  requireThat(path.isAbsolute(dir) && (!windows || /^[a-z]:[\\/]/i.test(dir)), '请选择本机绝对目录。')
  return path.resolve(dir)
}

async function worktree(dir) {
  requireThat(await exists(path.join(dir, '.git')), '请选择 Git 仓库根目录，或先初始化。')
  const { stdout } = await git(dir, ['rev-parse', '--show-toplevel', '--absolute-git-dir'])
  const [top, gitDir] = stdout.trimEnd().split('\n')
  requireThat(gitDir && await realpath(top) === await realpath(dir), '只支持 Git 工作区根目录。')
  return gitDir
}

function remote(value) {
  requireThat(typeof value === 'string' && remoteName.test(value) && !value.includes('..') && !value.endsWith('.') && !value.endsWith('.lock'), '远程名称无效。')
  return value
}

function url(value) {
  requireThat(typeof value === 'string' && github.test(value),
    /^git@github\.com\/[^/]/i.test(String(value))
      ? 'SSH 地址的主机名后应使用冒号，例如 git@github.com:owner/repo.git。'
      : '只支持无凭据的 GitHub HTTPS 或 SSH 仓库地址。')
  return value
}

async function configValues(dir, key) {
  const { stdout } = await git(dir, ['config', '--null', '--get-all', key], { accept: [1] })
  return stdout.split('\0').slice(0, -1)
}

async function checkUrl(dir, value) {
  const address = url(value)
  // --get-url expands url.*.insteadOf without actually contacting the remote.
  const { stdout } = await git(dir, ['ls-remote', '--get-url', '--', address])
  const resolved = stdout.trim()
  requireThat(resolved === address, `Git 配置将该地址改写为 ${resolved || '未知'}，已取消。请使用改写后的地址重试。`)
  return address
}

async function safeRemote(dir, value, push) {
  const name = remote(value)
  const key = `remote.${name}.`
  const [urls, vcs, mirror] = await Promise.all(['url', 'vcs', 'mirror'].map(k => configValues(dir, key + k)))
  requireThat(urls.length === 1 && !vcs.length && !mirror.some(v => !/^(?:false|no|off|0)$/i.test(v)), '仅支持单一 GitHub 地址的普通远程仓库。')
  const address = url(urls[0])
  // Verify the effective URL, too: url.*.insteadOf, pushInsteadOf and pushurl
  // may all redirect the operation. Never let a push fan out to extra targets.
  for (const direction of push ? [[], ['--push']] : [[]]) {
    const { stdout } = await git(dir, ['remote', 'get-url', '--all', ...direction, name])
    const lines = stdout.trim().split('\n')
    requireThat(lines.length === 1 && lines[0] === address, lines.length === 1
      ? `Git 配置将同步目标改写为 ${lines[0] || '未知'}，已取消。`
      : 'Git 配置为远程指定了多个同步地址，已取消。')
  }
  return name
}

async function refName(dir, value) {
  const name = text(value, '分支或标签名')
  requireThat(!name.startsWith('-') && !['HEAD', '@'].includes(name), '分支或标签名无效。')
  await git(dir, ['check-ref-format', `refs/heads/${name}`])
  return name
}

function commitHash(value) {
  requireThat(typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value), '请选择完整的提交哈希。')
  return value
}

function written(dir, { stdout, stderr }) {
  return { dir, text: redact([stdout, stderr].filter(Boolean).join('\n')).trim().slice(0, 4000) || '操作成功' }
}

async function filesAndBranch(dir) {
  // With -z, names are verbatim and renames arrive as destination\0source\0.
  const { stdout } = await git(dir, ['status', '--porcelain=v1', '-z', '-b', '--untracked-files=all'])
  const entries = stdout.split('\0')
  const header = entries[0].slice(3).replace(/^(?:No commits yet on |Initial commit on )/, '')
  const [branch, upstream = ''] = header.split(' [')[0].split('...')
  const files = []
  for (let i = 1; i < entries.length - 1; i++) {
    const entry = entries[i]
    const file = { x: entry[0], y: entry[1], path: entry.slice(3) }
    if (/[RC]/.test(entry.slice(0, 2))) file.oldPath = entries[++i]
    files.push(file)
  }
  return {
    branch: branch === 'HEAD (no branch)' ? '' : branch, upstream, files,
    ahead: Number(header.match(/\bahead (\d+)/)?.[1] ?? 0),
    behind: Number(header.match(/\bbehind (\d+)/)?.[1] ?? 0),
  }
}

async function head(dir) {
  return (await git(dir, ['rev-parse', '--verify', '--quiet', 'HEAD'], { accept: [1] })).stdout.trim()
}

async function refs(dir) {
  const { stdout } = await git(dir, ['for-each-ref', '--format=%(refname)%00%(symref)', 'refs/heads', 'refs/remotes', 'refs/tags'])
  const branches = [], remoteBranches = [], tags = []
  for (const line of stdout.split('\n')) {
    const [ref, sym] = line.split('\0')
    if (sym) continue // e.g. origin/HEAD
    if (ref.startsWith('refs/heads/')) branches.push(ref.slice(11))
    if (ref.startsWith('refs/remotes/')) remoteBranches.push(ref.slice(13))
    if (ref.startsWith('refs/tags/')) tags.push(ref.slice(10))
  }
  return { branches, remoteBranches, tags }
}

async function remotes(dir) {
  const { stdout } = await git(dir, ['config', '--null', '--get-regexp', '^remote\\..*\\.url$'], { accept: [1] })
  const result = new Map()
  for (const entry of stdout.split('\0').slice(0, -1)) {
    const split = entry.indexOf('\n')
    const name = entry.slice(7, split - 4)
    const address = entry.slice(split + 1)
    // Do not expose arbitrary configured URLs (possibly containing credentials).
    result.set(name, !result.has(name) && github.test(address) ? address : '')
  }
  return Array.from(result, ([name, url]) => ({ name, url }))
}

async function stashes(dir) {
  const { stdout } = await git(dir, ['stash', 'list', '--format=%gd%x00%gs%x00%H'])
  return stdout.split('\n').filter(Boolean).map(line => {
    const [ref, message, hash] = line.split('\0')
    return { ref, message, hash }
  })
}

async function operation(gitDir) {
  for (const [marker, op] of [
    ['rebase-merge', 'rebase'], ['rebase-apply/applying', 'am'], ['rebase-apply', 'rebase'],
    ['MERGE_HEAD', 'merge'], ['CHERRY_PICK_HEAD', 'cherry-pick'], ['REVERT_HEAD', 'revert'],
  ]) {
    if (await exists(path.join(gitDir, marker))) return op
  }
}

async function status(dir, gitDir) {
  const [changes, hash, lists, origins, saved, current] = await Promise.all([
    filesAndBranch(dir), head(dir), refs(dir), remotes(dir), stashes(dir), operation(gitDir),
  ])
  return { dir, ...changes, head: hash, ...lists, remotes: origins, stashes: saved, ...(current && { operation: current }) }
}

async function history(dir, page = 1) {
  requireThat(Number.isSafeInteger(page) && page > 0 && page <= 1_000_000, '页码无效。')
  const commits = []
  if (await head(dir)) {
    const { stdout } = await git(dir, ['log', '-z', '--format=%H%x00%s%x00%an%x00%aI', `--skip=${(page - 1) * pageSize}`, `--max-count=${pageSize + 1}`])
    const fields = stdout.split('\0')
    for (let i = 0; i + 3 < fields.length; i += 4) {
      const [hash, subject, author, date] = fields.slice(i, i + 4)
      commits.push({ hash, subject, author, date })
    }
  }
  return { commits: commits.slice(0, pageSize), more: commits.length > pageSize }
}

const diffFlags = ['--no-ext-diff', '--no-textconv', '--no-color', '--no-relative']

async function singleFile(dir, a) {
  const { files } = await filesAndBranch(dir)
  const file = files.find(f => f.path === a.path)
  requireThat(file && !file.path.includes('\ufffd') && !file.path.endsWith('/'), '请选择当前变更列表中的文件。')
  const p = file.path
  const names = file.x === 'R' ? [p, file.oldPath] : [p]
  const literal = (...args) => git(dir, ['--literal-pathspecs', ...args])
  if (a.op === 'stage') return written(dir, await literal('add', '--', p))
  if (a.op === 'unstage') {
    requireThat(!['?', ' '].includes(file.x), '该文件未暂存。')
    return written(dir, await literal('reset', '-q', '--', ...names))
  }
  if (a.op === 'discard') {
    requireThat('MDT'.includes(file.y) && !['U', 'D'].includes(file.x), '只能还原已跟踪且没有冲突的未暂存变更。')
    const target = path.join(dir, p)
    if (await exists(target)) requireThat(!(await lstat(target)).isDirectory(), '不能用文件覆盖现有目录。')
    return written(dir, await literal('restore', '--worktree', '--', p))
  }
  requireThat(typeof a.staged === 'boolean', '请选择暂存区或工作区。')
  let result
  if (file.x === '?' && !a.staged) {
    // Do not read arbitrary input paths or follow symlinks (including parent
    // junctions). Let Git detect binary files and produce a bounded preview.
    const full = path.join(dir, p)
    const info = await lstat(full)
    const relative = path.relative(await realpath(dir), await realpath(full))
    requireThat(info.isFile() && relative === p.split('/').join(path.sep), '不支持预览链接或特殊文件。')
    requireThat(info.size <= 2 * 1024 * 1024, '文件超过 2 MiB，无法预览。')
    result = await git(dir, ['diff', '--no-index', ...diffFlags, '--', '/dev/null', `./${p}`], { accept: [1], preview: true })
  } else {
    result = await git(dir, ['--literal-pathspecs', 'diff', ...diffFlags, ...(a.staged ? ['--cached'] : []), '--', ...(a.staged ? names : [p])], { preview: true })
  }
  return { text: result.stdout }
}

async function branchAction(dir, a) {
  const name = await refName(dir, a.name)
  if (a.op === 'branchCreate') return git(dir, ['switch', '-c', name])
  if (a.op === 'branchDelete') return git(dir, ['branch', '-d', '--', name])
  if (a.op === 'branchRename') return git(dir, ['branch', '-m', '--', name, await refName(dir, a.newName)])
  const { branches, remoteBranches } = await refs(dir)
  const local = branches.includes(name)
  requireThat(local || remoteBranches.includes(name), '请选择已有分支。')
  const ref = local ? `refs/heads/${name}` : `refs/remotes/${name}`
  if (a.op === 'switch') {
    if (local) return git(dir, ['switch', '--no-guess', name])
    const tracking = await refName(dir, name.slice(name.indexOf('/') + 1))
    return git(dir, ['switch', '--track', '-c', tracking, ref])
  }
  if (a.op === 'merge') return git(dir, ['merge', '--no-edit', '--no-autostash', ref])
  return git(dir, ['rebase', '--no-autostash', ref])
}

async function sync(dir, a) {
  const target = await safeRemote(dir, a.remote, a.op === 'push' || a.op === 'tagPush')
  const run = (...args) => git(dir, args, { network: true })
  const push = ['push', '--no-follow-tags', '--recurse-submodules=no']
  if (a.op === 'fetch') {
    return run('fetch', '--no-recurse-submodules', '--refmap=', '--', target, `+refs/heads/*:refs/remotes/${target}/*`)
  }
  if (a.op === 'tagPush') {
    const tag = `refs/tags/${await refName(dir, a.name)}`
    await git(dir, ['show-ref', '--verify', tag])
    return run(...push, '--', target, `${tag}:${tag}`)
  }
  // --short can yield heads/main instead of main when a tag has the same name.
  const { stdout } = await git(dir, ['symbolic-ref', 'HEAD'])
  requireThat(stdout.startsWith('refs/heads/'), '请选择本地分支。')
  const name = await refName(dir, stdout.slice(11).trimEnd())
  const branch = `refs/heads/${name}`
  if (a.op === 'pull') {
    return run('pull', '--ff-only', '--no-rebase', '--no-autostash', '--no-recurse-submodules', '--', target, branch)
  }
  return run(...push, '--set-upstream', '--', target, `${branch}:${branch}`)
}

async function execute(dir, a) {
  const run = async (...args) => written(dir, await git(dir, args))
  if (a.op === 'clone') {
    const parent = path.dirname(dir)
    requireThat(!await exists(dir) && (await stat(parent)).isDirectory(), '克隆目标必须是已有目录下的新目录。')
    const address = await checkUrl(parent, a.url)
    return written(dir, await git(parent, ['clone', '--no-recurse-submodules', '--', address, dir], { network: true }))
  }
  if (a.op === 'init') {
    requireThat((await stat(dir)).isDirectory() && !await exists(path.join(dir, '.git')), '请先选择已有且未初始化的目录。')
    return run('init', '--initial-branch=main', '--', '.')
  }
  const gitDir = await worktree(dir)
  switch (a.op) {
    case 'status': return status(dir, gitDir)
    case 'log': return history(dir, a.page)
    case 'show': return { text: (await git(dir, ['show', ...diffFlags, commitHash(a.hash), '--'], { preview: true })).stdout }
    case 'diff': case 'stage': case 'unstage': case 'discard': return singleFile(dir, a)
    case 'stageAll': return run('add', '--all', '--', '.')
    case 'unstageAll': return run('reset', '-q', '--', '.')
    case 'commit': {
      requireThat(a.amend === undefined || typeof a.amend === 'boolean', '修订参数无效。')
      if (a.amend && !a.message) return run('commit', '--amend', '--no-edit')
      return run('commit', ...(a.amend ? ['--amend'] : []), '-m', text(a.message, '提交信息', 12_000))
    }
    case 'fetch': case 'pull': case 'push': case 'tagPush': return written(dir, await sync(dir, a))
    case 'branchCreate': case 'branchRename': case 'branchDelete': case 'switch': case 'merge': case 'rebase':
      return written(dir, await branchAction(dir, a))
    case 'abort': case 'continue': {
      const current = await operation(gitDir)
      requireThat(current, '当前没有可以继续或中止的操作。')
      return run(current, `--${a.op}`)
    }
    case 'stash': return run('stash', 'push', '-u', ...(a.message ? ['-m', text(a.message, '储藏说明', 1000)] : []))
    case 'stashApply': case 'stashPop': case 'stashDrop': {
      requireThat(typeof a.ref === 'string' && /^stash@\{\d{1,9}\}$/.test(a.ref), '储藏引用无效。')
      return run('stash', a.op.slice(5).toLowerCase(), a.ref)
    }
    case 'tag': return run('tag', '--no-sign', '--', await refName(dir, a.name))
    case 'tagDelete': return run('tag', '-d', '--', await refName(dir, a.name))
    case 'remoteAdd': case 'remoteSet': {
      const name = remote(a.name)
      const address = await checkUrl(dir, a.url)
      return run('remote', a.op === 'remoteAdd' ? 'add' : 'set-url', '--', name, address)
    }
    case 'remoteRemove': return run('remote', 'remove', '--', remote(a.name))
    case 'revert': return run('revert', '--no-edit', commitHash(a.hash))
    case 'cherryPick': return run('cherry-pick', commitHash(a.hash))
    case 'undoCommit': return run('reset', '--soft', 'HEAD~1')
    case 'identity': {
      const name = text(a.name, '提交者姓名'), email = text(a.email, '提交者邮箱')
      requireThat(!/[<>\x00-\x1f\x7f]/.test(name + email) && /^[^@\s]+@[^@\s]+$/.test(email), '请输入有效的提交者姓名和邮箱。')
      await git(dir, ['config', '--local', '--replace-all', 'user.name', name])
      return run('config', '--local', '--replace-all', 'user.email', email)
    }
    default: throw new Error('不支持的 Git 操作。')
  }
}

// A rejected operation must not poison the next request. Serialize reads too,
// so a refresh cannot see half of a multi-command write from this plugin.
export async function gitAction(a, signal) {
  requireThat(a && typeof a.op === 'string', '缺少 Git 操作。')
  const input = { ...a }
  const dir = absolute(input.dir)
  const key = windows ? dir.toLowerCase() : dir
  const task = (queues.get(key) ?? Promise.resolve()).then(() => {
    signal?.throwIfAborted()
    return cancellation.run(signal, execute, dir, input)
  })
  const tail = task.catch(() => {})
  queues.set(key, tail)
  try {
    return await task
  } finally {
    if (queues.get(key) === tail) queues.delete(key)
  }
}
