import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AttendanceChoice, GuestProfile, GuestSubmissionStatus } from '../../models/invitation.model';
import { InvitationStoreService } from '../../services/invitation-store.service';

@Component({
  selector: 'app-rsvp-form',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section id="rsvp" class="border-y border-line bg-brand-blue-soft/45 py-16 sm:py-22">
      <div class="mx-auto max-w-3xl px-4 sm:px-6">
        <div class="text-center">
          <p class="font-mono text-xs font-semibold tracking-[0.18em] text-brand-red uppercase">
            02 &middot; Xác nhận tham dự
          </p>
          <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            @if (guest(); as guestProfile) {
              {{ guestProfile.name }} Sẽ Đến Chung Vui Cùng Mình Chứ?
            } @else {
              Bạn Sẽ Đến Chung Vui Cùng Mình Chứ?
            }
          </h2>
          <p class="mt-3 text-base text-ink-muted">
            Cho mình biết trước để mình sắp xếp thời gian đón tiếp và chụp thật nhiều ảnh kỷ niệm cùng bạn nhé!
          </p>
        </div>

        <div class="mt-10 rounded-3xl border border-line bg-surface p-6 shadow-md shadow-brand-blue/6 sm:p-9">
          @if (submitted()) {
            <!-- Locked Confirmed State (One submission per guest) -->
            <div class="py-4 text-center">
              <div
                class="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
                [class]="
                  lastChoice() === 'yes'
                    ? 'bg-brand-blue-soft text-brand-blue'
                    : 'bg-brand-red-soft text-brand-red'
                "
              >
                @if (lastChoice() === 'yes') {
                  <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                } @else {
                  <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                  </svg>
                }
              </div>

              <h3 class="mt-4 font-display text-2xl font-bold text-ink">
                @if (lastChoice() === 'yes') {
                  Hẹn gặp lại {{ resolvedName() || 'bạn' }} tại buổi lễ nhé!
                } @else {
                  Cảm ơn {{ resolvedName() || 'bạn' }} đã phản hồi cho mình biết
                }
              </h3>

              <p class="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                @if (lastChoice() === 'yes') {
                  Mình đã ghi nhận xác nhận tham dự cho {{ guestCount() }} người.
                  Nếu có thời gian, bạn đừng quên gửi thêm một lời chúc bằng giọng nói ở phần bên dưới nhé!
                } @else {
                  Tiếc quá vì không gặp được bạn hôm đó — bạn có muốn gửi cho mình một lời chúc ngắn bằng giọng nói ở bên dưới để mình nghe lại trong ngày tốt nghiệp không?
                }
              </p>

              <p class="mt-3 font-mono text-xs text-ink-muted">
                Phản hồi của bạn đã được lưu lại (mỗi khách mời chỉ gửi xác nhận 1 lần).
              </p>

              <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
                <a
                  [routerLink]="[]"
                  fragment="voice-guestbook"
                  (click)="scrollTo('voice-guestbook')"
                  class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-red px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-red-bright focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                >
                  Ghi âm lời chúc
                </a>
              </div>
            </div>
          } @else {
            <!-- RSVP Interactive Form -->
            <form (ngSubmit)="onSubmit()" novalidate class="space-y-6">
              <!-- Guest Badge when identified by URL ID -->
              @if (guest(); as guestProfile) {
                <div class="flex items-center justify-between gap-3 rounded-2xl border border-brand-blue/20 bg-brand-blue-soft/65 px-4 py-3">
                  <div class="flex items-center gap-2.5">
                    <span
                      class="flex h-8 w-8 items-center justify-center rounded-full bg-brand-blue text-xs font-bold text-white"
                      aria-hidden="true"
                    >
                      {{ guestProfile.name.charAt(0).toUpperCase() }}
                    </span>
                    <div class="text-sm">
                      <span class="text-ink-muted">Khách mời: </span>
                      <strong class="font-semibold text-brand-blue-deep">{{ guestProfile.name }}</strong>
                    </div>
                  </div>
                  <span class="font-mono text-[11px] tracking-wider text-brand-blue uppercase">
                    Đã nhận diện
                  </span>
                </div>
              }

              <!-- Attendance Choice Cards -->
              <fieldset>
                <legend class="font-mono text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
                  Phản hồi của bạn *
                </legend>
                <div class="mt-3 grid gap-3.5 sm:grid-cols-2">
                  <button
                    type="button"
                    (click)="selectAttendance('yes')"
                    [attr.aria-pressed]="attending() === 'yes'"
                    class="flex cursor-pointer items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
                    [class]="
                      attending() === 'yes'
                        ? 'border-brand-blue bg-brand-blue-soft/75 shadow-xs'
                        : 'border-line bg-surface hover:border-brand-blue/40'
                    "
                  >
                    <span
                      class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
                      [class]="
                        attending() === 'yes'
                          ? 'border-brand-blue bg-brand-blue text-white'
                          : 'border-line bg-surface text-transparent'
                      "
                      aria-hidden="true"
                    >
                      <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                      </svg>
                    </span>
                    <div>
                      <span class="block font-display text-base font-semibold text-ink">
                        Có, mình sẽ tham dự!
                      </span>
                      <span class="mt-0.5 block text-xs text-ink-muted">
                        Hẹn gặp bạn ở buổi lễ và cùng chụp thật nhiều ảnh.
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    (click)="selectAttendance('no')"
                    [attr.aria-pressed]="attending() === 'no'"
                    class="flex cursor-pointer items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                    [class]="
                      attending() === 'no'
                        ? 'border-brand-red bg-brand-red-soft/75 shadow-xs'
                        : 'border-line bg-surface hover:border-brand-red/40'
                    "
                  >
                    <span
                      class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
                      [class]="
                        attending() === 'no'
                          ? 'border-brand-red bg-brand-red text-white'
                          : 'border-line bg-surface text-transparent'
                      "
                      aria-hidden="true"
                    >
                      <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </span>
                    <div>
                      <span class="block font-display text-base font-semibold text-ink">
                        Tiếc quá, mình bận mất rồi
                      </span>
                      <span class="mt-0.5 block text-xs text-ink-muted">
                        Mình gửi lời chúc mừng từ xa đến bạn nhé!
                      </span>
                    </div>
                  </button>
                </div>
              </fieldset>

              <!-- Name Input (only shown when visiting without a guest ID in URL) -->
              @if (!guest()) {
                <div>
                  <label for="rsvp-name" class="block text-sm font-medium text-ink">
                    Tên của bạn <span class="text-brand-red">*</span>
                  </label>
                  <input
                    id="rsvp-name"
                    name="guestName"
                    type="text"
                    required
                    [ngModel]="guestName()"
                    (ngModelChange)="guestName.set($event)"
                    (blur)="nameTouched.set(true)"
                    placeholder="VD: Minh Anh"
                    class="mt-1.5 block w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand-blue focus:bg-surface focus:ring-2 focus:ring-brand-blue/20 focus:outline-none"
                  />
                  @if (nameTouched() && !guestName().trim()) {
                    <p class="mt-1.5 text-xs font-medium text-brand-red" role="alert">
                      Vui lòng nhập tên để mình biết ai đang xác nhận nhé.
                    </p>
                  }
                </div>
              }
              <!-- Optional short note -->
              <div>
                <label for="rsvp-note" class="block text-sm font-medium text-ink">
                  Lời nhắn thêm <span class="text-ink-muted">(Không bắt buộc)</span>
                </label>
                <textarea
                  id="rsvp-note"
                  name="note"
                  rows="2"
                  [ngModel]="note()"
                  (ngModelChange)="note.set($event)"
                  placeholder="Bạn có thể nhắn giờ dự kiến tới hoặc lời nhắn nhanh cho mình..."
                  class="mt-1.5 block w-full resize-none rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand-blue focus:bg-surface focus:ring-2 focus:ring-brand-blue/20 focus:outline-none"
                ></textarea>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                @if (submitError()) {
                  <p class="text-xs font-medium text-brand-red" role="alert">
                    {{ submitError() }}
                  </p>
                } @else {
                  <p class="text-xs text-ink-muted">
                    Thông tin xác nhận sẽ được gửi trực tiếp đến chủ nhân buổi lễ.
                  </p>
                }
                <button
                  type="submit"
                  [disabled]="submitting()"
                  class="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-blue px-7 py-3 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-brand-blue-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                >
                  @if (submitting()) {
                    Đang gửi...
                  } @else {
                    Gửi xác nhận
                  }
                  <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
                  </svg>
                </button>
              </div>
            </form>
          }
        </div>
      </div>
    </section>
  `,
})
export class RsvpFormComponent {
  private readonly store = inject(InvitationStoreService);

  readonly guest = input<GuestProfile | null>(null);
  readonly guestStatus = input<GuestSubmissionStatus | null>(null);

  readonly attending = signal<AttendanceChoice>('yes');
  readonly guestName = signal('');
  readonly guestCount = signal(1);
  readonly note = signal('');
  readonly nameTouched = signal(false);
  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);
  readonly submitted = signal(false);
  readonly editing = signal(false);
  readonly lastChoice = signal<AttendanceChoice>('yes');

  readonly resolvedName = computed(() => this.guest()?.name ?? this.guestName().trim());

  constructor() {
    effect(() => {
      const status = this.guestStatus();
      const guestId = this.guest()?.id;

      if (status?.hasRsvp && status.attending) {
        this.attending.set(status.attending);
        this.lastChoice.set(status.attending);
        this.guestCount.set(status.guestCount || 1);
        this.note.set(status.note || '');
        this.submitted.set(true);
        return;
      }

      const local = this.store.getLocalRsvp(guestId);
      if (local) {
        this.attending.set(local.attending);
        this.lastChoice.set(local.attending);
        this.guestCount.set(local.guestCount || 1);
        this.submitted.set(true);
      }
    });
  }

  selectAttendance(choice: AttendanceChoice): void {
    this.attending.set(choice);
  }

  scrollTo(sectionId: string): void {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }

  async onSubmit(): Promise<void> {
    this.nameTouched.set(true);
    this.submitError.set(null);
    const finalName = this.resolvedName();
    if (!finalName || this.submitting()) {
      return;
    }

    const choice = this.attending();
    this.submitting.set(true);
    const result = await this.store.saveRsvp({
      guestId: this.guest()?.id,
      guestName: finalName,
      attending: choice,
      guestCount: choice === 'yes' ? this.guestCount() : 0,
      note: this.note().trim(),
    });
    this.submitting.set(false);

    if (!result.ok) {
      if (result.alreadySubmitted) {
        this.lastChoice.set(choice);
        this.submitted.set(true);
        return;
      }
      this.submitError.set(result.error);
      return;
    }

    this.lastChoice.set(choice);
    this.submitted.set(true);
  }
}
