// Copyright 2026 Lyagren
// SPDX-License-Identifier: Apache-2.0

window.__ModuleLoader__.load({
  id: '@yimingng/dsh-lessons',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const NS = 'lessons'
    const PACKAGE = '@yimingng/dsh-lessons'
    const PANEL_ID = 'lessons'
    const RPC_PATH = '/api/lessons/rpc'

    const DICT = {
      en: {
        panel: 'Lessons',
        page_title: 'Lessons',
        page_subtitle: 'Review recorded tool failures and fixes, inspect captured incidents, and clean up dated history.',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        refreshed: 'Refreshed.',
        refresh_failed_after_change: 'The change was saved, but refreshing the view failed: {error}. Use Refresh to reload.',
        discard_draft_confirm: 'Discard the unsaved lesson draft?',
        load_failed_title: 'Could not load this view.',
        load_failed_text: 'Check the connection to DSH and try Refresh.',
        feedback_dismiss: 'Dismiss',
        loading_lessons: 'Loading lessons…',
        loading_incidents: 'Loading incidents…',
        loading_detail: 'Loading lesson…',
        summary_pending: 'Pending',
        summary_approved: 'Approved',
        summary_verified: 'Verified',
        summary_retired: 'Retired',
        summary_recalls: 'Recalls',
        summary_recoveries: 'Recoveries',
        summary_repeats: 'Repeats after recall',
        tab_lessons: 'Lessons',
        tab_incidents: 'Incidents',
        tab_cleanup: 'Cleanup',
        filter_all: 'All',
        filter_pending: 'Pending',
        filter_approved: 'Approved / Verified',
        filter_retired: 'Retired',
        filter_status_label: 'Filter by status',
        filter_scope_label: 'Filter by scope',
        scope_all: 'All scopes',
        scope_global: 'Global',
        scope_workspace: 'Workspace',
        scope_workspace_path: 'Workspace: {path}',
        search_label: 'Search lessons',
        search_placeholder: 'Search lessons',
        new_lesson: 'New lesson',
        status_candidate: 'Pending',
        status_verified: 'Verified',
        status_retired: 'Retired',
        status_superseded: 'Superseded',
        status_revision_pending: 'Revision pending',
        empty_list_title: 'No lessons match these filters.',
        empty_list_text: 'Try a different filter, or record a new lesson.',
        empty_list_all_title: 'No lessons recorded yet.',
        empty_list_all_text: 'Record a lesson here or let the agent propose one after a failure.',
        select_lesson_title: 'Select a lesson',
        select_lesson_text: 'Choose a lesson from the list to inspect its full details and review actions.',
        updated_at: 'Updated {at}',
        untitled_lesson: 'Untitled lesson',
        action_approve: 'Approve',
        action_approving: 'Approving…',
        action_edit: 'Edit',
        action_retire: 'Retire',
        action_retiring: 'Retiring…',
        action_cancel: 'Cancel',
        action_confirm_approve: 'Confirm approve',
        action_confirm_retire: 'Confirm retire',
        approve_supersede_confirm: 'Approve {id}? This will supersede {previous}.',
        retire_confirm: 'Retire {id}? It will stop being recalled automatically; its history stays available.',
        retire_reason_label: 'Reason (optional)',
        retire_reason_placeholder: 'Why is this lesson being retired?',
        retire_reason_hint: 'Recorded as an evidence note; the stored retirement reason remains manual.',
        closed_note: 'This lesson is closed. Its history is preserved.',
        approve_feedback: 'Approved {id} — {title}. It is now used for automatic recall.',
        approve_superseded_feedback: 'Approved {id} — {title}. It supersedes {previous}.',
        retire_feedback: 'Retired {id} — {title}. History preserved.',
        section_signature: 'Error signature',
        section_root_cause: 'Root cause',
        section_steps: 'Steps to reproduce',
        section_expected: 'Expected result',
        section_actual: 'Actual result',
        section_fix: 'Fix',
        section_failed: 'What did not work',
        section_next_time: 'Next time instead',
        section_prevention: 'Prevention',
        section_evidence: 'Evidence',
        section_supersedes: 'Proposed replacement for',
        section_fingerprints: 'Incident fingerprints',
        section_stats: 'Recall telemetry',
        section_details: 'Metadata',
        meta_area: 'Area',
        meta_scope: 'Scope',
        meta_tools: 'Tools',
        meta_codes: 'Error codes',
        meta_environment: 'Environment',
        meta_context: 'Context',
        meta_supersedes: 'Supersedes',
        meta_created: 'Created',
        meta_updated: 'Updated',
        meta_verified: 'Verified',
        meta_retired: 'Retired',
        meta_retirement_reason: 'Retirement reason',
        none_recorded: 'None recorded.',
        not_available: '—',
        stat_recalls: 'Recalls',
        stat_last_recall: 'Last recall',
        stat_repeats: 'Repeats after recall',
        stat_recoveries: 'Recoveries',
        form_new_title: 'New lesson',
        form_edit_title: 'Edit {id}',
        form_subtitle_new: 'Saved as a pending candidate until you approve it.',
        form_subtitle_edit: 'Edits to a verified lesson create a pending revision.',
        form_save: 'Save lesson',
        form_saving: 'Saving…',
        field_title: 'Title',
        field_area: 'Area',
        field_scope: 'Scope',
        field_workspace: 'Workspace path',
        field_workspace_hint: 'Required for workspace-scoped lessons.',
        field_environment: 'Environment',
        field_context: 'Context',
        field_signature: 'Error signature',
        field_signature_hint: 'Distinctive stable error code or phrase.',
        field_tools: 'Tools',
        field_tools_hint: 'Comma-separated tool names, such as pwsh, edit.',
        field_codes: 'Error codes',
        field_codes_hint: 'Comma-separated structured codes.',
        field_steps: 'Steps to reproduce',
        field_steps_hint: 'One action per line.',
        field_expected: 'Expected result',
        field_actual: 'Actual result',
        field_root_cause: 'Root cause',
        field_fix: 'Fix',
        field_fix_hint: 'One step per line.',
        field_failed: 'What did not work',
        field_failed_hint: 'One attempt per line.',
        field_next_time: 'Next time instead',
        field_next_time_hint: 'One instruction per line.',
        field_prevention: 'Prevention',
        field_prevention_hint: 'One check per line.',
        field_evidence: 'Evidence',
        field_evidence_hint: 'One observed result per line.',
        saved_created: 'Saved {id} as a pending candidate.',
        saved_updated: 'Updated {id}.',
        saved_revision: 'Saved {id} as a pending revision of {previous}.',
        duplicate_blocked: 'Nothing was saved; it matches existing {ids}. Edit the existing lesson or change the details.',
        incidents_title: 'Recent raw failures',
        incidents_subtitle: 'Read-only tail of incidents.jsonl. These are captured failures, not approved lessons.',
        incidents_empty_title: 'No incidents captured yet.',
        incidents_empty_text: 'When a tool call fails, its normalized signature appears here.',
        incidents_count: '{count} recent incidents',
        col_time: 'Time',
        col_tool: 'Tool',
        col_summary: 'Summary',
        col_call: 'Call ID',
        not_recorded: 'Not recorded',
        cleanup_title: 'Dated cleanup',
        cleanup_subtitle: 'Preview the cleanup plan first. Nothing changes until you explicitly apply it.',
        cleanup_thresholds_title: 'Active thresholds',
        cleanup_expire_threshold: 'Expire candidates after {days} days',
        cleanup_archive_threshold: 'Archive closed lessons after {days} days',
        cleanup_stale_threshold: 'Review stale verified lessons after {days} days',
        cleanup_action_expire: 'Retire candidates older than the expiry threshold',
        cleanup_action_archive: 'Archive closed lessons older than the archive threshold',
        cleanup_preview: 'Preview Cleanup',
        cleanup_previewing: 'Previewing…',
        cleanup_apply: 'Apply Cleanup',
        cleanup_applying: 'Applying…',
        cleanup_hint_apply: 'Run a preview first, then apply the selected actions.',
        cleanup_hint_none: 'No eligible lessons match the current thresholds.',
        cleanup_hint_no_actions: 'Select at least one cleanup action.',
        cleanup_hint_unselected: 'None of the eligible lessons match the selected actions.',
        cleanup_report_title: 'Cleanup report',
        cleanup_preview_feedback: 'Cleanup preview is ready. Nothing has changed yet.',
        cleanup_applied_feedback: 'Cleanup applied: {expired} expired, {archived} archived.',
        settings_title: 'Lessons settings',
        settings_subtitle: 'Changes are saved to this profile and apply to new tool calls immediately.',
        settings_group_behavior: 'Behavior',
        settings_group_recall: 'Recall limits',
        settings_group_checkpoints: 'Checkpoints',
        settings_group_cleanup: 'Cleanup thresholds',
        settings_group_tools: 'Excluded tools',
        settings_capture: 'Capture tool failures',
        settings_capture_hint: 'Record normalized failures from direct tool calls as incidents.',
        settings_recall: 'Recall approved lessons',
        settings_recall_hint: 'Attach matching approved lessons to failing tool results.',
        settings_checkpoint: 'Review checkpoints',
        settings_checkpoint_hint: 'Ask the agent to record a lesson when failures repeat.',
        settings_show_candidates: 'Include candidate lessons',
        settings_show_candidates_hint: 'Attach unapproved candidates too, marked as unverified hypotheses.',
        settings_max_recall_entries: 'Maximum lessons per failure',
        settings_max_recall_entries_hint: 'Integer, at least 1.',
        settings_max_recall_chars: 'Maximum guidance characters',
        settings_max_recall_chars_hint: 'Integer, at least 100.',
        settings_recall_actual_chars: 'Maximum failure text characters',
        settings_recall_actual_chars_hint: 'Integer, 0 or more. 0 omits captured failure text from recalls.',
        settings_checkpoint_min_occurrences: 'Failures before a checkpoint',
        settings_checkpoint_min_occurrences_hint: 'Integer, at least 1. With 1, an uncovered failure can trigger a checkpoint on its first attempt.',
        settings_checkpoint_window_days: 'Cross-session window (days)',
        settings_checkpoint_window_days_hint: 'Integer, at least 1.',
        settings_expire_candidate_days: 'Expire candidates after (days)',
        settings_expire_candidate_days_hint: 'Integer, 0 or more. Used only by manual cleanup.',
        settings_archive_closed_days: 'Archive closed lessons after (days)',
        settings_archive_closed_days_hint: 'Integer, 0 or more. Used only by manual cleanup.',
        settings_stale_verified_days: 'Report stale verified lessons after (days)',
        settings_stale_verified_days_hint: 'Integer, 0 or more. Review hint only; verified lessons are never retired automatically.',
        settings_exclude_tools: 'Excluded tool patterns',
        settings_exclude_tools_hint: 'One pattern per line or comma-separated. * is a wildcard. lessons_* tools are always excluded.',
        settings_data_dir_note: 'The data directory (dataDir) is a startup setting in the profile configuration and is not editable here.',
        settings_save: 'Save',
        settings_saving: 'Saving…',
        settings_reset: 'Reset to defaults',
        settings_resetting: 'Resetting…',
        settings_saved: 'Settings saved.',
        settings_reset_done: 'Overrides cleared; settings now use the profile defaults.',
        settings_unsaved: 'Unsaved changes',
        settings_up_to_date: 'All changes saved',
        settings_loading: 'Loading settings…',
        settings_unavailable: 'Lessons settings are not available in this profile.',
        settings_read_only: 'This profile does not accept settings writes.',
        settings_refused: 'DSH refused the change.',
        settings_failed: 'Could not save settings: {error}',
        settings_reset_failed: 'Could not reset settings: {error}',
        settings_invalid_int: 'Enter a whole number of at least {min}.',
        settings_change_rejected: 'The latest values were reloaded.',
      },
      zh: {
        panel: 'Lessons',
        page_title: 'Lessons',
        page_subtitle: '查看记录的工具失败与修复方法，检查捕获的原始事件，并清理已到期的历史记录。',
        refresh: '刷新',
        refreshing: '刷新中…',
        refreshed: '已刷新。',
        refresh_failed_after_change: '更改已保存，但刷新视图失败：{error}。请使用“刷新”重新加载。',
        discard_draft_confirm: '放弃未保存的经验草稿？',
        load_failed_title: '无法加载此视图。',
        load_failed_text: '请检查与 DSH 的连接，然后点击“刷新”。',
        feedback_dismiss: '关闭',
        loading_lessons: '正在加载经验…',
        loading_incidents: '正在加载事件…',
        loading_detail: '正在加载详情…',
        summary_pending: '待审核',
        summary_approved: '已批准',
        summary_verified: '已验证',
        summary_retired: '已停用',
        summary_recalls: '回忆次数',
        summary_recoveries: '恢复次数',
        summary_repeats: '回忆后重复失败',
        tab_lessons: '经验',
        tab_incidents: '事件',
        tab_cleanup: '清理',
        filter_all: '全部',
        filter_pending: '待审核',
        filter_approved: '已批准 / 已验证',
        filter_retired: '已停用',
        filter_status_label: '按状态筛选',
        filter_scope_label: '按范围筛选',
        scope_all: '全部范围',
        scope_global: '全局',
        scope_workspace: '工作区',
        scope_workspace_path: '工作区：{path}',
        search_label: '搜索经验',
        search_placeholder: '搜索经验',
        new_lesson: '新建经验',
        status_candidate: '待审核',
        status_verified: '已验证',
        status_retired: '已停用',
        status_superseded: '已被替代',
        status_revision_pending: '修订待审核',
        empty_list_title: '没有符合筛选条件的经验。',
        empty_list_text: '请尝试其他筛选条件，或记录一条新经验。',
        empty_list_all_title: '还没有记录任何经验。',
        empty_list_all_text: '可以在这里记录经验，或在工具失败后让 Agent 提议一条。',
        select_lesson_title: '选择一条经验',
        select_lesson_text: '从列表中选择一条经验，查看完整内容并执行审核操作。',
        updated_at: '更新于 {at}',
        untitled_lesson: '未命名经验',
        action_approve: '批准',
        action_approving: '批准中…',
        action_edit: '编辑',
        action_retire: '停用',
        action_retiring: '停用中…',
        action_cancel: '取消',
        action_confirm_approve: '确认批准',
        action_confirm_retire: '确认停用',
        approve_supersede_confirm: '批准 {id}？它将替代 {previous}。',
        retire_confirm: '停用 {id}？它将不再用于自动回忆，但历史记录仍会保留。',
        retire_reason_label: '原因（可选）',
        retire_reason_placeholder: '为什么要停用这条经验？',
        retire_reason_hint: '会作为证据备注保存；存储的停用原因仍为 manual。',
        closed_note: '这条经验已关闭，其历史记录仍然保留。',
        approve_feedback: '已批准 {id} — {title}。现在会用于自动回忆。',
        approve_superseded_feedback: '已批准 {id} — {title}，替代 {previous}。',
        retire_feedback: '已停用 {id} — {title}，历史记录已保留。',
        section_signature: '错误签名',
        section_root_cause: '根本原因',
        section_steps: '复现步骤',
        section_expected: '预期结果',
        section_actual: '实际结果',
        section_fix: '修复方法',
        section_failed: '无效尝试',
        section_next_time: '下次做法',
        section_prevention: '预防措施',
        section_evidence: '证据',
        section_supersedes: '拟替代条目',
        section_fingerprints: '事件指纹',
        section_stats: '回忆遥测',
        section_details: '元数据',
        meta_area: '领域',
        meta_scope: '范围',
        meta_tools: '工具',
        meta_codes: '错误码',
        meta_environment: '环境',
        meta_context: '上下文',
        meta_supersedes: '替代',
        meta_created: '创建时间',
        meta_updated: '更新时间',
        meta_verified: '验证时间',
        meta_retired: '停用时间',
        meta_retirement_reason: '停用原因',
        none_recorded: '未记录。',
        not_available: '—',
        stat_recalls: '回忆次数',
        stat_last_recall: '最近回忆',
        stat_repeats: '回忆后重复失败',
        stat_recoveries: '恢复次数',
        form_new_title: '新建经验',
        form_edit_title: '编辑 {id}',
        form_subtitle_new: '保存为待审核候选；批准后才会用于自动回忆。',
        form_subtitle_edit: '编辑已验证经验会创建一条待审核修订。',
        form_save: '保存经验',
        form_saving: '保存中…',
        field_title: '标题',
        field_area: '领域',
        field_scope: '范围',
        field_workspace: '工作区路径',
        field_workspace_hint: '工作区范围的经验必填。',
        field_environment: '环境',
        field_context: '上下文',
        field_signature: '错误签名',
        field_signature_hint: '独特且稳定的错误码或短语。',
        field_tools: '工具',
        field_tools_hint: '用逗号分隔工具名称，例如 pwsh, edit。',
        field_codes: '错误码',
        field_codes_hint: '用逗号分隔结构化错误码。',
        field_steps: '复现步骤',
        field_steps_hint: '每行一个操作。',
        field_expected: '预期结果',
        field_actual: '实际结果',
        field_root_cause: '根本原因',
        field_fix: '修复方法',
        field_fix_hint: '每行一个步骤。',
        field_failed: '无效尝试',
        field_failed_hint: '每行一个尝试。',
        field_next_time: '下次做法',
        field_next_time_hint: '每行一条指令。',
        field_prevention: '预防措施',
        field_prevention_hint: '每行一项检查。',
        field_evidence: '证据',
        field_evidence_hint: '每行一个观察到的结果。',
        saved_created: '已将 {id} 保存为待审核候选。',
        saved_updated: '已更新 {id}。',
        saved_revision: '已将 {id} 保存为 {previous} 的待审核修订。',
        duplicate_blocked: '未保存：与现有 {ids} 相似。请编辑已有经验，或修改内容后重试。',
        incidents_title: '最近的原始失败',
        incidents_subtitle: '只读查看 incidents.jsonl 的尾部记录。这些是捕获到的失败，并非已批准的经验。',
        incidents_empty_title: '尚未捕获任何事件。',
        incidents_empty_text: '当工具调用失败时，其规范化签名会显示在这里。',
        incidents_count: '最近 {count} 条事件',
        col_time: '时间',
        col_tool: '工具',
        col_summary: '摘要',
        col_call: '调用 ID',
        not_recorded: '未记录',
        cleanup_title: '到期清理',
        cleanup_subtitle: '请先预览清理计划。只有明确应用后才会发生更改。',
        cleanup_thresholds_title: '当前阈值',
        cleanup_expire_threshold: '候选超过 {days} 天后过期',
        cleanup_archive_threshold: '已关闭经验超过 {days} 天后归档',
        cleanup_stale_threshold: '已验证经验超过 {days} 天未回忆时提示复核',
        cleanup_action_expire: '停用超过过期阈值的候选',
        cleanup_action_archive: '归档超过归档阈值的已关闭经验',
        cleanup_preview: '预览清理',
        cleanup_previewing: '预览中…',
        cleanup_apply: '应用清理',
        cleanup_applying: '应用中…',
        cleanup_hint_apply: '请先预览，然后应用所选操作。',
        cleanup_hint_none: '当前阈值下没有符合条件的经验。',
        cleanup_hint_no_actions: '请至少选择一项清理操作。',
        cleanup_hint_unselected: '符合条件的经验均不属于当前所选操作。',
        cleanup_report_title: '清理报告',
        cleanup_preview_feedback: '清理预览已生成，尚未更改任何内容。',
        cleanup_applied_feedback: '清理已应用：过期 {expired} 条，归档 {archived} 条。',
        settings_title: 'Lessons 设置',
        settings_subtitle: '更改会保存到当前配置档案，并立即应用于之后的工具调用。',
        settings_group_behavior: '行为',
        settings_group_recall: '回忆上限',
        settings_group_checkpoints: '检查点',
        settings_group_cleanup: '清理阈值',
        settings_group_tools: '排除的工具',
        settings_capture: '捕获工具失败',
        settings_capture_hint: '将直接工具调用的规范化失败记录为事件。',
        settings_recall: '回忆已批准的经验',
        settings_recall_hint: '把匹配的已批准经验附加到失败的工具结果中。',
        settings_checkpoint: '复核检查点',
        settings_checkpoint_hint: '当失败重复出现时，提示 Agent 记录一条经验。',
        settings_show_candidates: '包含候选经验',
        settings_show_candidates_hint: '同时附加未批准的候选经验，并标注为未验证的假设。',
        settings_max_recall_entries: '每次失败附加的经验上限',
        settings_max_recall_entries_hint: '整数，至少为 1。',
        settings_max_recall_chars: '指导内容字符上限',
        settings_max_recall_chars_hint: '整数，至少为 100。',
        settings_recall_actual_chars: '失败文本字符上限',
        settings_recall_actual_chars_hint: '整数，0 或更大；为 0 时回忆不附带捕获的失败文本。',
        settings_checkpoint_min_occurrences: '触发检查点所需失败次数',
        settings_checkpoint_min_occurrences_hint: '整数，至少为 1；设为 1 时，未覆盖的失败在首次尝试后即可触发检查点。',
        settings_checkpoint_window_days: '跨会话窗口（天）',
        settings_checkpoint_window_days_hint: '整数，至少为 1。',
        settings_expire_candidate_days: '候选过期天数',
        settings_expire_candidate_days_hint: '整数，0 或更大；仅用于手动清理。',
        settings_archive_closed_days: '已关闭经验归档天数',
        settings_archive_closed_days_hint: '整数，0 或更大；仅用于手动清理。',
        settings_stale_verified_days: '已验证经验过期提示天数',
        settings_stale_verified_days_hint: '整数，0 或更大；仅用于复核提示，已验证经验不会被自动停用。',
        settings_exclude_tools: '排除的工具模式',
        settings_exclude_tools_hint: '每行一个模式，或用逗号分隔。* 为通配符。lessons_* 工具始终会被排除。',
        settings_data_dir_note: '数据目录（dataDir）是配置档案中的启动设置，不能在这里修改。',
        settings_save: '保存',
        settings_saving: '保存中…',
        settings_reset: '恢复默认值',
        settings_resetting: '重置中…',
        settings_saved: '设置已保存。',
        settings_reset_done: '已清除覆盖项，设置恢复为配置档案默认值。',
        settings_unsaved: '有未保存的更改',
        settings_up_to_date: '所有更改已保存',
        settings_loading: '正在加载设置…',
        settings_unavailable: '此配置档案中无法使用 Lessons 设置。',
        settings_read_only: '此配置档案不接受设置写入。',
        settings_refused: 'DSH 拒绝了此次更改。',
        settings_failed: '无法保存设置：{error}',
        settings_reset_failed: '无法重置设置：{error}',
        settings_invalid_int: '请输入不小于 {min} 的整数。',
        settings_change_rejected: '已重新加载最新值。',
      },
    }

    const CSS = `
.ls-page{box-sizing:border-box;height:100%;overflow:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5;}
.ls-shell{box-sizing:border-box;width:100%;max-width:1200px;margin:0 auto;padding:calc(var(--dsh-frame-top-clearance,0px) + 22px) 28px 48px;display:flex;flex-direction:column;gap:18px;}
.ls-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;}
.ls-title{margin:0;font-size:22px;line-height:1.25;font-weight:650;letter-spacing:-.01em;}
.ls-subtitle{margin:4px 0 0;max-width:76ch;color:var(--dsw-alias-label-secondary);font-size:13px;}
.ls-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;}
.ls-stat{min-width:0;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);}
.ls-stat-label{font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ls-stat-value{margin-top:2px;font-size:20px;line-height:1.3;font-weight:650;font-variant-numeric:tabular-nums;}
.ls-tabs{display:flex;gap:4px;border-bottom:1px solid var(--dsw-alias-border-l1);overflow-x:auto;}
.ls-tab{appearance:none;border:0;border-bottom:2px solid transparent;border-radius:8px 8px 0 0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;font-weight:500;line-height:20px;padding:8px 13px;margin-bottom:-1px;cursor:pointer;white-space:nowrap;}
.ls-tab:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);}
.ls-tab:disabled{opacity:.55;cursor:not-allowed;}
.ls-tab[aria-selected=true]{color:var(--dsw-alias-label-primary);border-bottom-color:var(--dsw-alias-brand-primary);font-weight:600;}
.ls-feedback{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);font-size:13px;}
.ls-feedback-success{border-color:var(--dsw-alias-state-success-primary);}
.ls-feedback-error{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);}
.ls-feedback-close{appearance:none;border:0;background:transparent;color:inherit;font:inherit;font-size:16px;line-height:1;padding:2px 4px;cursor:pointer;border-radius:6px;}
.ls-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:500;line-height:20px;padding:6px 12px;cursor:pointer;white-space:nowrap;}
.ls-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);}
.ls-btn:disabled{opacity:.45;cursor:not-allowed;}
.ls-btn-primary{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);}
.ls-btn-primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);opacity:.9;}
.ls-btn-danger{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);background:transparent;}
.ls-input,.ls-select,.ls-textarea{box-sizing:border-box;width:100%;min-width:0;padding:7px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5;}
.ls-input::placeholder,.ls-textarea::placeholder{color:var(--dsw-alias-label-secondary);opacity:.8;}
.ls-textarea{min-height:74px;resize:vertical;}
.ls-select{appearance:auto;}
.ls-search{flex:0 1 240px;min-width:150px;}
.ls-select-compact{width:auto;min-width:118px;}
.ls-page button:focus-visible,.ls-page input:focus-visible,.ls-page select:focus-visible,.ls-page textarea:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
.ls-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:10px;}
.ls-pills{display:flex;align-items:center;flex-wrap:wrap;gap:6px;}
.ls-pill{appearance:none;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;padding:4px 11px;cursor:pointer;white-space:nowrap;}
.ls-pill:hover:not(:disabled){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);}
.ls-pill:disabled{opacity:.55;cursor:not-allowed;}
.ls-pill[aria-pressed=true]{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:600;}
.ls-toolbar-spacer{flex:1 1 12px;}
.ls-split{display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:16px;align-items:start;}
.ls-lessons{display:flex;flex-direction:column;gap:12px;}
.ls-list-panel{display:flex;flex-direction:column;min-height:160px;max-height:calc(100vh - 330px);overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);}
.ls-list{display:flex;flex-direction:column;gap:4px;padding:6px;}
.ls-row{appearance:none;display:flex;flex-direction:column;gap:4px;width:100%;padding:9px 10px;border:1px solid transparent;border-radius:9px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;}
.ls-row:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);}
.ls-row:disabled{cursor:not-allowed;opacity:.65;}
.ls-row[aria-current=true]{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);}
.ls-row-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}
.ls-row-id{font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;color:var(--dsw-alias-label-secondary);}
.ls-row-title{font-size:13px;font-weight:600;line-height:1.4;overflow-wrap:anywhere;}
.ls-row-meta{display:flex;flex-wrap:wrap;gap:4px 10px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.45;overflow-wrap:anywhere;}
.ls-row-meta span,.ls-detail-meta span{min-width:0;overflow-wrap:anywhere;}
.ls-badge{display:inline-flex;align-items:center;border:1px solid currentColor;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:600;line-height:17px;white-space:nowrap;}
.ls-badge-candidate{color:var(--dsw-alias-state-warn-primary);}
.ls-badge-verified{color:var(--dsw-alias-state-success-primary);}
.ls-badge-closed{color:var(--dsw-alias-state-idle-primary);}
.ls-detail{min-width:0;padding:16px 18px 20px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);position:sticky;top:16px;}
.ls-detail-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid var(--dsw-alias-border-l1);}
.ls-detail-id{font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;color:var(--dsw-alias-label-secondary);}
.ls-detail-title{margin:3px 0 0;font-size:18px;line-height:1.35;font-weight:650;overflow-wrap:anywhere;}
.ls-detail-meta{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:7px;color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere;}
.ls-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;}
.ls-confirm{margin-top:12px;padding:11px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-2);display:flex;flex-direction:column;gap:8px;}
.ls-confirm-text{margin:0;font-size:13px;overflow-wrap:anywhere;}
.ls-confirm-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;}
.ls-section{margin-top:14px;}
.ls-section-title{margin:0 0 5px;font-size:11px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--dsw-alias-label-secondary);}
.ls-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;}
.ls-muted{color:var(--dsw-alias-label-secondary);}
.ls-items{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere;}
.ls-kv{display:grid;grid-template-columns:minmax(110px,150px) minmax(0,1fr);gap:5px 12px;margin:0;font-size:12px;}
.ls-kv dt{color:var(--dsw-alias-label-secondary);}
.ls-kv dd{margin:0;overflow-wrap:anywhere;}
.ls-chips{display:flex;flex-wrap:wrap;gap:5px;}
.ls-chip{padding:1px 7px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px;}
.ls-code{font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;word-break:break-word;}
.ls-code-block{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;}
.ls-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;min-height:180px;padding:30px 20px;text-align:center;color:var(--dsw-alias-label-secondary);}
.ls-empty-title{margin:0;font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary);}
.ls-empty-text{margin:0;max-width:48ch;font-size:12px;}
.ls-form{display:flex;flex-direction:column;gap:14px;}
.ls-form-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;}
.ls-form-title{margin:0;font-size:16px;font-weight:650;}
.ls-form-subtitle{margin:3px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);}
.ls-form-error{margin:0;padding:9px 11px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-error-primary);font-size:13px;overflow-wrap:anywhere;}
.ls-fieldset{border:0;padding:0;margin:0;min-width:0;display:flex;flex-direction:column;gap:14px;}
.ls-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 14px;}
.ls-field{display:flex;flex-direction:column;gap:4px;min-width:0;}
.ls-field-full{grid-column:1/-1;}
.ls-label{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);}
.ls-required{color:var(--dsw-alias-state-error-primary);margin-left:2px;}
.ls-hint{margin:0;font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary);}
.ls-table-wrap{overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);}
.ls-table{width:100%;border-collapse:collapse;font-size:12px;}
.ls-table th{position:sticky;top:0;z-index:1;padding:9px 12px;border-bottom:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:600;letter-spacing:.05em;text-align:left;text-transform:uppercase;white-space:nowrap;}
.ls-table td{padding:9px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);vertical-align:top;overflow-wrap:anywhere;}
.ls-table tr:last-child td{border-bottom:0;}
.ls-incidents{display:flex;flex-direction:column;gap:10px;}
.ls-incidents-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;}
.ls-panel-title{margin:0;font-size:15px;font-weight:650;}
.ls-incident-signature{display:block;min-width:260px;max-width:620px;white-space:pre-wrap;font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:1.5;}
.ls-incident-tool{font-weight:600;white-space:nowrap;}
.ls-mono{font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;}
.ls-cleanup{display:flex;flex-direction:column;gap:14px;}
.ls-panel{display:flex;flex-direction:column;gap:12px;padding:16px 18px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);}
.ls-panel-copy{display:flex;flex-direction:column;gap:4px;}
.ls-check{display:flex;align-items:flex-start;gap:8px;font-size:13px;cursor:pointer;}
.ls-check input{margin:3px 0 0;accent-color:var(--dsw-alias-brand-primary);}
.ls-report{margin:0;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);white-space:pre-wrap;overflow-wrap:anywhere;font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:1.65;}
.ls-settings{display:flex;flex-direction:column;gap:16px;max-width:860px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;}
.ls-settings-groups{display:flex;flex-direction:column;gap:14px;}
.ls-settings .ls-form-head{align-items:center;}
.ls-settings .ls-check-copy{display:flex;flex-direction:column;gap:2px;min-width:0;}
.ls-settings button:focus-visible,.ls-settings input:focus-visible,.ls-settings select:focus-visible,.ls-settings textarea:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
@media(max-width:920px){.ls-split{grid-template-columns:minmax(0,1fr);}.ls-list-panel{max-height:none;}.ls-detail{position:static;}}
@media(max-width:760px){.ls-shell{padding-left:16px;padding-right:16px;}.ls-form-grid{grid-template-columns:minmax(0,1fr);}.ls-kv{grid-template-columns:minmax(0,1fr);gap:1px;}.ls-kv dd{margin-bottom:6px;}}
`

    function describe(error) {
      return error && typeof error.message === 'string' ? error.message : String(error)
    }

    async function callRpc(action, args) {
      const response = await fetch(RPC_PATH, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...(args || {}) }),
      })
      let payload
      try {
        payload = await response.json()
      } catch {
        throw new Error(`Unexpected server response (${response.status}).`)
      }
      if (!response.ok || !payload || payload.ok !== true) {
        const message = payload && typeof payload.error === 'string' ? payload.error : `Request failed (${response.status}).`
        throw new Error(message)
      }
      return payload.result
    }

    function formatDate(value) {
      if (typeof value !== 'string' || !value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
    }

    function splitLines(value) {
      return String(value ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean)
    }

    function splitComma(value) {
      return String(value ?? '').split(',').map(item => item.trim()).filter(Boolean)
    }

    function joinLines(value) {
      return (Array.isArray(value) ? value : []).map(item => String(item ?? '').trim()).filter(Boolean).join('\n')
    }

    function joinEvidence(value) {
      return (Array.isArray(value) ? value : []).map(item => String(item?.note ?? '').trim()).filter(Boolean).join('\n')
    }

    function evidenceItems(entry) {
      return (Array.isArray(entry?.evidence) ? entry.evidence : [])
        .map(item => ({ note: item?.note ?? '', date: item?.date ?? null }))
        .filter(item => item.note)
    }

    function isRevision(entry) {
      return entry?.status === 'candidate' && Boolean(entry.supersedes)
    }

    function badgeTone(entry) {
      if (entry.status === 'verified') return 'verified'
      if (entry.status === 'candidate') return 'candidate'
      return 'closed'
    }

    function statusLabel(entry, t) {
      if (isRevision(entry)) return t('status_revision_pending')
      return t(`status_${entry.status}`)
    }

    function initialFormValues(entry) {
      return {
        title: entry?.title ?? '',
        area: entry?.area ?? '',
        scope: entry?.scope === 'workspace' ? 'workspace' : 'global',
        workspace: entry?.workspace ?? '',
        environment: entry?.environment ?? '',
        context: entry?.context ?? '',
        signature: entry?.signature ?? '',
        tools: Array.isArray(entry?.tools) ? entry.tools.join(', ') : '',
        codes: Array.isArray(entry?.codes) ? entry.codes.join(', ') : '',
        stepsToReproduce: joinLines(entry?.stepsToReproduce),
        expectedResult: entry?.expectedResult ?? '',
        actualResult: entry?.actualResult ?? '',
        rootCause: entry?.rootCause ?? '',
        fix: joinLines(entry?.fix),
        failedAttempts: joinLines(entry?.failedAttempts),
        nextTime: joinLines(entry?.nextTime),
        prevention: joinLines(entry?.prevention),
        evidence: joinEvidence(entry?.evidence),
      }
    }

    function formPayload(values) {
      const payload = {
        title: values.title.trim(),
        area: values.area.trim(),
        scope: values.scope,
        environment: values.environment.trim() || undefined,
        context: values.context.trim() || undefined,
        signature: values.signature.trim(),
        tools: splitComma(values.tools),
        codes: splitComma(values.codes),
        stepsToReproduce: splitLines(values.stepsToReproduce),
        expectedResult: values.expectedResult.trim(),
        actualResult: values.actualResult.trim(),
        rootCause: values.rootCause.trim(),
        fix: splitLines(values.fix),
        failedAttempts: splitLines(values.failedAttempts),
        nextTime: splitLines(values.nextTime),
        prevention: splitLines(values.prevention),
        evidence: splitLines(values.evidence),
      }
      if (values.scope === 'workspace') payload.workspace = values.workspace.trim()
      return payload
    }

    function LessonsIcon({ size }) {
      const edge = typeof size === 'number' && size > 0 ? size : 20
      return h('svg', {
        width: edge, height: edge, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false,
      },
        h('path', { d: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v16H6.5A1.5 1.5 0 0 0 5 20.5v-16Z' }),
        h('path', { d: 'M5 19a1.5 1.5 0 0 1 1.5-1.5H19' }),
        h('path', { d: 'M9 8.2l2 2 4-4' })
      )
    }

    function StatusBadge({ entry, t }) {
      return h('span', { className: `ls-badge ls-badge-${badgeTone(entry)}` }, statusLabel(entry, t))
    }

    function SummaryBar({ summary, t }) {
      const counts = summary?.counts ?? { approved: 0, verified: 0, candidate: 0, revision_pending: 0, retired: 0 }
      const stats = summary?.stats ?? { recalls: 0, postRecallFailures: 0, postRecallRecoveries: 0 }
      const cards = [
        ['pending', t('summary_pending'), counts.candidate + counts.revision_pending],
        ['approved', t('summary_approved'), counts.approved],
        ['verified', t('summary_verified'), counts.verified],
        ['retired', t('summary_retired'), counts.retired],
        ['recalls', t('summary_recalls'), stats.recalls],
        ['recoveries', t('summary_recoveries'), stats.postRecallRecoveries],
        ['repeats', t('summary_repeats'), stats.postRecallFailures],
      ]
      return h('div', { className: 'ls-summary' }, cards.map(([key, label, value]) => h('div', { className: 'ls-stat', key },
        h('div', { className: 'ls-stat-label', title: label }, label),
        h('div', { className: 'ls-stat-value' }, summary ? String(value) : '—')
      )))
    }

    function EmptyState({ title, text, children }) {
      return h('div', { className: 'ls-empty' },
        h('p', { className: 'ls-empty-title' }, title),
        text ? h('p', { className: 'ls-empty-text' }, text) : null,
        children ?? null
      )
    }

    function TextList({ items, ordered = false, t, renderItem }) {
      const values = Array.isArray(items) ? items : []
      if (values.length === 0) return h('p', { className: 'ls-text ls-muted' }, t('none_recorded'))
      return h(ordered ? 'ol' : 'ul', { className: 'ls-items' },
        values.map((item, index) => h('li', { key: index }, renderItem ? renderItem(item) : String(item)))
      )
    }

    function Chips({ values }) {
      if (!Array.isArray(values) || values.length === 0) return null
      return h('div', { className: 'ls-chips' }, values.map((value, index) => h('span', { className: 'ls-chip ls-code', key: index }, String(value))))
    }

    function LessonForm({ mode, entry, t, submitting, error, onSubmit, onCancel, onDirtyChange }) {
      const [values, setValues] = useState(() => initialFormValues(entry))
      const baseline = useRef(JSON.stringify(initialFormValues(entry)))
      const dirty = JSON.stringify(values) !== baseline.current
      useEffect(() => { if (typeof onDirtyChange === 'function') onDirtyChange(dirty) }, [dirty])
      const update = field => event => {
        const next = event.target.value
        setValues(previous => ({ ...previous, [field]: next }))
      }
      const field = ({ name, label, hint, required = false, textarea = false, rows = 3, placeholder, full = false, options }) => {
        const id = `ls-field-${name}`
        const control = options
          ? h('select', { id, className: 'ls-select', value: values[name], onChange: update(name), required, disabled: submitting },
            options.map(option => h('option', { key: option.value, value: option.value }, option.label)))
          : textarea
            ? h('textarea', { id, className: 'ls-textarea', rows, value: values[name], onChange: update(name), required, placeholder, disabled: submitting })
            : h('input', { id, className: 'ls-input', type: 'text', value: values[name], onChange: update(name), required, placeholder, disabled: submitting })
        return h('div', { className: `ls-field${full ? ' ls-field-full' : ''}`, key: name },
          h('label', { className: 'ls-label', htmlFor: id }, label, required ? h('span', { className: 'ls-required', 'aria-hidden': true }, '*') : null),
          control,
          hint ? h('p', { className: 'ls-hint' }, hint) : null)
      }
      const submit = event => {
        event.preventDefault()
        onSubmit(formPayload(values))
      }
      return h('form', { className: 'ls-detail ls-form', onSubmit: submit, noValidate: false },
        h('div', { className: 'ls-form-head' },
          h('div', null,
            h('h2', { className: 'ls-form-title' }, mode === 'edit' ? t('form_edit_title', { id: entry?.id ?? '' }) : t('form_new_title')),
            h('p', { className: 'ls-form-subtitle' }, mode === 'edit' ? t('form_subtitle_edit') : t('form_subtitle_new'))),
          h('button', { type: 'button', className: 'ls-btn', onClick: onCancel, disabled: submitting }, t('action_cancel'))),
        error ? h('p', { className: 'ls-form-error', role: 'alert' }, error) : null,
        h('fieldset', { className: 'ls-fieldset', disabled: submitting },
          h('div', { className: 'ls-form-grid' },
            field({ name: 'title', label: t('field_title'), required: true, full: true }),
            field({ name: 'area', label: t('field_area'), required: true }),
            field({ name: 'scope', label: t('field_scope'), required: true, options: [
              { value: 'global', label: t('scope_global') },
              { value: 'workspace', label: t('scope_workspace') },
            ] }),
            values.scope === 'workspace' ? field({ name: 'workspace', label: t('field_workspace'), hint: t('field_workspace_hint'), required: true, full: true }) : null,
            field({ name: 'signature', label: t('field_signature'), hint: t('field_signature_hint'), required: true, full: true }),
            field({ name: 'stepsToReproduce', label: t('field_steps'), hint: t('field_steps_hint'), required: true, textarea: true, rows: 3, full: true }),
            field({ name: 'expectedResult', label: t('field_expected'), required: true, textarea: true, rows: 2, full: true }),
            field({ name: 'actualResult', label: t('field_actual'), required: true, textarea: true, rows: 2, full: true }),
            field({ name: 'rootCause', label: t('field_root_cause'), required: true, textarea: true, rows: 2, full: true }),
            field({ name: 'fix', label: t('field_fix'), hint: t('field_fix_hint'), required: true, textarea: true, rows: 3, full: true }),
            field({ name: 'nextTime', label: t('field_next_time'), hint: t('field_next_time_hint'), required: true, textarea: true, rows: 3, full: true }),
            field({ name: 'evidence', label: t('field_evidence'), hint: t('field_evidence_hint'), required: true, textarea: true, rows: 3, full: true }),
            field({ name: 'tools', label: t('field_tools'), hint: t('field_tools_hint') }),
            field({ name: 'codes', label: t('field_codes'), hint: t('field_codes_hint') }),
            field({ name: 'environment', label: t('field_environment') }),
            field({ name: 'context', label: t('field_context') }),
            field({ name: 'failedAttempts', label: t('field_failed'), hint: t('field_failed_hint'), textarea: true, rows: 2, full: true }),
            field({ name: 'prevention', label: t('field_prevention'), hint: t('field_prevention_hint'), textarea: true, rows: 2, full: true })
          ),
          h('div', { className: 'ls-actions' },
            h('button', { type: 'submit', className: 'ls-btn ls-btn-primary', disabled: submitting }, submitting ? t('form_saving') : t('form_save')),
            h('button', { type: 'button', className: 'ls-btn', onClick: onCancel, disabled: submitting }, t('action_cancel'))))
      )
    }

    function LessonDetail({ entry, t, busyKey, confirmAction, retireReason, setRetireReason, onApprove, onRequestRetire, onConfirmApprove, onConfirmRetire, onCancelConfirm, onEdit }) {
      const isClosed = entry.status === 'retired' || entry.status === 'superseded'
      const isBusy = busyKey !== null
      const evidence = evidenceItems(entry)
      const fingerprints = Array.isArray(entry.fingerprints) ? entry.fingerprints : []
      const scopeText = entry.scope === 'workspace' ? t('scope_workspace_path', { path: entry.workspace || t('not_recorded') }) : t('scope_global')
      const metaFacts = [
        [t('meta_area'), entry.area || t('not_available')],
        [t('meta_scope'), scopeText],
        [t('meta_supersedes'), entry.supersedes || t('not_available')],
        [t('meta_created'), formatDate(entry.createdAt)],
        [t('meta_updated'), formatDate(entry.updatedAt)],
        [t('meta_verified'), entry.verifiedAt ? formatDate(entry.verifiedAt) : t('not_available')],
        [t('meta_retired'), entry.retiredAt ? formatDate(entry.retiredAt) : t('not_available')],
      ]
      if (entry.retiredReason) metaFacts.push([t('meta_retirement_reason'), entry.retiredReason])
      if (entry.environment) metaFacts.push([t('meta_environment'), entry.environment])
      if (entry.context) metaFacts.push([t('meta_context'), entry.context])
      const section = (key, title, body) => h('div', { className: 'ls-section', key },
        h('h3', { className: 'ls-section-title' }, title), body)
      const confirmBlock = confirmAction && confirmAction.id === entry.id
        ? confirmAction.kind === 'approve'
          ? h('div', { className: 'ls-confirm' },
            h('p', { className: 'ls-confirm-text' }, t('approve_supersede_confirm', { id: entry.id, previous: confirmAction.supersedes })),
            h('div', { className: 'ls-confirm-row' },
              h('button', { type: 'button', className: 'ls-btn ls-btn-primary', onClick: onConfirmApprove, disabled: isBusy }, busyKey === 'approve' ? t('action_approving') : t('action_confirm_approve')),
              h('button', { type: 'button', className: 'ls-btn', onClick: onCancelConfirm, disabled: isBusy }, t('action_cancel'))))
          : h('div', { className: 'ls-confirm' },
            h('p', { className: 'ls-confirm-text' }, t('retire_confirm', { id: entry.id })),
            h('div', { className: 'ls-field' },
              h('label', { className: 'ls-label', htmlFor: 'ls-retire-reason' }, t('retire_reason_label')),
              h('input', { id: 'ls-retire-reason', className: 'ls-input', type: 'text', value: retireReason, placeholder: t('retire_reason_placeholder'), onChange: event => setRetireReason(event.target.value), disabled: isBusy }),
              h('p', { className: 'ls-hint' }, t('retire_reason_hint'))),
            h('div', { className: 'ls-confirm-row' },
              h('button', { type: 'button', className: 'ls-btn ls-btn-danger', onClick: onConfirmRetire, disabled: isBusy }, busyKey === 'retire' ? t('action_retiring') : t('action_confirm_retire')),
              h('button', { type: 'button', className: 'ls-btn', onClick: onCancelConfirm, disabled: isBusy }, t('action_cancel'))))
        : null
      return h('section', { className: 'ls-detail', 'aria-label': `${entry.id} ${entry.title}` },
        h('div', { className: 'ls-detail-head' },
          h('div', { style: { minWidth: 0 } },
            h('div', { className: 'ls-detail-id' }, entry.id),
            h('h2', { className: 'ls-detail-title' }, entry.title || t('untitled_lesson')),
            h('div', { className: 'ls-detail-meta' },
              h(StatusBadge, { entry, t }),
              h('span', null, scopeText),
              h('span', null, t('updated_at', { at: formatDate(entry.updatedAt) })))),
          h('div', { className: 'ls-actions' },
            entry.status === 'candidate' ? h('button', { type: 'button', className: 'ls-btn ls-btn-primary', onClick: () => onApprove(entry), disabled: isBusy }, busyKey === 'approve' ? t('action_approving') : t('action_approve')) : null,
            !isClosed ? h('button', { type: 'button', className: 'ls-btn', onClick: () => onEdit(entry), disabled: isBusy }, t('action_edit')) : null,
            !isClosed ? h('button', { type: 'button', className: 'ls-btn ls-btn-danger', onClick: () => onRequestRetire(entry), disabled: isBusy }, t('action_retire')) : null)),
        confirmBlock,
        isClosed ? h('p', { className: 'ls-hint', style: { marginTop: '10px' } }, t('closed_note')) : null,
        section('signature', t('section_signature'), h('p', { className: 'ls-text ls-code' }, entry.signature || t('not_available'))),
        section('root-cause', t('section_root_cause'), h('p', { className: 'ls-text' }, entry.rootCause || t('none_recorded'))),
        entry.stepsToReproduce?.length ? section('steps', t('section_steps'), h(TextList, { items: entry.stepsToReproduce, ordered: true, t })) : null,
        entry.expectedResult ? section('expected', t('section_expected'), h('p', { className: 'ls-text' }, entry.expectedResult)) : null,
        entry.actualResult ? section('actual', t('section_actual'), h('p', { className: 'ls-text' }, entry.actualResult)) : null,
        section('fix', t('section_fix'), h(TextList, { items: entry.fix, ordered: true, t })),
        section('failed', t('section_failed'), h(TextList, { items: entry.failedAttempts, t })),
        section('next-time', t('section_next_time'), h(TextList, { items: entry.nextTime, t })),
        section('prevention', t('section_prevention'), h(TextList, { items: entry.prevention, t })),
        section('evidence', t('section_evidence'), h(TextList, {
          items: evidence, t, renderItem: item => item.date ? `${item.note} (${formatDate(item.date)})` : item.note,
        })),
        entry.supersedes ? section('supersedes', t('section_supersedes'), h('p', { className: 'ls-text ls-mono' }, entry.supersedes)) : null,
        section('details', t('section_details'), h('div', null,
          h('dl', { className: 'ls-kv' },
            metaFacts.map(([label, value], index) => h(React.Fragment, { key: index }, h('dt', null, label), h('dd', null, value))),
            entry.tools?.length ? h(React.Fragment, null, h('dt', null, t('meta_tools')), h('dd', null, h(Chips, { values: entry.tools }))) : null,
            entry.codes?.length ? h(React.Fragment, null, h('dt', null, t('meta_codes')), h('dd', null, h(Chips, { values: entry.codes }))) : null),
          fingerprints.length > 0 ? h('div', { className: 'ls-section' },
            h('h3', { className: 'ls-section-title' }, t('section_fingerprints')),
            fingerprints.map((fp, index) => h('p', { className: 'ls-text ls-code', key: index }, fp))) : null,
          entry.stats ? h('div', { className: 'ls-section' },
            h('h3', { className: 'ls-section-title' }, t('section_stats')),
            h('dl', { className: 'ls-kv' },
              h('dt', null, t('stat_recalls')), h('dd', null, String(entry.stats.matches ?? 0)),
              h('dt', null, t('stat_last_recall')), h('dd', null, entry.stats.lastMatchedAt ? formatDate(entry.stats.lastMatchedAt) : t('not_available')),
              h('dt', null, t('stat_repeats')), h('dd', null, String(entry.stats.postRecallFailures ?? 0)),
              h('dt', null, t('stat_recoveries')), h('dd', null, String(entry.stats.postRecallRecoveries ?? 0)))) : null
        ))
      )
    }

    const SETTINGS_BOOLEANS = [
      ['capture', 'settings_capture', 'settings_capture_hint'],
      ['recall', 'settings_recall', 'settings_recall_hint'],
      ['checkpoint', 'settings_checkpoint', 'settings_checkpoint_hint'],
      ['showCandidates', 'settings_show_candidates', 'settings_show_candidates_hint'],
    ]
    const SETTINGS_NUMBERS = [
      { key: 'maxRecallEntries', min: 1, label: 'settings_max_recall_entries', hint: 'settings_max_recall_entries_hint' },
      { key: 'maxRecallChars', min: 100, label: 'settings_max_recall_chars', hint: 'settings_max_recall_chars_hint' },
      { key: 'recallMaxActualChars', min: 0, label: 'settings_recall_actual_chars', hint: 'settings_recall_actual_chars_hint' },
      { key: 'checkpointMinOccurrences', min: 1, label: 'settings_checkpoint_min_occurrences', hint: 'settings_checkpoint_min_occurrences_hint' },
      { key: 'checkpointWindowDays', min: 1, label: 'settings_checkpoint_window_days', hint: 'settings_checkpoint_window_days_hint' },
      { key: 'expireCandidateDays', min: 0, label: 'settings_expire_candidate_days', hint: 'settings_expire_candidate_days_hint' },
      { key: 'archiveClosedDays', min: 0, label: 'settings_archive_closed_days', hint: 'settings_archive_closed_days_hint' },
      { key: 'staleVerifiedDays', min: 0, label: 'settings_stale_verified_days', hint: 'settings_stale_verified_days_hint' },
    ]
    const SETTINGS_GROUPS = [
      { title: 'settings_group_behavior', booleans: ['capture', 'recall', 'checkpoint', 'showCandidates'] },
      { title: 'settings_group_recall', numbers: ['maxRecallEntries', 'maxRecallChars', 'recallMaxActualChars'] },
      { title: 'settings_group_checkpoints', numbers: ['checkpointMinOccurrences', 'checkpointWindowDays'] },
      { title: 'settings_group_cleanup', numbers: ['expireCandidateDays', 'archiveClosedDays', 'staleVerifiedDays'] },
      { title: 'settings_group_tools', tools: true },
    ]

    function settingsDraft(value) {
      const source = value && typeof value === 'object' ? value : {}
      const draft = {}
      for (const [key] of SETTINGS_BOOLEANS) draft[key] = source[key] === true
      for (const field of SETTINGS_NUMBERS) draft[field.key] = source[field.key] === undefined ? '' : String(source[field.key])
      draft.excludeTools = Array.isArray(source.excludeTools) ? source.excludeTools.join('\n') : ''
      return draft
    }

    function settingsToolList(text) {
      const seen = new Set()
      const tools = []
      for (const raw of String(text ?? '').split(/[\n,]/)) {
        const name = raw.trim()
        if (!name || seen.has(name)) continue
        seen.add(name)
        tools.push(name)
      }
      return tools
    }

    function settingsChanges(draft, value) {
      const source = value && typeof value === 'object' ? value : {}
      const ops = []
      let invalid = null
      for (const [key] of SETTINGS_BOOLEANS) {
        if (Boolean(draft[key]) !== Boolean(source[key])) ops.push({ op: 'set', path: [key], value: Boolean(draft[key]) })
      }
      for (const field of SETTINGS_NUMBERS) {
        const raw = String(draft[field.key] ?? '').trim()
        const number = raw === '' ? NaN : Number(raw)
        if (!Number.isInteger(number) || number < field.min) {
          if (String(source[field.key] ?? '') !== raw) invalid = field
          continue
        }
        if (number !== source[field.key]) ops.push({ op: 'set', path: [field.key], value: number })
      }
      const tools = settingsToolList(draft.excludeTools)
      const currentTools = Array.isArray(source.excludeTools) ? source.excludeTools : []
      if (tools.length !== currentTools.length || tools.some((name, index) => name !== currentTools[index])) {
        ops.push({ op: 'set', path: ['excludeTools'], value: tools })
      }
      return { ops, invalid }
    }

    function LessonsSettings(props) {
      const fallbackT = (key, params) => params ? Object.entries(params).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), key) : key
      const t = typeof props?.t === 'function' ? props.t : fallbackT
      const form = props.form
      const idPrefix = useRef(`ls-set-${Math.random().toString(36).slice(2, 10)}`).current
      const [snapshot, setSnapshot] = useState(() => form.getSnapshot())
      const [draft, setDraft] = useState(() => settingsDraft(snapshot.value))
      const [seeded, setSeeded] = useState(snapshot.revision)
      const [busy, setBusy] = useState(null)
      const [feedback, setFeedback] = useState(null)

      useEffect(() => form.subscribe(() => setSnapshot(form.getSnapshot())), [form])

      useEffect(() => {
        if (snapshot.status !== 'ready' || snapshot.revision === seeded) return
        setDraft(settingsDraft(snapshot.value))
        setSeeded(snapshot.revision)
      }, [snapshot, seeded])

      const ready = snapshot.status === 'ready'
      const writable = ready && snapshot.writable !== false
      const { ops, invalid } = ready ? settingsChanges(draft, snapshot.value) : { ops: [], invalid: null }
      const dirty = ready && (invalid !== null || ops.length > 0)
      const canReset = ready && writable && snapshot.user !== null && typeof snapshot.user === 'object'
        && !Array.isArray(snapshot.user) && Object.keys(snapshot.user).length > 0

      const update = (key, value) => setDraft(previous => ({ ...previous, [key]: value }))
      const adopt = next => {
        setSnapshot(next)
        setDraft(settingsDraft(next.value))
        setSeeded(next.revision)
      }

      async function save() {
        if (!writable || busy !== null) return
        if (invalid) {
          setFeedback({ kind: 'error', text: t('settings_invalid_int', { min: invalid.min }) })
          return
        }
        if (ops.length === 0) {
          setFeedback({ kind: 'success', text: t('settings_up_to_date') })
          return
        }
        setBusy('save')
        setFeedback(null)
        try {
          const accepted = await form.mutate(ops, snapshot.revision)
          adopt(form.getSnapshot())
          setFeedback(accepted
            ? { kind: 'success', text: t('settings_saved') }
            : { kind: 'error', text: `${t('settings_refused')} ${t('settings_change_rejected')}` })
        } catch (error) {
          setFeedback({ kind: 'error', text: t('settings_failed', { error: describe(error) }) })
        } finally {
          setBusy(null)
        }
      }

      async function reset() {
        if (!canReset || busy !== null) return
        const keys = Object.keys(snapshot.user)
        setBusy('reset')
        setFeedback(null)
        try {
          const accepted = await form.mutate(keys.map(key => ({ op: 'unset', path: [key] })), snapshot.revision)
          adopt(form.getSnapshot())
          setFeedback(accepted
            ? { kind: 'success', text: t('settings_reset_done') }
            : { kind: 'error', text: `${t('settings_refused')} ${t('settings_change_rejected')}` })
        } catch (error) {
          setFeedback({ kind: 'error', text: t('settings_reset_failed', { error: describe(error) }) })
        } finally {
          setBusy(null)
        }
      }

      const renderBoolean = key => {
        const spec = SETTINGS_BOOLEANS.find(item => item[0] === key)
        return h('label', { key, className: 'ls-check ls-field-full' },
          h('input', {
            type: 'checkbox', checked: Boolean(draft[key]), disabled: !writable || busy !== null,
            onChange: event => update(key, event.target.checked),
          }),
          h('span', { className: 'ls-check-copy' },
            h('span', { className: 'ls-label' }, t(spec[1])),
            h('span', { className: 'ls-hint' }, t(spec[2]))))
      }
      const renderNumber = field => h('div', { key: field.key, className: 'ls-field' },
        h('label', { className: 'ls-label', htmlFor: `${idPrefix}-${field.key}` }, t(field.label)),
        h('input', {
          id: `${idPrefix}-${field.key}`, className: 'ls-input', type: 'number', min: field.min, step: 1,
          value: draft[field.key], disabled: !writable || busy !== null,
          onChange: event => update(field.key, event.target.value),
        }),
        h('p', { className: 'ls-hint' }, t(field.hint)))
      const renderTools = () => h('div', { key: 'excludeTools', className: 'ls-field ls-field-full' },
        h('label', { className: 'ls-label', htmlFor: `${idPrefix}-excludeTools` }, t('settings_exclude_tools')),
        h('textarea', {
          id: `${idPrefix}-excludeTools`, className: 'ls-textarea', rows: 3,
          value: draft.excludeTools, disabled: !writable || busy !== null,
          onChange: event => update('excludeTools', event.target.value),
        }),
        h('p', { className: 'ls-hint' }, t('settings_exclude_tools_hint')))

      const groups = SETTINGS_GROUPS.map(group => h('div', { key: group.title, className: 'ls-panel' },
        h('h3', { className: 'ls-panel-title' }, t(group.title)),
        h('div', { className: 'ls-form-grid' },
          ...(group.booleans ?? []).map(renderBoolean),
          ...(group.numbers ?? []).map(key => renderNumber(SETTINGS_NUMBERS.find(item => item.key === key))),
          ...(group.tools ? [renderTools()] : []))))

      return h('div', { className: 'ls-settings' },
        h('style', null, CSS),
        h('div', { className: 'ls-form-head' },
          h('div', null,
            h('h2', { className: 'ls-form-title' }, t('settings_title')),
            h('p', { className: 'ls-form-subtitle' }, t('settings_subtitle'))),
          h('div', { className: 'ls-actions' },
            h('button', { type: 'button', className: 'ls-btn', onClick: () => void reset(), disabled: !canReset || busy !== null },
              busy === 'reset' ? t('settings_resetting') : t('settings_reset')),
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', onClick: () => void save(), disabled: !writable || !dirty || busy !== null },
              busy === 'save' ? t('settings_saving') : t('settings_save')))),
        h('p', { className: 'ls-hint', role: 'status' },
          !ready ? '' : !writable ? t('settings_read_only') : dirty ? t('settings_unsaved') : t('settings_up_to_date')),
        feedback ? h('div', { className: `ls-feedback ls-feedback-${feedback.kind}`, role: feedback.kind === 'error' ? 'alert' : 'status' },
          h('span', null, feedback.text),
          h('button', { type: 'button', className: 'ls-feedback-close', 'aria-label': t('feedback_dismiss'), onClick: () => setFeedback(null) }, '×')) : null,
        !ready
          ? h('p', { className: 'ls-muted' }, t(snapshot.status === 'loading' ? 'settings_loading' : 'settings_unavailable'))
          : h('div', { className: 'ls-settings-groups' }, groups,
            h('p', { className: 'ls-hint' }, t('settings_data_dir_note')))
      )
    }

    function LessonsPage(props) {
      const fallbackT = (key, params) => params ? Object.entries(params).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), key) : key
      const t = typeof props?.t === 'function' ? props.t : fallbackT

      const [tab, setTab] = useState('lessons')
      const [summary, setSummary] = useState(null)
      const [entries, setEntries] = useState([])
      const [listState, setListState] = useState('loading')
      const [filters, setFilters] = useState({ status: 'all', scope: 'all', query: '' })
      const [selectedId, setSelectedId] = useState(null)
      const [detail, setDetail] = useState(null)
      const [detailState, setDetailState] = useState('idle')
      const [form, setForm] = useState(null)
      const [formDirty, setFormDirty] = useState(false)
      const [formError, setFormError] = useState(null)
      const [busyKey, setBusyKey] = useState(null)
      const [feedback, setFeedback] = useState(null)
      const [confirmAction, setConfirmAction] = useState(null)
      const [retireReason, setRetireReason] = useState('')
      const [incidents, setIncidents] = useState([])
      const [incidentsState, setIncidentsState] = useState('idle')
      const [incidentsTick, setIncidentsTick] = useState(0)
      const [cleanupReport, setCleanupReport] = useState(null)
      const [cleanupPlan, setCleanupPlan] = useState(null)
      const [cleanupActions, setCleanupActions] = useState({ expireCandidates: true, archive: true })
      const detailToken = useRef(0)
      const selectedIdRef = useRef(null)

      const notify = (kind, text) => setFeedback({ kind, text })
      const isBusy = busyKey !== null

      function setSelection(id) {
        selectedIdRef.current = id
        setSelectedId(id)
      }

      function confirmDiscardDraft() {
        if (!form || !formDirty) return true
        return typeof globalThis.confirm === 'function' ? globalThis.confirm(t('discard_draft_confirm')) : true
      }

      function changeTab(next) {
        if (next === tab) return true
        if (!confirmDiscardDraft()) return false
        setForm(null)
        setFormDirty(false)
        setFormError(null)
        setTab(next)
        return true
      }

      useEffect(() => {
        let alive = true
        callRpc('summary').then(value => {
          if (alive) setSummary(value)
        }).catch(error => {
          if (alive) setFeedback({ kind: 'error', text: describe(error) })
        })
        return () => { alive = false }
      }, [])

      useEffect(() => {
        let alive = true
        setListState('loading')
        const timer = setTimeout(() => {
          callRpc('list', { status: filters.status, scope: filters.scope, query: filters.query }).then(value => {
            if (!alive) return
            setEntries(Array.isArray(value) ? value : [])
            setListState('ready')
          }).catch(error => {
            if (!alive) return
            setListState('error')
            setFeedback({ kind: 'error', text: describe(error) })
          })
        }, filters.query ? 180 : 0)
        return () => { alive = false; clearTimeout(timer) }
      }, [filters.status, filters.scope, filters.query])

      useEffect(() => {
        if (tab !== 'incidents') return undefined
        let alive = true
        setIncidentsState('loading')
        callRpc('incidents', { limit: 100 }).then(value => {
          if (!alive) return
          setIncidents(Array.isArray(value) ? value : [])
          setIncidentsState('ready')
        }).catch(error => {
          if (!alive) return
          setIncidentsState('error')
          setFeedback({ kind: 'error', text: describe(error) })
        })
        return () => { alive = false }
      }, [tab, incidentsTick])

      async function reloadData(preferredId) {
        const [nextSummary, nextList] = await Promise.all([
          callRpc('summary'),
          callRpc('list', { status: filters.status, scope: filters.scope, query: filters.query }),
        ])
        setSummary(nextSummary)
        setEntries(Array.isArray(nextList) ? nextList : [])
        setListState('ready')
        if (!preferredId || selectedIdRef.current !== preferredId) return
        const token = ++detailToken.current
        const entry = await callRpc('get', { id: preferredId })
        if (token !== detailToken.current || selectedIdRef.current !== preferredId) return
        setDetail(entry)
        setDetailState('ready')
      }

      async function reloadAfterChange(preferredId) {
        try {
          await reloadData(preferredId)
          return null
        } catch (error) {
          return describe(error)
        }
      }

      function finishWithSuccess(text, refreshError) {
        notify('success', refreshError ? `${text} ${t('refresh_failed_after_change', { error: refreshError })}` : text)
      }

      async function selectEntry(id) {
        if (!confirmDiscardDraft()) return
        const token = ++detailToken.current
        setSelection(id)
        setForm(null)
        setFormDirty(false)
        setFormError(null)
        setConfirmAction(null)
        setRetireReason('')
        setDetail(null)
        setDetailState('loading')
        try {
          const entry = await callRpc('get', { id })
          if (token !== detailToken.current || selectedIdRef.current !== id) return
          setDetail(entry)
          setDetailState('ready')
        } catch (error) {
          if (token !== detailToken.current || selectedIdRef.current !== id) return
          setDetailState('error')
          setFeedback({ kind: 'error', text: describe(error) })
        }
      }

      async function refreshCurrent() {
        const targetId = selectedIdRef.current
        setBusyKey('refresh')
        try {
          const [nextSummary, nextList] = await Promise.all([
            callRpc('summary'),
            callRpc('list', { status: filters.status, scope: filters.scope, query: filters.query }),
          ])
          setSummary(nextSummary)
          setEntries(Array.isArray(nextList) ? nextList : [])
          setListState('ready')
          if (tab === 'incidents') {
            const nextIncidents = await callRpc('incidents', { limit: 100 })
            setIncidents(Array.isArray(nextIncidents) ? nextIncidents : [])
            setIncidentsState('ready')
          }
          if (targetId && selectedIdRef.current === targetId) {
            const token = ++detailToken.current
            const entry = await callRpc('get', { id: targetId })
            if (token === detailToken.current && selectedIdRef.current === targetId) {
              setDetail(entry)
              setDetailState('ready')
            }
          }
          notify('success', t('refreshed'))
        } catch (error) {
          notify('error', describe(error))
        } finally {
          setBusyKey(null)
        }
      }

      async function performApprove(id) {
        setBusyKey('approve')
        try {
          const updated = await callRpc('approve', { id })
          const text = updated.supersedes
            ? t('approve_superseded_feedback', { id: updated.id, title: updated.title, previous: updated.supersedes })
            : t('approve_feedback', { id: updated.id, title: updated.title })
          const refreshError = await reloadAfterChange(updated.id)
          finishWithSuccess(text, refreshError)
        } catch (error) {
          notify('error', describe(error))
        } finally {
          setBusyKey(null)
          setConfirmAction(null)
        }
      }

      function requestApprove(entry) {
        if (entry.supersedes) {
          setConfirmAction({ kind: 'approve', id: entry.id, supersedes: entry.supersedes })
          setRetireReason('')
        } else {
          setConfirmAction(null)
          void performApprove(entry.id)
        }
      }

      function requestRetire(entry) {
        setConfirmAction({ kind: 'retire', id: entry.id })
        setRetireReason('')
      }

      async function performRetire() {
        if (!confirmAction) return
        const id = confirmAction.id
        setBusyKey('retire')
        try {
          const reason = retireReason.trim()
          const updated = await callRpc('retire', reason ? { id, reason } : { id })
          const text = t('retire_feedback', { id: updated.id, title: updated.title })
          const refreshError = await reloadAfterChange(updated.id)
          finishWithSuccess(text, refreshError)
        } catch (error) {
          notify('error', describe(error))
        } finally {
          setBusyKey(null)
          setConfirmAction(null)
          setRetireReason('')
        }
      }

      function startNew() {
        if (!confirmDiscardDraft()) return
        setForm({ mode: 'create' })
        setFormDirty(false)
        setFormError(null)
        setConfirmAction(null)
        setRetireReason('')
      }

      function startEdit(entry) {
        if (!confirmDiscardDraft()) return
        setForm({ mode: 'edit', id: entry.id })
        setFormDirty(false)
        setFormError(null)
        setConfirmAction(null)
        setRetireReason('')
      }

      async function saveLesson(payload) {
        if (!form) return
        setBusyKey('save')
        setFormError(null)
        try {
          const outcome = form.mode === 'edit'
            ? await callRpc('update', { id: form.id, entry: payload })
            : await callRpc('record', { entry: payload })
          if (outcome?.action === 'blocked_duplicate') {
            const ids = (Array.isArray(outcome.candidates) ? outcome.candidates : []).map(candidate => candidate.id).join(', ')
            const text = t('duplicate_blocked', { ids: ids || t('not_available') })
            setFormError(text)
            notify('error', text)
            return
          }
          const savedId = outcome?.entry?.id ?? form.id
          setForm(null)
          setFormDirty(false)
          setFormError(null)
          if (savedId) setSelection(savedId)
          const text = outcome?.action === 'revision_pending'
            ? t('saved_revision', { id: savedId, previous: outcome.entry?.supersedes ?? '' })
            : outcome?.action === 'updated'
              ? t('saved_updated', { id: savedId })
              : t('saved_created', { id: savedId })
          const refreshError = await reloadAfterChange(savedId)
          finishWithSuccess(text, refreshError)
        } catch (error) {
          const text = describe(error)
          setFormError(text)
          notify('error', text)
        } finally {
          setBusyKey(null)
        }
      }

      async function previewCleanup() {
        setBusyKey('cleanup-preview')
        try {
          const result = await callRpc('clean', { apply: false })
          setCleanupPlan(result.plan ?? null)
          setCleanupReport(result.report ?? '')
          notify('success', t('cleanup_preview_feedback'))
        } catch (error) {
          notify('error', describe(error))
        } finally {
          setBusyKey(null)
        }
      }

      async function applyCleanup() {
        setBusyKey('cleanup-apply')
        try {
          const result = await callRpc('clean', {
            apply: true,
            confirm: true,
            expireCandidates: cleanupActions.expireCandidates,
            archive: cleanupActions.archive,
          })
          setCleanupPlan(null)
          setCleanupReport(result.report ?? '')
          const text = t('cleanup_applied_feedback', {
            expired: result.applied?.expired?.length ?? 0,
            archived: result.applied?.archived?.length ?? 0,
          })
          const refreshError = await reloadAfterChange(selectedIdRef.current || undefined)
          finishWithSuccess(text, refreshError)
        } catch (error) {
          notify('error', describe(error))
        } finally {
          setBusyKey(null)
        }
      }

      const cleanupEligible = cleanupPlan ? cleanupPlan.wouldExpire.length + cleanupPlan.wouldArchive.length : 0
      const cleanupHasAction = cleanupActions.expireCandidates || cleanupActions.archive
      const cleanupSelected = cleanupPlan
        ? (cleanupActions.expireCandidates ? cleanupPlan.wouldExpire.length : 0)
          + (cleanupActions.archive ? cleanupPlan.wouldArchive.length : 0)
        : 0
      const canApplyCleanup = Boolean(cleanupPlan) && cleanupSelected > 0 && !isBusy

      const tabs = [
        ['lessons', t('tab_lessons')],
        ['incidents', t('tab_incidents')],
        ['cleanup', t('tab_cleanup')],
      ]
      const statusPills = [
        ['all', t('filter_all')],
        ['candidate', t('filter_pending')],
        ['verified', t('filter_approved')],
        ['retired', t('filter_retired')],
      ]

      function renderLessonList() {
        if (listState === 'loading' && entries.length === 0) {
          return h(EmptyState, { title: t('loading_lessons') })
        }
        if (listState === 'error' && entries.length === 0) {
          return h(EmptyState, { title: t('load_failed_title'), text: t('load_failed_text') })
        }
        if (entries.length === 0) {
          const isDefault = filters.status === 'all' && filters.scope === 'all' && !filters.query.trim()
          return h(EmptyState, {
            title: isDefault ? t('empty_list_all_title') : t('empty_list_title'),
            text: isDefault ? t('empty_list_all_text') : t('empty_list_text'),
          })
        }
        return h('div', { className: 'ls-list' }, entries.map(entry => h('button', {
          key: entry.id, type: 'button', className: 'ls-row',
          'aria-current': selectedId === entry.id ? 'true' : undefined,
          disabled: isBusy,
          onClick: () => void selectEntry(entry.id),
        },
          h('div', { className: 'ls-row-top' },
            h('span', { className: 'ls-row-id' }, entry.id),
            h(StatusBadge, { entry, t })),
          h('div', { className: 'ls-row-title' }, entry.title || t('untitled_lesson')),
          h('div', { className: 'ls-row-meta' },
            h('span', null, entry.scope === 'workspace' ? t('scope_workspace_path', { path: entry.workspace || t('not_recorded') }) : t('scope_global')),
            h('span', null, t('updated_at', { at: formatDate(entry.updatedAt) })))
        )))
      }

      function renderRightPane() {
        if (form) {
          return h(LessonForm, {
            key: `${form.mode}:${form.id ?? 'new'}`,
            mode: form.mode,
            entry: form.mode === 'edit' ? detail : null,
            t,
            submitting: busyKey === 'save',
            error: formError,
            onSubmit: payload => void saveLesson(payload),
            onCancel: () => {
              if (!confirmDiscardDraft()) return
              setForm(null)
              setFormDirty(false)
              setFormError(null)
            },
            onDirtyChange: setFormDirty,
          })
        }
        if (selectedId) {
          if (detailState === 'loading') return h('div', { className: 'ls-detail' }, h(EmptyState, { title: t('loading_detail') }))
          if (!detail) {
            return h('div', { className: 'ls-detail' }, h(EmptyState, { title: t('select_lesson_title'), text: t('select_lesson_text') }))
          }
          return h(LessonDetail, {
            entry: detail, t, busyKey, confirmAction, retireReason, setRetireReason,
            onApprove: requestApprove,
            onRequestRetire: requestRetire,
            onConfirmApprove: () => void performApprove(detail.id),
            onConfirmRetire: () => void performRetire(),
            onCancelConfirm: () => { setConfirmAction(null); setRetireReason('') },
            onEdit: startEdit,
          })
        }
        return h('div', { className: 'ls-detail' }, h(EmptyState, { title: t('select_lesson_title'), text: t('select_lesson_text') }))
      }

      function renderLessonsTab() {
        return h('div', { className: 'ls-lessons' },
          h('div', { className: 'ls-toolbar' },
            h('div', { className: 'ls-pills', role: 'group', 'aria-label': t('filter_status_label') }, statusPills.map(([value, label]) => h('button', {
              key: value, type: 'button', className: 'ls-pill', 'aria-pressed': filters.status === value,
              disabled: isBusy,
              onClick: () => setFilters(previous => ({ ...previous, status: value })),
            }, label))),
            h('div', { className: 'ls-toolbar-spacer' }),
            h('input', {
              className: 'ls-input ls-search', type: 'search', value: filters.query,
              placeholder: t('search_placeholder'), 'aria-label': t('search_label'), disabled: isBusy,
              onChange: event => setFilters(previous => ({ ...previous, query: event.target.value })),
            }),
            h('select', {
              className: 'ls-select ls-select-compact', value: filters.scope, 'aria-label': t('filter_scope_label'), disabled: isBusy,
              onChange: event => setFilters(previous => ({ ...previous, scope: event.target.value })),
            },
              h('option', { value: 'all' }, t('scope_all')),
              h('option', { value: 'global' }, t('scope_global')),
              h('option', { value: 'workspace' }, t('scope_workspace'))),
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', onClick: startNew, disabled: isBusy }, t('new_lesson'))),
          h('div', { className: 'ls-split' },
            h('div', { className: 'ls-list-panel' }, renderLessonList()),
            renderRightPane())
        )
      }

      function renderIncidentsTab() {
        if (incidentsState === 'loading' && incidents.length === 0) {
          return h(EmptyState, { title: t('loading_incidents') })
        }
        if (incidentsState === 'error' && incidents.length === 0) {
          return h(EmptyState, { title: t('load_failed_title'), text: t('load_failed_text') })
        }
        if (incidents.length === 0) {
          return h(EmptyState, { title: t('incidents_empty_title'), text: t('incidents_empty_text') })
        }
        return h('div', { className: 'ls-incidents' },
          h('div', { className: 'ls-incidents-head' },
            h('div', { className: 'ls-panel-copy' },
              h('h2', { className: 'ls-panel-title' }, t('incidents_title')),
              h('p', { className: 'ls-hint' }, t('incidents_subtitle'))),
            h('span', { className: 'ls-hint' }, t('incidents_count', { count: incidents.length }))),
          h('div', { className: 'ls-table-wrap' },
            h('table', { className: 'ls-table' },
              h('thead', null, h('tr', null,
                h('th', null, t('col_time')),
                h('th', null, t('col_tool')),
                h('th', null, t('col_summary')),
                h('th', null, t('col_call')))),
              h('tbody', null, incidents.map((incident, index) => h('tr', { key: `${incident.timestamp ?? ''}:${incident.callId ?? ''}:${index}` },
                h('td', { style: { whiteSpace: 'nowrap' } }, formatDate(incident.timestamp)),
                h('td', null, h('span', { className: 'ls-incident-tool' }, incident.tool || t('not_available')), incident.code ? h('div', { className: 'ls-hint ls-mono' }, incident.code) : null),
                h('td', null, h('code', { className: 'ls-incident-signature' }, incident.signature || t('not_available'))),
                h('td', { className: 'ls-mono' }, incident.callId || t('not_available'))))))
          )
        )
      }

      function renderCleanupTab() {
        const thresholds = summary?.thresholds
        let cleanupHint = null
        if (!cleanupPlan) cleanupHint = t('cleanup_hint_apply')
        else if (cleanupEligible === 0) cleanupHint = t('cleanup_hint_none')
        else if (!cleanupHasAction) cleanupHint = t('cleanup_hint_no_actions')
        else if (cleanupSelected === 0) cleanupHint = t('cleanup_hint_unselected')
        return h('div', { className: 'ls-cleanup' },
          h('div', { className: 'ls-panel' },
            h('div', { className: 'ls-panel-copy' },
              h('h2', { className: 'ls-panel-title' }, t('cleanup_title')),
              h('p', { className: 'ls-hint' }, t('cleanup_subtitle'))),
            thresholds ? h('div', { className: 'ls-panel-copy' },
              h('h3', { className: 'ls-section-title' }, t('cleanup_thresholds_title')),
              h('dl', { className: 'ls-kv' },
                h('dt', null, t('summary_pending')), h('dd', null, t('cleanup_expire_threshold', { days: thresholds.expireCandidateDays })),
                h('dt', null, t('summary_retired')), h('dd', null, t('cleanup_archive_threshold', { days: thresholds.archiveClosedDays })),
                h('dt', null, t('summary_verified')), h('dd', null, t('cleanup_stale_threshold', { days: thresholds.staleVerifiedDays })))) : null,
            h('label', { className: 'ls-check' },
              h('input', { type: 'checkbox', checked: cleanupActions.expireCandidates, disabled: isBusy, onChange: event => setCleanupActions(previous => ({ ...previous, expireCandidates: event.target.checked })) }),
              h('span', null, t('cleanup_action_expire'))),
            h('label', { className: 'ls-check' },
              h('input', { type: 'checkbox', checked: cleanupActions.archive, disabled: isBusy, onChange: event => setCleanupActions(previous => ({ ...previous, archive: event.target.checked })) }),
              h('span', null, t('cleanup_action_archive'))),
            h('div', { className: 'ls-actions' },
              h('button', { type: 'button', className: 'ls-btn ls-btn-primary', onClick: () => void previewCleanup(), disabled: isBusy }, busyKey === 'cleanup-preview' ? t('cleanup_previewing') : t('cleanup_preview')),
              h('button', { type: 'button', className: 'ls-btn ls-btn-danger', onClick: () => void applyCleanup(), disabled: !canApplyCleanup }, busyKey === 'cleanup-apply' ? t('cleanup_applying') : t('cleanup_apply'))),
            cleanupHint ? h('p', { className: 'ls-hint' }, cleanupHint) : null),
          cleanupReport ? h('div', { className: 'ls-panel' },
            h('h3', { className: 'ls-panel-title' }, t('cleanup_report_title')),
            h('pre', { className: 'ls-report' }, cleanupReport)) : null
        )
      }

      function handleTabKeyDown(event) {
        const index = tabs.findIndex(([key]) => key === tab)
        let nextIndex = null
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
        else if (event.key === 'Home') nextIndex = 0
        else if (event.key === 'End') nextIndex = tabs.length - 1
        if (nextIndex === null) return
        event.preventDefault()
        const nextKey = tabs[nextIndex][0]
        if (!changeTab(nextKey)) return
        const target = typeof document !== 'undefined' ? document.getElementById(`ls-tab-${nextKey}`) : null
        if (target && typeof target.focus === 'function') target.focus()
      }

      return h('div', { className: 'ls-page' },
        h('style', null, CSS),
        h('div', { className: 'ls-shell' },
          h('header', { className: 'ls-header' },
            h('div', null,
              h('h1', { className: 'ls-title' }, t('page_title')),
              h('p', { className: 'ls-subtitle' }, t('page_subtitle'))),
            h('button', { type: 'button', className: 'ls-btn', onClick: () => void refreshCurrent(), disabled: isBusy }, busyKey === 'refresh' ? t('refreshing') : t('refresh'))),
          h(SummaryBar, { summary, t }),
          h('div', { className: 'ls-tabs', role: 'tablist', 'aria-label': t('page_title'), onKeyDown: handleTabKeyDown }, tabs.map(([key, label]) => h('button', {
            key, id: `ls-tab-${key}`, type: 'button', role: 'tab', className: 'ls-tab',
            'aria-selected': tab === key, 'aria-controls': `ls-panel-${key}`,
            tabIndex: tab === key ? 0 : -1,
            disabled: isBusy,
            onClick: () => changeTab(key),
          }, label))),
          feedback ? h('div', { className: `ls-feedback ls-feedback-${feedback.kind}`, role: feedback.kind === 'error' ? 'alert' : 'status' },
            h('span', null, feedback.text),
            h('button', { type: 'button', className: 'ls-feedback-close', 'aria-label': t('feedback_dismiss'), onClick: () => setFeedback(null) }, '×')) : null,
          h('div', { id: `ls-panel-${tab}`, role: 'tabpanel', 'aria-labelledby': `ls-tab-${tab}` },
            tab === 'lessons' ? renderLessonsTab() : tab === 'incidents' ? renderIncidentsTab() : renderCleanupTab())
        )
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en: DICT.en, zh: DICT.zh }), 'lessons: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 10,
          label: () => t('panel'),
          locale: NS,
        }, LessonsIcon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, LessonsPage))
        ctx.inject(['configForms'], (settingsCtx) => {
          const form = settingsCtx.configForms.get('lessons')
          // DSH keys this slot by the bundle's name as the profile lists it. A
          // registry install uses the package name; local link installs made
          // under the short name use `lessons`.
          for (const key of [PACKAGE, 'lessons']) {
            settingsCtx.slots.inject('plugins.bundle.config', () => settingsCtx.slots.register({
              name: 'plugins.bundle.config',
              key,
              locale: NS,
              inject: () => ({ form }),
            }, LessonsSettings))
          }
        })
      },
    }
  },
})
