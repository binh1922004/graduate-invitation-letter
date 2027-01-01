import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CeremonyDetailsComponent } from '../../components/ceremony-details/ceremony-details.component';
import { HeroPortraitComponent } from '../../components/hero-portrait/hero-portrait.component';
import { RsvpFormComponent } from '../../components/rsvp-form/rsvp-form.component';
import { VoiceGuestbookComponent } from '../../components/voice-guestbook/voice-guestbook.component';
import { VoiceWallComponent } from '../../components/voice-wall/voice-wall.component';
import { GRADUATION_INFO } from '../../data/invitation.data';
import { GuestProfile, GuestSubmissionStatus, HostVoiceClip } from '../../models/invitation.model';
import { GuestLookupService } from '../../services/guest-lookup.service';
import { InvitationStoreService } from '../../services/invitation-store.service';

type InvitationAccessState = 'loading' | 'valid' | 'invalid';

@Component({
  selector: 'app-invitation-page',
  standalone: true,
  imports: [
    RouterLink,
    HeroPortraitComponent,
    CeremonyDetailsComponent,
    RsvpFormComponent,
    VoiceGuestbookComponent,
    VoiceWallComponent,
  ],
  template: `
    @if (accessState() === 'loading') {
      <main class="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-ink">
        <div class="w-full max-w-md rounded-3xl border border-line bg-surface p-8 shadow-md shadow-brand-blue/6">
          <img
            [src]="graduationInfo.logoUrl"
            [alt]="'Logo ' + graduationInfo.universityShort"
            class="mx-auto h-12 w-12 rounded-xl object-cover ring-1 ring-brand-blue/20"
          />
          <div class="mx-auto mt-5 h-7 w-7 animate-spin rounded-full border-2 border-brand-blue/25 border-t-brand-blue"></div>
          <p class="mt-4 font-display text-lg font-semibold text-ink">
            Đang xác thực thiệp mời...
          </p>
          <p class="mt-1 text-xs text-ink-muted">
            Vui lòng đợi trong giây lát.
          </p>
        </div>
      </main>
    } @else if (accessState() === 'invalid') {
      <main class="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-ink">
        <div class="w-full max-w-md overflow-hidden rounded-3xl border border-line bg-surface shadow-lg shadow-brand-blue/8">
          <div class="h-1.5 w-full bg-gradient-to-r from-brand-blue-deep via-brand-blue to-brand-red"></div>
          <div class="p-8 sm:p-10">
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-red-soft text-brand-red">
              <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
              </svg>
            </div>

            <p class="mt-5 font-mono text-[11px] font-semibold tracking-[0.18em] text-brand-red uppercase">
              Truy cập bị từ chối
            </p>
            <h1 class="mt-2 font-display text-2xl font-bold text-ink">
              Thiệp mời không hợp lệ
            </h1>
            <p class="mt-3 text-sm leading-relaxed text-ink-muted">
              Đường dẫn này không tồn tại hoặc không khớp với bất kỳ khách mời nào. Vui lòng mở đúng link thiệp mời cá nhân mà
              <strong class="text-ink">{{ graduationInfo.graduateName }}</strong> đã gửi cho bạn nhé.
            </p>

            <div class="mt-7 flex items-center justify-center gap-2.5 border-t border-line pt-5">
              <img
                [src]="graduationInfo.logoUrl"
                [alt]="'Logo ' + graduationInfo.universityShort"
                class="h-6 w-6 rounded-md object-cover"
              />
              <span class="font-mono text-xs tracking-wider text-ink-muted uppercase">
                {{ graduationInfo.universityShort }} &middot; {{ graduationInfo.classYear }}
              </span>
            </div>
          </div>
        </div>
      </main>
    } @else {
      <main class="min-h-screen bg-canvas text-ink">
        <app-hero-portrait [info]="graduationInfo" [guest]="guest()" [hostVoice]="activeHostVoice()" />
        <app-ceremony-details [info]="graduationInfo" />
        <app-rsvp-form [guest]="guest()" [guestStatus]="guestStatus()" />
        <app-voice-guestbook [guest]="guest()" [guestStatus]="guestStatus()" />
        <app-voice-wall />
      </main>

      <footer class="border-t border-line bg-brand-blue-deep text-white">
        <div class="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 py-10 text-center sm:flex-row sm:px-6 sm:text-left">
          <div class="flex items-center gap-3.5">
            <img
              [src]="graduationInfo.logoUrl"
              [alt]="'Logo ' + graduationInfo.universityShort"
              class="h-10 w-10 rounded-lg bg-white p-0.5 object-cover"
            />
            <div>
              <p class="font-display text-base font-semibold text-white">
                {{ graduationInfo.graduateName }} &mdash; {{ graduationInfo.classYear }}
              </p>
              <p class="text-xs text-white/75">
                {{ graduationInfo.universityFull }} ({{ graduationInfo.universityShort }})
              </p>
            </div>
          </div>

          <a
            [routerLink]="[]"
            fragment="top"
            (click)="scrollTo('top')"
            class="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 font-mono text-xs tracking-wider text-white/90 uppercase transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Lên đầu trang
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 15.75 12 8.25l7.5 7.5" />
            </svg>
          </a>
        </div>
      </footer>
    }
  `,
})
export class InvitationPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly guestLookup = inject(GuestLookupService);
  private readonly store = inject(InvitationStoreService);

  protected readonly graduationInfo = GRADUATION_INFO;

  private readonly guestId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('guestId'))),
    { initialValue: this.route.snapshot.paramMap.get('guestId') }
  );

  protected readonly accessState = signal<InvitationAccessState>('loading');
  protected readonly guest = signal<GuestProfile | null>(null);
  protected readonly guestStatus = signal<GuestSubmissionStatus | null>(null);
  private readonly defaultHostVoice = signal<HostVoiceClip | null>(null);

  protected readonly activeHostVoice = computed<HostVoiceClip | null>(() => {
    const profile = this.guest();
    if (profile?.voiceUrl && profile.voicePath) {
      return {
        audioUrl: profile.voiceUrl,
        audioPath: profile.voicePath,
        durationSec: profile.voiceDurationSec ?? 0,
        waveform:
          profile.voiceWaveform && profile.voiceWaveform.length > 0
            ? profile.voiceWaveform
            : [26, 44, 62, 48, 70, 56, 80, 64, 46, 58, 72, 52, 40, 66, 74, 54, 42, 60, 48, 36, 50, 44, 34, 24],
        isPersonalized: true,
      };
    }
    return this.defaultHostVoice();
  });

  constructor() {
    effect(() => {
      const id = this.guestId()?.trim() || null;
      this.guest.set(null);
      this.guestStatus.set(null);

      if (!id) {
        this.accessState.set('invalid');
        return;
      }

      this.accessState.set('loading');
      this.guestLookup.fetchById(id).then((profile) => {
        if ((this.guestId()?.trim() || null) !== id) {
          return;
        }

        if (!profile) {
          this.guest.set(null);
          this.accessState.set('invalid');
          return;
        }

        this.guest.set(profile);
        this.accessState.set('valid');

        this.store.fetchGuestStatus(profile.id).then((status) => {
          if ((this.guestId()?.trim() || null) === id) {
            this.guestStatus.set(status);
          }
        });

        this.guestLookup.fetchDefaultHostVoice().then((clip) => {
          if ((this.guestId()?.trim() || null) === id) {
            this.defaultHostVoice.set(clip);
          }
        });
      });
    });
  }

  protected scrollTo(sectionId: string): void {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }
}
