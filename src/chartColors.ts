import type {AllocationRow} from './types';
export const chartPalette=[
 ['#3e7664','Lesní zelená'],['#95ad85','Šalvějová'],['#c7d6b4','Světle zelená'],['#d7ae73','Zlatá'],['#8b9eaf','Šedomodrá'],['#d4c4c0','Písková'],
 ['#426fbd','Modrá'],['#7356a6','Fialová'],['#ad5680','Malinová'],['#ae6156','Cihlová'],['#d17a38','Oranžová'],['#218b94','Tyrkysová'],['#425466','Břidlicová'],
 ['#3d7962','Tmavá zelená'],['#bbc6ae','Jemná zelená']
] as const;
export const pieDefaults=['#3e7664','#95ad85','#c7d6b4','#d7ae73','#8b9eaf','#d4c4c0'];
export const valueDefaults=['#3d7962','#bbc6ae'];
export const simulationDefaults=['#3e7664','#426fbd'];
export const barDefaults=['#3e7664','#ae6156'];
export function validChartColors(value:unknown):string[]|undefined {
 if(!Array.isArray(value))return undefined;
 return value.map(c=>chartPalette.some(([color])=>color===c)?c:'');
}
export function chartColor(value:string[]|undefined,index:number,defaults:readonly string[]=pieDefaults){
 const color=value?.[index];return chartPalette.some(([allowed])=>allowed===color)?color!:defaults[index%defaults.length];
}
export function rankedAllocationColors(rows:AllocationRow[],preferences?:string[]){
 const ranked=rows.map((row,index)=>({index,value:Number(row.value_czk)})).sort((a,b)=>(Number.isFinite(b.value)?b.value:0)-(Number.isFinite(a.value)?a.value:0)||a.index-b.index);
 const result:string[]=[];ranked.forEach((row,rank)=>{result[row.index]=chartColor(preferences,rank);});return result;
}
