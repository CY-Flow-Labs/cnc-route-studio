import { defaultMachine } from './defaults';
import type { MachineConfig } from './types';

export const fixtureDemoMachine: MachineConfig = {
  ...defaultMachine,
  initialMachinePositionConfigured: true,
  initialMachinePosition: { x: 20, y: 30, z: 25, w: 0 },
  rotary: { ...defaultMachine.rotary, enabled: false },
  stock: { shape: 'box', x: 18, y: 16, z: 4, diameter: 18, origin: { x: 80, y: 30, z: -5, w: 0 } },
  fixtures: [{ id: 'Clamp A', shape: 'box', x: 10, y: 10, z: 10, diameter: 10, origin: { x: 50, y: 30, z: 0, w: 0 } }],
  tools: [{ number: 1, diameter: 4, fluteLength: 12, shaftDiameter: 4, holderDiameter: 12, holderLength: 20 }],
};

export function demoHeight(raw: string | null) {
  const n = Number(raw);
  return raw && Number.isInteger(n) && n >= 3 && n <= 25 ? n : 5;
}

export function fixtureProgram(z: number) {
  return ['G21 G90 G17', 'T1 M6', 'G0 X20 Y30 Z25', `G0 Z${z}`, 'G0 X80', 'M30'].join('\n');
}
