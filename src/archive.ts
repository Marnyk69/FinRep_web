import {request,requestAll} from './api';
import type {Client,Catalogs,RecordData} from './types';
export interface ArchiveDocument { kind:'client-archive';version:1;capturedAt:string;client:Client;catalogs:Catalogs;accounts:RecordData[];assets:RecordData[];liabilities:RecordData[];reports:RecordData[];layout:unknown }
export async function captureClient(client:Client,catalogs:Catalogs):Promise<ArchiveDocument> {
  const root=`/clients/${client.id}`;
  const [accounts,assets,liabilities,reports,layout]=await Promise.all([
    requestAll<RecordData>(root+'/accounts'),requestAll<RecordData>(root+'/assets'),requestAll<RecordData>(root+'/liabilities'),requestAll<RecordData>(root+'/saved-reports'),request(root+'/report-layout')
  ]);
  const result:ArchiveDocument={kind:'client-archive',version:1,capturedAt:new Date().toISOString(),client:{...client},catalogs,accounts:[],assets:[],liabilities:[],reports,layout};
  // Archiving stops if any part of the snapshot fails to load.
  for(const account of accounts) {
    const [owners,products]=await Promise.all([requestAll(`/accounts/${account.id}/owners`),requestAll<RecordData>(`/accounts/${account.id}/account-products`)]);
    const entries=[];
    for(const product of products) {
      const [flows,valuations]=await Promise.all([requestAll(`/account-products/${product.id}/flows`),requestAll(`/account-products/${product.id}/valuations`)]);
      entries.push({...product,flows,valuations});
    }
    result.accounts.push({...account,owners,products:entries});
  }
  for(const asset of assets) {
    const [owners,valuations]=await Promise.all([requestAll(`/assets/${asset.id}/owners`),requestAll(`/assets/${asset.id}/valuations`)]);
    result.assets.push({...asset,owners,valuations});
  }
  for(const liability of liabilities) {
    const [owners,balances]=await Promise.all([requestAll(`/liabilities/${liability.id}/owners`),requestAll(`/liabilities/${liability.id}/balances`)]);
    result.liabilities.push({...liability,owners,balances});
  }
  return result;
}
export async function archiveClient(client:Client,catalogs:Catalogs) {
  if(!client.is_active)throw new Error('Klient je již archivován.');
  const current=await request<Client>(`/clients/${client.id}`);
  if(!current.is_active)throw new Error('Klient byl mezitím archivován. Obnovte seznam.');
  const document=await captureClient(current,catalogs);
  await request(`/clients/${client.id}/saved-reports`,'POST',{title:'Úplný archiv klienta',as_of_date:document.capturedAt.slice(0,10),currency_code:'CZK',document});
  await request(`/clients/${client.id}`,'PATCH',{is_active:false});
}
export async function readArchive(client:Client,catalogs:Catalogs) {
  const saved=await requestAll<RecordData>(`/clients/${client.id}/saved-reports`);
  for(const summary of [...saved].sort((a,b)=>b.id-a.id)){
    const detail=await request(`/clients/${client.id}/saved-reports/${summary.id}`);
    if(detail.document?.kind==='client-archive')return {document:detail.document as ArchiveDocument,snapshot:true};
  }
  // Archives without a stored snapshot print the current records.
  return {document:await captureClient(client,catalogs),snapshot:false};
}

