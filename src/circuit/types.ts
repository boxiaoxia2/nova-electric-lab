export type ComponentKind =
  | 'battery'
  | 'batteryPack'
  | 'dryCell'
  | 'storageBattery'
  | 'powerSupply'
  | 'switch'
  | 'bulb'
  | 'resistor'
  | 'rheostat'
  | 'fuse'
  | 'resistanceBox'
  | 'led'
  | 'motor'
  | 'bell'
  | 'pencilLead'
  | 'calorimeter'
  | 'stopwatch'
  | 'ammeter'
  | 'voltmeter';

export type ComponentCategory = '电源' | '基础器材' | '测量仪表';
export type TerminalPolarity = 'positive' | 'negative' | 'neutral';

export interface Point {
  x: number;
  y: number;
}

export interface TerminalDefinition extends Point {
  id: string;
  label: string;
  polarity: TerminalPolarity;
}

export interface CatalogEntry {
  kind: ComponentKind;
  name: string;
  shortName: string;
  category: ComponentCategory;
  width: number;
  height: number;
  description: string;
  terminals: TerminalDefinition[];
}

export interface CircuitComponent {
  id: string;
  kind: ComponentKind;
  x: number;
  y: number;
  rotation?: number;
  voltage?: number;
  resistance?: number;
  maxResistance?: number;
  position?: number;
  closed?: boolean;
  range?: number;
  rating?: number;
  blown?: boolean;
  running?: boolean;
  startedAt?: number;
  elapsed?: number;
  temperature?: number;
}

export interface TerminalRef {
  componentId: string;
  terminalId: string;
}

export interface Wire {
  id: string;
  from: TerminalRef;
  to: TerminalRef;
  color: 'red' | 'blue';
}

export interface ExperimentState {
  components: CircuitComponent[];
  wires: Wire[];
}

export interface ComponentReading {
  current: number;
  voltage: number;
  power: number;
  overRange?: boolean;
}

export type CircuitStatus = 'closed' | 'open' | 'short' | 'overload' | 'incomplete' | 'error';

export interface SolveResult {
  readings: Record<string, ComponentReading>;
  totalCurrent: number;
  totalPower: number;
  equivalentResistance: number;
  status: CircuitStatus;
  message: string;
}
