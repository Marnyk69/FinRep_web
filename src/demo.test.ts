import { beforeEach, describe, expect, it, vi } from 'vitest';
import { demoRequest } from './demo';

function memoryStorage() { const values = new Map<string, string>(); return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key) }; }
beforeEach(() => { vi.stubGlobal('localStorage', memoryStorage()); vi.stubGlobal('sessionStorage', memoryStorage()); });
describe('Demo API parity for editable records', () => {
  it('supports create, edit and bulk deletion of valuations without touching other parents', async () => {
    const [one] = await demoRequest('/account-products/101/valuations', 'POST', [{ valuation_date: '2026-11-04', value: '100', currency_code: 'CZK' }]);
    const [other] = await demoRequest('/assets/1/valuations', 'POST', [{ valuation_date: '2026-11-04', value: '200', currency_code: 'CZK' }]);
    await demoRequest(`/account-products/101/valuations/${one.id}`, 'PATCH', { value: '150' });
    expect((await demoRequest('/account-products/101/valuations'))[0].value).toBe('150');
    await demoRequest('/account-products/101/valuations', 'DELETE', { ids: [one.id] });
    expect(await demoRequest('/account-products/101/valuations')).toEqual([]);
    expect((await demoRequest('/assets/1/valuations'))[0].id).toBe(other.id);
  });
  it('supports the bulk PATCH contract for flows', async () => {
    const [flow] = await demoRequest('/account-products/101/flows', 'POST', [{ flow_date: '2026-11-04', value: '100', currency_code: 'CZK', flow_type_id: 1 }]);
    await demoRequest('/account-products/101/flows', 'PATCH', [{ id: flow.id, value: '250' }]);
    expect((await demoRequest('/account-products/101/flows'))[0].value).toBe('250');
  });
  it('honors backend defaults when import omits optional flags', async () => {
    const client = await demoRequest('/clients/', 'POST', { first_name: 'Test', last_name: 'Import' });
    expect(client.is_active).toBe(true);
    const holding = await demoRequest('/accounts/11/account-products', 'POST', { product_id: 1, currency_code: 'CZK' });
    expect(holding.is_in_portfolio).toBe(true);
  });
  it('persists inclusion separately from report layouts', async () => {
    await demoRequest('/account-products/101', 'PATCH', { is_in_portfolio: false });
    const portfolio = await demoRequest('/clients/1/reports/portfolio?currency=CZK');
    expect(portfolio.some((r: any) => r.account_product_id === 101)).toBe(false);
    expect((await demoRequest('/clients/1/reports/portfolio/summary?currency=CZK')).end_value).toBe('3470000');
  });
});
