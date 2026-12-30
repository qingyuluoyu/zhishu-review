import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCsv, columnStats, filterRows, exportCsv } from './analysis.mjs';

test('UTF-8 BOM、引号、逗号和换行能正确读取', () => {
  const data = parseCsv('\uFEFF区域,工单,说明\r\n华东,3,"第一行,接着""核对""\n第二行"\r\n华南,5,已完成');
  assert.deepEqual(data.columns, ['区域', '工单', '说明']);
  assert.deepEqual(data.rows[0], ['华东', '3', '第一行,接着"核对"\n第二行']);
  assert.deepEqual(columnStats(filterRows(data.rows, '华东', 0), 1), { count: 1, sum: 3, mean: 3 });
});

test('缺失值与文本不参加数值统计', () => {
  assert.deepEqual(columnStats([[''], ['无'], ['0'], ['-4'], ['6']], 0), { count: 3, sum: 2, mean: 2 / 3 });
});

test('列名和记录形状校验', () => {
  assert.throws(() => parseCsv('区域,区域\n北京,3'));
  assert.throws(() => parseCsv('区域,工单\n北京'));
  assert.throws(() => parseCsv('区域,工单\n北京,"未闭合'));
});

test('导出的字段可以再次读取', () => {
  const data = parseCsv(exportCsv(['名称', '数值'], [['名称带逗号,与引号"', '-4']]));
  assert.deepEqual(data.rows, [['名称带逗号,与引号"', '-4']]);
});
