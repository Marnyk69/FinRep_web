import {describe,it,expect} from 'vitest';
import {paginateReport,pageRows,fitPageBlock,removeReportPage} from './reportPages';
import {defaultReport,makeBlock} from './domain';
import {readReportDocument} from './reportDocument';
describe('A4 report pages',()=>{
 it('places reports without page coordinates onto pages without losing blocks',()=>{
  const old=defaultReport(),doc=paginateReport(old);
  expect(doc.blocks.map(b=>b.id)).toEqual(old.blocks.map(b=>b.id));
  expect(doc.pageCount).toBeGreaterThan(1);
  for(const b of doc.blocks){expect(b.y!+b.height!).toBeLessThanOrEqual(pageRows(b.page!));expect(b.y).toBeGreaterThanOrEqual(0);}
 });
 it('retains empty pages, overlap and exact geometry through saving and reopening',()=>{
  const b={...makeBlock('text'),page:2,x:3,y:5,width:6,height:8};
  const doc={...defaultReport(),pageCount:7,blocks:[b,{...b,id:'overlap'}]};
  const saved=readReportDocument(JSON.parse(JSON.stringify(doc)));
  expect(saved.pageCount).toBe(7);expect(saved.blocks).toEqual(doc.blocks);
  expect(paginateReport(saved)).toEqual(saved);
 });
 it('clamps a moved block to the target page without moving another block',()=>{
  const b={...makeBlock('text'),page:0,x:3,y:29,width:6,height:8};
  expect(fitPageBlock(b)).toMatchObject({page:0,y:14,height:8,x:3});
  expect(fitPageBlock({...b,page:2})).toMatchObject({page:2,y:22,height:8});
 });
 it('removes a populated page and renumbers later pages without changing their geometry',()=>{
  const blocks=[0,1,2].map(page=>({...makeBlock('text'),id:`p${page}`,page,x:2,y:3,width:6,height:5}));
  const doc={...defaultReport(),pageCount:3,blocks};
  const result=removeReportPage(doc,1);
  expect(result.pageCount).toBe(2);expect(result.blocks).toEqual([blocks[0],{...blocks[2],page:1}]);
  expect(readReportDocument(JSON.parse(JSON.stringify(result))).blocks).toEqual(result.blocks);
  expect(doc.blocks).toHaveLength(3);
 });
 it('only clears page one and preserves later page numbers',()=>{
  const first={...makeBlock('text'),page:0},last={...makeBlock('text'),page:1};
  const doc={...defaultReport(),pageCount:2,blocks:[first,last]};
  expect(removeReportPage(doc,0)).toMatchObject({pageCount:2,blocks:[last]});
  expect(removeReportPage({...doc,pageCount:1,blocks:[first]},0)).toMatchObject({pageCount:1,blocks:[]});
  expect(removeReportPage(doc,5)).toBe(doc);
 });
 it('splits a combined simulation block once while preserving neighbouring blocks and page coordinates',()=>{
  const old={...makeBlock('projection'),projectionSplit:undefined,id:'combined',page:1,x:0,y:0,width:12,height:28};
  const neighbour={...makeBlock('text'),page:0,x:3,y:4,width:6,height:5};
  const split=readReportDocument({...defaultReport(),pageCount:2,blocks:[old,neighbour]});
  expect(split.blocks.find(b=>b.id===neighbour.id)).toEqual(neighbour);
  expect(split.blocks.filter(b=>b.type.startsWith('projection'))).toHaveLength(4);
  expect(split.pageCount).toBe(3);
  expect(readReportDocument(JSON.parse(JSON.stringify(split)))).toEqual(split);
  const removed={...split,blocks:split.blocks.filter(b=>b.type!=='projection_excluded')};
  expect(readReportDocument(removed).blocks.some(b=>b.type==='projection_excluded')).toBe(false);
 });
});
