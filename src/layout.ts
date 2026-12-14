import type { ReportBlock } from './types';
export const GRID_COLUMNS=12;
export const ROW_HEIGHT=32;
export const GRID_GAP=8;
export function positionedBlocks(blocks:ReportBlock[]):ReportBlock[] {
  let bottom=0,cursor=0,row=0,rowHeight=0;
  const unpositioned=blocks.every(b=>!Number.isFinite(b.x)||!Number.isFinite(b.y));
  return blocks.map(b=>{
    const width=blockColumns(b),height=blockRows(b);
    const positioned=Number.isFinite(b.x)&&Number.isFinite(b.y);
    if(unpositioned && cursor+width>12){row+=rowHeight;cursor=0;rowHeight=0;}
    const x=positioned?Math.max(0,Math.min(12-width,Math.round(b.x!))):unpositioned?cursor:0;
    const y=positioned?Math.max(0,Math.round(b.y!)):unpositioned?row:bottom;
    if(unpositioned){cursor+=width;rowHeight=Math.max(rowHeight,height);}
    bottom=Math.max(bottom,y+height);
    return {...b,x,y,width,height};
  });
}
export function gridGesture(b:ReportBlock,edge:string,dx:number,dy:number):ReportBlock {
  let x=b.x||0,y=b.y||0,w=blockColumns(b),h=blockRows(b);
  if(edge==='move')return {...b,x:Math.max(0,Math.min(12-w,x+dx)),y:Math.max(0,y+dy)};
  if(edge.includes('e'))w=Math.max(3,Math.min(12-x,w+dx));
  if(edge.includes('s'))h=Math.max(minimumRows(b),Math.min(32,h+dy));
  if(edge.includes('w')){const next=Math.max(0,Math.min(x+w-3,x+dx));w+=x-next;x=next;}
  if(edge.includes('n')){const next=Math.max(0,Math.min(y+h-minimumRows(b),Math.max(y+h-32,y+dy)));h+=y-next;y=next;}
  return {...b,x,y,width:w,height:h};
}
export const REORDER_DELAY=260;
const heights: Record<string,number>={heading:2,text:5,metric:4,chart:9,allocation:8,holdings:8,assets:6,liabilities:6,projection:15,projection_scenarios:12,projection_details:8,projection_excluded:8};
export const minimumRows=(b:ReportBlock)=>(({chart:7,allocation:10,suballocation:10,comparison:18,projection:12,projection_scenarios:10,projection_details:6,projection_excluded:6,holdings:10,metric:4} as Record<string,number>)[b.type] || 2);
export const blockRows=(b:ReportBlock)=> Math.max(minimumRows(b),Math.min(32,Math.round(typeof b.height==='number'&&Number.isFinite(b.height)&&b.height>0?b.height:heights[b.type] || 5)));
export const blockColumns=(b:ReportBlock)=> Math.max(3,Math.min(12,Math.round(typeof b.width==='number'&&Number.isFinite(b.width)?b.width:12)));
export function snapSize(width:number,height:number,dx:number,dy:number,columnStep:number) {
  return {width:Math.max(3,Math.min(12,width+Math.round(dx/columnStep))),height:Math.max(2,Math.min(32,height+Math.round(dy/(ROW_HEIGHT+GRID_GAP))))};
}
export function moveBlock(blocks:ReportBlock[],id:string,targetId:string) {
  const from=blocks.findIndex(b=>b.id===id),to=blocks.findIndex(b=>b.id===targetId);
  if(from<0 || to<0 || from===to) return blocks;
  const next=[...blocks]; const [block]=next.splice(from,1); next.splice(to,0,block); return next;
}
// A block settles only after staying over one target for the whole delay.
export class MagneticDwell {
  private target=''; private timer:ReturnType<typeof setTimeout>|null=null;
  constructor(private settle:(id:string)=>void){}
  hover(id:string){if(id===this.target)return;this.cancel();this.target=id;if(id)this.timer=setTimeout(()=>{this.timer=null;this.settle(id);},REORDER_DELAY);}
  cancel(){if(this.timer)clearTimeout(this.timer);this.timer=null;this.target='';}
}
