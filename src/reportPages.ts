import type {ReportBlock,ReportDocument} from './types';
import {positionedBlocks} from './layout';
export const PAGE_STEP=32;
export const pageRows=(page:number)=>page===0?22:30;
export function fitPageBlock(b:ReportBlock):ReportBlock {
 const page=Math.max(0,Math.floor(Number.isFinite(b.page)?b.page!:0));
 const height=Math.max(2,Math.min(pageRows(page),b.height || 5));
 return {...b,page,height,y:Math.max(0,Math.min(pageRows(page)-height,b.y || 0))};
}
export function paginateReport(doc:ReportDocument):ReportDocument {
 const positioned=positionedBlocks(doc.blocks);
 if(doc.pageCount){
  const blocks=positioned.map(fitPageBlock);
  return {...doc,blocks,pageCount:Math.max(1,Math.floor(doc.pageCount),...blocks.map(b=>b.page!+1))};
 }
 // Blocks placed side by side move to a page together.
 const bands=new Map<number,ReportBlock[]>();
 for(const b of positioned){const row=b.y || 0;bands.set(row,[...(bands.get(row)||[]),b]);}
 let page=0,y=0;
 const migrated=new Map<string,ReportBlock>();
 for(const [,band] of [...bands].sort((a,b)=>a[0]-b[0])){
  const height=Math.min(30,Math.max(...band.map(b=>Math.ceil(b.height!*40/PAGE_STEP))));
  if(y+height>pageRows(page)){page++;y=0;}
  for(const b of band)migrated.set(b.id,fitPageBlock({...b,page,y,height:Math.min(30,Math.ceil(b.height!*40/PAGE_STEP))}));
  y+=height;
 }
 return {...doc,pageCount:page+1,blocks:doc.blocks.map(b=>migrated.get(b.id)!)};
}

export function removeReportPage(doc:ReportDocument,page:number):ReportDocument {
 const count=doc.pageCount || 1;
 if(!Number.isInteger(page)||page<0||page>=count)return doc;
 return {...doc,pageCount:page===0?count:count-1,blocks:doc.blocks.filter(b=>(b.page || 0)!==page).map(b=>page>0&&(b.page || 0)>page?{...b,page:b.page!-1}:b)};
}

// Splits a combined simulation block into separate blocks.
export function splitCombinedProjections(doc:ReportDocument):ReportDocument {
 let pageCount=doc.pageCount || 1;
 const ids=new Set(doc.blocks.map(b=>b.id));
 const blocks=doc.blocks.flatMap(b=>{
  if(b.type!=='projection'||b.projectionSplit)return [b];
  const page=pageCount++;
  const parts:Array<[ReportBlock['type'],string,number,number]>=[['projection_scenarios','Simulace – tabulka scénářů',0,12],['projection_details','Simulace – podklady výpočtu',12,8],['projection_excluded','Simulace – nezahrnuté části',20,10]];
  return [{...b,projectionSplit:true,height:Math.min(b.height || 15,15)},...parts.map(([type,title,y,height])=>{
   let id=`${b.id}-${type}`;while(ids.has(id))id+='-copy';ids.add(id);
   return {...b,id,type,title,page,x:0,y,width:12,height,projectionSplit:true};
  })];
 });
 return {...doc,pageCount,blocks};
}
