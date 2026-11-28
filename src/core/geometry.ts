import type { MotionSegment, Point4 } from '../types';

const turn = 2 * Math.PI;
const axes = ['x', 'y', 'z', 'w'] as const;

export function describeArc(start: Point4, end: Point4, center: Point4, plane: MotionSegment['plane'], clockwise: boolean) {
  const [u, v, axial] = plane === 'G18' ? ['x', 'z', 'y'] as const
    : plane === 'G19' ? ['y', 'z', 'x'] as const : ['x', 'y', 'z'] as const;
  const startAngle = Math.atan2(start[v] - center[v], start[u] - center[u]);
  const endAngle = Math.atan2(end[v] - center[v], end[u] - center[u]);
  let sweep = endAngle - startAngle;
  if (clockwise && sweep >= 0) sweep -= turn;
  if (!clockwise && sweep <= 0) sweep += turn;
  const radius = (Math.hypot(start[u] - center[u], start[v] - center[v])
    + Math.hypot(end[u] - center[u], end[v] - center[v])) / 2;
  return { start, end, center, u, v, axial, startAngle, sweep, radius };
}

type Arc = ReturnType<typeof describeArc>;
export function motionArc(segment: MotionSegment) {
  if (!segment.center || (segment.kind !== 'arc-cw' && segment.kind !== 'arc-ccw')) return undefined;
  return describeArc(segment.start, segment.end, segment.center, segment.plane, segment.kind === 'arc-cw');
}

export function arcLength(arc: Arc) {
  return Math.hypot(arc.sweep * arc.radius, arc.end[arc.axial] - arc.start[arc.axial], arc.end.w - arc.start.w);
}

function arcPoint(arc: Arc, t: number): Point4 {
  if (t <= 0) return { ...arc.start };
  if (t >= 1) return { ...arc.end };
  const point = { ...arc.start };
  for (const axis of [arc.axial, 'w'] as const) point[axis] += t * (arc.end[axis] - arc.start[axis]);
  const angle = arc.startAngle + t * arc.sweep;
  point[arc.u] = arc.center[arc.u] + arc.radius * Math.cos(angle);
  point[arc.v] = arc.center[arc.v] + arc.radius * Math.sin(angle);
  return point;
}

function fractionAtAngle(arc: Arc, angle: number) {
  const delta = (angle - arc.startAngle) * Math.sign(arc.sweep);
  return ((delta % turn + turn) % turn) / Math.abs(arc.sweep);
}

export function motionBounds(segment: MotionSegment, arc = motionArc(segment)) {
  const min = { ...segment.start }, max = { ...segment.start };
  const include = (point: Point4) => {
    for (const axis of axes) {
      min[axis] = Math.min(min[axis], point[axis]);
      max[axis] = Math.max(max[axis], point[axis]);
    }
  };
  include(segment.end);
  if (arc) {
    for (let i = 0; i < 4; i++) {
      const t = fractionAtAngle(arc, i * Math.PI / 2);
      if (t > 0 && t < 1) include(arcPoint(arc, t));
    }
  }
  return { min, max };
}

type Box = { min: Point4; max: Point4 };
const spatialAxes = ['x', 'y', 'z'] as const;
const epsilon = 1e-9;

export function motionIntersectsBox(segment: MotionSegment, box: Box, arc = motionArc(segment)): boolean {
  if (!arc) {
    // Intersect the three slabs with the finite parameter interval of the move.
    let first = 0, last = 1;
    for (const axis of spatialAxes) {
      const start = segment.start[axis], delta = segment.end[axis] - start;
      const low = box.min[axis] - epsilon, high = box.max[axis] + epsilon;
      if (delta === 0) {
        if (start < low || start > high) return false;
        continue;
      }
      const a = (low - start) / delta, b = (high - start) / delta;
      first = Math.max(first, Math.min(a, b));
      last = Math.min(last, Math.max(a, b));
      if (first > last) return false;
    }
    return true;
  }

  // An arc or helix can enter a closed box only at its start or through a face.
  const inside = (point: Point4) => spatialAxes.every(axis =>
    point[axis] >= box.min[axis] - epsilon && point[axis] <= box.max[axis] + epsilon);
  if (inside(segment.start) || inside(segment.end)) return true;
  for (const axis of spatialAxes) {
    for (const face of [box.min[axis], box.max[axis]]) {
      let fractions: number[];
      if (axis === arc.axial) {
        const delta = arc.end[axis] - arc.start[axis];
        if (delta === 0) continue;
        fractions = [(face - arc.start[axis]) / delta];
      } else {
        if (arc.radius === 0) continue;
        const offset = face - arc.center[axis];
        if (Math.abs(offset) > arc.radius + epsilon) continue;
        const ratio = Math.max(-1, Math.min(1, offset / arc.radius));
        const angle = axis === arc.u ? Math.acos(ratio) : Math.asin(ratio);
        const otherAngle = axis === arc.u ? -angle : Math.PI - angle;
        fractions = [fractionAtAngle(arc, angle), fractionAtAngle(arc, otherAngle)];
      }
      if (fractions.some(t => t >= 0 && t <= 1 && inside(arcPoint(arc, t)))) return true;
    }
  }
  return false;
}

export function sampleMotionPath(segment: MotionSegment, maxStep = Math.PI / 36): Point4[] {
  const arc = motionArc(segment);
  if (!arc) return [{ ...segment.start }, { ...segment.end }];
  const steps = Math.max(2, Math.ceil(Math.abs(arc.sweep) / maxStep));
  return Array.from({ length: steps + 1 }, (_, i) => arcPoint(arc, i / steps));
}

export function workToMachine(segment:MotionSegment,point:Point4):Point4{
  const q=segment.workOffsetValue,l=segment.localOffset;
  return {x:point.x+q.x+l.x,y:point.y+q.y+l.y,z:point.z+q.z+l.z+segment.toolLengthComp,w:point.w+q.w+l.w};
}
