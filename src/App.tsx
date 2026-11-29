import { useEffect, useMemo, useRef, useState } from 'react';
import { Atom, ChevronRight, CircuitBoard, Eraser, FlaskConical, RotateCcw, Zap } from 'lucide-react';
import Bench from './components/Bench';
import Inspector from './components/Inspector';
import Palette from './components/Palette';
import { createComponent, createInitialExperiment, getTerminals } from './circuit/catalog';
import { solveCircuit } from './circuit/solver';
import type { CircuitComponent, ComponentKind, TerminalRef } from './circuit/types';

let wireSequence = 100;

export default function App() {
  const [experiment, setExperiment] = useState(createInitialExperiment);
  const [selectedId, setSelectedId] = useState<string | null>('bulb-1');
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const { components, wires } = experiment;
  const result = useMemo(() => solveCircuit(experiment), [experiment]);
  const selectedComponent = components.find((component) => component.id === selectedId) ?? null;
  const selectedWire = wires.find((wire) => wire.id === selectedWireId) ?? null;

  useEffect(() => {
    const burnt = components.filter((component) =>
      component.kind === 'fuse' && !component.blown &&
      Math.abs(result.readings[component.id]?.current ?? 0) > (component.rating ?? 1) * 1.02,
    );
    if (!burnt.length) return;
    setExperiment((current) => ({
      ...current,
      components: current.components.map((component) =>
        burnt.some((item) => item.id === component.id) ? { ...component, blown: true } : component),
    }));
  }, [components, result]);

  const resultRef = useRef(result);
  resultRef.current = result;
  const lastHeatRef = useRef(Date.now());
  const [, setStopwatchTick] = useState(0);
  const stopwatchRunning = components.some((component) => component.kind === 'stopwatch' && component.running);
  const heating = components.some((component) =>
    component.kind === 'calorimeter' && Math.abs(result.readings[component.id]?.current ?? 0) > 1e-4,
  );

  useEffect(() => {
    if (!stopwatchRunning) return;
    const timer = setInterval(() => setStopwatchTick((tick) => tick + 1), 100);
    return () => clearInterval(timer);
  }, [stopwatchRunning]);

  useEffect(() => {
    if (!heating) {
      lastHeatRef.current = Date.now();
      return;
    }
    lastHeatRef.current = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const delta = Math.min(0.6, (now - lastHeatRef.current) / 1000);
      lastHeatRef.current = now;
      const latest = resultRef.current;
      setExperiment((current) => ({
        ...current,
        components: current.components.map((component) => {
          if (component.kind !== 'calorimeter') return component;
          const currentValue = Math.abs(latest.readings[component.id]?.current ?? 0);
          if (currentValue < 1e-5) return component;
          const heat = currentValue * currentValue * (component.resistance ?? 5) * delta;
          const temperature = Math.min(100, (component.temperature ?? 20) + heat / 4.2);
          return { ...component, temperature };
        }),
      }));
    }, 200);
    return () => clearInterval(timer);
  }, [heating]);

  const selectComponent = (id: string) => {
    setSelectedId(id);
    setSelectedWireId(null);
  };

  const selectWire = (id: string) => {
    setSelectedWireId(id);
    setSelectedId(null);
  };

  const removeComponent = (id: string) => {
    setExperiment((current) => ({
      components: current.components.filter((component) => component.id !== id),
      wires: current.wires.filter((wire) => wire.from.componentId !== id && wire.to.componentId !== id),
    }));
    if (selectedId === id) setSelectedId(null);
  };

  const removeWire = (id: string) => {
    setExperiment((current) => ({ ...current, wires: current.wires.filter((wire) => wire.id !== id) }));
    if (selectedWireId === id) setSelectedWireId(null);
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      if (selectedId) removeComponent(selectedId);
      if (selectedWireId) removeWire(selectedWireId);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const addComponent = (kind: ComponentKind, x?: number, y?: number) => {
    const offset = (components.length % 5) * 22;
    const component = createComponent(kind, x ?? 315 + offset, y ?? 260 + offset);
    setExperiment((current) => ({ ...current, components: [...current.components, component] }));
    selectComponent(component.id);
  };

  const addWire = (from: TerminalRef, to: TerminalRef) => {
    const duplicate = wires.some((wire) =>
      (wire.from.componentId === from.componentId && wire.from.terminalId === from.terminalId &&
        wire.to.componentId === to.componentId && wire.to.terminalId === to.terminalId) ||
      (wire.from.componentId === to.componentId && wire.from.terminalId === to.terminalId &&
        wire.to.componentId === from.componentId && wire.to.terminalId === from.terminalId),
    );
    if (duplicate) return;
    const component = components.find((item) => item.id === from.componentId);
    const terminal = component && getTerminals(component).find((item) => item.id === from.terminalId);
    const wire = {
      id: `wire-${Date.now().toString(36)}-${wireSequence++}`,
      from,
      to,
      color: terminal?.polarity === 'negative' ? 'blue' as const : 'red' as const,
    };
    setExperiment((current) => ({ ...current, wires: [...current.wires, wire] }));
  };

  const updateComponent = (id: string, patch: Partial<CircuitComponent>) => {
    setExperiment((current) => ({
      ...current,
      components: current.components.map((component) => component.id === id ? { ...component, ...patch } : component),
    }));
  };

  const resetExperiment = () => {
    setExperiment(createInitialExperiment());
    setSelectedId('bulb-1');
    setSelectedWireId(null);
  };

  const clearExperiment = () => {
    setExperiment({ components: [], wires: [] });
    setSelectedId(null);
    setSelectedWireId(null);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Zap size={23} fill="currentColor" /></div>
          <div><strong>NOVA <span>LAB</span></strong><small>虚拟物理实验室</small></div>
        </div>
        <nav className="subject-nav" aria-label="实验学科">
          <button className="active" type="button"><CircuitBoard size={16} />电学实验</button>
          <span><Atom size={16} />物理仿真</span>
        </nav>
        <div className="topbar-right">
          <span className="engine-status"><i />仿真引擎已就绪</span>
          <div className="user-badge"><FlaskConical size={17} /></div>
        </div>
      </header>

      <div className="experiment-bar">
        <div className="breadcrumb"><span>初中物理</span><ChevronRight size={13} /><span>电学</span><ChevronRight size={13} /><strong>电路与电功率</strong></div>
        <div className="experiment-title-row">
          <div className="experiment-title">
            <span className="experiment-icon"><CircuitBoard size={23} /></span>
            <div><div><h1>测量小灯泡的电功率</h1><span className="level-badge">探究实验</span></div><p>自由连接电路，观察电压、电流与电功率的关系</p></div>
          </div>
          <div className="experiment-actions">
            <button type="button" className="button secondary" onClick={clearExperiment}><Eraser size={15} />清空</button>
            <button type="button" className="button primary" onClick={resetExperiment}><RotateCcw size={15} />复位实验</button>
          </div>
        </div>
      </div>

      <main className="app-main">
        <Palette onAdd={(kind) => addComponent(kind)} />
        <Bench
          components={components}
          wires={wires}
          selectedId={selectedId}
          selectedWireId={selectedWireId}
          result={result}
          onSelect={selectComponent}
          onSelectWire={selectWire}
          onClearSelection={() => { setSelectedId(null); setSelectedWireId(null); }}
          onMove={(id, x, y) => updateComponent(id, { x, y })}
          onAdd={(kind, x, y) => addComponent(kind, x, y)}
          onAddWire={addWire}
          onDeleteWire={removeWire}
          onToggle={(id) => {
            const component = components.find((item) => item.id === id);
            if (!component) return;
            if (component.kind === 'switch') {
              updateComponent(id, { closed: component.closed === false });
            } else if (component.kind === 'stopwatch') {
              if (component.running) {
                const elapsed = (component.elapsed ?? 0)
                  + (Date.now() - (component.startedAt ?? Date.now())) / 1000;
                updateComponent(id, { running: false, elapsed, startedAt: undefined });
              } else {
                updateComponent(id, { running: true, startedAt: Date.now() });
              }
            }
          }}
        />
        <Inspector
          components={components}
          selectedComponent={selectedComponent}
          selectedWire={selectedWire}
          result={result}
          onUpdate={updateComponent}
          onDeleteComponent={removeComponent}
          onDeleteWire={removeWire}
        />
      </main>
    </div>
  );
}
