import {date,money,percent} from './domain';
import type {PortfolioRow} from './types';
export const portfolioColumns=[
  {id:'product_title',label:'Produkt',format:'text'},{id:'account_name',label:'Účet',format:'text'},{id:'isin',label:'ISIN',format:'text'},{id:'currency_code',label:'Měna',format:'text'},
  ...[['end_value','Aktuální hodnota'],['initial_value','Počáteční hodnota'],['deposits','Vklady'],['withdrawals','Výběry'],['net_deposits','Čisté vklady'],['income','Příjmy'],['total_gain','Zisk / ztráta']].map(([id,label])=>({id,label,format:'money'})),
  ...[['twr','TWR'],['xirr','XIRR'],['twr_annualized','TWR p. a.'],['portfolio_weight','Podíl v portfoliu'],['ownership_share','Vlastnický podíl']].map(([id,label])=>({id,label,format:'percent'})),
  {id:'money_multiple',label:'Násobek investice',format:'number'},{id:'holding_years',label:'Délka investice (roky)',format:'number'},
  ...[['start_date','Počátek investice'],['end_value_date','Datum ocenění'],['as_of_date','Stav k datu']].map(([id,label])=>({id,label,format:'date'})),
  ...[1,3,5].flatMap(y=>[
    {id:`gain_${y}y`,label:`Zisk za ${y} r.`,format:'money'},
    {id:`twr_${y}y`,label:`TWR za ${y} r.`,format:'percent'},
    {id:`xirr_${y}y`,label:`XIRR za ${y} r.`,format:'percent'},
  ])
];
export const defaultColumns=['product_title','end_value_date','end_value','total_gain','twr','portfolio_weight'];
export function columnAlignment(id:string){return ['money','percent','number'].includes(portfolioColumns.find(c=>c.id===id)?.format || '')?'numeric':'';}
export function validColumns(ids?:string[]){ const valid=ids?.filter((id,i)=>portfolioColumns.some(c=>c.id===id)&&ids.indexOf(id)===i);return valid?.length?valid:defaultColumns; }
export function portfolioCell(row:PortfolioRow,id:string,currency:string){ const col=portfolioColumns.find(c=>c.id===id);const value=row[id]; if(value==null)return '—';return col?.format==='money'?money(value,currency):col?.format==='percent'?percent(value):col?.format==='date'?date(value):String(value); }

