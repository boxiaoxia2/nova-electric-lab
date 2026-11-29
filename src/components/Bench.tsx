import { useEffect, useRef, useState } from 'react';
import type { DragEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Cable, MousePointer2, ScanLine } from 'lucide-react';
import { CATALOG, getRefPosition } from '../circuit/catalog';
import type {
  CircuitComponent,
  ComponentKind,
  Point,
  SolveResult,
  TerminalRef,
  Wire,
} from '../circuit/types';
import Instrument from './Instrument';
import WireLayer from './WireLayer';

interface BenchProps {
  components: CircuitComponent[];
  wires: Wire[];
  selectedId: string | null;
  selectedWireId: string | null;
  result: SolveResult;
  onSelect: (id: string) => void;
  onSelectWire: (id: string) => void;
  onClearSelection: () => void;
  onMove: (id: string, x: number, y: number) => void;
  onAdd: (kind: ComponentKind, x: number, y: number) => void;
  onAddWire: (from: TerminalRef, to: TerminalRef) => void;
  onDeleteWire: (id: string) => void;
  onToggle: (id: string) => void;
}

interface DragState {
  id: string;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  moved: boolean;
}

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 700;

export default function Bench({
  components, wires, selectedId, selectedWireId, result, onSelect, onSelectWire, onClearSelection,
  onMove, onAdd, onAddWire, onDeleteWire, onToggle,
}: BenchProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const wirePointerRef = useRef<number | null>(null);
  const [scale, setScale] = useState(1);
  const [pendingWire, setPendingWire] = useState<{ from: TerminalRef; point: Point } | null>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const fitCanvas = () => {
      const nextScale = Math.min(1, viewport.clientWidth / CANVAS_WIDTH, viewport.clientHeight / CANVAS_HEIGHT);
      setScale(Math.max(0.5, nextScale));
    };
    const observer = new ResizeObserver(fitCanvas);
    observer.observe(viewport);
    fitCanvas();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPendingWire(null);
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, []);

  const pointFromEvent = (event: { clientX: number; clientY: number }): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
  };

  const beginMove = (event: ReactPointerEvent<HTMLDivElement>, component: CircuitComponent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    onSelect(component.id);
    const point = pointFromEvent(event);
    dragRef.current = {
      id: component.id, pointerId: event.pointerId, offsetX: point.x - component.x, offsetY: point.y - component.y,
      startX: event.clientX, startY: event.clientY, moved: false,
    };
    canvasRef.current?.setPointerCapture(event.pointerId);
  };

  const beginWire = (event: ReactPointerEvent<HTMLButtonElement>, from: TerminalRef) => {
    if (event.button !== 0) return;
    event.preventDefault();
    onSelect(from.componentId);
    setPendingWire({ from, point: getRefPosition(components, from) });
    wirePointerRef.current = event.pointerId;
    canvasRef.current?.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const component = components.find((item) => item.id === drag.id);
      if (!component) return;
      const catalog = CATALOG[component.kind];
      const point = pointFromEvent(event);
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 4) drag.moved = true;
      onMove(
        drag.id,
        Math.max(4, Math.min(CANVAS_WIDTH - catalog.width - 4, point.x - drag.offsetX)),
        Math.max(4, Math.min(CANVAS_HEIGHT - catalog.height - 20, point.y - drag.offsetY)),
      );
    }
    if (pendingWire && wirePointerRef.current === event.pointerId) {
      setPendingWire({ ...pendingWire, point: pointFromEvent(event) });
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const component = components.find((item) => item.id === drag.id);
      if (!drag.moved && (component?.kind === 'switch' || component?.kind === 'stopwatch')) onToggle(component.id);
      dragRef.current = null;
    }
    if (pendingWire && wirePointerRef.current === event.pointerId) {
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-terminal]');
      if (target) {
        const to = {
          componentId: target.dataset.componentId!,
          terminalId: target.dataset.terminalId!,
        };
        if (to.componentId !== pendingWire.from.componentId || to.terminalId !== pendingWire.from.terminalId) {
          onAddWire(pendingWire.from, to);
        }
      }
      setPendingWire(null);
      wirePointerRef.current = null;
    }
    if (canvasRef.current?.hasPointerCapture(event.pointerId)) canvasRef.current.releasePointerCapture(event.pointerId);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const kind = event.dataTransfer.getData('application/nova-component') as ComponentKind;
    if (!kind || !CATALOG[kind]) return;
    const catalog = CATALOG[kind];
    const point = pointFromEvent(event);
    onAdd(
      kind,
      Math.max(8, Math.min(CANVAS_WIDTH - catalog.width - 8, point.x - catalog.width / 2)),
      Math.max(8, Math.min(CANVAS_HEIGHT - catalog.height - 24, point.y - catalog.height / 2)),
    );
  };

  return (
    <section className="bench-panel">
      <div className="bench-topline">
        <div><ScanLine size={15} /><span>实验工作台</span><small>直流电路</small></div>
        <div className="bench-hints"><span><MousePointer2 size={13} />拖动摆放</span><span><Cable size={13} />端子接线</span></div>
      </div>
      <div className="bench-viewport" ref={viewportRef}>
        <div className="bench-stage" style={{ width: CANVAS_WIDTH * scale, height: CANVAS_HEIGHT * scale }}>
        <div
          ref={canvasRef}
          className={`bench-canvas${pendingWire ? ' is-connecting' : ''}`}
          style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT, transform: `scale(${scale})` }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => { dragRef.current = null; setPendingWire(null); }}
          onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
          onDrop={handleDrop}
        >
          <div className="bench-background" onPointerDown={onClearSelection} />
          <div className="bench-watermark"><span>NOVA</span><small>PHYSICS WORKSPACE</small></div>
          <WireLayer
            components={components}
            wires={wires}
            selectedWireId={selectedWireId}
            live={result.status === 'closed' || result.status === 'overload'}
            pending={pendingWire}
            onSelect={onSelectWire}
            onDelete={onDeleteWire}
          />
          {components.map((component) => (
            <Instrument
              key={component.id}
              component={component}
              reading={result.readings[component.id]}
              selected={selectedId === component.id}
              wiring={Boolean(pendingWire)}
              onPointerDown={beginMove}
              onTerminalDown={beginWire}
            />
          ))}
          {!components.length && (
            <div className="empty-bench">
              <div><Cable size={32} /></div>
              <h3>开始搭建你的第一个电路</h3>
              <p>从左侧器材库拖入电池、灯泡和开关<br />再拖动端子，将它们连接起来</p>
            </div>
          )}
        </div>
        </div>
      </div>
      <div className={`bench-status status-${result.status}`}>
        <div className="circuit-state"><i /><strong>{result.status === 'closed' ? '回路已闭合' : result.status === 'open' ? '电路未导通' : result.status === 'short' ? '短路警告' : result.status === 'overload' ? '器材过载' : '等待连接'}</strong><span>{result.message}</span></div>
        <div className="status-metrics"><span>I <strong>{result.totalCurrent.toFixed(3)} A</strong></span><span>R <strong>{result.equivalentResistance > 0 && result.equivalentResistance < 10000 ? `${result.equivalentResistance.toFixed(1)} Ω` : '—'}</strong></span></div>
      </div>
    </section>
  );
}
