import {useState} from 'react';
import {Button, ErrorBanner, Modal} from './components';
import {simulationPayload} from './simulation';
import {weightToPercentage} from './productWeights';
import type {SimWeight} from './simulation';
import type {SimulationState} from './useSimulation';
import type {Catalogs} from './types';

export default function SimulationEditor({state,catalogs,save,close,notify}: {state: SimulationState; catalogs: Catalogs; save: (weights: SimWeight[])=>Promise<void>; close: ()=>void; notify:(message:string)=>void}) {
  const [values,setValues] = useState<Record<number,string>>(()=>Object.fromEntries(state.allocation.map(r=>[r.product_subclass_id,weightToPercentage(r.weight)])));
  const [busy,setBusy] = useState(false), [error,setError] = useState('');
  const supported = state.subclasses.filter(s=>s.index_series);
  const unavailable = state.allocation.filter(row=>!supported.some(s=>s.id===row.product_subclass_id));
  return <Modal title="Navržené rozložení" description="Návrh alokace pro tohoto klienta. Skutečné produkty a jejich váhy se tím nemění." wide close={()=>{if(!busy)close();}}>
    <form onSubmit={async e=>{e.preventDefault();setError('');try{const weights=simulationPayload(Object.entries(values).map(([id,percentage])=>({id:Number(id),percentage})),state.subclasses);setBusy(true);await save(weights);notify('Navržené rozložení bylo uloženo. Načítám výsledek výpočtu.');close();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}>
      <p className="simulation-note">Zadejte váhy v procentech se součtem přesně 100 %. Prázdná nebo nulová váha podtřídu vynechá. Ukládá se celé nové rozložení.</p>
      {!!unavailable.length && <div className="warning-banner">Některé uložené podtřídy už nemají indexovou řadu. Před uložením jejich váhu vymažte a přerozdělte.</div>}
      <fieldset disabled={busy} className="simulation-fields">
        {state.subclasses.filter(s=>s.index_series || unavailable.some(r=>r.product_subclass_id===s.id)).map(s=><label className="field simulation-weight" key={s.id}><span>{catalogs['product-classes']?.find(c=>c.id===s.product_class_id)?.name || 'Podtřída aktiv'} · {s.name}{!s.index_series && ' (bez indexu)'}</span><input type="text" inputMode="decimal" aria-label={`Váha (%): ${s.name}`} placeholder="0" value={values[s.id] || ''} onChange={e=>setValues(v=>({...v,[s.id]:e.target.value}))}/><small>%</small></label>)}
        {unavailable.filter(r=>!state.subclasses.some(s=>s.id===r.product_subclass_id)).map(r=><label className="field" key={r.product_subclass_id}><span>{r.product_subclass_name} (nedostupná podtřída)</span><input aria-label={`Váha (%): ${r.product_subclass_name}`} value={values[r.product_subclass_id] || ''} onChange={e=>setValues(v=>({...v,[r.product_subclass_id]:e.target.value}))}/></label>)}
      </fieldset>
      {!supported.length && <p>Žádná podtřída nemá přiřazenou indexovou řadu. Nastavení musí nejprve doplnit administrátor.</p>}
      {error && <ErrorBanner error={error}/>}
      <div className="modal-footer"><Button type="button" disabled={busy} onClick={close}>Zrušit</Button><Button variant="primary" disabled={busy || !supported.length}>{busy?'Ukládám a počítám…':'Uložit a spustit simulaci'}</Button></div>
    </form>
  </Modal>;
}
