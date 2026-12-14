import {useEffect,useState} from 'react';
import {Button,Empty,ErrorBanner,Loading} from './components';
import {requestAll} from './api';
import {readArchive} from './archive';
import type {ArchiveDocument} from './archive';
import {fullName,date} from './domain';
import {fieldsFor} from './forms';
import type {Client,Catalogs,RecordData} from './types';

export default function ArchivePage({catalogs}:{catalogs:Catalogs}) {
  const [clients,setClients]=useState<Client[]|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[view,setView]=useState<{document:ArchiveDocument;snapshot:boolean}|null>(null);
  useEffect(()=>{let alive=true;requestAll<Client>('/clients?include_archived=true').then(rows=>{if(alive)setClients(rows.filter(c=>!c.is_active));}).catch(e=>{if(alive)setError(e.message);});return()=>{alive=false;};},[]);
  async function open(client:Client){setBusy(true);setError('');setView(null);try{setView(await readArchive(client,catalogs));}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  return <><div className="page-heading no-print"><div><h1>Archiv klientů</h1><p>Úplné dokumenty k tisku. Archivované klienty nelze v aplikaci upravovat ani obnovit.</p></div>{view&&<Button onClick={()=>setView(null)}>Zpět do archivu</Button>}</div>{error&&<ErrorBanner error={error}/>}
    {busy||!clients&&!error?<Loading/>:view?<><div className="archive-actions no-print"><p>{view.snapshot?'Dokument zachycený při archivaci.':'Starší archiv bez uloženého snímku: dokument obsahuje nyní dostupné záznamy.'}</p><Button variant="primary" onClick={()=>window.print()}>Vytisknout úplný archiv / PDF</Button></div><ArchivePrint document={view.document}/></>:<section className="card no-print">{clients?.length?<table><thead><tr><th>Klient</th><th>Dokument</th></tr></thead><tbody>{clients.map(c=><tr key={c.id}><td>{fullName(c)}</td><td><Button onClick={()=>void open(c)}>Otevřít dokument k tisku</Button></td></tr>)}</tbody></table>:<Empty title="Archiv je prázdný"/>}</section>}
  </>;
}
export function ArchivePrint({document:d}:{document:ArchiveDocument}) {
  const labels=Object.fromEntries(['accounts','account-products','assets','liabilities','balances','flows','valuations','products'].flatMap(kind=>fieldsFor(kind,d.catalogs).map(f=>[f.name,f.label])));
  Object.assign(labels,{first_name:'Jméno',last_name:'Příjmení',email:'E-mail',phone:'Telefon',birth_date:'Datum narození',created_at:'Vytvořeno',updated_at:'Upraveno',ownership_share:'Vlastnický podíl',client_id:'ID vlastníka',account_number:'Číslo účtu'});
  function record(r:RecordData|Client) {return <dl className="archive-record">{Object.entries(r).filter(([key,value])=>!['is_active','advisor_id'].includes(key)&&value!==null&&typeof value!=='object').map(([key,value])=><div key={key}><dt>{labels[key]||key}</dt><dd>{typeof value==='boolean'?(value?'Ano':'Ne'):String(value)}</dd></div>)}</dl>;}
  function rows(title:string,list:RecordData[]) {return <section className="archive-history"><h4>{title} ({list.length})</h4>{list.length?list.map((r,i)=><div key={r.id||i}>{record(r)}</div>):<p>Bez záznamů.</p>}</section>;}
  return <article className="archive-document"><header><span>FinTest reporting · ÚPLNÝ ARCHIV</span><h1>{fullName(d.client)}</h1><p>Zachyceno {date(d.capturedAt)} · {new Date(d.capturedAt).toLocaleTimeString('cs-CZ')}</p></header>{record(d.client)}
    <h2>Účty a produkty ({d.accounts.length})</h2>{d.accounts.map(a=><section key={a.id}><h3>{a.name||a.account_number}</h3>{record(a)}{rows('Vlastnické podíly',a.owners)}{a.products.map((p:RecordData)=><section key={p.id}><h4>{d.catalogs.products?.find(x=>x.id===p.product_id)?.title||'Produkt'}</h4>{d.catalogs.products?.find(x=>x.id===p.product_id)&&record(d.catalogs.products.find(x=>x.id===p.product_id)!)}{record(p)}{rows('Ocenění',p.valuations)}{rows('Peněžní toky',p.flows)}</section>)}</section>)}
    <h2>Další majetek ({d.assets.length})</h2>{d.assets.map(a=><section key={a.id}><h3>{a.title}</h3>{record(a)}{rows('Vlastnické podíly',a.owners)}{rows('Ocenění',a.valuations)}</section>)}
    <h2>Závazky ({d.liabilities.length})</h2>{d.liabilities.map(l=><section key={l.id}><h3>{l.title}</h3>{record(l)}{rows('Vlastnické podíly',l.owners)}{rows('Historie zůstatků',l.balances)}</section>)}
    {rows('Uložené reporty',d.reports)}
    <footer>Konec úplného dokumentu · {fullName(d.client)}</footer>
  </article>;
}

