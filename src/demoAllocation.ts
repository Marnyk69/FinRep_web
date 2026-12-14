import type {AllocationDimension, AllocationRow} from './types';

// Fixed sample allocation for the first demo client.
const fixtures: Record<AllocationDimension, [string, string, string, string][]> = {
  class: [
    ['equity', 'Akcie', '3740000', '0.6619469027'],
    ['bonds', 'Dluhopisy', '980000', '0.1734513274'],
    ['real_estate', 'Nemovitostní fondy', '650000', '0.1150442478'],
    ['crypto', 'Kryptoměny', '280000', '0.0495575221'],
  ],
  currency: [
    ['EUR', 'Euro', '3740000', '0.6619469027'],
    ['CZK', 'Česká koruna', '1630000', '0.2884955752'],
    ['USD', 'Americký dolar', '280000', '0.0495575221'],
  ],
  region: [
    ['NA', 'Severní Amerika', '2825000', '0.5'],
    ['EU', 'Evropa', '2260000', '0.4'],
    ['APAC', 'Asie a Pacifik', '565000', '0.1'],
  ],
};
export function demoAllocation(clientId: number, dimension: string | null): AllocationRow[] {
  if (clientId !== 1 || (dimension !== 'class' && dimension !== 'currency' && dimension !== 'region')) return [];
  return fixtures[dimension].map(([item_code, item_name, value_czk, weight], sort_order) => ({
    advisor_id: 100, client_id: clientId, dimension, item_code, item_name, sort_order, value_czk, weight,
    as_of_date: '2026-11-03', refreshed_at: '2026-11-03T18:00:00Z',
  }));
}
