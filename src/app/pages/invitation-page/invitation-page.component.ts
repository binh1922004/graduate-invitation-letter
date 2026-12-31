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
    this.guestLookup.fetchDefaultHostVoice().then((clip) => {
      this.defaultHostVoice.set(clip);
    });

    effect(() => {
      const id = this.guestId();
      this.guestStatus.set(null);
      // Immediate local fallback for zero flicker, then hydrate from Supabase
      this.guest.set(this.guestLookup.resolveById(id));
      if (id) {
        this.guestLookup.fetchById(id).then((profile) => {
          if (this.guestId() === id) {
            this.guest.set(profile);
          }
        });
        this.store.fetchGuestStatus(id).then((status) => {
          if (this.guestId() === id) {
            this.guestStatus.set(status);
          }
        });
      }
    });
  }

  protected scrollTo(sectionId: string): void {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }
}
