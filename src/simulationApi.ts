import {apiMessage} from './apiMessages';
import {clientRequest, request, requestAll, session} from './api';
import type {ProductSubclass, Projection, SimAllocation, SimWeight, SubclassAllocation} from './simulation';

export async function loadSimulationInputs(id: number) {
  const [allocation, subclasses, current] = await Promise.all([
    request<SimAllocation[]>(`/clients/${id}/sim-allocation`),
    requestAll<ProductSubclass>('/product-subclasses'),
    request<SubclassAllocation[]>(`/clients/${id}/reports/allocation?dimension=subclass`),
  ]);
  return {allocation, subclasses, current};
}
export async function loadProjection(id: number) {
  const projection = await request<Projection>(`/clients/${id}/reports/projection`, 'GET', undefined, 60000);
  if (!projection.detail || session.mode === 'demo') return projection;
  return {...projection, detail: apiMessage(503, projection.detail)};
}
export const saveSimulation = (id: number, weights: SimWeight[]) => clientRequest<SimAllocation[]>(id, `/clients/${id}/sim-allocation`, 'PUT', weights, 60000);
