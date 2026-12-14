import {validChartColors} from './chartColors';
import {paginateReport,splitCombinedProjections} from './reportPages';
import {blockNames,makeBlock,metrics} from './domain';
import {blockColumns,blockRows,positionedBlocks} from './layout';
import {validColumns} from './portfolioColumns';
import {allocationDimension} from './allocation';
import type {ReportDocument,ReportBlock} from './types';

// Accepts only report documents.
export function readReportDocument(raw:unknown):ReportDocument {
  const d=raw as ReportDocument;
  if(!d || typeof d.title!=='string' || !/^[A-Z]{3}$/.test(d.currency) || !Array.isArray(d.blocks) || d.blocks.length>100)
    throw new Error('Rozložení není v podporovaném formátu FinTest reporting. Uložený dokument zůstává zachovaný.');
  const ids=new Set<string>();
  const blocks=d.blocks.map(value=>{
    if(!value || !Object.hasOwn(blockNames,value.type) || typeof value.id!=='string' || !value.id || ids.has(value.id))throw new Error('Rozložení obsahuje neplatný nebo duplicitní blok.');
    ids.add(value.id);
    if(value.type==='metric' && !metrics.some(m=>m.id===value.metric))throw new Error('Report obsahuje nepodporovanou metriku.');
    const b:ReportBlock={...makeBlock(value.type),...value,projectionSplit:value.projectionSplit===true,title:typeof value.title==='string'?value.title:'',content:typeof value.content==='string'?value.content:''};
    if(!['small','medium','large'].includes(b.size))b.size='medium';
    if(!['value','twr'].includes(b.chart))b.chart='value';
    if(b.type==='allocation')b.dimension=allocationDimension(b.dimension);
    b.chartColors=validChartColors(b.chartColors);b.width=blockColumns(b);b.height=blockRows(b);if(b.type==='holdings')b.columns=validColumns(b.columns);
    return b;
  });
  return splitCombinedProjections(paginateReport({pageCount:Number.isFinite(d.pageCount)&&d.pageCount!>0?d.pageCount:undefined,title:d.title,subtitle:typeof d.subtitle==='string'?d.subtitle:'',currency:d.currency,blocks:positionedBlocks(blocks)}));
}
