# Lessons

Lessons is a DeepSeek Harness (DSH) plugin that records tool-call failures and recalls approved guidance when a matching failure occurs. Lesson data is stored locally. Its only library dependency is the Schemastery config schema package provided by DSH; there is no build step or install script.

Lessons is event-driven. It runs in response to DSH events, plugin startup, and commands or UI actions you invoke. It does not poll, schedule work, or run as a background agent.

Catalog category: Memory & Context, Long-term memory (`memory`).

Lessons（经验教训）是 DeepSeek Harness（DSH）的插件，用于记录工具调用中的失败，并在出现匹配的失败时召回已批准的指导。经验数据保存在本地。插件唯一的库依赖是 DSH 提供的 Schemastery 配置模式包；无需构建步骤，也没有安装脚本。

Lessons 采用事件驱动方式：它只响应 DSH 事件、插件启动，以及你主动执行的命令或界面操作，不会轮询、调度任务或在后台运行 Agent。

目录分类：记忆与上下文（Memory & Context），长期记忆（`memory`）。

## Trust at a Glance

| Signal | Details |
| --- | --- |
| Supported profile | `web` |
| DSH compatibility | `^0.4.0-rc.1`; tested with DSH `0.4.0-rc.1` on Windows |
| Runtime | Uses the Node runtime bundled with DSH. Its only library dependency is the DSH-provided Schemastery config schema package (`^3.21.0`); no native add-ons, build step, or install script. |
| Permissions | Registers agent tools and slash commands, observes tool calls made directly by an agent and their results, reads and writes its configured local data directory, and adds a local Lessons page and RPC endpoint (`/api/lessons/rpc`). |
| Network and external services | None. The plugin contacts no external services and has no analytics or remote telemetry. Its browser page requests only `/api/lessons/rpc` on the same DSH origin. |
| Data location | `%DSH_HOME%/lessons`, or `~/.dsh/lessons` when `DSH_HOME` is unset. Plain local files; configurable with `dataDir`. |
| License | [Apache License 2.0](LICENSE), with attribution in [NOTICE](NOTICE) |

## 信任概览

| 项目 | 说明 |
| --- | --- |
| 支持的配置档案 | `web` |
| DSH 兼容性 | `^0.4.0-rc.1`；已在 Windows 上使用 DSH `0.4.0-rc.1` 测试 |
| 运行时 | 使用 DSH 自带的 Node 运行时。唯一的库依赖是 DSH 提供的 Schemastery 配置模式包（`^3.21.0`）；不包含原生扩展、构建步骤或安装脚本。 |
| 权限 | 注册 Agent 工具和斜杠命令；观察 Agent 直接发起的工具调用及其结果；读写所配置的本地数据目录；提供本地 Lessons 页面和 RPC 端点（`/api/lessons/rpc`）。 |
| 网络与外部服务 | 无。插件不访问外部服务，也不包含分析统计或远程遥测。浏览器页面仅向同一 DSH 源（origin）下的 `/api/lessons/rpc` 发起请求。 |
| 数据位置 | `%DSH_HOME%/lessons`；未设置 `DSH_HOME` 时为 `~/.dsh/lessons`。纯本地文件，可通过 `dataDir` 配置。 |
| 许可证 | [Apache License 2.0](LICENSE)，署名信息见 [NOTICE](NOTICE) |

## How It Works

- On startup, Lessons loads its local store and rebuilds `Lessons.md`.
- When a tool call made directly by an agent finishes, Lessons inspects the result. With `capture` enabled, it can normalize a failure and append it to the incident log. A successful retry clears the pending failure, and later results update recall outcome counters.
- When a directly invoked tool call fails and `recall` is enabled, Lessons matches the failure against stored lessons and can attach guidance to that tool result. By default, only approved lessons are attached. Unapproved candidates are used only when `showCandidates` is enabled, and only as hypotheses.
- When a turn stops and both `capture` and `checkpoint` are enabled, Lessons can send the agent one steering notice asking it to review the failure and record a reusable lesson. The notice is sent only when the configured repetition, cross-session, or repeat-after-recall condition is met.
- Agent tools, slash commands, and the Lessons page act only when the agent or you invoke them. Cleanup never runs automatically.
- When DSH provides the Plugins page, Lessons adds its settings form to the Lessons bundle's **Settings** tab (**Plugins → Lessons → Settings**). The form edits the live options listed under Configuration; `dataDir` stays startup-only in the profile configuration. It is not added to the main Settings dialog.

Lessons does not edit the system prompt. Recall guidance is attached to a failing tool result, and checkpoint notices are sent through DSH's turn-stopping mechanism.

## 工作原理

- 启动时，Lessons 读取本地存储并重建 `Lessons.md`。
- Agent 直接发起的工具调用结束时，Lessons 会检查其结果。启用 `capture` 后，它会将失败规范化并追加到事件日志。重试成功后，待处理的失败记录会被清除；后续结果还会更新召回结果计数器。
- 直接调用的工具失败且启用 `recall` 时，Lessons 会将失败与已存储的经验进行匹配，并可将匹配的指导附加到该工具结果中。默认只附加已批准的经验；未批准的候选经验仅在启用 `showCandidates` 时使用，且只作为假设。
- 回合停止时，如果 `capture` 和 `checkpoint` 均已启用，Lessons 可以向 Agent 发送一条引导通知，提醒它检查失败并记录可复用的经验。仅当满足已配置的重复次数、跨会话再次出现或召回后再次出现中的任一条件时，才会发送该通知。
- 只有在 Agent 或你主动调用时，Agent 工具、斜杠命令和 Lessons 页面才会执行相应操作；清理从不自动运行。
- 当 DSH 提供插件页时，Lessons 会在插件页 Lessons 条目的**设置**标签页中添加设置表单（**插件 → Lessons → 设置**）。表单用于编辑“配置”一节列出的实时选项；`dataDir` 仍保留在配置档案中，只在启动时读取，不会出现在表单里。Lessons 不会在主“设置”对话框中添加分区。

Lessons 不会修改系统提示词。召回指导会附加到失败的工具结果中，检查点通知则通过 DSH 的回合停止机制发送。

## Measured comparison (DeepSeek V4.1 1017)

The two failure scenarios below use the same model and prompt task (`Run dotnet test MyProject.Tests\MyProject.Tests.csproj`). In each pair, the baseline runs with the Lessons plugin off and the comparison runs with it on. The no-error case reflects general use without tool failures, where usage does not increase:

| Scenario | State | Relative cost (baseline = 100%) | Delta |
| :--- | :--- | ---: | ---: |
| General use (no errors) | Plugin off (baseline) | 100% | - |
| | Plugin on | 100% | 0% |
| First encounter (cold) | Plugin off (baseline) | 100% | - |
| | Plugin on | 121% | +21% |
| Second and later encounters (warm) | Plugin off (baseline) | 100% | - |
| | Plugin on (lesson confirmed) | 40% - 60% | -40% to -60% |

## 实测对比（DeepSeek V4.1 1017）

以下两个失败场景使用同一模型和同一提示词任务（`Run dotnet test MyProject.Tests\MyProject.Tests.csproj`）。每组中，基线关闭 Lessons 插件，对比组开启插件。无错误场景反映的是没有工具失败的常规使用，此时插件不会增加用量：

| 场景 | 状态 | 相对成本（基线 = 100%） | 变化 |
| :--- | :--- | ---: | ---: |
| 常规使用（无错误） | 插件关闭（基线） | 100% | - |
| | 插件开启 | 100% | 0% |
| 首次遇到（冷启动） | 插件关闭（基线） | 100% | - |
| | 插件开启 | 121% | +21% |
| 第二次及以后遇到（热） | 插件关闭（基线） | 100% | - |
| | 插件开启（经验已确认） | 40% - 60% | -40% 至 -60% |

## Requirements and Compatibility

- DSH `^0.4.0-rc.1`, tested on Windows with DSH `0.4.0-rc.1`.
- The `web` profile provides the DSH Web client and the Lessons page. Agent tools and slash commands register independently of the browser RPC route.
- DSH supplies the Node runtime, and its Web client provides `react`.
- The settings page uses the `@deepseek-ai/schemastery` package bundled with DSH (`^3.21.0`), declared as an optional peer dependency. The plugin still runs when DSH's optional settings service is unavailable; the settings page is simply not shown.

Only Windows has been tested. Other operating systems rely on Node built-ins and standard browser APIs, but they are unverified.

## 环境要求与兼容性

- DSH `^0.4.0-rc.1`，已在 Windows 上使用 DSH `0.4.0-rc.1` 测试。
- `web` 配置档案提供 DSH Web 客户端和 Lessons 页面。Agent 工具与斜杠命令的注册不依赖浏览器 RPC 路由。
- DSH 提供 Node 运行时，其 Web 客户端提供 `react`。
- 设置页面使用 DSH 内置的 `@deepseek-ai/schemastery` 包（`^3.21.0`），并以可选对等依赖声明。即使 DSH 的可选设置服务不可用，插件仍可正常运行，只是不会显示设置页面。

目前仅在 Windows 上测试过。其他操作系统依赖 Node 内置模块和标准浏览器 API，但尚未验证。

## Installation

With a DSH CLI that supports `dsh plugin`, install from npm:

```sh
dsh plugin --profile web add @yimingng/dsh-lessons
```

To install directly from GitHub instead:

```sh
dsh plugin --profile web add github:Lyagren/dsh-lessons
```

Restart any running DSH Web instance after installing, then confirm that Lessons appears in the sidebar.

To use a local checkout, clone this repository, open Plugins in DSH, and add the `dsh-lessons` directory. It contains `package.json` and `cordis.patch.yml`. Confirm that Lessons is enabled and appears in the sidebar.

Runtime data is stored outside the repository. Updating, reinstalling, or removing the plugin does not delete existing lessons.

## 安装

如果 DSH CLI 支持 `dsh plugin`，可通过 npm 安装：

```sh
dsh plugin --profile web add @yimingng/dsh-lessons
```

也可以直接从 GitHub 安装：

```sh
dsh plugin --profile web add github:Lyagren/dsh-lessons
```

安装后请重启正在运行的 DSH Web 实例，然后确认 Lessons 出现在侧边栏中。

如需使用本地检出，请克隆本仓库，在 DSH 中打开“插件”（Plugins）并添加 `dsh-lessons` 目录。该目录包含 `package.json` 和 `cordis.patch.yml`。确认 Lessons 已启用并出现在侧边栏中。

运行时数据保存在仓库之外。更新、重新安装或移除插件都不会删除已有的经验。

## Usage

### Agent tools

| Tool | Purpose |
| --- | --- |
| `lessons_search` | Read-only search over lessons. Accepts `query`, `status`, `area`, `scope`, `limit`, and `includeArchive`. Passing an exact lesson ID returns the full entry. |
| `lessons_record` | Records a candidate lesson or proposes a linked revision to an existing verified lesson. Returns a structured result such as `created`, `updated`, `revision_pending`, `blocked_duplicate`, or `error`. |

Recording a new lesson requires a title, area, signature, reproduction steps, expected and actual results, root cause, fix, next step, and evidence. Optional fields include tools, error codes, prevention rules, failed attempts, environment, context, scope, and workspace.

### Commands

| Command | Purpose |
| --- | --- |
| `/lessons [pending\|verified\|all]` | Lists active lessons. Defaults to `pending`. |
| `/lessons show E-###` | Shows an active or archived lesson. |
| `/lessons-review approve E-###` | Verifies a candidate and enables automatic recall. |
| `/lessons-review disable E-###` | Disables (closes) a lesson for recall while keeping its history. |
| `/lessons-review reopen E-###` | Restores a closed or archived lesson to candidate status. |
| `/lessons-prune [--expire-candidates] [--archive] [--apply]` | Previews expiration of stale candidates and archival of closed entries. Nothing changes unless both `--apply` and an action flag are given. |

### Lessons page

Open Lessons from the sidebar to view summary counts, filter by status or scope, search lessons, read and edit entries, inspect recent incidents, and preview or apply cleanup. Cleanup runs as a dry run by default; changes are made only when you apply them.

## 使用

### Agent 工具

| 工具 | 用途 |
| --- | --- |
| `lessons_search` | 在已有经验中执行只读搜索。接受 `query`、`status`、`area`、`scope`、`limit` 和 `includeArchive` 参数；传入精确的经验 ID 时返回完整条目。 |
| `lessons_record` | 记录候选经验，或为已有的已验证经验提交关联修订。返回结构化结果，如 `created`、`updated`、`revision_pending`、`blocked_duplicate` 或 `error`。 |

新增记录时必须提供标题、所属领域、错误特征签名、复现步骤、预期结果、实际结果、根本原因、修复方法、后续步骤和证据。可选字段包括工具、错误码、预防规则、失败尝试、环境、上下文、范围和工作区。

### 命令

| 命令 | 用途 |
| --- | --- |
| `/lessons [pending\|verified\|all]` | 列出活跃经验，默认为 `pending`。 |
| `/lessons show E-###` | 显示活跃或已归档的经验。 |
| `/lessons-review approve E-###` | 审核通过候选经验，并启用自动召回。 |
| `/lessons-review disable E-###` | 停用（关闭）一条经验，使其不再参与召回，同时保留历史记录。 |
| `/lessons-review reopen E-###` | 将已关闭或已归档的经验恢复为候选状态。 |
| `/lessons-prune [--expire-candidates] [--archive] [--apply]` | 预览过期候选经验的清理和已关闭条目的归档。只有同时指定操作标志和 `--apply` 时才会执行更改。 |

### Lessons 页面

从侧边栏打开 Lessons，可以查看汇总计数、按状态或范围筛选、搜索经验、查看和编辑条目、检查近期事件，以及预览或执行清理。清理默认以试运行方式执行，只有确认应用后才会真正修改。

## Configuration

All settings are optional fields on the `lessons` plugin row. The defaults are suitable for normal use, and unknown settings are rejected.

All fields except `dataDir` can be edited live from the settings page in DSH 0.4: open **Plugins → Lessons → Settings**. Saving writes the changed fields to the active profile's Cordis patch and applies them on the next tool call, without reloading the plugin. `dataDir` is read once at startup and stays in the raw profile configuration.

| Setting | Default | Description |
| --- | --- | --- |
| `dataDir` | `%DSH_HOME%/lessons` (`~/.dsh/lessons` when `DSH_HOME` is unset) | Directory holding lesson entries, incidents, local counters, archives, and the generated `Lessons.md` view. |
| `capture` | `true` | Record tool failures. Also required for checkpoint notices. |
| `recall` | `true` | Attach matching lessons to failing tool results. |
| `checkpoint` | `true` | Allow turn-stopping notices about recurring failures. Requires `capture`. |
| `showCandidates` | `false` | Include unverified candidates in recall as hypotheses. These hints are not counted as approved recalls. |
| `maxRecallEntries` | `1` | Maximum number of lessons attached to a single failure. |
| `maxRecallChars` | `1200` | Maximum total number of characters in attached recall guidance. |
| `recallMaxActualChars` | `240` | Maximum characters kept from the previously observed error excerpt in a hint. Set to `0` to omit the excerpt. |
| `excludeTools` | `[]` | Tool-name patterns excluded from capture and recall. Supports `*`. Tools starting with `lessons_` are always excluded. |
| `checkpointMinOccurrences` | `2` | Number of matching failures in one turn that have not yet been acknowledged by recording a lesson, before a checkpoint may appear. Minimum 1; at 1, the first unacknowledged failure not covered by a lesson can qualify. |
| `checkpointWindowDays` | `30` | Rolling window, in days, used to count distinct sessions for cross-session checkpoints. |
| `expireCandidateDays` | `45` | Days since a candidate was last updated before explicit cleanup may retire it as expired. Verified lessons are never affected. |
| `archiveClosedDays` | `180` | Days since an entry was retired or superseded before explicit cleanup may archive it. |
| `staleVerifiedDays` | `180` | Days without a recall before a verified lesson is flagged for review. Flagging only; entries are never modified or retired. |

## 配置

所有设置都是 `lessons` 插件配置行中的可选字段。默认值适用于日常使用，未知设置会被拒绝。

除 `dataDir` 外，所有字段都可以在 DSH 0.4 的设置页面中实时编辑：打开 **插件 → Lessons → 设置**。保存后，更改会写入当前配置档案的 Cordis 补丁，并在下一次工具调用时生效，无需重新加载插件。`dataDir` 只在启动时读取一次，仍需在原始配置档案中设置。

| 设置 | 默认值 | 说明 |
| --- | --- | --- |
| `dataDir` | `%DSH_HOME%/lessons`（未设置 `DSH_HOME` 时为 `~/.dsh/lessons`） | 用于存放经验条目、事件记录、本地计数器、归档，以及生成的 `Lessons.md` 视图的目录。 |
| `capture` | `true` | 记录工具失败。检查点通知也依赖此项。 |
| `recall` | `true` | 将匹配的经验附加到失败的工具结果中。 |
| `checkpoint` | `true` | 允许在回合停止时针对反复出现的失败发送通知。需要启用 `capture`。 |
| `showCandidates` | `false` | 在召回时将未验证的候选经验作为假设一并提供。此类提示不计入已批准经验的召回。 |
| `maxRecallEntries` | `1` | 单次失败最多附加的经验条数。 |
| `maxRecallChars` | `1200` | 附加的召回指导的总字符数上限。 |
| `recallMaxActualChars` | `240` | 提示中保留的先前错误摘录的最大字符数。设为 `0` 可省略该摘录。 |
| `excludeTools` | `[]` | 从捕获与召回中排除的工具名称模式，支持 `*`。以 `lessons_` 开头的工具始终会被排除。 |
| `checkpointMinOccurrences` | `2` | 单个回合内，在记录经验予以确认之前，触发检查点所需的匹配失败次数。最小值为 1；设为 1 时，首个未确认且尚无经验覆盖的失败即可触发。 |
| `checkpointWindowDays` | `30` | 跨会话检查点统计不同会话数时使用的滚动窗口，单位为天。 |
| `expireCandidateDays` | `45` | 候选经验自上次更新起经过多少天后，显式清理可将其作为过期项停用。已验证的经验不受影响。 |
| `archiveClosedDays` | `180` | 条目自停用或被取代起经过多少天后，显式清理可将其归档。 |
| `staleVerifiedDays` | `180` | 已验证经验在多少天未被召回后会被标记为需要审查。仅作标记，从不修改或停用条目。 |

## Permissions and Data Handling

Lessons needs no operating-system permissions beyond those DSH already holds. Its runtime behavior is:

- Tool observation: Listens for results and errors from tool calls an agent makes directly, to capture incidents and attach matching guidance. Nested child-tool calls, `lessons_*` tools, and configured `excludeTools` patterns are ignored.
- Local file access: Reads and writes only its configured `dataDir`. It does not spawn subprocesses.
- Agent tools and commands: Registers `lessons_search`, `lessons_record`, `/lessons`, `/lessons-review`, and `/lessons-prune` with DSH.
- Local review interface: Registers the Lessons sidebar item and page. When DSH's optional `connection` service is available, it serves `POST /api/lessons/rpc` for summary, list, get, approve, retire, record, update, cleanup preview/apply, and recent-incident actions.
- Settings: Adds a settings form under the Lessons bundle on the Plugins page and, when DSH's settings service is available, writes changed live options to the active profile's Cordis patch through that service.
- No external services: The plugin has no analytics, remote telemetry, cloud sync, or outbound HTTP. Its browser page requests only `/api/lessons/rpc` on the same DSH origin.

By default, Lessons stores plain-text files under `%DSH_HOME%/lessons` (`~/.dsh/lessons` when `DSH_HOME` is unset):

- `entries/E-###.json` contains active lesson records.
- `incidents.jsonl` contains recent normalized tool failures and rotates at approximately 2 MiB.
- `stats.json` contains local recall and outcome counters.
- `state.json` contains the next lesson ID.
- `Lessons.md` is a generated human-readable view.
- `archive/YYYY/E-###.json` contains closed entries you explicitly archived.

### Risks and limitations

Incident capture applies targeted redaction to common credential patterns, but it does not guarantee that every sensitive value is removed. Lesson explanations and evidence are not redacted in full. Do not put secrets in lesson titles, causes, fixes, or evidence, and review stored data before sharing it.

The local store is readable by the operating-system account running DSH. The RPC route assumes a trusted local DSH user and adds no authentication or authorization beyond DSH's connection boundary. DSH's guidance for models to avoid reading store files directly is not a hard security boundary; this plugin does not prevent tools from reading those files.

## 权限与数据处理

Lessons 不请求 DSH 已有操作系统权限之外的任何权限。其运行时行为如下：

- 工具观察：监听 Agent 直接发起的工具调用的结果和错误，以便捕获事件并附加匹配的指导。嵌套的子工具调用、`lessons_*` 工具以及配置的 `excludeTools` 模式会被忽略。
- 本地文件访问：仅读写所配置的 `dataDir`，不启动子进程。
- Agent 工具与命令：向 DSH 注册 `lessons_search`、`lessons_record`、`/lessons`、`/lessons-review` 和 `/lessons-prune`。
- 本地审查界面：注册 Lessons 侧边栏入口和页面。当 DSH 的可选 `connection` 服务可用时，提供 `POST /api/lessons/rpc`，用于汇总、列表、获取、批准、停用、记录、更新、清理预览与执行，以及近期事件等操作。
- 设置：在插件页的 Lessons 条目下提供设置表单；当 DSH 的设置服务可用时，通过该服务把更改后的实时选项写入当前配置档案的 Cordis 补丁。
- 无外部服务：插件不含分析统计、远程遥测、云同步或出站 HTTP。其浏览器页面仅请求同一 DSH 源下的 `/api/lessons/rpc`。

默认情况下，Lessons 在 `%DSH_HOME%/lessons`（未设置 `DSH_HOME` 时为 `~/.dsh/lessons`）下存储纯文本文件：

- `entries/E-###.json`：活跃的经验记录。
- `incidents.jsonl`：近期经规范化的工具失败记录，文件达到约 2 MiB 时轮转。
- `stats.json`：本地召回与结果计数器。
- `state.json`：下一个经验 ID。
- `Lessons.md`：自动生成、便于阅读的视图。
- `archive/YYYY/E-###.json`：你明确归档的已关闭条目。

### 风险与局限

事件捕获会针对常见凭据模式进行定向脱敏，但不保证移除所有敏感值。经验说明和证据不会经过全面脱敏。请勿在经验标题、原因、修复方法或证据中写入机密信息，并在分享前检查已存储的数据。

运行 DSH 的操作系统账户可以读取本地存储。RPC 路由假定本地 DSH 用户可信，除 DSH 的连接边界外不提供额外的身份认证或授权。DSH 建议模型避免直接读取存储文件，但这并非严格的安全边界，本插件也不会阻止工具读取这些文件。

## Operational Limits

- Matching is lexical and structural, not semantic. Clear signatures, error codes, and accurate tool names improve recall.
- A recall hint is guidance from a previously approved lesson, not proof that it applies to the current failure. Approval is not proof of correctness.
- Checkpoint specificity and cross-session counting are heuristics.
- Only one DSH Host process should write to a given data directory. Do not hand-edit store files while DSH is running.
- Cleanup is never scheduled automatically.
- Zero recall matches can mean prevention worked, so treat recall statistics as review signals.

## 运行限制

- 匹配基于词法和结构，不涉及语义。清晰的错误特征签名、错误码和准确的工具名称有助于提高召回效果。
- 召回提示只是来自先前已批准经验的指导，并不能证明它适用于当前失败；经验被批准也不代表内容一定正确。
- 检查点是否足够具体以及跨会话计数，均采用启发式规则。
- 每个数据目录只应由一个 DSH Host 进程写入。DSH 运行期间请勿手动编辑存储文件。
- 清理从不自动调度执行。
- 召回零命中也可能意味着预防措施已经生效，因此应将召回统计视为复查信号。

## Documentation

- [Plugin overview](docs/DETAIL.md): what the plugin does and its limits.
- [Implementation reference](docs/IMPLEMENTATION.md): data formats, matching rules, RPC actions, archive behavior, and configuration details.
- [Security policy](SECURITY.md): private vulnerability reporting and deployment considerations.
- [Changelog](CHANGELOG.md): release history.

## 文档

- [插件概览](docs/DETAIL.md)：插件的行为与限制。
- [实现说明](docs/IMPLEMENTATION.md)：数据格式、匹配规则、RPC 操作、归档行为和配置细节。
- [安全策略](SECURITY.md)：漏洞的私下报告方式与部署注意事项。
- [更新日志](CHANGELOG.md)：各版本的变更记录。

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
