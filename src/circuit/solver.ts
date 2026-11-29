import { CATALOG, getTerminals } from './catalog';
import type {
  CircuitComponent,
  ComponentReading,
  ExperimentState,
  SolveResult,
  TerminalRef,
  Wire,
} from './types';

const keyOf = (ref: TerminalRef) => `${ref.componentId}:${ref.terminalId}`;
const EMPTY_READING = () => ({ current: 0, voltage: 0, power: 0 });

class UnionFind {
  private parent = new Map<string, string>();

  add(key: string) {
    if (!this.parent.has(key)) this.parent.set(key, key);
  }

  find(key: string): string {
    const parent = this.parent.get(key);
    if (!parent || parent === key) return key;
    const root = this.find(parent);
    this.parent.set(key, root);
    return root;
  }

  union(a: string, b: string) {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA !== rootB) this.parent.set(rootB, rootA);
  }
}

interface ResistorBranch {
  plus: string;
  minus: string;
  resistance: number;
  componentId: string;
  kind: 'component' | 'rheostat' | 'ammeter' | 'voltmeter';
}

interface VoltageBranch {
  plus: string;
  minus: string;
  voltage: number;
  componentId: string;
}

function solveLinear(matrix: number[][], values: number[]): number[] | null {
  const n = values.length;
  const a = matrix.map((row, index) => [...row, values[index]]);

  for (let column = 0; column < n; column++) {
    let pivot = column;
    for (let row = column + 1; row < n; row++) {
      if (Math.abs(a[row][column]) > Math.abs(a[pivot][column])) pivot = row;
    }
    if (Math.abs(a[pivot][column]) < 1e-13) return null;
    [a[column], a[pivot]] = [a[pivot], a[column]];

    for (let row = column + 1; row < n; row++) {
      const factor = a[row][column] / a[column][column];
      if (Math.abs(factor) < 1e-20) continue;
      for (let col = column; col <= n; col++) a[row][col] -= factor * a[column][col];
    }
  }

  const result = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = a[row][n];
    for (let col = row + 1; col < n; col++) sum -= a[row][col] * result[col];
    result[row] = sum / a[row][row];
  }
  return result.every(Number.isFinite) ? result : null;
}

function connectedTerminals(components: CircuitComponent[], wires: Wire[]) {
  const valid = new Set(components.flatMap((component) =>
    getTerminals(component).map((terminal) => `${component.id}:${terminal.id}`),
  ));
  return wires.filter((wire) =>
    valid.has(keyOf(wire.from)) && valid.has(keyOf(wire.to)),
  );
}

function emptyResult(status: SolveResult['status'], message: string): SolveResult {
  return {
    readings: {}, totalCurrent: 0, totalPower: 0, equivalentResistance: 0, status, message,
  };
}

export function solveCircuit(state: ExperimentState): SolveResult {
  const { components } = state;
  const wires = connectedTerminals(components, state.wires);
  const batteries = components.filter((component) => component.kind === 'battery');
  if (!components.length || !batteries.length || components.length < 2 || !wires.length) {
    return emptyResult('incomplete', '请添加电源并用导线连接实验器材');
  }

  const union = new UnionFind();
  const allKeys: string[] = [];
  components.forEach((component) => {
    getTerminals(component).forEach((terminal) => {
      const key = `${component.id}:${terminal.id}`;
      union.add(key);
      allKeys.push(key);
    });
  });
  wires.forEach((wire) => union.union(keyOf(wire.from), keyOf(wire.to)));

  const ground = union.find(`${batteries[0].id}:negative`);
  const roots = [...new Set(allKeys.map((key) => union.find(key)))];
  const nodeIndex = new Map<string, number>();
  roots.filter((root) => root !== ground).forEach((root) => nodeIndex.set(root, nodeIndex.size));

  const resistors: ResistorBranch[] = [];
  const sources: VoltageBranch[] = [];
  const readings: Record<string, ComponentReading> = {};
  components.forEach((component) => { readings[component.id] = EMPTY_READING(); });

  const root = (componentId: string, terminalId: string) => union.find(`${componentId}:${terminalId}`);
  const addResistor = (
    component: CircuitComponent,
    plusTerminal: string,
    minusTerminal: string,
    resistance: number,
    kind: ResistorBranch['kind'] = 'component',
  ) => {
    resistors.push({
      plus: root(component.id, plusTerminal), minus: root(component.id, minusTerminal),
      resistance: Math.max(0.001, resistance), componentId: component.id, kind,
    });
  };

  components.forEach((component) => {
    switch (component.kind) {
      case 'battery':
        sources.push({
          plus: root(component.id, 'positive'), minus: root(component.id, 'negative'),
          voltage: component.voltage ?? 6, componentId: component.id,
        });
        break;
      case 'switch':
        addResistor(component, 'left', 'right', component.closed === false ? 1e9 : 0.01);
        break;
      case 'bulb':
      case 'resistor':
        addResistor(component, 'left', 'right', component.resistance ?? 10);
        break;
      case 'rheostat': {
        const maximum = component.maxResistance ?? 20;
        const position = Math.min(1, Math.max(0, component.position ?? 0.5));
        addResistor(component, 'a', 'c', maximum * position, 'rheostat');
        addResistor(component, 'c', 'b', maximum * (1 - position), 'rheostat');
        break;
      }
      case 'ammeter':
        addResistor(component, 'positive', 'negative', 0.01, 'ammeter');
        break;
      case 'voltmeter':
        addResistor(component, 'positive', 'negative', 1e6, 'voltmeter');
        break;
    }
  });

  const nodeCount = nodeIndex.size;
  const size = nodeCount + sources.length;
  const matrix = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const values = new Array<number>(size).fill(0);
  const index = (rootKey: string) => rootKey === ground ? -1 : nodeIndex.get(rootKey) ?? -1;

  // A tiny leakage conductance keeps disconnected sub-networks numerically stable.
  for (let i = 0; i < nodeCount; i++) matrix[i][i] += 1e-12;

  resistors.forEach((branch) => {
    const conductance = 1 / branch.resistance;
    const plus = index(branch.plus);
    const minus = index(branch.minus);
    if (plus >= 0) matrix[plus][plus] += conductance;
    if (minus >= 0) matrix[minus][minus] += conductance;
    if (plus >= 0 && minus >= 0) {
      matrix[plus][minus] -= conductance;
      matrix[minus][plus] -= conductance;
    }
  });

  sources.forEach((source, sourceIndex) => {
    const row = nodeCount + sourceIndex;
    const plus = index(source.plus);
    const minus = index(source.minus);
    if (plus >= 0) {
      matrix[plus][row] += 1;
      matrix[row][plus] += 1;
    }
    if (minus >= 0) {
      matrix[minus][row] -= 1;
      matrix[row][minus] -= 1;
    }
    values[row] = source.voltage;
  });

  const solution = solveLinear(matrix, values);
  if (!solution) return { ...emptyResult('error', '当前电路无法求解，请检查电源和接线'), readings };

  const voltageAt = (rootKey: string) => {
    const node = index(rootKey);
    return node < 0 ? 0 : solution[node];
  };

  resistors.forEach((branch) => {
    const difference = voltageAt(branch.plus) - voltageAt(branch.minus);
    const current = difference / branch.resistance;
    const reading = readings[branch.componentId];
    const power = Math.abs(difference * current);
    if (branch.kind === 'rheostat') {
      reading.power += power;
      if (Math.abs(current) >= Math.abs(reading.current)) {
        reading.current = Math.abs(current);
        reading.voltage = Math.abs(difference);
      }
    } else {
      reading.current = branch.kind === 'ammeter' ? current : Math.abs(current);
      reading.voltage = branch.kind === 'voltmeter' ? difference : Math.abs(difference);
      reading.power = power;
    }
  });

  const batteryCurrents = sources.map((source, sourceIndex) => {
    const current = solution[nodeCount + sourceIndex];
    const reading = readings[source.componentId];
    reading.current = Math.abs(current);
    reading.voltage = source.voltage;
    reading.power = Math.abs(current * source.voltage);
    return reading.current;
  });

  components.forEach((component) => {
    if (component.kind !== 'ammeter' && component.kind !== 'voltmeter') return;
    const range = component.range ?? CATALOG[component.kind].width;
    const measured = component.kind === 'ammeter'
      ? Math.abs(readings[component.id].current)
      : Math.abs(readings[component.id].voltage);
    readings[component.id].overRange = measured > range * 1.001;
  });

  const totalCurrent = Math.max(...batteryCurrents, 0);
  const totalPower = batteries.reduce((sum, battery) => sum + readings[battery.id].power, 0);
  const equivalentResistance = totalCurrent > 1e-9 ? totalPower / (totalCurrent ** 2) : 0;
  const base = { readings, totalCurrent, totalPower, equivalentResistance };

  if (batteryCurrents.some((current) => current > 50)) {
    return { ...base, status: 'short', message: '电流过大，请立即断开开关并检查电源是否短路' };
  }
  if (batteryCurrents.some((current) => current > 3) || components.some((component) =>
    component.kind === 'bulb' && readings[component.id].power > 2,
  )) {
    return { ...base, status: 'overload', message: '器材已过载，请降低电压或增大电路电阻' };
  }
  if (totalCurrent < 1e-6) {
    const hasOpenSwitch = components.some((component) => component.kind === 'switch' && component.closed === false);
    return {
      ...base,
      status: 'open',
      message: hasOpenSwitch ? '开关已断开，电路中无电流' : '电路未形成闭合回路，请检查接线',
    };
  }
  return { ...base, status: 'closed', message: '回路已闭合，所有测量数据实时更新' };
}
