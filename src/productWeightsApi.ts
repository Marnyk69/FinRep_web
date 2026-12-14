import {request, session} from './api';
import {percentageToWeight, productWeightChangeKey, weightRowPath} from './productWeights';
import type {ProductWeight, ProductWeights} from './productWeights';
import type {AllocationDimension} from './types';

export async function loadProductWeights(productId: number): Promise<ProductWeights> {
  const [classes, currencies, regions] = await Promise.all([
    request<ProductWeight[]>(`/products/${productId}/subclass-weights`),
    request<ProductWeight[]>(`/products/${productId}/currency-weights`),
    request<ProductWeight[]>(`/products/${productId}/region-weights`),
  ]);
  return {class: classes, currency: currencies, region: regions};
}
function changed(productId: number) {
  if (session.mode === 'api') sessionStorage.setItem(productWeightChangeKey(session.mode, productId), new Date().toISOString());
}
export async function saveProductWeight(productId: number, dimension: AllocationDimension, key: string, asOf: string, percentage: string): Promise<ProductWeight> {
  const path = weightRowPath(productId, dimension, key, asOf);
  const row = await request<ProductWeight>(path, 'PUT', {weight: percentageToWeight(percentage)});
  changed(productId);
  return row;
}
export async function deleteProductWeight(productId: number, dimension: AllocationDimension, key: string, asOf: string): Promise<void> {
  await request(weightRowPath(productId, dimension, key, asOf), 'DELETE');
  changed(productId);
}
