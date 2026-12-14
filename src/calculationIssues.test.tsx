import {describe, expect, it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {CalculationIssues, calculationNotes, notePages} from './CalculationIssues';
import {SummaryCards, PortfolioTable} from './components';
import AllocationMetrics from './AllocationMetrics';
import {date, defaultReport, percent} from './domain';
import {readReportDocument} from './reportDocument';
import type {CalcIssue, PortfolioRow, Summary, AllocationRow} from './types';

const issue: CalcIssue = {
  account_id: 1, account_name: 'Investice', product_id: 4, product_title: 'Fond Alfa',
  account_product_id: 8, currency_code: 'EUR', severity: 'error', issue: 'missing_rate',
  detail: null, as_of_date: '2026-11-30',
};
const gap = 'úseky bez vyhodnocení: 2026-01-01 až 2026-02-01; TWR chybí za období: celé, 1 rok';
const holding = {...issue, id: 8, end_value: '100', end_value_date: '2026-11-24', total_gain: '10',
  portfolio_weight: '1', twr: null, twr_gap: gap, twr_1y: null, twr_3y: '0'} as PortfolioRow;

describe('Calculation problems and valuation dates', () => {
  it('explains skipped holdings even when no summary or portfolio was calculated', () => {
    const notes = calculationNotes({summary: null, portfolio: [], issues: [
      {...issue, severity: 'warning', issue: 'artificial_withdrawal', detail: 'Zůstatek 120 EUR'},
      issue, {...issue, issue: 'no_valuation', account_name: null, product_title: null},
    ]});
    const html = renderToStaticMarkup(<CalculationIssues notes={notes}/>);
    for (const label of ['Chyba', 'Upozornění', 'Fond Alfa', 'Investice', 'Produkt #4', 'Účet #1', 'držba #8',
      'není zahrnuta', 'měnový kurz', 'Chybí ocenění', 'odhad závěrečného výběru', '120 EUR']) expect(html).toContain(label);
    expect(html.indexOf('Chyba')).toBeLessThan(html.indexOf('Upozornění'));
    expect(html).not.toContain('missing_rate');
  });

  it('includes the separate portfolio gap and avoids repeating the same holding gap', () => {
    const summary = {twr_gap: 'Jiné období'} as Summary;
    const notes = calculationNotes({summary, portfolio: [holding], issues: [
      {...issue, severity: 'warning', issue: 'twr_gap', detail: gap},
    ]});
    expect(notes.map(n => n.detail)).toEqual([gap, summary.twr_gap]);
    expect(calculationNotes({summary: null, portfolio: [holding], issues: []})[0].detail).toBe(gap);
  });

  it('keeps the appendix out of clean reports and paginates without dropping entries', () => {
    expect(notePages([])).toEqual([]);
    const notes = calculationNotes({summary: null, portfolio: [], issues: Array(30).fill(issue)});
    const pages = notePages(notes);
    expect(pages.length).toBeGreaterThan(1);
    expect(pages.flat()).toEqual(notes);
    const detail = gap.repeat(50);
    expect(notePages([{...notes[0], detail}]).flat().map(n => n.detail).join('')).toBe(detail);
  });

  it('distinguishes the valuation dates from the report date and preserves saved column choices', () => {
    const summary = {as_of_date: '2026-11-30', end_value_date: '2026-11-24', oldest_end_value_date: '2026-08-03'} as Summary;
    const html = renderToStaticMarkup(<SummaryCards summary={summary} currency="CZK"/>);
    expect(html).toContain(date(summary.end_value_date));
    expect(html).toContain(date(summary.oldest_end_value_date));
    expect(html).not.toContain(date(summary.as_of_date));
    const doc = defaultReport();
    expect(readReportDocument(doc).blocks.find(b => b.type === 'holdings')?.columns).toContain('end_value_date');
    doc.blocks.find(b => b.type === 'holdings')!.columns = ['product_title'];
    expect(readReportDocument(doc).blocks.find(b => b.type === 'holdings')?.columns).toEqual(['product_title']);
  });

  it('labels TWR gaps where a rate is missing and preserves an actual zero', () => {
    const html = renderToStaticMarkup(<PortfolioTable portfolio={[holding]} currency="EUR" columns={['twr', 'twr_1y', 'twr_3y', 'twr_5y', 'end_value_date']}/>);
    expect(html.match(/Mezera v TWR/g)).toHaveLength(2);
    expect(html).toContain(gap);
    expect(html).toContain(percent(0));
    expect(html).toContain('—');
    expect(html).toContain(date(holding.end_value_date));
    const row = {item_name: 'Akcie', item_code: 'EQ', twr: null, twr_gap: gap} as unknown as AllocationRow;
    const chart = renderToStaticMarkup(<AllocationMetrics rows={[row]} dimension="class" report settings={{metric: 'twr'}}/>);
    expect(chart).toContain(gap);
  });
});
