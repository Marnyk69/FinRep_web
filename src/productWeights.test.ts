import {beforeEach, describe, expect, it, vi} from 'vitest';
import {canEditProductWeights, percentageToWeight, productWeightChangeKey, weightRowPath, weightToPercentage} from './productWeights';
import type {AllocationDimension, User} from './types';

const storage=()=>{const values=new Map<string,string>();return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)};};
beforeEach(()=>{vi.resetModules();vi.stubGlobal('sessionStorage',storage());vi.stubGlobal('localStorage',storage());vi.stubGlobal('window',{dispatchEvent:vi.fn()});});

describe('Product weight inputs and access',()=>{
  it('converts percentages without floating point rounding, including tiny API decimals',()=>{
    const values=[['0','0'],['100','1'],['37,5','0.375'],['0.01','0.0001'],['000.50','0.005'],['99.1234567890123456789012','0.991234567890123456789012'],['0.0000000000000000000001','0.000000000000000000000001']];
    for(const [percentage,weight] of values){expect(percentageToWeight(percentage)).toBe(weight);expect(percentageToWeight(weightToPercentage(weight))).toBe(weight);}
    expect(weightToPercentage('1E-24')).toBe('0.0000000000000000000001');expect(weightToPercentage('0E-24')).toBe('0');
  });
  it('rejects invalid and out-of-range inputs before a request',()=>{
    for(const value of ['','-1','100.0001','101','Infinity','NaN','1e2','1,2,3','0.00000000000000000000001'])expect(()=>percentageToWeight(value)).toThrow();
    expect(()=>weightRowPath(1,'region','1','2026-02-30')).toThrow('datum');
    expect(()=>weightRowPath(1,'currency','../USD','2026-01-01')).toThrow('číselníku');
    expect(()=>weightRowPath(1,'class','0','2026-01-01')).toThrow('číselníku');
  });
  it('permits the owner and shared administrators without granting access to other owners',()=>{
    const advisor:User={id:100,email:'test',is_admin:false};const own={id:1,advisor_id:100};const shared={id:2,advisor_id:null};const other={id:3,advisor_id:200};
    expect(canEditProductWeights(own,advisor)).toBe(true);expect(canEditProductWeights(shared,advisor,true)).toBe(false);expect(canEditProductWeights(other,advisor)).toBe(false);
    expect(canEditProductWeights(shared,{...advisor,is_admin:true})).toBe(true);expect(canEditProductWeights(other,{...advisor,is_admin:true})).toBe(false);
    const opaque:User={id:null,email:'test',is_admin:null};expect(canEditProductWeights(shared,opaque)).toBe(false);expect(canEditProductWeights(shared,opaque,true)).toBe(true);expect(canEditProductWeights(own,opaque)).toBe(true);
  });
});

describe('Product weight endpoints',()=>{
  it('loads complete dated histories through the three weight endpoints',async()=>{
    const history=[{product_id:17,as_of_date:'2026-11-01',region_id:1,weight:'0.4'},{product_id:17,as_of_date:'2026-10-01',region_id:1,weight:'0.5'}];
    const fetch=vi.fn(async(path:string)=>new Response(JSON.stringify(path.endsWith('region-weights')?history:[])));vi.stubGlobal('fetch',fetch);
    const {loadProductWeights}=await import('./productWeightsApi');expect((await loadProductWeights(17)).region).toEqual(history);
    expect(fetch.mock.calls.map(([path])=>path)).toEqual(['/api/products/17/subclass-weights','/api/products/17/currency-weights','/api/products/17/region-weights']);
  });
  it.each([['class','2','subclass-weights'],['currency','USD','currency-weights'],['region','3','region-weights']] as const)('writes and deletes %s weights by their composite key',async(dimension,key,endpoint)=>{
    const row={product_id:17,weight:'0.375',as_of_date:'2026-11-12'};
    const fetch=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(row))).mockResolvedValueOnce(new Response(JSON.stringify({message:'deleted'})));vi.stubGlobal('fetch',fetch);
    const {saveProductWeight,deleteProductWeight}=await import('./productWeightsApi');
    expect(await saveProductWeight(17,dimension,key,'2026-11-12','37,5')).toEqual(row);
    expect(fetch.mock.calls[0][0]).toBe(`/api/products/17/${endpoint}/${key}/2026-11-12`);
    expect(fetch.mock.calls[0][1].method).toBe('PUT');expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({weight:'0.375'});
    expect(sessionStorage.getItem(productWeightChangeKey('api',17))).toBeTruthy();
    await deleteProductWeight(17,dimension,key,'2026-11-12');expect(fetch.mock.calls[1][0]).toBe(fetch.mock.calls[0][0]);expect(fetch.mock.calls[1][1].method).toBe('DELETE');
  });
  it('keeps API authorization failures visible and does not mark a rejected write as saved',async()=>{
    const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({detail:'Only an admin may modify shared records'}),{status:403}));vi.stubGlobal('fetch',fetch);
    const {saveProductWeight}=await import('./productWeightsApi');await expect(saveProductWeight(1,'class','1','2026-11-12','100')).rejects.toThrow('administrátor');
    expect(sessionStorage.getItem(productWeightChangeKey('api',1))).toBeNull();expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('does not submit an invalid percentage',async()=>{
    const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const {saveProductWeight}=await import('./productWeightsApi');
    await expect(saveProductWeight(1,'currency','USD','2026-11-12','101')).rejects.toThrow();expect(fetch).not.toHaveBeenCalled();
  });
});

describe('Demo product weight storage',()=>{
  it('upserts one dated weight without changing another dimension, date or product',async()=>{
    const {demoRequest}=await import('./demo');
    const product=await demoRequest('/products','POST',{title:'Vlastní produkt'});
    const other=await demoRequest('/products','POST',{title:'Jiný produkt'});
    const root=`/products/${product.id}`;
    await demoRequest(`${root}/subclass-weights/1/2026-10-01`,'PUT',{weight:'0.3'});
    await demoRequest(`${root}/subclass-weights/1/2026-11-01`,'PUT',{weight:'0.5'});
    await demoRequest(`${root}/subclass-weights/1/2026-11-01`,'PUT',{weight:'0.75'});
    await demoRequest(`${root}/currency-weights/USD/2026-11-01`,'PUT',{weight:'0.2'});
    await demoRequest(`/products/${other.id}/subclass-weights/1/2026-11-01`,'PUT',{weight:'1'});
    expect((await demoRequest(`${root}/subclass-weights`)).map((r:any)=>r.weight)).toEqual(['0.3','0.75']);
    await demoRequest(`${root}/subclass-weights/1/2026-11-01`,'DELETE');
    expect((await demoRequest(`${root}/subclass-weights`)).map((r:any)=>r.weight)).toEqual(['0.3']);
    expect((await demoRequest(`${root}/currency-weights`))[0].weight).toBe('0.2');
    expect((await demoRequest(`/products/${other.id}/subclass-weights`))[0].weight).toBe('1');
  });
  it('allows reading shared weights but requires an admin for shared writes and deletes',async()=>{
    const {demoRequest}=await import('./demo');const path='/products/1/region-weights/1/2026-11-12';
    expect(await demoRequest('/products/1/region-weights')).toEqual([]);
    await expect(demoRequest(path,'PUT',{weight:'0.6'})).rejects.toThrow('administrátor');
    sessionStorage.setItem('folio.demo.admin','true');await demoRequest(path,'PUT',{weight:'0.6'});
    sessionStorage.setItem('folio.demo.admin','false');await expect(demoRequest(path,'DELETE')).rejects.toThrow('administrátor');
    expect((await demoRequest('/products/1/region-weights'))[0].weight).toBe('0.6');
  });
});
