import {beforeEach,describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {Allocation,PortfolioTable} from './components';
import {percent} from './domain';
import {defaultReport} from './domain';
import {readReportDocument} from './reportDocument';
import ReportCanvas from './ReportCanvas';
import type {AllocationRow,PortfolioRow} from './types';

beforeEach(()=>{vi.stubGlobal('sessionStorage',{getItem:()=>null,setItem:()=>{},removeItem:()=>{}});});
describe('Report rendering',()=>{
  it('aligns headings and cells alike for text, money, percent, numbers and dates',()=>{
    const row={account_product_id:5,product_title:'Fond',end_value:'100',xirr:'0.05',holding_years:2,as_of_date:'2026-11-11'} as unknown as PortfolioRow;
    const html=renderToStaticMarkup(<PortfolioTable portfolio={[row]} currency="CZK" columns={['product_title','end_value','xirr','holding_years','as_of_date']}/>);
    const headers=[...html.matchAll(/<th\b[^>]*class="([^"]*)"/g)].map(match=>match[1]);
    const cells=[...html.matchAll(/<td\b[^>]*class="([^"]*)"/g)].map(match=>match[1]);
    expect(headers).toEqual(['','numeric','numeric','numeric','']);expect(headers).toEqual(cells);
  });
  it('shows API allocation names and weights without deriving or normalizing them from values',()=>{
    const rows=[{item_code:'EU',item_name:'Evropa z API',value_czk:'100',weight:'0.1234'},{item_code:'unclassified',item_name:'Nezařazeno',value_czk:'100',weight:null}] as AllocationRow[];
    const html=renderToStaticMarkup(<Allocation rows={rows} dimension="region"/>);
    expect(html).toContain('Evropa z API');expect(html).toContain('Nezařazeno');expect(html).toContain(percent('0.1234'));expect(html).toContain('—');expect(html).not.toContain(percent('0.5'));expect(html).toContain('Hodnoty v CZK');
  });
  it('shows an empty state when the allocation endpoint has no rows',()=>{
    expect(renderToStaticMarkup(<Allocation rows={[]} dimension="currency"/>)).toContain('Rozložení není dostupné');
  });
  it('preserves allocation choices and defaults blocks without a dimension to asset classes',()=>{
    const doc=defaultReport();const block=doc.blocks.find(b=>b.type==='allocation')!;
    expect(readReportDocument(doc).blocks.find(b=>b.id===block.id)?.dimension).toBe('class');
    for(const dimension of ['region','currency'] as const){block.dimension=dimension;expect(readReportDocument(doc).blocks.find(b=>b.id===block.id)?.dimension).toBe(dimension);}
  });
  it('renders only selected columns and uses the account as the product subtitle',()=>{
    const row={account_product_id:5,product_title:'Fond',account_name:'Investiční účet',isin:'XX123',end_value:'100',xirr:'0.05'} as unknown as PortfolioRow;
    const html=renderToStaticMarkup(<PortfolioTable portfolio={[row]} currency="CZK" columns={['product_title','xirr']}/>);
    expect(html).toContain('Investiční účet');expect(html).toContain('XIRR');expect(html).not.toContain('Aktuální hodnota');expect(html).not.toContain('XX123');expect(html).not.toContain('Držba');
  });
  it('renders saved grid dimensions in preview without edit or resize controls',()=>{
    const b={...defaultReport().blocks[0],width:5,height:7};
    const html=renderToStaticMarkup(<ReportCanvas blocks={[b]} onChange={()=>{}} selected="" onSelect={()=>{}} preview render={b=><p>{b.title}</p>} tools={()=>null}/>);
    expect(html).toContain('5/12');expect(html).toContain('height:272px');expect(html).not.toContain('<button');expect(html).not.toContain('transform:scale');
  });
  it('preserves vertical allocation charts in saved report documents',()=>{
    const doc=defaultReport();const block=doc.blocks.find(b=>b.type==='allocation')!;
    block.allocationSettings={metric:'value_czk',period:'all',chart:'vertical'};
    expect(readReportDocument(JSON.parse(JSON.stringify(doc))).blocks.find(b=>b.id===block.id)?.allocationSettings?.chart).toBe('vertical');
  });
  it('reads layouts without dimensions and refuses unrelated JSON',()=>{
    const doc=readReportDocument(defaultReport());expect(doc.blocks.every(b=>b.height!>=2)).toBe(true);
    expect(()=>readReportDocument({unrelated:'payload'})).toThrow('podporovaném formátu');
    expect(()=>readReportDocument({...defaultReport(),blocks:[defaultReport().blocks[0],{...defaultReport().blocks[0],id:'duplicate'}, { ...defaultReport().blocks[0],id:'duplicate'}]})).toThrow('duplicitní');
  });
  it('renders the entire archive as one non-editable document',async()=>{
    const {ArchivePrint}=await import('./ArchivePage');
    const html=renderToStaticMarkup(<ArchivePrint document={{kind:'client-archive',version:1,capturedAt:'2026-11-10T10:00:00Z',client:{id:1,first_name:'Jan',last_name:'Archiv',email:null,phone:null,note:null,is_active:false},catalogs:{products:[{id:1,title:'Fond'}]},accounts:[{id:1,account_number:'123',owners:[],products:[{id:2,product_id:1,valuations:[{id:3,value:'321.09'}],flows:[{id:4,value:'222.08'}]}]}],assets:[],liabilities:[{id:9,title:'Úvěr',owners:[],balances:[{id:10,balance:'765.43'}]}],reports:[],layout:null}}/>);
    for(const value of ['321.09','222.08','765.43','Jan Archiv','123'])expect(html).toContain(value);
    expect(html).not.toContain('<button');expect(html).not.toContain('<input');expect(html).not.toContain('is_active');
  });
});
