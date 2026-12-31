import { Component, OnDestroy, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GuestProfile, GuestSubmissionStatus, MessageVisibility } from '../../models/invitation.model';
import { InvitationStoreService } from '../../services/invitation-store.service';
import { VoiceRecorderService } from '../../services/voice-recorder.service';

@Component({
  selector: 'app-voice-guestbook',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section id="voice-guestbook" class="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-22">
      <div class="mx-auto max-w-2xl text-center">
        <p class="font-mono text-xs font-semibold tracking-[0.18em] text-brand-red uppercase">
          03 &middot; Góc Lưu Giữ Giọng Nói
        </p>
        <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Gửi Lời Chúc Bằng Giọng Nói
        </h2>
        <p class="mt-3 text-base text-ink-muted">
          Một góc nhỏ đặc biệt để bạn thu âm lời chúc mừng (tối đa 60 giây) làm kỷ niệm. Bạn có thể tùy chọn đăng công khai lên tường lời chúc hoặc gửi riêng tư chỉ mình mình nghe.
        </p>
      </div>

      <div class="mt-10 overflow-hidden rounded-3xl border border-line bg-surface shadow-lg shadow-brand-blue/8">
        <!-- Studio header strip -->
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-brand-blue-deep px-6 py-4 text-white">
          <div class="flex items-center gap-2.5">
            <span
              class="h-2.5 w-2.5 rounded-full"
              [class]="
                recorder.status() === 'recording'
                  ? 'bg-brand-red-bright animate-pulse'
                  : 'bg-white/60'
              "
              aria-hidden="true"
            ></span>
            <span class="font-mono text-xs font-semibold tracking-[0.14em] uppercase">
              @switch (recorder.status()) {
                @case ('recording') { Đang thu âm trực tiếp }
                @case ('recorded') { Đã thu âm — Sẵn sàng gửi }
                @case ('requesting') { Đang xin quyền Micro... }
                @default { Phòng thu lời chúc tốt nghiệp }
              }
            </span>
          </div>
          <span class="font-mono text-xs text-white/80">
            {{ formattedTimer() }} / 01:00
          </span>
        </div>

        <div class="p-6 sm:p-9">
          @if (alreadySent()) {
            <!-- Locked State: One voice wish per guest -->
            <div class="py-6 text-center">
              <div
                class="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
                [class]="
                  sentVisibility() === 'private'
                    ? 'bg-brand-red-soft text-brand-red'
                    : 'bg-brand-blue-soft text-brand-blue'
                "
              >
                <svg class="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
              </div>

              <h3 class="mt-4 font-display text-2xl font-bold text-ink">
                Cảm ơn {{ resolvedSenderName() || 'bạn' }} đã gửi lời chúc mừng!
              </h3>

              <p class="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                @if (sentVisibility() === 'private') {
                  Lời chúc riêng tư của bạn đã được cất giữ cẩn thận trong hộp thư của mình và hoàn toàn ẩn khỏi tường công khai.
                } @else {
                  Lời chúc của bạn đã được lưu giữ và hiển thị trên Tường Lời Chúc Công Khai bên dưới!
                }
              </p>

              <p class="mt-3 font-mono text-xs text-ink-muted">
                Mỗi khách mời chỉ gửi lời chúc 1 lần.
              </p>
            </div>
          } @else {
            <form (ngSubmit)="onSend()" novalidate class="space-y-7">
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
                    <span class="text-ink-muted">Gửi lời chúc với tên: </span>
                    <strong class="font-semibold text-brand-blue-deep">{{ guestProfile.name }}</strong>
                  </div>
                </div>
                <span class="font-mono text-[11px] tracking-wider text-brand-blue uppercase">
                  Đã nhận diện
                </span>
              </div>
            }

            <!-- Step A: Interactive Voice Recorder Stage -->
            <div class="rounded-2xl border border-line bg-canvas p-5 sm:p-7">
              <div class="flex flex-col items-center text-center">
                <!-- Microphone / Stop Control -->
                @if (recorder.status() === 'idle' || recorder.status() === 'error' || recorder.status() === 'requesting') {
                  <button
                    type="button"
                    (click)="recorder.startRecording()"
                    [disabled]="recorder.status() === 'requesting'"
                    aria-label="Bắt đầu ghi âm lời chúc"
                    class="group relative flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-brand-red text-white shadow-lg shadow-brand-red/25 transition-transform duration-200 hover:scale-105 hover:bg-brand-red-bright focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-red disabled:cursor-wait disabled:opacity-60"
                  >
                    <svg class="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
                    </svg>
                  </button>
                  <p class="mt-4 font-display text-lg font-semibold text-ink">
                    Nhấn vào micro để bắt đầu ghi âm
                  </p>
                  <p class="mt-1 text-xs text-ink-muted">
                    Chia sẻ bất cứ điều gì bạn muốn nhắn nhủ &mdash; bạn có thể nghe lại hoặc thu lại trước khi gửi.
                  </p>
                }

                @if (recorder.status() === 'recording') {
                  <div class="relative flex items-center justify-center">
                    <span
                      class="animate-pulse-ring absolute h-20 w-20 rounded-full bg-brand-red/35"
                      aria-hidden="true"
                    ></span>
                    <button
                      type="button"
                      (click)="recorder.stopRecording()"
                      aria-label="Dừng ghi âm"
                      class="relative flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-brand-red text-white shadow-lg shadow-brand-red/30 transition-colors hover:bg-brand-red-bright focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-red"
                    >
                      <span class="h-6 w-6 rounded-sm bg-white" aria-hidden="true"></span>
                    </button>
                  </div>

                  <!-- Live Waveform Visualizer -->
                  <div
                    class="mt-6 flex h-14 w-full max-w-md items-center justify-center gap-1.5"
                    aria-hidden="true"
                  >
                    @for (bar of recorder.liveBars(); track $index) {
                      <span
                        class="w-1.5 rounded-full bg-brand-blue transition-all duration-75"
                        [style.height.%]="bar"
                      ></span>
                    }
                  </div>

                  <p class="mt-3 font-mono text-sm font-semibold text-brand-red">
                    Đang ghi âm... {{ formattedTimer() }} (Nhấn nút vuông để dừng)
                  </p>
                }

                @if (recorder.status() === 'recorded' && recorder.recordedUrl()) {
                  <div class="w-full max-w-xl rounded-2xl border border-brand-blue/20 bg-surface p-4 shadow-sm sm:p-5">
                    <!-- Top status bar -->
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-4">
                      <span class="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-wide text-brand-blue-deep uppercase">
                        <span
                          class="h-2 w-2 rounded-full"
                          [class]="isPreviewPlaying() ? 'bg-brand-red animate-pulse' : 'bg-brand-blue'"
                          aria-hidden="true"
                        ></span>
                        @if (isPreviewPlaying()) {
                          Đang phát bản ghi âm
                        } @else {
                          Bản ghi âm đã sẵn sàng
                        }
                      </span>

                      <button
                        type="button"
                        (click)="onRetake()"
                        class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-brand-red/25 bg-brand-red-soft/70 px-3 py-1 text-xs font-semibold text-brand-red transition-colors hover:border-brand-red hover:bg-brand-red hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                      >
                        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
                        </svg>
                        Thu lại
                      </button>
                    </div>

                    <!-- Custom HCMUTE Waveform Audio Player -->
                    <div class="flex items-center gap-3.5 rounded-2xl border border-line bg-canvas px-4 py-3.5">
                      <button
                        type="button"
                        (click)="togglePreviewPlayback()"
                        [attr.aria-label]="isPreviewPlaying() ? 'Tạm dừng nghe lại' : 'Nghe lại bản ghi âm'"
                        class="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full text-white shadow-sm transition-all duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2"
                        [class]="
                          isPreviewPlaying()
                            ? 'bg-brand-red hover:bg-brand-red-bright focus-visible:outline-brand-red'
                            : 'bg-brand-blue hover:bg-brand-blue-deep focus-visible:outline-brand-blue'
                        "
                      >
                        @if (isPreviewPlaying()) {
                          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path fill-rule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clip-rule="evenodd" />
                          </svg>
                        } @else {
                          <svg class="ml-0.5 h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path fill-rule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clip-rule="evenodd" />
                          </svg>
                        }
                      </button>

                      <!-- Interactive Scrubbable Waveform -->
                      <div class="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div
                          class="flex h-10 cursor-pointer items-center gap-[3px]"
                          role="slider"
                          tabindex="0"
                          aria-label="Thanh tua bản ghi âm"
                          [attr.aria-valuemin]="0"
                          [attr.aria-valuemax]="recorder.recordedDuration()"
                          [attr.aria-valuenow]="previewCurrentSec()"
                          (click)="seekPreview($event)"
                        >
                          @for (bar of previewWaveform(); track $index) {
                            <span
                              class="flex-1 rounded-full transition-colors duration-150"
                              [style.height.%]="bar"
                              [class]="
                                ($index / previewWaveform().length) < previewProgress()
                                  ? 'bg-brand-red'
                                  : 'bg-brand-blue/25 hover:bg-brand-blue/45'
                              "
                            ></span>
                          }
                        </div>

                        <div class="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                          <span class="font-semibold text-brand-blue-deep">{{ formattedPreviewCurrent() }}</span>
                          <span>{{ formattedRecordedDuration() }}</span>
                        </div>
                      </div>
                    </div>

                    <p class="mt-3 text-left text-xs text-ink-muted">
                      Nhấn nút phát để nghe lại hoặc bấm trực tiếp lên sóng âm để tua nhanh.
                    </p>
                  </div>
                }

                @if (recorder.errorMessage()) {
                  <p class="mt-4 max-w-md rounded-xl border border-brand-red/30 bg-brand-red-soft px-4 py-2.5 text-xs font-medium text-brand-red" role="alert">
                    {{ recorder.errorMessage() }}
                  </p>
                }
              </div>
            </div>

            <!-- Step B: Sender Name (only when no guest ID in URL) & Optional Caption -->
            @if (!guest()) {
              <div>
                <label for="voice-name" class="block text-sm font-medium text-ink">
                  Tên của bạn <span class="text-brand-red">*</span>
                </label>
                <input
                  id="voice-name"
                  name="senderName"
                  type="text"
                  required
                  [ngModel]="senderName()"
                  (ngModelChange)="senderName.set($event)"
                  (blur)="nameTouched.set(true)"
                  placeholder="VD: Hoàng Nam"
                  class="mt-1.5 block w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand-blue focus:bg-surface focus:ring-2 focus:ring-brand-blue/20 focus:outline-none"
                />
                @if (nameTouched() && !senderName().trim()) {
                  <p class="mt-1.5 text-xs font-medium text-brand-red" role="alert">
                    Vui lòng nhập tên của bạn để mình biết ai đã gửi lời chúc nhé.
                  </p>
                }
              </div>
            }

            <div>
              <label for="voice-note" class="block text-sm font-medium text-ink">
                Lời nhắn ngắn kèm theo <span class="text-ink-muted">(Không bắt buộc, hoặc dùng khi không tiện ghi âm)</span>
              </label>
              <textarea
                id="voice-note"
                name="textNote"
                rows="2"
                [ngModel]="textNote()"
                (ngModelChange)="textNote.set($event)"
                placeholder="Viết thêm vài dòng chúc mừng kèm với đoạn ghi âm của bạn..."
                class="mt-1.5 block w-full resize-none rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-ink-muted/60 focus:border-brand-blue focus:bg-surface focus:ring-2 focus:ring-brand-blue/20 focus:outline-none"
              ></textarea>
            </div>

            <!-- Step C (Section 5): Public vs Private Visibility Choice -->
            <fieldset>
              <legend class="font-mono text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
                Chế độ hiển thị lời chúc *
              </legend>
              <div class="mt-3 grid gap-3.5 sm:grid-cols-2">
                <button
                  type="button"
                  (click)="visibility.set('public')"
                  [attr.aria-pressed]="visibility() === 'public'"
                  class="flex cursor-pointer items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
                  [class]="
                    visibility() === 'public'
                      ? 'border-brand-blue bg-brand-blue-soft/75 shadow-xs'
                      : 'border-line bg-surface hover:border-brand-blue/40'
                  "
                >
                  <span
                    class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    [class]="
                      visibility() === 'public'
                        ? 'bg-brand-blue text-white'
                        : 'bg-canvas text-ink-muted'
                    "
                    aria-hidden="true"
                  >
                    <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418" />
                    </svg>
                  </span>
                  <div>
                    <span class="block font-display text-base font-semibold text-ink">
                      Công khai &mdash; Đăng lên Tường
                    </span>
                    <span class="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                      Hiển thị trên Tường Lời Chúc bên dưới để mọi người cùng lắng nghe và chung vui.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  (click)="visibility.set('private')"
                  [attr.aria-pressed]="visibility() === 'private'"
                  class="flex cursor-pointer items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                  [class]="
                    visibility() === 'private'
                      ? 'border-brand-red bg-brand-red-soft/75 shadow-xs'
                      : 'border-line bg-surface hover:border-brand-red/40'
                  "
                >
                  <span
                    class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    [class]="
                      visibility() === 'private'
                        ? 'bg-brand-red text-white'
                        : 'bg-canvas text-ink-muted'
                    "
                    aria-hidden="true"
                  >
                    <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                    </svg>
                  </span>
                  <div>
                    <span class="block font-display text-base font-semibold text-ink">
                      Riêng tư &mdash; Chỉ mình mình nghe
                    </span>
                    <span class="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                      Gửi thẳng vào hộp thư riêng của mình, hoàn toàn ẩn khỏi tường công khai.
                    </span>
                  </div>
                </button>
              </div>
            </fieldset>

            @if (formError()) {
              <p class="text-sm font-medium text-brand-red" role="alert">
                {{ formError() }}
              </p>
            }

            <div class="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              <div class="flex items-center gap-2 text-xs text-ink-muted">
                @if (visibility() === 'private') {
                  <svg class="h-4 w-4 text-brand-red" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                  </svg>
                  <span>Lời chúc sẽ được gửi ở chế độ <strong>Riêng tư</strong></span>
                } @else {
                  <svg class="h-4 w-4 text-brand-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3" />
                  </svg>
                  <span>Lời chúc sẽ xuất hiện trên <strong>Tường Công Khai</strong></span>
                }
              </div>

              <button
                type="submit"
                [disabled]="recorder.status() === 'recording' || submitting()"
                class="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm font-semibold text-white shadow-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                [class]="
                  visibility() === 'private'
                    ? 'bg-brand-red hover:bg-brand-red-bright focus-visible:outline-brand-red'
                    : 'bg-brand-blue hover:bg-brand-blue-deep focus-visible:outline-brand-blue'
                "
              >
                @if (submitting()) {
                  Đang tải lên...
                } @else if (visibility() === 'private') {
                  Gửi riêng tư
                } @else {
                  Đăng lên Tường Lời Chúc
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
export class VoiceGuestbookComponent implements OnDestroy {
  readonly recorder = inject(VoiceRecorderService);
  private readonly store = inject(InvitationStoreService);

  readonly guest = input<GuestProfile | null>(null);
  readonly guestStatus = input<GuestSubmissionStatus | null>(null);
  readonly alreadySent = signal(false);
  readonly sentVisibility = signal<MessageVisibility>('public');

  readonly senderName = signal('');
  readonly textNote = signal('');
  readonly visibility = signal<MessageVisibility>('public');
  readonly nameTouched = signal(false);
  readonly submitting = signal(false);
  readonly formError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const status = this.guestStatus();
      const guestId = this.guest()?.id;

      if (status && status.voiceCount > 0) {
        this.alreadySent.set(true);
        if (status.lastVoiceVisibility) {
          this.sentVisibility.set(status.lastVoiceVisibility);
        }
        return;
      }

      const local = this.store.getLocalVoice(guestId);
      if (local) {
        this.alreadySent.set(true);
        this.sentVisibility.set(local.visibility);
      }
    });
  }

  // Custom preview audio player state
  readonly isPreviewPlaying = signal(false);
  readonly previewProgress = signal(0);
  readonly previewCurrentSec = signal(0);
  private previewAudio: HTMLAudioElement | null = null;
  private previewAudioSrc: string | null = null;

  readonly resolvedSenderName = computed(() => this.guest()?.name ?? this.senderName().trim());
  readonly formattedTimer = computed(() => this.formatSeconds(this.recorder.elapsedSeconds()));
  readonly formattedRecordedDuration = computed(() =>
    this.formatSeconds(this.recorder.recordedDuration())
  );
  readonly formattedPreviewCurrent = computed(() => this.formatSeconds(this.previewCurrentSec()));
  readonly previewWaveform = computed(() => {
    const wave = this.recorder.recordedWaveform();
    return wave.length > 0
      ? wave
      : [26, 44, 62, 48, 70, 56, 80, 64, 46, 58, 72, 52, 40, 66, 74, 54, 42, 60, 48, 36, 50, 44, 34, 24];
  });

  togglePreviewPlayback(): void {
    const url = this.recorder.recordedUrl();
    if (!url) {
      return;
    }

    if (this.previewAudio && this.previewAudioSrc === url) {
      if (this.isPreviewPlaying()) {
        this.previewAudio.pause();
        this.isPreviewPlaying.set(false);
      } else {
        this.previewAudio.play().catch(() => this.stopPreviewAudio());
        this.isPreviewPlaying.set(true);
      }
      return;
    }

    this.stopPreviewAudio();
    const audio = new Audio(url);
    this.previewAudio = audio;
    this.previewAudioSrc = url;

    audio.ontimeupdate = () => {
      const total =
        audio.duration && isFinite(audio.duration)
          ? audio.duration
          : Math.max(1, this.recorder.recordedDuration());
      this.previewCurrentSec.set(Math.floor(audio.currentTime));
      this.previewProgress.set(Math.min(1, audio.currentTime / total));
    };

    audio.onended = () => {
      this.isPreviewPlaying.set(false);
      this.previewProgress.set(0);
      this.previewCurrentSec.set(0);
    };

    audio.onerror = () => this.stopPreviewAudio();

    audio
      .play()
      .then(() => this.isPreviewPlaying.set(true))
      .catch(() => this.stopPreviewAudio());
  }

  seekPreview(event: MouseEvent): void {
    const container = event.currentTarget as HTMLElement | null;
    if (!container) {
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    this.previewProgress.set(ratio);

    const fallbackTotal = Math.max(1, this.recorder.recordedDuration());
    if (this.previewAudio && this.previewAudio.duration && isFinite(this.previewAudio.duration)) {
      this.previewAudio.currentTime = ratio * this.previewAudio.duration;
      this.previewCurrentSec.set(Math.floor(this.previewAudio.currentTime));
    } else {
      this.previewCurrentSec.set(Math.floor(ratio * fallbackTotal));
    }
  }

  onRetake(): void {
    this.stopPreviewAudio();
    this.recorder.reset();
  }

  async onSend(): Promise<void> {
    this.stopPreviewAudio();
    this.nameTouched.set(true);
    this.formError.set(null);

    const name = this.resolvedSenderName();
    if (!name || this.submitting()) {
      return;
    }

    const hasAudio = this.recorder.status() === 'recorded' && !!this.recorder.recordedUrl();
    const note = this.textNote().trim();

    if (!hasAudio && !note) {
      this.formError.set('Bạn hãy ghi âm lời chúc hoặc viết vài dòng ngắn trước khi gửi nhé.');
      return;
    }

    const chosenVisibility = this.visibility();
    const audioBlob = hasAudio ? this.recorder.recordedBlob() : null;
    const localAudioUrl = hasAudio ? this.recorder.recordedUrl() : null;
    const durationSec = hasAudio ? this.recorder.recordedDuration() : 0;
    const waveform =
      hasAudio && this.recorder.recordedWaveform().length > 0
        ? this.recorder.recordedWaveform()
        : [26, 44, 62, 48, 70, 56, 80, 64, 46, 58, 72, 52, 40, 66, 74, 54, 42, 60, 48, 36, 50, 44, 34, 24];

    this.submitting.set(true);
    const result = await this.store.addVoiceMessage({
      guestId: this.guest()?.id,
      senderName: name,
      visibility: chosenVisibility,
      durationSec,
      audioBlob,
      localAudioUrl,
      waveform,
      textNote: note || undefined,
    });
    this.submitting.set(false);

    if (!result.ok) {
      if (result.alreadySubmitted) {
        this.sentVisibility.set(chosenVisibility);
        this.alreadySent.set(true);
        this.recorder.reset();
        return;
      }
      this.formError.set(result.error);
      return;
    }

    this.sentVisibility.set(chosenVisibility);
    this.alreadySent.set(true);
    this.senderName.set('');
    this.textNote.set('');
    this.nameTouched.set(false);
    this.recorder.reset();
  }

  ngOnDestroy(): void {
    this.stopPreviewAudio();
  }

  private stopPreviewAudio(): void {
    if (this.previewAudio) {
      this.previewAudio.pause();
      this.previewAudio = null;
      this.previewAudioSrc = null;
    }
    this.isPreviewPlaying.set(false);
    this.previewProgress.set(0);
    this.previewCurrentSec.set(0);
  }

  private formatSeconds(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
}
