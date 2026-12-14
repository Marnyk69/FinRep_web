import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import OverviewAllocation from './OverviewAllocation';
import type {AllocationRow} from './types';
describe('Overview allocation',()=>{
 it('uses the shared printable SVG and renders without settings',()=>{
  const rows=[{item_code:'a',item_name:'Akcie',value_czk:'80',weight:'.8'},{item_code:'b',item_name:'Dluhopisy',value_czk:'20',weight:'.2'}] as AllocationRow[];
  const html=renderToStaticMarkup(<OverviewAllocation rows={rows} dimension="class"/>);
  expect(html).toContain('allocation-donut-svg');expect(html.match(/<path /g)).toHaveLength(2);
  expect(html).not.toMatch(/<select|<button|<details/);
 });
});
