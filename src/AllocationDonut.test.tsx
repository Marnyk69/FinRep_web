import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import AllocationDonut from './AllocationDonut';
import type {AllocationRow} from './types';
const rows=[{item_code:'a',item_name:'Akcie',value_czk:'100',weight:'0.1234'},{item_code:'b',item_name:'Dluhopisy',value_czk:'100',weight:null}] as AllocationRow[];
describe('Print-safe allocation SVG',()=>{
 it('renders paths, labels and connector lines without browser measurement or chart initialization',()=>{
  const html=renderToStaticMarkup(<AllocationDonut rows={rows} dimension="class"/>);
  expect(html).toContain('viewBox="0 0 400 320"');expect(html.match(/<path /g)).toHaveLength(2);
  expect(html.match(/<polyline /g)).toHaveLength(2);expect(html).toContain('12,34');expect(html).toContain('—');
  expect(html).not.toContain('NaN');expect(html).not.toContain('recharts');expect(html).toContain('preserveAspectRatio="xMidYMid meet"');
 });
 it('renders a complete ring for a single positive category and ignores invalid geometry',()=>{
  const html=renderToStaticMarkup(<AllocationDonut rows={[rows[0],{...rows[1],value_czk:'0'}]} dimension="class"/>);
  expect(html).toContain('<circle');expect(html).not.toContain('<path');expect(html).not.toContain('NaN');
 });
});
