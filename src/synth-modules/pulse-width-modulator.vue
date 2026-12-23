<script setup lang="ts">
    import { ref } from 'vue'
    import BaseNodeComponent from './base-node-component.vue';
    import type { PulseWidthModulator } from './pulse-width-modulator-node.ts';

    const props = defineProps<{
        id: string,
        node: PulseWidthModulator,
    }>()

    let pulseWidthParameter = ref<string>(props.node.getPulseWidth().toString())


    function changePulseWidth(value: string) {
        pulseWidthParameter.value = value
        props.node.setPulseWidth(+pulseWidthParameter.value)
    }

</script>

<template>
    <BaseNodeComponent :node="props.node">
        <div class="synth-node-control-group">
            <label :for="`${props.id}-pulse-width`">Pulse Width: </label>
            <input type="range" :id="`${props.id}-pulse-width`" min="0" max="1" step="0.01" :value="pulseWidthParameter" @input="(event) => changePulseWidth((event.currentTarget as HTMLInputElement).value)">
            <span :id="`${props.id}-pulseWidthValue`">{{pulseWidthParameter}}</span>
        </div>
    </BaseNodeComponent>
</template>