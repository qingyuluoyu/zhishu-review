const reviewCases = [
  { id: 'office-review', name: '行政协作助手', role: '会议纪要与交付协作', skills: ['会议纪要', '行动项提取'], tools: ['纪要预览'], description: '把交付例会的讨论整理成决议和行动项。遇到负责人或截止日期不清楚的事项，单独列为待确认。进入演示工作台后，可在产物工作区预览《交付例会纪要》。' },
  { id: 'xiaoshu', name: '小数 · 数据分析师', role: '服务工单分析', skills: ['数据预览', '字段说明'], tools: ['只读表预览'], description: '从服务工单样例中查看各区域的已关闭工单，核对字段定义和数据口径。进入演示工作台后，可在数据源页预览 orders 表。' },
  { id: 'market-intel', name: '市场情报员', role: '行业观察与证据整理', skills: ['主题归档', '证据查看'], tools: ['主题工作台'], description: '把质检巡检试点归入工业自动化主题，记录资料摘要、采集时间和证据。可在工作台内打开示例主题查看观察记录。' },
  { id: 'service-review', name: '客户运营助手', role: '反馈归纳与复核', skills: ['工单归类', '待办整理'], tools: ['示例工单连接器'], description: '归纳服务工单并整理需要人工复核的后续事项。连接器测试使用本地预置工单。' },
]

const reviewArtifactRows = [
  { artifact_id: 'review-minutes', name: '交付例会纪要.md', content: '# 交付例会纪要（示例）\n\n本周重点：完成服务工单复核和交付验收。\n\n| 行动事项 | 负责人 | 截止时间 |\n| --- | --- | --- |\n| 汇总未结工单 | 周宁 | 周三 |\n| 核对交付清单 | 陈岚 | 周五 |\n\n以上内容为演示记录。', type: 'text/markdown' },
  { artifact_id: 'review-orders-csv', name: '服务工单汇总.csv', content: '区域,服务类型,关闭工单数\n华东,交付,12\n华南,支持,9\n华北,质检,11\n华东,支持,14\n', type: 'text/csv' },
]
const reviewConnector = { id: 'review-data', name: '服务工单连接器（演示）', description: '读取浏览器内的预置服务工单', type: 'mcp', preview_only: true, auth_type: 'none', auth_mode: 'none', status: 'connected', direct_access: true }
const reviewTool = { name: 'list_demo_orders', read_only: true, description: '返回前四条示例工单，可在工具详情中试用。', inputSchema: { type: 'object', properties: {} }, input_schema: { type: 'object', properties: {} } }
const reviewMarketTopic = { id: 'industrial-automation', name: '工业自动化（示例）', title: '工业自动化（示例）', description: '从巡检与交付资料提取证据', observation_count: 1, unclassified_count: 0, categories: [{ id: 'inspection', name: '巡检应用', observation_count: 1 }] }

function ensureDemoExamples(state) {
  if (state.examplesRevision === 2) return false
  state.examplesRevision = 2
  state.artifacts = reviewArtifactRows.map((row, i) => ({
    ...row, path: row.name, size: new TextEncoder().encode(row.content).length,
    conv_id: 'demo-conversation', employee_id: 'office-review', conversation_title: '项目例会纪要（示例）',
    is_owner: true, can_share: true, shared_with_department: i === 1, created_at: stamp(), updated_at: stamp(),
  }))
  state.orgs = [{ id: 'review-team', name: '交付运营部（示例）', parent_id: null }, { id: 'review-quality', name: '质量支持组', parent_id: 'review-team' }]
  state.users = [{ id: 'review-zhouning', username: '周宁（示例）', display_name: '周宁', role: 'user', status: 'active', org_id: 'review-team', org_name: '交付运营部（示例）', created_at: stamp() },
    { id: 'review-chenlan', username: '陈岚（示例）', display_name: '陈岚', role: 'user', status: 'active', org_id: 'review-quality', org_name: '质量支持组', created_at: stamp() }]
  state.userAssignments = {}
  state.skillText = {
    meeting: '# 会议纪要\n\n将输入材料整理为会议决议、行动事项、责任人和截止时间。对口径不明确的事项列出待确认问题。',
    summary: '# 运营周报\n\n先汇总交付状态，再列出延期风险、负责人和下一步安排。',
  }
  state.catalog.connectors = [{ ...reviewConnector, config: { transport: 'local-demo' } }]
  state.catalog.knowledge_bases = [{ id: 'review-handoff', name: '交付手册（示例）', description: '归档例会纪要、验收清单与交付口径', type: 'wiki' }]
  state.catalog.sops = [{ id: 'review-minute-sop', name: '纪要交付复核（示例）', description: '核对决议、责任人及交付日期。' }]
  state.guard = { sensitive_enabled: '1', tool_acl_enabled: '1' }
  state.words = [{ id: 'review-word', word: '内部流水编号', category: '交付数据', action: 'mask', level: 'mask', replacement: '【已隐藏】', enabled: true, created_at: stamp() }]
  state.audit = [
    { id: 'review-log-1', action: 'create', obj_type: 'employee', obj_id: 'office-review', obj_name: '行政协作助手', actor_name: '演示管理员', detail: '创建交付运营岗位（示例）', created_at: stamp() },
    { id: 'review-log-2', action: 'update', obj_type: 'automation', obj_id: 'weekly-demo', obj_name: '每周运营简报', actor_name: '演示管理员', detail: '更新周报任务配置（示例）', created_at: stamp() },
  ]
  state.guardLogs = [{ id: 'review-guard-log', event_type: 'sensitive_word', word: '内部流水编号', category: '交付数据', action: 'mask', detail: '已遮盖预置示例文本中的内部编号', employee_id: 'office-review', created_at: stamp() }]
  state.ontology = {
    entity_types: [{ id: 1, name: '交付项目', code: 'project', attrs: [] }, { id: 2, name: '服务工单', code: 'order', attrs: [] }],
    relation_types: [{ id: 3, name: '关联工单', code: 'tracks' }],
    entities: [{ id: 1, name: '华东交付项目（示例）', entity_type: 'project', props: { 区域: '华东', 阶段: '验收' }, created_at: stamp() },
      { id: 2, name: '交付验收工单', entity_type: 'order', props: { 负责人: '周宁', 状态: '待复核' }, created_at: stamp() }],
    relations: [{ id: 1, from_id: 1, to_id: 2, relation_type: 'tracks', created_at: stamp() }],
  }
  state.channels = [{ id: 'review-im', name: '浏览器工作台（演示）', provider: 'web', kind: 'web', mode: 'web', enabled: true, employee_id: 'office-review', runtime: { status: 'running' } }]
  state.tokens = [{ id: 'review-mcp-token', client_name: '评审访问样例', scopes: 'chat', expires_at: new Date(Date.now() + 86400000).toISOString(), token_prefix: 'demo', status: 'active', created_at: stamp(), employee_ids: ['office-review'] }]
  state.approvals = [{ approval_id: 'review-mcp-approval', id: 'review-mcp-approval', employee_id: 'office-review', employee_name: '行政协作助手', tool: 'list_demo_orders', args: {}, expires_at: new Date(Date.now() + 86400000).toISOString(), title: '查看服务工单样例', summary: '批准后仅在此浏览器中登记审批状态。', arguments: {}, status: 'pending', created_at: stamp() }]
  state.executions = { 'weekly-demo': [{ id: 'review-execution', status: 'ok', scheduled_at: stamp(), started_at: stamp(), finished_at: stamp(), created_at: stamp(), conversation_id: 'demo-conversation', trigger_type: 'manual', attempt: 1, reply: '已生成预置运营简报。' }] }
  state.feedback = [{ id: 'review-feedback', employee_id: 'office-review', employee_name: '行政协作助手', username: '周宁', rating: 1, status: 'open', question_preview: '整理本周交付例会要点', answer_preview: '纪要包括负责人和截止时间（示例）。', conversation_id: 'demo-conversation', created_at: stamp() }]
  state.suites = [{ id: 'review-suite', employee_id: 'office-review', employee_name: '行政协作助手', name: '交付纪要验收（示例）', description: '检查纪要中的行动项与截止时间', case_count: 1, created_at: stamp(),
    cases: [{ id: 'review-case', prompt: '整理交付会议行动事项', criteria: '包含事项、负责人和截止时间', enabled: true }] }]
  state.evalRuns = []
  state.observations = [{ id: 'review-inspection', topic_id: reviewMarketTopic.id, category_id: 'inspection', title: '质检巡检记录归档试点（示例）',
    summary: '试点使用结构化巡检表整理交付证据，人工复核待确认项。', body: '示例操作记录：检查巡检记录、交付证据与复核结论是否一致。',
    source_name: '平台预置示例', sources: [], ingest_method: 'manual', captured_at: stamp(), can_delete: true, can_restore: true }]
  return true
}

function demoExtras(url, method, body, state) {
  const [area, section, key, action, target] = url.pathname.slice('/api/'.length).split('/').map(decodeURIComponent)
  const q = url.searchParams
  const get = method === 'GET'
  const post = method === 'POST'
  const put = method === 'PUT'
  const del = method === 'DELETE'
  const clean = value => str(value, 160)
  const hasText = (value, filter) => String(value || '').toLowerCase().includes(String(filter || '').toLowerCase())
  const remove = (items, row) => { items.splice(items.indexOf(row), 1); return ok({ success: true }, true) }
  if (area === 'public' && section === 'employees' && get) {
    if (!key) return ok(reviewCases)
    const row = catalogItem(reviewCases, key)
    return row ? ok(row) : no(404, '此案例不存在。')
  }
  if (area === 'admin' && section === 'skills' && action === 'content') {
    const row = catalogItem(state.catalog.skills, key)
    if (!row) return no(404, '技能不存在。')
    if (get) return ok({ content: state.skillText[key] || '' })
    if (put) {
      state.skillText[key] = str(body.content, 16000)
      return ok({ content: state.skillText[key] }, true)
    }
  }
  if (area === 'admin' && section === 'skills' && del) {
    const row = catalogItem(state.catalog.skills, key)
    if (row) { delete state.skillText[key]; return remove(state.catalog.skills, row) }
  }
  if (area === 'workspace' && section === 'artifacts') {
    if (!key && get) {
      const rows = state.artifacts.filter(row => hasText(row.name, q.get('q')) &&
        (!['department', 'shared'].includes(q.get('scope')) || row.shared_with_department))
      return ok(paginate(rows.map(({ content, ...row }) => row), q))
    }
    const row = catalogItem(state.artifacts.map(item => ({ ...item, id: item.artifact_id })), key)
    if (!row) return no(404, '示例产物不存在。')
    if (get && ['file', 'preview', 'download'].includes(action)) {
      return { response: new Response(row.content, { headers: { 'Content-Type': row.type + '; charset=utf-8' } }) }
    }
    if (put && action === 'department-share') {
      state.artifacts.find(item => item.artifact_id === key).shared_with_department = body.shared === true
      return ok({ shared_with_department: body.shared === true }, true)
    }
  }
  if (area === 'admin' && section === 'users') {
    const users = [{ ...state.profile, org_id: 'review-team', org_name: '交付运营部（示例）' }, ...state.users]
    if (!key && get) {
      const rows = users.filter(row => hasText(row.username, q.get('q') || q.get('search')) &&
        (!q.get('org_id') || row.org_id === q.get('org_id')))
      return ok(q.has('page') || q.has('page_size') ? paginate(rows, q) : rows)
    }
    if (!key && post) {
      const name = clean(body.username)
      if (!name || users.some(row => row.username === name)) return no(400, '请输入唯一的演示用户名。')
      const row = { id: uid(), username: name, role: body.role === 'admin' ? 'admin' : 'user', status: 'active', org_id: body.org_id || null, created_at: stamp() }
      state.users.push(row)
      return ok(row, true)
    }
    const row = catalogItem(state.users, key)
    if (action === 'password') return no(409, '演示账户使用一键进入，无需设置密码。')
    if (action === 'employees' && row) {
      const assigned = state.userAssignments[key] ??= []
      if (get) return ok({ employees: state.employees.map(item => ({ employee_id: item.id, name: item.name, employee_name: item.name, granted: assigned.includes(item.id) })) })
      if (post && catalogItem(state.employees, body.employee_id) && !assigned.includes(body.employee_id)) assigned.push(body.employee_id)
      if (del && assigned.includes(target)) assigned.splice(assigned.indexOf(target), 1)
      return ok({ success: true }, true)
    }
    if (row && put) {
      if (['active', 'disabled'].includes(body.status)) row.status = body.status
      if (body.set_org) {
        row.org_id = body.org_id || null
        row.org_name = catalogItem(state.orgs, row.org_id)?.name || ''
      }
      return ok(row, true)
    }
    if (row && del) return remove(state.users, row)
  }
  if (area === 'admin' && section === 'orgs') {
    if (get) return ok(state.orgs)
    const row = catalogItem(state.orgs, key)
    if (del && row) {
      if (state.orgs.some(item => item.parent_id === row.id) || state.users.some(item => item.org_id === row.id) || row.id === 'review-team') return no(409, '组织下仍有成员或子部门。')
      return remove(state.orgs, row)
    }
    if ((!key && post) || (row && put)) {
      const name = clean(body.name)
      if (!name) return no(400, '请输入组织名称。')
      const org = row || { id: uid() }
      const parent = body.parent_id || null
      let ancestor = parent
      while (ancestor) {
        if (ancestor === org.id) return no(400, '上级部门不可形成循环。')
        ancestor = catalogItem(state.orgs, ancestor)?.parent_id
      }
      Object.assign(org, { name, parent_id: parent })
      if (!row) state.orgs.push(org)
      return ok(org, true)
    }
  }
  if (area === 'admin' && section === 'audit' && key === 'logs' && get) {
    const result = paginate(state.audit.filter(row => ['obj_type', 'action'].every(field => !q.get(field) || q.get(field) === row[field])), q)
    return ok({ logs: result.items, total: result.total })
  }
  if (area === 'admin' && section === 'guard') {
    if (key === 'settings') {
      if (put) for (const [field, value] of Object.entries(body)) if (typeof value === 'string') state.guard[field] = str(value, 4000)
      return ok(state.guard, put)
    }
    if (key === 'logs' && get) return ok({ logs: state.guardLogs.filter(row => !q.get('event_type') || q.get('event_type') === row.event_type) })
    if (key === 'words') {
      if (get) return ok({ words: state.words })
      const row = catalogItem(state.words, action)
      if (del && row) return remove(state.words, row)
      if (post && clean(body.word)) {
        const word = { id: uid(), word: clean(body.word), category: clean(body.category), level: clean(body.level), action: clean(body.action || body.level), replacement: clean(body.replacement), enabled: true }
        state.words.push(word)
        return ok(word, true)
      }
    }
  }
  if (area === 'admin' && section === 'ontology') {
    const data = state.ontology
    if (key === 'schema' && get) return ok({ entity_types: data.entity_types, relation_types: data.relation_types })
    if (key === 'stats' && get) return ok({ total_entities: data.entities.length, total_relations: data.relations.length,
      by_type: data.entity_types.map(type => ({ entity_type: type.code, count: data.entities.filter(item => item.entity_type === type.code).length })) })
    const list = data[key?.replace('-', '_')]
    const entity = id => data.entities.find(item => String(item.id) === String(id))
    const formatRelation = row => ({ ...row, from_name: entity(row.from_id)?.name, to_name: entity(row.to_id)?.name })
    if (key === 'paths' && get) {
      const from = q.get('source_id')
      const to = q.get('target_id')
      return ok({ items: data.relations.filter(row => String(row.from_id) === from && (!to || String(row.to_id) === to) && (!q.get('target_type') || entity(row.to_id)?.entity_type === q.get('target_type')))
        .map(row => ({ text: entity(row.from_id).name + ' → ' + entity(row.to_id).name, steps: [{ ...formatRelation(row), relation_id: row.id }], hops: 1 })) })
    }
    if (!Array.isArray(list)) return
    const row = list.find(item => String(item.id) === action)
    if (get && action && row) return ok(key === 'entities' ? { ...row, relations: data.relations.filter(link => row.id === link.from_id || row.id === link.to_id).map(formatRelation) } : row)
    if (get && !action) {
      const items = key === 'relations' ? list.map(formatRelation) : list.filter(item => hasText(item.name, q.get('q')) && (!q.get('entity_type') || item.entity_type === q.get('entity_type')))
      return ok(paginate(items, q))
    }
    if (del && row) {
      if (key === 'entities') data.relations = data.relations.filter(link => row.id !== link.from_id && row.id !== link.to_id)
      if (key === 'entity-types' && data.entities.some(item => item.entity_type === row.code) ||
        key === 'relation-types' && data.relations.some(item => item.relation_type === row.code)) return no(409, '此类型仍有示例记录。')
      return remove(list, row)
    }
    if ((post && !action) || (put && row)) {
      const saved = row || { id: Math.max(0, ...list.map(item => item.id)) + 1, created_at: stamp() }
      if (key === 'relations') {
        if (!entity(body.from_id) || !entity(body.to_id) || !data.relation_types.some(type => type.code === body.relation_type)) return no(400, '请选择有效的实体和关系类型。')
        Object.assign(saved, { from_id: Number(body.from_id), to_id: Number(body.to_id), relation_type: clean(body.relation_type) })
      } else {
        if (!clean(body.name)) return no(400, '请输入名称。')
        if (key === 'entities') {
          if (!data.entity_types.some(type => type.code === body.entity_type)) return no(400, '请选择实体类型。')
          Object.assign(saved, { name: clean(body.name), entity_type: clean(body.entity_type), props: body.props || {} })
        } else {
          const code = row?.code || clean(body.code)
          if (!code || list.some(item => item !== row && item.code === code)) return no(400, '请输入唯一的类型编码。')
          Object.assign(saved, { name: clean(body.name), code, description: clean(body.description), attrs: Array.isArray(body.attrs) ? body.attrs.slice(0, 30) : [] })
        }
      }
      if (!row) list.unshift(saved)
      return ok(saved, true)
    }
  }
  if (area === 'im') {
    if (section === 'providers' && get) return ok({ items: [{ kind: 'web', name: '浏览器工作台' }] })
    if (section === 'channels' && !key && get) return ok({ items: state.channels })
    return no(409, '演示频道只接收工作台内的预置消息。')
  }
  if (area === 'connectors') {
    if (!section && get) return ok({ items: [reviewConnector] })
    if (section === reviewConnector.id && key === 'oauth-app' && get) return ok({ oauth_enabled: false, configured: false })
    if (section === reviewConnector.id && key === 'tools' && !action && get) return ok({ tools: [reviewTool], count: 1 })
    if (section === reviewConnector.id && key === 'tools' && action === reviewTool.name && target === 'test' && post) {
      return ok({ result: { content: [{ type: 'text', text: JSON.stringify(sampleRows, null, 2) }], isError: false }, duration_ms: 8 })
    }
  }
  if (area === 'mcp-gateway') {
    if (section === 'employees' && get) return ok({ items: state.employees.map(row => ({ id: row.id, employee_id: row.id, name: row.name, employee_name: row.name, description: row.description })), endpoint: '本地演示 · 无外部调用地址' })
    if (section === 'approvals' && get) return ok({ items: state.approvals.filter(row => row.status === 'pending') })
    if (section === 'tokens' && get) return ok({ items: state.tokens })
    if (section === 'tokens' && post) {
      if (!clean(body.client_name)) return no(400, '请输入演示凭证名称。')
      const row = { id: uid(), client_name: clean(body.client_name), scopes: Array.isArray(body.scopes) ? body.scopes.join(', ') : '', expires_at: new Date(Date.now() + 86400000).toISOString(), token_prefix: 'demo', status: 'active', created_at: stamp(), employee_ids: Array.isArray(body.employee_ids) ? body.employee_ids : [] }
      state.tokens.push(row)
      return ok({ ...row, token: 'demo-display-only-' + row.id.slice(0, 8) }, true)
    }
    const row = catalogItem(state.tokens, key)
    if (section === 'tokens' && del && row) { row.revoked_at = stamp(); return ok(row, true) }
  }
  if (area === 'approvals' && key === 'decision' && post) {
    const row = catalogItem(state.approvals, section)
    if (!row || row.status !== 'pending') return no(409, '这条审批已处理。')
    if (!['approve', 'reject'].includes(body.decision)) return no(400, '请选择批准或拒绝。')
    row.status = body.decision === 'approve' ? 'approved' : 'rejected'
    return ok(row, true)
  }
  if (area === 'automations' && section && key) {
    const row = catalogItem(state.automations, section)
    if (!row) return no(404, '自动任务不存在。')
    const items = state.executions[section] ??= []
    if (key === 'executions' && get) return ok(paginate(items, q))
    if (post && (key === 'run' || (key === 'executions' && target === 'retry' && catalogItem(items, action)))) {
      const record = { id: uid(), status: 'ok', scheduled_at: stamp(), created_at: stamp(), started_at: stamp(), finished_at: stamp(),
        trigger_type: 'manual', attempt: 1, reply: '已生成预置运营简报。', conversation_id: 'demo-conversation' }
      items.unshift(record)
      row.run_count = (row.run_count || 0) + 1
      row.last_status = 'ok'
      row.last_run_at = stamp()
      return ok(record, true)
    }
  }
  if (area === 'conversations' && key === 'traces' && get) {
    const row = state.conversations.find(item => item.conv_id === section)
    if (row) return ok({ title: row.title, runs: [{ run_id: 'review-trace', status: 'completed', started_at: row.created_at, duration_ms: 24, summary: '演示回复' }] })
  }
  if (area === 'traces' && section === 'review-trace' && get) {
    return ok({ run_id: section, status: 'completed', started_at: stamp(), duration_ms: 24, events: [
      { id: 1, name: '接收会话请求', type: 'request', status: 'ok', started_at: stamp(), duration_ms: 6 },
      { id: 2, name: '返回预置回复', type: 'response', status: 'ok', started_at: stamp(), duration_ms: 18 },
    ] })
  }
  if (area === 'admin' && section === 'evaluation') {
    if (key === 'stats' && get) return ok({ total_runs: 8, avg_duration_ms: 24, avg_tokens: 0, error_rate: 0, tool_success_rate: 1, tool_total: 3,
      daily_trend: [{ date: stamp().slice(0, 10), runs: 8, errors: 0 }], reason_breakdown: [{ reason: 'other', count: 3 }], top_tools: [{ name: 'list_demo_orders', count: 3, failures: 0, success_rate: 1 }], satisfaction: { total: 4, thumbs_up: 3, thumbs_down: 1, score: 0.75, rated_runs: 4, coverage: 0.5 } })
    if (key === 'feedback' && get) return ok(paginate(state.feedback.filter(row => ['employee_id', 'rating', 'status'].every(field => !q.get(field) || q.get(field) === row[field])), q))
    const feedback = catalogItem(state.feedback, action)
    if (key === 'feedback' && feedback && method === 'PATCH') {
      Object.assign(feedback, { status: clean(body.status), resolution_note: str(body.resolution_note, 1000) })
      return ok(feedback, true)
    }
    if (key === 'suites') {
      if (!action && get) return ok(state.suites)
      const suite = catalogItem(state.suites, action)
      if (suite && get && !target) return ok(suite)
      if (suite && del && !target) return remove(state.suites, suite)
      if ((!action && post) || (suite && put && !target)) {
        if (!clean(body.name)) return no(400, '请输入评测集名称。')
        const saved = suite || { id: uid(), created_at: stamp() }
        const cases = Array.isArray(body.cases) ? body.cases.slice(0, 30).map(item => ({ id: item.id || uid(), prompt: str(item.prompt, 2000), criteria: str(item.criteria, 2000), enabled: item.enabled !== false })) : []
        Object.assign(saved, { name: clean(body.name), description: clean(body.description), employee_id: clean(body.employee_id), cases, case_count: cases.length })
        if (!suite) state.suites.unshift(saved)
        return ok(saved, true)
      }
      if (suite && target === 'runs') {
        if (get) return ok(state.evalRuns.filter(row => row.suite_id === suite.id))
        if (post) {
          const cases = suite.cases.filter(item => item.enabled)
          const results = cases.map(item => ({ id: uid(), ...item, run_status: 'completed', answer: botReply, grade: '', review_note: '' }))
          const run = { id: uid(), suite_id: suite.id, started_at: stamp(), status: 'completed', total_cases: cases.length, completed_cases: cases.length, passed_cases: 0, config_hash: '浏览器演示', results }
          state.evalRuns.unshift(run)
          return ok(run, true)
        }
      }
    }
    if (key === 'runs' || key === 'benchmark-runs') {
      const run = catalogItem(state.evalRuns, action)
      if (run && get) return ok(run)
      const item = catalogItem(run?.results || [], target)
      if (item && method === 'PATCH') {
        Object.assign(item, { grade: clean(body.grade), review_note: str(body.review_note, 1000) })
        run.passed_cases = run.results.filter(result => result.grade === 'pass').length
        return ok(item, true)
      }
    }
  }
  if (area === 'market-research') {
    if (section === 'workbench' && get) return ok({ topics: [reviewMarketTopic], items: state.observations.filter(row => !row.deleted_at && (!q.get('topic_id') || q.get('topic_id') === row.topic_id)), tasks: [], deleted_count: state.observations.filter(row => row.deleted_at).length })
    if (section === 'judgements' && get) return ok(action === 'history' ? { items: [] } : { categories: [], topic_report: null, reported_category_count: 0 })
    if (section === 'observations' && key) {
      const row = catalogItem(state.observations, key)
      if (!row) return no(404, '示例观察不存在。')
      if (get) return ok(action === 'analyses' ? { items: [] } : row)
      if (put && action === 'category') row.category_id = clean(body.category_id)
      else if (del) row.deleted_at = stamp()
      else if (post && action === 'restore') delete row.deleted_at
      else return no(409, '演示版提供预置资料，不执行在线研究。')
      return ok(row, true)
    }
  }
}
