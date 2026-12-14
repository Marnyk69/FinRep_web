import {beforeEach,describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {allocationComparison,projectionComparison,simulationPayload} from './simulation';
import {demoProjection,demoSubclasses,demoSubclassAllocation,demoSimAllocation} from './demoProjection';
import {ProjectionChart,SimulationAllocation} from './SimulationCharts';
import type {SimulationState} from './useSimulation';
import {defaultReport} from './domain';
import {readReportDocument} from './reportDocument';

const storage=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>m.set(k,v),removeItem:(k:string)=>m.delete(k)};};
beforeEach(()=>{vi.stubGlobal('sessionStorage',storage());vi.stubGlobal('localStorage',storage());vi.stubGlobal('window',{dispatchEvent:vi.fn()});});
const state: SimulationState = {allocation:demoSimAllocation,subclasses:demoSubclasses,current:demoSubclassAllocation,projection:demoProjection,loading:false,projecting:false,error:'',projectionError:''};

describe('Client simulation',()=>{
  it('validates an exact total without rounding or normalizing the entered split',()=>{
    expect(simulationPayload([{id:1,percentage:'33,3333333333333333333333'},{id:2,percentage:'66.6666666666666666666667'}],demoSubclasses)).toEqual([{product_subclass_id:1,weight:'0.333333333333333333333333'},{product_subclass_id:2,weight:'0.666666666666666666666667'}]);
    expect(()=>simulationPayload([{id:1,percentage:'99.9999999999999999999999'}],demoSubclasses)).toThrow('100 %');
  });
  it('rejects duplicates, missing index series and invalid weights, and omits blanks and zero',()=>{
    expect(()=>simulationPayload([{id:1,percentage:'50'},{id:1,percentage:'50'}],demoSubclasses)).toThrow('jednou');
    expect(()=>simulationPayload([{id:3,percentage:'100'}],demoSubclasses)).toThrow('indexovou');
    expect(()=>simulationPayload([{id:1,percentage:'-1'}],demoSubclasses)).toThrow();
    expect(simulationPayload([{id:1,percentage:'100'},{id:2,percentage:'0'},{id:3,percentage:''}],demoSubclasses)).toEqual([{product_subclass_id:1,weight:'1'}]);
  });
  it('pairs by subclass code and retains reported weights, including unknowns',()=>{
    const rows=allocationComparison([{...demoSubclassAllocation[0],weight:'0.1234',value_czk:'999999'}, {...demoSubclassAllocation[2],weight:null}], [...demoSimAllocation].reverse());
    expect(rows[0]).toMatchObject({code:'EQ_GLOBAL',current:.1234,target:.6});
    expect(rows[1]).toMatchObject({current:null,target:null});
    expect(rows[2]).toMatchObject({code:'BOND_GOV',current:null,target:.4});
  });
  it('joins projection dates without interpolation and hides a target the API says is absent',()=>{
    const projection={...demoProjection,current:demoProjection.current.slice(0,1),target:demoProjection.target.slice(1,2)};
    expect(projectionComparison(projection)).toEqual([
      {day:'2026-11-15',current:4720000,target:null,currentBand:[4720000,4720000],targetBand:null},
      {day:'2027-11-15',current:null,target:4960000,currentBand:null,targetBand:[4100000,5770000]},
    ]);
    expect(projectionComparison({...projection,info:{...demoProjection.info!,has_target:false}})).toHaveLength(1);
  });
  it('renders missing, stale and failed projections with coverage and exclusions',()=>{
    const html=renderToStaticMarkup(<ProjectionChart state={{...state,projection:{...demoProjection,stale:true,detail:'Worker unavailable'}}}/>);
    for(const text of ['není aktuální','Worker unavailable','83,54','Nezahrnuté části','Bitcoin','8 z 10','CZK'])expect(html).toContain(text);
    expect(renderToStaticMarkup(<ProjectionChart state={{...state,projection:{info:null,current:[],target:[],stale:false,detail:'No history'}}}/>)).toContain('No history');
    expect(renderToStaticMarkup(<ProjectionChart state={{...state,projectionError:'HTTP 503'}}/>)).toContain('HTTP 503');
    expect(renderToStaticMarkup(<SimulationAllocation state={state}/>)).toContain('Globální akcie');
  });
  it('explains missing TER with product names in the full outlook and each saved section',()=>{
    const projection={...demoProjection,info:{...demoProjection.info!,missing_ter:[
      {product_id:10,title:'Fond Alfa'},{product_id:11,title:'Fond Beta'},
    ]},detail:'The outlook after costs is not available: the TER of 2 simulated product(s) is missing (see info.missing_ter)',current:[],target:[]};
    for(const part of ['all','chart','scenarios','details','excluded'] as const){
      const html=renderToStaticMarkup(<ProjectionChart state={{...state,projection}} part={part}/>);
      for(const text of ['nákladovost (TER)','Fond Alfa','Fond Beta'])expect(html).toContain(text);
      expect(html).not.toMatch(/info\.missing_ter|The outlook|projection-chart|scenario-table/);
      if(part==='excluded')expect(html).toContain('Bitcoin');
    }
  });
  it('translates projection errors returned with HTTP 200',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({info:null,detail:'The calculation worker is not available',current:[],target:[],stale:false})));
    const {loadProjection}=await import('./simulationApi');
    expect((await loadProjection(1)).detail).toContain('Výpočetní služba je dočasně nedostupná');
  });
  it('renders report simulation sections independently without duplicating the whole report',()=>{
    const chart=renderToStaticMarkup(<ProjectionChart state={state} part="chart"/>);
    expect(chart).toContain('Možný vývoj');expect(chart).not.toContain('Pesimistická');expect(chart).not.toContain('Nezahrnuté části');
    const scenarios=renderToStaticMarkup(<ProjectionChart state={state} part="scenarios"/>);
    expect(scenarios).toContain('Pesimistická');expect(scenarios).not.toContain('projection-chart');expect(scenarios).not.toContain('Nezahrnuté části');
    const details=renderToStaticMarkup(<ProjectionChart state={state} part="details"/>);
    expect(details).toContain('Roční nákladovost');expect(details).not.toContain('scenario-table');
    const excluded=renderToStaticMarkup(<ProjectionChart state={state} part="excluded"/>);
    expect(excluded).toContain('Nezahrnuté části');expect(excluded).not.toContain('projection-chart');
    const stale=renderToStaticMarkup(<ProjectionChart state={{...state,projection:{...demoProjection,stale:true,detail:'Advisor warning'}}} part="chart"/>);
    expect(stale).not.toContain('Advisor warning');expect(stale).toContain('Výpočet k');
  });
  it('preserves projection blocks in stored reports and templates',()=>{
    const doc=defaultReport();const b=doc.blocks.find(b=>b.type==='projection')!;b.width=9;b.height=30;
    expect(readReportDocument(JSON.parse(JSON.stringify(doc))).blocks.find(x=>x.id===b.id)).toMatchObject({type:'projection',width:9,height:30});
  });
  it('uses the API endpoints, paginates subclasses and saves the full split',async()=>{
    const fetch=vi.fn(async(path:string,init:RequestInit)=>new Response(JSON.stringify(path.includes('product-subclasses')?demoSubclasses:path.endsWith('/reports/projection')?demoProjection:path.includes('dimension=subclass')?demoSubclassAllocation:path.endsWith('/sim-allocation')?demoSimAllocation:{is_active:true})));
    vi.stubGlobal('fetch',fetch);
    const api=await import('./api');api.setMode('api');
    const sim=await import('./simulationApi');
    expect(await sim.loadSimulationInputs(1)).toEqual({allocation:demoSimAllocation,subclasses:demoSubclasses,current:demoSubclassAllocation});
    expect(await sim.loadProjection(1)).toEqual(demoProjection);
    const weights=simulationPayload([{id:1,percentage:'60'},{id:2,percentage:'40'}],demoSubclasses);
    await sim.saveSimulation(1,weights);
    expect(fetch.mock.calls.map(c=>c[0])).toEqual(['/api/clients/1/sim-allocation','/api/product-subclasses?limit=1000&offset=0','/api/clients/1/reports/allocation?dimension=subclass','/api/clients/1/reports/projection','/api/clients/1','/api/clients/1/sim-allocation']);
    expect(fetch.mock.calls.at(-1)?.[1]).toMatchObject({method:'PUT',body:JSON.stringify(weights)});
  });
  it('surfaces a rejected save and refuses mutation of an archived client',async()=>{
    const api=await import('./api');api.setMode('api');const sim=await import('./simulationApi');
    const fetch=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({is_active:true}))).mockResolvedValueOnce(new Response(JSON.stringify({detail:'The weights must add up to 1'}),{status:422}));vi.stubGlobal('fetch',fetch);
    await expect(sim.saveSimulation(1,[{product_subclass_id:1,weight:'0.5'}])).rejects.toThrow('Součet vah');
    fetch.mockReset().mockResolvedValue(new Response(JSON.stringify({is_active:false})));
    await expect(sim.saveSimulation(1,[{product_subclass_id:1,weight:'1'}])).rejects.toThrow('archivován');expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('stores the demo allocation without recalculating the projection',async()=>{
    const {demoRequest}=await import('./demo');
    const saved=await demoRequest('/clients/1/sim-allocation','PUT',[{product_subclass_id:1,weight:'0.7'},{product_subclass_id:2,weight:'0.3'}]);
    expect(await demoRequest('/clients/1/sim-allocation')).toEqual(saved);
    expect(await demoRequest('/clients/1/reports/projection')).toMatchObject({stale:true,current:demoProjection.current,target:demoProjection.target});
    expect(await demoRequest('/clients/2/sim-allocation')).toEqual([]);
  });
});
