import {describe,it,expect} from 'vitest';
import {gridGesture,positionedBlocks} from './layout';
import {makeBlock,defaultReport} from './domain';
import {readReportDocument} from './reportDocument';
describe('Free report grid',()=>{
 it('moves one block without displacing its neighbours and allows overlap',()=>{
  const a={...makeBlock('text'),x:0,y:0,width:6,height:5},b={...makeBlock('text'),x:6,y:0,width:6,height:5};
  const moved=gridGesture(a,'move',6,0);expect(moved.x).toBe(6);expect(b.x).toBe(6);
  expect(positionedBlocks([moved,b]).map(x=>[x.x,x.y])).toEqual([[6,0],[6,0]]);
 });
 it('resizes each edge and anchors the opposite side',()=>{
  const b={...makeBlock('chart'),x:3,y:5,width:6,height:8};
  expect(gridGesture(b,'w',-2,0)).toMatchObject({x:1,width:8});
  expect(gridGesture(b,'n',0,-2)).toMatchObject({y:3,height:10});
  expect(gridGesture(b,'se',2,3)).toMatchObject({x:3,y:5,width:8,height:11});
  expect(gridGesture(b,'nw',99,99)).toMatchObject({x:6,y:6,width:3,height:7});
 });
 it('preserves positions and overlap through report serialization',()=>{
  const doc=defaultReport();doc.pageCount=1;doc.blocks=doc.blocks.slice(0,2).map(b=>({...b,x:2,y:8,width:4,height:7}));
  expect(readReportDocument(JSON.parse(JSON.stringify(doc))).blocks.map(b=>[b.x,b.y,b.width,b.height])).toEqual([[2,8,4,7],[2,8,4,7]]);
 });
});
