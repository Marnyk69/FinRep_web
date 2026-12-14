import type {AllocationDimension} from './types';

export const allocationTitles: Record<AllocationDimension, string> = {
  class: 'Rozložení podle tříd aktiv',
  currency: 'Rozložení podle měn',
  region: 'Rozložení podle regionů',
};

export const allocationLabels: Record<AllocationDimension, string> = {
  class: 'Podle tříd aktiv',
  currency: 'Podle měn',
  region: 'Podle regionů',
};
export function allocationDimension(value: unknown): AllocationDimension {
  return value === 'currency' || value === 'region' ? value : 'class';
}
export function allocationCountLabel(dimension: AllocationDimension, count: number): string {
  const forms = {class: ['třída aktiv', 'třídy aktiv', 'tříd aktiv'], currency: ['měna', 'měny', 'měn'], region: ['region', 'regiony', 'regionů']};
  return forms[dimension][count === 1 ? 0 : count >= 2 && count <= 4 ? 1 : 2];
}
