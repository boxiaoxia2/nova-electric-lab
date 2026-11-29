import type {
  CatalogEntry,
  CircuitComponent,
  ComponentKind,
  ExperimentState,
  Point,
  TerminalDefinition,
  TerminalRef,
} from './types';

export const CATALOG: Record<ComponentKind, CatalogEntry> = {
  battery: {
    kind: 'battery', name: '伏打电池', shortName: '电池', category: '电源', width: 160, height: 180,
    description: '可调节直流电压的理想电源',
    terminals: [
      { id: 'negative', label: '负极 −', x: 45, y: 18, polarity: 'negative' },
      { id: 'positive', label: '正极 +', x: 115, y: 18, polarity: 'positive' },
    ],
  },
  switch: {
    kind: 'switch', name: '闸刀开关', shortName: '开关', category: '基础器材', width: 210, height: 118,
    description: '点击器材可断开或闭合电路',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 28, y: 82, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 182, y: 82, polarity: 'positive' },
    ],
  },
  bulb: {
    kind: 'bulb', name: '小灯泡', shortName: '灯泡', category: '基础器材', width: 160, height: 180,
    description: '亮度随实际电功率变化',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 25, y: 140, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 135, y: 140, polarity: 'positive' },
    ],
  },
  resistor: {
    kind: 'resistor', name: '定值电阻', shortName: '电阻', category: '基础器材', width: 210, height: 112,
    description: '阻值可调的固定电阻器',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 28, y: 76, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 182, y: 76, polarity: 'positive' },
    ],
  },
  rheostat: {
    kind: 'rheostat', name: '滑动变阻器', shortName: '滑阻', category: '基础器材', width: 280, height: 160,
    description: 'A、B 为电阻丝两端，C 为滑片',
    terminals: [
      { id: 'a', label: '电阻丝 A', x: 28, y: 124, polarity: 'negative' },
      { id: 'b', label: '电阻丝 B', x: 252, y: 124, polarity: 'positive' },
      { id: 'c', label: '滑片 C', x: 140, y: 32, polarity: 'neutral' },
    ],
  },
  ammeter: {
    kind: 'ammeter', name: '标准电流表', shortName: '电流表', category: '测量仪表', width: 190, height: 205,
    description: '串联接入电路，测量支路电流',
    terminals: [
      { id: 'negative', label: '负接线柱 −', x: 48, y: 169, polarity: 'negative' },
      { id: 'positive', label: '正接线柱 +', x: 142, y: 169, polarity: 'positive' },
    ],
  },
  voltmeter: {
    kind: 'voltmeter', name: '标准电压表', shortName: '电压表', category: '测量仪表', width: 190, height: 205,
    description: '并联在被测器材两端，测量电压',
    terminals: [
      { id: 'negative', label: '负接线柱 −', x: 48, y: 169, polarity: 'negative' },
      { id: 'positive', label: '正接线柱 +', x: 142, y: 169, polarity: 'positive' },
    ],
  },
};

export const CATALOG_LIST = Object.values(CATALOG);

let sequence = 0;
export function createComponent(kind: ComponentKind, x: number, y: number, id?: string): CircuitComponent {
  const base: CircuitComponent = {
    id: id ?? `${kind}-${Date.now().toString(36)}-${sequence++}`,
    kind,
    x,
    y,
  };
  if (kind === 'battery') base.voltage = 6;
  if (kind === 'switch') base.closed = true;
  if (kind === 'bulb') base.resistance = 20;
  if (kind === 'resistor') base.resistance = 10;
  if (kind === 'rheostat') {
    base.maxResistance = 20;
    base.position = 0.5;
  }
  if (kind === 'ammeter') base.range = 0.6;
  if (kind === 'voltmeter') base.range = 15;
  return base;
}

export function getTerminals(component: CircuitComponent): TerminalDefinition[] {
  const terminals = CATALOG[component.kind].terminals;
  if (component.kind !== 'rheostat') return terminals;
  return terminals.map((terminal) => terminal.id === 'c'
    ? { ...terminal, x: 65 + 150 * (component.position ?? 0.5) }
    : terminal);
}

export function getTerminalPosition(component: CircuitComponent, terminalId: string): Point {
  const terminal = getTerminals(component).find((item) => item.id === terminalId);
  if (!terminal) return { x: component.x, y: component.y };
  return { x: component.x + terminal.x, y: component.y + terminal.y };
}

export function getRefPosition(components: CircuitComponent[], ref: TerminalRef): Point {
  const component = components.find((item) => item.id === ref.componentId);
  return component ? getTerminalPosition(component, ref.terminalId) : { x: 0, y: 0 };
}

export function createInitialExperiment(): ExperimentState {
  const components = [
    createComponent('battery', 28, 245, 'battery-1'),
    createComponent('switch', 235, 80, 'switch-1'),
    createComponent('ammeter', 525, 45, 'ammeter-1'),
    createComponent('bulb', 505, 335, 'bulb-1'),
    createComponent('rheostat', 250, 510, 'rheostat-1'),
    createComponent('voltmeter', 690, 335, 'voltmeter-1'),
  ];
  return {
    components,
    wires: [
      { id: 'wire-1', from: { componentId: 'battery-1', terminalId: 'positive' }, to: { componentId: 'switch-1', terminalId: 'left' }, color: 'red' },
      { id: 'wire-2', from: { componentId: 'switch-1', terminalId: 'right' }, to: { componentId: 'ammeter-1', terminalId: 'positive' }, color: 'red' },
      { id: 'wire-3', from: { componentId: 'ammeter-1', terminalId: 'negative' }, to: { componentId: 'bulb-1', terminalId: 'left' }, color: 'red' },
      { id: 'wire-4', from: { componentId: 'bulb-1', terminalId: 'right' }, to: { componentId: 'rheostat-1', terminalId: 'b' }, color: 'red' },
      { id: 'wire-5', from: { componentId: 'rheostat-1', terminalId: 'c' }, to: { componentId: 'battery-1', terminalId: 'negative' }, color: 'blue' },
      { id: 'wire-6', from: { componentId: 'voltmeter-1', terminalId: 'positive' }, to: { componentId: 'bulb-1', terminalId: 'right' }, color: 'red' },
      { id: 'wire-7', from: { componentId: 'voltmeter-1', terminalId: 'negative' }, to: { componentId: 'bulb-1', terminalId: 'left' }, color: 'blue' },
    ],
  };
}
