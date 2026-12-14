import { Allocation } from './components';
import type { AllocationDimension, AllocationRow } from './types';

const palettes = {
  class: ['#3e7664', '#d7ae73', '#95ad85', '#425466'],
  currency: ['#426fbd', '#8b9eaf', '#218b94', '#d4c4c0'],
  region: ['#ae6156', '#d7ae73', '#425466', '#d17a38'],
  subclass: ['#7356a6', '#ad5680', '#8b9eaf', '#c7d6b4'],
};

export default function OverviewAllocation({ rows, dimension }: {
  rows: AllocationRow[];
  dimension: AllocationDimension | 'subclass';
}) {
  return <div className="overview-allocation">
    <Allocation rows={rows} dimension={dimension === 'subclass' ? 'class' : dimension} chartColors={palettes[dimension]} />
  </div>;
}
