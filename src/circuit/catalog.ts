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
  batteryPack: {
    kind: 'batteryPack', name: '电池组', shortName: '电池组', category: '电源', width: 250, height: 106,
    description: '两节电池串联，电压可调',
    terminals: [
      { id: 'negative', label: '负极 −', x: 26, y: 78, polarity: 'negative' },
      { id: 'positive', label: '正极 +', x: 224, y: 78, polarity: 'positive' },
    ],
  },
  dryCell: {
    kind: 'dryCell', name: '一节干电池', shortName: '干电池', category: '电源', width: 150, height: 64,
    description: '电压固定为 1.5 V 的干电池',
    terminals: [
      { id: 'negative', label: '负极 −', x: 18, y: 34, polarity: 'negative' },
      { id: 'positive', label: '正极 +', x: 132, y: 34, polarity: 'positive' },
    ],
  },
  storageBattery: {
    kind: 'storageBattery', name: '蓄电池', shortName: '蓄电池', category: '电源', width: 150, height: 176,
    description: '可反复充电的蓄电池',
    terminals: [
      { id: 'negative', label: '负极 −', x: 48, y: 20, polarity: 'negative' },
      { id: 'positive', label: '正极 +', x: 104, y: 20, polarity: 'positive' },
    ],
  },
  powerSupply: {
    kind: 'powerSupply', name: '实验电源', shortName: '电源', category: '电源', width: 240, height: 146,
    description: '可调直流输出，0–16 V',
    terminals: [
      { id: 'negative', label: '负极 −', x: 96, y: 24, polarity: 'negative' },
      { id: 'positive', label: '正极 +', x: 128, y: 24, polarity: 'positive' },
    ],
  },
  fuse: {
    kind: 'fuse', name: '保险丝', shortName: '保险丝', category: '基础器材', width: 220, height: 112,
    description: '电流超过额定值时自动熔断',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 62, y: 80, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 158, y: 80, polarity: 'positive' },
    ],
  },
  resistanceBox: {
    kind: 'resistanceBox', name: '电阻箱', shortName: '电阻箱', category: '基础器材', width: 200, height: 196,
    description: '旋钮调节的变阻器，0–9999 Ω',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 54, y: 172, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 146, y: 172, polarity: 'positive' },
    ],
  },
  led: {
    kind: 'led', name: '发光二极管', shortName: '二极管', category: '基础器材', width: 160, height: 120,
    description: '具有单向导电性，正向接入时发光',
    terminals: [
      { id: 'negative', label: '负极 −', x: 52, y: 100, polarity: 'negative' },
      { id: 'positive', label: '正极 +', x: 108, y: 100, polarity: 'positive' },
    ],
  },
  motor: {
    kind: 'motor', name: '小电机', shortName: '电机', category: '基础器材', width: 200, height: 182,
    description: '通电后转子旋转，电流越大转得越快',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 44, y: 154, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 156, y: 154, polarity: 'positive' },
    ],
  },
  bell: {
    kind: 'bell', name: '电铃', shortName: '电铃', category: '基础器材', width: 150, height: 178,
    description: '通电后电磁铁吸动小锤敲击铃碗',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 54, y: 146, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 96, y: 146, polarity: 'positive' },
    ],
  },
  pencilLead: {
    kind: 'pencilLead', name: '铅笔芯导体', shortName: '铅笔芯', category: '基础器材', width: 220, height: 100,
    description: '用铅笔芯做导体，可调节接入长度',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 44, y: 76, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 176, y: 76, polarity: 'positive' },
    ],
  },
  calorimeter: {
    kind: 'calorimeter', name: '焦耳定律装置', shortName: '电阻烧瓶', category: '基础器材', width: 180, height: 232,
    description: '通电电阻丝发热，观察液体温度变化',
    terminals: [
      { id: 'left', label: '接线柱 A', x: 48, y: 206, polarity: 'negative' },
      { id: 'right', label: '接线柱 B', x: 132, y: 206, polarity: 'positive' },
    ],
  },
  stopwatch: {
    kind: 'stopwatch', name: '秒表计时器', shortName: '秒表', category: '测量仪表', width: 140, height: 172,
    description: '点击表盘或使用属性面板开始计时',
    terminals: [],
  },
};

export const CATALOG_LIST = Object.values(CATALOG);

export const WORLD_WIDTH = 1400;
export const WORLD_HEIGHT = 900;

export function normalizeRotation(value?: number): 0 | 90 | 180 | 270 {
  const wrapped = ((Math.round((value ?? 0) / 90) * 90) % 360 + 360) % 360;
  return wrapped as 0 | 90 | 180 | 270;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 器材旋转后的世界包围盒（绕器材中心旋转）。 */
export function getVisualBounds(component: CircuitComponent): Bounds {
  const { width, height } = CATALOG[component.kind];
  const rotation = normalizeRotation(component.rotation);
  const swap = rotation === 90 || rotation === 270;
  const visualWidth = swap ? height : width;
  const visualHeight = swap ? width : height;
  const centerX = component.x + width / 2;
  const centerY = component.y + height / 2;
  return {
    x: centerX - visualWidth / 2,
    y: centerY - visualHeight / 2,
    width: visualWidth,
    height: visualHeight,
  };
}

/** 将器材中心限制在世界范围内，返回左上角坐标。 */
export function clampPosition(component: CircuitComponent, x: number, y: number): Point {
  const { width, height } = CATALOG[component.kind];
  const bounds = getVisualBounds({ ...component, x, y });
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const halfW = bounds.width / 2;
  const halfH = bounds.height / 2;
  const margin = 4;
  const clampedCenterX = Math.min(WORLD_WIDTH - margin - halfW, Math.max(margin + halfW, centerX));
  const clampedCenterY = Math.min(WORLD_HEIGHT - margin - halfH, Math.max(margin + halfH, centerY));
  return { x: clampedCenterX - width / 2, y: clampedCenterY - height / 2 };
}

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
  if (kind === 'batteryPack') base.voltage = 3;
  if (kind === 'dryCell') base.voltage = 1.5;
  if (kind === 'storageBattery') base.voltage = 2;
  if (kind === 'powerSupply') base.voltage = 6;
  if (kind === 'fuse') base.rating = 1;
  if (kind === 'resistanceBox') base.resistance = 100;
  if (kind === 'pencilLead') base.resistance = 10;
  if (kind === 'calorimeter') {
    base.resistance = 5;
    base.temperature = 20;
  }
  if (kind === 'stopwatch') {
    base.running = false;
    base.elapsed = 0;
  }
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
  const { width, height } = CATALOG[component.kind];
  const rotation = normalizeRotation(component.rotation);
  if (!rotation) return { x: component.x + terminal.x, y: component.y + terminal.y };
  const radians = (rotation * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const dx = terminal.x - width / 2;
  const dy = terminal.y - height / 2;
  return {
    x: component.x + width / 2 + dx * cos - dy * sin,
    y: component.y + height / 2 + dx * sin + dy * cos,
  };
}

/** 复制一个器材（新 id，位置偏移），并保留参数与旋转。 */
export function duplicateComponent(component: CircuitComponent, offsetX = 24, offsetY = 24): CircuitComponent {
  const clone: CircuitComponent = {
    ...component,
    id: `${component.kind}-${Date.now().toString(36)}-${sequence++}`,
    x: component.x + offsetX,
    y: component.y + offsetY,
  };
  return clone;
}

export function getRefPosition(components: CircuitComponent[], ref: TerminalRef): Point {
  const component = components.find((item) => item.id === ref.componentId);
  return component ? getTerminalPosition(component, ref.terminalId) : { x: 0, y: 0 };
}

export function createInitialExperiment(): ExperimentState {
  const components = [
    createComponent('battery', 80, 330, 'battery-1'),
    createComponent('switch', 360, 90, 'switch-1'),
    createComponent('ammeter', 640, 60, 'ammeter-1'),
    createComponent('bulb', 600, 440, 'bulb-1'),
    createComponent('rheostat', 300, 640, 'rheostat-1'),
    createComponent('voltmeter', 860, 440, 'voltmeter-1'),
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
