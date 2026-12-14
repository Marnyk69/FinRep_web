import type {ProductSubclass, Projection, SimAllocation, SubclassAllocation} from './simulation';

// Fixed sample outlook for the demo.
export const demoSubclasses: ProductSubclass[] = [
  {id:1,code:'EQ_GLOBAL',name:'Globální akcie',product_class_id:1,index_series:'DEMO_EQ'},
  {id:2,code:'BOND_GOV',name:'Státní dluhopisy',product_class_id:2,index_series:'DEMO_BOND'},
  {id:3,code:'RE_DIRECT',name:'Přímé nemovitostní fondy',product_class_id:3,index_series:null},
  {id:4,code:'CRYPTO',name:'Kryptoměny',product_class_id:4,index_series:null},
];
export const demoSimAllocation: SimAllocation[] = [
  {client_id:1,product_subclass_id:1,product_subclass_code:'EQ_GLOBAL',product_subclass_name:'Globální akcie',product_class_name:'Akcie',weight:'0.6',updated_at:'2026-11-15T09:00:00Z'},
  {client_id:1,product_subclass_id:2,product_subclass_code:'BOND_GOV',product_subclass_name:'Státní dluhopisy',product_class_name:'Dluhopisy',weight:'0.4',updated_at:'2026-11-15T09:00:00Z'},
];
export const demoSubclassAllocation: SubclassAllocation[] = [
  {item_code:'EQ_GLOBAL',item_name:'Akcie – Globální akcie',value_czk:'3740000',weight:'0.6619'},
  {item_code:'BOND_GOV',item_name:'Dluhopisy – Státní dluhopisy',value_czk:'980000',weight:'0.1735'},
  {item_code:'RE_DIRECT',item_name:'Nemovitostní fondy – Přímé nemovitostní fondy',value_czk:'650000',weight:'0.115'},
  {item_code:'CRYPTO',item_name:'Kryptoměny',value_czk:'280000',weight:'0.0496'},
];
export const demoProjection: Projection = {
  stale:false,detail:'',
  info:{currency_code:'CZK',as_of_date:'2026-11-15',portfolio_value:'5650000',start_value:'4720000',covered_share:'0.8354',horizon_months:120,simulations:5000,seed:20260101,returns_from:'2005-01-01',returns_to:'2026-10-01',fee_current:'0.012',fee_target:'0.01',has_target:true,calculated_at:'2026-11-15T10:00:00Z',excluded:[
    {product_id:4,title:'Nemovitostní fond',subclass:'Přímé nemovitostní fondy',value:'650000',reason:'no_series'},
    {product_id:5,title:'Bitcoin',subclass:'Kryptoměny',value:'280000',reason:'no_series'},
  ]},
  current:[
    {month_index:0,value_date:'2026-11-15',p10:'4720000',p50:'4720000',p90:'4720000'},
    {month_index:12,value_date:'2027-11-15',p10:'3900000',p50:'5010000',p90:'6050000'},
    {month_index:36,value_date:'2029-11-15',p10:'3650000',p50:'5600000',p90:'7900000'},
    {month_index:60,value_date:'2031-11-15',p10:'3500000',p50:'6310000',p90:'10200000'},
    {month_index:120,value_date:'2036-11-15',p10:'3300000',p50:'8440000',p90:'16100000'},
  ],
  target:[
    {month_index:0,value_date:'2026-11-15',p10:'4720000',p50:'4720000',p90:'4720000'},
    {month_index:12,value_date:'2027-11-15',p10:'4100000',p50:'4960000',p90:'5770000'},
    {month_index:36,value_date:'2029-11-15',p10:'3950000',p50:'5470000',p90:'7100000'},
    {month_index:60,value_date:'2031-11-15',p10:'3900000',p50:'6050000',p90:'8900000'},
    {month_index:120,value_date:'2036-11-15',p10:'3850000',p50:'7780000',p90:'13300000'},
  ],
};
