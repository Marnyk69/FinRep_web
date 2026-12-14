import {useEffect, useState} from 'react';
import {LockKeyhole, Pencil, Plus, Trash2} from 'lucide-react';
import {Button, Confirm, Empty, ErrorBanner, IconButton, Loading, Modal, RecordForm} from './components';
import {date} from './domain';
import {requestAll} from './api';
import {loadProductWeights, saveProductWeight, deleteProductWeight} from './productWeightsApi';
import {weightDimensions, weightKey, weightToPercentage} from './productWeights';
import type {ProductWeight, ProductWeights} from './productWeights';
import type {AllocationDimension, Catalogs, Field, RecordData} from './types';

export default function ProductWeightsDialog({product, catalogs, writable, close, notify}: {product: RecordData; catalogs: Catalogs; writable: boolean; close: () => void; notify: (message: string) => void}) {
  const [dimension, setDimension] = useState<AllocationDimension>('class');
  const [weights, setWeights] = useState<ProductWeights | null>(null);
  const [subclasses,setSubclasses] = useState<RecordData[]>([]);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const [edit, setEdit] = useState<ProductWeight | 'new' | null>(null);
  const [remove, setRemove] = useState<ProductWeight | null>(null);
  const [filterDate, setFilterDate] = useState('');
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    let alive = true; setWeights(null); setError('');
    Promise.all([loadProductWeights(product.id),requestAll<RecordData>('/product-subclasses')]).then(([value,items]) => {if (alive) {setWeights(value);setSubclasses(items);}}).catch(e => {if (alive) setError(e.message);});
    return () => {alive = false;};
  }, [product.id, version]);
  const config = weightDimensions[dimension];
  const options = (dimension === 'class' ? subclasses : catalogs[config.catalog] || []).map(row => ({value: dimension === 'currency' ? row.code : row.id, label: dimension === 'currency' ? `${row.code} · ${row.name}` : dimension === 'class' ? `${catalogs['product-classes']?.find(c=>c.id===row.product_class_id)?.name || 'Podtřída'} · ${row.name}` : row.name}));
  const name = (row: ProductWeight) => options.find(option => String(option.value) === weightKey(row, dimension))?.label || weightKey(row, dimension);
  const rows = [...(weights?.[dimension] || [])].sort((a,b) => b.as_of_date.localeCompare(a.as_of_date) || name(a).localeCompare(name(b), 'cs'));
  const dates = [...new Set(rows.map(row => row.as_of_date))];
  const visible = rows.filter(row => !filterDate || row.as_of_date === filterDate);
  const fields: Field[] = [
    ...(edit === 'new' ? [{name: 'item', label: config.singular, options, required: true}, {name: 'as_of_date', label: 'Datum rozložení', type: 'date', required: true}] : []),
    {name: 'percentage', label: 'Váha (%)', type: 'decimal', required: true, help: 'Hodnota od 0 do 100 %. Například 37,5.'},
  ];
  const today = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Prague', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
  return <Modal title="Rozložení produktu" description={product.title} wide close={close}>
    <div className="weight-tabs" role="tablist" aria-label="Členění vah produktu">{(Object.keys(weightDimensions) as AllocationDimension[]).map(key => <button key={key} type="button" role="tab" aria-selected={dimension === key} onClick={() => {setDimension(key); setFilterDate('');}}>{weightDimensions[key].label}</button>)}</div>
    <p className="weight-help">Řádky se stejným datem tvoří jedno rozložení. Pro nové datum vyplňte všechny jeho složky; starší položky se automaticky nepřenášejí.</p>
    {!writable && <div className="info-strip"><LockKeyhole size={16}/>{product.advisor_id == null ? 'Sdílený produkt můžete prohlížet. Jeho váhy upravuje administrátor.' : 'K tomuto produktu máte přístup pouze pro čtení.'}</div>}
    {error ? <ErrorBanner error={error} retry={() => setVersion(v => v+1)}/> : !weights ? <Loading/> : <>
      <div className="weight-toolbar"><label className="field"><span>Historie rozložení</span><select value={filterDate} onChange={e=>setFilterDate(e.target.value)}><option value="">Všechna data</option>{dates.map(day=><option key={day} value={day}>{date(day)}</option>)}</select></label>{writable && <Button variant="primary" disabled={!options.length} onClick={()=>setEdit('new')}><Plus size={16}/>Přidat váhu</Button>}</div>
      {writable && !options.length && <p className="weight-help">Nejdříve musí administrátor doplnit příslušný číselník.</p>}
      {visible.length ? <div className="table-scroll weight-history"><table><thead><tr><th scope="col">{config.singular}</th><th scope="col">Datum rozložení</th><th scope="col" className="numeric">Váha</th>{writable && <th scope="col" className="action-cell">Akce</th>}</tr></thead><tbody>{visible.map(row=><tr key={`${weightKey(row,dimension)}:${row.as_of_date}`}><td>{name(row)}</td><td>{date(row.as_of_date)}</td><td className="numeric">{weightToPercentage(row.weight).replace('.', ',')} %</td>{writable && <td className="action-cell"><IconButton label={`Upravit váhu: ${name(row)}, ${date(row.as_of_date)}`} onClick={()=>setEdit(row)}><Pencil size={15}/></IconButton><IconButton label={`Odstranit váhu: ${name(row)}, ${date(row.as_of_date)}`} onClick={()=>setRemove(row)}><Trash2 size={15}/></IconButton></td>}</tr>)}</tbody></table></div> : <Empty title="Zatím bez vah">Pro toto členění a datum nejsou zadané váhy.</Empty>}
    </>}
    <p className="weight-help" role={changed ? 'status' : undefined}>{changed ? 'Změny vah byly uloženy. V klientských reportech se projeví po přepočtu databáze a obnovení dat.' : 'Nastavení patří produktu a používá se u všech klientů, kteří jej mají v portfoliu.'}</p>
    <div className="modal-footer"><Button onClick={close}>Zavřít</Button></div>
    {edit && writable && <RecordForm title={edit === 'new' ? `Přidat váhu · ${config.label}` : 'Upravit váhu'} description={edit === 'new' ? product.title : `${name(edit)} · ${date(edit.as_of_date)}`} fields={fields} initial={edit === 'new' ? {as_of_date: filterDate || today} : {percentage: weightToPercentage(edit.weight)}} close={()=>setEdit(null)} submit={async value=>{
      const key = edit === 'new' ? String(value.item) : weightKey(edit,dimension);
      const day = edit === 'new' ? String(value.as_of_date) : edit.as_of_date;
      if (edit === 'new' && rows.some(row=>weightKey(row,dimension)===key && row.as_of_date===day)) throw new Error('Tato položka už pro zvolené datum existuje. Použijte Upravit váhu.');
      const saved = await saveProductWeight(product.id, dimension, key, day, String(value.percentage ?? ''));
      setWeights(current=>current && ({...current,[dimension]: [...current[dimension].filter(row=>!(weightKey(row,dimension)===key && row.as_of_date===day)),saved]}));
      setFilterDate(day); setChanged(true); notify('Váha produktu byla uložena.');
    }}/>}
    {remove && writable && <Confirm title="Odstranit váhu?" close={()=>setRemove(null)} confirm={async()=>{
      const key = weightKey(remove, dimension); const day = remove.as_of_date;
      await deleteProductWeight(product.id, dimension, key, day);
      setWeights(current=>current && ({...current,[dimension]: current[dimension].filter(row=>!(weightKey(row,dimension)===key && row.as_of_date===day))}));
      setFilterDate(''); setChanged(true); notify('Váha produktu byla odstraněna.');
    }}>Odstraní se váha pro {name(remove)} k {date(remove.as_of_date)}. Pokud odstraníte poslední položku daného data, může se při přepočtu znovu použít starší rozložení.</Confirm>}
  </Modal>;
}
