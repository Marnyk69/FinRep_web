import {describe,it,expect} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fieldsFor} from './forms';
import {clientFields} from './domain';
import {validateRows,example} from './importer';
const backend=resolve('../dbAPI/app/schemas');
function schemaFields(file:string,name:string):string[]{
 const source=readFileSync(resolve(backend,file+'.py'),'utf8');
 const body=source.split(new RegExp('class '+name+'\\([^)]*\\):'))[1]?.split(/^class /m)[0] || '';
 return [...body.matchAll(/^    ([a-z_]+):\s*([^\r\n]+)/gm)].filter(m=>!/^ClassVar\b/.test(m[2])).map(m=>m[1]).sort();
}
describe('Forms match the API schemas',()=>{
 for(const [kind,file,schema] of [['products','product','ProductUpdate'],['account-products','account_product','AccountProductUpdate'],['liabilities','liability','LiabilityUpdate'],['assets','asset','AssetUpdate'],['accounts','account','AccountUpdate']])
 it.skipIf(!existsSync(backend))('exposes all editable attributes for '+kind,()=>expect(fieldsFor(kind,{}).map(f=>f.name).sort()).toEqual(schemaFields(file,schema)));
 it('keeps status out of forms/import and rejects it as an uploaded column',()=>{
  expect(clientFields.some(f=>f.name==='is_active')).toBe(false);
  expect(validateRows([{first_name:'Jan',last_name:'Test',is_active:'false'}],clientFields)[0].errors).toContain('Neznámý sloupec „is_active“.');
 });
 it('uses the exact telephone example as a string',()=>expect(example(clientFields.find(f=>f.name==='phone')!)).toBe('+420777123456'));
 it('groups asset types under their actual asset class without adding a synthetic database field',()=>{
   const fields=fieldsFor('assets',{'asset-classes':[{id:1,name:'Nemovitost'}],'asset-subclasses':[{id:2,name:'Byt',asset_class_id:1}]});
   expect(fields.find(f=>f.name==='asset_subclass_id')).toMatchObject({label:'Typ majetku',groups:[{value:1,label:'Nemovitost'}],options:[{value:2,label:'Byt',group:1}]});
   expect(fields.some(f=>f.name==='asset_class_id')).toBe(false);
 });
});

