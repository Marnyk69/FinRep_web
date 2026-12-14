import type { AllocationDimension, ReportBlock, ReportDocument, Field, Summary } from './types';
import {allocationTitles} from './allocation';

export const money = (value: string | number | null | undefined, currency = 'CZK', compact = false) => value == null ? '—' : new Intl.NumberFormat('cs-CZ', { style: 'currency', currency, maximumFractionDigits: 0, ...(compact ? { notation: 'compact' as const } : {}) }).format(Number(value));
export const percent = (value: string | number | null | undefined) => value == null ? '—' : new Intl.NumberFormat('cs-CZ', { style: 'percent', maximumFractionDigits: 2, minimumFractionDigits: 1 }).format(Number(value));
export const date = (value?: string | null) => value ? new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)) : '—';
// A gap can affect the complete history while a shorter period is still usable.
export function hasTwrGap(metric: string, gap?: string | null) {
  if (!gap || !metric.startsWith('twr')) return false;
  const period = metric.match(/^twr_([135])y/)?.[1];
  const affected = gap.split('TWR chybí za období: ')[1];
  return !period || !affected || affected.split(', ').some(item => item.startsWith(period + ' '));
}

export const fullName = (client: { first_name: string; last_name: string }) => `${client.first_name} ${client.last_name}`;
export const initials = (name: string) => name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(s => s[0]).join('').toUpperCase();
export const colors = ['#3e7664', '#95ad85', '#c7d6b4', '#d7ae73', '#8b9eaf', '#d4c4c0'];
export function sumMetric(summaries: (Summary | null)[], key: 'end_value' | 'total_gain', currency: string) {
  const values = summaries.filter(s => s?.currency_code === currency && s[key] != null).map(s => Number(s![key]));
  return { value: values.length ? values.reduce((sum, value) => sum + value, 0) : null, count: values.length };
}
export const metrics = [
  { id: 'end_value', label: 'Hodnota portfolia', format: 'money', description: 'Aktuální hodnota zahrnutých investic' },
  { id: 'net_deposits', label: 'Čisté vklady', format: 'money', description: 'Vklady po odečtení výběrů' },
  { id: 'total_gain', label: 'Celkový zisk', format: 'money', description: 'Zisk včetně vyplacených příjmů' },
  { id: 'twr', label: 'Výnosnost TWR', format: 'percent', description: 'Časově vážený výnos od počátku' },
  { id: 'xirr', label: 'Výnosnost XIRR', format: 'percent', description: 'Peněžně vážený roční výnos' },
  { id: 'twr_1y', label: 'TWR za 1 rok', format: 'percent', description: 'Časově vážený výnos za poslední rok' },
  { id: 'twr_3y_annualized', label: 'TWR za 3 roky p. a.', format: 'percent', description: 'Průměrný roční výnos za 3 roky' },
  { id: 'twr_5y_annualized', label: 'TWR za 5 let p. a.', format: 'percent', description: 'Průměrný roční výnos za 5 let' },
  { id: 'income', label: 'Vyplacené příjmy', format: 'money', description: 'Příjmy z portfolia' },
  { id: 'product_count', label: 'Počet produktů', format: 'number', description: 'Počet produktů v portfoliu' }
];
export const blockNames = { heading: 'Nadpis', text: 'Textový komentář', metric: 'Metrika', chart: 'Vývoj portfolia', allocation: 'Rozložení portfolia', holdings: 'Přehled produktů', assets: 'Další majetek', liabilities: 'Závazky', comparison: 'Aktuální vs navržené rozložení', suballocation: 'Rozložení podle podtříd aktiv', projection: 'Simulovaný vývoj – graf', projection_scenarios:'Simulace – tabulka scénářů', projection_details:'Simulace – podklady výpočtu', projection_excluded:'Simulace – nezahrnuté části' };
export function makeBlock(type: ReportBlock['type']): ReportBlock {
  return { id: crypto.randomUUID(), projectionSplit:true, type, title: blockNames[type], content: type === 'text' ? 'Prostor pro váš komentář ke klientovu portfoliu.' : '', width: type === 'metric' ? 4 : type === 'allocation' ? 6 : 12, size: 'medium', metric: 'end_value', chart: 'value' };
}
export function defaultReport(): ReportDocument {
  return { title: 'Váš majetek v souvislostech', subtitle: 'Osobní přehled investic a majetku', currency: 'CZK', blocks: [
    ...['end_value', 'net_deposits', 'total_gain'].map(metric => ({ ...makeBlock('metric'), metric, title: metrics.find(m => m.id === metric)!.label })),
    { ...makeBlock('chart'), width: 12 }, makeAllocationBlock('class'),
    { ...makeBlock('text'), title: 'Komentář poradce', width: 12 },
    makeAllocationBlock('currency'), makeAllocationBlock('region'), makeBlock('suballocation'), makeBlock('comparison'), makeBlock('projection'), makeBlock('projection_scenarios'), makeBlock('projection_details'), makeBlock('projection_excluded'), makeBlock('holdings')
  ] };
}
export function makeAllocationBlock(dimension: AllocationDimension): ReportBlock {
  return {...makeBlock('allocation'), dimension, title: allocationTitles[dimension], ...(dimension === 'class' ? {width:12,height:13} : {})};
}
export const clientFields: Field[] = [
  { name: 'first_name', label: 'Jméno', required: true }, { name: 'last_name', label: 'Příjmení', required: true },
  { name: 'email', label: 'E-mail', type: 'email' }, { name: 'phone', label: 'Telefon', type: 'tel' },
  { name: 'birth_date', label: 'Datum narození', type: 'date' },
  { name: 'note', label: 'Poznámka', type: 'textarea' }
];
export const catalogNames: Record<string, string> = { products: 'Produkty', institutions: 'Instituce', buckets: 'Buckets', regions: 'Regiony', 'product-classes': 'Třídy produktů', 'account-types': 'Typy účtů', 'asset-classes': 'Skupiny majetku', 'asset-subclasses': 'Typy majetku', 'liability-types': 'Typy závazků', 'flow-types': 'Typy toků', currencies: 'Měny' };
export const catalogKeys = Object.keys(catalogNames);
export const isDictionary = (key: string) => !['products', 'institutions', 'buckets'].includes(key);
