import { getRefPosition } from '../circuit/catalog';
import type { CircuitComponent, Point, TerminalRef, Wire } from '../circuit/types';

function wirePath(start: Point, end: Point) {
  const distance = Math.abs(end.x - start.x);
  const curve = Math.max(48, distance * 0.46);
  const direction = end.x >= start.x ? 1 : -1;
  return `M ${start.x} ${start.y} C ${start.x + curve * direction} ${start.y}, ${end.x - curve * direction} ${end.y}, ${end.x} ${end.y}`;
}

interface WireLayerProps {
  components: CircuitComponent[];
  wires: Wire[];
  selectedWireId: string | null;
  live: boolean;
  pending: { from: TerminalRef; point: Point } | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function WireLayer({
  components, wires, selectedWireId, live, pending, onSelect, onDelete,
}: WireLayerProps) {
  return (
    <svg className="wire-layer" aria-label="电路导线层">
      {wires.map((wire) => {
        const start = getRefPosition(components, wire.from);
        const end = getRefPosition(components, wire.to);
        const path = wirePath(start, end);
        const selected = selectedWireId === wire.id;
        return (
          <g key={wire.id} className={`wire-group${selected ? ' is-selected' : ''}${live ? ' is-live' : ''}`}>
            <path d={path} className="wire-shadow" />
            <path d={path} className={`wire-line wire-${wire.color}`} />
            <path d={path} className="wire-shine" />
            {live && <path d={path} className="wire-electrons" />}
            {selected && <path d={path} className="wire-selection" />}
            <path
              d={path}
              className="wire-hit-area"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => { event.stopPropagation(); onSelect(wire.id); }}
              onDoubleClick={(event) => { event.stopPropagation(); onDelete(wire.id); }}
            />
          </g>
        );
      })}
      {pending && (
        <path
          d={wirePath(getRefPosition(components, pending.from), pending.point)}
          className="wire-pending"
        />
      )}
    </svg>
  );
}
