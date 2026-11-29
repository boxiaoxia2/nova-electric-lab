import { useEffect, useRef, useState } from 'react';
import type { DragEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import {
  Cable, Copy, Layers, Maximize, Minus, MousePointer2, Plus, RotateCcw, RotateCw, ScanLine, Trash2,
} from 'lucide-react';
import { CATALOG, WORLD_HEIGHT, WORLD_WIDTH, clampPosition, getRefPosition } from '../circuit/catalog';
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
  onDeleteComponent: (id: string) => void;
  onToggle: (id: string) => void;
  onRotate: (id: string, delta: number) => void;
  onDuplicate: (id: string) => void;
  onBringFront: (id: string) => void;
  onInteractionStart: () => void;
  onInteractionEnd: () => void;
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

interface PanState {
  pointerId: number;
  startX: number;
  startY: number;
  startPanX: number;
  startPanY: number;
  moved: boolean;
}

interface MenuState {
  x: number;
  y: number;
  id: string;
}

const MIN_SCALE = 0.3;
const MAX_SCALE = 3;
const ZOOM_OPTIONS = [50, 75, 100, 125, 150, 200, 300];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export default function Bench({
  components, wires, selectedId, selectedWireId, result, onSelect, onSelectWire, onClearSelection,
  onMove, onAdd, onAddWire, onDeleteWire, onDeleteComponent, onToggle, onRotate, onDuplicate, onBringFront,
  onInteractionStart, onInteractionEnd,
}: BenchProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const panGestureRef = useRef<PanState | null>(null);
  const wirePointerRef = useRef<number | null>(null);
  const spaceRef = useRef(false);
  const fittedRef = useRef(false);
  const scaleRef = useRef(1);
  const panRef = useRef<Point>({ x: 0, y: 0 });

  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [pendingWire, setPendingWire] = useState<{ from: TerminalRef; point: Point } | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);

  scaleRef.current = scale;
  panRef.current = pan;

  const applyView = (nextScale: number, nextPan: Point) => {
    const clamped = clamp(nextScale, MIN_SCALE, MAX_SCALE);
    scaleRef.current = clamped;
    panRef.current = nextPan;
    setScale(clamped);
    setPan(nextPan);
  };

  const fitView = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const nextScale = clamp(Math.min(viewport.clientWidth / WORLD_WIDTH, viewport.clientHeight / WORLD_HEIGHT) * 0.94, MIN_SCALE, 2);
    applyView(nextScale, {
      x: (viewport.clientWidth - WORLD_WIDTH * nextScale) / 2,
      y: (viewport.clientHeight - WORLD_HEIGHT * nextScale) / 2,
    });
  };

  const zoomAt = (nextScale: number, clientX: number, clientY: number) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const clamped = clamp(nextScale, MIN_SCALE, MAX_SCALE);
    const currentScale = scaleRef.current;
    const currentPan = panRef.current;
    const worldX = (clientX - rect.left - currentPan.x) / currentScale;
    const worldY = (clientY - rect.top - currentPan.y) / currentScale;
    applyView(clamped, {
      x: clientX - rect.left - worldX * clamped,
      y: clientY - rect.top - worldY * clamped,
    });
  };

  const zoomToCenter = (nextScale: number) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    zoomAt(nextScale, rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const fit = () => {
      if (fittedRef.current) return;
      fittedRef.current = true;
      fitView();
    };
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    fit();
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0016);
      zoomAt(scaleRef.current * factor, event.clientX, event.clientY);
    };
    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.code === 'Space' && target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
        spaceRef.current = true;
      }
      if (event.key === 'Escape') { setPendingWire(null); setMenu(null); }
    };
    const keyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') spaceRef.current = false;
    };
    const blur = () => { spaceRef.current = false; };
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener('pointerdown', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [menu]);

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
    onInteractionStart();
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

  const beginPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    panGestureRef.current = {
      pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
      startPanX: panRef.current.x, startPanY: panRef.current.y, moved: false,
    };
    viewportRef.current?.setPointerCapture(event.pointerId);
  };

  const handleViewportDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button === 2) return;
    const target = event.target as HTMLElement;
    const onBackground = target.classList.contains('bench-background');
    if (event.button === 1 || spaceRef.current || (event.button === 0 && onBackground)) {
      if (event.button === 0 && onBackground) onClearSelection();
      event.preventDefault();
      beginPan(event);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const panGesture = panGestureRef.current;
    if (panGesture && panGesture.pointerId === event.pointerId) {
      const dx = event.clientX - panGesture.startX;
      const dy = event.clientY - panGesture.startY;
      if (Math.hypot(dx, dy) > 3) panGesture.moved = true;
      applyView(scaleRef.current, { x: panGesture.startPanX + dx, y: panGesture.startPanY + dy });
    }

    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const component = components.find((item) => item.id === drag.id);
      if (!component) return;
      const point = pointFromEvent(event);
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 4) drag.moved = true;
      const next = clampPosition(component, point.x - drag.offsetX, point.y - drag.offsetY);
      onMove(drag.id, next.x, next.y);
    }

    if (pendingWire && wirePointerRef.current === event.pointerId) {
      setPendingWire({ ...pendingWire, point: pointFromEvent(event) });
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const panGesture = panGestureRef.current;
    if (panGesture && panGesture.pointerId === event.pointerId) {
      panGestureRef.current = null;
      if (viewportRef.current?.hasPointerCapture(event.pointerId)) {
        viewportRef.current.releasePointerCapture(event.pointerId);
      }
    }

    const drag = dragRef.current;
    if (drag && drag.pointerId === event.pointerId) {
      const component = components.find((item) => item.id === drag.id);
      if (!drag.moved && (component?.kind === 'switch' || component?.kind === 'stopwatch')) onToggle(component.id);
      dragRef.current = null;
      onInteractionEnd();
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
    const next = clampPosition(
      { id: '', kind, x: 0, y: 0 },
      point.x - catalog.width / 2,
      point.y - catalog.height / 2,
    );
    onAdd(kind, next.x, next.y);
  };

  const openMenu = (event: ReactMouseEvent<HTMLDivElement>, component: CircuitComponent) => {
    event.preventDefault();
    event.stopPropagation();
    onSelect(component.id);
    setMenu({ x: event.clientX, y: event.clientY, id: component.id });
  };

  const runMenu = (action: () => void) => {
    action();
    setMenu(null);
  };

  const zoomPercent = Math.round(scale * 100);
  const selectedComponent = components.find((component) => component.id === selectedId) ?? null;

  return (
    <section className="bench-panel">
      <div className="bench-topline">
        <div><ScanLine size={15} /><span>实验工作台</span><small>直流电路</small></div>
        <div className="bench-tools">
          <span className="bench-hints"><span><MousePointer2 size={13} />拖动摆放</span><span><Cable size={13} />端子接线</span></span>
          <button type="button" className="tool-button" title="逆时针旋转 (Shift+R)"
            disabled={!selectedComponent} onClick={() => selectedId && onRotate(selectedId, -90)}><RotateCcw size={14} /></button>
          <button type="button" className="tool-button" title="顺时针旋转 (R)"
            disabled={!selectedComponent} onClick={() => selectedId && onRotate(selectedId, 90)}><RotateCw size={14} /></button>
        </div>
      </div>
      <div
        className="bench-viewport"
        ref={viewportRef}
        onPointerDown={handleViewportDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current = null; panGestureRef.current = null; wirePointerRef.current = null;
          setPendingWire(null);
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        <div
          className="bench-stage"
          style={{ width: WORLD_WIDTH, height: WORLD_HEIGHT, transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})` }}
        >
          <div
            ref={canvasRef}
            className={`bench-canvas${pendingWire ? ' is-connecting' : ''}`}
            style={{ width: WORLD_WIDTH, height: WORLD_HEIGHT }}
            onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
            onDrop={handleDrop}
          >
            <div className="bench-background" />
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
                onContextMenu={openMenu}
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

        <div className="bench-zoombar" onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" title="缩小" onClick={() => zoomToCenter(scale * 0.85)}><Minus size={14} /></button>
          <select
            value={zoomPercent}
            aria-label="画布缩放比例"
            onChange={(event) => zoomToCenter(Number(event.target.value) / 100)}
          >
            {!ZOOM_OPTIONS.includes(zoomPercent) && <option value={zoomPercent}>{zoomPercent}%</option>}
            {ZOOM_OPTIONS.map((option) => <option key={option} value={option}>{option}%</option>)}
          </select>
          <button type="button" title="放大" onClick={() => zoomToCenter(scale * 1.18)}><Plus size={14} /></button>
          <span className="zoombar-divider" />
          <button type="button" title="适应画布" onClick={fitView}><Maximize size={14} /></button>
        </div>

        <div className="bench-hint-badge"><MousePointer2 size={12} />滚轮缩放 · 空格/中键拖动画布</div>
      </div>
      <div className={`bench-status status-${result.status}`}>
        <div className="circuit-state"><i /><strong>{result.status === 'closed' ? '回路已闭合' : result.status === 'open' ? '电路未导通' : result.status === 'short' ? '短路警告' : result.status === 'overload' ? '器材过载' : '等待连接'}</strong><span>{result.message}</span></div>
        <div className="status-metrics"><span>I <strong>{result.totalCurrent.toFixed(3)} A</strong></span><span>R <strong>{result.equivalentResistance > 0 && result.equivalentResistance < 10000 ? `${result.equivalentResistance.toFixed(1)} Ω` : '—'}</strong></span></div>
      </div>

      {menu && (
        <div className="context-menu" style={{ left: menu.x, top: menu.y }} onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => runMenu(() => onRotate(menu.id, -90))}><RotateCcw size={14} />逆时针旋转 90°</button>
          <button type="button" onClick={() => runMenu(() => onRotate(menu.id, 90))}><RotateCw size={14} />顺时针旋转 90°</button>
          <span className="context-divider" />
          <button type="button" onClick={() => runMenu(() => onDuplicate(menu.id))}><Copy size={14} />复制器材</button>
          <button type="button" onClick={() => runMenu(() => onBringFront(menu.id))}><Layers size={14} />置于顶层</button>
          <span className="context-divider" />
          <button type="button" className="danger" onClick={() => runMenu(() => onDeleteComponent(menu.id))}><Trash2 size={14} />删除器材</button>
        </div>
      )}
    </section>
  );
}
