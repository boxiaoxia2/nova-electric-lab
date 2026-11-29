import { describe, expect, it } from 'vitest';
import { createComponent } from './catalog';
import { solveCircuit } from './solver';
import type { CircuitComponent, ExperimentState, TerminalRef } from './types';

const ref = (componentId: string, terminalId: string): TerminalRef => ({ componentId, terminalId });
const state = (components: CircuitComponent[], pairs: [TerminalRef, TerminalRef][]): ExperimentState => ({
  components,
  wires: pairs.map(([from, to], index) => ({ id: `w${index}`, from, to, color: 'red' })),
});

describe('直流电路求解器', () => {
  it('计算串联电路的电流和功率', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const resistor = createComponent('resistor', 0, 0, 'r');
    resistor.resistance = 12;
    const result = solveCircuit(state([battery, resistor], [
      [ref('b', 'positive'), ref('r', 'left')],
      [ref('r', 'right'), ref('b', 'negative')],
    ]));
    expect(result.status).toBe('closed');
    expect(result.totalCurrent).toBeCloseTo(0.5, 5);
    expect(result.readings.r.voltage).toBeCloseTo(6, 5);
    expect(result.readings.r.power).toBeCloseTo(3, 5);
  });

  it('计算两个电阻的并联电路', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const first = createComponent('resistor', 0, 0, 'r1');
    const second = createComponent('resistor', 0, 0, 'r2');
    first.resistance = 12;
    second.resistance = 6;
    const result = solveCircuit(state([battery, first, second], [
      [ref('b', 'positive'), ref('r1', 'left')], [ref('r1', 'right'), ref('b', 'negative')],
      [ref('b', 'positive'), ref('r2', 'left')], [ref('r2', 'right'), ref('b', 'negative')],
    ]));
    expect(result.totalCurrent).toBeCloseTo(1.5, 5);
    expect(result.readings.r1.current).toBeCloseTo(0.5, 5);
    expect(result.readings.r2.current).toBeCloseTo(1, 5);
  });

  it('识别断开的开关', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const toggle = createComponent('switch', 0, 0, 's');
    const resistor = createComponent('resistor', 0, 0, 'r');
    toggle.closed = false;
    const result = solveCircuit(state([battery, toggle, resistor], [
      [ref('b', 'positive'), ref('s', 'left')], [ref('s', 'right'), ref('r', 'left')],
      [ref('r', 'right'), ref('b', 'negative')],
    ]));
    expect(result.status).toBe('open');
    expect(result.totalCurrent).toBeLessThan(1e-6);
  });

  it('读取串联电流表和并联电压表', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const resistor = createComponent('resistor', 0, 0, 'r');
    const ammeter = createComponent('ammeter', 0, 0, 'a');
    const voltmeter = createComponent('voltmeter', 0, 0, 'v');
    resistor.resistance = 12;
    const result = solveCircuit(state([battery, resistor, ammeter, voltmeter], [
      [ref('b', 'positive'), ref('a', 'positive')], [ref('a', 'negative'), ref('r', 'left')],
      [ref('r', 'right'), ref('b', 'negative')], [ref('v', 'positive'), ref('r', 'left')],
      [ref('v', 'negative'), ref('r', 'right')],
    ]));
    expect(result.readings.a.current).toBeCloseTo(0.5, 3);
    expect(result.readings.v.voltage).toBeCloseTo(5.995, 3);
  });

  it('按滑片位置计算滑动变阻器有效阻值', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const rheostat = createComponent('rheostat', 0, 0, 'r');
    rheostat.maxResistance = 40;
    rheostat.position = 0.25;
    const result = solveCircuit(state([battery, rheostat], [
      [ref('b', 'positive'), ref('r', 'a')], [ref('r', 'c'), ref('b', 'negative')],
    ]));
    expect(result.totalCurrent).toBeCloseTo(0.6, 4);
    expect(result.readings.r.voltage).toBeCloseTo(6, 4);
  });

  it('检测电源短路', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const toggle = createComponent('switch', 0, 0, 's');
    const result = solveCircuit(state([battery, toggle], [
      [ref('b', 'positive'), ref('s', 'left')], [ref('s', 'right'), ref('b', 'negative')],
    ]));
    expect(result.status).toBe('short');
  });

  it('电池组与电阻箱组成回路', () => {
    const pack = createComponent('batteryPack', 0, 0, 'p');
    const box = createComponent('resistanceBox', 0, 0, 'r');
    box.resistance = 30;
    const result = solveCircuit(state([pack, box], [
      [ref('p', 'positive'), ref('r', 'left')], [ref('r', 'right'), ref('p', 'negative')],
    ]));
    expect(result.readings.r.current).toBeCloseTo(0.1, 5);
    expect(result.readings.p.voltage).toBeCloseTo(3, 5);
  });

  it('熔断的保险丝使电路断开', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const fuse = createComponent('fuse', 0, 0, 'f');
    const resistor = createComponent('resistor', 0, 0, 'r');
    fuse.blown = true;
    const result = solveCircuit(state([battery, fuse, resistor], [
      [ref('b', 'positive'), ref('f', 'left')], [ref('f', 'right'), ref('r', 'left')],
      [ref('r', 'right'), ref('b', 'negative')],
    ]));
    expect(result.status).toBe('open');
    expect(result.totalCurrent).toBeLessThan(1e-6);
  });

  it('发光二极管正向导通并产生读数', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const resistor = createComponent('resistor', 0, 0, 'r');
    const led = createComponent('led', 0, 0, 'd');
    battery.voltage = 3;
    resistor.resistance = 10;
    const result = solveCircuit(state([battery, resistor, led], [
      [ref('b', 'positive'), ref('r', 'left')], [ref('r', 'right'), ref('d', 'positive')],
      [ref('d', 'negative'), ref('b', 'negative')],
    ]));
    expect(result.readings.d.current).toBeGreaterThan(0.01);
    expect(result.readings.d.current).toBeCloseTo((3 - 1.9) / 35, 2);
  });

  it('发光二极管反向接入时相当于断路', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const resistor = createComponent('resistor', 0, 0, 'r');
    const led = createComponent('led', 0, 0, 'd');
    battery.voltage = 3;
    resistor.resistance = 10;
    const result = solveCircuit(state([battery, resistor, led], [
      [ref('b', 'positive'), ref('r', 'left')], [ref('r', 'right'), ref('d', 'negative')],
      [ref('d', 'positive'), ref('b', 'negative')],
    ]));
    expect(result.readings.d.current).toBeLessThan(1e-6);
    expect(result.status).toBe('open');
  });

  it('小电机按电阻计算工作电流', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    const motor = createComponent('motor', 0, 0, 'm');
    battery.voltage = 3;
    const result = solveCircuit(state([battery, motor], [
      [ref('b', 'positive'), ref('m', 'left')], [ref('m', 'right'), ref('b', 'negative')],
    ]));
    expect(result.readings.m.current).toBeCloseTo(0.2, 4);
  });

  it('铅笔芯与焦耳定律装置按电阻参与计算', () => {
    const battery = createComponent('battery', 0, 0, 'b');
    battery.voltage = 3;
    const lead = createComponent('pencilLead', 0, 0, 'p');
    lead.resistance = 10;
    const leadResult = solveCircuit(state([battery, lead], [
      [ref('b', 'positive'), ref('p', 'left')], [ref('p', 'right'), ref('b', 'negative')],
    ]));
    expect(leadResult.readings.p.current).toBeCloseTo(0.3, 4);

    const flask = createComponent('calorimeter', 0, 0, 'c');
    flask.resistance = 5;
    const flaskResult = solveCircuit(state([battery, flask], [
      [ref('b', 'positive'), ref('c', 'left')], [ref('c', 'right'), ref('b', 'negative')],
    ]));
    expect(flaskResult.readings.c.power).toBeCloseTo(1.8, 4);
  });
});
