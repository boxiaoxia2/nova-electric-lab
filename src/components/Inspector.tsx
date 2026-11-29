import { Check, Circle, Gauge, Lightbulb, MousePointer2, RotateCcw, RotateCw, SlidersHorizontal, Trash2 } from 'lucide-react';
import { CATALOG, normalizeRotation } from '../circuit/catalog';
import type { CircuitComponent, ComponentKind, SolveResult, Wire } from '../circuit/types';

interface InspectorProps {
  components: CircuitComponent[];
  selectedComponent: CircuitComponent | null;
  selectedWire: Wire | null;
  result: SolveResult;
  onUpdate: (id: string, patch: Partial<CircuitComponent>) => void;
  onDeleteComponent: (id: string) => void;
  onDeleteWire: (id: string) => void;
  onInteractionStart: () => void;
  onInteractionEnd: () => void;
}

interface RangeControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
  onStart: () => void;
  onEnd: () => void;
}

function RangeControl({ label, value, min, max, step, unit, onChange, onStart, onEnd }: RangeControlProps) {
  return (
    <label className="range-control">
      <span><span>{label}</span><strong>{Number.isInteger(value) ? value : value.toFixed(step < 0.1 ? 2 : 1)} <small>{unit}</small></strong></span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerDown={onStart}
        onPointerUp={onEnd}
        onPointerCancel={onEnd}
        onBlur={onEnd}
      />
      <span className="range-limits"><small>{min} {unit}</small><small>{max} {unit}</small></span>
    </label>
  );
}

const VOLTAGE_RANGES: Partial<Record<ComponentKind, { label: string; min: number; max: number; step: number }>> = {
  battery: { label: '电源电压', min: 1.5, max: 12, step: 1.5 },
  batteryPack: { label: '电池组电压', min: 1.5, max: 9, step: 1.5 },
  storageBattery: { label: '蓄电池电压', min: 2, max: 12, step: 2 },
  powerSupply: { label: '输出直流电压', min: 0, max: 16, step: 1 },
};

export default function Inspector({
  components, selectedComponent, selectedWire, result, onUpdate, onDeleteComponent, onDeleteWire,
  onInteractionStart, onInteractionEnd,
}: InspectorProps) {
  const Range = (props: Omit<RangeControlProps, 'onStart' | 'onEnd'>) => (
    <RangeControl {...props} onStart={onInteractionStart} onEnd={onInteractionEnd} />
  );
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

            <div className="rotation-control">
              <span>摆放方向</span>
              <div>
                <button type="button" title="逆时针旋转" onClick={() => onUpdate(selectedComponent.id, { rotation: normalizeRotation((selectedComponent.rotation ?? 0) - 90) })}><RotateCcw size={14} /></button>
                <strong>{normalizeRotation(selectedComponent.rotation)}°</strong>
                <button type="button" title="顺时针旋转" onClick={() => onUpdate(selectedComponent.id, { rotation: normalizeRotation((selectedComponent.rotation ?? 0) + 90) })}><RotateCw size={14} /></button>
              </div>
            </div>

            {VOLTAGE_RANGES[selectedComponent.kind] && (
              <Range
                label={VOLTAGE_RANGES[selectedComponent.kind]!.label}
                value={selectedComponent.voltage ?? 6}
                min={VOLTAGE_RANGES[selectedComponent.kind]!.min}
                max={VOLTAGE_RANGES[selectedComponent.kind]!.max}
                step={VOLTAGE_RANGES[selectedComponent.kind]!.step}
                unit="V"
                onChange={(voltage) => onUpdate(selectedComponent.id, { voltage })}
              />
            )}
            {selectedComponent.kind === 'dryCell' && (
              <div className="device-note">干电池电压固定为 1.5 V，不可调节。</div>
            )}
            {(selectedComponent.kind === 'bulb' || selectedComponent.kind === 'resistor') && (
              <Range label="电阻阻值" value={selectedComponent.resistance ?? 10} min={1} max={100} step={1} unit="Ω"
                onChange={(resistance) => onUpdate(selectedComponent.id, { resistance })} />
            )}
            {selectedComponent.kind === 'rheostat' && (
              <>
                <Range label="滑片位置" value={Math.round((selectedComponent.position ?? 0.5) * 100)} min={0} max={100} step={1} unit="%"
                  onChange={(position) => onUpdate(selectedComponent.id, { position: position / 100 })} />
                <Range label="最大阻值" value={selectedComponent.maxResistance ?? 20} min={5} max={100} step={5} unit="Ω"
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
            {selectedComponent.kind === 'fuse' && (
              <div className="meter-range-control">
                <span>额定电流</span>
                <div className="fuse-ratings">
                  {[0.5, 1, 2].map((rating) => (
                    <button key={rating} type="button" className={selectedComponent.rating === rating ? 'active' : ''}
                      onClick={() => onUpdate(selectedComponent.id, { rating })}>{rating} A</button>
                  ))}
                </div>
                {selectedComponent.blown
                  ? <button type="button" className="button primary fuse-reset"
                      onClick={() => onUpdate(selectedComponent.id, { blown: false })}>更换保险丝</button>
                  : <small>电流超过额定值时保险丝会自动熔断</small>}
              </div>
            )}
            {selectedComponent.kind === 'resistanceBox' && (
              <Range label="电阻值" value={Math.round(selectedComponent.resistance ?? 100)} min={0} max={9999} step={10} unit="Ω"
                onChange={(resistance) => onUpdate(selectedComponent.id, { resistance })} />
            )}
            {selectedComponent.kind === 'led' && (
              <div className="device-note">发光二极管具有单向导电性：正极接电源正极时才导通发光，反向接入相当于断路。</div>
            )}
            {selectedComponent.kind === 'motor' && (
              <div className="device-note">通电后转子开始旋转，电流越大转速越快；改变电流方向可改变旋转方向。</div>
            )}
            {selectedComponent.kind === 'bell' && (
              <div className="device-note">通电后电磁铁吸动小锤，反复敲击铃碗发出声音。</div>
            )}
            {selectedComponent.kind === 'pencilLead' && (
              <Range label="接入电阻" value={Math.round(selectedComponent.resistance ?? 10)} min={2} max={40} step={1} unit="Ω"
                onChange={(resistance) => onUpdate(selectedComponent.id, { resistance })} />
            )}
            {selectedComponent.kind === 'calorimeter' && (
              <>
                <Range label="发热电阻" value={Math.round(selectedComponent.resistance ?? 5)} min={1} max={20} step={1} unit="Ω"
                  onChange={(resistance) => onUpdate(selectedComponent.id, { resistance })} />
                <div className="device-note">
                  当前液体温度：{(selectedComponent.temperature ?? 20).toFixed(1)} °C。依据焦耳定律 Q = I²Rt，通电时间越长温度越高。
                </div>
                <button type="button" className="button secondary fuse-reset"
                  onClick={() => onUpdate(selectedComponent.id, { temperature: 20 })}>温度归零</button>
              </>
            )}
            {selectedComponent.kind === 'stopwatch' && (
              <div className="stopwatch-control">
                <button type="button" className={`button ${selectedComponent.running ? 'secondary' : 'primary'}`}
                  onClick={() => {
                    if (selectedComponent.running) {
                      const elapsed = (selectedComponent.elapsed ?? 0)
                        + (Date.now() - (selectedComponent.startedAt ?? Date.now())) / 1000;
                      onUpdate(selectedComponent.id, { running: false, elapsed, startedAt: undefined });
                    } else {
                      onUpdate(selectedComponent.id, { running: true, startedAt: Date.now() });
                    }
                  }}>{selectedComponent.running ? '暂停计时' : '开始计时'}</button>
                <button type="button" className="button secondary"
                  onClick={() => onUpdate(selectedComponent.id, { running: false, elapsed: 0, startedAt: undefined })}>归零</button>
              </div>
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
