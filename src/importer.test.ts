import { describe, expect, it } from 'vitest';
import { parseFile, validateRows } from './importer';
import type { Field } from './types';

const fields: Field[] = [{ name: 'first_name', label: 'Jméno', required: true }, { name: 'value', label: 'Částka', type: 'decimal' }, { name: 'is_active', label: 'Aktivní', type: 'checkbox' }, { name: 'date', label: 'Datum', type: 'date' }, { name: 'product_id', label: 'Produkt', type: 'integer', options: [{ value: 4, label: 'Fond' }] }];
describe('Import validation', () => {
  it('preserves decimal precision and accepts Czech decimal notation', () => { const [r] = validateRows([{ first_name: 'Jan', value: '1 234,123456789123456789', is_active: 'ne', date: '2026-11-04', product_id: '4' }], fields); expect(r.errors).toEqual([]); expect(r.data.value).toBe('1234.123456789123456789'); expect(r.data.is_active).toBe(false); expect(r.data.product_id).toBe(4); });
  it('rejects unknown columns, missing fields, invalid dates, booleans and foreign references', () => { const [r] = validateRows([{ first_name: '', value: '1.2.3', date: '2026-02-31', is_active: 'yes?', product_id: '8', advisor_id: '5' }], fields); expect(r.errors).toHaveLength(6); });
  it('rejects unsafe integer identifiers', () => { expect(validateRows([{ first_name: 'J', product_id: '9007199254740993' }], fields)[0].errors).toHaveLength(1); });
  it('keeps absent optional fields absent, so backend defaults remain intact', () => { expect(validateRows([{ first_name: 'Jan' }], fields)[0].data).toEqual({ first_name: 'Jan' }); });
  it('reads UTF-8 CSV with a BOM, semicolons, quoted delimiters and multiline text', async () => { const file = new File(['\uFEFFfirst_name;value\r\n"Jan; Novák";"123,45"\r\n"Jana\nNová";10'], 'clients.csv'); const rows = await parseFile(file, fields); expect(rows).toHaveLength(2); expect(rows[0].data).toEqual({ first_name: 'Jan; Novák', value: '123.45' }); expect(rows[1].data.first_name).toBe('Jana\nNová'); });
  it('rejects duplicate CSV headers', async () => { const file = new File(['first_name;first_name\nJan;Jana'], 'bad.csv'); await expect(parseFile(file, fields)).rejects.toThrow('duplicitní'); });
  it('rejects more than 500 records', () => { expect(() => validateRows(Array(501).fill({ first_name: 'Jan' }), fields)).toThrow('500'); });
  it('reads XLSX and refuses formulas', async () => { const ExcelJS = await import('exceljs'); const book = new ExcelJS.Workbook(); const sheet = book.addWorksheet('Data'); sheet.addRow(['first_name', 'value']); sheet.addRow(['Jan', '100.99']); const buffer = await book.xlsx.writeBuffer(); const rows = await parseFile(new File([buffer as BlobPart], 'data.xlsx'), fields); expect(rows[0].data.value).toBe('100.99'); sheet.getCell('B2').value = { formula: '1+1', result: 2 }; const formulas = await book.xlsx.writeBuffer(); await expect(parseFile(new File([formulas as BlobPart], 'bad.xlsx'), fields)).rejects.toThrow('vzorce'); }, 15000);
});
