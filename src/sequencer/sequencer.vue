<script setup lang="ts">
    import SequencerStepComponent from './sequencer-step.vue';
    import { computed, onMounted, ref, useTemplateRef, watch, type ComputedRef } from 'vue';
    import type { Sequencer, Track } from './sequencer';
    import { fillKeysFrequencyTable, keys } from './utils';
    import { Graph } from '@/graph';

    const props = defineProps<{
        sequencer: Sequencer
    }>()

    watch(
        () => props.sequencer, 
        (newSequencer, oldSequencer) => {
            tracks.value = new Array()
            if(newSequencer.getTracks()){
                for(const sequencerTrack of newSequencer.getTracks()){
                    tracks.value.push(createStateFromTrack(sequencerTrack))
                }
            }
        }
    )
    const emit = defineEmits(['selectTrack', 'createTrack'])

    const scrollableSequencerTracksWrapperHTMLElement = useTemplateRef('scrollableSequencerTracksWrapper')
    const sequencerTracksWrapperHTMLElement = useTemplateRef('sequencerTracksWrapper')
    const playingModal = useTemplateRef('playingModal')

    //while recording, which frequency has been played during the current step. If no key has been pressed, the value is 0.
    let recordingFrequency = 0
    //while recording, if a key has been released during the current step, we remember it so that the frequency pressed is not reset immediatly on
    // key realease, but only at the end of the step. If we set the frequency to 0 on key release, we may miss the fact that a key has been pressed 
    // and released "inside" the time of a step, and the step will be recorded as 0 instead of the frequency pressed. So we wait until the end of the step to reset the frequency to 0.
    let keyReleasedDuringStep: boolean = false

    let isPlaying = ref<boolean>(false)
    let isRecordingEnabled = ref<boolean>(false)
    let autoScroll = ref<boolean>(true)
    const isKeyboardPlaying = ref<boolean>(false)
    let newTrackName = ref<string>("")
    const selectedTrackIndex = ref<number | null>(null)
    const tracks = ref<{name:string, steps : (number|undefined)[]}[]>(new Array())

    //intiialize state tracks from sequencer in properties
    tracks.value = new Array()
    if(props.sequencer.getTracks()){
        for(const sequencerTrack of props.sequencer.getTracks()){
            tracks.value.push(createStateFromTrack(sequencerTrack))
        }
    }


    function createStateFromTrack(sequencerTrack: Track): {name:string, steps : (number|undefined)[]} {
        //transorm map of steps into a list
        const steps = new Array(props.sequencer.getNumberOfStep()).fill(undefined)
        for (const stepIndex in sequencerTrack.steps) {
            steps[stepIndex] = sequencerTrack.steps[stepIndex]
        }
        return {
            name: sequencerTrack.name,
            steps: steps
        }
    }

    let scrollerTimerId: number|null = null
    let recordingTimerId: number|null = null

    function start(){
        props.sequencer.start()
        isPlaying.value = true
        //width the wrapping box with the scroller
        let scrollableSequencerTrackWrapperWidth = parseInt(getComputedStyle(scrollableSequencerTracksWrapperHTMLElement.value!).getPropertyValue('width'));
        //width of the track box
        let sequencerTrackWrapperWidth = parseInt(getComputedStyle(sequencerTracksWrapperHTMLElement.value!).getPropertyValue('width'));
        //if the track need to be scrolled
        if(autoScroll.value == true && sequencerTrackWrapperWidth > scrollableSequencerTrackWrapperWidth){
            //create a time to autoscroll
            scrollerTimerId = setInterval(
                (startTime: number, trackDurationMs: number, displayableTotalRation: number, sequencerTrackWrapperWidth: number) => {
                    //total playing-time in ms
                    const elapsedTimeMs =  Date.now() - startTime
                    //current-loop's time
                    const currentIterationElapsedTimeMs = elapsedTimeMs % trackDurationMs
                    //ration of the current-loop time over the track-time
                    const currentRatio = currentIterationElapsedTimeMs/trackDurationMs
                    // lower and upper limit for scrolling: we start to scroll when the current ratio is in the second half of the scrollable box at the beginning of the track
                    // and stop to scroll when the ratio reach the second half of the scrollable box at the end of the track
                    const lowerLimitForScrolling = (displayableTotalRation/2)
                    const upperLimitForScrolling = 1 - lowerLimitForScrolling
                    // if the current ration is bellow the lower limit, scroll to 0
                    if(currentRatio < lowerLimitForScrolling){
                        scrollableSequencerTracksWrapperHTMLElement.value!.scrollLeft = 0
                    }
                    //if the ratio is between the lower and upper limits
                    else if(currentRatio > lowerLimitForScrolling && currentRatio < upperLimitForScrolling){
                        //get the current scroll-position by multiplying the current-ration by the track-box width
                        const currentPosition = (sequencerTrackWrapperWidth * currentRatio)-(lowerLimitForScrolling*sequencerTrackWrapperWidth)
                        //set the scroller to this position
                        scrollableSequencerTracksWrapperHTMLElement.value!.scrollLeft = currentPosition
                    }
                }, 
                50, 
                Date.now(), 
                props.sequencer.getTrackDurationSeconds()*1000, 
                scrollableSequencerTrackWrapperWidth/sequencerTrackWrapperWidth, 
                sequencerTrackWrapperWidth
            );
        }
    }

    function stop(){
        props.sequencer.stop()
        isPlaying.value = false
        if(scrollerTimerId) {
            clearInterval(scrollerTimerId)
            scrollerTimerId = null
            scrollableSequencerTracksWrapperHTMLElement.value!.scrollLeft = 0
        }
        //if recording is enabled and we stop playing, the recording stop<
        if(isRecordingEnabled.value === true){
           stopRecording()
        }
    }

    function enableRecording(){
        isRecordingEnabled.value = true
        startRecording()
    }

    function disableRecording(){
        isRecordingEnabled.value = false
        stopRecording()
    }

    function startRecording() {
        props.sequencer.start(true)
        recordingTimerId = setInterval(
            () => {
                const selectedTrackIndexValue = selectedTrackIndex.value!
                console.debug(`recording: setting track ${selectedTrackIndexValue} step ${props.sequencer.getCurrentStep()} value ${recordingFrequency}`)
                if(selectedTrackIndexValue != null){
                    setTrackStepValue(selectedTrackIndexValue, props.sequencer.getCurrentStep(), recordingFrequency)
                    if(keyReleasedDuringStep){
                        recordingFrequency = 0  
                    }
                }
            },
            props.sequencer.getStepDurationTimeSeconds() * 1000
        )
    }

    function stopRecording() {
        props.sequencer.stop()
        clearInterval(recordingTimerId!)
        recordingTimerId = null
    }

    function addTrack(){
        const newTrack = props.sequencer.addTrack(newTrackName.value, null)
        tracks.value.push(createStateFromTrack(newTrack))
        emit('createTrack', newTrack)
    }

    function changeSelectedTrack(trackIndex: number) {
        selectedTrackIndex.value = trackIndex
        emit('selectTrack', trackIndex)
    }

    function setTrackStepValue(trackIndex: number, stepNumber: number, stepValue: number | undefined){
        console.info(`setting track ${trackIndex} step ${stepNumber} value ${stepValue}`)
        //set value in sequencer
        props.sequencer.getTracks()[trackIndex]!.setStepValue(stepNumber, stepValue)
        // set the reactive property
        tracks.value[trackIndex]!.steps.splice(stepNumber, 1, stepValue)
        //FIXME: trigger the refresh of the reactive property by creating a new array with the same values
        //tracks.value = [...tracks.value]
    }

    const frequencyByKey = fillKeysFrequencyTable()

    function manageKeyDown(event : KeyboardEvent) {
        if (event.repeat) { return }
        let currentKeyPosition = null
        const currentOctave = 4
        switch(event.key) {
            case 'a': currentKeyPosition = 0; break;
            case 'w': currentKeyPosition = 1; break;
            case 's': currentKeyPosition = 2; break;
            case 'e': currentKeyPosition = 3; break;
            case 'd': currentKeyPosition = 4; break;
            case 'f': currentKeyPosition = 5; break;
            case 't': currentKeyPosition = 6; break;
            case 'g': currentKeyPosition = 7; break;
            case 'y': currentKeyPosition = 8; break;
            case 'h': currentKeyPosition = 9; break;
            case 'u': currentKeyPosition = 10; break;
            case 'j': currentKeyPosition = 11; break;
        }
        if(currentKeyPosition != null) {
            const currentKey: string = keys[currentKeyPosition]!
            console.debug(`keyboard: playing ${currentKey}`)
            let frequency = frequencyByKey[currentKey + currentOctave.toString()]!
            if(selectedTrackIndex.value != null) {
                const selectedTrackIndexValue = selectedTrackIndex.value
                props.sequencer.getTracks()[selectedTrackIndexValue]!.trackOutNode.playValueAtTime(frequency)
                if(isRecordingEnabled.value) {
                    recordingFrequency = frequency;
                    keyReleasedDuringStep = false;
                }
            }
            
        }
    }

    function manageKeyUp(event : KeyboardEvent) {
        if(selectedTrackIndex.value != null) {
            props.sequencer.getTracks()[selectedTrackIndex.value!]!.trackOutNode.playValueAtTime(0, props.sequencer.audioContext.currentTime)
            if(isRecordingEnabled.value) {
                keyReleasedDuringStep = true;
            }
        }
    }

    function enableKeyboardPlaying() {
        window.addEventListener('keydown', manageKeyDown );
        playingModal.value?.showModal()
        window.addEventListener('keyup', manageKeyUp);
    }

    onMounted(
        ()=>{
            playingModal.value?.addEventListener("close", (event) => {
                isKeyboardPlaying.value = false
                window.removeEventListener('keydown', manageKeyDown);
                window.removeEventListener('keyup', manageKeyUp);
            });
        }
    )

</script>

<template>

    <div>
        <div class="synth-node-control-group">
            <button @click="(event) => addTrack()">&#43;</button>
            <input type="text" id="newTrackName" placeholder="track name" v-model="newTrackName"/>
        </div>
    </div>
    <div class="sequencerTracks" v-show="tracks.length > 0">
        <div class="scrollableParent" ref="scrollableSequencerTracksWrapper" style="overflow: auto;">
            <table ref="sequencerTracksWrapper">
                <tbody>
                    <tr v-for="(track, trackIndex) in tracks" class="sequencerTrack" :class="trackIndex == selectedTrackIndex ? 'sequencerTrackSelected': ''">
                        <td class="trackHeader">
                            <div @click="changeSelectedTrack(trackIndex)" class="trackDescription">
                                {{track.name}}
                            </div>
                        </td>
                        <td v-for="(stepValue, stepIndex) in track.steps" :class="['sequencerStep', {'active': props.sequencer.getCurrentStep() == stepIndex}]">
                            <SequencerStepComponent :step-number="stepIndex - 1" :track-index="trackIndex" :step-value="stepValue" @change-step-value="(stepValue: number | undefined) => setTrackStepValue(trackIndex, stepIndex, stepValue)"/>
                        </td>
                    </tr>
                </tbody>
            </table>

        </div>
    </div>
    <div class="sequencerControlsWrapper">
        <div class="sequencerControls">
            <button v-show="! isPlaying" @click="(event) => start()">&#x25B6</button>
            <button v-show="isPlaying" @click="(event) => stop()">&#x25A0;</button>
            <button id="keyboardPlayModeDisabled" @click="enableKeyboardPlaying()" :disabled="selectedTrackIndex == null">Keyboard</button>
        </div>
    </div>

    <dialog ref="playingModal">
        <button type="submit" class="close-button" @click="playingModal?.close()">&#x2715;</button>
        <div>Keyboard</div>
        <div>
            <button v-show="! isRecordingEnabled" @click="(event) => enableRecording()">&#x25EF</button>
            <button v-show="isRecordingEnabled" @click="(event) => disableRecording()">&#x2B24;</button>
        </div>
        <div>
            <div>Press keys to play notes</div>
            <div>Keyboard mapping:</div>
            <ul>
                <li>a</li>
                <li>w</li>
                <li>s</li>
                <li>e</li>
                <li>d</li>
                <li>f</li>
                <li>t</li>
                <li>g</li>
                <li>y</li>
                <li>h</li>
                <li>u</li>
                <li>j</li>
            </ul>
        </div>
    </dialog>

</template>