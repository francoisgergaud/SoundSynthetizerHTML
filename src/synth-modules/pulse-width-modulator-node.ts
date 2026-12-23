import { AudioNodeInput, AudioNodeOutput, SynthBaseNode, type NodeBaseConfig, type SynthBaseNodeInput, type SynthBaseNodeOutput } from "./synthNodes"

export type PulseWidthModulatorConfig = {
    width: number;
} & NodeBaseConfig;

export class PulseWidthModulator extends SynthBaseNode{
    
    oscillator: OscillatorNode
    pwmShapper: WaveShaperNode
    gain: GainNode
    pulseWidth: number
    //waveShaperCurve: Float32Array<ArrayBuffer> = new Float32Array(100)

    constructor(name: string, audioContext: AudioContext, config : PulseWidthModulatorConfig | null) {
        super(name, audioContext)
        this.gain = audioContext.createGain()
        this.gain.gain.value = 1;
        this.oscillator = audioContext.createOscillator()
        this.oscillator.frequency.value = 0
        this.pwmShapper = audioContext.createWaveShaper()
        this.pwmShapper.curve = new Float32Array(100)
        this.pulseWidth = config ? config.width : 0.5
        this.setPulseWidth(this.pulseWidth)
        this.oscillator.type = "sawtooth"
        this.oscillator.connect(this.pwmShapper)
        this.pwmShapper.connect(this.gain)
        this.oscillator.start()
    }

    getFrequency(): number {
        return this.oscillator.frequency.value
    }

    setFrequency(value: number) {
        this.oscillator.frequency.value = value
    }

    getPulseWidth(): number {
        return this.pulseWidth
    }

    setPulseWidth(value: number) {
        this.pulseWidth = value
        const valueRatioResolution = value * 100
        const waveShaperCurve = new Float32Array(100)
        if (this.pwmShapper.curve) {
            for (let i = 0; i < this.pwmShapper.curve.length; i++) {
                waveShaperCurve[i] = (i < valueRatioResolution) ? -1 : 1
            }
            this.pwmShapper.curve = waveShaperCurve
        }
    }

    getInputs() : {[inputName:string]: SynthBaseNodeInput} {
        const result: {[inputName:string]: SynthBaseNodeInput} = {
            "frequency": new AudioNodeInput(this.oscillator.frequency, "frequency"),
            "gain": new AudioNodeInput(this.gain.gain, "gain")
        }
        return result
    }

    getOutputs(): { [outputName: string]: SynthBaseNodeOutput} {
        return {
            "output": new AudioNodeOutput(this.gain, "output", 0)
        }
    }


    exportNodeData(): PulseWidthModulatorConfig {
        return {
            ...super.baseExportNodeData(),
            width: this.getPulseWidth()
        }
    }
}