import {useEffect, useRef, useState} from 'react';
import {loadProjection, loadSimulationInputs, saveSimulation} from './simulationApi';
import type {ProductSubclass, Projection, SimAllocation, SimWeight, SubclassAllocation} from './simulation';

export interface SimulationState {
  allocation: SimAllocation[]; subclasses: ProductSubclass[]; current: SubclassAllocation[];
  projection: Projection | null; loading: boolean; projecting: boolean; error: string; projectionError: string;
}
const empty = (): SimulationState => ({allocation: [], subclasses: [], current: [], projection: null, loading: true, projecting: true, error: '', projectionError: ''});
export function useSimulation(clientId: number, version: number, enabled = true) {
  const [state, setState] = useState<SimulationState>(empty);
  const [reload, setReload] = useState(0);
  const generation = useRef(0);
  useEffect(()=>{
    if (!enabled) return;
    const token = ++generation.current;
    setState(empty());
    loadSimulationInputs(clientId).then(inputs=>{if(token===generation.current)setState(s=>({...s,...inputs,loading:false}));})
      .catch(e=>{if(token===generation.current)setState(s=>({...s,loading:false,error:e.message}));});
    loadProjection(clientId).then(projection=>{if(token===generation.current)setState(s=>({...s,projection,projecting:false}));})
      .catch(e=>{if(token===generation.current)setState(s=>({...s,projecting:false,projectionError:e.message}));});
    return ()=>{generation.current++;};
  },[clientId,version,reload,enabled]);
  async function save(weights: SimWeight[]) {
    const token = generation.current;
    const allocation = await saveSimulation(clientId,weights);
    if(token !== generation.current)return;
    const savedToken = ++generation.current;
    setState(s=>({...s,allocation,projection:null,projecting:true,projectionError:''}));
    // The split stays saved even if loading the outlook fails.
    void loadProjection(clientId).then(projection=>{if(savedToken===generation.current)setState(s=>({...s,projection,projecting:false}));})
      .catch(e=>{if(savedToken===generation.current)setState(s=>({...s,projecting:false,projectionError:e.message}));});
  }
  return {...state, save, retry: ()=>setReload(v=>v+1)};
}
