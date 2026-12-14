import {readReportDocument} from './reportDocument';
import { demoRequest } from './demo';
import type { User, ClientData, Template, AllocationRow } from './types';

export type Mode = 'api' | 'demo';
export const session = { mode: (sessionStorage.getItem('folio.mode') || 'api') as Mode, token: sessionStorage.getItem('folio.token') || '' };
const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
export function setMode(mode: Mode) { session.mode = mode; sessionStorage.setItem('folio.mode', mode); }
export function clearSession() { session.token = ''; sessionStorage.removeItem('folio.token'); sessionStorage.removeItem('folio.mode'); sessionStorage.removeItem('folio.demo.admin'); sessionStorage.removeItem('folio.user'); }
const errors: Record<string, string> = { 'Two-factor code required': 'Zadejte kód z autentizační aplikace.', 'Database constraint violation': 'Záznam nelze uložit: zkontrolujte vazby, povinné hodnoty a duplicity.', 'Only an admin may modify shared records': 'Sdílené záznamy může upravovat pouze administrátor.', 'Invalid credentials': 'Neplatné přihlašovací údaje.', 'Report changed; reload before saving': 'Report byl mezitím změněn. Obnovte stránku před dalším uložením.' };
export class ApiError extends Error { constructor(public status: number, public detail: string) { super(errors[detail] || detail); } }
export async function request<T = any>(path: string, method = 'GET', body?: unknown, timeoutMs = 20000): Promise<T> {
  if (session.mode === 'demo') return demoRequest(path, method, body);
  let response: Response;
  try { response = await fetch(`${base}${path}`, { method, headers: { ...(session.token ? { Authorization: `Bearer ${session.token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(timeoutMs) }); }
  catch { throw new Error(method === 'GET' ? 'API není dostupné nebo požadavek trvá příliš dlouho. Zkuste obnovit data.' : 'Odpověď API se nepodařilo získat. Zápis mohl proběhnout; před opakováním obnovte data.'); }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    if (response.status === 401) { clearSession(); window.dispatchEvent(new Event('folio:expired')); }
    const detail = Array.isArray(data?.detail) ? data.detail.map((e: any) => `${e.loc?.slice(1).join('.')}: ${e.msg}`).join('; ') : data?.detail;
    throw new ApiError(response.status, detail || (response.status === 500 ? 'Server nemohl požadavek zpracovat. Zkontrolujte dostupnost databáze a migrace.' : `Požadavek selhal (${response.status}).`));
  }
  return response.status === 204 ? undefined as T : response.json();
}
export async function login(email: string, password: string, code: string): Promise<User> {
  setMode('api');
  let response: Response;
  try { response = await fetch(`${base}/auth/login`, { method: 'POST', body: new URLSearchParams({ username: email, password, ...(code ? { totp_code: code } : {}) }), signal: AbortSignal.timeout(20000) }); }
  catch { throw new Error('API není dostupné. Spusťte lokální backend nebo otevřete lokální náhled.'); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data.detail || 'Přihlášení se nezdařilo.');
  session.token = data.access_token; sessionStorage.setItem('folio.token', data.access_token);
  const user: User = { id: null, email, is_admin: null }; sessionStorage.setItem('folio.user', JSON.stringify(user)); return user;
}
export async function loadClient(id: number, currency: string): Promise<ClientData> {
  const root = `/clients/${id}`; const query = `?currency=${encodeURIComponent(currency)}`;
  const [accounts, holdings, assets, liabilities, summary, portfolio, series, classes, currencies, regions, subclasses] = await Promise.all([
    requestAll(`${root}/accounts`), requestAll(`${root}/account-products`), requestAll(`${root}/assets`), requestAll(`${root}/liabilities`),
    request(`${root}/reports/portfolio/summary${query}`), request(`${root}/reports/portfolio${query}`), request(`${root}/reports/portfolio/graph${query}`),
    request<AllocationRow[]>(`${root}/reports/allocation?dimension=class`),
    request<AllocationRow[]>(`${root}/reports/allocation?dimension=currency`),
    request<AllocationRow[]>(`${root}/reports/allocation?dimension=region`),
    request<AllocationRow[]>(`${root}/reports/allocation?dimension=subclass`)
  ]);
  const liabilitiesWithBalances=await Promise.all(liabilities.map(async l=>{const balances=await requestAll(`/liabilities/${l.id}/balances`);const latest=[...balances].sort((a,b)=>String(b.balance_date).localeCompare(String(a.balance_date))||b.id-a.id)[0];return {...l,latest_balance:latest?.balance??null,latest_balance_date:latest?.balance_date??null};}));
  return { subclasses, currency, accounts, holdings, assets, liabilities:liabilitiesWithBalances, summary, portfolio: portfolio.map((p: any) => ({...p, account_name: p.account_name || accounts.find((a: any)=>a.id===p.account_id)?.name || accounts.find((a: any)=>a.id===p.account_id)?.account_number || null})), series, allocations: {class: classes, currency: currencies, region: regions} };
}

// The login response contains only the session token.
export function sessionUser(): User | null {
  if (session.mode === 'demo') return {id:100,email:'martin.poradce@example.cz',is_admin:sessionStorage.getItem('folio.demo.admin')==='true'};
  if (!session.token) return null;
  try { const value=JSON.parse(sessionStorage.getItem('folio.user') || 'null'); return {id:null,email:typeof value?.email==='string'?value.email:'Přihlášený uživatel',is_admin:null}; } catch { return {id:null,email:'Přihlášený uživatel',is_admin:null}; }
}
export async function requestAll<T=any>(path:string):Promise<T[]> {
  if(session.mode==='demo') return request<T[]>(path);
  const rows:T[]=[]; const limit=1000;
  for(let offset=0;;offset+=limit) { const page=await request<T[]>(`${path}${path.includes('?')?'&':'?'}limit=${limit}&offset=${offset}`); rows.push(...page); if(page.length<limit) return rows; }
}
export async function loadTemplates():Promise<Template[]> {
  const summaries=await requestAll<Template>('/report-templates');
  return Promise.all(summaries.map(async t=>{const detail=await request<Template>(`/report-templates/${t.id}`);return {...detail,document:readReportDocument(detail.document)};}));
}

export async function assertClientActive(id:number) {
  const client=await request<{is_active:boolean}>(`/clients/${id}`);
  if(!client.is_active)throw new Error('Klient je archivován. Dostupný je pouze úplný dokument v archivu.');
}
export async function clientRequest<T=any>(id:number,path:string,method:string,body?:unknown,timeoutMs=20000):Promise<T> {
  await assertClientActive(id); return request<T>(path,method,body,timeoutMs);
}
