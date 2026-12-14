import type {AllocationDimension, RecordData, User} from './types';

export const weightDimensions = {
  class: {label: 'Podtřídy aktiv', singular: 'Podtřída aktiv', endpoint: 'subclass-weights', catalog: 'product-subclasses', key: 'product_subclass_id'},
  currency: {label: 'Měny', singular: 'Měna', endpoint: 'currency-weights', catalog: 'currencies', key: 'currency_code'},
  region: {label: 'Regiony', singular: 'Region', endpoint: 'region-weights', catalog: 'regions', key: 'region_id'},
} as const;
export interface ProductWeight {
  product_id: number;
  as_of_date: string;
  weight: string;
  created_at: string;
  product_subclass_id?: number;
  region_id?: number;
  currency_code?: string;
}
export type ProductWeights = Record<AllocationDimension, ProductWeight[]>;

export function canEditProductWeights(product: RecordData, user: User, manageShared = false): boolean {
  if (product.advisor_id == null) return user.is_admin === true || (user.is_admin === null && manageShared);
  // The API returns only the advisor's own private products.
  return user.id === null || product.advisor_id === user.id;
}

function decimal(value: string): string {
  const [integer, fraction = ''] = value.split('.');
  const tail = fraction.replace(/0+$/, '');
  return (integer.replace(/^0+(?=\d)/, '') || '0') + (tail ? `.${tail}` : '');
}
// Converts an entered percentage to the API ratio.
export function percentageToWeight(input: string): string {
  const value = input.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(value) || value.length > 64) throw new Error('Zadejte váhu od 0 do 100 %.');
  const normalized = decimal(value);
  const [integer, fraction = ''] = normalized.split('.');
  if (integer.length > 3 || Number(integer) > 100 || (integer === '100' && fraction)) throw new Error('Váha musí být od 0 do 100 %.');
  const padded = integer.padStart(3, '0');
  const result = decimal(`${padded.slice(0, -2)}.${padded.slice(-2)}${fraction}`);
  if ((result.split('.')[1] || '').length > 24) throw new Error('Váha může mít nejvýše 22 desetinných míst v procentech.');
  return result;
}
export function weightToPercentage(input: string): string {
  const parts = /^(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(String(input));
  if (!parts || Math.abs(Number(parts[3] || 0)) > 64) throw new Error('API vrátilo neplatnou váhu.');
  const digits = parts[1] + (parts[2] || '');
  const point = parts[1].length + Number(parts[3] || 0) + 2;
  return decimal(point <= 0 ? `0.${'0'.repeat(-point)}${digits}` : point >= digits.length ? digits.padEnd(point, '0') : `${digits.slice(0,point)}.${digits.slice(point)}`);
}
export function weightKey(row: ProductWeight, dimension: AllocationDimension): string {
  return String(row[weightDimensions[dimension].key]);
}
export function weightRowPath(productId: number, dimension: AllocationDimension, key: string, asOf: string): string {
  if (!Number.isSafeInteger(productId) || productId <= 0) throw new Error('Neplatný produkt.');
  if (dimension === 'currency' ? !/^[A-Z]{3}$/.test(key) : !/^[1-9]\d*$/.test(key) || !Number.isSafeInteger(Number(key))) throw new Error('Vyberte položku z číselníku.');
  const parsed = new Date(asOf);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== asOf || asOf < '1900-01-01' || asOf > '2200-12-31') throw new Error('Zadejte platné datum rozložení.');
  return `/products/${productId}/${weightDimensions[dimension].endpoint}/${encodeURIComponent(key)}/${asOf}`;
}
export const productWeightChangeKey = (mode: string, productId: number) => `folio.weights.changed.${mode}.${productId}`;
