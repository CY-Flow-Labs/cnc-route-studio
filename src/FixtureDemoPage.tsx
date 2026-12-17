import { useState } from 'react';
import { analyzeCollisions } from './core/analysis';
import { parseProgram } from './core/parser';
import { demoHeight, fixtureDemoMachine as machine, fixtureProgram } from './fixtureDemo';
import './fixture-demo.css';

export default function FixtureDemo() {
  const [z, setZ] = useState(() => demoHeight(new URLSearchParams(location.search).get('z')));
  const text = fixtureProgram(z);
  const result = parseProgram({ name: 'fixture-demo.nc', text }, machine.rapidRate, [], machine);
  const hits = analyzeCollisions(result, machine).filter(e => e.type === 'tool-fixture');
  const hitLines = new Set(hits.map(e => e.line));
  const clamp = machine.fixtures[0];
  const px = (x: number) => 24 + x * 5;
  const py = (height: number) => 181 - height * 5;
  const path = result.segments.map((s,i) =>
    `${i ? '' : `M${px(s.machineStart.x)} ${py(s.machineStart.z)}`} L${px(s.machineEnd.x)} ${py(s.machineEnd.z)}`).join(' ');
  return <div className="fixture-demo">
    <div className="demo-sheet">
      <p className="demo-brand">CNC Route Studio</p>
      <h1>快速移動會撞到夾具嗎？</h1>
      <p>刀具從 X20 快移到 X80。調整第 4 行的 Z 高度，觀察下一行移動時的碰撞檢查。</p>
      <div className="demo-grid">
        <div>
          <svg viewBox="0 0 490 215" role="img" aria-label={`XZ 側視圖，夾具高 10 mm，橫移高度 ${z} mm`}>
            <line x1="32" y1={py(0)} x2="458" y2={py(0)} stroke="#587382" />
            <rect x={px(clamp.origin.x - clamp.x / 2)} y={py(clamp.origin.z + clamp.z)} width={clamp.x * 5} height={clamp.z * 5} fill="#bb8240" />
            <path d={path} fill="none" stroke="#65d9fb" strokeWidth="3" />
            <circle cx={px(80)} cy={py(z)} r="5" fill="#65d9fb" />
            <g fill="#b6c7d1" fontSize="13" textAnchor="middle">
              <text x={px(20)} y="203">X20</text><text x={px(50)} y="203">夾具 · X50</text><text x={px(80)} y="203">X80</text>
              <text x={px(80)} y={py(z)-13}>Z{z}</text>
            </g>
          </svg>
          <label htmlFor="demo-height">快速移動高度 <strong>Z{z} mm</strong></label>
          <input id="demo-height" type="range" min="3" max="25" value={z} onChange={e => setZ(Number(e.target.value))} />
          <p className="demo-caption">夾具高 10 mm。此預檢用刀具半徑 2 mm 擴大夾具檢查範圍。可試著把 Z5 改到 Z15。</p>
        </div>
        <div>
          <ol className="demo-code" aria-label="合成 NC 程式">{text.split('\n').map((line,i)=>
            <li key={i} className={hitLines.has(i+1)?'demo-hit':''}><code>{line}</code></li>)}</ol>
          <p role="status" className={hits.length?'demo-alert':'demo-clear'}>{hits.length
            ? `第 ${hits[0].line} 行 · 刀路與 Clamp A 的檢查範圍相交`
            : '這段刀路已避開 Clamp A 的檢查範圍'}</p>
        </div>
      </div>
      <a className="demo-open" href={`?example=fixture&z=${z}`}>在完整 3D 模擬器開啟這段程式 →</a>
    </div>
  </div>;
}
