import { motionArc, motionBounds, motionIntersectsBox, workToMachine } from './geometry';
import type { CollisionEvent, ComparisonReport, MachineConfig, MotionSegment, ParseResult, Point4 } from '../types';
const distance=(a:Point4,b:Point4)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z,a.w-b.w);
function expandedBox(box: MachineConfig['stock'], radius: number) {
  const { x, y, z } = box.origin;
  return {
    min: { x: x - box.x / 2 - radius, y: y - box.y / 2 - radius, z: z - radius, w: 0 },
    max: { x: x + box.x / 2 + radius, y: y + box.y / 2 + radius, z: z + box.z + radius, w: 0 },
  };
}

export function analyzeCollisions(result: ParseResult, machine: MachineConfig): CollisionEvent[] {
  const events: CollisionEvent[] = [];
  for (const segment of result.segments) {
    const { line } = segment;
    const path: MotionSegment = {
      ...segment, start: segment.machineStart, end: segment.machineEnd,
      center: segment.center && workToMachine(segment, segment.center),
    };
    const arc = motionArc(path);
    const bounds = motionBounds(path, arc);
    for (const axis of ['x', 'y', 'z', 'w'] as const) {
      const [low, high] = machine.limits[axis];
      for (const value of [bounds.min[axis], bounds.max[axis]]) {
        if (value < low - 1e-9 || value > high + 1e-9) events.push({
          line, type: 'overtravel', severity: 'error',
          message: `Machine ${axis.toUpperCase()}=${value.toFixed(3)} exceeds travel ${low}～${high}`,
        });
      }
    }
    const tool = machine.tools.find(t => t.number === segment.tool);
    if (segment.tool && !tool) events.push({ line, type: 'undefined-tool', severity: 'warning', message: `T${segment.tool} tool size is undefined` });
    const radius = (tool?.diameter ?? 10) / 2;
    if (segment.kind === 'rapid' && motionIntersectsBox(path, expandedBox(machine.stock, radius), arc)) {
      events.push({ line, type: 'rapid-stock', severity: 'error', message: 'Rapid move intersects stock' });
    }
    for (const fixture of machine.fixtures) {
      if (motionIntersectsBox(path, expandedBox(fixture, radius), arc)) {
        events.push({ line, type: 'tool-fixture', severity: 'error', message: `Tool may hit fixture "${fixture.id}"` });
      }
    }
  }
  const seen = new Set<string>();
  return events.filter(event => {
    const key = JSON.stringify([event.line, event.type, event.message]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function comparePrograms(a:ParseResult,b:ParseResult):ComparisonReport{
  const max=Math.max(a.blocks.length,b.blocks.length);let lineChanges=0;for(let i=0;i<max;i++)if(a.blocks[i]?.normalized!==b.blocks[i]?.normalized)lineChanges++;
  const ds:number[]=[];for(const s of a.segments){if(!b.segments.length)continue;ds.push(Math.min(...b.segments.map(t=>distance(s.end,t.end))));}
  return {lineChanges,maxDeviation:ds.length?Math.max(...ds):0,meanDeviation:ds.length?ds.reduce((x,y)=>x+y,0)/ds.length:0,timeDelta:b.totals.estimatedSeconds-a.totals.estimatedSeconds};
}
