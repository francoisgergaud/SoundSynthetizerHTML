<script setup lang="ts">
    import { computed } from 'vue';
    import { SynthBaseNode } from './synthNodes'
    import { Graph } from '@/graph';

    const props = defineProps<{
        node: SynthBaseNode,
    }>()

    const emit = defineEmits(['requestLinkInput', 'requestLinkOutput'])

    const getLinkedInputs = computed<{inputName: string; sources: {sourceNodeOutputName: string; label:string; sourceNode: SynthBaseNode;}[]}[]>(
        () => {
            const sourcesByInput: {[inputName:string]: [{sourceNodeOutputName: string; label:string; sourceNode: SynthBaseNode; }]} = {}
            props.node.linkedInputs.forEach(
                (inputSourceNodeNames, inputName) => inputSourceNodeNames.forEach(
                    (sourceNodeOutputNames, sourceNodeName) => sourceNodeOutputNames.forEach(
                        (sourceNode, sourceNodeOutputName) => {
                            const inputToAdd = {
                                label:`${sourceNodeName}:${sourceNodeOutputName} => ${inputName}`,
                                inputName: inputName,
                                sourceNode: sourceNode,
                                sourceNodeOutputName: sourceNodeOutputName
                            }
                            if (!sourcesByInput[inputName]) {
                                sourcesByInput[inputName] = [inputToAdd];
                            }
                            else {
                                sourcesByInput[inputName].push(inputToAdd);
                            }
                        }
                    )
                )
            )
            //sort the result by inputName so that they are always in the same order
            const sortedResult: {inputName: string; sources: {sourceNodeOutputName: string; label:string; sourceNode: SynthBaseNode;}[]}[] = []
            Object.keys(props.node.getInputs()).sort().forEach(
                (inputName) => {
                    let sources:{sourceNodeOutputName: string; label:string; sourceNode: SynthBaseNode;}[] = [];
                    if (sourcesByInput[inputName] != null) {
                        sources = sourcesByInput[inputName]!
                        //sort the sources for each input by the sourceNodeOutputName so that they are always in the same order
                        sources.sort((sourceA, sourceB) => sourceA.sourceNodeOutputName.localeCompare(sourceB.sourceNodeOutputName))
                    }
                    sortedResult.push({inputName: inputName, sources: sources});
                }
            );
            return sortedResult;
        }
    )

    const getLinkedOutputs = computed<{outputName: string; destinations: {destinationNodeInputName: string; label:string; destinationNode: SynthBaseNode; }[]}[]>(
        () => {
            const destinationsByOutput: {[outputName:string]: [{destinationNodeInputName: string; label:string; destinationNode: SynthBaseNode; }]} = {}
            props.node.linkedOutputs.forEach(
                (destinationNodeNames, outputName) => destinationNodeNames.forEach(
                    (destinationNodeInputNames, destinationNodeName) => destinationNodeInputNames.forEach(
                        (destinationNode, destinationNodeInputName) => {
                            const outputToAdd = {
                                label:`${destinationNodeName}:${destinationNodeInputName} => ${outputName}`,
                                outputName: outputName,
                                destinationNode: destinationNode,
                                destinationNodeInputName: destinationNodeInputName
                            }
                            if (!destinationsByOutput[outputName]) {
                                destinationsByOutput[outputName] = [outputToAdd];
                            }
                            else {
                                destinationsByOutput[outputName].push(outputToAdd);
                            }
                        }
                    )
                )
            )
            //sort the result by outputName so that they are always in the same order
            const sortedResult: {outputName: string; destinations: {destinationNodeInputName: string; label:string; destinationNode: SynthBaseNode; }[]}[] = []
            Object.keys(props.node.getOutputs()).sort().forEach(
                (outputName) => {
                    let destinations: {destinationNodeInputName: string; label:string; destinationNode: SynthBaseNode; }[] = [];
                    if (destinationsByOutput[outputName] != null) {
                        destinations = destinationsByOutput[outputName]!
                        //sort the destinations for each output by the destinationNodeInputName so that they are always in the same order
                        destinations.sort((destA, destB) => destA.destinationNodeInputName.localeCompare(destB.destinationNodeInputName))
                    }
                    sortedResult.push({outputName: outputName, destinations: destinations});
                }
            );
            return sortedResult;
        }
    )

    function removeLinkedInput(inputName: string, sourceNode: SynthBaseNode, sourceNodeDestinationName:string) {
        Graph.unlinkNode(sourceNode, sourceNodeDestinationName, props.node, inputName)
    }

    function removeLinkedOutput(outputName: string, destinationNode: SynthBaseNode, destinationNodeOutputName:string) {
        Graph.unlinkNode(props.node, outputName, destinationNode, destinationNodeOutputName)
    }

    function requestlinkInput(inputName: string) {
        emit('requestLinkInput', inputName, props.node)
    }

    function requestLinkOutput(outputName: string) {
        emit('requestLinkOutput', outputName, props.node)
    }

</script>

<template>
    <div class="synth-node">
        <div class="synth-node-controls" >
            <slot/>
        </div>
        <div class="synth-node-inputs">
            <label class="header">
                inputs
            </label>
            <ul>
                <li v-for="linkedInput in getLinkedInputs" class="inputGroup">
                    <div class="inputName">
                        {{ linkedInput.inputName }}
                        <button @click="(event) => requestlinkInput(linkedInput.inputName)">&#43;</button>
                    </div>
                    <ul>
                        <li v-for="source in linkedInput.sources" class="connectedNode">
                            <button @click="(event) => removeLinkedInput(linkedInput.inputName, source.sourceNode, source.sourceNodeOutputName)">&#x2717;</button>
                            <span>{{ source.sourceNode.name }}:{{source.sourceNodeOutputName}}</span>
                        </li>
                    </ul>
                </li>
            </ul>
        </div>
        <div class="synth-node-outputs">
            <label class="header">
                outputs
            </label>
            <ul>
                <li v-for="linkedOutput in getLinkedOutputs" class="outputGroup">
                    <div class="outputName">
                        {{ linkedOutput.outputName }}
                        <button @click="(event) => requestLinkOutput(linkedOutput.outputName)">&#43;</button>
                    </div>
                    <ul>
                        <li v-for="destination in linkedOutput.destinations" class="connectedNode">
                            <button @click="(event) => removeLinkedOutput(linkedOutput.outputName, destination.destinationNode, destination.destinationNodeInputName)">&#x2717;</button>
                            <span>{{ destination.destinationNode.name }}:{{destination.destinationNodeInputName}}</span>
                        </li>
                    </ul>
                </li>
            </ul>
        </div>
    </div>
</template>