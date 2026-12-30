const MAX_ROWS = 10000;
const MAX_COLS = 64;

export function parseCsv(raw) {
  const text = raw.replace(/^\uFEFF/, '');
  const records = [];
  let record = [];
  let cell = '';
  let inQuotes = false;
  let closedQuote = false;

  function finishCell() {
    record.push(cell);
    if (record.length > MAX_COLS) throw new Error('CSV 最多支持 64 列。');
    cell = '';
    closedQuote = false;
  }

  function finishRecord() {
    finishCell();
    if (record.length > 1 || record[0].trim()) {
      records.push(record);
      if (records.length > MAX_ROWS + 1) throw new Error('CSV 最多支持 10,000 条记录。');
    }
    record = [];
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = false;
        closedQuote = true;
      }
      continue;
    }
    if (char === ',') finishCell();
    else if (char === '\r' || char === '\n') {
      finishRecord();
      if (char === '\r' && text[i + 1] === '\n') i++;
    } else if (char === '"' && !closedQuote && !cell) {
      inQuotes = true;
    } else {
      if (closedQuote || char === '"') throw new Error('CSV 引号格式有误，请检查导出格式。');
      cell += char;
    }
  }
  if (inQuotes) throw new Error('CSV 有未闭合的引号。');
  if (cell || record.length || closedQuote) finishRecord();

  const [header, ...rows] = records;
  const columns = header?.map(name => name.trim());
  if (!columns?.length || columns.some(name => !name) || new Set(columns).size !== columns.length) {
    throw new Error('第一行应是非空且不重复的列名。');
  }
  if (rows.some(row => row.length !== columns.length)) throw new Error('有记录的列数与表头不一致。');
  return { columns, rows };
}

export function filterRows(rows, query, column) {
  const term = query.trim().toLowerCase();
  if (!term) return rows;
  const includes = value => value.toLowerCase().includes(term);
  return rows.filter(row => column === -1 ? row.some(includes) : includes(row[column]));
}

function asNumber(value) {
  const text = value.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) return undefined;
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
}

export function columnStats(rows, column) {
  const numbers = rows.map(row => asNumber(row[column])).filter(value => value !== undefined);
  if (!numbers.length) return { count: 0, sum: null, mean: null };
  const scale = numbers.reduce((max, value) => Math.max(max, Math.abs(value)), 0) || 1;
  const normalized = numbers.reduce((total, value) => total + value / scale, 0);
  const sum = normalized * scale;
  const mean = Number.isFinite(sum) ? sum / numbers.length : normalized / numbers.length * scale;
  return { count: numbers.length, sum, mean };
}

export function exportCsv(columns, rows) {
  const escape = value => {
    // 保持工作簿中以公式符号开头的文本为文本，同时保留合法数值。
    const text = /^[\s]*[=+@-]|^[\t\r\n]/.test(value) && asNumber(value) === undefined ? "'" + value : value;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return '\uFEFF' + [columns, ...rows].map(row => row.map(escape).join(',')).join('\r\n') + '\r\n';
}
