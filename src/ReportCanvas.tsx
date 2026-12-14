import {useEffect,useRef,useState} from 'react';
import type {ReactNode,PointerEvent as ReactPointerEvent} from 'react';
import {GripVertical} from 'lucide-react';
import {positionedBlocks,gridGesture,ROW_HEIGHT,GRID_GAP} from './layout';
import {fitPageBlock} from './reportPages';
import type {ReportBlock} from './types';

const edges=['n','e','s','w','ne','se','sw','nw'];
const labels:Record<string,string>={n:'horní',e:'pravá',s:'dolní',w:'levá',ne:'pravý horní roh',se:'pravý dolní roh',sw:'levý dolní roh',nw:'levý horní roh'};
export default function ReportCanvas({blocks,onChange,selected,onSelect,preview,render,tools,rowCount,rowStep=40}:{rowCount?:number;rowStep?:number;blocks:ReportBlock[];onChange:(b:ReportBlock[])=>void;selected:string;onSelect:(id:string)=>void;preview:boolean;render:(b:ReportBlock)=>ReactNode;tools:(b:ReportBlock,i:number)=>ReactNode}) {
 const [overflow,setOverflow]=useState<string[]>([]);
 const grid=useRef<HTMLDivElement>(null);
 const [draft,setDraft]=useState<ReportBlock[]|null>(null);
 const draftRef=useRef<ReportBlock[]|null>(null);
 const gesture=useRef<{block:ReportBlock;source:ReportBlock[];edge:string;x:number;y:number;scroll:number;step:number;handle:HTMLElement;pointer:number}|null>(null);
 const change=useRef(onChange);change.current=onChange;
 const shown=draft||(rowCount?blocks:positionedBlocks(blocks));
 const fit=(b:ReportBlock)=>rowCount?fitPageBlock(b):b;
 function end(commit:boolean){const g=gesture.current;if(!g)return;gesture.current=null;if(commit&&draftRef.current)change.current(draftRef.current);if(g.handle.hasPointerCapture(g.pointer))g.handle.releasePointerCapture(g.pointer);draftRef.current=null;setDraft(null);}
 useEffect(()=>{const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){end(false);}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[]);
 function begin(e:ReactPointerEvent<HTMLElement>,b:ReportBlock,edge:string){if(e.button!==0)return;e.preventDefault();e.stopPropagation();onSelect(b.id);gesture.current={block:b,source:shown,edge,x:e.clientX,y:e.clientY,scroll:window.scrollY,step:(grid.current!.clientWidth+GRID_GAP)/12,handle:e.currentTarget,pointer:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);}
 function motion(e:ReactPointerEvent<HTMLElement>){const g=gesture.current;if(!g)return;e.preventDefault();const next=fit(gridGesture(g.block,g.edge,Math.round((e.clientX-g.x)/g.step),Math.round((e.clientY-g.y+window.scrollY-g.scroll)/rowStep)));const list=g.source.map(b=>b.id===next.id?next:b);draftRef.current=list;setDraft(list);}
 function keys(e:React.KeyboardEvent, b:ReportBlock,edge:string){onSelect(b.id);if(!e.key.startsWith('Arrow'))return;e.preventDefault();e.stopPropagation();const next=fit(gridGesture(b,edge,e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0));onChange(shown.map(x=>x.id===b.id?next:x));}
 useEffect(()=>{
  const root=grid.current;if(!root)return;
  const check=()=>setOverflow(Array.from(root.querySelectorAll<HTMLElement>('.free-content-box')).filter(e=>e.scrollHeight>e.clientHeight+3||e.scrollWidth>e.clientWidth+3).map(e=>e.parentElement!.dataset.block!));
  const observer=new ResizeObserver(check);observer.observe(root);
  root.querySelectorAll('.free-content-box,.free-content-box>*').forEach(e=>observer.observe(e));check();return()=>observer.disconnect();
 },[blocks,render]);
 const rows=rowCount || Math.max(12,...shown.map(b=>b.y!+b.height!))+(preview?0:8);
 return <div ref={grid} className={`free-canvas ${preview?'free-preview':'free-edit'}`} style={{height:rows*rowStep}}>
 {shown.map((b,i)=><section key={b.id} data-block={b.id} tabIndex={preview?undefined:0} aria-label={preview?undefined:`Upravit blok: ${b.title}`} onPointerDown={e=>{if(!preview&&!(e.target as Element).closest('button,input,select,textarea,a,summary,[role="button"],[contenteditable="true"]'))begin(e,b,'move');}} onPointerMove={motion} onPointerUp={()=>end(true)} onPointerCancel={()=>end(false)} onLostPointerCapture={()=>end(false)} onClick={()=>!preview&&onSelect(b.id)} className={`report-block block-${b.type} free-block ${!preview&&selected===b.id?'selected':''}`} style={{left:`calc(${b.x!}/12 * (100% + 8px))`,top:b.y!*rowStep,width:`calc(${b.width}/12 * (100% + 8px) - 8px)`,height:b.height!*rowStep-8,zIndex:!preview&&selected===b.id?blocks.length+1:i+1}}>
 {!preview&&<div className="canvas-tools no-print"><button type="button" aria-label={`Přesunout blok: ${b.title}`} onPointerDown={e=>begin(e,b,'move')} onPointerMove={motion} onPointerUp={()=>end(true)} onPointerCancel={()=>end(false)} onLostPointerCapture={()=>end(false)} onKeyDown={e=>keys(e,b,'move')}><GripVertical size={16}/></button>{tools(b,i)}</div>}
 <div className="free-content-box">{render(b)}</div>{rowCount&&overflow.includes(b.id)&&<span className="block-overflow no-print">Obsah přesahuje blok – zvětšete jej nebo rozdělte.</span>}
 {!preview&&edges.map(edge=><button key={edge} type="button" className={`free-handle edge-${edge} no-print`} aria-label={`Změnit velikost: ${b.title} · ${labels[edge]}`} onPointerDown={e=>begin(e,b,edge)} onPointerMove={motion} onPointerUp={()=>end(true)} onPointerCancel={()=>end(false)} onLostPointerCapture={()=>end(false)} onKeyDown={e=>keys(e,b,edge)}/>)}
 </section>)}
 </div>;
}
