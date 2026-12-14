import {chartColor,simulationDefaults} from './chartColors';
export const rounded=(v:unknown,currency:string)=>`${(Number(v)/1000000).toLocaleString('cs-CZ',{minimumFractionDigits:1,maximumFractionDigits:1})} mil. ${currency==='CZK'?'Kč':currency}`;
import {Bar, BarChart, CartesianGrid, ComposedChart, Area, Line, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {Empty, ErrorBanner, Loading} from './components';
import {date, money, percent} from './domain';
import {allocationComparison, projectionComparison} from './simulation';
import type {SimulationState} from './useSimulation';

function ComparisonLegend({bands=false,chartColors}: {bands?: boolean;chartColors?:string[]}) {
  return <div className="simulation-legend"><span><i style={{background:chartColor(chartColors,0,simulationDefaults)}}/>Aktuální rozložení</span><span><i className="target" style={{background:chartColor(chartColors,1,simulationDefaults)}}/>Navržené rozložení</span>{bands && <small>Čáry: střední scénář · pásmo obsahuje 8 z 10 simulací</small>}</div>;
}
export function SimulationAllocation({state, retry,chartColors}: {state: SimulationState; retry?: ()=>void;chartColors?:string[]}) {
  if(state.loading)return <Loading/>;
  if(state.error)return <ErrorBanner error={state.error} retry={retry}/>;
  const rows = allocationComparison(state.current,state.allocation);
  if(!rows.length)return <Empty title="Rozložení není dostupné">Nastavte navržené rozložení nebo obnovte podklady portfolia.</Empty>;
  return <div className="simulation-allocation"><p className="allocation-caption">Podtřídy aktiv · podíly v portfoliu</p><ComparisonLegend chartColors={chartColors}/>
    <p className="simulation-note">Aktuální váhy se vztahují k celému portfoliu. Navržené váhy určují rozdělení simulované části; její rozsah je uveden u výhledu.</p>
    {!state.allocation.length && <p className="simulation-note">Navržené rozložení zatím není nastavené.</p>}
    <div className="simulation-bar-scroll"><div style={{width:"100%",height:Math.max(300,rows.length*55)}}><ResponsiveContainer width="100%" height="100%"><BarChart layout="vertical" data={rows} margin={{top:15,left:0,right:15,bottom:32}}><CartesianGrid vertical={false} strokeDasharray="3 4"/><XAxis type="number" tickFormatter={v=>percent(v)}/><YAxis type="category" dataKey="name" width={150} tick={{fontSize:10}}/><Tooltip formatter={v=>percent(Number(v))}/><Bar dataKey="current" name="Aktuální rozložení" fill={chartColor(chartColors,0,simulationDefaults)} radius={[3,3,0,0]} isAnimationActive={false}/><Bar dataKey="target" name="Navržené rozložení" fill={chartColor(chartColors,1,simulationDefaults)} radius={[3,3,0,0]} isAnimationActive={false}/></BarChart></ResponsiveContainer></div></div>
    <section className="simulation-details"><h4>Přesné váhy podtříd</h4><div className="table-scroll"><table><thead><tr><th>Podtřída aktiv</th><th className="numeric">Aktuální</th><th className="numeric">Navržené</th></tr></thead><tbody>{rows.map(r=><tr key={r.code}><td>{r.name}</td><td className="numeric">{percent(r.current)}</td><td className="numeric">{percent(r.target)}</td></tr>)}</tbody></table></div></section>
  </div>;
}
export function ProjectionChart({state, retry,part='all',chartColors,terInAppendix}: {state: SimulationState; terInAppendix?: boolean; retry?: ()=>void;chartColors?:string[];part?:'all'|'chart'|'scenarios'|'details'|'excluded'}) {
  if(state.projecting)return <div role="status"><Loading/><p className="simulation-note">Načítá se simulace; případný přepočet může chvíli trvat.</p></div>;
  if(state.projectionError)return <ErrorBanner error={state.projectionError} retry={retry}/>;
  const projection = state.projection;
  if(!projection?.info)return <Empty title="Simulace zatím není dostupná">{projection?.detail || 'Pro výpočet musí být dostupné portfolio a dostatečná historie indexů.'}</Empty>;
  const {info} = projection;
  const missing = info.missing_ter || [];
  const notice = missing.length > 0 && <div className="ter-notice">
    <strong>Výhled po odečtení nákladů nelze spočítat.</strong>
    <div>Chybí roční nákladovost (TER). {terInAppendix && 'Seznam produktů najdete v příloze Problémy výpočtu.'}</div>
    {!terInAppendix && <ul>{missing.map(product => <li key={product.product_id}>{product.title || `Produkt #${product.product_id}`}</li>)}</ul>}
  </div>;
  if (notice && (!info.excluded.length || (part !== 'all' && part !== 'excluded'))) return notice;
  const rows = projectionComparison(projection).map(r=>({...r,time:Date.parse(r.day)}));
  const maximum=Math.max(0,...rows.flatMap(r=>[...(r.currentBand || []),...(r.targetBand || [])]));
  const step=5000000; const ceiling=Math.max(step,Math.ceil(maximum/step)*step);
  const ticks=Array.from({length:Math.round(ceiling/step)+1},(_,i)=>i*step);
  const years=Array.from({length:Math.floor(info.horizon_months/12)+1},(_,i)=>{const d=new Date(info.as_of_date);d.setUTCFullYear(d.getUTCFullYear()+i);return d.getTime();});
  const currency = info.currency_code;
  const show=(section:string)=>part==='all'||part===section;
  return <div className={`simulation-projection projection-part-${part}`}>{notice}{!notice && show('chart')&&<><h3>Možný vývoj simulované části portfolia ({rounded(info.start_value,currency)}, {Math.round(Number(info.covered_share)*100)} %)</h3>
    {part==='all' && projection.stale && <div className="warning-banner no-print">Simulace není aktuální. Zobrazen je předchozí výpočet z {date(info.calculated_at)}. {projection.detail || 'Obnovte simulaci po dokončení přepočtu.'}</div>}
    {part==='all' && !projection.stale && projection.detail && <p className="simulation-note">{projection.detail}</p>}
    <p className="simulation-note">Výpočet k {date(info.calculated_at)} · {currency}. Modelový vývoj není zárukou budoucího výsledku.</p><ComparisonLegend bands chartColors={chartColors}/>{part==='all' && projection.current.length !== info.horizon_months+1 && <p className="simulation-note">Řada neobsahuje všechny měsíce ({projection.current.length} bodů). Rozestupy odpovídají skutečným datům; chybějící hodnoty se nedopočítávají.</p>}
    {!info.has_target && <p className="simulation-note">Pro porovnání druhé varianty nastavte navržené rozložení.</p>}
    {info.has_target && !projection.target.length && <p className="simulation-note">Navržené rozložení je nastavené, ale jeho časová řada zatím není dostupná.</p>}
    {rows.length ? <div className="projection-chart"><ResponsiveContainer width="100%" height="100%"><ComposedChart data={rows} margin={{top:15,right:55,left:5,bottom:20}}><CartesianGrid vertical={false} strokeDasharray="3 4"/><XAxis type="number" scale="time" domain={['dataMin','dataMax']} ticks={years} dataKey="time" tickFormatter={v=>new Intl.DateTimeFormat('cs-CZ',{year:'numeric'}).format(new Date(v))} minTickGap={50} tick={{fontSize:10}}/><YAxis domain={[0,ceiling]} ticks={ticks} width={90} tickFormatter={v=>rounded(v,currency)} tick={{fontSize:10}}/><Tooltip labelFormatter={v=>date(new Date(Number(v)).toISOString())} formatter={(v,name)=>[Array.isArray(v) ? v.map(n=>rounded(n,currency)).join(' – ') : rounded(v,currency),name]}/><Area dataKey="currentBand" name="Aktuální · pásmo scénářů" stroke={chartColor(chartColors,0,simulationDefaults)} strokeWidth={1} fill={chartColor(chartColors,0,simulationDefaults)} fillOpacity={0.13} connectNulls={false} isAnimationActive={false}/><Area dataKey="targetBand" name="Navržené · pásmo scénářů" stroke={chartColor(chartColors,1,simulationDefaults)} strokeWidth={1} fill={chartColor(chartColors,1,simulationDefaults)} fillOpacity={0.13} connectNulls={false} isAnimationActive={false}/><Line dataKey="current" name="Aktuální · střední scénář" stroke={chartColor(chartColors,0,simulationDefaults)} strokeWidth={2.5} dot={false} connectNulls={false} isAnimationActive={false}/><Line dataKey="target" name="Navržené · střední scénář" stroke={chartColor(chartColors,1,simulationDefaults)} strokeWidth={2.5} strokeDasharray="6 3" dot={false} connectNulls={false} isAnimationActive={false}/></ComposedChart></ResponsiveContainer></div> : <Empty title="Časová řada zatím není dostupná"/>}
    </>}{!notice && show('scenarios')&&<><table className="scenario-table"><thead><tr><th>Horizont / rozložení</th><th>Pesimistická</th><th>Střední</th><th>Optimistická</th></tr></thead><tbody>{[36,60,120].filter(month=>month<=info.horizon_months).flatMap(month=>(['current','target'] as const).filter(kind=>kind==='current'||info.has_target).map(kind=>{const point=projection[kind].find(p=>p.month_index===month);return <tr key={`${month}-${kind}`}><td>{month/12} {month===36?'roky':'let'} · {kind==='current'?'Aktuální':'Navržené'}</td><td>{point?rounded(point.p10,currency):'—'}</td><td>{point?rounded(point.p50,currency):'—'}</td><td>{point?rounded(point.p90,currency):'—'}</td></tr>;}))}</tbody></table>
    <p className="simulation-note">Scénáře odpovídají dolní hranici, mediánu a horní hranici modelu; nejde o scénáře dokumentu KID. Chybějící měsíce web nedopočítává.</p>
    </>}{!notice && show('details')&&<><p className="simulation-note">Simulovaná část: <strong>{money(info.start_value,currency)}</strong> ({percent(info.covered_share)} portfolia). Horizont {info.horizon_months} měsíců · {info.simulations.toLocaleString('cs-CZ')} simulací. Výpočet {date(info.calculated_at)}.</p>
    <p className="simulation-note">Modelový vývoj vychází z historie indexů {date(info.returns_from)} až {date(info.returns_to)}. Hodnota skončila v pásmu v 8 z 10 simulací. Nejde o záruku budoucího výsledku. Hodnoty jsou v {currency}.</p>
    <p className="simulation-note">Roční nákladovost ve výpočtu: aktuální {percent(info.fee_current)}{info.has_target && <> · navržená {percent(info.fee_target)}</>}.</p>
    </>}{show('excluded')&&<>{!info.excluded.length&&<p className="simulation-note">Žádná část portfolia nebyla ze simulace vyřazena.</p>}{!!info.excluded.length && <section className="simulation-details"><h4>Nezahrnuté části portfolia ({info.excluded.length})</h4><div className="table-scroll"><table><thead><tr><th>Produkt / podtřída</th><th className="numeric">Hodnota</th><th>Důvod</th></tr></thead><tbody>{info.excluded.map((r,i)=><tr key={`${r.product_id}:${i}`}><td>{r.title}<small>{r.subclass}</small></td><td className="numeric">{money(r.value,currency)}</td><td>{r.reason==='no_series'?'Chybí indexová řada':'Nedostatečná historie'}</td></tr>)}</tbody></table></div></section>}
  </>}
  </div>;
}
