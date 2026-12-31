import { Component, OnDestroy, computed, effect, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GraduationInfo, GuestProfile, HostVoiceClip } from '../../models/invitation.model';

@Component({
  selector: 'app-hero-portrait',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="sticky top-0 z-30 border-b border-line/80 bg-surface/90 backdrop-blur-md">
      <div class="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <a
          [routerLink]="[]"
          fragment="top"
          (click)="scrollTo('top')"
          class="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue"
        >
          <img
            [src]="info().logoUrl"
            [alt]="'Logo ' + info().universityShort"
            class="h-9 w-9 rounded-lg object-cover shadow-xs ring-1 ring-brand-blue/20"
          />
          <div class="leading-tight">
            <span class="block font-mono text-[11px] font-semibold tracking-[0.2em] text-brand-blue uppercase">
              {{ info().universityShort }}
            </span>
            <span class="block font-display text-sm font-semibold text-ink">
              {{ info().classYear }}
            </span>
          </div>
        </a>

        <!-- Mobile Quick Actions (< 640px) -->
        <div class="flex items-center gap-2 sm:hidden">
          <a
            [routerLink]="[]"
            fragment="rsvp"
            (click)="scrollTo('rsvp')"
            class="inline-flex min-h-9 items-center rounded-full border border-brand-blue/25 bg-brand-blue-soft px-3 py-1.5 text-xs font-semibold text-brand-blue-deep transition-colors hover:bg-brand-blue hover:text-white"
          >
            Tham dự
          </a>
          <a
            [routerLink]="[]"
            fragment="voice-guestbook"
            (click)="scrollTo('voice-guestbook')"
            class="inline-flex min-h-9 items-center gap-1 rounded-full bg-brand-red px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-red-bright"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
            </svg>
            Ghi âm
          </a>
        </div>

        <nav aria-label="Điều hướng thiệp mời" class="hidden items-center gap-7 sm:flex">
          <a
            [routerLink]="[]"
            fragment="ceremony"
            (click)="scrollTo('ceremony')"
            class="text-sm font-medium text-ink-muted transition-colors duration-200 hover:text-brand-blue focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue"
          >
            Thông tin buổi lễ
          </a>
          <a
            [routerLink]="[]"
            fragment="rsvp"
            (click)="scrollTo('rsvp')"
            class="text-sm font-medium text-ink-muted transition-colors duration-200 hover:text-brand-blue focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue"
          >
            Xác nhận tham dự
          </a>
          <a
            [routerLink]="[]"
            fragment="voice-guestbook"
            (click)="scrollTo('voice-guestbook')"
            class="inline-flex items-center gap-1.5 rounded-full bg-brand-red px-4 py-1.5 text-sm font-medium text-white shadow-xs transition-colors duration-200 hover:bg-brand-red-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
            </svg>
            Gửi lời chúc giọng nói
          </a>
        </nav>
      </div>
    </header>

    <section id="top" class="relative overflow-hidden border-b border-line bg-surface">
      <!-- Subtle decorative HCMUTE academic top bar -->
      <div class="h-1.5 w-full bg-gradient-to-r from-brand-blue-deep via-brand-blue to-brand-red"></div>

      <!-- Ambient background glow -->
      <div
        class="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-brand-blue-soft opacity-80 blur-3xl"
        aria-hidden="true"
      ></div>
      <div
        class="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-brand-red-soft opacity-70 blur-3xl"
        aria-hidden="true"
      ></div>

      <div class="relative mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
        <div class="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
          <!-- Left Column: Editorial Invitation Letter -->
          <div class="animate-fade-up lg:col-span-6">
            <div class="mb-5 inline-flex items-center gap-2.5 rounded-full border border-brand-blue/20 bg-brand-blue-soft px-3.5 py-1.5">
              <span class="h-2 w-2 rounded-full bg-brand-red" aria-hidden="true"></span>
              <span class="font-mono text-xs font-medium tracking-[0.14em] text-brand-blue-deep uppercase">
                Thư Mời Tốt Nghiệp &middot; {{ info().classYear }}
              </span>
            </div>

            <p class="font-mono text-xs tracking-[0.14em] text-brand-red uppercase">
              {{ info().vietnameseTitle }}
            </p>

            <h1 class="mt-2 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl lg:text-[3.4rem] lg:leading-[1.12]">
              {{ info().graduateName }}
            </h1>

            <p class="mt-4 text-lg font-medium text-brand-blue-deep sm:text-xl">
              {{ info().degree }}
            </p>
            <p class="mt-1 text-sm text-ink-muted">
              {{ info().faculty }} &mdash; {{ info().universityFull }}
            </p>

            <div class="my-7 h-px w-20 bg-brand-red/70" aria-hidden="true"></div>

            @if (guest(); as guestProfile) {
              <p class="mb-3 font-display text-xl font-semibold text-brand-blue-deep italic">
                Thân gửi {{ guestProfile.name }},
              </p>
            }

            <div class="space-y-4 text-base leading-relaxed text-ink-muted sm:text-[1.0625rem]">
              @for (paragraph of info().personalLetter; track $index) {
                <p>{{ paragraph }}</p>
              }
            </div>

            <!-- Personal Voice Invitation from the Graduate -->
            @if (hostVoice(); as clip) {
              <div
                class="mt-7 rounded-2xl border p-4 shadow-xs transition-colors"
                [class]="
                  clip.isPersonalized
                    ? 'border-brand-red/25 bg-brand-red-soft/55'
                    : 'border-brand-blue/25 bg-brand-blue-soft/55'
                "
              >
                <div class="flex items-center justify-between gap-2 pb-3">
                  <span
                    class="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider uppercase"
                    [class]="clip.isPersonalized ? 'text-brand-red' : 'text-brand-blue-deep'"
                  >
                    <span
                      class="h-2 w-2 rounded-full"
                      [class]="
                        isPlaying()
                          ? 'bg-brand-red animate-pulse'
                          : clip.isPersonalized
                            ? 'bg-brand-red'
                            : 'bg-brand-blue'
                      "
                      aria-hidden="true"
                    ></span>
                    @if (clip.isPersonalized && guest(); as guestProfile) {
                      Lời nhắn giọng nói gửi riêng {{ guestProfile.name }}
                    } @else {
                      Nghe lời mời bằng giọng nói từ {{ info().graduateName }}
                    }
                  </span>
                  <span class="font-mono text-[11px] font-medium text-ink-muted">
                    {{ formattedCurrent() }} / {{ formatSeconds(clip.durationSec) }}
                  </span>
                </div>

                <div class="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
                  <button
                    type="button"
                    (click)="toggleVoicePlay(clip)"
                    [attr.aria-label]="isPlaying() ? 'Tạm dừng lời mời giọng nói' : 'Nghe lời mời giọng nói'"
                    class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white shadow-xs transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2"
                    [class]="
                      isPlaying()
                        ? 'bg-brand-red hover:bg-brand-red-bright focus-visible:outline-brand-red'
                        : 'bg-brand-blue hover:bg-brand-blue-deep focus-visible:outline-brand-blue'
                    "
                  >
                    @if (isPlaying()) {
                      <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path fill-rule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clip-rule="evenodd" />
                      </svg>
                    } @else {
                      <svg class="ml-0.5 h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path fill-rule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clip-rule="evenodd" />
                      </svg>
                    }
                  </button>

                  <div
                    class="flex h-9 flex-1 cursor-pointer items-center gap-[3px]"
                    role="slider"
                    tabindex="0"
                    aria-label="Thanh tua lời mời giọng nói"
                    [attr.aria-valuemin]="0"
                    [attr.aria-valuemax]="clip.durationSec"
                    [attr.aria-valuenow]="currentSec()"
                    (click)="seekVoice($event, clip)"
                  >
                    @for (bar of clip.waveform; track $index) {
                      <span
                        class="flex-1 rounded-full transition-colors duration-150"
                        [style.height.%]="bar"
                        [class]="
                          $index / clip.waveform.length < playbackProgress()
                            ? 'bg-brand-red'
                            : 'bg-brand-blue/25 hover:bg-brand-blue/45'
                        "
                      ></span>
                    }
                  </div>
                </div>
              </div>
            }

            <!-- Action CTAs -->
            <div class="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
              <a
                [routerLink]="[]"
                fragment="rsvp"
                (click)="scrollTo('rsvp')"
                class="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-blue px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-brand-blue-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue sm:w-auto"
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                Xác nhận tham dự
              </a>

              <a
                [routerLink]="[]"
                fragment="voice-guestbook"
                (click)="scrollTo('voice-guestbook')"
                class="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-brand-red/30 bg-brand-red-soft px-6 py-3 text-sm font-semibold text-brand-red transition-colors duration-200 hover:border-brand-red hover:bg-brand-red hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red sm:w-auto"
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
                </svg>
                Ghi âm lời chúc
              </a>
            </div>
          </div>

          <!-- Right Column: Framed Personal Graduation Portrait -->
          <div class="animate-fade-up lg:col-span-6" style="animation-delay: 120ms">
            <div class="relative mx-auto max-w-md lg:max-w-none">
              <!-- Offset editorial accent frame -->
              <div
                class="absolute -inset-2.5 -z-10 translate-x-2 translate-y-2 rounded-[1.75rem] border-2 border-brand-blue/20 bg-brand-blue-soft/60"
                aria-hidden="true"
              ></div>

              <figure class="overflow-hidden rounded-3xl border border-line bg-surface p-2.5 shadow-lg shadow-brand-blue/8">
                <div class="relative aspect-[4/5] overflow-hidden rounded-2xl bg-brand-blue-soft">
                  <img
                    [src]="info().portraitUrl"
                    [alt]="'Ảnh tốt nghiệp của ' + info().graduateName"
                    [style.transform]="'scale(' + (info().portraitScale ?? 1) + ')'"
                    [style.object-position]="info().portraitPosition ?? 'center'"
                    class="h-full w-full object-cover transition-transform duration-300"
                  />

                  <!-- Subtle corner university seal -->
                  <div class="absolute top-3.5 left-3.5 flex items-center gap-2 rounded-full bg-surface/95 px-3 py-1.5 shadow-sm ring-1 ring-line">
                    <img
                      [src]="info().logoUrl"
                      alt=""
                      aria-hidden="true"
                      class="h-5 w-5 rounded-full object-cover"
                    />
                    <span class="font-mono text-[11px] font-semibold tracking-wider text-brand-blue-deep">
                      {{ info().universityShort }}
                    </span>
                  </div>
                </div>

                <figcaption class="flex items-center justify-between px-2 pt-3 pb-1">
                  <div>
                    <p class="font-display text-sm font-semibold text-ink">{{ info().graduateName }}</p>
                    <p class="font-mono text-[11px] tracking-wide text-ink-muted">
                      {{ info().ceremony.dateLabel }}
                    </p>
                  </div>
                  <span
                    class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-red-soft text-brand-red"
                    aria-hidden="true"
                  >
                    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5" />
                    </svg>
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class HeroPortraitComponent implements OnDestroy {
  readonly info = input.required<GraduationInfo>();
  readonly guest = input<GuestProfile | null>(null);
  readonly hostVoice = input<HostVoiceClip | null>(null);

  readonly isPlaying = signal(false);
  readonly playbackProgress = signal(0);
  readonly currentSec = signal(0);
  readonly formattedCurrent = computed(() => this.formatSeconds(this.currentSec()));

  private audioEl: HTMLAudioElement | null = null;
  private audioSrc: string | null = null;

  constructor() {
    effect(() => {
      const nextUrl = this.hostVoice()?.audioUrl ?? null;
      if (this.audioSrc && this.audioSrc !== nextUrl) {
        this.stopVoice();
      }
    });
  }

  scrollTo(sectionId: string): void {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }

  toggleVoicePlay(clip: HostVoiceClip): void {
    if (this.audioEl && this.audioSrc === clip.audioUrl) {
      if (this.isPlaying()) {
        this.audioEl.pause();
        this.isPlaying.set(false);
      } else {
        this.audioEl.play().catch(() => this.stopVoice());
        this.isPlaying.set(true);
      }
      return;
    }

    this.stopVoice();
    const audio = new Audio(clip.audioUrl);
    this.audioEl = audio;
    this.audioSrc = clip.audioUrl;

    audio.ontimeupdate = () => {
      const total =
        audio.duration && isFinite(audio.duration) ? audio.duration : Math.max(1, clip.durationSec);
      this.currentSec.set(Math.floor(audio.currentTime));
      this.playbackProgress.set(Math.min(1, audio.currentTime / total));
    };
    audio.onended = () => {
      this.isPlaying.set(false);
      this.playbackProgress.set(0);
      this.currentSec.set(0);
    };
    audio.onerror = () => this.stopVoice();

    audio
      .play()
      .then(() => this.isPlaying.set(true))
      .catch(() => this.stopVoice());
  }

  seekVoice(event: MouseEvent, clip: HostVoiceClip): void {
    const el = event.currentTarget as HTMLElement | null;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;

    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    this.playbackProgress.set(ratio);

    if (this.audioEl && this.audioEl.duration && isFinite(this.audioEl.duration)) {
      this.audioEl.currentTime = ratio * this.audioEl.duration;
      this.currentSec.set(Math.floor(this.audioEl.currentTime));
    } else {
      this.currentSec.set(Math.floor(ratio * Math.max(1, clip.durationSec)));
    }
  }

  formatSeconds(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  ngOnDestroy(): void {
    this.stopVoice();
  }

  private stopVoice(): void {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl = null;
      this.audioSrc = null;
    }
    this.isPlaying.set(false);
    this.playbackProgress.set(0);
    this.currentSec.set(0);
  }
}
