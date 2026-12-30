import { columnStats, exportCsv, filterRows, parseCsv } from './analysis.mjs';

const sample = `区域,工作类别,负责人,关闭工单,处理时长（分钟）
华东,交付,林悦,12,168
华南,支持,沈青,9,126
华北,质检,周辰,11,155
华东,支持,陆遥,14,189
西南,交付,程然,7,112
华南,质检,许澄,10,141
华北,交付,蒋岚,8,131
华东,质检,周辰,13,164
西南,支持,沈青,6,106
华南,交付,林悦,12,173
华北,支持,陆遥,10,148
华东,交付,程然,15,196`;
const ui = id => document.getElementById(id);
const table = ui('table');
const filter = ui('filter');
const metric = ui('metric');
const filterColumn = ui('filter-column');
const pageSize = 8;
const formatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 });
let dataset;
let filtered = [];
let currentPage = 1;
let importSequence = 0;

function setNotice(message, isError = false) {
  ui('notice').textContent = message;
  ui('notice').dataset.error = String(isError);
}

function showDataset(data, name, metricIndex) {
  dataset = data;
  ui('source-name').textContent = name;
  filter.value = '';
  filterColumn.replaceChildren(new Option('所有字段', '-1'));
  metric.replaceChildren(new Option('选择统计字段', '-1'));
  for (const [index, column] of data.columns.entries()) {
    filterColumn.add(new Option(column, index));
    metric.add(new Option(column, index));
  }
  const firstNumeric = data.columns.findIndex((_, index) => columnStats(data.rows, index).count > 0);
  metric.value = String(metricIndex ?? firstNumeric);
  currentPage = 1;
  redraw();
}

function format(value) {
  if (value === null) return '—';
  return Number.isFinite(value) ? formatter.format(value) : '超出数值范围';
}

function redraw() {
  filtered = filterRows(dataset.rows, filter.value, Number(filterColumn.value));
  const metricIndex = Number(metric.value);
  const stats = metricIndex < 0 ? { count: 0, sum: null, mean: null } : columnStats(filtered, metricIndex);
  for (const [id, value] of Object.entries({ matched: filtered.length, numeric: stats.count, sum: stats.sum, mean: stats.mean })) {
    ui(id).textContent = format(value);
  }

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  currentPage = Math.min(currentPage, pageCount);
  ui('page-status').textContent = '第 ' + currentPage + ' / ' + pageCount + ' 页';
  ui('rows-label').textContent = '显示 ' + filtered.length + ' / ' + dataset.rows.length + ' 条记录';
  ui('previous').disabled = currentPage === 1;
  ui('next').disabled = currentPage === pageCount;
  ui('export').disabled = !filtered.length;

  table.replaceChildren();
  const heading = table.createTHead().insertRow();
  for (const column of dataset.columns) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = column;
    heading.append(cell);
  }
  const body = table.createTBody();
  if (!filtered.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = dataset.columns.length;
    cell.textContent = '没有符合筛选条件的记录。';
  }
  const start = (currentPage - 1) * pageSize;
  for (const row of filtered.slice(start, start + pageSize)) {
    const tr = body.insertRow();
    for (const value of row) tr.insertCell().textContent = value;
  }
}

function loadSample() {
  importSequence++;
  showDataset(parseCsv(sample), '示例数据 · 服务工单', 3);
  setNotice('支持 UTF-8 CSV，最多 2 MB、10,000 条记录。文件在当前浏览器内读取。');
}

ui('sample').addEventListener('click', loadSample);
ui('import').addEventListener('change', async event => {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  const sequence = ++importSequence;
  input.value = '';
  try {
    if (file.size > 2000000) throw new Error('文件不能超过 2 MB。');
    let text;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      throw new Error('无法读取文件，请确认它是 UTF-8 编码的 CSV。');
    }
    if (sequence !== importSequence) return;
    const data = parseCsv(text);
    showDataset(data, file.name);
    setNotice('已读取 ' + data.rows.length + ' 条记录。');
  } catch (error) {
    if (sequence === importSequence) setNotice(error.message, true);
  }
});

for (const control of [filter, filterColumn, metric]) {
  control.addEventListener('input', () => {
    currentPage = 1;
    redraw();
  });
}
ui('previous').addEventListener('click', () => { currentPage--; redraw(); });
ui('next').addEventListener('click', () => { currentPage++; redraw(); });
ui('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([exportCsv(dataset.columns, filtered)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = '智枢-筛选结果.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setNotice('已导出当前筛选结果。');
});
loadSample();
