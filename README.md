# Lessons

Lessons is a plugin for DeepSeek Harness (DSH) that records failures from tool calls and recalls approved guidance when matching failures occur. It stores its lesson data locally. Its only library dependency is the Schemastery config schema package provided by DSH; there is no build step or install script.

Lessons is reactive in its current form. It runs in response to DSH events, plugin startup, and commands or UI actions you invoke. It does not poll, schedule work, or run as a background agent.

Catalog category: Memory & Context, Long-term memory (`memory`).

Lessons（经验教训）是 DeepSeek Harness（DSH）的一个插件，用于记录工具调用中的失败，并在出现匹配的失败时召回已批准的指导。它的经验数据存储在本地。唯一的库依赖是 DSH 提供的 Schemastery 配置模式包；无需构建步骤或安装脚本。

目前，Lessons 采用响应式运行方式。它会响应 DSH 事件、插件启动，以及你主动调用的命令或界面操作。它不会轮询、安排任务，也不会作为后台智能体运行。

目录分类：记忆与上下文（Memory & Context），长期记忆（`memory`）。

## Trust at a Glance

| Signal | Details |
| --- | --- |
| Supported profile | `web` |
| DSH compatibility | `^0.4.0-rc.1`; tested on DSH `0.4.0-rc.1` on Windows |
| Runtime | Uses the Node runtime bundled with DSH. Its only library dependency is the DSH-provided Schemastery config schema package (`^3.21.0`); no native addons, build step, or install script. |
| Permissions | Registers agent tools and slash commands, observes tool calls made directly by an agent and their results, reads and writes its configured local data directory, and adds a local Lessons page and RPC endpoint (`/api/lessons/rpc`). |
| Network and external services | None. The plugin contacts no external services and has no analytics or remote telemetry. Its browser page requests only `/api/lessons/rpc` from the same DSH origin. |
| Data location | `%DSH_HOME%/lessons`, or `~/.dsh/lessons` when `DSH_HOME` is unset. Plain local files; configurable with `dataDir`. |
| License | [Apache License 2.0](LICENSE), with attribution in [NOTICE](NOTICE) |

## 信任信息概览

| 项目 | 详情 |
| --- | --- |
| 支持的配置档案 | `web` |
| DSH 兼容性 | `^0.4.0-rc.1`；已在 Windows 上使用 DSH `0.4.0-rc.1` 测试 |
| 运行时 | 使用 DSH 自带的 Node 运行时。唯一的库依赖是 DSH 提供的 Schemastery 配置模式包（`^3.21.0`）；无原生附加组件、构建步骤或安装脚本。 |
| 权限 | 注册智能体工具和斜杠命令；观察智能体直接发起的工具调用及其结果；读写配置的本地数据目录；并添加本地 Lessons 页面和 RPC 端点（`/api/lessons/rpc`）。 |
| 网络与外部服务 | 无。插件不联系任何外部服务，也不含分析统计或远程遥测。其浏览器页面仅向同一 DSH 源（origin）请求 `/api/lessons/rpc`。 |
| 数据位置 | `%DSH_HOME%/lessons`；未设置 `DSH_HOME` 时为 `~/.dsh/lessons`。纯本地文件，可通过 `dataDir` 配置。 |
| 许可证 | [Apache License 2.0](LICENSE)，署名信息见 [NOTICE](NOTICE) |

## How It Responds

- At startup, Lessons reads its local store and rebuilds `Lessons.md`.
- When a tool call made directly by an agent finishes, Lessons checks the result. With capture enabled, a failure can be normalized and appended to the incident log. A successful retry can clear the pending failure, and later results can update recall outcome counters.
- When a directly invoked tool call fails and recall is enabled, Lessons matches the failure against stored lessons and can attach guidance to that tool result. By default, only approved lessons are attached. Unapproved candidates are used only when `showCandidates` is enabled, and then as hypotheses.
- At turn stop, with capture and checkpoints enabled, Lessons can send the agent one steering notice asking it to review failures and record a reusable lesson. This happens only when the configured repetition, cross-session, or repeated-after-recall conditions are met.
- The agent tools, slash commands, and Lessons page act only when the agent or you invoke them. Cleanup never runs automatically.
- When DSH's Plugins page is available, Lessons registers its settings page under the Lessons bundle's **Settings** tab (**Plugins → Lessons → Settings**). It edits the live options listed under Configuration; `dataDir` stays a startup-only field in the profile configuration. It is not added as a section in the main Settings dialog.

Lessons does not edit the system prompt. Recall guidance is added to a failing tool result, and checkpoint notices are sent through DSH's turn-stopping mechanism.

## 响应方式

- 启动时，Lessons 读取本地存储并重建 `Lessons.md`。
- 当智能体直接发起的工具调用结束时，Lessons 会检查其结果。启用捕获后，失败可以被规范化并追加到事件日志中。成功的重试可以清除待处理的失败记录，后续结果可以更新召回结果计数器。
- 当智能体直接调用的工具失败且召回已启用时，Lessons 会把失败与已存储的经验进行匹配，并可将指导附加到该工具结果中。默认只附加已批准的经验。未批准的候选经验仅在启用 `showCandidates` 时使用，并且此时只作为假设。
- 在回合停止时，如果捕获和检查点已启用，Lessons 可以向智能体发送一条引导通知，请其审查失败并记录一条可复用的经验。仅当满足所配置的重复出现、跨会话出现或召回后再次出现的条件时，才会发送。
- 智能体工具、斜杠命令和 Lessons 页面仅在你或智能体调用它们时才执行操作。清理从不自动运行。
- 当 DSH 的插件页可用时，Lessons 会在**插件**页的 Lessons 条目的**设置**标签页中注册设置页面（**插件 → Lessons → 设置**）。该页面可编辑下方配置中的实时选项；`dataDir` 仍是配置档案中的启动字段。该页面不会作为分区出现在主“设置”对话框中。

Lessons 不会修改系统提示词。召回指导会添加到失败的工具结果中，检查点通知则通过 DSH 的回合停止机制发送。

## Measured comparison (DeepSeek V4.1 1017)

Measured with the same model and the same prompt task (`Run dotnet test MyProject.Tests\MyProject.Tests.csproj`). Standard mode runs with Lessons off; plugin mode runs with Lessons on:

| Scenario | State | Relative Cost (vs Plugin Off = 100%) | Delta |
| :--- | :--- | ---: | ---: |
| First encounter (cold) | Plugin off (baseline) | 100% | - |
| | Plugin on | 121% | +21% |
| Second+ encounter (warm) | Plugin off (baseline) | 100% | - |
| | Plugin on (lesson confirmed) | 40% - 60% | -40% to -60% |

## 实测对比（DeepSeek V4.1 1017）

在同一模型、同一提示词任务（`Run dotnet test MyProject.Tests\MyProject.Tests.csproj`）下的实测结果。标准模式关闭 Lessons，插件模式开启 Lessons：

| 场景 | 状态 | 相对成本（插件关闭 = 100%） | 变化 |
| :--- | :--- | ---: | ---: |
| 首次遇到（冷） | 插件关闭（基线） | 100% | - |
| | 插件开启 | 121% | +21% |
| 第二次及以后遇到（热） | 插件关闭（基线） | 100% | - |
| | 插件开启（经验已确认） | 40% - 60% | -40% 至 -60% |

## Requirements and Compatibility

- DSH `^0.4.0-rc.1`. Tested on DSH `0.4.0-rc.1` on Windows.
- The `web` profile provides DSH's Web client and the Lessons page. The agent tools and slash commands register independently of the browser RPC route.
- DSH supplies the Node runtime, and its Web client provides `react`.
- The settings page uses DSH's bundled `@deepseek-ai/schemastery` (`^3.21.0`), declared as an optional peer dependency. The plugin still runs without the optional DSH settings service; the settings page is then simply absent.

Only Windows has been tested; other OSes rely on Node built-ins and standard browser APIs but are unverified.

## 环境要求与兼容性

- DSH `^0.4.0-rc.1`。已在 Windows 上使用 DSH `0.4.0-rc.1` 测试。
- `web` 配置档案提供 DSH 的 Web 客户端和 Lessons 页面。智能体工具与斜杠命令的注册独立于浏览器 RPC 路由。
- DSH 提供 Node 运行时，其 Web 客户端提供 `react`。
- 设置页面使用 DSH 自带的 `@deepseek-ai/schemastery`（`^3.21.0`），它被声明为可选对等依赖。插件在缺少可选 DSH 设置服务时仍可运行，只是不会显示设置页面。

目前仅在 Windows 上进行了测试；其他操作系统依赖 Node 内置模块及标准浏览器 API，但尚未验证。

## Installation

With a DSH CLI that supports `dsh plugin`, install from npm:

```sh
dsh plugin --profile web add @yimingng/dsh-lessons
```

To install directly from GitHub instead, run:

```sh
dsh plugin --profile web add github:Lyagren/dsh-lessons
```

Restart an already-running DSH Web instance after installation, then confirm that Lessons appears in the sidebar.

To use a local checkout instead, clone this repository, open Plugins in DSH, and add the `dsh-lessons` directory. It contains `package.json` and `cordis.patch.yml`. Confirm that Lessons is enabled and appears in the sidebar.

The plugin stores its runtime data outside the repository. Updating, reinstalling, or removing the plugin does not delete existing lessons.

## 安装

如果使用的 DSH CLI 支持 `dsh plugin`，可通过 npm 安装：

```sh
dsh plugin --profile web add @yimingng/dsh-lessons
```

也可以直接从 GitHub 安装，运行：

```sh
dsh plugin --profile web add github:Lyagren/dsh-lessons
```

安装后，重启已在运行的 DSH Web 实例，然后确认 Lessons 出现在侧边栏中。

如果想改用本地检出，请克隆此仓库，在 DSH 中打开插件（Plugins），然后添加 `dsh-lessons` 目录。该目录包含 `package.json` 和 `cordis.patch.yml`。确认 Lessons 已启用并出现在侧边栏中。

插件将运行时数据存储在仓库之外。更新、重新安装或移除插件都不会删除已有的经验。

## Usage

### Agent tools

| Tool | Purpose |
| --- | --- |
| `lessons_search` | Read-only search across lessons. Accepts `query`, `status`, `area`, `scope`, `limit`, and `includeArchive`. An exact lesson ID returns its full entry. |
| `lessons_record` | Records a candidate lesson or proposes a linked revision to an existing verified lesson. Returns a structured result such as `created`, `updated`, `revision_pending`, `blocked_duplicate`, or `error`. |

Recording requires a title, area, signature, reproduction steps, expected and actual results, root cause, fix, next step, and evidence. Optional fields include tools, error codes, prevention rules, failed attempts, environment, context, scope, and workspace.

### Commands

| Command | Purpose |
| --- | --- |
| `/lessons [pending\|verified\|all]` | Lists active lessons. Defaults to pending. |
| `/lessons show E-###` | Shows an active or archived lesson. |
| `/lessons-review approve E-###` | Verifies a candidate and enables automatic recall. |
| `/lessons-review disable E-###` | Retires (closes) a lesson from recall while preserving its history. |
| `/lessons-review reopen E-###` | Restores a closed or archived lesson as a candidate. |
| `/lessons-prune [--expire-candidates] [--archive] [--apply]` | Previews stale-candidate expiry and closed-entry archival. Changes are made only with both `--apply` and an action flag. |

### Lessons page

Open Lessons in the sidebar to see summary counts, filter by status or scope, search lessons, view and edit entries, inspect recent incidents, and preview or apply cleanup. Cleanup is a dry run by default and runs only when you apply it.

## 使用

### 智能体工具

| 工具 | 用途 |
| --- | --- |
| `lessons_search` | 在经验中执行只读搜索。接受 `query`、`status`、`area`、`scope`、`limit` 和 `includeArchive`。传入精确的经验 ID 时，会返回该条目的完整内容。 |
| `lessons_record` | 记录候选经验，或为现有已验证经验提议一条关联修订。返回结构化结果，例如 `created`、`updated`、`revision_pending`、`blocked_duplicate` 或 `error`。 |

记录时必须提供标题、所属领域、错误特征签名、复现步骤、预期结果与实际结果、根本原因、修复方法、后续步骤和证据。可选字段包括工具、错误码、预防规则、失败尝试、环境、上下文、范围和工作区。

### 命令

| 命令 | 用途 |
| --- | --- |
| `/lessons [pending\|verified\|all]` | 列出活跃经验，默认只列出待处理（pending）的经验。 |
| `/lessons show E-###` | 显示一条活跃或已归档的经验。 |
| `/lessons-review approve E-###` | 验证候选经验并启用自动召回。 |
| `/lessons-review disable E-###` | 将一条经验从召回中停用（关闭），同时保留其历史记录。 |
| `/lessons-review reopen E-###` | 将已关闭或已归档的经验恢复为候选状态。 |
| `/lessons-prune [--expire-candidates] [--archive] [--apply]` | 预览过期候选经验的停用处理以及已关闭条目的归档。只有同时提供 `--apply` 和某个操作标志时，才会进行更改。 |

### Lessons 页面

在侧边栏中打开 Lessons，可以查看汇总计数、按状态或范围筛选、搜索经验、查看和编辑条目、检查近期事件，以及预览或应用清理。清理默认以试运行方式执行，只有你选择应用时才会真正运行。

## Configuration

All settings are optional fields on the `lessons` plugin row. The defaults are suitable for normal use. Unknown settings are rejected.

All fields except `dataDir` are live-editable from the settings page in DSH 0.4: open **Plugins → Lessons → Settings**. Saving writes the changed fields to the active profile's Cordis patch and applies them on the next tool call without reloading the plugin. `dataDir` is read once at startup and stays in the raw profile configuration.

| Setting | Default | Description |
| --- | --- | --- |
| `dataDir` | `%DSH_HOME%/lessons` (`~/.dsh/lessons` when `DSH_HOME` is unset) | Directory for lesson entries, incidents, local counters, archives, and the generated `Lessons.md` view. |
| `capture` | `true` | Record tool failures. Also required for checkpoint prompts. |
| `recall` | `true` | Attach matching lessons to failing tool results. |
| `checkpoint` | `true` | Allow turn-stopping prompts about recurring failures. Requires `capture`. |
| `showCandidates` | `false` | Include unverified candidates in recall as hypotheses. Such hints are not counted as approved recalls. |
| `maxRecallEntries` | `1` | Maximum lessons attached to one failure. |
| `maxRecallChars` | `1200` | Maximum total size of attached recall guidance. |
| `recallMaxActualChars` | `240` | Maximum characters kept from the previously observed error excerpt in a hint. Set to `0` to omit it. |
| `excludeTools` | `[]` | Tool-name patterns excluded from capture and recall. `*` is supported. Tools beginning with `lessons_` are always excluded. |
| `checkpointMinOccurrences` | `2` | Number of matching failures in one turn that have not yet been acknowledged by recording a lesson, before a checkpoint may appear. Minimum 1: with 1, the first unacknowledged uncovered failure can qualify. |
| `checkpointWindowDays` | `30` | Rolling window used to count distinct sessions for cross-session checkpoints. |
| `expireCandidateDays` | `45` | Days since a candidate was last updated before explicit cleanup may retire it as expired. Verified lessons are never affected. |
| `archiveClosedDays` | `180` | Days since an entry was retired or superseded before explicit cleanup may archive it. |
| `staleVerifiedDays` | `180` | Days without a recall before flagging a verified lesson for review. Flagging only; never modifies or retires entries. |

## 配置

所有设置都是 `lessons` 插件配置行中的可选字段。默认值适用于常规使用。未知设置会被拒绝。

除 `dataDir` 外，所有字段都可在 DSH 0.4 的设置页面中实时编辑：打开 **插件 → Lessons → 设置**。保存会把更改写入当前配置档案的 Cordis 补丁，并在下一次工具调用时生效，无需重新加载插件。`dataDir` 只在启动时读取，仍需在原始配置档案中设置。

| 设置 | 默认值 | 说明 |
| --- | --- | --- |
| `dataDir` | `%DSH_HOME%/lessons`（未设置 `DSH_HOME` 时为 `~/.dsh/lessons`） | 用于存放经验条目、事件、本地计数器、归档，以及生成的 `Lessons.md` 视图的目录。 |
| `capture` | `true` | 记录工具失败。检查点提示也需要启用此项。 |
| `recall` | `true` | 将匹配的经验附加到失败的工具结果中。 |
| `checkpoint` | `true` | 允许在回合停止时针对反复出现的失败发送提示。需要启用 `capture`。 |
| `showCandidates` | `false` | 在召回时将未验证的候选经验作为假设纳入。此类提示不计为已批准经验的召回。 |
| `maxRecallEntries` | `1` | 一次失败最多附加的经验条数。 |
| `maxRecallChars` | `1200` | 附加的召回指导的总字符数上限。 |
| `recallMaxActualChars` | `240` | 从先前观察到的错误摘录中保留到提示里的最大字符数。设为 `0` 可省略该摘录。 |
| `excludeTools` | `[]` | 从捕获和召回中排除的工具名称模式。支持 `*`。以 `lessons_` 开头的工具始终会被排除。 |
| `checkpointMinOccurrences` | `2` | 检查点可能出现之前，单个回合中尚未通过记录经验确认的匹配失败次数。最小值为 1：设为 1 时，首个未确认且未覆盖的失败即可触发。 |
| `checkpointWindowDays` | `30` | 跨会话检查点统计不同会话数时使用的滚动窗口，单位为天。 |
| `expireCandidateDays` | `45` | 候选经验自上次更新起经过多少天后，显式清理可将其作为过期项停用。已验证的经验永不受影响。 |
| `archiveClosedDays` | `180` | 条目自停用或被取代起经过多少天后，显式清理可将其归档。 |
| `staleVerifiedDays` | `180` | 已验证经验在多少天未被召回后会被标记为需要审查。仅作标记，绝不修改或停用条目。 |

## Permissions and Data Handling

Lessons requests no operating-system permissions beyond those DSH already has. Its runtime behavior is:

- Tool observation: Listens for results and errors from tool calls an agent makes directly, so it can capture incidents and attach matching guidance. Nested child-tool calls, `lessons_*` tools, and configured `excludeTools` patterns are ignored.
- Local file access: Reads and writes only its configured `dataDir`. It does not execute subprocesses.
- Agent tools and commands: Registers `lessons_search`, `lessons_record`, `/lessons`, `/lessons-review`, and `/lessons-prune` with DSH.
- Local review interface: Registers the Lessons sidebar item and page. When DSH's optional `connection` service is available, it exposes `POST /api/lessons/rpc` for summary, list, get, approve, retire, record, update, cleanup preview/apply, and recent-incident actions.
- Settings: Registers a settings page under the Lessons bundle on the Plugins page and, when DSH's settings service is available, writes changed live options to the active profile's Cordis patch through DSH's settings service.
- No external services: The plugin has no analytics, remote telemetry, cloud sync, or outbound HTTP. Its browser page fetches only `/api/lessons/rpc` on the same DSH origin.

By default, Lessons stores plain-text files under `%DSH_HOME%/lessons` (`~/.dsh/lessons` when `DSH_HOME` is unset):

- `entries/E-###.json` contains active lesson records.
- `incidents.jsonl` contains recent normalized tool failures and rotates at approximately 2 MiB.
- `stats.json` contains local recall and outcome counters.
- `state.json` contains the next lesson ID.
- `Lessons.md` is a generated human-readable view.
- `archive/YYYY/E-###.json` contains closed entries you explicitly archived.

### Risks and limitations

Incident capture applies targeted redaction to common credential patterns. It does not guarantee that every sensitive value is removed. Lesson explanations and evidence are not comprehensively redacted. Do not put secrets in lesson titles, causes, fixes, or evidence, and review stored data before sharing it.

The local store is readable by the operating-system account running DSH. The RPC route assumes a trusted local DSH user and does not add authentication or authorization beyond DSH's connection boundary. DSH's guidance that models avoid reading store files directly is not a hard security boundary, and this plugin does not block tools from reading those files.

## 权限与数据处理

除 DSH 已拥有的操作系统权限外，Lessons 不请求任何额外的操作系统权限。其运行时行为如下：

- 工具观察：监听智能体直接发起的工具调用的结果和错误，以便捕获事件并附加匹配的指导。嵌套的子工具调用、`lessons_*` 工具以及配置的 `excludeTools` 模式会被忽略。
- 本地文件访问：仅读写所配置的 `dataDir`。不执行子进程。
- 智能体工具与命令：向 DSH 注册 `lessons_search`、`lessons_record`、`/lessons`、`/lessons-review` 和 `/lessons-prune`。
- 本地审查界面：注册 Lessons 侧边栏项和页面。当 DSH 的可选 `connection` 服务可用时，它会提供 `POST /api/lessons/rpc`，用于汇总、列表、获取、批准、停用、记录、更新、清理预览与应用，以及近期事件等操作。
- 设置：在插件页的 Lessons 条目下注册设置页面；当 DSH 的设置服务可用时，通过 DSH 的设置服务把更改后的实时选项写入当前配置档案的 Cordis 补丁。
- 无外部服务：插件不含分析统计、远程遥测、云同步或出站 HTTP。其浏览器页面仅从同一 DSH 源获取 `/api/lessons/rpc`。

默认情况下，Lessons 在 `%DSH_HOME%/lessons`（未设置 `DSH_HOME` 时为 `~/.dsh/lessons`）下存储纯文本文件：

- `entries/E-###.json` 包含活跃的经验记录。
- `incidents.jsonl` 包含近期经规范化的工具失败记录，并在文件达到约 2 MiB 时轮转。
- `stats.json` 包含本地召回与结果计数器。
- `state.json` 包含下一个经验 ID。
- `Lessons.md` 是自动生成、便于阅读的视图。
- `archive/YYYY/E-###.json` 包含你明确归档的已关闭条目。

### 风险与局限

事件捕获会针对常见凭据模式进行定向脱敏，但不保证移除所有敏感值。经验说明和证据不会经过全面脱敏。请勿在经验标题、原因、修复方法或证据中放置机密信息，并在分享前审查已存储的数据。

本地存储对运行 DSH 的操作系统账户可读。RPC 路由假定本地 DSH 用户可信，除 DSH 的连接边界外不额外提供身份认证或授权。DSH 建议模型避免直接读取存储文件，但这并非硬性安全边界，本插件也不会阻止工具读取这些文件。

## Operational Limits

- Matching is lexical and structured, not semantic. Clear signatures, error codes, and accurate tool names improve recall.
- A matching hint is guidance from a previously approved lesson, not proof that it applies to the current failure. Approval is not proof of correctness.
- Checkpoint specificity and cross-session counting are heuristics.
- Only one DSH Host process should write to a given data directory. Do not hand-edit store files while DSH is running.
- Cleanup is never scheduled automatically.
- Zero recall matches can mean prevention worked, so treat recall statistics as review signals.

## 运行限制

- 匹配采用词法和结构化匹配，而非语义匹配。清晰的错误特征签名、错误码和准确的工具名称有助于提高召回效果。
- 命中提示来自先前已批准的经验，只是指导，并不能证明其适用于当前失败。批准也不证明内容正确。
- 检查点是否足够具体以及跨会话计数，均依赖启发式规则。
- 每个数据目录只应由一个 DSH Host 进程写入。DSH 运行期间请勿手动编辑存储文件。
- 清理从不自动调度执行。
- 召回零命中也可能意味着预防措施已经生效，因此应将召回统计视为复查信号。

## Documentation

- [Plugin overview](docs/DETAIL.md) summarizes the plugin's behavior and limits.
- [Implementation reference](docs/IMPLEMENTATION.md) documents data formats, matching rules, RPC actions, archive behavior, and configuration details.
- [Security policy](SECURITY.md) explains private vulnerability reporting and deployment considerations.
- [Changelog](CHANGELOG.md) records release changes.

## 文档

- [插件概览](docs/DETAIL.md) 概述插件的行为与限制。
- [实现参考](docs/IMPLEMENTATION.md) 记录数据格式、匹配规则、RPC 操作、归档行为及配置细节。
- [安全策略](SECURITY.md) 说明私下报告漏洞的方式及部署注意事项。
- [更新日志](CHANGELOG.md) 记录各版本的变更。

## Listing Authorization

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## 收录授权

本项目授权 [DSH Plugin](https://dsh-plugin.org/) 收录本仓库并展示其插件信息。

## License

Copyright 2026 Lyagren.

Licensed under the [Apache License 2.0](LICENSE). You may use, modify, and distribute the plugin, including commercially, subject to the license terms. Redistributions must retain the applicable copyright, license, and attribution notices in [NOTICE](NOTICE), and modified files must be marked as changed. The license does not grant rights to the author's name or logos beyond customary attribution.

## 许可证

版权所有 2026 Lyagren。

本插件依据 [Apache License 2.0](LICENSE) 授权。在遵守许可证条款的前提下，你可以使用、修改和分发本插件，包括用于商业用途。再分发时必须保留 [NOTICE](NOTICE) 中适用的版权、许可证和署名声明，修改过的文件必须标明已更改。除惯常署名外，该许可证不授予使用作者姓名或徽标的权利。
