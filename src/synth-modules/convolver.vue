<script setup lang="ts">
    import { ref } from 'vue'
    import BaseNodeComponent from './base-node-component.vue';
    import type { Convolver } from './convolver-node.ts';

    const props = defineProps<{
        id: string,
        node: Convolver,
    }>()

    let durationParameter = ref<string>(props.node.getDuration().toString())
    let decayParameter = ref<string>(props.node.getDecay().toString())
    let reverseParameter = ref<boolean>(props.node.getReverse())


    function changeDuration(value: string) {
        durationParameter.value = value
        props.node.setDuration(+durationParameter.value)
    }

    function changeDecay(value: string) {
        decayParameter.value = value
        props.node.setDecay(+decayParameter.value)
    }

    function changeReverse(value: boolean) {
        reverseParameter.value = value
        props.node.setReverse(reverseParameter.value)
    }

</script>

<template>
    <BaseNodeComponent :node="props.node">
        <div class="synth-node-control-group">
            <label :for="`${props.id}-duration`">Duration (seconds): </label>
            <input type="range" :id="`${props.id}-duration`" min="0" :max="2" :value="durationParameter" step="0.1" @input="(event) => changeDuration((event.currentTarget as HTMLInputElement).value)">
            <span :id="`${props.id}-durationValue`">{{durationParameter}}</span>
        </div>
        <div class="synth-node-control-group">
            <label :for="`${props.id}-decay`">Decay (seconds): </label>
            <input type="range" :id="`${props.id}-decay`" min="0" :max="2" :value="decayParameter" step="0.1" @input="(event) => changeDecay((event.currentTarget as HTMLInputElement).value)">
            <span :id="`${props.id}-decayValue`">{{decayParameter}}</span>
        </div>
        <div class="synth-node-control-group">
            <label :for="`${props.id}-reverse`">Reverse: </label>
            <input type="checkbox" :id="`${props.id}-reverse`" :checked="reverseParameter" @input="(event) => changeReverse((event.currentTarget as HTMLInputElement).checked)">
        </div>
    </BaseNodeComponent>
</template>