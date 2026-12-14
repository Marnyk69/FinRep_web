import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {rankedAllocationColors,chartColor,validChartColors,pieDefaults} from './chartColors';
import AllocationDonut from './AllocationDonut';
import {Allocation} from './components';
import {readReportDocument} from './reportDocument';
import {defaultReport} from './domain';
import type {AllocationRow} from './types';
const rows=[{item_code:'small',item_name:'Malá',value_czk:'10',weight:'.1'},{item_code:'big',item_name:'Velká',value_czk:'90',weight:'.9'}] as AllocationRow[];
describe('Report chart colors',()=>{
 it('assigns preferences by descending slice size without changing API rows',()=>{
  const prefs=['#426fbd','#d17a38'];
  expect(rankedAllocationColors(rows,prefs)).toEqual(['#d17a38','#426fbd']);
  expect(rows.map(r=>r.item_code)).toEqual(['small','big']);
  expect(rankedAllocationColors([...rows].reverse(),prefs)).toEqual(prefs);
  const svg=renderToStaticMarkup(<AllocationDonut rows={rows} dimension="class" chartColors={prefs}/>);
  expect(svg).toContain('fill="#d17a38"');expect(svg).toContain('fill="#426fbd"');
  const chart=renderToStaticMarkup(<Allocation rows={rows} dimension="class" chartColors={prefs}/>);
  expect(chart).toContain('background:#d17a38');expect(chart).toContain('background:#426fbd');
 });
 it('uses stable ordering for ties and safe defaults for unsupported or missing colors',()=>{
  expect(rankedAllocationColors([rows[0],{...rows[1],value_czk:'10'}],['#426fbd','#d17a38'])).toEqual(['#426fbd','#d17a38']);
  expect(validChartColors(['url(unsafe)','#426fbd',null])).toEqual(['','#426fbd','']);
  expect(chartColor(['bad'],0)).toBe(pieDefaults[0]);expect(chartColor(undefined,7)).toBe(pieDefaults[1]);
 });
 it('persists preferences through report and template document serialization',()=>{
  const doc=readReportDocument(defaultReport());const block=doc.blocks.find(b=>b.type==='allocation')!;
  block.chartColors=['#7356a6','#218b94'];
  expect(readReportDocument(JSON.parse(JSON.stringify(doc))).blocks.find(b=>b.id===block.id)?.chartColors).toEqual(block.chartColors);
 });
});
