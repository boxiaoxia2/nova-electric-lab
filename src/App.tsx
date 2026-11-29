import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom, ChevronRight, CircuitBoard, Eraser, FlaskConical, Redo2, RotateCcw, Save, Undo2, Zap,
} from 'lucide-react';
import Bench from './components/Bench';
import Inspector from './components/Inspector';
import Palette from './components/Palette';
import {
  clampPosition, createComponent, createInitialExperiment, duplicateComponent, getTerminals, normalizeRotation,
} from './circuit/catalog';
import { solveCircuit } from './circuit/solver';
import type { CircuitComponent, ComponentKind, ExperimentState, TerminalRef } from './circuit/types';

let wireSequence = 100;
const STORAGE_KEY = 'nova-lab:experiment:v1';

function loadExperiment(): ExperimentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialExperiment();
    const parsed = JSON.parse(raw) as ExperimentState;
    if (!parsed?.components?.length) return createInitialExperiment();
    return {
      components: parsed.components.map((component) =>
        component.kind === 'stopwatch' ? { ...component, running: false, startedAt: undefined } : component),
      wires: Array.isArray(parsed.wires) ? parsed.wires : [],
    };
  } catch {
    return createInitialExperiment();
  }
}

export default function App() {
  const [experiment, setExperiment] = useState<ExperimentState>(loadExperiment);
  const [selectedId, setSelectedId] = useState<string | null>('bulb-1');
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [historyFlags, setHistoryFlags] = useState({ canUndo: false, canRedo: false });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const { components, wires } = experiment;
  const experimentRef = useRef(experiment);
  experimentRef.current = experiment;
  const historyRef = useRef<{ past: ExperimentState[]; future: ExperimentState[] }>({ past: [], future: [] });
  const pendingRef = useRef<ExperimentState | null>(null);

  const result = useMemo(() => solveCircuit(experiment), [experiment]);
  const selectedComponent = components.find((component) => component.id === selectedId) ?? null;
  const selectedWire = wires.find((wire) => wire.id === selectedWireId) ?? null;

  const refreshHistory = useCallback(() => {
    setHistoryFlags({
      canUndo: historyRef.current.past.length > 0,
      canRedo: historyRef.current.future.length > 0,
    });
  }, []);

  const mutate = useCallback((updater: (state: ExperimentState) => ExperimentState, record = true) => {
    const prev = experimentRef.current;
    const next = updater(prev);
    if (next === prev) return;
    if (record && !pendingRef.current) {
      historyRef.current.past.push(prev);
      if (historyRef.current.past.length > 120) historyRef.current.past.shift();
      historyRef.current.future = [];
      refreshHistory();
    }
    experimentRef.current = next;
    setExperiment(next);
  }, [refreshHistory]);

  const beginInteraction = useCallback(() => {
    pendingRef.current = experimentRef.current;
  }, []);

  const endInteraction = useCallback(() => {
    const base = pendingRef.current;
    pendingRef.current = null;
    if (base && base !== experimentRef.current) {
      historyRef.current.past.push(base);
      if (historyRef.current.past.length > 120) historyRef.current.past.shift();
      historyRef.current.future = [];
      refreshHistory();
    }
  }, [refreshHistory]);

  const undo = useCallback(() => {
    const history = historyRef.current;
    if (!history.past.length) return;
    const previous = history.past.pop() as ExperimentState;
    history.future.push(experimentRef.current);
    experimentRef.current = previous;
    setExperiment(previous);
    refreshHistory();
  }, [refreshHistory]);

  const redo = useCallback(() => {
    const history = historyRef.current;
    if (!history.future.length) return;
    const next = history.future.pop() as ExperimentState;
    history.past.push(experimentRef.current);
    experimentRef.current = next;
    setExperiment(next);
    refreshHistory();
  }, [refreshHistory]);

  const flash = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 1800);
  };

  const saveNow = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(experimentRef.current));
      flash('实验已保存到本地');
    } catch {
      flash('保存失败');
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(experiment)); } catch { /* ignore */ }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [experiment]);

  useEffect(() => {
    const burnt = components.filter((component) =>
      component.kind === 'fuse' && !component.blown &&
      Math.abs(result.readings[component.id]?.current ?? 0) > (component.rating ?? 1) * 1.02,
    );
    if (!burnt.length) return;
    mutate((current) => ({
      ...current,
      components: current.components.map((component) =>
        burnt.some((item) => item.id === component.id) ? { ...component, blown: true } : component),
    }), false);
  }, [components, result, mutate]);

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
      mutate((current) => ({
        ...current,
        components: current.components.map((component) => {
          if (component.kind !== 'calorimeter') return component;
          const currentValue = Math.abs(latest.readings[component.id]?.current ?? 0);
          if (currentValue < 1e-5) return component;
          const heat = currentValue * currentValue * (component.resistance ?? 5) * delta;
          const temperature = Math.min(100, (component.temperature ?? 20) + heat / 4.2);
          return { ...component, temperature };
        }),
      }), false);
    }, 200);
    return () => clearInterval(timer);
  }, [heating, mutate]);

  const selectComponent = (id: string) => {
    setSelectedId(id);
    setSelectedWireId(null);
  };

  const selectWire = (id: string) => {
    setSelectedWireId(id);
    setSelectedId(null);
  };

  const removeComponent = (id: string) => {
    mutate((current) => ({
      components: current.components.filter((component) => component.id !== id),
      wires: current.wires.filter((wire) => wire.from.componentId !== id && wire.to.componentId !== id),
    }));
    if (selectedId === id) setSelectedId(null);
  };

  const removeWire = (id: string) => {
    mutate((current) => ({ ...current, wires: current.wires.filter((wire) => wire.id !== id) }));
    if (selectedWireId === id) setSelectedWireId(null);
  };

  const rotateComponent = (id: string, delta: number) => {
    mutate((current) => ({
      ...current,
      components: current.components.map((component) => component.id === id
        ? { ...component, rotation: normalizeRotation((component.rotation ?? 0) + delta) }
        : component),
    }));
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      const modifier = event.ctrlKey || event.metaKey;

      if (modifier && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
        return;
      }
      if (modifier && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (modifier && event.key.toLowerCase() === 's') {
        event.preventDefault();
        saveNow();
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && !modifier) {
        if (selectedId) { event.preventDefault(); removeComponent(selectedId); }
        else if (selectedWireId) { event.preventDefault(); removeWire(selectedWireId); }
        return;
      }
      if (event.key.toLowerCase() === 'r' && !modifier && selectedId) {
        event.preventDefault();
        rotateComponent(selectedId, event.shiftKey ? -90 : 90);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const addComponent = (kind: ComponentKind, x?: number, y?: number) => {
    const offset = (components.length % 5) * 24;
    const component = createComponent(kind, (x ?? 600) + (x === undefined ? offset : 0), (y ?? 400) + (y === undefined ? offset : 0));
    const clamped = clampPosition(component, component.x, component.y);
    component.x = clamped.x;
    component.y = clamped.y;
    mutate((current) => ({ ...current, components: [...current.components, component] }));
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
    mutate((current) => ({ ...current, wires: [...current.wires, wire] }));
  };

  const updateComponent = (id: string, patch: Partial<CircuitComponent>) => {
    mutate((current) => ({
      ...current,
      components: current.components.map((component) => component.id === id ? { ...component, ...patch } : component),
    }));
  };

  const duplicate = (id: string) => {
    const source = components.find((component) => component.id === id);
    if (!source) return;
    const clone = duplicateComponent(source);
    const clamped = clampPosition(clone, clone.x, clone.y);
    clone.x = clamped.x;
    clone.y = clamped.y;
    mutate((current) => ({ ...current, components: [...current.components, clone] }));
    selectComponent(clone.id);
  };

  const bringFront = (id: string) => {
    mutate((current) => {
      const target = current.components.find((component) => component.id === id);
      if (!target) return current;
      return {
        ...current,
        components: [...current.components.filter((component) => component.id !== id), target],
      };
    });
  };

  const resetExperiment = () => {
    mutate(() => createInitialExperiment());
    setSelectedId('bulb-1');
    setSelectedWireId(null);
  };

  const clearExperiment = () => {
    mutate(() => ({ components: [], wires: [] }));
    setSelectedId(null);
    setSelectedWireId(null);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><Zap size={21} fill="currentColor" /></div>
          <div><strong>NOVA <span>LAB</span></strong><small>虚拟物理实验室</small></div>
        </div>
        <nav className="subject-nav" aria-label="实验学科">
          <button className="active" type="button"><CircuitBoard size={16} />电学实验</button>
          <span><Atom size={16} />物理仿真</span>
        </nav>
        <div className="topbar-right">
          <div className="history-controls">
            <button type="button" className="icon-tool" title="撤销 (Ctrl+Z)" disabled={!historyFlags.canUndo} onClick={undo}><Undo2 size={16} /></button>
            <button type="button" className="icon-tool" title="重做 (Ctrl+Shift+Z)" disabled={!historyFlags.canRedo} onClick={redo}><Redo2 size={16} /></button>
            <button type="button" className="save-tool" title="保存 (Ctrl+S)" onClick={saveNow}><Save size={15} />保存</button>
          </div>
          <span className="engine-status"><i />仿真引擎已就绪</span>
          <div className="user-badge"><FlaskConical size={16} /></div>
        </div>
      </header>

      <div className="experiment-bar">
        <div className="breadcrumb"><span>初中物理</span><ChevronRight size={13} /><span>电学</span><ChevronRight size={13} /><strong>电路与电功率</strong></div>
        <div className="experiment-title-row">
          <div className="experiment-title">
            <span className="experiment-icon"><CircuitBoard size={22} /></span>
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
          onDeleteComponent={removeComponent}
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
          onRotate={rotateComponent}
          onDuplicate={duplicate}
          onBringFront={bringFront}
          onInteractionStart={beginInteraction}
          onInteractionEnd={endInteraction}
        />
        <Inspector
          components={components}
          selectedComponent={selectedComponent}
          selectedWire={selectedWire}
          result={result}
          onUpdate={updateComponent}
          onDeleteComponent={removeComponent}
          onDeleteWire={removeWire}
          onInteractionStart={beginInteraction}
          onInteractionEnd={endInteraction}
        />
      </main>

      {toast && <div className="app-toast">{toast}</div>}
    </div>
  );
}
