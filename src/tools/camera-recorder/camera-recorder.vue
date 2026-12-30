<script setup lang="ts">
import { Capacitor } from '@capacitor/core';
import _ from 'lodash';
import KtSelect from '@/components/KtSelect.vue';
import { useMediaRecorder } from './useMediaRecorder';

interface Media { type: 'image' | 'video', value: string, createdAt: Date }

// The Android app's manifest has no camera permission, so Android refuses every request without asking the user.
const isNativeApp = Capacitor.isNativePlatform();

const {
  videoInputs: cameras,
  audioInputs: microphones,
  permissionGranted,
  isSupported,
  ensurePermissions,
} = useDevicesList({
  requestPermissions: !isNativeApp,
  constraints: { video: true, audio: true },
  onUpdated() { refreshCurrentDevices(); },
});

const { t } = useI18n();

const video = ref<HTMLVideoElement>();
const medias = ref<Media[]>([]);
const currentCamera = ref(cameras.value[0]?.deviceId);
const currentMicrophone = ref(microphones.value[0]?.deviceId);
const permissionCannotBePrompted = ref(false);

const { stream, start, stop, enabled: isMediaStreamAvailable } = useUserMedia({
  constraints: computed(() => ({
    video: { deviceId: currentCamera.value },
    ...(currentMicrophone.value ? { audio: { deviceId: currentMicrophone.value } } : {}),
  })),
  autoSwitch: true,
});

const { isRecordingSupported, onRecordAvailable, startRecording, stopRecording, pauseRecording, recordingState, resumeRecording } = useMediaRecorder({ stream });

onRecordAvailable((value) => {
  medias.value.unshift({ type: 'video', value, createdAt: new Date() });
});

function refreshCurrentDevices() {
  if (_.isNil(currentCamera) || !cameras.value.some(i => i.deviceId === currentCamera.value)) {
    currentCamera.value = cameras.value[0]?.deviceId;
  }
  if (_.isNil(microphones) || !microphones.value.some(i => i.deviceId === currentMicrophone.value)) {
    currentMicrophone.value = microphones.value[0]?.deviceId;
  }
}

function takeScreenshot() {
  if (!video.value) {
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = video.value.videoWidth;
  canvas.height = video.value.videoHeight;
  canvas.getContext('2d')?.drawImage(video.value, 0, 0);
  medias.value.unshift({ type: 'image', value: canvas.toDataURL('image/png'), createdAt: new Date() });
}

watchEffect(() => {
  if (video.value && stream.value) {
    video.value.srcObject = stream.value;
  }
});

onBeforeUnmount(() => stop());

async function requestPermissions() {
  try {
    await ensurePermissions();
  }
  catch {
    permissionCannotBePrompted.value = true;
  }
}

function downloadMedia({ type, value, createdAt }: Media) {
  const link = document.createElement('a');
  link.href = value;
  link.download = `${type}-${createdAt.getTime()}.${type === 'image' ? 'png' : 'webm'}`;
  link.click();
}

// Recording timer
const recordingSeconds = ref(0);
let timerInterval: ReturnType<typeof setInterval> | null = null;

watch(recordingState, (state) => {
  if (state === 'recording') {
    recordingSeconds.value = 0;
    timerInterval = setInterval(() => recordingSeconds.value++, 1000);
  }
  else if (state === 'paused') {
    if (timerInterval) {
      clearInterval(timerInterval);
    }
  }
  else if (state === 'stopped') {
    if (timerInterval) {
      clearInterval(timerInterval);
    }
    recordingSeconds.value = 0;
  }
});

const recordingTime = computed(() => {
  const m = Math.floor(recordingSeconds.value / 60).toString().padStart(2, '0');
  const s = (recordingSeconds.value % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
});

const cameraOptions = computed(() => cameras.value.map(cam => ({ label: cam.label, value: cam.deviceId })));
const micOptions = computed(() => microphones.value.map(mic => ({ label: mic.label, value: mic.deviceId })));

function formatDate(d: Date) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
</script>

<template>
  <div class="cr-wrap">
    <!-- Not supported -->
    <div v-if="isNativeApp || !isSupported" class="cr-panel cr-message">
      <icon-mdi-camera-off class="cr-message-icon" />
      <span>{{ isNativeApp ? t('tools.camera-recorder.ui.notInApp') : t('tools.camera-recorder.ui.notSupported') }}</span>
    </div>

    <!-- Permission needed -->
    <div v-else-if="!permissionGranted" class="cr-panel cr-message">
      <icon-mdi-lock class="cr-message-icon" />
      <p>{{ t('tools.camera-recorder.ui.accessRequired') }}</p>
      <ErrorText v-if="permissionCannotBePrompted" class="cr-alert">
        {{ t('tools.camera-recorder.ui.permissionBlocked') }}
      </ErrorText>
      <button v-else class="cr-btn kt-cut kt-cut-main" @click="requestPermissions()">
        <icon-mdi-lock-open />
        {{ t('tools.camera-recorder.ui.grantPermission') }}
      </button>
    </div>

    <!-- Main UI -->
    <div v-else class="cr-panel">
      <!-- Device selects -->
      <div class="cr-device-row">
        <!-- Camera dropdown -->
        <div class="cr-device-field">
          <span class="cr-sublabel">{{ t('tools.camera-recorder.ui.video') }}</span>
          <KtSelect
            v-model:value="currentCamera"
            :options="cameraOptions"
            :label="t('tools.camera-recorder.ui.video')"
            :placeholder="t('tools.camera-recorder.ui.selectCamera')"
          >
            <template #prefix>
              <icon-mdi-camera class="cr-device-icon" />
            </template>
          </KtSelect>
        </div>

        <!-- Mic dropdown -->
        <div v-if="microphones.length > 0" class="cr-device-field">
          <span class="cr-sublabel">{{ t('tools.camera-recorder.ui.audio') }}</span>
          <KtSelect
            v-model:value="currentMicrophone"
            :options="micOptions"
            :label="t('tools.camera-recorder.ui.audio')"
            :placeholder="t('tools.camera-recorder.ui.selectMicrophone')"
          >
            <template #prefix>
              <icon-mdi-microphone class="cr-device-icon" />
            </template>
          </KtSelect>
        </div>
      </div>

      <!-- Start webcam button -->
      <div v-if="!isMediaStreamAvailable" class="cr-start-wrap">
        <button class="cr-btn cr-btn-lg kt-cut kt-cut-main" @click="start()">
          <icon-mdi-camera />
          {{ t('tools.camera-recorder.ui.startWebcam') }}
        </button>
      </div>

      <!-- Video + controls -->
      <div v-else class="cr-video-wrap">
        <!-- Recording indicator -->
        <div v-if="recordingState !== 'stopped'" class="cr-rec-badge kt-cut-tag" :class="{ 'cr-rec-paused': recordingState === 'paused' }">
          <span class="cr-rec-dot" />
          {{ recordingState === 'paused' ? t('tools.camera-recorder.ui.paused') : t('tools.camera-recorder.ui.rec') }}
          <span class="cr-rec-time">{{ recordingTime }}</span>
        </div>

        <video ref="video" autoplay playsinline class="cr-video" />

        <!-- Controls bar -->
        <div class="cr-controls-bar">
          <button class="cr-btn kt-cut kt-cut-gray" @click="takeScreenshot()">
            <icon-mdi-camera />
            {{ t('tools.camera-recorder.ui.screenshot') }}
          </button>

          <div class="cr-rec-controls">
            <template v-if="isRecordingSupported">
              <button v-if="recordingState === 'stopped'" class="cr-btn kt-cut kt-cut-gray" @click="startRecording()">
                <icon-mdi-record />
                {{ t('tools.camera-recorder.ui.record') }}
              </button>
              <button v-if="recordingState === 'recording'" class="cr-btn kt-cut kt-cut-gray" @click="pauseRecording()">
                <icon-mdi-pause />
                {{ t('tools.camera-recorder.ui.pause') }}
              </button>
              <button v-if="recordingState === 'paused'" class="cr-btn kt-cut kt-cut-main" @click="resumeRecording()">
                <icon-mdi-play />
                {{ t('tools.camera-recorder.ui.resume') }}
              </button>
              <button v-if="recordingState !== 'stopped'" class="cr-btn kt-cut kt-cut-gray" @click="stopRecording()">
                <icon-mdi-stop />
                {{ t('tools.camera-recorder.ui.stop') }}
              </button>
            </template>
            <ErrorText v-else>
              {{ t('tools.camera-recorder.ui.recordingNotSupported') }}
            </ErrorText>
          </div>
        </div>
      </div>
    </div>

    <!-- Media gallery -->
    <div v-if="medias.length > 0" class="cr-gallery">
      <div class="cr-gallery-header">
        <span class="cr-sublabel">{{ t('tools.camera-recorder.ui.captures', { count: medias.length }) }}</span>
        <button class="cr-clear-btn kt-cut kt-cut-gray" @click="medias = []">
          {{ t('tools.camera-recorder.ui.clearAll') }}
        </button>
      </div>
      <div class="cr-gallery-grid">
        <div v-for="(media, index) in medias" :key="index" class="cr-media-card">
          <div class="cr-media-badge kt-cut-tag">
            {{ media.type === 'image' ? 'PNG' : 'WEBM' }}
          </div>
          <img v-if="media.type === 'image'" :src="media.value" class="cr-media-preview" :alt="t('tools.camera-recorder.ui.screenshotAlt')">
          <video v-else :src="media.value" controls class="cr-media-preview" />
          <div class="cr-media-footer">
            <span class="cr-media-time">{{ formatDate(media.createdAt) }}</span>
            <div class="cr-media-actions">
              <button class="cr-icon-btn kt-cut kt-cut-bare kt-cut-icon" :title="t('tools.camera-recorder.ui.download')" :aria-label="t('tools.camera-recorder.ui.download')" @click="downloadMedia(media)">
                <icon-mdi-download />
              </button>
              <button class="cr-icon-btn kt-cut kt-cut-bare kt-cut-icon" :title="t('tools.camera-recorder.ui.delete')" :aria-label="t('tools.camera-recorder.ui.delete')" @click="medias = medias.filter((_, i) => i !== index)">
                <icon-mdi-delete-outline />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cr-wrap {
  flex: 1 1 560px;
  max-width: 960px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ── Panel ── */
.cr-panel {
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.25);
  border-radius: var(--kt-corner);
  overflow: hidden;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cr-message {
  align-items: center;
  text-align: center;
  gap: 12px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255,255,255,0.5);
}

.cr-message-icon {
  font-size: 2rem;
  color: rgba(var(--kt-accent-rgb), 0.4);
}

.cr-alert {
  font-size: 0.75rem;
  background: rgba(224,85,85,0.1);
  border: 1px solid rgba(224,85,85,0.25);
  border-radius: var(--kt-corner);
  padding: 8px 12px;
  max-width: 400px;
}

/* ── Sublabel ── */
.cr-sublabel {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255,255,255,0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Device row ── */
.cr-device-row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.cr-device-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: 1 1 200px;
  min-width: 0;
}

.cr-device-icon {
  color: rgba(var(--kt-accent-rgb), 0.5);
  flex-shrink: 0;
  font-size: 0.9rem;
}

/* ── Video ── */
.cr-start-wrap {
  display: flex;
  justify-content: center;
  padding: 24px 0;
}

.cr-video-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cr-video {
  width: 100%;
  border-radius: var(--kt-corner);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.15);
  background: #000;
  display: block;
}

/* ── Recording badge ── */
.cr-rec-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  background: rgba(224,85,85,0.15);
  padding: 4px 11px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.7rem;
  font-weight: 700;
  color: #e05555;
  letter-spacing: 0.08em;
}

.cr-rec-paused {
  background: rgba(224,160,32,0.15);
  color: #e0a020;
}

.cr-rec-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e05555;
  animation: cr-blink 1s infinite;
}

.cr-rec-paused .cr-rec-dot {
  background: #e0a020;
  animation: none;
}

@keyframes cr-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.2; }
}

.cr-rec-time {
  font-size: 0.72rem;
  opacity: 0.8;
  margin-left: 4px;
}

/* ── Controls bar ── */
.cr-controls-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.cr-rec-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* ── Buttons ── */
.cr-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 15px;
  font-size: 0.78rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  white-space: nowrap;
}

.cr-btn-lg {
  padding: 11px 25px;
  font-size: 0.88rem;
}

/* ── Gallery ── */
.cr-gallery {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cr-gallery-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cr-clear-btn {
  padding: 3px 9px;
  font-size: 0.65rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.cr-gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px;
}

.cr-media-card {
  background: rgba(0,0,0,0.45);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: var(--kt-corner);
  overflow: hidden;
  position: relative;
}

.cr-media-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  background: rgba(0,0,0,0.7);
  padding: 2px 7px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.6rem;
  font-weight: 700;
  color: rgba(var(--kt-accent-rgb), 0.7);
  letter-spacing: 0.08em;
}

.cr-media-preview {
  width: 100%;
  display: block;
  max-height: 200px;
  object-fit: cover;
  background: #000;
}

.cr-media-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  border-top: 1px solid rgba(var(--kt-accent-rgb), 0.1);
}

.cr-media-time {
  font-size: 0.65rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  color: rgba(255,255,255,0.3);
}

.cr-media-actions {
  display: flex;
  gap: 6px;
}

.cr-icon-btn {
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
}

/* ── Light mode ── */
html:not(.dark) .cr-panel {
  background: var(--kt-term-bg) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.25) !important;
}

html:not(.dark) .cr-message {
  color: rgba(0, 0, 0, 0.55) !important;
}

html:not(.dark) .cr-message-icon {
  color: rgba(var(--kt-accent-rgb), 0.5) !important;
}

html:not(.dark) .cr-media-card {
  background: rgba(0, 0, 0, 0.06) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.20) !important;
}

html:not(.dark) .cr-media-time {
  color: rgba(0, 0, 0, 0.40) !important;
}

html:not(.dark) .cr-media-badge {
  background: rgba(255, 255, 255, 0.75) !important;
  color: var(--kt-accent) !important;
}
</style>
