import { describe, expect, it } from 'vitest';
import { sumMetric } from './domain';
import type { Summary } from './types';
const summary = (value: string | null, currency = 'CZK') => ({ currency_code: currency, end_value: value, total_gain: value } as Summary);
describe('Advisor summary totals', () => {
  it('does not turn missing financial values into zero', () => {
    expect(sumMetric([null, summary(null)], 'total_gain', 'CZK')).toEqual({ value: null, count: 0 });
  });
  it('keeps a genuine zero and reports how many clients contribute to the total', () => {
    expect(sumMetric([summary('0'), summary(null)], 'total_gain', 'CZK')).toEqual({ value: 0, count: 1 });
  });
  it('never adds values in different currencies during a currency change', () => {
    expect(sumMetric([summary('2500'), summary('100', 'EUR')], 'end_value', 'CZK')).toEqual({ value: 2500, count: 1 });
  });
});
