import { useId } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { CATALOG, getTerminals } from '../circuit/catalog';
import type { CircuitComponent, ComponentReading, TerminalRef } from '../circuit/types';

interface GraphicProps {
  component: CircuitComponent;
  reading?: ComponentReading;
  preview?: boolean;
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function EquipmentBase({ width, y, id }: { width: number; y: number; id: string }) {
  return (
    <g>
      <ellipse cx={width / 2} cy={y + 37} rx={width * 0.45} ry="9" fill="#172036" opacity=".16" />
      <rect x="6" y={y} width={width - 12} height="29" rx="6" fill={`url(#${id}-base)`} />
      <path d={`M6 ${y + 22}h${width - 12}v9a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z`} fill={`url(#${id}-front)`} />
      <path d={`M14 ${y + 4}h${width - 28}`} stroke="#aab4c8" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
      <circle cx="23" cy={y + 23} r="4" fill="#8994a9" opacity=".65" />
      <text x="32" y={y + 26} fill="#c5ccda" fontSize="7" fontWeight="700" letterSpacing="1">NOVA</text>
    </g>
  );
}

function MeterDial({ component, reading, id }: GraphicProps & { id: string }) {
  const isCurrent = component.kind === 'ammeter';
  const range = component.range ?? (isCurrent ? 0.6 : 15);
  const measured = isCurrent ? reading?.current ?? 0 : reading?.voltage ?? 0;
  const normalized = clamp(Math.abs(measured) / range);
  const needleAngle = -62 + normalized * 124;
  const radians = needleAngle * Math.PI / 180;
  const needleX = 95 + Math.sin(radians) * 57;
  const needleY = 111 - Math.cos(radians) * 57;
  const formatScale = (value: number) => isCurrent ? value.toFixed(value % 1 ? 1 : 0) : value.toFixed(0);

  return (
    <g>
      <rect x="8" y="7" width="174" height="190" rx="16" fill={`url(#${id}-base)`} />
      <rect x="15" y="14" width="160" height="127" rx="12" fill="#252f49" opacity=".55" />
      <rect x="19" y="17" width="152" height="119" rx="10" fill={`url(#${id}-face)`} stroke="#fff" strokeOpacity=".65" />
      <path d="M42 90a62 62 0 0 1 106 0" fill="none" stroke="#79849a" strokeWidth="1.2" />
      {Array.from({ length: 41 }, (_, index) => {
        const angle = (-62 + index * 3.1) * Math.PI / 180;
        const major = index % 10 === 0;
        const middle = index % 5 === 0;
        const inner = major ? 50 : middle ? 54 : 57;
        const outer = 63;
        return (
          <line
            key={index}
            x1={95 + Math.sin(angle) * inner}
            y1={111 - Math.cos(angle) * inner}
            x2={95 + Math.sin(angle) * outer}
            y2={111 - Math.cos(angle) * outer}
            stroke={major ? '#26324a' : '#657088'}
            strokeWidth={major ? 1.8 : 0.8}
          />
        );
      })}
      <text x="43" y="87" textAnchor="middle" fill="#333e54" fontSize="9" fontWeight="600">0</text>
      <text x="95" y="52" textAnchor="middle" fill="#333e54" fontSize="9" fontWeight="600">{formatScale(range / 2)}</text>
      <text x="147" y="87" textAnchor="middle" fill="#333e54" fontSize="9" fontWeight="600">{formatScale(range)}</text>
      <text x="95" y="88" textAnchor="middle" fill="#1d2941" fontSize="27" fontWeight="800" fontFamily="Georgia, serif">{isCurrent ? 'A' : 'V'}</text>
      <text x="95" y="105" textAnchor="middle" fill="#7b8495" fontSize="6.5" letterSpacing="1.2">NOVA PRECISION</text>
      <line x1="95" y1="113" x2={needleX} y2={needleY} stroke="#e84855" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="95" cy="112" r="7" fill={`url(#${id}-metal)`} stroke="#657188" />
      <circle cx="95" cy="112" r="2" fill="#59647a" />
      <path d="M29 151h132" stroke="#929db3" strokeOpacity=".25" />
      <text x="95" y="151" textAnchor="middle" fill={reading?.overRange ? '#ff8089' : '#bdc6d8'} fontSize="8" fontWeight="600">
        {reading?.overRange ? '已超量程' : `量程  ${formatScale(range)} ${isCurrent ? 'A' : 'V'}`}
      </text>
      <text x="95" y="190" textAnchor="middle" fill="#aeb8cc" fontSize="8" letterSpacing="1.4">{isCurrent ? '标准电流表' : '标准电压表'}</text>
    </g>
  );
}

export function InstrumentGraphic({ component, reading, preview = false }: GraphicProps) {
  const reactId = useId();
  const id = `instrument-${reactId.replace(/:/g, '')}`;
  const { width, height, kind } = { ...CATALOG[component.kind], kind: component.kind };
  const terminals = getTerminals(component);
  const intensity = clamp((reading?.power ?? 0) / 0.85);

  return (
    <svg className="instrument-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={CATALOG[kind].name}>
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8fbff" /><stop offset=".22" stopColor="#a9b5c6" />
          <stop offset=".48" stopColor="#eef3f9" /><stop offset=".75" stopColor="#758197" /><stop offset="1" stopColor="#dbe3ee" />
        </linearGradient>
        <linearGradient id={`${id}-base`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#69758f" /><stop offset=".45" stopColor="#4c5872" /><stop offset="1" stopColor="#35415b" />
        </linearGradient>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#414d68" /><stop offset="1" stopColor="#27324a" />
        </linearGradient>
        <linearGradient id={`${id}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#35e3a7" /><stop offset=".5" stopColor="#13bd83" /><stop offset="1" stopColor="#07885f" />
        </linearGradient>
        <linearGradient id={`${id}-orange`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd67c" /><stop offset="1" stopColor="#f2a343" />
        </linearGradient>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".65" stopColor="#f1f4fa" /><stop offset="1" stopColor="#dce3f0" />
        </linearGradient>
        <radialGradient id={`${id}-glass`} cx="35%" cy="25%" r="75%">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".85" /><stop offset=".35" stopColor="#dfe8e9" stopOpacity=".38" />
          <stop offset="1" stopColor="#71818b" stopOpacity=".48" />
        </radialGradient>
        <radialGradient id={`${id}-light`}>
          <stop offset="0" stopColor="#fffde0" stopOpacity=".98" /><stop offset=".35" stopColor="#ffe77c" stopOpacity=".7" />
          <stop offset="1" stopColor="#ffc934" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-resistor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e7f2f5" /><stop offset=".4" stopColor="#9fbcc7" /><stop offset=".7" stopColor="#6f929f" /><stop offset="1" stopColor="#c6dbe1" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#17223b" floodOpacity=".25" />
        </filter>
        <filter id={`${id}-glow`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>

      {kind === 'battery' && (
        <g filter={`url(#${id}-shadow)`}>
          <ellipse cx="80" cy="169" rx="59" ry="8" fill="#1b2940" opacity=".18" />
          <rect x="22" y="24" width="116" height="141" rx="13" fill={`url(#${id}-green)`} />
          <path d="M22 38a13 13 0 0 1 13-13h90a13 13 0 0 1 13 13v34H22z" fill={`url(#${id}-orange)`} />
          <rect x="30" y="14" width="100" height="19" rx="6" fill="#26324a" />
          <path d="M29 79h102" stroke="#76f1c5" strokeOpacity=".55" />
          <path d="M32 88v59" stroke="#fff" strokeOpacity=".13" strokeWidth="7" strokeLinecap="round" />
          <text x="45" y="59" textAnchor="middle" fill="#9a6226" fontSize="24" fontWeight="500">−</text>
          <text x="115" y="59" textAnchor="middle" fill="#9a6226" fontSize="23" fontWeight="600">+</text>
          <text x="80" y="128" textAnchor="middle" fill="#e4fff5" fontSize="28" fontWeight="750">{component.voltage ?? 6}<tspan fontSize="15"> V</tspan></text>
          <text x="80" y="150" textAnchor="middle" fill="#d1f8e9" fontSize="8" fontWeight="700" letterSpacing="2">VOLTA CELL</text>
        </g>
      )}

      {kind === 'switch' && (
        <g>
          <EquipmentBase width={width} y={75} id={id} />
          <path d="M61 79V52M149 79V52" stroke={`url(#${id}-metal)`} strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="64" cy="54" rx="13" ry="8" fill="#2c3951" opacity=".25" />
          <path
            d={component.closed === false ? 'M62 51L145 22l5 10-83 32z' : 'M62 51l84 1 1 11-83-1z'}
            fill={`url(#${id}-metal)`} stroke="#8d99aa" strokeWidth=".7"
          />
          <rect x={component.closed === false ? 129 : 130} y={component.closed === false ? 18 : 45} width="32" height="15" rx="4"
            transform={component.closed === false ? 'rotate(-18 145 26)' : undefined} fill="#656f79" />
          <circle cx="64" cy="57" r="7" fill="#dba924" stroke="#ffe39a" strokeWidth="2" />
          <text x="105" y="105" textAnchor="middle" fill="#c6cfdf" fontSize="8" fontWeight="650">{component.closed === false ? 'OFF · 断开' : 'ON · 闭合'}</text>
        </g>
      )}

      {kind === 'bulb' && (
        <g>
          {intensity > 0.01 && <circle cx="80" cy="62" r={47 + intensity * 12} fill={`url(#${id}-light)`} opacity={intensity} filter={`url(#${id}-glow)`} />}
          <circle cx="80" cy="62" r="38" fill={`url(#${id}-glass)`} stroke="#aab9bd" strokeWidth="1.3" />
          <circle cx="80" cy="62" r="35" fill="#ffe787" opacity={intensity * 0.42} />
          <path d="M59 36c9-13 26-17 38-8" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
          <path d="M68 91V66l7 7 5-9 5 9 7-7v25" fill="none" stroke={intensity > 0.03 ? '#ffae23' : '#636b70'} strokeWidth="1.4" />
          <path d="M73 89l4-21m10 21-4-21" stroke="#66747a" strokeWidth="1" />
          <rect x="60" y="96" width="40" height="38" rx="7" fill={`url(#${id}-metal)`} stroke="#8794a5" />
          <path d="M62 103h36M62 110h36M62 117h36M62 124h36" stroke="#647188" strokeWidth="2" opacity=".65" />
          <EquipmentBase width={width} y={137} id={id} />
        </g>
      )}

      {kind === 'resistor' && (
        <g>
          <path d="M28 64h42m70 0h42" stroke={`url(#${id}-metal)`} strokeWidth="4" />
          <rect x="65" y="47" width="80" height="34" rx="14" fill={`url(#${id}-resistor)`} stroke="#7895a0" filter={`url(#${id}-shadow)`} />
          <rect x="78" y="49" width="6" height="30" fill="#ef7668" /><rect x="91" y="49" width="6" height="30" fill="#3a465c" />
          <rect x="104" y="49" width="6" height="30" fill="#d69b3c" /><rect x="127" y="49" width="5" height="30" fill="#d7b44d" />
          <text x="105" y="44" textAnchor="middle" fill="#56637a" fontSize="10" fontWeight="700">{component.resistance ?? 10} Ω</text>
          <EquipmentBase width={width} y={69} id={id} />
        </g>
      )}

      {kind === 'rheostat' && (
        <g>
          <ellipse cx="140" cy="146" rx="123" ry="10" fill="#1a2439" opacity=".16" />
          <path d="M47 115l-8 29m192-29 8 29" stroke="#606e84" strokeWidth="9" strokeLinecap="round" />
          <path d="M49 33h182" stroke={`url(#${id}-metal)`} strokeWidth="7" strokeLinecap="round" />
          <rect x="49" y="62" width="182" height="59" rx="23" fill={`url(#${id}-metal)`} stroke="#7f8ca0" />
          <rect x="61" y="68" width="158" height="47" rx="18" fill="#34445c" />
          {Array.from({ length: 32 }, (_, index) => (
            <path key={index} d={`M${64 + index * 4.9} 71v41`} stroke={index % 2 ? '#536b87' : '#6f89a5'} strokeWidth="2.2" opacity=".9" />
          ))}
          <path d="M67 73h146" stroke="#a7bad0" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
          {(() => {
            const sliderX = 65 + 150 * (component.position ?? 0.5);
            return <g>
              <rect x={sliderX - 12} y="24" width="24" height="52" rx="5" fill={`url(#${id}-metal)`} stroke="#8995a6" />
              <rect x={sliderX - 18} y="19" width="36" height="10" rx="4" fill="#78869a" />
              <circle cx={sliderX} cy="55" r="5" fill="#44536b" />
            </g>;
          })()}
          <text x="140" y="147" textAnchor="middle" fill="#5c6980" fontSize="9" fontWeight="650">R = {component.maxResistance ?? 20} Ω</text>
          <text x="28" y="116" textAnchor="middle" fill="#6c778a" fontSize="8">A</text>
          <text x="252" y="116" textAnchor="middle" fill="#6c778a" fontSize="8">B</text>
        </g>
      )}

      {(kind === 'ammeter' || kind === 'voltmeter') && <MeterDial component={component} reading={reading} id={id} />}

      {terminals.map((terminal) => (
        <g key={terminal.id} transform={`translate(${terminal.x} ${terminal.y})`}>
          <circle r="13" fill={`url(#${id}-metal)`} stroke="#556176" strokeWidth="1" />
          <circle r="10" fill="#263149" />
          {preview && <circle r="7.5" fill={terminal.polarity === 'negative' ? '#353c49' : terminal.polarity === 'neutral' ? '#d69a32' : '#c93f51'} />}
        </g>
      ))}
    </svg>
  );
}

interface InstrumentProps extends GraphicProps {
  selected: boolean;
  wiring: boolean;
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>, component: CircuitComponent) => void;
  onTerminalDown: (event: ReactPointerEvent<HTMLButtonElement>, ref: TerminalRef) => void;
}

function instrumentDetail(component: CircuitComponent, reading?: ComponentReading) {
  switch (component.kind) {
    case 'battery': return `${component.voltage ?? 6} V`;
    case 'switch': return component.closed === false ? '已断开' : '已闭合';
    case 'bulb': return `${(reading?.power ?? 0).toFixed(2)} W`;
    case 'resistor': return `${component.resistance ?? 10} Ω`;
    case 'rheostat': return `滑片 ${Math.round((component.position ?? 0.5) * 100)}%`;
    case 'ammeter': return `${Math.abs(reading?.current ?? 0).toFixed(3)} A`;
    case 'voltmeter': return `${Math.abs(reading?.voltage ?? 0).toFixed(2)} V`;
  }
}

export default function Instrument({
  component, reading, selected, wiring, onPointerDown, onTerminalDown,
}: InstrumentProps) {
  const catalog = CATALOG[component.kind];
  const style: CSSProperties = {
    left: component.x, top: component.y, width: catalog.width, height: catalog.height,
  };
  return (
    <div
      className={`instrument instrument-${component.kind}${selected ? ' is-selected' : ''}${wiring ? ' is-wiring' : ''}`}
      style={style}
      data-instrument-id={component.id}
      onPointerDown={(event) => onPointerDown(event, component)}
    >
      <InstrumentGraphic component={component} reading={reading} />
      {getTerminals(component).map((terminal) => (
        <button
          key={terminal.id}
          type="button"
          className={`terminal terminal-${terminal.polarity}`}
          style={{ left: terminal.x, top: terminal.y }}
          title={`${catalog.name} · ${terminal.label}`}
          aria-label={`${catalog.name} ${terminal.label}`}
          data-terminal="true"
          data-component-id={component.id}
          data-terminal-id={terminal.id}
          onPointerDown={(event) => {
            event.stopPropagation();
            onTerminalDown(event, { componentId: component.id, terminalId: terminal.id });
          }}
          onClick={(event) => event.preventDefault()}
        />
      ))}
      <div className="instrument-caption">
        <span>{catalog.name}</span><strong>{instrumentDetail(component, reading)}</strong>
      </div>
    </div>
  );
}
