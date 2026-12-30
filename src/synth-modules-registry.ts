import CarrierOscillatorComponent from "./synth-modules/carrier-oscillator.vue"
import OperatorOscillatorComponent from "./synth-modules/operator-oscillator.vue"
import DelayComponent from "./synth-modules/delay.vue"
import FilterComponent from "./synth-modules/filter.vue"
import AnalyzerComponent from "./synth-modules/analyzer.vue"
import ADSRComponent from "./synth-modules/adsr.vue"
import PulseWidthModulatorComponent from "./synth-modules/pulse-width-modulator.vue"
import ConvolverComponent from "./synth-modules/convolver.vue"
import type { Component } from "vue"
import { SynthBaseNode, type NodeBaseConfig } from "./synth-modules/synthNodes.ts"
import { OperatorOscillator, type OperatorOscillatorConfig } from './synth-modules/operator-oscillator-node.ts';
import { CarrierOscillator, type CarrierOscillatorConfig } from './synth-modules/carrier-oscillator-node.ts';
import { Delay, type DelayConfig } from './synth-modules/delay-node.ts';
import { Filter, type FilterConfig } from './synth-modules/filter-node.ts';
import { Analyzer } from './synth-modules/analyzer-node.ts';
import { ADSR, type ADSRConfig } from './synth-modules/adsr-node.ts';
import { PulseWidthModulator, type PulseWidthModulatorConfig } from './synth-modules/pulse-width-modulator-node.ts'
import { Convolver, type ConvolverConfig } from "./synth-modules/convolver-node.ts"


export const REGISTRY: { [key: string]: { component: Component, factory: (name: string, audioContext: AudioContext, config: NodeBaseConfig | null) => SynthBaseNode, label: string } } = {
    "carrier-oscillator": {
        "component": CarrierOscillatorComponent,
        "factory": (name: string, audioContext: AudioContext, nodeConfiguration: NodeBaseConfig | null) => new CarrierOscillator(name, audioContext, nodeConfiguration as CarrierOscillatorConfig | null),
        "label": "Carrier Oscillator"
    },
    "operator-oscillator": {
        "component": OperatorOscillatorComponent,
        "factory": (name: string, audioContext: AudioContext, nodeConfiguration: NodeBaseConfig | null) => new OperatorOscillator(name, audioContext, nodeConfiguration as OperatorOscillatorConfig | null),
        "label": "Operator Oscillator"
    },
    "delay": {
        "component": DelayComponent,
        "factory": (name: string, audioContext: AudioContext, nodeConfiguration: NodeBaseConfig | null) => new Delay(name, audioContext, nodeConfiguration as DelayConfig | null),
        "label": "Delay"
    },
    "filter": {
        "component": FilterComponent,
        "factory": (name: string, audioContext: AudioContext, nodeConfiguration: NodeBaseConfig | null) => new Filter(name, audioContext, nodeConfiguration as FilterConfig | null),
        "label": "Filter"
    },
    "analyzer": {
        "component": AnalyzerComponent,
        "factory": (name: string, audioContext: AudioContext, nodeConfiguration: NodeBaseConfig | null) => new Analyzer(name, audioContext, nodeConfiguration),
        "label": "Analyzer"
    },
    "adsr": {
        "component": ADSRComponent,
        "factory": (name: string, audioContext: AudioContext, nodeConfiguration: NodeBaseConfig | null) => new ADSR(name, audioContext, nodeConfiguration as ADSRConfig | null),
        "label": "ADSR"
    },
    "pulse-width-modulator": {
        "component": PulseWidthModulatorComponent,
        "factory": (name: string, audioContext: AudioContext, nodeConfiguration: NodeBaseConfig | null) => new PulseWidthModulator(name, audioContext, nodeConfiguration as PulseWidthModulatorConfig | null),
        "label": "Pulse Width Modulator"
    },
    "convolver": {
        "component": ConvolverComponent,
        "factory": (name: string, audioContext: AudioContext, nodeConfiguration: NodeBaseConfig | null) => new Convolver(name, audioContext, nodeConfiguration as ConvolverConfig | null),
        "label": "Convolver"
    }
}
