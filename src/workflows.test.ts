import {beforeEach,describe,it,expect,vi} from 'vitest';
const storage=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>m.set(k,v),removeItem:(k:string)=>m.delete(k)};};
beforeEach(()=>{vi.resetModules();vi.stubGlobal('sessionStorage',storage());vi.stubGlobal('localStorage',storage());vi.stubGlobal('window',{dispatchEvent:vi.fn()});});
describe('API integration contract',()=>{
 it('loads all allocation dimensions verbatim, independently of the display currency and portfolio',async()=>{
  const rows=['class','currency','region'].map(dimension=>({advisor_id:9,client_id:12,dimension,item_code:'unclassified',item_name:'Nezařazeno',sort_order:null,value_czk:'123456.78',weight:'0.1234',as_of_date:'2026-11-11',refreshed_at:'2026-11-11T09:00:00Z'}));
  const fetch=vi.fn(async(path:string)=>{
    const url=new URL(path,'http://local.test');
    return new Response(JSON.stringify(url.pathname.endsWith('/allocation')?rows.filter(row=>row.dimension===url.searchParams.get('dimension')):url.pathname.endsWith('/summary')?null:[]));
  });vi.stubGlobal('fetch',fetch);
  const {loadClient}=await import('./api');const data=await loadClient(12,'EUR');
  expect(data.portfolio).toEqual([]);
  for(const row of rows)expect(data.allocations[row.dimension as keyof typeof data.allocations]).toEqual([row]);
  expect(fetch.mock.calls.map(([url])=>url).filter(url=>url.includes('/allocation'))).toEqual(['class','currency','region','subclass'].map(d=>`/api/clients/12/reports/allocation?dimension=${d}`));
 });
 it('requests calculation issues for the selected client and currency even without portfolio data', async()=>{
  const issues=[{account_product_id:12,issue:'missing_rate',severity:'error'}];
  const fetch=vi.fn(async(path:string)=>Response.json(path==='/api/clients/12/reports/issues?currency=EUR'?issues:[]));
  vi.stubGlobal('fetch',fetch);
  const api=await import('./api');
  expect((await api.loadClient(12,'EUR')).issues).toEqual(issues);
  api.setMode('demo');
  expect(await api.request('/clients/1/reports/issues?currency=CZK')).toEqual([]);
 });
 it('localizes login errors without breaking the two-factor challenge',async()=>{
  const fetch=vi.fn()
    .mockResolvedValueOnce(Response.json({detail:'Too many login attempts'},{status:429}))
    .mockResolvedValueOnce(Response.json({detail:'Two-factor code required'},{status:401}))
    .mockResolvedValueOnce(Response.json({detail:[{loc:['body','username'],type:'missing',msg:'Field required'}]},{status:422}));
  vi.stubGlobal('fetch',fetch);
  const {login}=await import('./api');
  await expect(login('a','b','')).rejects.toThrow('Příliš mnoho pokusů o přihlášení');
  await expect(login('a','b','')).rejects.toMatchObject({detail:'Two-factor code required',message:'Zadejte kód z autentizační aplikace.'});
  await expect(login('a','b','')).rejects.toThrow('E-mail – Vyplňte povinné pole.');
 });
 it('translates structured validation, model errors and unknown server failures',async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(Response.json({detail:[
    {loc:['body',1,'value'],type:'greater_than',msg:'Input should be greater than 0',ctx:{gt:0}},
    {loc:['body'],type:'value_error',msg:'Value error, birth_date must not be in the future'},
    {loc:['body'],type:'value_error',msg:'Value error, email is not a valid e-mail address (send null to clear it)'},
  ]},{status:422})).mockResolvedValueOnce(Response.json({detail:'Internal error'},{status:500}));
  vi.stubGlobal('fetch',fetch);
  const {request}=await import('./api');
  await expect(request('/clients','POST',{})).rejects.toThrow('Řádek 2 · Hodnota – Zadejte hodnotu větší než 0. Datum narození – Datum nesmí být v budoucnosti. E-mail – Zadejte platnou e-mailovou adresu.');
  await expect(request('/clients')).rejects.toThrow('Server nemohl požadavek zpracovat');
 });
 it('shows allocation errors without a local fallback',async()=>{
  vi.stubGlobal('fetch',vi.fn(async(path:string)=>new Response(JSON.stringify(path.includes('/allocation')?{detail:'Allocation unavailable'}:[]),{status:path.includes('/allocation')?503:200})));
  const {loadClient}=await import('./api');await expect(loadClient(12,'CZK')).rejects.toThrow('Služba je dočasně nedostupná');
 });
 it('logs in through the login endpoint and does not infer an admin role',async()=>{
  const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({access_token:'test-token',token_type:'bearer',expires_at:'2027-01-01'}),{status:200}));vi.stubGlobal('fetch',fetch);
  const api=await import('./api');const user=await api.login('advisor@example.test','example-password','123456');
  expect(fetch).toHaveBeenCalledTimes(1);expect(fetch.mock.calls[0][0]).toBe('/api/auth/login');expect(String(fetch.mock.calls[0][1].body)).toContain('totp_code=123456');expect(user.is_admin).toBe(null);
  expect(api.sessionUser()?.email).toBe('advisor@example.test');
 });
 it('loads every page without truncating histories',async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(Array.from({length:1000},(_,id)=>({id}))))).mockResolvedValueOnce(new Response(JSON.stringify([{id:1000}])));vi.stubGlobal('fetch',fetch);
  const api=await import('./api');expect(await api.requestAll('/clients?include_archived=true')).toHaveLength(1001);expect(fetch.mock.calls[1][0]).toContain('offset=1000');expect(fetch.mock.calls[1][0]).toContain('include_archived=true&limit=');
 });
 it('reads template content from detail endpoints',async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(new Response(JSON.stringify([{id:2,name:'Layout',revision:1}]))).mockResolvedValueOnce(new Response(JSON.stringify({id:2,name:'Layout',revision:1,document:{title:'Přehled',subtitle:'',currency:'CZK',blocks:[]}})));vi.stubGlobal('fetch',fetch);
  const {loadTemplates}=await import('./api');expect((await loadTemplates())[0].document.blocks).toEqual([]);expect(fetch.mock.calls[1][0]).toBe('/api/report-templates/2');
 });
 it('refuses writes from a stale client view after archival',async()=>{
  const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({is_active:false})));vi.stubGlobal('fetch',fetch);
  const {clientRequest}=await import('./api');await expect(clientRequest(1,'/accounts/11','PATCH',{name:'Changed'})).rejects.toThrow('archivován');expect(fetch).toHaveBeenCalledTimes(1);expect(fetch.mock.calls[0][1].method).toBe('GET');
 });
});
describe('Archive and liabilities against the local demo adapter',()=>{
 it('captures all account histories, assets and liability balances before archiving and keeps the snapshot immutable',async()=>{
  const api=await import('./api');api.setMode('demo');
  const [valuation]=await api.request('/account-products/101/valuations','POST',[{value:'123456.78',currency_code:'CZK',valuation_date:'2026-11-10'}]);
  await api.request('/account-products/101/flows','POST',[{value:'120000',currency_code:'CZK',flow_date:'2026-01-01',flow_type_id:1}]);
  const debt=await api.request('/clients/1/liabilities','POST',{title:'Hypotéka',principal_amount:'1000000',currency_code:'CZK',liability_type_id:1});
  const balance=await api.request('/liabilities/'+debt.id+'/balances','POST',{balance_date:'2026-11-10',balance:'900000.25'});
  await api.request('/liabilities/'+debt.id+'/balances/'+balance.id,'PATCH',{balance:'890000.25'});
  const client=await api.request('/clients/1');const catalogs={products:await api.request('/products')};
  const {archiveClient,readArchive}=await import('./archive');await archiveClient(client,catalogs);
  expect((await api.request('/clients')).some((c:any)=>c.id===1)).toBe(false);
  const archived=await api.request('/clients/1');expect(archived.is_active).toBe(false);
  const snapshot=await readArchive(archived,catalogs);expect(snapshot.snapshot).toBe(true);
  expect(snapshot.document.accounts[0].products[0].valuations[0].value).toBe('123456.78');
  expect(snapshot.document.accounts[0].products[0].flows).toHaveLength(1);
  expect(snapshot.document.liabilities[0].balances[0].balance).toBe('890000.25');
  expect(snapshot.document.assets).toHaveLength(2);
  await api.request('/account-products/101/valuations/'+valuation.id,'PATCH',{value:'999'}); // a write from another API client
  expect((await readArchive(archived,catalogs)).document.accounts[0].products[0].valuations[0].value).toBe('123456.78');
  await expect(archiveClient(archived,catalogs)).rejects.toThrow('již archivován');
 });
 it('keeps the client active if snapshot loading fails',async()=>{
   const client={id:1,first_name:'Jan',last_name:'Test',is_active:true,email:null,phone:null,note:null};
   const fetch=vi.fn(async(url:string)=>new Response(JSON.stringify(url.endsWith('/clients/1')?client:{detail:'Unavailable'}),{status:url.endsWith('/clients/1')?200:503}));vi.stubGlobal('fetch',fetch);
   const {archiveClient}=await import('./archive');await expect(archiveClient(client,{})).rejects.toThrow();
   expect(fetch.mock.calls.every(call=>(call as any)[1].method==='GET')).toBe(true);
 });
 it('persists grid dimensions and columns with report revisions and templates',async()=>{
   const api=await import('./api');api.setMode('demo');const {defaultReport}=await import('./domain');const document=defaultReport();document.blocks[0]={...document.blocks[0],width:5,height:7};document.blocks.find(b=>b.type==='holdings')!.columns=['product_title','account_name','xirr'];
   document.blocks.find(b=>b.type==='allocation')!.dimension='region';
   const first=await api.request('/clients/1/report-layout','PUT',{document});expect(first.revision).toBe(1);
   await expect(api.request('/clients/1/report-layout','PUT',{document})).rejects.toThrow();
   await api.request('/clients/1/report-layout','PUT',{document,revision:1});
   const template=await api.request('/report-templates','POST',{name:'Mřížka',document});const detail=await api.request('/report-templates/'+template.id);
   expect(detail.document).toEqual(document);expect((await api.request('/clients/1/report-layout')).revision).toBe(2);
   expect((await api.loadTemplates()).find(t=>t.id===template.id)?.document.blocks.find(b=>b.type==='allocation')?.dimension).toBe('region');
 });
});

