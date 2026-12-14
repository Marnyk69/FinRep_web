import {chartColor,barDefaults} from './chartColors';
import {useEffect,useState} from 'react';
import {BarChart,Bar,CartesianGrid,XAxis,YAxis,Tooltip,ResponsiveContainer,ReferenceLine,Cell} from 'recharts';
import {Allocation,Empty} from './components';
import {hasTwrGap,money,percent} from './domain';
import type {AllocationDimension,AllocationRow} from './types';

export const allocationMetrics = [
  ['value_czk','Hodnota portfolia'],['initial_value','Počáteční hodnota'],['deposits','Vklady'],['withdrawals','Výběry'],['net_deposits','Čisté vklady'],['income','Příjmy'],['total_gain','Zisk / ztráta'],['twr','TWR'],['xirr','XIRR'],['twr_annualized','TWR ročně'],
] as const;
export function allocationMetricKey(metric:string,period:string) {
  return period==='all'?metric:`${metric==='total_gain'?'gain':metric}_${period}`;
}
export default function AllocationMetrics({rows,dimension,settings,onSettings,report=false,chartColors}: {chartColors?:string[];rows:AllocationRow[];dimension:AllocationDimension;report?:boolean;settings?:{metric?:string;period?:string;chart?:'pie'|'bar'|'vertical'};onSettings?:(value:{metric:string;period:string})=>void}) {
  const [metric,setMetric]=useState(settings?.metric || 'value_czk'),[period,setPeriod]=useState(settings?.period || 'all');
  useEffect(()=>{setMetric(settings?.metric || 'value_czk');setPeriod(settings?.period || 'all');},[settings?.metric,settings?.period]);
  const allowed=period==='all'?allocationMetrics:allocationMetrics.filter(([key])=>['initial_value','net_deposits','income','total_gain','twr','xirr'].includes(key));
  const key=allocationMetricKey(metric,period), rate=metric.startsWith('twr')||metric==='xirr';
  const data=rows.map(row=>({name:row.item_name,value:row[key]==null?null:Number(row[key])}));
  const vertical=settings?.chart==='vertical';
  const format=(value:number|null)=>rate?percent(value):money(value,'CZK');
  return <div className="allocation-metrics">{!report && <div className="allocation-controls no-print"><label className="field"><span>Období metriky</span><select value={period} onChange={e=>{const next=e.target.value;const m=next!=='all'&&!['initial_value','net_deposits','income','total_gain','twr','xirr'].includes(metric)?'total_gain':metric;onSettings?.({metric:m,period:next});setPeriod(e.target.value);if(e.target.value!=='all'&&!['initial_value','net_deposits','income','total_gain','twr','xirr'].includes(metric))setMetric('total_gain');}}><option value="all">Celé období</option><option value="1y">1 rok</option><option value="3y">3 roky</option><option value="5y">5 let</option></select></label><label className="field"><span>Zobrazovaná metrika</span><select value={metric} onChange={e=>{setMetric(e.target.value);onSettings?.({metric:e.target.value,period});}}>{allowed.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>}
    <p className="allocation-caption">{allocationMetrics.find(([id])=>id===metric)?.[1]} · {period==='all'?'celé období':period==='1y'?'1 rok':period==='3y'?'3 roky':'5 let'}</p>
    {metric==='value_czk'&&(!settings?.chart||settings.chart==='pie')?<Allocation rows={rows} dimension={dimension} chartColors={chartColors}/>:<>
      <p className="allocation-note">{rate?'Srovnání výnosových sazeb; procenta nejsou podíly na celkovém výnosu.':'Částky podle alokace v CZK, včetně záporných hodnot.'}</p>
      {data.some(r=>r.value!==null)?<div className="allocation-bars" style={{minHeight:vertical?240:Math.max(180,data.length*32),height:report?undefined:Math.max(240,data.length*42)}}><ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout={vertical?"horizontal":"vertical"} margin={{left:5,right:25,bottom:vertical?30:0}}><CartesianGrid horizontal={vertical} vertical={!vertical} strokeDasharray="3 4"/>{vertical?<><XAxis type="category" dataKey="name" interval={0} angle={-25} textAnchor="end" height={80} tick={{fontSize:11}}/><YAxis type="number" width={85} tickFormatter={v=>rate?percent(v):money(v,'CZK',true)}/><ReferenceLine y={0} stroke="#777"/></>:<><XAxis type="number" tickFormatter={v=>rate?percent(v):money(v,'CZK',true)}/><YAxis type="category" dataKey="name" width={130} tick={{fontSize:11}}/><ReferenceLine x={0} stroke="#777"/></>}<Tooltip formatter={v=>format(Number(v))}/><Bar dataKey="value" name={allocationMetrics.find(([id])=>id===metric)?.[1]} isAnimationActive={false}>{data.map((r,i)=><Cell key={i} fill={chartColor(chartColors,r.value!==null&&r.value<0?1:0,barDefaults)}/>)}</Bar></BarChart></ResponsiveContainer></div>:<Empty title="Metrika není dostupná">API pro toto období nevrátilo hodnoty.</Empty>}
      <div className="allocation-legend">{data.map((r,i)=><div key={i}><span>{r.name}</span><strong>{format(r.value)}</strong></div>)}</div>
      {rows.filter(row => row[key] == null && hasTwrGap(key, row.twr_gap)).map(row =>
        <div className="twr-gap" key={row.item_code}>{row.item_name} · Mezera v TWR – {row.twr_gap}</div>
      )}
    </>}
  </div>;
}
