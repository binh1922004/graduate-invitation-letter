import { Injectable, OnDestroy, signal } from '@angular/core';

export type RecorderStatus = 'idle' | 'requesting' | 'recording' | 'recorded' | 'error';

const MAX_RECORDING_SECONDS = 60;
const BAR_COUNT = 24;

@Injectable({
  providedIn: 'root',
})
export class VoiceRecorderService implements OnDestroy {
  readonly maxDuration = MAX_RECORDING_SECONDS;
  readonly status = signal<RecorderStatus>('idle');
  readonly elapsedSeconds = signal<number>(0);
  readonly liveBars = signal<number[]>(Array(BAR_COUNT).fill(14));
  readonly recordedUrl = signal<string | null>(null);
  readonly recordedBlob = signal<Blob | null>(null);
  readonly recordedDuration = signal<number>(0);
  readonly recordedWaveform = signal<number[]>([]);
  readonly errorMessage = signal<string | null>(null);

  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private animationFrameId: number | null = null;
  private timerIntervalId: ReturnType<typeof setInterval> | null = null;
  private chunks: Blob[] = [];
  private sampledPeaks: number[] = [];

  async startRecording(): Promise<void> {
    this.errorMessage.set(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.status.set('error');
      this.errorMessage.set(
        'Trình duyệt này chưa hỗ trợ ghi âm trực tiếp. Bạn vẫn có thể để lại lời chúc bằng chữ ở bên dưới nhé.'
      );
      return;
    }

    this.revokeCurrentAudio();
    this.status.set('requesting');
    this.chunks = [];
    this.sampledPeaks = [];
    this.elapsedSeconds.set(0);

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = this.pickSupportedMimeType();
      this.mediaRecorder = mimeType
        ? new MediaRecorder(this.mediaStream, { mimeType })
        : new MediaRecorder(this.mediaStream);

      this.mediaRecorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const blobType = this.mediaRecorder?.mimeType || 'audio/webm';
        const blob = new Blob(this.chunks, { type: blobType });
        const url = URL.createObjectURL(blob);
        this.recordedBlob.set(blob);
        this.recordedUrl.set(url);
        this.recordedDuration.set(Math.max(1, this.elapsedSeconds()));
        this.recordedWaveform.set(this.buildFinalWaveform());
        this.status.set('recorded');
        this.cleanupStreams();
      };

      this.setupAnalyser(this.mediaStream);
      this.mediaRecorder.start(200);
      this.status.set('recording');

      this.timerIntervalId = setInterval(() => {
        const next = this.elapsedSeconds() + 1;
        this.elapsedSeconds.set(next);
        if (next >= MAX_RECORDING_SECONDS) {
          this.stopRecording();
        }
      }, 1000);
    } catch (err) {
      this.cleanupStreams();
      this.status.set('error');
      const isDenied = err instanceof DOMException && err.name === 'NotAllowedError';
      this.errorMessage.set(
        isDenied
          ? 'Bạn chưa cấp quyền sử dụng micro. Hãy bật quyền micro trên thanh địa chỉ để ghi âm, hoặc gửi lời chúc bằng chữ bên dưới nhé.'
          : 'Không thể kết nối với micro. Vui lòng kiểm tra thiết bị âm thanh hoặc để lại lời chúc bằng chữ bên dưới.'
      );
    }
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    } else {
      this.cleanupStreams();
      this.status.set('idle');
    }
  }

  reset(): void {
    this.cleanupStreams();
    this.revokeCurrentAudio();
    this.recordedBlob.set(null);
    this.elapsedSeconds.set(0);
    this.recordedDuration.set(0);
    this.recordedWaveform.set([]);
    this.liveBars.set(Array(BAR_COUNT).fill(14));
    this.errorMessage.set(null);
    this.status.set('idle');
  }

  /**
   * Release ownership of the recorded URL after it has been saved to the store
   * so calling reset() will not revoke the saved message's audio playback URL.
   */
  detachRecordedUrl(): string | null {
    const url = this.recordedUrl();
    this.recordedUrl.set(null);
    return url;
  }

  ngOnDestroy(): void {
    this.cleanupStreams();
    this.revokeCurrentAudio();
  }

  private pickSupportedMimeType(): string | undefined {
    if (typeof MediaRecorder === 'undefined') {
      return undefined;
    }
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type));
  }

  private setupAnalyser(stream: MediaStream): void {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioContext = new AudioCtx();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.78;
      source.connect(this.analyser);

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      const tick = () => {
        if (!this.analyser || this.status() !== 'recording') {
          return;
        }
        this.analyser.getByteFrequencyData(dataArray);

        const bars: number[] = [];
        let energySum = 0;
        for (let i = 0; i < BAR_COUNT; i++) {
          const binIndex = Math.min(dataArray.length - 1, Math.floor((i / BAR_COUNT) * dataArray.length));
          const normalized = Math.max(12, Math.min(100, Math.round((dataArray[binIndex] / 255) * 100)));
          bars.push(normalized);
          energySum += normalized;
        }
        this.liveBars.set(bars);
        this.sampledPeaks.push(Math.round(energySum / BAR_COUNT));
        this.animationFrameId = requestAnimationFrame(tick);
      };

      this.animationFrameId = requestAnimationFrame(tick);
    } catch {
      // Fallback: gently animate bars if Web Audio API is unavailable
    }
  }

  private buildFinalWaveform(): number[] {
    if (this.sampledPeaks.length === 0) {
      return Array.from({ length: BAR_COUNT }, (_, i) => 28 + ((i * 17) % 58));
    }
    const result: number[] = [];
    const step = Math.max(1, Math.floor(this.sampledPeaks.length / BAR_COUNT));
    for (let i = 0; i < BAR_COUNT; i++) {
      const idx = Math.min(this.sampledPeaks.length - 1, i * step);
      result.push(Math.max(18, Math.min(96, this.sampledPeaks[idx])));
    }
    return result;
  }

  private cleanupStreams(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.timerIntervalId !== null) {
      clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
      this.analyser = null;
    }
  }

  private revokeCurrentAudio(): void {
    const existing = this.recordedUrl();
    if (existing) {
      URL.revokeObjectURL(existing);
      this.recordedUrl.set(null);
    }
  }
}
