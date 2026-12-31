import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { VoiceMessage } from '../../models/invitation.model';
import { InvitationStoreService } from '../../services/invitation-store.service';

@Component({
  selector: 'app-voice-wall',
  standalone: true,
  template: `
    <section id="voice-wall" class="border-t border-line bg-surface py-16 sm:py-22">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="font-mono text-xs font-semibold tracking-[0.18em] text-brand-blue uppercase">
              Tường Lời Chúc Công Khai
            </p>
            <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
              Những Giọng Nói Yêu Thương
            </h2>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-brand-blue/20 bg-brand-blue-soft px-3.5 py-1.5 font-mono text-xs font-semibold text-brand-blue-deep">
              {{ store.publicVoices().length }} Công khai
            </span>
            @if (store.privateVoicesCount() > 0) {
              <span class="inline-flex items-center gap-1.5 rounded-full border border-brand-red/20 bg-brand-red-soft px-3.5 py-1.5 font-mono text-xs font-semibold text-brand-red">
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                </svg>
                {{ store.privateVoicesCount() }} Riêng tư trong hộp thư
              </span>
            }
          </div>
        </div>

        @if (store.loadingPublicVoices() && store.publicVoices().length === 0) {
          <div class="mt-10 rounded-2xl border border-line bg-canvas p-10 text-center text-sm text-ink-muted">
            Đang tải những lời chúc từ bạn bè...
          </div>
        } @else if (store.publicVoices().length === 0) {
          <div class="mt-10 rounded-2xl border border-dashed border-line bg-canvas p-10 text-center">
            <p class="font-display text-lg font-semibold text-ink">
              Chưa có lời chúc công khai nào
            </p>
            <p class="mt-1 text-sm text-ink-muted">
              Hãy là người đầu tiên gửi lời chúc giọng nói ở phía trên nhé!
            </p>
          </div>
        } @else {
          <div class="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            @for (msg of store.publicVoices(); track msg.id) {
            <article class="flex flex-col rounded-2xl border border-line bg-canvas p-5 transition-colors duration-200 hover:border-brand-blue/40">
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-blue text-sm font-bold text-white"
                    aria-hidden="true"
                  >
                    {{ getInitials(msg.senderName) }}
                  </div>
                  <div>
                    <h3 class="font-display text-base font-semibold text-ink">
                      {{ msg.senderName }}
                    </h3>
                  </div>
                </div>

                @if (msg.isMock) {
                  <span class="rounded-md bg-surface px-2 py-0.5 font-mono text-[10px] font-medium text-ink-muted ring-1 ring-line">
                    Mẫu
                  </span>
                }
              </div>

              <!-- Audio Player Bar (shown when audio exists or it's a sample voice) -->
              @if (msg.audioUrl || msg.isMock) {
                <div class="mt-4 flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
                  <button
                    type="button"
                    (click)="togglePlay(msg)"
                    [attr.aria-label]="
                      playingId() === msg.id
                        ? 'Tạm dừng lời chúc của ' + msg.senderName
                        : 'Nghe lời chúc của ' + msg.senderName
                    "
                    class="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
                    [class]="
                      playingId() === msg.id
                        ? 'bg-brand-red text-white'
                        : 'bg-brand-blue text-white hover:bg-brand-blue-deep'
                    "
                  >
                    @if (playingId() === msg.id) {
                      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path fill-rule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clip-rule="evenodd" />
                      </svg>
                    } @else {
                      <svg class="ml-0.5 h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path fill-rule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clip-rule="evenodd" />
                      </svg>
                    }
                  </button>

                  <!-- Static / Progress Waveform -->
                  <div class="flex h-8 flex-1 items-center gap-[3px]" aria-hidden="true">
                    @for (bar of msg.waveform; track $index) {
                      <span
                        class="flex-1 rounded-full transition-colors duration-150"
                        [style.height.%]="bar"
                        [class]="
                          playingId() === msg.id && ($index / msg.waveform.length) <= playbackProgress()
                            ? 'bg-brand-red'
                            : 'bg-brand-blue/30'
                        "
                      ></span>
                    }
                  </div>

                  <span class="shrink-0 font-mono text-[11px] font-medium text-ink-muted">
                    {{ formatDuration(msg.durationSec) }}
                  </span>
                </div>
              }

              @if (msg.textNote) {
                <p class="mt-3.5 text-sm leading-relaxed text-ink-muted italic">
                  &ldquo;{{ msg.textNote }}&rdquo;
                </p>
              }

              <div class="mt-auto flex items-center justify-between pt-4 text-[11px] text-ink-muted">
                <span class="font-mono">{{ formatRelativeTime(msg.createdAt) }}</span>
                <span class="inline-flex items-center gap-1 font-mono uppercase">
                  <span class="h-1.5 w-1.5 rounded-full bg-brand-blue" aria-hidden="true"></span>
                  Công khai
                </span>
              </div>
            </article>
          }
        </div>
        }
      </div>
    </section>
  `,
})
export class VoiceWallComponent implements OnInit, OnDestroy {
  readonly store = inject(InvitationStoreService);

  readonly playingId = signal<string | null>(null);
  readonly playbackProgress = signal<number>(0);

  private activeAudio: HTMLAudioElement | null = null;
  private mockIntervalId: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.store.loadPublicVoices();
  }

  togglePlay(message: VoiceMessage): void {
    if (this.playingId() === message.id) {
      this.stopPlayback();
      return;
    }

    this.stopPlayback();
    this.playingId.set(message.id);
    this.playbackProgress.set(0);

    if (message.audioUrl) {
      const audio = new Audio(message.audioUrl);
      this.activeAudio = audio;
      audio.ontimeupdate = () => {
        if (audio.duration && isFinite(audio.duration)) {
          this.playbackProgress.set(audio.currentTime / audio.duration);
        }
      };
      audio.onended = () => this.stopPlayback();
      audio.onerror = () => this.stopPlayback();
      audio.play().catch(() => this.stopPlayback());
    } else {
      // Smooth simulated waveform progression for mock sample cards
      const totalMs = Math.max(4000, Math.min(8000, message.durationSec * 300));
      const start = Date.now();
      this.mockIntervalId = setInterval(() => {
        const ratio = (Date.now() - start) / totalMs;
        if (ratio >= 1) {
          this.stopPlayback();
        } else {
          this.playbackProgress.set(ratio);
        }
      }, 80);
    }
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  formatRelativeTime(iso: string): string {
    const diffMins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} giờ trước`;
    return `${Math.floor(diffHours / 24)} ngày trước`;
  }

  ngOnDestroy(): void {
    this.stopPlayback();
  }

  private stopPlayback(): void {
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio = null;
    }
    if (this.mockIntervalId !== null) {
      clearInterval(this.mockIntervalId);
      this.mockIntervalId = null;
    }
    this.playingId.set(null);
    this.playbackProgress.set(0);
  }
}
