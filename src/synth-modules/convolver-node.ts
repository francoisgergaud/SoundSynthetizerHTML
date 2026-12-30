import { AudioNodeInput, AudioNodeOutput, SynthBaseNode, type NodeBaseConfig, type SynthBaseNodeInput, type SynthBaseNodeOutput } from "./synthNodes"

export type ConvolverConfig = {
    duration: number;
    decay: number;
    reverse: boolean;
} & NodeBaseConfig;

export class Convolver extends SynthBaseNode {

    convolverNode: ConvolverNode
    duration: number
    decay: number
    reverse: boolean

    constructor(name: string, audioContext: AudioContext, config : {[parameterName: string]: any}  | null) {
        super(name, audioContext)
        this.convolverNode = audioContext.createConvolver();
        this.duration = config?.duration ?? 1;
        this.decay = config?.decay ?? 2.0;
        this.reverse = config?.reverse ?? false;
        this.convolverNode.buffer = this._impulseResponse(this.duration, this.decay, this.reverse);
    }

    getInputs(): { [inputName: string]: SynthBaseNodeInput } {
        return {
            "in": new AudioNodeInput(this.convolverNode, "in")
        }
    }
    getOutputs(): { [outputName: string]: SynthBaseNodeOutput } {
        return {
            "out": new AudioNodeOutput(this.convolverNode, "out", 0)
        }
    }
    exportNodeData(): NodeBaseConfig {
        return super.baseExportNodeData()
    }

    getDuration(): number {
        return this.duration
    }

    getDecay(): number {
        return this.decay
    }

    getReverse(): boolean {
        return this.reverse
    }

    setDuration(duration: number) {
        this.duration = duration
        this.convolverNode.buffer = this._impulseResponse(duration, this.decay, this.reverse)
    }

    setDecay(decay: number) {
        this.decay = decay
        this.convolverNode.buffer = this._impulseResponse(this.duration, decay, this.reverse)
    }

    setReverse(reverse: boolean) {
        this.reverse = reverse
        this.convolverNode.buffer = this._impulseResponse(this.duration, this.decay, reverse)
    }

    // from https://stackoverflow.com/questions/22525934/connecting-convolvernode-to-an-oscillatornode-with-the-web-audio-the-simple-wa
    // convolver is done by setting the impulse response in the convolver-node buffer.
    _impulseResponse( duration: number, decay: number = 2.0, reverse: boolean): AudioBuffer {
        var sampleRate = this.audioContext.sampleRate;
        var length = sampleRate * duration;
        var impulse = this.audioContext.createBuffer(2, length, sampleRate);
        for (let channel = 0; channel < 2; channel++) {
            const channelData = impulse.getChannelData(channel);
            for (var i = 0; i < length; i++){
                // White noise between -1 and 1
                const noise = Math.random() * 2 - 1;
                // Exponential decay envelope
                var n = reverse ? length - i : i;
                const envelope = Math.pow(1 - n / length, decay);
                channelData[i] = noise * envelope;
            }
        }
        return impulse;
    }

}