import { expect, it } from 'vitest';
import { fixtureDemoMachine, fixtureProgram } from '../fixtureDemo';
import { parseProgram } from './parser';
import { analyzeCollisions } from './analysis';

it('shows one fixture warning on the traverse and clears it at Z15', () => {
  const issues = (z: number) => {
    const result = parseProgram({name: 'fixture-demo.nc', text: fixtureProgram(z)}, 8000, [], fixtureDemoMachine);
    expect(result.diagnostics).toEqual([]);
    return analyzeCollisions(result, fixtureDemoMachine).map(i => [i.type, i.line]);
  };
  expect(issues(5)).toEqual([['tool-fixture', 5]]);
  expect(issues(15)).toEqual([]);
});
