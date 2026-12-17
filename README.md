# GitHub 工作台 · GitHub Desk

从 DSH 左侧栏打开「GitHub 工作台」。无需在聊天中提供令牌。此插件面向个人 GitHub.com 仓库，以及主机上的可信 Git 工作区。

## 两种使用方式

1. **本地 Git**：选择已有仓库的根目录，或在已有文件夹中初始化。克隆和添加远程时默认使用 SSH 地址 `git@github.com:owner/repo.git`，也可手动填写 HTTPS 地址。克隆时先填写地址，再选择父目录，检查自动生成的目标路径尚不存在。需要系统 PATH 中的 Git（建议 2.40+）。只打开信任的项目，Git 可以调用本机的钩子、过滤器、签名工具和认证助手。
2. **GitHub 仓库**：点击「连接 GitHub」，在密码框中填入 [GitHub 细粒度个人访问令牌](https://github.com/settings/personal-access-tokens/new)。只选需要的仓库、设置有效期并按用途授权。默认仅保留到插件卸载或 DSH 退出；勾选记住后，保存至本机 DSH 凭据存储，可能为明文。连接在整个 DSH 配置中共享。点击「断开连接」移除本插件的本机令牌；需要撤销时，请在 GitHub 设置中操作。只在受信任的本机或 HTTPS 上使用。

系统 Git 的克隆、拉取、推送使用独立认证，不会将 API 令牌写入仓库或传入 Git。可用系统 Git Credential Manager 或已配置的 SSH；请先在终端完成初次登录、主机信任和密钥解锁。

### 按需选择 GitHub 权限

- 列举个人仓库需要 Metadata；读取分支需要 Contents 读取。列表按最近推送分页，每页最多 30 条，筛选仅作用于本页；也可按 `owner/name` 打开其他授权仓库。
- 新建、重命名、归档、切换可见性通常需要 Administration 写入以及相应仓库范围。组织策略可能限制操作。新建仓库默认私有；要推送已有本地项目时，请不要初始化 README。
- Issues、Pull requests、Actions 各按用途选择读取或读写。创建或修改 Issue、评论、PR 和重新运行工作流需要相应写权限；合并还需要 Contents 写权限并满足分支保护。PR 合并会核对当前显示的提交 SHA。重新运行工作流可能触发部署或计费。

### 常用操作

- **发布已有项目**：在「GitHub 仓库」新建空仓库 → 切至「本地 Git」打开或初始化项目 → 「远程与设置」添加 `origin` → 检查忽略文件、差异和暂存区 → 提交 → 推送。首次提交前可在「远程与设置」设置此仓库的姓名和邮箱。
- **更改**：点击文件看差异，逐个或全部暂存、取消暂存，恢复已跟踪文件的未暂存修改，提交或修订上次提交。恢复操作不可撤销。历史可查看补丁、反做提交、按完整 SHA 拣选、软撤销上次提交。避免改写已经共享的历史。
- **协作**：获取远程引用、快进拉取、推送并设置同名上游；分支创建、切换、重命名、删除已合并分支、合并、变基。冲突在编辑器中解决后，刷新、暂存，再继续或中止。贮藏包含未跟踪文件，可应用、弹出或丢弃。支持新建、推送和本地删除轻量标签。
- **远程管理**：仓库概览与设置、分支列表，Issue 与 PR 的创建、编辑、讨论、关闭与重开，查看 PR 文件补丁、合并，Actions 状态和重新运行。日志链接在 GitHub 打开。没有 GitHub Projects 看板、删除 GitHub 仓库、强推、硬重置或任意命令入口。

### 访问和边界

面板通过 DSH 的所有者专用连接访问主机。代理工具 `github_desk` 不能获取或更改授权；每次调用均需单次确认，结果进入会话和模型上下文。受限模式不允许代理调用本地 Git。不要批准包含敏感文件的读取。工具不可用时可直接操作面板。

仅接受无内嵌凭据的标准 GitHub.com HTTPS / SSH 地址。非标准地址、多目标或 URL 重写可能被拒绝。只支持普通工作区根目录，不处理裸仓库与递归子模块。差异预览约 512 KiB，未跟踪文件上限 2 MiB。超时或连接中断后先刷新核对，再决定是否重试。近期目录和提交草稿仅在当前页面运行期暂存。

## English quick start

Open **GitHub Desk** in the sidebar. Use **Local Git** with a trusted Git working tree, or connect a fine-grained token scoped to the required repositories and permissions. Cloning and adding remotes default to `git@github.com:owner/repo.git`. You can also enter an HTTPS URL. Git uses separate system credentials. A saved token may be stored in plaintext; disconnect before removing the plugin. Agent access requires confirmation and shares the results with the model. GitHub.com only; no force push, remote repository deletion or Projects boards.
