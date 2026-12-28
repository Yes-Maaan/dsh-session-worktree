# DSH Session Worktree · 会话工作树切换

[![npm](https://img.shields.io/npm/v/dsh-session-worktree)](https://www.npmjs.com/package/dsh-session-worktree) [![GitHub Release](https://img.shields.io/github/v/release/Yes-Maaan/dsh-session-worktree)](https://github.com/Yes-Maaan/dsh-session-worktree/releases/latest) [![DSH plugin](https://img.shields.io/badge/DSH-community%20plugin-16796c)](https://github.com/topics/dsh-plugin)

在 DeepSeek Harness 左侧栏按 Git 工作树整理会话。从分支旁的 **⊕** 开始新对话，也可以让同一条对话带着上下文切到另一个已有工作树。

```text
▼ demo-app
  ▼ main                           ⊕
      版本规划
  ▼ 其他工作树 (4)
    ▼ feature/search               ⊕
        搜索结果分页
    ▶ fix/layout                   ⊕
    ▶ 无会话的工作树 (2)
```

上图为示例。列表按会话的实际工作目录归组，空工作树默认折叠。正在编辑的新会话保持可见。若归档筛选隐藏了会话，分组会标为“无可见会话的工作树”。

## 安装

这是第三方社区插件。需要本机 Git。**自动发现工作树依赖 [Git 面板](https://www.npmjs.com/package/@xbzbing/dsh-git-panel)**，请先安装并启用它，开启工作树检测。已安装 Git 面板的用户只需安装本插件。两者均需与当前 DSH 版本兼容。

在 DSH 的「插件 → 添加插件」中依次输入包名，每次只填一个。

```text
@xbzbing/dsh-git-panel
```

```text
dsh-session-worktree
```

### 桌面端命令行

完全退出 DSH 桌面端后，在系统终端执行，再打开应用。

```sh
dsh plugin --profile desktop add @xbzbing/dsh-git-panel
dsh plugin --profile desktop add dsh-session-worktree
```

### Web 端命令行

```sh
dsh plugin --profile web add @xbzbing/dsh-git-panel
dsh plugin --profile web add dsh-session-worktree
```

也可在 [GitHub Releases](https://github.com/Yes-Maaan/dsh-session-worktree/releases/latest) 下载 `.tgz`，在下载目录执行 `dsh plugin --profile desktop add ./dsh-session-worktree-1.0.0.tgz`。同一配置中请仅启用一个副本，避免与本地开发版重复注册。

## 使用

1. 打开已登记的本机 Git 项目，确保主目录下至少有一条可用会话。在左栏 **视图选项 → 分组方式 → 按 Git 工作树** 中打开分组。这个选项仅在当前页面生效。
2. 展开「其他工作树」。点分支名展开会话，点会话标题打开对话。空工作树也可以展开后使用右侧的 **⊕**。
3. 首次点 **⊕** 会为对应的检出目录登记 DSH 工作区。插件确认工作区归属和实际目录后才打开会话。同一工作树已有可用空白草稿时会优先复用。
4. 要沿用当前会话，请等它空闲后点 **⋯ → 切换工作树**，搜索分支名或目录，核对目标路径并确认。选回主工作树即可返回。旧版未绑定的空白会话可在输入框上方使用「绑定当前工作树」。

## 使用边界

- 插件面向同一仓库中已有的本地 Git 工作树。可用 `git worktree list` 确认目录。只有分支名、没有独立检出目录时，需先自行建立工作树。
- 切换改变当前会话后续操作的相对路径和工作区写入边界。不会执行 checkout、搬移修改、重启终端或改变其他会话的工作目录。新旧工作树的未提交修改各自保留。
- DSH 0.4 以工作区环境的主目录为准。手动切换保留工作区原始成员关系及其他文件夹权限。若多个工作区共用主目录，插件保留各自的原生分组。修改主目录后，请在新主目录建立会话再使用自动发现。
- 工作树清单由本机 Git 和 Git 面板提供。手动绑定或切换的命令结果可能包含本地路径、分支和提交标识，会记入 DSH 会话日志。分享日志前请检查内容。插件没有自行上传数据的服务。
- 选择其他原生分组可退出 Git 视图。停用后，已登记的工作区与会话所选目录保留。移除工作树前请先把相关会话切到有效目录。

## 兼容与开发

当前版本声明支持 DSH `0.4.0-rc.1`、`0.3.0-rc.5` 和 `0.3.0-rc.3`。主要验证环境为 Windows 桌面版，Git 面板版本为 `1.23.1`。插件依赖该版本的侧栏结构，升级 DSH 前请检查兼容声明。若界面出现问题，可以停用插件恢复原生侧栏。

使用 Node.js 24 和 Git。本项目不需要下载额外的构建依赖。

```sh
npm run build
npm test
npm pack --dry-run
```

客户端由 `client-source.js`、`native.mjs` 和 `view.mjs` 构建为 `client.js`。测试使用合成会话和临时 Git 仓库，不需要访问个人 DSH 配置。报告问题时请附上 DSH 版本和脱敏后的复现步骤。
