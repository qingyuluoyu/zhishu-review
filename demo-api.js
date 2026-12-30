const stamp = () => new Date().toISOString()
const uid = () => crypto.randomUUID()
const DEMO_USER = { id: 'pages-reviewer', username: '演示管理员', role: 'admin', tenant_id: 'review', status: 'active' }
const model = { id: 'pages-model', name: '演示回复', base_model: 'demo-review', model: 'demo-review', enabled: true, default_model: true, provider: 'local-demo' }
const employee = (id, name, role, kind = 'composed') => ({
  id, name, role, description: role, kind, model: model.base_model, backend: 'standard',
  persona: '', skills: [], tools: [], connectors: [], knowledge_bases: [], sops: [],
  quick_prompts: [], status: 'active',
})
const botReply = '这是预置的浏览器演示回复。\n\n**任务整理示例**\n\n1. 明确输入材料及完成期限。\n2. 整理交付物与待确认事项。\n3. 指定负责人与验收条件。\n\n本次会话没有调用模型、工具或外部服务。'
const dataSource = { id: 'review-orders', name: '服务工单（示例）', description: '合成工单数据，用于查看数据源界面', db_type: 'pg',
  kind: 'database', is_public: true, owner_id: DEMO_USER.id, created_at: stamp(), config: {} }
const metadata = {
  region: { type: 'TEXT', comment: '工单所属区域' },
  category: { type: 'TEXT', comment: '服务类别' },
  closed: { type: 'INTEGER', comment: '关闭工单数' },
}
const sampleRows = [
  { region: '华东', category: '交付', closed: 12 },
  { region: '华南', category: '支持', closed: 9 },
  { region: '华北', category: '质检', closed: 11 },
  { region: '华东', category: '支持', closed: 14 },
]

function createDemoState() {
  return {
    profile: { ...DEMO_USER, display_name: '演示管理员' },
    employees: [
      employee('office-review', '行政协作助手', '整理纪要、计划与行动清单'),
      employee('xiaoshu', '小数 · 数据分析师', '查看业务数据与统计口径', 'custom'),
      employee('market-intel', '市场情报员', '归纳行业观察与资料线索', 'custom'),
      employee('service-review', '客户运营助手', '归纳服务工单与客户反馈'),
    ],
    conversations: [{
      conv_id: 'demo-conversation', employee_id: 'office-review', title: '项目例会纪要（示例）',
      preview: '整理本周交付例会要点', updated_at: stamp(), created_at: stamp(), count: 2, model: model.base_model,
      turns: [{ role: 'user', content: '整理本周交付例会要点' }, { role: 'assistant', content: botReply }],
    }],
    automations: [{
      id: 'weekly-demo', name: '每周运营简报（演示）', trigger_type: 'cron', cron_expr: '0 9 * * 1',
      employee_id: 'office-review', prompt: '汇总本周交付进度', enabled: false, run_count: 0,
      run_as: DEMO_USER.id, channel_id: '', next_fire_at: null, last_status: '',
    }],
    catalog: {
      skills: [
        { id: 'meeting', name: '会议纪要', description: '提取决议、责任人和截止时间' },
        { id: 'summary', name: '运营周报', description: '整理进展与风险' },
      ],
      tools: [{ id: 'sample-data', name: '示例数据预览', description: '只读取浏览器中的示例记录' }],
      sops: [], knowledge_bases: [], connectors: [],
    },
    annotations: {},
  }
}

const ok = (data, persist = false) => ({ response: Response.json(data), persist })
const no = (status = 409, detail = '此操作需要正式平台服务。') => ({ response: Response.json({ detail }, { status }) })
const str = (s, size = 12000) => typeof s === 'string' ? s.trim().slice(0, size) : ''
const paginate = (items, q) => {
  const size = Math.min(200, Math.max(1, Number(q.get('page_size') ?? q.get('limit')) || 30))
  const from = Math.max(0, (Number(q.get('page') || 1) - 1) * size)
  return { items: items.slice(from, from + size), total: items.length, page: Math.floor(from / size) + 1, page_size: size }
}
const catalogItem = (rows, key) => rows.find(item => item.id === key)

function demoApi(url, method, body, state) {
  const path = url.pathname.slice('/api/'.length)
  const [area, topic, resource, action] = path.split('/').map(decodeURIComponent)
  const q = url.searchParams
  const get = method === 'GET'
  const post = method === 'POST'

  if (path === 'auth/login' && post) {
    return ok({ token: 'pages-review-session', user: state.profile, must_change_password: false })
  }
  if (path === 'auth/me') return ok(state.profile)
  if (path === 'auth/logout' && post) return ok({ success: true })
  if (path === 'auth/sso/config') return ok({ enabled: false })
  if (path === 'me/profile') {
    if (get) return ok(state.profile)
    if (method === 'PUT') {
      state.profile.display_name = str(body.display_name, 80) || state.profile.display_name
      return ok(state.profile, true)
    }
  }
  if (path === 'me/evaluations' && post) return ok({ success: true })
  if (['employees', 'admin/employees'].includes(path) && get) return ok(state.employees)
  if (['catalog', 'admin/catalog'].includes(path) && get) return ok(state.catalog)
  if (path === 'admin/defaults') return ok({ model: model.base_model, backend: 'standard' })
  if (['ai-models', 'admin/ai-models'].includes(path) && get) return ok([model])

  if (area === 'admin' && topic === 'employees') {
    if (!resource && post) {
      const name = str(body.name, 128)
      if (!name) return no(400, '请输入员工名称。')
      const row = employee('demo-' + uid().slice(0, 8), name, str(body.role, 160))
      row.persona = str(body.persona)
      state.employees.push(row)
      return ok(row, true)
    }
    const row = catalogItem(state.employees, resource)
    if (!row) return no(404, '员工不存在。')
    if (!action && get) return ok(row)
    if (!action && method === 'DELETE') {
      state.employees = state.employees.filter(item => item.id !== resource)
      return ok({ success: true }, true)
    }
    if (method === 'PUT' && (!action || action === 'quick-prompts')) {
      for (const key of ['name', 'role', 'persona', 'description']) {
        if (typeof body[key] === 'string') row[key] = str(body[key], key === 'persona' ? 12000 : 160)
      }
      for (const key of ['skills', 'tools', 'sops', 'knowledge_bases']) {
        if (Array.isArray(body[key])) row[key] = body[key].filter(value => typeof value === 'string').slice(0, 100)
      }
      if (action === 'quick-prompts' && Array.isArray(body.prompts)) row.quick_prompts = body.prompts.slice(0, 20)
      return ok(row, true)
    }
    if (action === 'publication' && get) return ok({ published: false, enabled: false, employee_id: resource })
  }
  if (area === 'employees' && topic && resource === 'conversations' && post) {
    if (!catalogItem(state.employees, topic)) return no(404, '员工不存在。')
    const conv_id = 'review-' + uid()
    state.conversations.unshift({ conv_id, employee_id: topic, title: '新会话', preview: '', count: 0,
      created_at: stamp(), updated_at: stamp(), turns: [], model: model.base_model })
    return ok({ conversation_id: conv_id }, true)
  }
  if (area === 'conversations') {
    if (!topic && get) {
      const query = (q.get('query') || q.get('q') || '').toLowerCase()
      const employeeId = q.get('employee_id')
      const items = state.conversations.filter(item => item.count > 0 &&
        (!employeeId || item.employee_id === employeeId) &&
        (!query || item.title.toLowerCase().includes(query)))
      return ok(paginate(items, q))
    }
    const conv = state.conversations.find(row => row.conv_id === topic)
    if (!conv) return no(404, '会话不存在。')
    if (resource === 'active-run' && get) return ok({ run: null })
    if (!resource && get) return ok({ ...conv, message_count: conv.count, files: [] })
    if (!resource && method === 'PATCH') {
      if (typeof body.title === 'string') conv.title = str(body.title, 128) || conv.title
      if (typeof body.pinned === 'boolean') conv.pinned = body.pinned
      return ok(conv, true)
    }
    if (!resource && method === 'DELETE') {
      state.conversations = state.conversations.filter(row => row !== conv)
      return ok({ success: true }, true)
    }
    if (resource === 'messages' && post) {
      const message = str(body.message)
      if (!message) return no(400, '请输入消息。')
      if (conv.count === 0) conv.title = message.slice(0, 44)
      conv.turns.push({ role: 'user', content: message }, { role: 'assistant', content: botReply })
      conv.count += 2
      conv.updated_at = stamp()
      conv.preview = message.slice(0, 70)
      const events = [
        { type: 'token', content: botReply },
        { type: 'message_end', employee_id: conv.employee_id, conversation_id: topic },
      ]
      return { response: new Response(events.map(event => 'data: ' + JSON.stringify(event) + '\n\n').join(''),
        { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } }), persist: true }
    }
  }

  if (path === 'analyst/datasources') return get ? ok([dataSource]) : no()
  if (path === 'analyst/data-sources') return ok([{ ...dataSource, id: 'ds:' + dataSource.id, type: 'database' }])
  if (area === 'analyst' && topic === 'datasources' && resource === dataSource.id) {
    const annotation = state.annotations.orders || { queryable: 1, table_comment: '服务工单汇总', column_annotations: {} }
    const segment = path.split('/')
    if (action === 'tables' && !segment[4] && get) {
      return ok({ datasource_id: dataSource.id, total_tables: 1, tables: [{ name: 'orders', comment: annotation.table_comment, column_count: 3, foreign_key_count: 0 }] })
    }
    if (action === 'tables' && segment[4] === 'orders' && get) {
      if (segment[5] === 'schema') return ok({ table_name: 'orders', columns: metadata, foreign_keys: [], table_comment: annotation.table_comment, annotation })
      if (segment[5] === 'preview' && annotation.queryable) return ok({ data: sampleRows, row_count: sampleRows.length, columns: Object.keys(metadata) })
      return no(404, '表已停用预览。')
    }
    if (action === 'annotations' && segment[4] === 'orders' && method === 'PUT') {
      state.annotations.orders = { table_comment: str(body.table_comment, 300), queryable: body.queryable === 0 ? 0 : 1, column_annotations: {} }
      return ok(state.annotations.orders, true)
    }
    if (!action && get) return ok(dataSource)
  }

  if (area === 'automations') {
    if (!topic && get) return ok({ items: state.automations })
    if (resource === 'executions' && get) return ok([])
    const row = catalogItem(state.automations, topic)
    if (topic && !row) return no(404, '自动任务不存在。')
    if (!topic && post || row && method === 'PUT') {
      const record = row || { id: 'review-' + uid().slice(0, 8), run_count: 0, last_status: '' }
      for (const key of ['name', 'trigger_type', 'cron_expr', 'event_key', 'employee_id', 'prompt']) {
        if (typeof body[key] === 'string') record[key] = str(body[key], key === 'prompt' ? 12000 : 128)
      }
      if (typeof body.enabled === 'boolean') record.enabled = body.enabled
      if (!row) state.automations.unshift(record)
      return ok(record, true)
    }
    if (row && method === 'DELETE') {
      state.automations = state.automations.filter(item => item !== row)
      return ok({ success: true }, true)
    }
  }

  if (path === 'traces/stats') return ok({ total_tokens: 0, today_tokens: 0 })
  if (path === 'admin/users') return ok(get ? [state.profile] : null)
  if (path === 'admin/ragflow/datasets') return ok({ datasets: [] })
  if (path === 'admin/ontology/schema') return ok({ entity_types: [], relation_types: [] })
  if (path === 'admin/ontology/stats') return ok({ entities: 0, relations: 0 })
  if (path === 'admin/guard/settings') return get ? ok({}) : no()
  if (path === 'market-research/workbench') return ok({ topics: [], observations: [], signals: [], totals: {} })
  if (path === 'market-research/source-documents/summary') return ok({})
  if (path === 'admin/evaluation/stats') return ok({})
  const emptyPages = ['admin/audit/logs', 'admin/ontology/entities', 'admin/ontology/relations',
    'admin/evaluation/feedback', 'market-research/source-documents', 'market-research/collection-batches', 'artifacts', 'me/artifacts']
  if (get && emptyPages.includes(path)) return ok(paginate([], q))
  const emptyLists = ['admin/orgs', 'admin/guard/words', 'admin/guard/logs', 'admin/connector-presets',
    'admin/evaluation/suites', 'mcp-gateway/tokens', 'mcp-gateway/approvals', 'mcp-gateway/employees',
    'im/channels', 'im/providers', 'connectors', 'market-research/sources', 'market-research/sources/runs',
    'market-research/intake', 'analyst/kbs', 'analyst/kbs/bound', 'analyst/connectors',
    'analyst/connectors/bound', 'analyst/terminologies', 'analyst/sql-examples']
  if (get && emptyLists.includes(path)) return ok([])
  return no()
}
