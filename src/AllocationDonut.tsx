import {rankedAllocationColors} from './chartColors';
import {allocationCountLabel} from './allocation';
import {colors,money,percent} from './domain';
import type {AllocationRow,AllocationDimension} from './types';

// Chart geometry only; weights and values come from the API.
export default function AllocationDonut({rows,dimension,chartColors}:{rows:AllocationRow[];dimension:AllocationDimension;chartColors?:string[]}) {
 const palette=rankedAllocationColors(rows,chartColors);
 const positive=rows.map((row,index)=>({row,index,value:Number(row.value_czk)})).filter(d=>Number.isFinite(d.value)&&d.value>0);
 const total=positive.reduce((sum,d)=>sum+d.value,0);
 const height=Math.max(320,positive.length*20+40),cx=200,cy=height/2,outer=105,inner=64;
 const point=(radius:number,angle:number)=>[cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)];
 let angle=-Math.PI/2;
 const sectors=positive.map(d=>{const start=angle,end=angle+d.value/total*Math.PI*2;angle=end;const mid=(start+end)/2;return {...d,start,end,mid,labelY:point(125,mid)[1],right:Math.cos(mid)>=0};});
 for(const right of [true,false]){
  const side=sectors.filter(s=>s.right===right).sort((a,b)=>a.labelY-b.labelY);
  side.forEach((s,i)=>{s.labelY=Math.max(18,s.labelY,i?side[i-1].labelY+19:18);});
  for(let i=side.length-1;i>=0;i--)side[i].labelY=Math.min(side[i].labelY,i===side.length-1?height-18:side[i+1].labelY-19);
 }
 return <svg className="allocation-donut-svg" viewBox={`0 0 400 ${height}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Rozložení portfolia – podíly podle API">
  {sectors.map(s=>{
   const gap=sectors.length>1?Math.min(.025,(s.end-s.start)/8):0,start=s.start+gap,end=s.end-gap;
   const a=point(outer,start),b=point(outer,end),c=point(inner,end),d=point(inner,start),large=end-start>Math.PI?1:0;
   const path=`M ${a} A ${outer} ${outer} 0 ${large} 1 ${b} L ${c} A ${inner} ${inner} 0 ${large} 0 ${d} Z`;
   const tip=point(outer+2,s.mid),elbow=point(119,s.mid),labelX=s.right?383:17;
   return <g key={s.index}>
    {sectors.length===1?<circle cx={cx} cy={cy} r={(outer+inner)/2} fill="none" stroke={palette[s.index]} strokeWidth={outer-inner}/>:<path d={path} fill={palette[s.index]}/>}
    <title>{`${s.row.item_name}: ${percent(s.row.weight)} · ${money(s.row.value_czk,'CZK')}`}</title>
    <polyline points={`${tip} ${elbow} ${s.right?labelX-4:labelX+4},${s.labelY}`} fill="none" stroke={palette[s.index]} strokeWidth="1"/>
    <text x={labelX} y={s.labelY-4} textAnchor={s.right?'end':'start'} fontSize="13" fill="#40594b">{percent(s.row.weight)}</text>
   </g>;
  })}
  <text x={cx} y={cy-2} textAnchor="middle" fontSize="28" fontWeight="600" fill="#385b49">{rows.length}</text>
  <text x={cx} y={cy+20} textAnchor="middle" fontSize="12" fill="#617763">{allocationCountLabel(dimension,rows.length)}</text>
 </svg>;
}
