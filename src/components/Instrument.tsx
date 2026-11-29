import { useId } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { CATALOG, getTerminals, normalizeRotation } from '../circuit/catalog';
import type { CircuitComponent, ComponentReading, TerminalRef } from '../circuit/types';

interface GraphicProps {
  component: CircuitComponent;
  reading?: ComponentReading;
  preview?: boolean;
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function stopwatchSeconds(component: CircuitComponent) {
  const base = component.elapsed ?? 0;
  if (!component.running) return base;
  return base + (Date.now() - (component.startedAt ?? Date.now())) / 1000;
}

function formatStopwatch(component: CircuitComponent) {
  const seconds = stopwatchSeconds(component);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${rest.toFixed(1).padStart(4, '0')}`;
}

function Screw({ x, y, id }: { x: number; y: number; id: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="3.4" fill={`url(#${id}-metal)`} stroke="#3a4354" strokeWidth=".6" />
      <circle r="1.9" fill="#20262f" opacity=".7" />
      <path d="M-2 0H2" stroke="#9aa5b5" strokeWidth=".7" />
    </g>
  );
}

function EquipmentBase({ width, y, id }: { width: number; y: number; id: string }) {
  return (
    <g>
      <ellipse cx={width / 2} cy={y + 38} rx={width * 0.47} ry="10" fill="#05080d" opacity=".55" />
      <rect x="6" y={y} width={width - 12} height="29" rx="6" fill={`url(#${id}-base)`} />
      <rect x="6" y={y} width={width - 12} height="29" rx="6" fill={`url(#${id}-brushed)`} opacity=".5" />
      <path d={`M6 ${y + 22}h${width - 12}v9a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z`} fill={`url(#${id}-front)`} />
      <path d={`M6 ${y + 1.2}h${width - 12}`} stroke="#ffffff" strokeOpacity=".16" strokeWidth="1.4" strokeLinecap="round" />
      <path d={`M14 ${y + 4}h${width - 28}`} stroke="#aab4c8" strokeOpacity=".18" strokeWidth="2" strokeLinecap="round" />
      <Screw x={17} y={y + 15} id={id} />
      <Screw x={width - 17} y={y + 15} id={id} />
      <text x="27" y={y + 25} fill="#8f9bad" fontSize="6.5" fontWeight="700" letterSpacing="1.4">NOVA</text>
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
          <stop offset="0" stopColor="#e9eef5" /><stop offset=".22" stopColor="#96a1b1" />
          <stop offset=".48" stopColor="#dde4ee" /><stop offset=".75" stopColor="#5f6a7c" /><stop offset="1" stopColor="#cbd4e0" />
        </linearGradient>
        <linearGradient id={`${id}-base`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a6577" /><stop offset=".45" stopColor="#434d5f" /><stop offset="1" stopColor="#333c4b" />
        </linearGradient>
        <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#39434f" /><stop offset="1" stopColor="#232c39" />
        </linearGradient>
        <linearGradient id={`${id}-green`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4aa98c" /><stop offset=".5" stopColor="#1f7e66" /><stop offset="1" stopColor="#0e5443" />
        </linearGradient>
        <linearGradient id={`${id}-orange`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e6b56a" /><stop offset="1" stopColor="#c9873a" />
        </linearGradient>
        <pattern id={`${id}-brushed`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(90)">
          <path d="M0 0V7" stroke="#ffffff" strokeOpacity=".07" strokeWidth=".6" />
          <path d="M2.5 0V7" stroke="#000000" strokeOpacity=".09" strokeWidth=".6" />
          <path d="M5 0V7" stroke="#ffffff" strokeOpacity=".04" strokeWidth=".6" />
        </pattern>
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
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d3a06b" /><stop offset=".45" stopColor="#b97c42" /><stop offset="1" stopColor="#8f5a2c" />
        </linearGradient>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe9b4" /><stop offset=".45" stopColor="#d8ac4e" /><stop offset="1" stopColor="#9a6f24" />
        </linearGradient>
        <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6f93bd" /><stop offset=".45" stopColor="#3a5c86" /><stop offset="1" stopColor="#263f5f" />
        </linearGradient>
        <linearGradient id={`${id}-fan`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#55e0be" /><stop offset="1" stopColor="#128a74" />
        </linearGradient>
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

      {kind === 'batteryPack' && (
        <g filter={`url(#${id}-shadow)`}>
          <ellipse cx="125" cy="98" rx="106" ry="7" fill="#1b2940" opacity=".15" />
          <rect x="12" y="52" width="226" height="34" rx="9" fill={`url(#${id}-base)`} />
          <path d="M12 74h226v3a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9z" fill={`url(#${id}-front)`} />
          {[0, 1].map((cell) => (
            <g key={cell} transform={`translate(${28 + cell * 100} 0)`}>
              <rect x="0" y="20" width="98" height="38" rx="15" fill={`url(#${id}-green)`} />
              <rect x="0" y="20" width="98" height="12" rx="6" fill={`url(#${id}-orange)`} opacity=".9" />
              <rect x={cell === 0 ? 0 : 86} y="24" width="12" height="30" rx="3" fill={`url(#${id}-metal)`} />
              <path d="M14 32v14" stroke="#fff" strokeOpacity=".22" strokeWidth="4" strokeLinecap="round" />
              <text x="58" y="47" textAnchor="middle" fill="#e5fff6" fontSize="9" fontWeight="700">+</text>
            </g>
          ))}
          <text x="125" y="76" textAnchor="middle" fill="#dbe4f1" fontSize="8" fontWeight="700" letterSpacing="1.2">
            {component.voltage ?? 3} V · 电池组
          </text>
        </g>
      )}

      {kind === 'dryCell' && (
        <g filter={`url(#${id}-shadow)`}>
          <ellipse cx="75" cy="57" rx="56" ry="5" fill="#1b2940" opacity=".16" />
          <rect x="18" y="15" width="112" height="35" rx="17" fill={`url(#${id}-metal)`} />
          <rect x="26" y="19" width="96" height="27" rx="13" fill={`url(#${id}-blue)`} />
          <rect x="122" y="20" width="12" height="25" rx="4" fill={`url(#${id}-metal)`} />
          <rect x="18" y="20" width="9" height="25" rx="4" fill="#7c8798" />
          <text x="74" y="38" textAnchor="middle" fill="#eaf3ff" fontSize="10" fontWeight="750" letterSpacing=".5">1.5V</text>
          <text x="108" y="38" textAnchor="middle" fill="#ffe3a8" fontSize="11" fontWeight="700">+</text>
        </g>
      )}

      {kind === 'storageBattery' && (
        <g filter={`url(#${id}-shadow)`}>
          <ellipse cx="75" cy="161" rx="55" ry="7" fill="#1b2940" opacity=".16" />
          <rect x="20" y="26" width="110" height="130" rx="12" fill={`url(#${id}-green)`} />
          <rect x="20" y="26" width="110" height="18" rx="8" fill={`url(#${id}-orange)`} opacity=".92" />
          <rect x="16" y="14" width="118" height="18" rx="7" fill="#26324a" />
          <path d="M30 58v82" stroke="#fff" strokeOpacity=".14" strokeWidth="7" strokeLinecap="round" />
          <text x="75" y="106" textAnchor="middle" fill="#e6fff5" fontSize="24" fontWeight="750">{component.voltage ?? 2}<tspan fontSize="13"> V</tspan></text>
          <text x="75" y="126" textAnchor="middle" fill="#d0f6e8" fontSize="7" fontWeight="700" letterSpacing="1.6">STORAGE</text>
          <text x="75" y="143" textAnchor="middle" fill="#b9ebdb" fontSize="6.5" letterSpacing="1">NOVA BATTERY</text>
        </g>
      )}

      {kind === 'powerSupply' && (
        <g filter={`url(#${id}-shadow)`}>
          <ellipse cx="120" cy="138" rx="106" ry="7" fill="#1b2940" opacity=".14" />
          <rect x="8" y="10" width="224" height="124" rx="14" fill="#e8ecf2" stroke="#c3cbd9" />
          <rect x="8" y="10" width="224" height="30" rx="14" fill="#d5dce7" />
          <path d="M8 26h224" stroke="#b9c2d1" />
          <text x="34" y="66" fill="#5d6b82" fontSize="9" fontWeight="700">直流</text>
          <path d="M56 62h13" stroke="#df4b5b" strokeWidth="1.6" /><path d="M62.5 55.5v13" stroke="#df4b5b" strokeWidth="1.6" />
          <text x="34" y="88" fill="#8c97a8" fontSize="9" fontWeight="700">交流</text>
          <path d="M57 85q3-6 6 0t6 0" fill="none" stroke="#98a3b4" strokeWidth="1.5" />
          <circle cx="28" cy="110" r="4" fill="#31c093" />
          <text x="37" y="113" fill="#7c8899" fontSize="7" fontWeight="600">ON</text>
          {(() => {
            const voltage = Math.min(16, Math.max(0, component.voltage ?? 6));
            const angle = -135 + (voltage / 16) * 270;
            return (
              <g transform="translate(170 84)">
                <circle r="34" fill="#dbe1ea" stroke="#b4bdcc" />
                <circle r="28" fill="#f6f8fc" stroke="#cdd5e1" />
                {Array.from({ length: 17 }, (_, i) => {
                  const a = (-135 + i * 16.875) * Math.PI / 180;
                  return <line key={i} x1={Math.sin(a) * 25} y1={-Math.cos(a) * 25} x2={Math.sin(a) * 28} y2={-Math.cos(a) * 28} stroke="#9aa5b7" strokeWidth={i % 4 === 0 ? 1.6 : .8} />;
                })}
                <g transform={`rotate(${angle})`}>
                  <path d="M0 0V-20" stroke="#3d4a62" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="0" cy="-20" r="3.5" fill="#3d4a62" />
                </g>
                <circle r="5" fill="#c3ccda" />
                <text x="0" y="19" textAnchor="middle" fill="#4a5871" fontSize="10" fontWeight="750">{voltage}V</text>
              </g>
            );
          })()}
          <text x="34" y="126" fill="#96a0b1" fontSize="6.5" letterSpacing=".6">0–16 V · DC</text>
        </g>
      )}

      {kind === 'fuse' && (
        <g filter={`url(#${id}-shadow)`}>
          <ellipse cx="110" cy="103" rx="99" ry="6" fill="#1b2940" opacity=".15" />
          <rect x="8" y="18" width="204" height="78" rx="7" fill={`url(#${id}-wood)`} />
          <path d="M8 45h204M8 68h204" stroke="#8a5528" strokeOpacity=".35" strokeWidth="1" />
          <rect x="16" y="24" width="188" height="66" rx="5" fill="none" stroke="#efd0a6" strokeOpacity=".3" />
          <text x="110" y="38" textAnchor="middle" fill="#6b3f1b" fontSize="11" fontWeight="750" letterSpacing="2">保险丝</text>
          <circle cx="62" cy="80" r="11" fill={`url(#${id}-metal)`} stroke="#8d5527" />
          <circle cx="62" cy="80" r="7" fill="#c33f4f" />
          <circle cx="158" cy="80" r="11" fill={`url(#${id}-metal)`} stroke="#8d5527" />
          <circle cx="158" cy="80" r="7" fill="#c33f4f" />
          <rect x="74" y="66" width="72" height="26" rx="13" fill={component.blown ? '#8e8a84' : `url(#${id}-glass)`} stroke="#9aa3ad" opacity={component.blown ? .75 : 1} />
          <rect x="74" y="66" width="13" height="26" rx="5" fill={`url(#${id}-metal)`} />
          <rect x="133" y="66" width="13" height="26" rx="5" fill={`url(#${id}-metal)`} />
          {component.blown ? (
            <g>
              <path d="M87 79h14M119 79h14" stroke="#5b5148" strokeWidth="1.6" />
              <circle cx="110" cy="79" r="5" fill="#2e2a26" opacity=".55" />
            </g>
          ) : (
            <path d="M87 79h46" stroke="#7b6a52" strokeWidth="1.6" />
          )}
          <text x="110" y="106" textAnchor="middle" fill="#7a4a20" fontSize="8" fontWeight="650">
            {component.blown ? '已熔断' : `额定 ${component.rating ?? 1} A`}
          </text>
        </g>
      )}

      {kind === 'resistanceBox' && (
        <g filter={`url(#${id}-shadow)`}>
          <ellipse cx="100" cy="187" rx="86" ry="6" fill="#1b2940" opacity=".15" />
          <rect x="10" y="12" width="180" height="172" rx="14" fill={`url(#${id}-base)`} />
          <rect x="20" y="22" width="160" height="136" rx="10" fill="#2f3b52" stroke="#1c2536" />
          {(() => {
            const value = Math.min(9999, Math.max(0, Math.round(component.resistance ?? 100)));
            const digits = [Math.floor(value / 1000) % 10, Math.floor(value / 100) % 10, Math.floor(value / 10) % 10, value % 10];
            const dials = [[62, 60], [138, 60], [62, 116], [138, 116]];
            const labels = ['×1000', '×100', '×10', '×1'];
            return (
              <g>
                {dials.map(([x, y], index) => (
                  <g key={index} transform={`translate(${x} ${y})`}>
                    <circle r="23" fill={`url(#${id}-metal)`} stroke="#7c8798" />
                    <circle r="18" fill="#f0ede4" />
                    <g transform={`rotate(${digits[index] * 36})`}>
                      <path d="M0 3V-14" stroke="#c2493c" strokeWidth="2.4" strokeLinecap="round" />
                    </g>
                    <circle r="3.5" fill="#6d7889" />
                    <text x="0" y="34" textAnchor="middle" fill="#a9b5c8" fontSize="6.5" fontWeight="600">{labels[index]}</text>
                  </g>
                ))}
                <text x="100" y="171" textAnchor="middle" fill="#dbe4f1" fontSize="9" fontWeight="700">{value} Ω</text>
              </g>
            );
          })()}
        </g>
      )}

      {kind === 'led' && (() => {
        const brightness = clamp((reading?.current ?? 0) / 0.02);
        return (
          <g>
            {brightness > 0.02 && <circle cx="80" cy="54" r="30" fill={`url(#${id}-light)`} opacity={brightness * 0.9} filter={`url(#${id}-glow)`} />}
            <ellipse cx="80" cy="105" rx="44" ry="5" fill="#1b2940" opacity=".15" />
            <path d="M52 88l14-18v-8M108 88l-14-18v-8" fill="none" stroke={`url(#${id}-metal)`} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M62 68V50a18 18 0 0 1 36 0v18z" fill={`url(#${id}-glass)`} stroke="#9aa8ad" strokeWidth="1.2" />
            <path d="M62 68h36" stroke="#9aa8ad" strokeWidth="1.2" />
            <circle cx="80" cy="52" r="10" fill={brightness > 0.02 ? '#ffe97a' : '#c3ced3'} opacity={0.55 + brightness * 0.45} />
            <path d="M70 58l8-10m4 10l8-10" stroke="#e8f6f2" strokeOpacity=".55" strokeWidth="1.4" />
            {brightness > 0.15 && (
              <g stroke="#ffd35c" strokeWidth="1.6" strokeLinecap="round" opacity={brightness}>
                <path d="M50 40l-7-7M80 30V20M110 40l7-7" />
              </g>
            )}
            <rect x="34" y="86" width="92" height="24" rx="7" fill={`url(#${id}-base)`} />
            <circle cx="52" cy="96" r="8" fill={`url(#${id}-metal)`} stroke="#5b6577" />
            <circle cx="108" cy="96" r="8" fill={`url(#${id}-metal)`} stroke="#5b6577" />
            <text x="80" y="104" textAnchor="middle" fill="#c7d2e2" fontSize="6.5" fontWeight="700" letterSpacing="1">LED</text>
          </g>
        );
      })()}

      {kind === 'motor' && (() => {
        const current = Math.abs(reading?.current ?? 0);
        const spinning = current > 0.001;
        const duration = Math.max(0.18, 1.9 / (1 + current * 26));
        return (
          <g>
            <ellipse cx="100" cy="168" rx="83" ry="7" fill="#1b2940" opacity=".15" />
            <path d="M44 54h112" stroke={`url(#${id}-metal)`} strokeWidth="7" strokeLinecap="round" />
            <rect x="38" y="54" width="26" height="80" rx="5" fill={`url(#${id}-blue)`} />
            <text x="51" y="98" textAnchor="middle" fill="#e8f3ff" fontSize="15" fontWeight="800">S</text>
            <rect x="136" y="54" width="26" height="80" rx="5" fill="#d04555" />
            <text x="149" y="98" textAnchor="middle" fill="#fff0f2" fontSize="15" fontWeight="800">N</text>
            <g className={`motor-rotor${spinning ? ' is-spinning' : ''}`} style={spinning ? { animationDuration: `${duration}s` } : undefined}>
              {[0, 120, 240].map((angle) => (
                <ellipse key={angle} cx="100" cy="64" rx="12" ry="27" fill={`url(#${id}-fan)`} opacity=".95" transform={`rotate(${angle} 100 92)`} />
              ))}
              <circle cx="100" cy="92" r="10" fill={`url(#${id}-metal)`} stroke="#6c7a8d" />
              <circle cx="100" cy="92" r="3.5" fill="#4a5b70" />
            </g>
            <rect x="22" y="140" width="156" height="24" rx="7" fill={`url(#${id}-base)`} />
            <path d="M34 145h132" stroke="#aab4c8" strokeOpacity=".3" strokeWidth="2" strokeLinecap="round" />
            <text x="100" y="176" textAnchor="middle" fill="#5c6a80" fontSize="7.5" fontWeight="600">{spinning ? '转子旋转中' : '小电机'}</text>
          </g>
        );
      })()}

      {kind === 'bell' && (() => {
        const current = Math.abs(reading?.current ?? 0);
        const ringing = current > 0.002;
        return (
          <g>
            <ellipse cx="75" cy="160" rx="42" ry="6" fill="#1b2940" opacity=".15" />
            <rect x="42" y="30" width="66" height="106" rx="6" fill={`url(#${id}-wood)`} />
            <path d="M42 58h66M42 86h66M42 114h66" stroke="#8a5528" strokeOpacity=".3" strokeWidth="1" />
            <circle cx="75" cy="44" r="3.5" fill={`url(#${id}-brass)`} />
            <path d="M50 88a25 25 0 0 1 50 0z" fill={`url(#${id}-brass)`} stroke="#9a6f24" strokeWidth="1" />
            <rect x="46" y="86" width="58" height="7" rx="3" fill={`url(#${id}-brass)`} />
            {ringing && <path d="M112 62q6 8 0 16M120 56q9 14 0 28" fill="none" stroke="#e0b45a" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />}
            <rect x="60" y="108" width="30" height="20" rx="4" fill={`url(#${id}-metal)`} stroke="#7c8798" />
            <path d="M64 112v12M70 112v12M76 112v12M82 112v12" stroke="#8a94a3" strokeWidth="1" opacity=".8" />
            <g className={`bell-hammer${ringing ? ' is-ringing' : ''}`}>
              <path d="M75 94l20 6" stroke={`url(#${id}-metal)`} strokeWidth="3" strokeLinecap="round" />
              <circle cx="97" cy="101" r="6" fill={`url(#${id}-metal)`} stroke="#6f7a8b" />
            </g>
            <text x="75" y="170" textAnchor="middle" fill="#5c6a80" fontSize="7.5" fontWeight="600">{ringing ? '叮铃 · 发声' : '电铃'}</text>
          </g>
        );
      })()}

      {kind === 'pencilLead' && (
        <g filter={`url(#${id}-shadow)`}>
          <ellipse cx="110" cy="94" rx="99" ry="6" fill="#1b2940" opacity=".15" />
          <rect x="8" y="16" width="204" height="72" rx="6" fill={`url(#${id}-wood)`} />
          <path d="M8 40h204M8 64h204" stroke="#8a5528" strokeOpacity=".3" strokeWidth="1" />
          <rect x="16" y="22" width="188" height="60" rx="5" fill="none" stroke="#efd0a6" strokeOpacity=".28" />
          <text x="110" y="34" textAnchor="middle" fill="#6b3f1b" fontSize="10" fontWeight="750" letterSpacing="2">铅笔芯</text>
          <rect x="56" y="69" width="110" height="14" rx="7" fill="#4b4f57" stroke="#2f333a" />
          <path d="M64 72h94" stroke="#8d939d" strokeOpacity=".75" strokeWidth="2" strokeLinecap="round" />
          <rect x="36" y="66" width="26" height="20" rx="5" fill={`url(#${id}-metal)`} stroke="#79849a" />
          <rect x="160" y="66" width="26" height="20" rx="5" fill={`url(#${id}-metal)`} stroke="#79849a" />
          <circle cx="44" cy="76" r="9" fill={`url(#${id}-metal)`} stroke="#8d5527" />
          <circle cx="44" cy="76" r="5.5" fill="#c33f4f" />
          <circle cx="176" cy="76" r="9" fill={`url(#${id}-metal)`} stroke="#8d5527" />
          <circle cx="176" cy="76" r="5.5" fill="#c33f4f" />
          <text x="110" y="98" textAnchor="middle" fill="#7a4a20" fontSize="7.5" fontWeight="650">石墨导体 · {component.resistance ?? 10} Ω</text>
        </g>
      )}

      {kind === 'calorimeter' && (() => {
        const temperature = component.temperature ?? 20;
        const heat = clamp((temperature - 20) / 80);
        const liquid = `hsl(${Math.round(205 - heat * 180)} 72% ${Math.round(60 + heat * 6)}%)`;
        const mercuryRatio = clamp((temperature - 20) / 80);
        const mercuryTop = 142 - 62 * mercuryRatio;
        return (
          <g>
            <ellipse cx="90" cy="226" rx="70" ry="6" fill="#1b2940" opacity=".15" />
            <path d="M78 58h24v44a48 48 0 1 1-24 0z" fill={`url(#${id}-glass)`} stroke="#9fb0b4" strokeWidth="1.2" />
            <ellipse cx="90" cy="146" rx="42" ry="42" fill={liquid} opacity=".78" />
            <ellipse cx="90" cy="112" rx="34" ry="7" fill={liquid} opacity=".9" />
            <path d="M74 146l8-8 8 16 8-16 8 16 8-8" fill="none" stroke="#b9855a" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="72" y="48" width="36" height="14" rx="5" fill="#b08a4c" stroke="#8a6a35" />
            <rect x="76" y="44" width="10" height="6" rx="2" fill="#8a6a35" />
            <rect x="120" y="66" width="9" height="82" rx="4.5" fill="#f2f5f8" stroke="#a3aebb" />
            <rect x="122" y={mercuryTop} width="5" height={142 - mercuryTop} rx="2.5" fill="#e0505f" />
            <circle cx="124.5" cy="151" r="6" fill="#e0505f" />
            <text x="124.5" y="62" textAnchor="middle" fill="#71809a" fontSize="5.5" fontWeight="700">°C</text>
            {heat > 0.15 && (
              <g fill="#ffffff" opacity={Math.min(1, heat + 0.2)}>
                {[0, 1, 2].map((bubble) => (
                  <circle key={bubble} className="calorimeter-bubble" cx={78 + bubble * 13} cy={150 - bubble * 10} r={2.4 + bubble * 0.8} style={{ animationDelay: `${bubble * 0.35}s` }} />
                ))}
              </g>
            )}
            {temperature > 60 && (
              <g stroke="#cfd8de" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity=".85">
                <path d="M60 40q-5-8 0-14t0-14" className="steam" />
                <path d="M90 34q-5-8 0-14t0-14" className="steam" style={{ animationDelay: '.5s' }} />
                <path d="M120 40q-5-8 0-14t0-14" className="steam" style={{ animationDelay: '1s' }} />
              </g>
            )}
            <EquipmentBase width={180} y={190} id={id} />
            <text x="90" y="212" textAnchor="middle" fill="#dbe4f1" fontSize="8" fontWeight="700" letterSpacing=".6">{temperature.toFixed(1)} °C</text>
          </g>
        );
      })()}

      {kind === 'stopwatch' && (() => {
        const seconds = stopwatchSeconds(component);
        const handAngle = (seconds % 60) * 6;
        return (
          <g filter={`url(#${id}-shadow)`}>
            <path d="M70 8v14" stroke="#9aa5b5" strokeWidth="3" strokeLinecap="round" />
            <rect x="63" y="20" width="14" height="11" rx="3" fill={`url(#${id}-metal)`} stroke="#8a95a6" />
            <circle cx="70" cy="92" r="51" fill={`url(#${id}-metal)`} stroke="#7f8b9c" />
            <circle cx="70" cy="92" r="44" fill="#e7ebf1" stroke="#c4ccd8" />
            <circle cx="70" cy="92" r="40" fill={`url(#${id}-face)`} stroke="#c9d1dd" />
            {Array.from({ length: 60 }, (_, i) => {
              const angle = (i * 6) * Math.PI / 180;
              const major = i % 5 === 0;
              const inner = major ? 32 : 35;
              return <line key={i} x1={70 + Math.sin(angle) * inner} y1={92 - Math.cos(angle) * inner}
                x2={70 + Math.sin(angle) * 38} y2={92 - Math.cos(angle) * 38}
                stroke={major ? '#4a5568' : '#9aa5b6'} strokeWidth={major ? 1.4 : .7} />;
            })}
            {[['12', 70, 64], ['3', 100, 95], ['6', 70, 126], ['9', 40, 95]].map(([label, x, y]) => (
              <text key={label} x={Number(x)} y={Number(y)} textAnchor="middle" fill="#55617a" fontSize="7" fontWeight="600">{label}</text>
            ))}
            <g transform={`rotate(${handAngle} 70 92)`}>
              <line x1="70" y1="92" x2="70" y2="60" stroke="#d94655" strokeWidth="2" strokeLinecap="round" />
            </g>
            <circle cx="70" cy="92" r="4.5" fill={`url(#${id}-metal)`} stroke="#6f7a8b" />
            <text x="70" y="112" textAnchor="middle" fill="#8c97a8" fontSize="5.5" fontWeight="700" letterSpacing=".8">NOVA</text>
            <text x="70" y="156" textAnchor="middle" fill="#5c6a80" fontSize="9" fontWeight="700" fontVariant="tabular-nums">{formatStopwatch(component)}</text>
          </g>
        );
      })()}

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
  onContextMenu: (event: ReactMouseEvent<HTMLDivElement>, component: CircuitComponent) => void;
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
    case 'batteryPack': return `${component.voltage ?? 3} V`;
    case 'dryCell': return '1.5 V';
    case 'storageBattery': return `${component.voltage ?? 2} V`;
    case 'powerSupply': return `${component.voltage ?? 6} V`;
    case 'fuse': return component.blown ? '已熔断' : `额定 ${component.rating ?? 1} A`;
    case 'resistanceBox': return `${Math.round(component.resistance ?? 100)} Ω`;
    case 'led': return Math.abs(reading?.current ?? 0) > 0.0005
      ? `${(Math.abs(reading?.current ?? 0) * 1000).toFixed(0)} mA` : '未导通';
    case 'motor': return Math.abs(reading?.current ?? 0) > 0.001 ? '转动中' : '停止';
    case 'bell': return Math.abs(reading?.current ?? 0) > 0.002 ? '发声' : '静音';
    case 'pencilLead': return `${component.resistance ?? 10} Ω`;
    case 'calorimeter': return `${(component.temperature ?? 20).toFixed(1)} °C`;
    case 'stopwatch': return formatStopwatch(component);
  }
}

export default function Instrument({
  component, reading, selected, wiring, onPointerDown, onTerminalDown, onContextMenu,
}: InstrumentProps) {
  const catalog = CATALOG[component.kind];
  const rotation = normalizeRotation(component.rotation);
  const style: CSSProperties = {
    left: component.x, top: component.y, width: catalog.width, height: catalog.height,
    transform: rotation ? `rotate(${rotation}deg)` : undefined,
  };
  return (
    <div
      className={`instrument instrument-${component.kind}${selected ? ' is-selected' : ''}${wiring ? ' is-wiring' : ''}${rotation ? ' is-rotated' : ''}`}
      style={style}
      data-instrument-id={component.id}
      onPointerDown={(event) => onPointerDown(event, component)}
      onContextMenu={(event) => onContextMenu(event, component)}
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
      {!rotation && (
        <div className="instrument-caption">
          <span>{catalog.name}</span><strong>{instrumentDetail(component, reading)}</strong>
        </div>
      )}
    </div>
  );
}
