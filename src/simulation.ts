import {percentageToWeight} from './productWeights';

export interface ProductSubclass {id: number; code: string; name: string; product_class_id: number; index_series: string | null}
export interface SimWeight {product_subclass_id: number; weight: string}
export interface SimAllocation extends SimWeight {client_id: number; product_subclass_code: string; product_subclass_name: string; product_class_name: string; updated_at: string}
export interface SubclassAllocation {item_code: string; item_name: string; weight: string | null; value_czk: string}
export interface ProjectionPoint {month_index: number; value_date: string; p10: string; p50: string; p90: string}
export interface Projection {
  info: null | {missing_ter?: {product_id: number; title: string}[]; currency_code: string; as_of_date: string; portfolio_value: string; start_value: string; covered_share: string; horizon_months: number; simulations: number; seed: number; returns_from: string; returns_to: string; fee_current: string | null; fee_target: string | null; has_target: boolean; calculated_at: string; excluded: {product_id: number; title: string; subclass: string; value: string; reason: 'no_series' | 'short_history'}[]};
  stale: boolean; detail: string | null; current: ProjectionPoint[]; target: ProjectionPoint[];
}

// Validates the entered split; the weights must add up to exactly 100 %.
export function simulationPayload(entries: {id: number; percentage: string}[], subclasses: ProductSubclass[]): SimWeight[] {
  const used = new Set<number>();
  const rows = entries.filter(row=>row.percentage.trim() !== '').map(row=>{
    const weight = percentageToWeight(row.percentage);
    if (weight === '0') return null;
    if (used.has(row.id)) throw new Error('Podtřídu lze zadat pouze jednou.');
    used.add(row.id);
    if (!subclasses.some(s=>s.id===row.id && s.index_series)) throw new Error('Vyberte podtřídu s dostupnou indexovou řadou.');
    return {product_subclass_id: row.id, weight};
  }).filter((row): row is SimWeight=>row !== null);
  if (!rows.length || rows.length > 100) throw new Error('Zadejte 1 až 100 podtříd s kladnou vahou.');
  const units = (weight: string) => {const [whole, fraction=''] = weight.split('.'); return BigInt(whole + fraction.padEnd(24, '0'));};
  if (rows.reduce((sum,row)=>sum + units(row.weight), 0n) !== 10n ** 24n) throw new Error('Součet zadaných vah musí být přesně 100 %.');
  return rows;
}

// Rows are paired by subclass code.
export function allocationComparison(current: SubclassAllocation[], target: SimAllocation[]) {
  const codes = [...new Set([...current.map(r=>r.item_code), ...target.map(r=>r.product_subclass_code)])];
  return codes.map(code=>{
    const actual = current.find(r=>r.item_code===code), proposed = target.find(r=>r.product_subclass_code===code);
    return {code, name: actual?.item_name || `${proposed!.product_class_name} – ${proposed!.product_subclass_name}`,
      current: actual?.weight == null ? null : Number(actual.weight), target: proposed ? Number(proposed.weight) : null};
  });
}
export function projectionComparison(projection: Projection) {
  const current = new Map(projection.current.map(p=>[p.value_date,p]));
  const target = new Map((projection.info?.has_target ? projection.target : []).map(p=>[p.value_date,p]));
  return [...new Set([...current.keys(), ...target.keys()])].sort().map(day=>{
    const a = current.get(day), b = target.get(day);
    return {day, current: a ? Number(a.p50) : null, target: b ? Number(b.p50) : null,
      currentBand: a ? [Number(a.p10),Number(a.p90)] : null, targetBand: b ? [Number(b.p10),Number(b.p90)] : null};
  });
}
