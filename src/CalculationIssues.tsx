import {date} from './domain';
import type {CalcIssue, ClientData, Summary} from './types';

const reasons: Record<string, string> = {
  no_data: 'Chybí podklady pro výpočet.',
  no_valuation: 'Chybí ocenění produktu.',
  missing_rate: 'Chybí měnový kurz pro přepočet.',
  missing_withdrawal: 'Chybí závěrečný výběr a nelze ho odhadnout.',
  not_calculable: 'Výsledek nelze z dostupných údajů spočítat.',
  artificial_withdrawal: 'Výpočet používá odhad závěrečného výběru.',
  flows_before_takeover: 'Některé peněžní toky předcházejí převzetí investice.',
  income_on_accumulating: 'U akumulačního produktu jsou evidované výplaty výnosů.',
  xirr_not_found: 'Výnosnost XIRR se nepodařilo určit.',
  twr_gap: 'Kvůli mezeře v datech chybí výnosnost TWR.',
};

export interface CalculationNote {
  severity: CalcIssue['severity'];
  subject: string;
  reason: string;
  detail?: string | null;
}

function holdingLabel(row: Pick<CalcIssue, 'product_title' | 'product_id' | 'account_name' | 'account_id' | 'account_product_id'>) {
  return [row.product_title || `Produkt #${row.product_id}`, row.account_name || `Účet #${row.account_id}`, `držba #${row.account_product_id}`].join(' · ');
}

export function calculationNotes({issues, summary, portfolio}: Pick<ClientData, 'issues' | 'summary' | 'portfolio'>) {
  const gaps = new Map(portfolio.map(row => [row.account_product_id, row.twr_gap]));
  const notes: CalculationNote[] = issues.map(row => ({
    severity: row.severity, subject: holdingLabel(row),
    reason: reasons[row.issue] || 'Výpočet hlásí problém.',
    detail: row.detail || (row.issue === 'twr_gap' ? gaps.get(row.account_product_id) : null),
  }));
  // Portfolio gaps are calculated separately from the gaps of individual holdings.
  if (summary?.twr_gap) notes.push({severity: 'warning', subject: 'Celé portfolio', reason: reasons.twr_gap, detail: summary.twr_gap});
  const reported = new Set(issues.filter(i => i.issue === 'twr_gap').map(i => i.account_product_id));
  for (const row of portfolio) {
    if (row.twr_gap && !reported.has(row.account_product_id)) {
      notes.push({severity: 'warning', subject: holdingLabel(row), reason: reasons.twr_gap, detail: row.twr_gap});
    }
  }
  return notes.sort((a,b) => Number(a.severity === 'warning') - Number(b.severity === 'warning'));
}

// Keep the appendix separate from the editable grid. Reserve extra lines for long names and gaps.
export function notePages(notes: CalculationNote[]) {
  const pages: CalculationNote[][] = [];
  let remaining = 0;
  for (const note of notes) {
    const parts = note.detail?.match(/[\s\S]{1,1400}/gu) || [null];
    for (const detail of parts) {
      const lines = 4 + Math.ceil(note.subject.length / 60) + Math.ceil((detail?.length || 0) / 60);
      if (lines > remaining) {
        pages.push([]);
        remaining = 42;
      }
      pages.at(-1)!.push({...note, detail});
      remaining -= lines;
    }
  }
  return pages;
}

export function CalculationIssues({notes}: {notes: CalculationNote[]}) {
  if (!notes.length) return null;
  return <section className="calculation-issues">
    <h2>Problémy výpočtu</h2>
    <ul>{notes.map(({severity, subject, reason, detail}, index) =>
      <li className={severity} key={index}>
        <strong>{severity === 'error' ? 'Chyba' : 'Upozornění'}</strong>
        <div><b>{subject}</b><div>{severity === 'error' && 'Držba není zahrnuta do výpočtu. '}{reason}</div>
          {detail && <div className="issue-detail">{detail}</div>}
        </div>
      </li>
    )}</ul>
  </section>;
}

export function ValuationDates({summary}: {summary: Summary | null}) {
  return <div className="valuation-dates">
    <span>Poslední ocenění <strong>{date(summary?.end_value_date)}</strong></span>
    <span>Nejstarší ocenění aktivních držeb <strong>{date(summary?.oldest_end_value_date)}</strong></span>
  </div>;
}
