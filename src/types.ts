export interface User { id: number | null; email: string; is_admin: boolean | null }
export interface Client { id: number; first_name: string; last_name: string; email: string | null; phone: string | null; birth_date?: string | null; note: string | null; is_active: boolean }
export interface RecordData { id: number; [key: string]: any }
export interface Account extends RecordData { name: string | null; account_number: string; currency_code: string; institution_id: number | null }
export interface Holding extends RecordData { account_id: number; product_id: number; currency_code: string; is_in_portfolio: boolean; bucket_id: number | null }
export interface Product extends RecordData { title: string; currency_code: string; product_class_id: number; advisor_id: number | null; isin?: string }
export interface Asset extends RecordData { title: string; purchase_value: string; currency_code: string; asset_subclass_id: number }
export interface CalcIssue {
  account_id: number; account_name: string | null; account_product_id: number;
  product_id: number; product_title: string | null; currency_code: string;
  as_of_date: string; severity: 'error' | 'warning'; issue: string; detail: string | null;
}
export interface Summary { oldest_end_value_date: string | null; end_value_date: string | null; twr_gap: string | null; [key: string]: string | number | null; end_value: string | null; total_gain: string | null; net_deposits: string | null; twr: string | null; xirr: string | null; as_of_date: string; refreshed_at: string; currency_code: string }
export interface PortfolioRow extends RecordData { account_id: number; account_name: string | null; product_id: number; twr_gap?: string | null; end_value_date?: string | null; account_product_id: number; product_title: string; end_value: string | null; total_gain: string | null; portfolio_weight: string | null; twr: string | null; currency_code: string }
export interface Point { value_date: string; value: string | null; net_invested: string | null; twr: string | null }
export type AllocationDimension = 'class' | 'currency' | 'region';
export interface AllocationRow { twr_gap?: string | null; [key: string]: any; advisor_id: number; client_id: number; dimension: AllocationDimension; item_code: string; item_name: string; sort_order: number | null; value_czk: string; weight: string | null; as_of_date: string; refreshed_at: string }
export interface ClientData { issues: CalcIssue[]; subclasses?: AllocationRow[]; currency: string; accounts: Account[]; holdings: Holding[]; assets: Asset[]; liabilities: RecordData[]; summary: Summary | null; portfolio: PortfolioRow[]; series: Point[]; allocations: Record<AllocationDimension, AllocationRow[]> }
export type Catalogs = Record<string, RecordData[]>;
export type BlockType = 'heading' | 'text' | 'metric' | 'chart' | 'allocation' | 'holdings' | 'assets' | 'liabilities' | 'projection' | 'suballocation' | 'comparison' | 'projection_scenarios' | 'projection_details' | 'projection_excluded';
export interface ReportBlock { chartColors?:string[]; projectionSplit?:boolean; page?:number; x?:number; y?:number; allocationSettings?: {metric:string;period:string;chart?:'pie'|'bar'|'vertical'}; id: string; type: BlockType; title: string; content: string; width: number; height?: number; columns?: string[]; size: 'small' | 'medium' | 'large'; metric: string; chart: 'value' | 'twr'; dimension?: AllocationDimension }
export interface ReportDocument { pageCount?:number; title: string; subtitle: string; currency: string; blocks: ReportBlock[] }
export interface SavedReport { document: ReportDocument; revision: number; updated_at?: string }
export interface Template extends SavedReport { id: number; name: string }
export interface Field { name: string; label: string; type?: string; required?: boolean; options?: { value: string | number; label: string; group?: number }[]; groups?: {value: number; label: string}[]; help?: string }
