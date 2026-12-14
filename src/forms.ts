import type { Catalogs, Field } from './types';

export function fieldsFor(kind: string, catalogs: Catalogs): Field[] {
  const f = (name: string, label: string, type = 'text', required = false): Field => ({name, label, type, required});
  const select = (name: string, label: string, key: string, required = false): Field => ({ name, label, type: key === 'currencies' ? 'text' : 'integer', required, options: (catalogs[key] || []).map(r => ({value: key === 'currencies' ? r.code : r.id, label: r.name || r.title || r.code})) });
  const currency = select('currency_code', 'Měna', 'currencies', true);
  const note = f('note', 'Poznámka', 'textarea');
  if (kind === 'accounts') return [f('name','Název účtu'),f('account_number','Číslo účtu / smlouvy','text',true),currency,select('institution_id','Instituce','institutions'),select('account_type_id','Typ účtu','account-types'),f('opened_at','Datum otevření','date'),note];
  if (kind === 'account-products') return [
    select('product_id','Produkt','products',true),currency,select('bucket_id','Bucket','buckets'),
    f('is_in_portfolio','Zahrnout do portfolia','checkbox'),f('is_managed','Ve správě poradce','checkbox'),f('is_in_decumulation','Ve fázi čerpání','checkbox'),f('is_secured','Zajištěný produkt','checkbox'),
    f('valuation_method','Metoda ocenění'),f('start_date','Počátek investice','date'),f('takeover_date','Datum převzetí','date'),f('takeover_value','Hodnota při převzetí','decimal'),f('end_date','Datum ukončení','date'),
    f('one_time_investment','Jednorázová investice','decimal'),f('regular_investment','Pravidelná investice','decimal'),f('payments_per_year','Počet plateb za rok','integer'),f('entry_fee','Vstupní poplatek','decimal'),note
  ];
  if (kind === 'assets') return [f('title','Název majetku','text',true),{
    ...select('asset_subclass_id','Typ majetku','asset-subclasses',true),
    groups: (catalogs['asset-classes'] || []).map(r=>({value:r.id,label:r.name})),
    options:(catalogs['asset-subclasses'] || []).map(r=>({value:r.id,label:r.name,group:r.asset_class_id}))
  },currency,f('purchase_value','Pořizovací hodnota','decimal',true),f('purchase_date','Datum pořízení','date'),f('is_managed','Ve správě poradce','checkbox'),note];
  if (kind === 'liabilities') return [f('title','Název závazku','text',true),select('liability_type_id','Typ závazku','liability-types',true),select('institution_id','Instituce','institutions'),currency,f('principal_amount','Jistina','decimal',true),f('interest_rate','Úroková sazba','decimal'),f('monthly_payment','Měsíční splátka','decimal'),f('start_date','Datum počátku','date'),f('maturity_date','Datum splatnosti','date'),f('fixation_end_date','Konec fixace','date'),select('collateral_asset_id','Zastavený majetek','assets'),note];
  if (kind === 'balances') return [f('balance_date','Datum stavu','date',true),f('balance','Zůstatek závazku','decimal',true),f('source','Zdroj')];
  if (kind === 'valuations') return [f('valuation_date','Datum ocenění','date',true),currency,f('value','Hodnota','decimal',true),f('source','Zdroj ocenění')];
  if (kind === 'flows') return [f('flow_date','Datum toku','date',true),select('flow_type_id','Typ toku','flow-types',true),currency,f('value','Částka','decimal',true),f('source','Zdroj')];
  if (kind === 'products') return [
    f('title','Název produktu','text',true),select('product_class_id','Třída produktu','product-classes',true),currency,f('isin','ISIN'),f('ticker','Ticker'),select('producer_id','Poskytovatel','institutions'),
    f('is_currency_hedged','Měnově zajištěný','checkbox'),f('strategy','Strategie','textarea'),f('valid_from','Platnost od','date'),f('valid_to','Platnost do','date'),f('risk_level','Rizikovost (1–7)','integer'),
    f('min_horizon_years','Minimální horizont v letech','decimal'),f('lock_up_years','Doba uzamčení v letech','decimal'),f('liquidity_days','Likvidita ve dnech','integer'),f('min_investment','Minimální investice','decimal'),f('distribution_frequency','Frekvence výplat','integer'),f('valuation_method','Metoda ocenění'),
    f('entry_fee','Vstupní poplatek','decimal'),f('management_fee','Poplatek za správu','decimal'),f('performance_fee','Výkonnostní poplatek','decimal'),f('performance_hurdle','Výkonnostní hranice','decimal'),f('ter','TER','decimal'),
    f('ms_category','Morningstar kategorie'),f('ms_star_rating','Morningstar hvězdičky (1–5)','integer'),{...f('ms_medalist_rating','Morningstar Medalist'),options:['Gold','Silver','Bronze','Neutral','Negative'].map(value=>({value,label:value}))},f('ms_esg_globes','Morningstar ESG (1–5)','integer'),f('aum','Objem spravovaných aktiv','decimal'),f('aum_date','Datum objemu aktiv','date')
  ];
  if (kind === 'institutions') return [f('name','Název instituce','text',true),f('institution_type','Typ instituce'),{...f('country_code','Kód země'),help:'Dvě velká písmena, např. CZ.'}];
  if (kind === 'buckets') return [f('name','Název bucketu','text',true),f('sort_order','Pořadí','integer')];
  if (kind === 'currencies') return [f('code','Kód měny','text',true),f('name','Název měny','text',true),f('minor_unit','Počet desetinných míst','integer')];
  if (kind === 'account-types') return [f('name','Název','text',true),f('is_tax_advantaged','Daňově zvýhodněný účet','checkbox')];
  const base = [f('code','Kód','text',true),f('name','Název','text',true),f('sort_order','Pořadí','integer')];
  if (kind === 'asset-subclasses') base.push(select('asset_class_id','Skupina majetku','asset-classes',true),f('is_investment','Investiční majetek','checkbox'));
  return base;
}

