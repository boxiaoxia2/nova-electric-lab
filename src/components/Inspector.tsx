import { Check, Circle, Gauge, Lightbulb, MousePointer2, SlidersHorizontal, Trash2 } from 'lucide-react';
import { CATALOG } from '../circuit/catalog';
import type { CircuitComponent, SolveResult, Wire } from '../circuit/types';

interface InspectorProps {
  components: CircuitComponent[];
  selectedComponent: CircuitComponent | null;
  selectedWire: Wire | null;
  result: SolveResult;
  onUpdate: (id: string, patch: Partial<CircuitComponent>) => void;
  onDeleteComponent: (id: string) => void;
  onDeleteWire: (id: string) => void;
}

interface RangeControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
}

function RangeControl({ label, value, min, max, step, unit, onChange }: RangeControlProps) {
  return (
    <label className="range-control">
      <span><span>{label}</span><strong>{Number.isInteger(value) ? value : value.toFixed(step < 0.1 ? 2 : 1)} <small>{unit}</small></strong></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <span className="range-limits"><small>{min} {unit}</small><small>{max} {unit}</small></span>
    </label>
  );
}

export default function Inspector({
  components, selectedComponent, selectedWire, result, onUpdate, onDeleteComponent, onDeleteWire,
}: InspectorProps) {
  const bulb = components.find((component) => component.kind === 'bulb');
  const bulbReading = bulb ? result.readings[bulb.id] : undefined;
  const switchClosed = components.some((component) => component.kind === 'switch' && component.closed !== false);
  const steps = [
    { label: '按实验电路连接器材', done: components.length > 1 && result.status !== 'incomplete' },
    { label: '检查无误后闭合开关', done: switchClosed },
    { label: '调节滑阻并观察灯泡', done: result.status === 'closed' || result.status === 'overload' },
    { label: '记录电压、电流与功率', done: (bulbReading?.power ?? 0) > 0 },
  ];

  return (
    <aside className="inspector-panel">
      <section className="guide-section">
        <div className="section-title"><span><Check size={16} />实验步骤</span><small>4 步</small></div>
        <div className="guide-progress"><span style={{ width: `${steps.filter((step) => step.done).length * 25}%` }} /></div>
        <ol className="guide-list">
          {steps.map((step, index) => (
            <li key={step.label} className={step.done ? 'done' : ''}>
              <span>{step.done ? <Check size={11} /> : index + 1}</span>{step.label}
            </li>
          ))}
        </ol>
      </section>

      <section className="property-section">
        <div className="section-title"><span><SlidersHorizontal size={16} />器材属性</span></div>
        {selectedComponent ? (
          <div className="property-content">
            <div className="selected-device">
              <div><span>{CATALOG[selectedComponent.kind].name}</span><small>{CATALOG[selectedComponent.kind].description}</small></div>
              <button type="button" className="icon-button danger" title="删除器材" onClick={() => onDeleteComponent(selectedComponent.id)}><Trash2 size={15} /></button>
            </div>

            {selectedComponent.kind === 'battery' && (
              <RangeControl label="电源电压" value={selectedComponent.voltage ?? 6} min={1.5} max={12} step={1.5} unit="V"
                onChange={(voltage) => onUpdate(selectedComponent.id, { voltage })} />
            )}
            {(selectedComponent.kind === 'bulb' || selectedComponent.kind === 'resistor') && (
              <RangeControl label="电阻阻值" value={selectedComponent.resistance ?? 10} min={1} max={100} step={1} unit="Ω"
                onChange={(resistance) => onUpdate(selectedComponent.id, { resistance })} />
            )}
            {selectedComponent.kind === 'rheostat' && (
              <>
                <RangeControl label="滑片位置" value={Math.round((selectedComponent.position ?? 0.5) * 100)} min={0} max={100} step={1} unit="%"
                  onChange={(position) => onUpdate(selectedComponent.id, { position: position / 100 })} />
                <RangeControl label="最大阻值" value={selectedComponent.maxResistance ?? 20} min={5} max={100} step={5} unit="Ω"
                  onChange={(maxResistance) => onUpdate(selectedComponent.id, { maxResistance })} />
              </>
            )}
            {selectedComponent.kind === 'switch' && (
              <button type="button" className={`switch-control${selectedComponent.closed === false ? '' : ' active'}`}
                onClick={() => onUpdate(selectedComponent.id, { closed: selectedComponent.closed === false })}>
                <span className="switch-track"><span /></span>
                <span><strong>{selectedComponent.closed === false ? '开关已断开' : '开关已闭合'}</strong><small>点击切换通断状态</small></span>
              </button>
            )}
            {(selectedComponent.kind === 'ammeter' || selectedComponent.kind === 'voltmeter') && (
              <div className="meter-range-control">
                <span>电表量程</span>
                <div>
                  {(selectedComponent.kind === 'ammeter' ? [0.6, 3] : [3, 15]).map((range) => (
                    <button key={range} type="button" className={selectedComponent.range === range ? 'active' : ''}
                      onClick={() => onUpdate(selectedComponent.id, { range })}>{range} {selectedComponent.kind === 'ammeter' ? 'A' : 'V'}</button>
                  ))}
                </div>
                <small>{selectedComponent.kind === 'ammeter' ? '电流表应串联接入电路' : '电压表应并联在被测器材两端'}</small>
              </div>
            )}
          </div>
        ) : selectedWire ? (
          <div className="property-content">
            <div className="selected-device">
              <div><span>连接导线</span><small>双击导线也可以快速删除</small></div>
              <button type="button" className="icon-button danger" title="删除导线" onClick={() => onDeleteWire(selectedWire.id)}><Trash2 size={15} /></button>
            </div>
            <div className={`wire-color-sample ${selectedWire.color}`}><span />{selectedWire.color === 'red' ? '红色导线' : '蓝色导线'}</div>
          </div>
        ) : (
          <div className="property-empty"><MousePointer2 size={24} /><p>选择工作台上的器材<br />即可调整实验参数</p></div>
        )}
      </section>

      <section className="data-section">
        <div className="section-title"><span><Gauge size={16} />实时数据</span><small className="live-label"><i />LIVE</small></div>
        <div className="data-grid">
          <div><span>电路总电流</span><strong>{result.totalCurrent.toFixed(3)}<small>A</small></strong></div>
          <div><span>电路总功率</span><strong>{result.totalPower.toFixed(2)}<small>W</small></strong></div>
          <div><span>灯泡电压</span><strong>{(bulbReading?.voltage ?? 0).toFixed(2)}<small>V</small></strong></div>
          <div className="accent"><span>灯泡功率</span><strong>{(bulbReading?.power ?? 0).toFixed(2)}<small>W</small></strong></div>
        </div>
        <div className="formula-card">
          <Lightbulb size={18} />
          <div><span>电功率计算公式</span><strong>P = UI</strong></div>
          <p>{bulbReading && bulbReading.power > 0.0001
            ? `P = ${bulbReading.voltage.toFixed(2)} V × ${bulbReading.current.toFixed(3)} A ≈ ${bulbReading.power.toFixed(2)} W`
            : '闭合电路后，这里将显示计算过程'}</p>
        </div>
      </section>
      <div className="safety-note"><Circle size={8} fill="currentColor" />虚拟实验无触电风险，可放心尝试</div>
    </aside>
  );
}
