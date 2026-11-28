import { describe, expect, it } from 'vitest';
import { defaultMachine } from '../defaults';
import { analyzeCollisions } from './analysis';
import { parseProgram } from './parser';

describe('固定機械座標碰撞判斷',()=>{
  it('使用機械座標比對毛胚，不受 G54 相對座標移動影響',()=>{
    const machine={...defaultMachine,initialMachinePositionConfigured:true,stock:{...defaultMachine.stock,x:20,y:20,z:20,origin:{x:0,y:0,z:-20,w:0}},fixtures:[],workOffsets:{...defaultMachine.workOffsets,G54:{x:100,y:0,z:0,w:0}}};
    const result=parseProgram({name:'fixed-origin.nc',text:'G54 G0 X-100 Y0 Z-10'},8000,[],machine);
    expect(result.segments[0].end.x).toBe(-100);
    expect(result.segments[0].machineEnd.x).toBe(0);
    expect(analyzeCollisions(result,machine).some(event=>event.type==='rapid-stock')).toBe(true);
  });
});

describe('swept toolpath checks', () => {
  const box = { ...defaultMachine.stock, x: 10, y: 10, z: 10, origin: { x: 50, y: 30, z: 0, w: 0 } };
  const machine = { ...defaultMachine, stock: box, fixtures: [{ ...box, id: 'clamp' }] };
  const check = (text: string) => analyzeCollisions(parseProgram({ name: 'test', text }, 8000, [], machine), machine);

  it('detects cross-through at tool-radius clearance with both ends outside', () => {
    const line = (y: number) => check(`G90 G0 X20 Y${y} Z5\nG0 X80`).filter(e => e.line === 2);
    expect(line(39).map(e => e.type).sort()).toEqual(['rapid-stock', 'tool-fixture']);
    expect(line(41)).toEqual([]);
  });

  it('detects an arc crossing the clamp even when its chord misses', () => {
    const events = check('G90 G17 G0 X30 Y10 Z5\nG2 X70 Y10 I20 J0 F60');
    expect(events.filter(e => e.line === 2).map(e => e.type)).toEqual(['tool-fixture']);
  });

  it('does not confuse the unused half of an arc with a fixture hit', () => {
    const events = check('G90 G17 G0 X30 Y10 Z5\nG3 X70 Y10 I20 J0 F60');
    expect(events.filter(e => e.line === 2)).toEqual([]);
  });

  it('checks a helix at the height where it passes the fixture', () => {
    const run = (height: number) => check(`G90 G17 G0 X30 Y10 Z${height}\nG2 X70 Y10 Z${height + 2} I20 J0 F60`);
    expect(run(3).some(e => e.line === 2 && e.type === 'tool-fixture')).toBe(true);
    expect(run(30).some(e => e.line === 2 && e.type === 'tool-fixture')).toBe(false);
  });
});
