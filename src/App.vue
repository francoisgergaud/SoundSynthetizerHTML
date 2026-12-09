<script setup lang="ts">
  import { ref, computed, type ComputedRef, useTemplateRef } from "vue"
  import SequencerComponent from "./sequencer/sequencer.vue"
  import { SynthBaseNode, type SynthBaseNodeInput, type SynthBaseNodeOutput } from "./synth-modules/synthNodes"
  import { Graph } from "./graph"
  import { Sequencer, Track } from "./sequencer/sequencer"
  import { exportRackStore, importRackStore } from './synth-modules/rack-store.js'
  import Racks from "./synth-modules/racks.vue"

  const audioContext = new AudioContext()

  const source = ref<{node: SynthBaseNode, outputName: string} | null>(null)
  const destination = ref<{node: SynthBaseNode, inputName: string} | null>(null)
  const graph = ref<Graph>(new Graph(audioContext))
  // add only one sequencer node with the "sequencer" name. Sequencer node is not available for adding in the racks, 
  // it is always present in the graph and can be used to control other nodes.
  const sequencerNode = graph.value.addNode("sequencer", "sequencer", null)
  const sequencer = ref<Sequencer>(sequencerNode as Sequencer)
  const requestLinkInputModal = useTemplateRef('requestLinkInputModal')
  const requestLinkInputNode = ref<{inputName: string, node: SynthBaseNode, input: SynthBaseNodeInput} | null>(null)
  const requestLinkOutputModal = useTemplateRef('requestLinkOutputModal')
  const requestLinkOutputNode = ref<{outputName: string, node: SynthBaseNode, output: SynthBaseNodeOutput} | null>(null)

  function linkNodes() {
    Graph.linkNodes(source.value!.node, source.value!.outputName, destination.value!.node, destination.value!.inputName)
  }

  function exportApp() {
    const dataToExport = {
      "nodes" : graph.value.export(),
      "uiData" : exportRackStore()
    }
    const fileName = "synthModules.json"
    const jsonContent = JSON.stringify(dataToExport)
    const blob = new Blob([jsonContent], {type: 'application/json'});
    if((window.navigator as any).msSaveOrOpenBlob) {
        (window.navigator as any).msSaveBlob(blob, fileName);
    }
    else{
        const elem = window.document.createElement('a');
        elem.href = window.URL.createObjectURL(blob);
        elem.download = fileName;
        document.body.appendChild(elem);
        elem.click();
        document.body.removeChild(elem);
    }
  }

  function importApp(event: Event){
    if ((event.target as HTMLInputElement).files && (event.target as HTMLInputElement).files!.length) {
      const file = (event.target as HTMLInputElement).files?.item(0)
      if (file) {
        let reader = new FileReader();
        reader.onload = function (event) {
          const fileContent = JSON.parse(event.target!.result! as string); //UTF-8 content should be automatically decoded as string by browser (no array-buffer)
          //console.debug(`load content ${fileContent}`)
          graph.value.import(fileContent["nodes"])
          // a bit of a hack to get the sequencer node from the graph and set it in the sequencer ref. This is needed because the sequencer node is not added to the graph through the racks, but directly in the graph.
          sequencer.value = graph.value.nodes["sequencer"]!.node as Sequencer
          importRackStore(fileContent["uiData"], graph.value)
        }
        reader.onerror = function (event) {
          document.getElementById("fileUpload")!.innerHTML = "error reading file";
        }
        reader.readAsText(file, "UTF-8");
      }
    }
  }

  function addTrack(track: Track) {
    // adding a track into a sequencer is not caught by any proxy, so we update the graph' s sequencer with the
    // same sequencer to the proxy around graph is triggered and the list of outputs is updated. This is a bit stupid, 
    // but I don't know how to do it better.
    graph.value.nodes["sequencer"]!.node = sequencer.value
  }

  const allInputs: ComputedRef<{synthNodeName: string, inputs: {node: SynthBaseNode, inputName: string, input: SynthBaseNodeInput}[] }[]> = computed( () =>{
    return graph.value.getAllInputs()
  })

  const allOutputs: ComputedRef<{synthNodeName: string, outputs: {node: SynthBaseNode, outputName: string, output: SynthBaseNodeOutput}[] }[]> = computed( () => {
    return graph.value.getAllOutputs()
  })

  function requestLinkInput(inputName: string, node: SynthBaseNode) {
    console.log('request-link-input', inputName, node)
    requestLinkInputNode.value = {inputName: inputName, node: node, input: node.getInputs()[inputName]!}
    requestLinkInputModal.value!.showModal()
  }

  function requestLinkOutput(outputName: string, node: SynthBaseNode) {
    console.log('request-link-output', outputName, node)
    requestLinkOutputNode.value = {outputName: outputName, node: node, output: node.getOutputs()[outputName]!}
    requestLinkOutputModal.value!.showModal()
  }

</script>


<template>
  <header>
    <ul class="nav">
        <li class="navlink">
          <label for="fileUpload" class="custom-file-upload">Import</label>
          <input type="file" id="fileUpload" accept="application/json" @change="(event) => importApp(event)"></input>
        </li>
        <li class="navlink">
          <a id="export" @click="(event) => exportApp()">Export</a>
        </li>
    </ul>
  </header>

  <div class="sequencerWrapper">
    <label class="header">
        sequencer
    </label>
    <SequencerComponent :sequencer="sequencer" @create-track="(track: Track) => addTrack(track)"/>
  </div>  

  <Racks :graph="graph" @request-link-input="requestLinkInput" @request-link-output="requestLinkOutput"></Racks>
 
  <dialog ref="requestLinkInputModal">
    <button type="submit" class="close-button" @click="requestLinkInputModal?.close()">&#x2715;</button>
    <div>Linking Input {{ requestLinkInputNode?.node.name }}:{{ requestLinkInputNode?.inputName}}</div>
    <select id="source" v-model="source">
      <optgroup v-for="synthNode in allOutputs" :label="synthNode.synthNodeName" v-show="synthNode.outputs.length > 0">
        <option v-for="(output) in synthNode.outputs" :value="output" :disabled="output.output.type !== requestLinkInputNode?.input?.type">
          {{ output.outputName }}
        </option>
      </optgroup>
    </select>
    <button @click="(event) => Graph.linkNodes(source!.node, source!.outputName, requestLinkInputNode!.node, requestLinkInputNode!.inputName)">Connect nodes</button>
  </dialog>

  <dialog ref="requestLinkOutputModal">
    <button type="submit" class="close-button" @click="requestLinkOutputModal?.close()">&#x2715;</button>
    <div>Linking Output {{ requestLinkOutputNode?.node.name }}:{{ requestLinkOutputNode?.outputName}}</div>
    <select id="destination" v-model="destination">
      <optgroup v-for="synthNode in allInputs" :label="synthNode.synthNodeName" v-show="synthNode.inputs.length > 0">
        <option v-for="(input) in synthNode.inputs" :value="input" :disabled="input.input.type !== requestLinkOutputNode?.output?.type">
          {{ input.inputName }}
        </option>
      </optgroup>
    </select>
    <button @click="(event) => Graph.linkNodes(requestLinkOutputNode!.node, requestLinkOutputNode!.outputName, destination!.node, destination!.inputName)">Connect nodes</button>
  </dialog>

</template>
