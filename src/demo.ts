import { defaultReport } from './domain';
import { demoAllocation } from './demoAllocation';
import {demoProjection,demoSubclasses,demoSimAllocation,demoSubclassAllocation} from './demoProjection';
import {simulationPayload} from './simulation';
import {percentageToWeight, weightToPercentage, weightDimensions, weightRowPath} from './productWeights';
import type {AllocationDimension} from './types';
import type { Client, RecordData, ReportDocument, Template } from './types';

interface DemoState { version: number; clients: Client[]; collections: Record<string, RecordData[]>; layouts: Record<string, { document: ReportDocument; revision: number }>; templates: Template[] }
const key = 'folio.demo.v1';
const shared = (id: number, name: string, extra = {}) => ({ id, name, advisor_id: null, ...extra });
function seed(): DemoState {
  const clients: Client[] = [
    { id: 1, first_name: 'Petr', last_name: 'Novák', email: 'petr.novak@example.cz', phone: '+420 777 123 456', birth_date: '1982-04-18', note: 'Dlouhodobé budování majetku. Investiční horizont 15 let. Další společná revize portfolia v prosinci.', is_active: true },
    { id: 2, first_name: 'Tereza', last_name: 'Svobodová', email: 'tereza.svobodova@example.cz', phone: '+420 777 234 567', note: 'Rezerva a dlouhodobé investice.', is_active: true },
    { id: 3, first_name: 'Martin', last_name: 'Dvořák', email: 'martin.dvorak@example.cz', phone: '+420 777 345 678', note: 'Příprava na finanční nezávislost.', is_active: true },
    { id: 4, first_name: 'Eva', last_name: 'Černá', email: 'eva.cerna@example.cz', phone: '+420 777 456 789', note: null, is_active: true },
    { id: 5, first_name: 'Jan', last_name: 'Procházka', email: 'jan.prochazka@example.cz', phone: '+420 777 567 890', note: null, is_active: true },
    { id: 6, first_name: 'Lucie', last_name: 'Veselá', email: 'lucie.vesela@example.cz', phone: '+420 777 678 901', note: null, is_active: false }
  ];
  const products = [
    { id: 1, title: 'Vanguard FTSE All-World', ticker: 'VWCE', isin: 'IE00BK5BQT80', product_class_id: 1, currency_code: 'EUR', advisor_id: null },
    { id: 2, title: 'iShares Core S&P 500', ticker: 'SXR8', isin: 'IE00B5BMR087', product_class_id: 1, currency_code: 'EUR', advisor_id: null },
    { id: 3, title: 'Conseq Invest Dluhopisový', product_class_id: 2, currency_code: 'CZK', advisor_id: null },
    { id: 4, title: 'Nemovitostní fond', product_class_id: 3, currency_code: 'CZK', advisor_id: null },
    { id: 5, title: 'Bitcoin', ticker: 'BTC', product_class_id: 4, currency_code: 'USD', advisor_id: null }
  ];
  const accounts = clients.flatMap(c => [
    { id: c.id * 10 + 1, client_id: c.id, name: 'Investiční účet', account_number: `INV-202${c.id}-001`, currency_code: 'CZK', institution_id: 1, account_type_id: 1 },
    { id: c.id * 10 + 2, client_id: c.id, name: 'Dlouhodobé investice', account_number: `DIP-202${c.id}-002`, currency_code: 'CZK', institution_id: 2, account_type_id: 2 }
  ]);
  const holdings = clients.flatMap(c => products.map((p, i) => ({ id: c.id * 100 + i + 1, account_id: c.id * 10 + (i < 2 ? 1 : 2), product_id: p.id, currency_code: p.currency_code, is_in_portfolio: true, is_managed: true, bucket_id: 1, demo_value: [2180000, 1560000, 980000, 650000, 280000][i] * [1, .74, 1.8, .52, 1.2, .36][c.id - 1], demo_factor: 1.1684, start_date: '2023-01-01' })));
  return { version: 1, clients, layouts: {}, templates: [{ id: 1, name: 'Komplexní přehled', document: defaultReport(), revision: 1, updated_at: '2026-11-01T10:00:00Z' }], collections: {
    products, accounts, 'account-products': holdings,
    liabilities: [],
    assets: [{ id: 1, client_id: 1, title: 'Byt · Praha, Vinohrady', purchase_value: '6800000', currency_code: 'CZK', asset_subclass_id: 1, purchase_date: '2020-06-01', note: 'Investiční nemovitost' }, { id: 2, client_id: 1, title: 'Sbírka umění', purchase_value: '420000', currency_code: 'CZK', asset_subclass_id: 2 }],
    institutions: [shared(1, 'Interactive Brokers'), shared(2, 'Conseq'), shared(3, 'Česká spořitelna')],
    buckets: [shared(1, 'Finanční nezávislost'), shared(2, 'Bydlení'), shared(3, 'Rezerva')],
    regions: [shared(1, 'Severní Amerika', { code: 'NA' }), shared(2, 'Evropa', { code: 'EU' }), shared(3, 'Asie a Pacifik', { code: 'APAC' })],
    'product-classes': ['Akcie', 'Dluhopisy', 'Nemovitostní fondy', 'Kryptoměny'].map((name, i) => shared(i + 1, name, { code: `PC${i}` })),
    'account-types': [shared(1, 'Investiční účet'), shared(2, 'Dlouhodobý investiční produkt')],
    'asset-classes': [shared(1, 'Nemovitosti', { code: 'RE' }), shared(2, 'Luxusní zboží', { code: 'OTHER' })],
    'asset-subclasses': [shared(1, 'Byt', { code: 'FLAT', asset_class_id: 1 }), shared(2, 'Umění', { code: 'ART', asset_class_id: 2 }), shared(3, 'Automobil', { code: 'CAR', asset_class_id: 2 }), shared(4, 'Víno', { code: 'WINE', asset_class_id: 2 })],
    'liability-types': [shared(1, 'Hypotéka', { code: 'MORTGAGE' })], 'flow-types': [shared(1, 'Vklad', { code: 'DEPOSIT' })],
    currencies: [{ id: 1, code: 'CZK', name: 'Česká koruna' }, { id: 2, code: 'EUR', name: 'Euro' }, { id: 3, code: 'USD', name: 'Americký dolar' }]
  } };
}
function read(): DemoState { try { const value = JSON.parse(localStorage.getItem(key) || 'null'); if (value?.version === 1) return value; } catch { /* reset invalid demo state */ } const value = seed(); localStorage.setItem(key, JSON.stringify(value)); return value; }
function report(s: DemoState, clientId: number, currency: string) {
  const accountIds = s.collections.accounts.filter(a => a.client_id === clientId).map(a => a.id);
  const hs = s.collections['account-products'].filter(h => accountIds.includes(h.account_id) && h.is_in_portfolio);
  // Fixed exchange rates and returns for the demo.
  const fx = currency === 'EUR' ? 1 / 25 : currency === 'USD' ? 1 / 23 : 1;
  const total = hs.reduce((sum, h) => sum + (h.demo_value || 0) * fx, 0);
  const cost = hs.reduce((sum, h) => sum + (h.demo_value || 0) * fx / (h.demo_factor || 1), 0);
  const common = { end_value_date: '2026-11-01', twr_gap: null, currency_code: currency, as_of_date: '2026-11-03', refreshed_at: '2026-11-03T18:00:00Z' };
  const portfolio = hs.map(h => { const product = s.collections.products.find(p => p.id === h.product_id); const value = (h.demo_value || 0) * fx; return { id: h.id, account_product_id: h.id, account_id: h.account_id, product_id: h.product_id, product_title: product?.title || 'Produkt', isin: product?.isin, end_value: String(value), total_gain: String(value - value / (h.demo_factor || 1)), portfolio_weight: total ? String(value / total) : null, twr: h.demo_value ? '0.1684' : null, ...common }; });
  const summary = hs.some(h => h.demo_value) ? { oldest_end_value_date: common.end_value_date, end_value: String(total), net_deposits: String(cost), total_gain: String(total - cost), income: '0', twr: '0.1684', xirr: '0.0712', twr_1y: '0.0942', twr_3y_annualized: '0.0701', twr_5y_annualized: null, product_count: hs.length, account_count: accountIds.length, ...common } : null;
  const series = summary ? Array.from({ length: 36 }, (_, i) => { const growth = .55 + i / 35 * .45; return { value_date: new Date(Date.UTC(2023, 11 + i, 1)).toISOString().slice(0, 10), value: String(total * (growth + (i === 35 ? 0 : Math.sin(i * 1.6) * .014))), net_invested: String(cost * (.6 + i / 35 * .4)), twr: String(.1684 * i / 35) }; }) : [];
  return { portfolio, summary, series };
}
export async function demoRequest(path: string, method = 'GET', body?: any): Promise<any> {
  const s = read(); const url = new URL(path, 'http://demo.local'); const parts = url.pathname.split('/').filter(Boolean); const id = Number(parts[1]);
  let nextId = Math.max(0, ...s.clients.map(r => r.id), ...s.templates.map(r => r.id), ...Object.values(s.collections).flat().map(r => r.id));
  let result: any;
  if (parts[0] === 'auth') return { id: 100, email: 'martin.poradce@example.cz', is_admin: sessionStorage.getItem('folio.demo.admin') === 'true' };
  if (parts[0] === 'product-subclasses' && method === 'GET') return demoSubclasses;
  if(parts[0] === 'clients' && (parts[2] === 'sim-allocation' || (parts[2] === 'reports' && parts[3] === 'projection'))) {
    const client=s.clients.find(c=>c.id===id); if(!client)throw new Error('Klient nebyl nalezen.');
    const storeKey=`sim-allocation-${id}`;
    const allocation=s.collections[storeKey] ?? (id===1 ? demoSimAllocation : []);
    if(parts[2] === 'sim-allocation') {
      if(method==='GET')return allocation;
      if(!client.is_active)throw new Error('Klient je archivován.');
      if(method!=='PUT' || !Array.isArray(body))throw new Error('Nepodporovaný požadavek.');
      const weights=simulationPayload(body.map(r=>({id:r.product_subclass_id,percentage:weightToPercentage(r.weight)})),demoSubclasses);
      const saved=weights.map(r=>{const sub=demoSubclasses.find(x=>x.id===r.product_subclass_id)!;return {...r,id:r.product_subclass_id,client_id:id,product_subclass_code:sub.code,product_subclass_name:sub.name,product_class_name:s.collections['product-classes'].find(c=>c.id===sub.product_class_id)?.name || '',updated_at:new Date().toISOString()};});
      s.collections[storeKey]=saved;localStorage.setItem(key,JSON.stringify(s));return saved;
    }
    if(id!==1)return {info:null,current:[],target:[],stale:false,detail:'Pro tohoto klienta není připravená simulace.'};
    const changed=allocation.length!==2 || demoSimAllocation.some(expected=>!allocation.some(row=>row.product_subclass_id===expected.product_subclass_id && row.weight===expected.weight));
    return {...demoProjection,stale:changed,detail:changed?'Rozložení bylo uloženo. Graf stále zobrazuje předchozí výpočet pro rozložení 60 % / 40 %.':demoProjection.detail};
  }
  if(parts[0] === 'clients' && parts[2] === 'reports' && parts[3] === 'allocation' && url.searchParams.get('dimension')==='subclass') return id===1 ? demoSubclassAllocation : [];
  const weightDimension = (Object.keys(weightDimensions) as AllocationDimension[]).find(d => weightDimensions[d].endpoint === parts[2]);
  if (parts[0] === 'products' && weightDimension) {
    const product = s.collections.products.find(p=>p.id===id && (p.advisor_id==null || p.advisor_id===100));
    if (!product) throw new Error('Produkt nebyl nalezen.');
    const config = weightDimensions[weightDimension];
    const list = s.collections[config.endpoint] ||= [];
    if (method === 'GET' && parts.length === 3) return list.filter(row=>row.product_id===id).sort((a,b)=>a.as_of_date.localeCompare(b.as_of_date));
    if (product.advisor_id==null && sessionStorage.getItem('folio.demo.admin')!=='true') throw new Error('Sdílené záznamy může upravovat pouze administrátor.');
    if (parts.length !== 5 || !['PUT','DELETE'].includes(method)) throw new Error('Nepodporovaná operace s vahami produktu.');
    weightRowPath(id,weightDimension,parts[3],parts[4]);
    const item = weightDimension==='currency' ? parts[3] : Number(parts[3]);
    const existing = list.find(row=>row.product_id===id && row[config.key]===item && row.as_of_date===parts[4]);
    if (method==='DELETE') {
      if (!existing) throw new Error('Váha produktu nebyla nalezena.');
      list.splice(list.indexOf(existing),1);
      localStorage.setItem(key,JSON.stringify(s)); return {message:'Product weight deleted'};
    }
    if (!(weightDimension==='class' ? demoSubclasses : s.collections[config.catalog]).some(row=>weightDimension==='currency' ? row.code===item : row.id===item)) throw new Error('Položka není v dostupném číselníku.');
    const weight = percentageToWeight(weightToPercentage(String(body?.weight)));
    const row = existing || {id:++nextId,product_id:id,[config.key]:item,as_of_date:parts[4],created_at:new Date().toISOString()};
    row.weight=weight; if(!existing)list.push(row);
    localStorage.setItem(key,JSON.stringify(s)); return row;
  }
  if (parts[0] === 'clients' && parts[2] === 'reports' && parts[3] === 'allocation') return demoAllocation(id, url.searchParams.get('dimension'));
  if (parts[0] === 'clients' && parts[2] === 'reports' && parts[3] === 'issues') return [];
  if (parts[0] === 'clients' && parts[2] === 'reports') { const r = report(s, id, url.searchParams.get('currency') || 'CZK'); return parts[4] === 'summary' ? r.summary : parts[4] === 'graph' ? r.series : r.portfolio; }
  if(parts[0]==='clients' && parts[2]==='saved-reports') {
    const list=s.collections['saved-reports'] ||= [];
    if(method==='GET')return parts[3]?list.find(r=>r.id===Number(parts[3])&&r.client_id===id):list.filter(r=>r.client_id===id);
    if(method!=='POST')throw new Error('Uložený dokument nelze změnit.');
    const saved={...body,id:++nextId,client_id:id,created_at:new Date().toISOString(),has_pdf:false};list.push(saved);localStorage.setItem(key,JSON.stringify(s));return saved;
  }
  if (parts[0] === 'clients' && parts[2] === 'report-layout') {
    if (method === 'GET') return s.layouts[id] || null;
    const current = s.layouts[id]; if (current ? current.revision !== body.revision : body.revision != null) throw new Error('Report mezitím někdo změnil. Obnovte stránku.');
    result = s.layouts[id] = { document: body.document, revision: (current?.revision || 0) + 1 };
  } else if (parts[0] === 'report-templates') {
    if (method === 'GET') return parts[1] ? s.templates.find(t=>t.id===id) : s.templates;
    if (method === 'DELETE') s.templates = s.templates.filter(t => t.id !== id);
    else { result = { id: ++nextId, name: body.name, document: body.document, revision: 1, updated_at: new Date().toISOString() }; s.templates.push(result); }
  } else {
    const nested = parts.length >= 3; const collection = nested ? parts[2] : parts[0];
    let list: any[] = collection === 'clients' ? s.clients : (s.collections[collection] ||= []);
    const parentKey = parts[0] === 'liabilities' ? 'liability_id' : parts[0] === 'clients' ? 'client_id' : parts[0] === 'accounts' ? 'account_id' : parts[0] === 'assets' ? 'asset_id' : 'account_product_id';
    const withinParent = (row: RecordData) => !nested || row[parentKey] === id;
    const matches = (row: RecordData, recordId: string | number) => withinParent(row) && (row.id === Number(recordId) || row.code === recordId);
    if (method === 'GET') {
      if (collection === 'clients' && !parts[1]) return url.searchParams.get('include_archived') === 'true' ? list : list.filter(c=>c.is_active);
      if (nested && collection === 'account-products' && parts[0] === 'clients') { const ids = s.collections.accounts.filter(a => a.client_id === id).map(a => a.id); return list.filter(h => ids.includes(h.account_id)); }
      return nested ? parts[3] ? list.find(x => matches(x, parts[3])) : list.filter(withinParent) : parts[1] ? list.find(x => matches(x, parts[1])) : list;
    }
    if (method === 'POST') {
      const defaults = collection === 'clients' ? { is_active: true, email: null, phone: null, note: null } : collection === 'account-products' ? { is_in_portfolio: true, is_managed: true, is_secured: false, is_in_decumulation: false } : {};
      const create = (row: any) => ({ ...defaults, ...row, id: ++nextId, advisor_id: url.searchParams.get('shared') === 'true' ? null : 100, ...(nested ? { [parentKey]: id } : {}) });
      result = Array.isArray(body) ? body.map(create) : create(body); list.push(...(Array.isArray(result) ? result : [result]));
    } else if (method === 'PATCH') {
      const patch = (value: any, recordId: string | number) => { const record = list.find(x => matches(x, recordId)); if (!record) throw new Error('Záznam nebyl nalezen.'); Object.assign(record, value); return record; };
      result = Array.isArray(body) ? body.map(value => patch(value, value.id)) : patch(body, parts[nested ? 3 : 1]);
    }
    else if (method === 'DELETE') {
      const ids = Array.isArray(body?.ids) ? body.ids : [parts[nested ? 3 : 1]];
      const targets = ids.map((recordId: string | number) => list.find(x => matches(x, recordId)));
      if (targets.some((row: RecordData | undefined) => !row)) throw new Error('Záznam nebyl nalezen.');
      targets.forEach((row: RecordData) => list.splice(list.indexOf(row), 1));
      if (collection === 'clients') { const ids = s.collections.accounts.filter(a => a.client_id === id).map(a => a.id); s.collections.accounts = s.collections.accounts.filter(a => a.client_id !== id); s.collections.assets = s.collections.assets.filter(a => a.client_id !== id); s.collections['account-products'] = s.collections['account-products'].filter(h => !ids.includes(h.account_id)); delete s.layouts[id]; }
      if (collection === 'accounts') s.collections['account-products'] = s.collections['account-products'].filter(h => h.account_id !== id);
      for (const child of ['flows', 'valuations']) s.collections[child] = (s.collections[child] || []).filter(row =>
        (!row.account_product_id || s.collections['account-products'].some(h => h.id === row.account_product_id)) &&
        (!row.asset_id || s.collections.assets.some(a => a.id === row.asset_id)));
    }
  }
  localStorage.setItem(key, JSON.stringify(s)); return result;
}
