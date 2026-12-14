import Papa from 'papaparse';
import type { Field } from './types';

export interface ImportRow { line: number; data: Record<string, any>; errors: string[]; status: 'ready' | 'saved' | 'error'; message?: string }
export function validateRows(raw: Record<string, unknown>[], fields: Field[]): ImportRow[] {
  if (raw.length > 500) throw new Error('Jeden import může obsahovat nejvýše 500 řádků. Rozdělte soubor.');
  const allowed = new Set(fields.map(f => f.name));
  return raw.map((row, index) => {
    const errors: string[] = []; const data: Record<string, any> = {};
    for (const key of Object.keys(row)) if (!allowed.has(key)) errors.push(`Neznámý sloupec „${key}“.`);
    for (const field of fields) {
      const rawValue = row[field.name]; let value = rawValue == null ? '' : String(rawValue).trim();
      if (!value) { if (field.required) errors.push(`Chybí ${field.label}.`); continue; }
      if (field.type === 'integer') { if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) errors.push(`${field.label}: očekává se celé kladné číslo.`); else data[field.name] = Number(value); }
      else if (field.type === 'decimal') { value = value.replace(/[\s\u00a0]/g, '').replace(',', '.'); if (!/^-?\d+(\.\d+)?$/.test(value)) errors.push(`${field.label}: neplatná částka.`); else data[field.name] = value; }
      else if (field.type === 'checkbox') { if (/^(true|1|ano)$/i.test(value)) data[field.name] = true; else if (/^(false|0|ne)$/i.test(value)) data[field.name] = false; else errors.push(`${field.label}: použijte true nebo false.`); }
      else if (field.type === 'date') { const parsed = new Date(value); if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) errors.push(`${field.label}: použijte platné datum RRRR-MM-DD.`); else data[field.name] = value; }
      else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.push(`${field.label}: neplatný e-mail.`);
      else data[field.name] = value;
      if (field.options && data[field.name] !== undefined && !field.options.some(o => String(o.value) === String(data[field.name]))) errors.push(`${field.label}: hodnota není v dostupném číselníku.`);
    }
    return { line: index + 2, data, errors, status: 'ready' };
  });
}
export async function parseFile(file: File, fields: Field[]): Promise<ImportRow[]> {
  if (file.size > 5 * 1024 * 1024) throw new Error('Maximální velikost souboru je 5 MB.');
  let raw: Record<string, unknown>[];
  if (/\.csv$/i.test(file.name)) {
    const result = Papa.parse<Record<string, unknown>>(await file.text(), { header: true, skipEmptyLines: 'greedy', transformHeader: h => h.replace(/^\uFEFF/, '').trim() });
    if (result.errors.length) throw new Error(`Neplatné CSV: ${result.errors[0].message}`);
    if (result.meta.renamedHeaders && Object.keys(result.meta.renamedHeaders).length) throw new Error('Hlavička obsahuje duplicitní sloupce.');
    raw = result.data;
  } else if (/\.xlsx$/i.test(file.name)) {
    const ExcelJS = await import('exceljs'); const book = new ExcelJS.Workbook(); await book.xlsx.load(await file.arrayBuffer());
    const sheet = book.worksheets[0]; if (!sheet || sheet.rowCount < 2) throw new Error('První list neobsahuje data.');
    if (sheet.rowCount > 501) throw new Error('Jeden import může obsahovat nejvýše 500 řádků.');
    const headers: string[] = []; sheet.getRow(1).eachCell({ includeEmpty: true }, cell => headers.push(cell.text.trim()));
    if (new Set(headers).size !== headers.length || headers.some(h => !h)) throw new Error('Hlavička musí mít unikátní neprázdné názvy.');
    raw = []; sheet.eachRow((row, number) => { if (number === 1) return; const record: Record<string, unknown> = {}; headers.forEach((h, i) => { const cell = row.getCell(i + 1); if (cell.type === ExcelJS.ValueType.Formula) throw new Error(`Řádek ${number}: vzorce nejsou povoleny; vložte hodnoty.`); record[h] = cell.value instanceof Date ? cell.value.toISOString().slice(0, 10) : cell.text; }); raw.push(record); });
  } else throw new Error('Vyberte soubor .csv nebo .xlsx.');
  if (!raw.length) throw new Error('Soubor neobsahuje žádné datové řádky.');
  return validateRows(raw, fields);
}
export function example(field: Field) { if (field.options?.length) return field.options[0].value; if (field.type === 'checkbox') return true; if (field.type === 'date') return '2026-11-01'; if (field.type === 'decimal') return '100000.00'; if (field.type === 'integer') return 1; if (field.type === 'email') return 'jan.novak@example.cz'; if (field.name === 'first_name') return 'Jan'; if (field.name === 'last_name') return 'Novák'; if (field.name === 'currency_code') return 'CZK'; if (field.name === 'phone') return '+420777123456'; return 'Ukázkový záznam'; }
function download(blob: Blob, name: string) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
export async function downloadTemplate(fields: Field[], format: 'csv' | 'xlsx') {
  const row = Object.fromEntries(fields.map(f => [f.name, example(f)]));
  if (format === 'csv') download(new Blob(['\uFEFF' + Papa.unparse([row], { delimiter: ';' })], { type: 'text/csv;charset=utf-8' }), 'fintest-sablona.csv');
  else { const ExcelJS = await import('exceljs'); const book = new ExcelJS.Workbook(); const sheet = book.addWorksheet('Import'); sheet.columns = fields.map(f => ({ header: f.name, key: f.name, width: 25 })); sheet.addRow(row); sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF163C35' } }; download(new Blob([await book.xlsx.writeBuffer() as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'fintest-sablona.xlsx'); }
}
