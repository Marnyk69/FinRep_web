import {describe,it,expect,vi} from 'vitest';
import {blockRows,moveBlock,snapSize,MagneticDwell,REORDER_DELAY} from './layout';
import {makeBlock} from './domain';
import {validColumns,portfolioCell} from './portfolioColumns';
import type {PortfolioRow} from './types';
describe('Magnetic report grid',()=>{
  it('snaps both dimensions, clamps to the page and never emits free pixel sizes',()=>{
    expect(snapSize(6,8,48,61,50)).toEqual({width:7,height:10});
    expect(snapSize(6,8,-999,-999,50)).toEqual({width:3,height:2});
    expect(snapSize(6,8,999,9999,50)).toEqual({width:12,height:32});
  });
  it('reorders mixed sizes without losing content, dimensions or columns',()=>{
    const a={...makeBlock('text'),id:'a',height:5,content:'Komentář'},b={...makeBlock('holdings'),id:'b',width:6,height:10,columns:['product_title','xirr']},c={...makeBlock('chart'),id:'c'};
    const moved=moveBlock([a,b,c],'a','c');
    expect(moved.map(b=>b.id)).toEqual(['b','c','a']);expect(moved[0]).toEqual(b);expect(moved[2].content).toBe('Komentář');
    expect(moveBlock(moved,'missing','c')).toBe(moved);
  });
  it('resets magnetic dwell on another target rather than continuously jumping',()=>{
    vi.useFakeTimers();const settled=vi.fn();const dwell=new MagneticDwell(settled);
    dwell.hover('a');vi.advanceTimersByTime(REORDER_DELAY-1);expect(settled).not.toHaveBeenCalled();
    dwell.hover('b');vi.advanceTimersByTime(REORDER_DELAY-1);expect(settled).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);expect(settled).toHaveBeenCalledExactlyOnceWith('b');
    dwell.hover('c');dwell.cancel();vi.advanceTimersByTime(REORDER_DELAY);expect(settled).toHaveBeenCalledTimes(1);vi.useRealTimers();
  });
  it('provides row sizes for layouts without height',()=>{expect(blockRows(makeBlock('chart'))).toBe(9);expect(blockRows({...makeBlock('text'),height:4})).toBe(4);});
});
describe('Report columns',()=>{
  it('preserves selected order and filters removed/duplicate column identifiers',()=>expect(validColumns(['xirr','account_name','xirr','fake'])).toEqual(['xirr','account_name']));
  it('keeps missing values distinct from zero',()=>{const row={total_gain:null,xirr:'0'} as unknown as PortfolioRow;expect(portfolioCell(row,'total_gain','CZK')).toBe('—');expect(portfolioCell(row,'xirr','CZK')).toContain('0,0');});
});

