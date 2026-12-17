window.__ModuleLoader__.load({
  id: '@local/dsh-github-desk',
  factory(require) {
    const R = require('react')
    const h = R.createElement
    const box = (className, ...children) => h('div', { className }, ...children)
    const row = (...nodes) => box('row', ...nodes)
    const grow = (...nodes) => box('grow', ...nodes)
    const muted = (...nodes) => box('muted', ...nodes)
    const card = (...nodes) => box('card', ...nodes)
    const badge = (text, kind = '') => h('span', { className: `badge ${kind}` }, text)
    const title = text => h('h2', null, text)
    const item = (key, ...nodes) => h('div', { key, className: 'item row' }, ...nodes)
    const mono = text => h('code', null, text)
    const link = (href, text) => /^https:\/\/github\.com\//.test(href) && h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text, ' ↗')
    const field = (name, label, value = '', type = 'text', opts = {}) => ({ name, label, value, type, ...opts })
    const nameOf = dir => dir.split(/[\\/]/).filter(Boolean).at(-1) || dir
    const short = hash => hash?.slice(0, 8)
    const when = value => value && !isNaN(Date.parse(value)) ? new Date(value).toLocaleDateString() : '—'
    const message = e => e instanceof Error ? e.message : String(e)
    const NS = 'github-desk'
    function Mark({ size = 20, active }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: active ? 2.2 : 1.8, 'aria-hidden': true },
        h('path', { d: 'M6 7.5v9M6 16c0-6 11-1 11-8.5M13.5 18.5l2.5 2.4 5-6' }),
        h('circle', { cx: 6, cy: 5, r: 2.5 }), h('circle', { cx: 17, cy: 5, r: 2.5 }), h('circle', { cx: 6, cy: 19, r: 2.5 }))
    }
    const css = `
    .ghd{--bg:var(--dsw-alias-bg-base);--fg:var(--dsw-alias-label-primary);--mut:var(--dsw-alias-label-secondary);--tint:var(--dsw-alias-bg-layer-1);--hover:var(--dsw-alias-bg-layer-2);--line:var(--dsw-alias-border-l1);--edge:var(--dsw-alias-border-l2);--blue:var(--dsw-alias-brand-primary);--bad:var(--dsw-alias-state-error-primary);--ok:var(--dsw-alias-state-success-primary);--warn:var(--dsw-alias-state-warn-primary);height:100%;width:100%;min-width:0;overflow:auto;container-type:inline-size;color:var(--fg);background:var(--bg);font:14px/1.55 inherit;font-family:inherit;font-size:14px;line-height:1.55;overflow-wrap:anywhere;isolation:isolate}
    .ghd *{box-sizing:border-box;min-width:0}.ghd .frame{max-width:1136px;margin:auto;padding:28px clamp(24px,4cqw,48px) 64px}.ghd :is(h1,h2,h3,p,pre){margin:0}.ghd h1{font-size:23px;letter-spacing:-.6px;font-weight:650}.ghd h2{font-size:17px;font-weight:620;letter-spacing:-.2px}.ghd h3{font-size:14px;font-weight:600}.ghd strong{font-weight:600}
    .ghd .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ghd .grow{flex:1 1 140px}.ghd .stack,.ghd .card,.ghd form{display:flex;flex-direction:column;gap:14px}.ghd .stack{gap:20px}.ghd .card{border:1px solid var(--line);border-radius:14px;padding:18px;background:var(--bg)}.ghd .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(294px,100%),1fr));gap:14px}.ghd .repo{display:flex;flex-direction:column;align-items:stretch;gap:12px;text-align:left;padding:17px;border-radius:14px;border-color:var(--line)}.ghd .repo strong{font-size:15px}.ghd .repo .desc{flex:auto;display:-webkit-box;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical;color:var(--mut);font-size:13px}.ghd .muted,.ghd small{font-size:13px;color:var(--mut);font-weight:400;white-space:pre-wrap}.ghd .badge{display:inline-flex;align-items:center;gap:4px;font-size:12px;border-radius:20px;background:var(--tint);color:var(--mut);padding:2px 9px;white-space:pre-wrap}.ghd .good{color:var(--ok)}.ghd .warn{color:var(--warn)}.ghd .bad{color:var(--bad)}.ghd .brand{color:var(--blue);display:inline-flex;align-items:center}
    .ghd :is(input,select,textarea,button){font:inherit;color:inherit;background:var(--bg);border:1px solid var(--edge);border-radius:9px;max-width:100%;padding:7px 10px;line-height:1.45}.ghd input:not([type=checkbox]),.ghd textarea{width:100%}.ghd input[type=checkbox]{accent-color:var(--blue);width:16px;height:16px;margin:0;flex:none}.ghd textarea{resize:vertical;min-height:74px}.ghd label{display:flex;flex-direction:column;gap:6px;font-size:13px}.ghd label.check{flex-direction:row;align-items:center;cursor:pointer}.ghd :is(a,button,select,summary){cursor:pointer}.ghd button{padding:6px 12px;font-size:13px;font-weight:500;transition:background .15s,border-color .15s;overflow-wrap:anywhere}.ghd button:hover:not(:disabled),.ghd summary:hover{background:var(--tint);border-color:var(--edge)}.ghd button:disabled{opacity:.5;cursor:default}.ghd button.primary{color:var(--bg);background:var(--blue);border-color:var(--blue)}.ghd button.primary:hover:not(:disabled){background:var(--blue);filter:brightness(1.1)}.ghd button.danger{color:var(--bad)}.ghd button.danger:hover:not(:disabled){border-color:var(--bad)}.ghd button.plain,.ghd button.text{background:transparent;border-color:transparent;padding:5px 7px}.ghd button.text{color:var(--blue);text-align:left;padding:2px 0;font-size:14px;font-weight:600}.ghd button.text:hover:not(:disabled){text-decoration:underline;background:transparent;border-color:transparent}.ghd a{color:var(--blue);text-decoration:none;font-size:13px}.ghd a:hover{text-decoration:underline}.ghd :focus-visible{outline:2px solid var(--blue);outline-offset:2px}
    .ghd nav{display:flex;flex-wrap:wrap;gap:5px;border-bottom:1px solid var(--line)}.ghd nav button{font-size:14px;border:0;border-radius:6px 6px 0 0;background:transparent;color:var(--mut);padding:9px 12px;border-bottom:2px solid transparent}.ghd nav button[aria-pressed=true]{color:var(--blue);border-bottom-color:var(--blue);font-weight:600}.ghd .switch{display:inline-flex;flex-wrap:wrap;gap:3px;background:var(--tint);padding:3px;border-radius:11px}.ghd .switch button{background:transparent;border-color:transparent;color:var(--mut)}.ghd .switch button[aria-pressed=true]{color:var(--fg);background:var(--bg);border-color:var(--line)}
    .ghd .item{padding:12px 0;border-bottom:1px solid var(--line)}.ghd .item:last-child{border-bottom:none}.ghd .item .row{gap:5px}.ghd .empty{padding:28px 12px;text-align:center;color:var(--mut)}.ghd .welcome{display:grid;grid-template-columns:1fr 1fr;gap:16px}.ghd .welcome .card{background:var(--tint);padding:24px;gap:16px}.ghd .welcome h2{font-size:19px}.ghd .welcome .muted{flex:auto;line-height:1.75}.ghd .welcome .brand{margin:6px 0}.ghd .notice{position:sticky;top:8px;z-index:2;padding:9px 13px;border:1px solid var(--edge);border-radius:10px;background:var(--tint);white-space:pre-wrap;max-height:28vh;overflow:auto;font-size:13px}.ghd progress{width:100%;height:5px;accent-color:var(--blue);display:block}.ghd .body{white-space:pre-wrap;max-height:46vh;overflow:auto}.ghd .split{display:grid;grid-template-columns:minmax(260px,39%) 1fr;gap:14px;align-items:start}.ghd .scroll{max-height:50vh;overflow:auto;scrollbar-width:thin}.ghd pre,.ghd code{font-family:ui-monospace,Consolas,monospace;font-size:12.5px;line-height:1.6}.ghd pre{padding:12px;background:var(--tint);border-radius:9px;white-space:pre;overflow:auto;max-height:56vh;tab-size:4}.ghd .patch span{display:block;min-width:max-content}.ghd .patch .good,.ghd .patch .bad{background:color-mix(in srgb,currentColor 7%,transparent)}.ghd .path{white-space:pre-wrap;unicode-bidi:plaintext}.ghd summary{font-size:13px;border-radius:6px;padding:5px 0}.ghd dialog{margin:auto;color:var(--fg);background:var(--bg);padding:22px;border-radius:16px;max-width:calc(100vw - 30px);width:480px;max-height:88vh;overflow:auto;border:1px solid var(--edge)}.ghd dialog::backdrop{background:color-mix(in srgb,var(--fg) 26%,transparent)}.ghd .end{justify-content:flex-end}.ghd .hint{font-size:13px;color:var(--mut);white-space:pre-wrap}.ghd .between{justify-content:space-between}.ghd .actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    @container (max-width:780px){.ghd .split{grid-template-columns:1fr}.ghd .welcome{grid-template-columns:1fr}.ghd .frame{padding:20px}.ghd .scroll{max-height:42vh}}@container (max-width:480px){.ghd .card{padding:12px}.ghd .frame{padding:16px}.ghd nav button{padding:8px}.ghd .row{gap:6px}.ghd .grow{flex-basis:125px}.ghd .welcome .card{padding:18px}}
    `
    function Patch({ text }) {
      if (!text) return null
      const lines = text.split('\n')
      return h('pre', { className: 'patch', tabIndex: 0 }, lines.length > 3500 ? text : lines.map((line, i) =>
        h('span', { key: i, className: line.startsWith('+') ? 'good' : line.startsWith('-') ? 'bad' : line.startsWith('@@') ? 'muted' : '' }, line || ' ')))
    }
    function Modal({ spec, busy, error, close, run, ctx, t }) {
      const ref = R.useRef(null)
      const [values, set] = R.useState(() => Object.fromEntries(spec.fields.map(f => [f.name, f.value])))
      const [pickError, problem] = R.useState('')
      const change = (name, value) => set(prev => ({ ...prev, [name]: value }))
      R.useLayoutEffect(() => {
        const node = ref.current
        node.showModal()
        if (spec.danger) node.querySelector('button[data-cancel]')?.focus()
        return () => node.close()
      }, [])
      async function pick() {
        const node = ref.current
        node.close()
        try {
          const path = await ctx.uiWorkspace.pickDirectory()
          if (path) {
            const name = values.url?.split(/[/:]/).filter(Boolean).at(-1)?.replace(/\.git$/, '')
            change('dir', spec.clone && name ? path.replace(/[\\/]+$/, '') + (path.includes('\\') ? '\\' : '/') + name : path)
          }
        } catch (e) { problem(message(e)) }
        finally { if (ref.current === node && !node.open) node.showModal() }
      }
      function control(f) {
        const props = { id: 'ghd-' + f.name, value: values[f.name], disabled: !!busy, required: !f.optional && f.type !== 'checkbox', placeholder: f.placeholder,
          onChange: e => change(f.name, f.type === 'checkbox' ? e.target.checked : e.target.value) }
        if (f.type === 'checkbox') return h('label', { key: f.name, className: 'check' }, h('input', { ...props, type: 'checkbox', checked: values[f.name] }), f.label)
        const input = f.type === 'select' ? h('select', props, f.options.map(v => h('option', { key: v, value: v }, v)))
          : f.type === 'textarea' ? h('textarea', { ...props, rows: 5 }) : h('input', { ...props, type: f.type, autoComplete: f.type === 'password' ? 'new-password' : 'off', spellCheck: false })
        return boxField(f, input)
      }
      function boxField(f, input) {
        return h('div', { key: f.name }, h('label', { htmlFor: 'ghd-' + f.name }, f.label), row(grow(input), f.name === 'dir' && h('button', { type: 'button', disabled: !!busy, onClick: pick }, spec.clone ? t('选父目录', 'Parent folder') : t('浏览', 'Browse'))))
      }
      return h('dialog', { ref, 'aria-labelledby': 'ghd-modal-title', onCancel: e => { e.preventDefault(); if (!busy) close() } },
        h('form', { onSubmit: e => { e.preventDefault(); run(() => spec.submit(values), spec.label) } },
          h('h2', { id: 'ghd-modal-title' }, spec.title), spec.note && box('hint', spec.note), ...spec.fields.map(control),
          (error || pickError) && h('div', { role: 'alert', className: 'bad body' }, error || pickError),
          busy && h('progress', { 'aria-label': busy }),
          box('row end', h('button', { type: 'button', 'data-cancel': true, disabled: !!busy, onClick: close }, t('取消', 'Cancel')),
            h('button', { type: 'submit', className: spec.danger ? 'danger' : 'primary', disabled: !!busy }, busy || spec.label))))
    }

    function apply(ctx) {
      const t = (zh, en) => ctx.locale.resolveText({ zh, en })
      const recent = []
      const drafts = new Map()
      const rpc = async payload => {
        const result = await ctx.connection.rpc.call('/api', 'github-desk/run', payload)
        if (!result.ok) throw Object.assign(Error(result.error.message), { code: result.error.code })
        return result.value
      }
      function Page() {
        R.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
        const [s, set] = R.useState({ mode: 'cloud', login: '', saved: false, repos: [], query: '', rpage: 1, repo: null, section: 'branches', state: 'open', list: [], page: 1, ticket: null,
          work: null, tab: 'changes', remote: '', log: [], lpage: 1, preview: null, draft: '', modal: null, busy: '', error: '', notice: '' })
        const patch = data => set(prev => ({ ...prev, ...data }))
        const lock = R.useRef(false)
        const top = R.useRef(null)
        const jump = () => top.current?.scrollTo({ top: 0 })
        const { work: w, repo: r, ticket: issue } = s
        const name = r?.full_name
        const busy = !!s.busy
        const btn = (label, onClick, className = '', disabled = false, extra = {}) => h('button', { type: 'button', onClick, className, disabled: busy || disabled, ...extra }, label)
        const action = (label, job, style, disabled) => btn(label, () => run(job, label), style, disabled)
        const empty = text => box('empty', text)
        const submit = t('确认', 'Confirm'), refresh = t('刷新', 'Refresh'), more = t('下一页', 'Next'), previous = t('上一页', 'Previous')
        const close = () => patch({ modal: null, error: '' })
        const form = (title, fields, submitFn, note = '', label = submit, danger = false, clone = false) => patch({ modal: { title, fields, submit: submitFn, note, label, danger, clone }, error: '', notice: '' })
        const confirm = (label, note, fn, danger = true) => form(label, [], fn, note, label, danger)
        const switcher = (options, value, go, cls = 'switch') => h(cls === 'switch' ? 'div' : 'nav', { className: cls }, options.map(([key, text]) => btn(text, () => go(key), '', false, { key, 'aria-pressed': value === key })))
        const pager = (page, hasMore, load) => (page > 1 || hasMore) && box('row end', action(previous, () => load(page - 1), '', page <= 1), muted(`${page}`), action(more, () => load(page + 1), '', !hasMore))
        async function run(fn, label = t('正在加载', 'Loading')) {
          if (lock.current) return
          lock.current = true
          patch({ busy: label + '…', notice: '', error: '' })
          try { await fn(); patch({ modal: null }) }
          catch (e) { patch({ error: message(e) }) }
          finally { lock.current = false; patch({ busy: '' }) }
        }
        // Once a write has succeeded, never offer to resubmit it just because
        // a follow-up list request failed.
        async function done(text, reload, area = 'cloud') {
          patch({ modal: null, notice: text })
          if (!reload) return
          try { await reload() } catch (e) {
            // Replacing the stale view also removes its mutation buttons. In
            // particular, stash@{0} may now refer to a different commit.
            patch({ mode: area, [area + 'Retry']: reload, error: t('操作成功，但刷新失败：', 'Saved, but refresh failed: ') + message(e) })
            jump()
          }
        }
        function recover(area, retry) {
          const back = () => patch(area === 'local' ? { localRetry: null, work: null, error: '', preview: null } : { cloudRetry: null, repo: null, ticket: null, repos: [], error: '' })
          return card(title(t('请刷新后再操作', 'Refresh before continuing')),
            muted(t('原列表已失效。刷新只重新读取数据，不会重复刚才的操作。', 'The previous list is out of date. Refresh only reads data and will not repeat your last action.')),
            row(action(refresh, async () => { await retry(); patch({ [area + 'Retry']: null }) }, 'primary'), btn(t('返回仓库选择', 'Choose a repository'), back)))
        }
        R.useEffect(() => {
          run(async () => {
            const account = await rpc({ op: 'account' })
            patch(account)
            if (account.login) await loadRepos(1, account.login)
          })
        }, [])
        // GitHub. Keep the current page until the replacement has loaded.
        const cloud = (op, args = {}) => rpc({ op, account: s.login, repo: name, ...args })
        const connect = t('连接 GitHub', 'Connect GitHub'), disconnect = t('断开连接', 'Disconnect')
        const cloneLabel = t('克隆', 'Clone'), edit = t('编辑', 'Edit'), create = t('创建', 'Create')
        const archived = t('已归档', 'Archived'), visibility = x => x.private ? t('私有', 'Private') : t('公开', 'Public')
        const repoName = t('仓库名称', 'Repository name'), description = t('描述（可选）', 'Description (optional)')
        const newRepo = t('新建仓库', 'New repository')
        function signIn() {
          form(connect, [field('token', t('个人访问令牌', 'Personal access token'), '', 'password'),
            field('save', t('在本机 DSH 凭据存储中记住（可能为明文）', 'Remember in DSH credentials (may be plaintext)'), false, 'checkbox')],
          async a => {
            const result = await rpc({ op: 'connect', ...a, token: a.token.trim() })
            patch({ ...result, mode: 'cloud', repo: null, repos: [], query: '', ticket: null, cloudRetry: null })
            await done(t('已连接 ', 'Connected to ') + result.login, () => loadRepos(1, result.login))
          }, h(R.Fragment, null, link('https://github.com/settings/personal-access-tokens/new', t('在 GitHub 创建细粒度令牌', 'Create a fine-grained token')),
            h('p', null, t('只选需要的仓库。按需授予 Issues、Pull requests、Contents、Actions、Administration 权限。令牌只用于 GitHub API，Git 推送使用系统认证。', 'Select only the repositories and permissions needed: Issues, Pull requests, Contents, Actions, Administration. Git uses separate system credentials.')),
            h('p', null, t('默认仅保留到插件卸载或 DSH 退出，当前配置下各会话共享连接。', 'By default the connection lasts until plugin unload or DSH exit and is shared by this profile.'))), connect)
        }
        function signOut() {
          confirm(disconnect, `@${s.login}\n` + t('移除工作台使用的本机令牌，不会撤销 GitHub 上的令牌或系统 Git 登录。', 'Remove this local token. This does not revoke it on GitHub or sign out of system Git.'), async () => {
            const result = await rpc({ op: 'disconnect' })
            patch({ ...result, repo: null, repos: [], query: '', list: [], ticket: null, thread: [], rpage: 1, rmore: false, cloudRetry: null })
            await done(t('已断开连接', 'Disconnected'))
          })
        }
        async function loadRepos(page = 1, account = s.login) {
          const data = await rpc({ op: 'repos', page, account })
          patch({ repos: data.items, rpage: page, rmore: data.more, repo: null, ticket: null, query: page === s.rpage ? s.query : '' })
          jump()
        }
        async function section(key, page = 1, state = s.state, repo = name) {
          // Metadata alone is enough for the overview; Contents is optional.
          if (key === 'branches') patch({ section: key, page, state, ticket: null, list: [], more: false, branchError: '' })
          try {
            const data = await cloud(key, { repo, state, page })
            patch({ list: data.items, more: data.more, section: key, page, state, ticket: null, branchError: '' })
          } catch (e) {
            if (key !== 'branches') throw e
            patch({ branchError: t('无法加载分支：', 'Cannot load branches: ') + message(e) })
          }
          jump()
        }
        async function openRepo(full, existing) {
          const repo = existing || await cloud('repo', { repo: full })
          patch({ mode: 'cloud', repo, section: 'branches', state: 'open', ticket: null, list: [], page: 1, more: false, query: '' })
          jump()
          await section('branches', 1, 'open', repo.full_name)
        }
        function repoForm(existing) {
          const initial = existing || {}
          const fields = [field('name', repoName, initial.name), field('description', description, initial.description || '', 'text', { optional: true })]
          if (!existing) fields.push(field('private', t('私有仓库（取消勾选将公开）', 'Private (uncheck for public)'), true, 'checkbox'),
            field('autoInit', t('用 README 初始化（准备推送已有仓库时请取消）', 'Initialize with README (uncheck for an existing local repo)'), false, 'checkbox'))
          form(existing ? edit + ' · ' + name : newRepo, fields, async args => {
            const data = await cloud(existing ? 'editRepo' : 'createRepo', args)
            await done(data.full_name + ' · ' + t('已保存', 'Saved'), () => openRepo(data.full_name, data))
          }, existing ? t('重命名后请同步更新本地远程地址。', 'After renaming, update local remote URLs.') : '@' + s.login, existing ? t('保存', 'Save') : create)
        }
        function reposView() {
          const needle = s.query.trim().toLowerCase()
          const filtered = s.repos.filter(x => [x.full_name, x.language, x.description].some(part => part?.toLowerCase().includes(needle)))
          const direct = () => form(t('按名称打开', 'Open by name'), [field('repo', 'owner/repository', needle.includes('/') ? s.query.trim() : `${s.login}/${s.query.trim()}`)], a => openRepo(a.repo.trim()))
          return box('stack', row(grow(title(t('我的仓库', 'My repositories')), muted('@' + s.login + ' · ' + t('按最近推送排序', 'Recently pushed first'))),
            action(refresh, () => loadRepos(s.rpage)), btn(newRepo, () => repoForm(null), 'primary')),
            row(grow(h('input', { type: 'search', value: s.query, placeholder: t('筛选本页的名称、描述或语言', 'Filter this page by name, description or language'), 'aria-label': t('筛选仓库', 'Filter repositories'), onChange: e => patch({ query: e.target.value }) })), btn(t('按名称打开', 'Open by name'), direct)),
            filtered.length ? box('grid', ...filtered.map(x => btn(h(R.Fragment, null,
              box('row between', h('strong', null, x.name), badge(x.archived ? archived : visibility(x))),
              box('desc', x.description || x.full_name), row(x.language && badge(x.language), muted(`☆ ${x.stargazers_count || 0}`), grow(), muted(when(x.pushed_at)))),
              () => run(() => openRepo(x.full_name)), 'repo', false, { key: x.full_name }))) : !busy && empty(needle ? t('本页没有匹配项。可按完整名称打开仓库。', 'No results here. Try opening by full name.') : t('没有可见仓库，请检查令牌的仓库范围或新建仓库。', 'No repositories visible. Check token access or create one.')),
            pager(s.rpage, s.rmore, loadRepos))
        }
        function overview() {
          const archive = r.archived ? t('取消归档', 'Unarchive') : t('归档仓库', 'Archive')
          const expose = r.private ? t('改为公开', 'Make public') : t('改为私有', 'Make private')
          const update = async args => {
            const data = await cloud('editRepo', args)
            patch({ repo: data }); await done(t('已更新 ', 'Updated ') + data.full_name)
          }
          return box('stack', card(row(grow(h('p', null, r.description || t('暂无描述', 'No description'))), link(r.html_url, 'GitHub')),
            row(badge(visibility(r)), r.archived && badge(archived, 'warn'), r.language && badge(r.language), muted(`☆ ${r.stargazers_count}   ·   Fork ${r.forks_count || 0}   ·   ${t('最近推送', 'Last push')} ${when(r.pushed_at)}`)),
            row(btn(cloneLabel, () => directory('clone', r), 'primary'), btn(edit, () => repoForm(r), '', r.archived),
              btn(expose, () => form(expose, [field('verify', t('输入完整仓库名以确认', 'Type full repository name'))], async ({ verify }) => {
                if (verify !== name) throw Error(t('仓库名不匹配', 'Name does not match'))
                await update({ private: !r.private })
              }, name + '\n' + (r.private ? t('公开后任何人都能查看仓库及其历史。请检查提交与敏感文件。', 'Anyone can see the repository and its history. Check for sensitive files first.') : t('更改可见性会影响协作者、派生仓库和 Pages。', 'Visibility changes may affect collaborators, forks and Pages.')), expose, true), 'plain', r.archived),
              btn(archive, () => confirm(archive, name + '\n' + t('归档会将仓库设为只读，取消归档可恢复编辑。', 'Archived repositories are read-only until unarchived.'), () => update({ archived: !r.archived })), 'plain'))),
            card(row(grow(title(t('远程分支', 'Remote branches'))), muted(t('默认', 'Default') + ' · ' + r.default_branch)),
              s.branchError ? row(grow(h('div', { className: 'warn', role: 'status' }, s.branchError)), action(refresh, reloadList)) :
                s.list.length ? box('row', ...s.list.map(b => h('span', { key: b.name }, badge(b.name, b.name === r.default_branch ? 'good' : '')))) : muted(t('暂无可见分支', 'No branches to show'))))
        }
        const isPull = s.section === 'pulls'
        const kind = isPull ? 'PR' : 'Issue'
        const threadTitle = isPull ? t('拉取请求', 'Pull requests') : 'Issues'
        const reloadList = () => section(s.section, s.page)
        async function thread(number, area = 'comments', page = 1) {
          const current = await cloud(isPull ? 'pull' : 'issue', { number })
          const data = await cloud(area, { number, page })
          patch({ ticket: current, thread: data.items, area, tmore: data.more, tpage: page }); jump()
        }
        function ticketForm(existing) {
          const fields = [field('title', t('标题', 'Title'), existing?.title), field('body', t('正文', 'Body'), existing?.body || '', 'textarea', { optional: true })]
          if (isPull && !existing) fields.push(field('head', t('源分支', 'Head branch'), '', 'text', { placeholder: 'feature/name' }), field('base', t('目标分支', 'Base branch'), r.default_branch), field('draft', t('草稿', 'Draft'), false, 'checkbox'))
          form((existing ? edit : create) + ' ' + kind, fields, async args => {
            const op = (existing ? 'edit' : 'create') + (isPull ? 'Pull' : 'Issue')
            const data = await cloud(op, { ...args, number: existing?.number })
            await done(`${kind} #${data.number} · ${t('已保存', 'Saved')}`, () => thread(data.number))
          }, name, existing ? t('保存', 'Save') : create)
        }
        function ticketList() {
          return box('stack', row(grow(switcher([['open', t('进行中', 'Open')], ['closed', t('已关闭', 'Closed')]], s.state, state => run(() => section(s.section, 1, state)))),
            btn('+ ' + create + ' ' + kind, () => ticketForm(), 'primary', r.archived)),
            s.list.length ? box('list', ...s.list.map(x => item(x.number, grow(action(`#${x.number}  ${x.title}`, () => thread(x.number), 'text'),
              muted(`@${x.user?.login || '—'}  ·  ${when(x.updated_at)}  ·  ${x.comments || 0} ${t('条评论', 'comments')}`)), x.draft && badge(t('草稿', 'Draft')), x.merged_at && badge(t('已合并', 'Merged'), 'good'), link(x.html_url, 'GitHub'))))
              : empty(s.more ? t('本页没有结果，请翻至下一页。', 'No results on this page. Try the next page.') : t('这里还没有记录', 'Nothing here yet')))
        }
        function ticketView() {
          const { number, head, base } = issue
          const open = issue.state === 'open', target = open ? 'closed' : 'open'
          const toggle = open ? t('关闭', 'Close') : t('重新打开', 'Reopen')
          const merge = t('合并 PR', 'Merge PR'), reply = t('发表评论', 'Comment')
          const update = async (op, args) => {
            await cloud(op, { number, ...args })
            await done(`#${number} · ${t('已更新', 'Updated')}`, () => thread(number))
          }
          return box('stack', row(action('← ' + threadTitle, reloadList, 'plain'), grow(), link(issue.html_url, 'GitHub')),
            card(title(`#${number}  ${issue.title}`), row(badge(issue.merged ? t('已合并', 'Merged') : issue.state, open ? 'good' : ''), issue.draft && badge(t('草稿', 'Draft')), muted(`@${issue.user?.login || '—'}  ·  ${when(issue.updated_at)}`), ...(issue.labels || []).map(l => h('span', { key: l.name }, badge(l.name)))),
              isPull && mono(`${head?.label || head?.ref} → ${base?.ref}  ·  ${short(head?.sha)}  ·  +${issue.additions} −${issue.deletions}`),
              box('body', issue.body || '—'), row(btn(reply, () => form(reply, [field('body', t('评论内容', 'Comment'), '', 'textarea')], a => update('comment', a), `${name} #${number}`, reply), 'primary', r.archived),
                btn(edit, () => ticketForm(issue), '', r.archived), !issue.merged && btn(toggle, () => confirm(toggle, `#${number}  ${issue.title}`, () => update(isPull ? 'editPull' : 'editIssue', { state: target }), open), '', r.archived),
                isPull && open && btn(merge, () => form(merge, [field('method', t('合并方式', 'Merge method'), 'squash', 'select', { options: ['squash', 'merge', 'rebase'] })],
                  a => update('mergePull', { ...a, sha: head.sha }), `${name} #${number}\n${head?.label} → ${base?.ref}\n${head?.sha}`, merge, true), '', r.archived || issue.draft || !head?.sha))),
            isPull ? switcher([['comments', t('讨论', 'Discussion')], ['pullFiles', t('文件变更', 'Files changed')]], s.area, a => run(() => thread(number, a))) : title(t('讨论', 'Discussion')),
            s.thread.length ? box('list', ...s.thread.map((x, i) => s.area === 'pullFiles'
              ? h('details', { key: x.filename, className: 'item' }, h('summary', null, `${x.filename}   +${x.additions} −${x.deletions}`), x.patch ? h(Patch, { text: x.patch }) : muted(t('未返回补丁，请在 GitHub 查看。', 'Patch unavailable. View on GitHub.')))
              : item(x.id || i, grow(muted(`@${x.user?.login || '—'} · ${when(x.updated_at)}`), box('body', x.body))))) : empty(t('暂无内容', 'Nothing here yet')),
            pager(s.tpage, s.tmore, page => thread(number, s.area, page)))
        }
        function actionsList() {
          const rerun = t('重新运行', 'Re-run')
          return !s.list.length ? empty(t('暂无工作流运行记录', 'No workflow runs')) : box('list', ...s.list.map(x => item(x.id,
            badge(x.conclusion || x.status, x.conclusion === 'success' ? 'good' : x.conclusion === 'failure' ? 'bad' : ''),
            grow(h('strong', null, x.display_title || x.name), muted(`${x.name} #${x.run_number} · ${x.head_branch} · ${short(x.head_sha)} · ${when(x.created_at)}`)),
            link(x.html_url, t('查看日志', 'Logs')), btn(rerun, () => confirm(rerun, `${name} · ${x.name} #${x.run_number}\n` + t('将执行工作流，可能产生用量或触发部署。', 'This can consume minutes or trigger deployment.'), async () => {
              await cloud('rerun', { id: x.id }); await done(t('已提交重新运行请求', 'Re-run requested'), reloadList)
            }), '', x.status !== 'completed' || r.archived))))
        }
        function remoteView() {
          const reload = async () => {
            patch({ repo: await cloud('repo') })
            if (issue) await thread(issue.number, s.area, s.tpage)
            else await reloadList()
          }
          return box('stack', row(action('← ' + t('仓库', 'Repositories'), () => loadRepos(s.rpage), 'plain'), grow(title(name)), action(refresh, reload)),
            switcher([['branches', t('概览', 'Overview')], ['issues', 'Issues'], ['pulls', t('拉取请求', 'Pull requests')], ['actions', 'Actions']], s.section, key => run(() => section(key, 1, 'open')), 'tabs'),
            issue ? ticketView() : s.section === 'branches' ? overview() : s.section === 'actions' ? actionsList() : ticketList(),
            !issue && pager(s.page, s.more, page => section(s.section, page)))
        }
        // Local Git. The status response, not a cached file name, drives every action.
        const git = (op, args = {}) => rpc({ op, dir: w?.dir, ...args })
        const open = t('打开仓库', 'Open repository'), init = t('初始化', 'Initialize')
        const changes = t('更改', 'Changes'), branches = t('分支', 'Branches'), tags = t('标签', 'Tags')
        const history = t('提交历史', 'History'), stash = t('贮藏', 'Stash'), remotes = t('远程与设置', 'Remotes & settings')
        const remove = t('删除', 'Delete'), addRemote = t('添加远程', 'Add remote'), push = t('推送', 'Push')
        const trust = t('只打开可信项目。Git 会使用系统的钩子、过滤器和认证助手。', 'Only open trusted projects. Git can run hooks, filters and credential helpers.')
        const remote = w?.remotes.find(x => x.name === s.remote)
        const branch = w?.branch || (w ? `HEAD · ${short(w.head)}` : '')
        const noSync = !remote?.url || !!w?.operation
        const syncRef = `${s.remote}/${branch}`
        const mismatch = w?.branch && remote && w.upstream && w.upstream !== syncRef
          ? t('注意：当前跟踪 ', 'Note: tracking ') + w.upstream + t('，本次同步目标为 ', ', selected sync target: ') + syncRef : ''
        async function loadLog(page = 1, dir = w.dir) {
          const data = await git('log', { page, dir })
          patch({ log: data.commits, lmore: data.more, lpage: page, tab: 'log', preview: null }); jump()
        }
        async function status(dir = w.dir, switching = false, selectRemote) {
          const work = await git('status', { dir })
          const sameBranch = !switching && w?.branch === work.branch && w?.upstream === work.upstream
          const active = work.remotes.find(x => x.name === (selectRemote || (sameBranch && s.remote))) || work.remotes.find(x => work.upstream.startsWith(x.name + '/')) || work.remotes.find(x => x.name === 'origin') || work.remotes[0]
          if (switching) {
            const idx = recent.indexOf(work.dir)
            if (idx >= 0) recent.splice(idx, 1)
            recent.unshift(work.dir); recent.length = Math.min(recent.length, 8)
            jump()
          }
          patch({ mode: 'local', work, remote: active?.name || '', preview: null, tab: switching ? 'changes' : s.tab, draft: drafts.get(work.dir) || '' })
          if (!switching && s.tab === 'log') await loadLog(1, work.dir)
        }
        function gitUrlField(repo, existing) {
          // Never replace an existing remote, even when its URL is hidden.
          const address = existing ? existing.url : repo?.ssh_url || (repo?.full_name ? `git@github.com:${repo.full_name}.git` : '')
          return field('url', t('GitHub 仓库地址（SSH 或 HTTPS）', 'GitHub URL (SSH or HTTPS)'), address, 'text', { placeholder: 'git@github.com:owner/repo.git' })
        }
        function directory(op, repo) {
          const clone = op === 'clone', label = clone ? cloneLabel : op === 'init' ? init : open
          const fields = [field('dir', clone ? t('目标路径（新目录）', 'Target path (new directory)') : t('仓库根目录', 'Repository root'), '', 'text', { placeholder: t('输入绝对路径或浏览选择', 'Enter absolute path or browse') })]
          if (clone) fields.unshift(gitUrlField(repo))
          form(label, fields, async args => {
            if (op === 'status') return status(args.dir, true)
            const result = await git(op, args)
            await done(result.text, () => status(result.dir, true), 'local')
          }, trust + (clone ? '\n' + t('先填写地址，再选父目录可自动补全目录名。SSH 使用本机密钥，不使用工作台令牌。', 'Enter the URL before choosing a parent folder to suggest a directory name. SSH uses your local key, not the workbench token.') : ''), label, false, clone)
        }
        async function change(op, args = {}) {
          let result
          try { result = await git(op, { ...args, revision: w.revision }) }
          catch (e) {
            // Even a failed merge, rebase or stash pop can change the worktree.
            if (e.code === 'github-desk/stale' || ['merge', 'rebase', 'continue', 'abort', 'cherryPick', 'revert', 'stashPop', 'stashApply', 'stashDrop', 'pull'].includes(op)) {
              patch({ modal: null })
              try { await status(); patch({ tab: 'changes' }) } catch { patch({ localRetry: () => status() }) }
            }
            throw e
          }
          if (op === 'commit') { drafts.delete(w.dir); patch({ draft: '' }) }
          await done(result.text, () => status(w.dir, false, op === 'remoteAdd' ? args.name : undefined), 'local')
        }
        const checked = (label, op, args, note, danger = true, disabled = false) => btn(label, () => confirm(label, `${w.dir}\n${branch}\n${note}`, () => change(op, args), danger), danger ? 'danger' : '', disabled)
        function remoteForm(x) {
          const fields = x ? [] : [field('name', t('远程名', 'Remote name'), w.remotes.length ? '' : 'origin')]
          fields.push(gitUrlField(r, x))
          const hint = !x && r?.full_name
            ? t(`地址来自当前选中的 ${r.full_name}，请确认它与本地项目对应。`, `Prefilled from ${r.full_name} on GitHub. Check that it matches the local project.`)
            : t('请检查所有者与仓库名。', 'Check the owner and repository.')
          form(x ? edit + ' · ' + x.name : addRemote, fields, a => change(x ? 'remoteSet' : 'remoteAdd', x ? { name: x.name, ...a } : a),
            w.dir + '\n' + hint + t('地址中不能包含令牌。', ' URLs cannot include credentials.'))
        }
        function syncRow() {
          const fetchLabel = t('获取', 'Fetch'), pull = t('拉取', 'Pull')
          const args = { remote: s.remote }
          return row(w.remotes.length ? h('select', { value: s.remote, disabled: busy, 'aria-label': t('同步远程', 'Sync remote'), title: remote?.url, onChange: e => patch({ remote: e.target.value }) },
            ...w.remotes.map(x => h('option', { key: x.name, value: x.name }, x.name))) : btn(addRemote, () => remoteForm()),
            action(fetchLabel, () => change('fetch', args), '', noSync),
            checked(pull, 'pull', args, `${syncRef} → ${branch}\n${remote?.url || ''}\n${mismatch}\n` + t('只允许快进合并（ff-only）。', 'Fast-forward only.'), false, noSync || !w.branch || !w.head),
            btn(push, () => confirm(push, `${w.dir}\n${branch} → ${syncRef}\n${remote?.url}\n${mismatch}\n` + t('推送当前分支并设置上游，不强制覆盖。', 'Push current branch and set upstream. No force push.'), () => change('push', args), false), 'primary', noSync || !w.branch || !w.head))
        }
        function fileList(files, staged) {
          const label = staged ? t('已暂存', 'Staged') : t('工作区', 'Working tree')
          const single = staged ? t('取消暂存', 'Unstage') : t('暂存', 'Stage')
          const all = staged ? t('全部取消', 'Unstage all') : t('全部暂存', 'Stage all')
          return box('list', row(grow(h('strong', null, `${label} · ${files.length}`)),
            action(all, () => change(staged ? 'unstageAll' : 'stageAll'), 'plain', !files.length || !!w.operation)),
            box('scroll', ...files.map(f => {
              const code = staged ? f.x : f.y, conflict = /^(DD|AU|UD|UA|DU|AA|UU)$/.test(f.x + f.y)
              const text = (f.oldPath ? f.oldPath + ' → ' : '') + f.path
              const preview = async () => {
                const result = await git('diff', { path: f.path, staged })
                patch({ preview: { label: `${label} · ${text}`, text: result.text } })
              }
              return item(f.path, badge(conflict ? t('冲突', 'Conflict') : code, conflict || code === 'D' ? 'bad' : 'good'),
                grow(btn(h('span', { className: 'path' }, text), () => run(preview), 'text', false, { title: t('查看差异', 'View diff') })),
                action(single, () => change(staged ? 'unstage' : 'stage', { path: f.path }), 'plain'),
                !staged && 'MDT'.includes(f.y) && !conflict && checked(t('还原', 'Discard'), 'discard', { path: f.path }, `${JSON.stringify(f.path)}\n` + t('将永久丢弃此文件未暂存的修改，无法撤销。', 'Permanently discard unstaged changes to this file.')))
            })))
        }
        function changesTab() {
          const conflict = f => /^(DD|AU|UD|UA|DU|AA|UU)$/.test(f.x + f.y)
          const staged = w.files.filter(f => !['?', ' '].includes(f.x) && !conflict(f))
          const unstaged = w.files.filter(f => f.y !== ' ' || conflict(f))
          const commit = t('提交', 'Commit'), amend = t('修改上次提交', 'Amend last commit')
          const update = e => { drafts.set(w.dir, e.target.value); patch({ draft: e.target.value }) }
          return box('split', box('stack', card(
            h('textarea', { value: s.draft, placeholder: t('提交说明（仅提交已暂存的文件）', 'Message for staged changes'), 'aria-label': t('提交说明', 'Commit message'), onChange: update, disabled: busy, rows: 3 }),
            row(action(commit + ` (${staged.length})`, () => change('commit', { message: s.draft }), 'primary', !!w.operation || !s.draft.trim() || !staged.length),
              checked(amend, 'commit', { message: s.draft, amend: true }, `${short(w.head)}\n${s.draft}\n` + t('将重写上次提交，包含当前已暂存内容。请勿修改已推送的历史。', 'Rewrites the previous commit using staged changes. Avoid rewriting published history.'), true, !s.draft.trim() || !w.head || !!w.operation)),
            w.files.length ? fileList(staged, true) : muted(t('工作区干净，没有待提交的更改。', 'Working tree clean.')),
            w.files.length > 0 && fileList(unstaged, false))),
            card(title(t('差异预览', 'Diff preview')), s.preview ? muted(s.preview.label) : muted(t('点击左侧文件名查看更改。已暂存和未暂存的内容分别显示。', 'Select a file to compare staged or working changes.')),
              s.preview && (s.preview.text ? h(Patch, { text: s.preview.text }) : empty(t('没有可显示的差异', 'No diff to show')))))
        }
        function historyTab() {
          const undo = t('撤销上次提交', 'Undo last commit'), cherry = t('拣选', 'Cherry-pick'), revert = t('反做', 'Revert')
          const byHash = () => form(cherry, [field('hash', t('完整提交 SHA', 'Full commit SHA'))], a => change('cherryPick', a), `${w.dir}\n→ ${branch}`)
          return box('stack', row(grow(title(history)), btn(cherry + ' SHA', byHash, '', !!w.operation),
            checked(undo, 'undoCommit', {}, `${short(w.head)}\n` + t('将当前分支回退一个提交，保留修改在暂存区（soft reset）。仅限未发布的提交。', 'Move back one commit, keeping changes staged (soft reset). Use only for unpublished commits.'), true, !w.head || !!w.operation)),
            !s.log.length && empty(t('还没有提交', 'No commits yet')),
            box('list', ...s.log.map(x => h('div', { key: x.hash, className: 'item' }, row(grow(action(x.subject || short(x.hash), async () => {
              if (s.preview?.hash === x.hash) return patch({ preview: null })
              const data = await git('show', { hash: x.hash }); patch({ preview: { ...data, hash: x.hash } })
            }, 'text'), muted(`${short(x.hash)} · ${x.author} · ${when(x.date)}`)),
            checked(revert, 'revert', { hash: x.hash }, `${x.hash}\n${x.subject}\n` + t('创建新提交撤销此更改。', 'Create a new commit reversing this change.'), false, !!w.operation)),
            s.preview?.hash === x.hash && h(R.Fragment, null, mono(x.hash), h(Patch, { text: s.preview.text }))))), pager(s.lpage, s.lmore, loadLog))
        }
        function branchesTab() {
          const createBranch = t('新建并切换', 'New branch & switch'), rename = t('重命名', 'Rename'), switchTo = t('切换', 'Switch')
          const branchRow = (name, upstream) => {
            const current = !upstream && name === w.branch
            return item(name, grow(mono(name)), current && badge(t('当前', 'Current'), 'good'),
              !current && checked(switchTo, 'switch', { name }, '→ ' + name, false, !!w.operation),
              !current && checked(t('合并', 'Merge'), 'merge', { name }, `${name} → ${branch}`, false, !!w.operation || !w.head || !w.branch),
              !current && checked(t('变基', 'Rebase'), 'rebase', { name }, `${branch} → ${name}\n` + t('将在此分支上重放当前提交，可能改写历史。', 'Replay current commits on this branch, rewriting history.'), true, !!w.operation || !w.branch || !w.head),
              !upstream && btn(rename, () => form(rename, [field('newName', t('新分支名', 'New branch name'), name)], a => change('branchRename', { name, ...a }), w.dir), 'plain', !!w.operation),
              !upstream && !current && checked(remove, 'branchDelete', { name }, name + '\n' + t('只删除已合并的本地分支。', 'Delete merged local branch only.'), true, !!w.operation))
          }
          return box('stack', row(grow(title(t('本地分支', 'Local branches'))), btn('+ ' + createBranch, () => form(createBranch, [field('name', t('分支名', 'Branch name'))], a => change('branchCreate', a), `${w.dir} · ${branch}`), 'primary', !!w.operation)),
            box('list', ...w.branches.map(x => branchRow(x, false))), !w.head && muted(t('首次提交后会显示分支。', 'Branches appear after the first commit.')),
            row(grow(title(t('远程跟踪分支', 'Remote-tracking branches'))), muted(t('通过「获取」更新列表', 'Fetch to update'))), box('list', ...w.remoteBranches.map(x => branchRow(x, true))))
        }
        function stashTab() {
          const save = t('贮藏更改', 'Stash changes')
          return box('stack', row(grow(title(stash), muted(t('含未跟踪文件，不含忽略文件。', 'Includes untracked but not ignored files.'))),
            btn(save, () => form(save, [field('message', t('说明', 'Message'), '', 'text', { optional: true })], a => change('stash', a), w.dir + '\n' + t('保存后将清空已贮藏的本地更改。', 'Stashed changes will be removed from the worktree.')), 'primary', !w.head || !w.files.length || !!w.operation)),
            w.stashes.length ? box('list', ...w.stashes.map(({ ref, message }) => item(ref, grow(mono(ref), muted(message)),
              checked(t('应用', 'Apply'), 'stashApply', { ref }, ref + ' · ' + message, false, !!w.operation),
              checked(t('弹出', 'Pop'), 'stashPop', { ref }, ref + ' · ' + message + '\n' + t('应用成功后删除该条贮藏。', 'Remove this stash after applying it.'), false, !!w.operation),
              checked(remove, 'stashDrop', { ref }, ref + ' · ' + message + '\n' + t('将丢失这份贮藏。', 'Discard this stash permanently.'), true, !!w.operation)))) : empty(t('暂无贮藏', 'No stashes')))
        }
        function tagsTab() {
          const tag = t('新建标签', 'New tag')
          return box('stack', row(grow(title(tags)), btn('+ ' + tag, () => form(tag, [field('name', t('标签名', 'Tag name'))], a => change('tag', a), `${branch} · ${short(w.head)}`), 'primary', !w.head || !!w.operation)),
            w.tags.length ? box('list', ...w.tags.map(name => item(name, grow(mono(name)),
              checked(push, 'tagPush', { name, remote: s.remote }, `${name} → ${remote?.url}`, false, noSync),
              checked(remove, 'tagDelete', { name }, t('仅删除本地标签 ', 'Delete local tag only: ') + name, true, !!w.operation)))) : empty(t('暂无标签', 'No tags')))
        }
        function settingsTab() {
          const identity = t('设置提交身份', 'Set Git identity')
          return box('stack', row(grow(title(t('远程仓库', 'Remotes'))), btn('+ ' + addRemote, () => remoteForm(), 'primary')),
            !w.remotes.length && muted(t('可先在 GitHub 新建空仓库，再添加远程地址并推送。', 'Create an empty GitHub repository, add its URL here and push.')),
            box('list', ...w.remotes.map(x => {
              const full = x.url?.replace(/^.*github\.com[:/]/i, '').replace(/\/$/, '').replace(/\.git$/, '')
              return item(x.name, grow(h('strong', null, x.name), muted(x.url || t('地址隐藏或不受支持，不能同步。', 'URL hidden or unsupported; sync unavailable.'))),
                full && s.login && action('GitHub', () => openRepo(full)), btn(edit, () => remoteForm(x)),
                checked(t('移除', 'Remove'), 'remoteRemove', { name: x.name }, x.name + '\n' + t('移除本地远程配置与跟踪引用，不删除 GitHub 仓库。', 'Remove local remote configuration and tracking refs only.')))
            })),
            card(row(grow(title(identity), muted(t('只影响此仓库，不改变全局设置。', 'Only affects this repository.'))), btn(identity, () => form(identity,
              [field('name', t('姓名', 'Name')), field('email', t('邮箱', 'Email'), '', 'email')], a => change('identity', a), w.dir)))), muted(trust))
        }
        function localView() {
          const tabs = [['changes', `${changes} ${w.files.length}`], ['log', history], ['branches', branches], ['stash', stash], ['tags', tags], ['settings', remotes]]
          return box('stack', row(btn('← ' + t('切换仓库', 'Switch repository'), () => patch({ work: null, notice: '', error: '', preview: null }), 'plain'),
            grow(title(nameOf(w.dir)), muted(w.dir)), action(refresh, () => status())),
            row(grow(row(badge(branch, 'good'), mono(short(w.head)), muted(w.upstream ? `${w.upstream}  ↑${w.ahead}  ↓${w.behind}` : t('未设置上游', 'No upstream')))), syncRow()),
            mismatch && box('warn', mismatch),
            remote && !remote.url && muted(t('当前远程不支持同步，请检查「远程与设置」。', 'Unsupported remote. See Remotes & settings.')),
            w.operation && card(row(grow(title(w.operation + ' · ' + t('进行中', 'In progress')), muted(t('请在编辑器中解决冲突，暂存文件后继续。', 'Resolve conflicts in your editor, stage the files and continue.'))),
              checked(t('继续', 'Continue'), 'continue', {}, w.operation, false), checked(t('中止', 'Abort'), 'abort', {}, w.operation + '\n' + t('将丢弃本次冲突处理进度。', 'Discard current conflict resolutions.')))),
            switcher(tabs, s.tab, tab => tab === 'log' ? run(() => loadLog()) : patch({ tab, preview: null }), 'tabs'),
            ({ changes: changesTab, log: historyTab, branches: branchesTab, stash: stashTab, tags: tagsTab, settings: settingsTab })[s.tab]())
        }
        function welcome(localOnly) {
          return box('stack', box(localOnly ? 'stack' : 'welcome', !localOnly && card(box('brand', h(Mark, { size: 30 })), title(t('管理 GitHub 仓库', 'Manage GitHub repositories')),
            muted(t('浏览个人项目、跟进 Issue、审阅并合并 PR，查看工作流运行状态。', 'Browse personal projects, track issues, review and merge pull requests, and monitor workflows.')),
            row(btn(connect, signIn, 'primary'))),
          card(box('brand', h(Mark, { size: 30 })), title(t('本地 Git 仓库', 'Local Git repositories')),
            muted(t('无需连接账号即可查看差异、暂存、提交和管理分支。', 'Review diffs, stage changes, commit and manage branches without connecting an account.')),
            row(btn(open, () => directory('status'), localOnly ? 'primary' : ''), btn(cloneLabel, () => directory('clone')), btn(init, () => directory('init'))))),
            localOnly && recent.length > 0 && card(title(t('最近打开', 'Recently opened')), box('list', ...recent.map(dir => item(dir, grow(action(nameOf(dir), () => status(dir, true), 'text'), muted(dir)))))),
            muted(trust))
        }
        return h('div', { className: 'ghd', ref: top }, h('style', null, css), box('frame', box('stack',
          row(box('brand', h(Mark, { size: 25 })), grow(h('h1', null, t('GitHub 工作台', 'GitHub Desk'))),
            s.login && badge('@' + s.login + ' · ' + (s.saved ? t('已记住', 'Saved') : t('临时', 'Temporary')), 'good'),
            s.login ? btn(disconnect, signOut, 'plain') : s.mode === 'local' && btn(connect, signIn),
            btn(t('返回会话', 'Back to chat'), () => ctx.layout.selectPanel(null), 'plain')),
          row(switcher([['cloud', t('GitHub 仓库', 'GitHub repositories')], ['local', t('本地 Git', 'Local Git')]], s.mode, mode => { patch({ mode, error: '', notice: '' }); jump() })),
          !s.modal && (s.busy || s.error || s.notice) && box('notice', s.busy ? h('div', { role: 'status' }, s.busy, h('progress', { 'aria-label': s.busy })) :
            row(grow(s.error ? h('div', { role: 'alert', className: 'bad' }, s.error) : h('div', { role: 'status', className: 'good' }, s.notice)), btn('×', () => patch({ notice: '', error: '' }), 'plain', false, { 'aria-label': t('关闭提示', 'Dismiss') }))),
          s[s.mode + 'Retry'] ? recover(s.mode, s[s.mode + 'Retry']) :
            s.mode === 'local' ? (w ? localView() : welcome(true)) : s.login ? (r ? remoteView() : reposView()) : welcome(false),
          s.modal && h(Modal, { spec: s.modal, busy: s.busy, error: s.error, close, run, ctx, t })
        )))
      }
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: NS, order: 8, label: () => t('GitHub 工作台', 'GitHub Desk') }, Mark))
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: NS }, Page))
    }
    return { inject: ['slots', 'locale', 'connection', 'layout', 'uiWorkspace'], apply }
  },
})
