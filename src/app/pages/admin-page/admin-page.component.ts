import { Component, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GRADUATION_INFO } from '../../data/invitation.data';
import { GuestProfile, HostVoiceClip, VoiceMessage } from '../../models/invitation.model';
import { GuestLookupService } from '../../services/guest-lookup.service';
import { InvitationStoreService } from '../../services/invitation-store.service';
import { SupabaseService } from '../../services/supabase.service';
import { VoiceRecorderService } from '../../services/voice-recorder.service';

type AdminTab = 'voices' | 'rsvps' | 'guests';
type VoiceFilter = 'all' | 'private' | 'public';
type GuestFilter = 'all' | 'pending' | 'confirmed' | 'voiced';

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-canvas text-ink">
      <!-- Top Bar -->
      <header class="border-b border-line bg-surface">
        <div class="h-1.5 w-full bg-gradient-to-r from-brand-blue-deep via-brand-blue to-brand-red"></div>
        <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div class="flex items-center gap-3">
            <img
              [src]="info.logoUrl"
              [alt]="'Logo ' + info.universityShort"
              class="h-9 w-9 rounded-lg object-cover ring-1 ring-brand-blue/20"
            />
            <div>
              <p class="font-mono text-[11px] font-semibold tracking-[0.18em] text-brand-blue uppercase">
                Quản trị thiệp mời
              </p>
              <h1 class="font-display text-base font-bold text-ink">
                {{ info.graduateName }}
              </h1>
            </div>
          </div>

          <div class="flex items-center gap-2.5">
            <a
              routerLink="/"
              class="inline-flex min-h-10 items-center rounded-xl border border-line bg-canvas px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-blue hover:text-brand-blue"
            >
              Xem thiệp mời
            </a>
            @if (supabase.isAuthenticated()) {
              <button
                type="button"
                (click)="onSignOut()"
                class="inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-brand-red/25 bg-brand-red-soft px-3.5 py-2 text-xs font-semibold text-brand-red transition-colors hover:bg-brand-red hover:text-white"
              >
                Đăng xuất
              </button>
            }
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        @if (!supabase.authReady()) {
          <div class="mx-auto max-w-md rounded-3xl border border-line bg-surface p-8 text-center text-sm text-ink-muted">
            Đang kiểm tra phiên đăng nhập...
          </div>
        } @else if (!supabase.isAuthenticated()) {
          <!-- Admin Sign-In Form -->
          <div class="mx-auto max-w-md rounded-3xl border border-line bg-surface p-7 shadow-lg shadow-brand-blue/8 sm:p-9">
            <p class="font-mono text-xs font-semibold tracking-[0.18em] text-brand-red uppercase">
              Khu vực riêng tư
            </p>
            <h2 class="mt-2 font-display text-2xl font-bold text-ink">
              Đăng nhập Quản trị
            </h2>
            <p class="mt-2 text-sm text-ink-muted">
              Đăng nhập bằng tài khoản Supabase Auth của bạn để xem danh sách RSVP, quản lý link khách mời và nghe các lời chúc <strong>Riêng tư</strong>.
            </p>

            <form (ngSubmit)="onSignIn()" class="mt-6 space-y-4">
              <div>
                <label for="admin-email" class="block text-sm font-medium text-ink">Email</label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  required
                  autocomplete="email"
                  [ngModel]="email()"
                  (ngModelChange)="email.set($event)"
                  placeholder="you@example.com"
                  class="mt-1.5 block w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink focus:border-brand-blue focus:bg-surface focus:ring-2 focus:ring-brand-blue/20 focus:outline-none"
                />
              </div>

              <div>
                <label for="admin-password" class="block text-sm font-medium text-ink">Mật khẩu</label>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  required
                  autocomplete="current-password"
                  [ngModel]="password()"
                  (ngModelChange)="password.set($event)"
                  placeholder="••••••••"
                  class="mt-1.5 block w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink focus:border-brand-blue focus:bg-surface focus:ring-2 focus:ring-brand-blue/20 focus:outline-none"
                />
              </div>

              @if (authError()) {
                <p class="rounded-xl border border-brand-red/30 bg-brand-red-soft px-3.5 py-2.5 text-xs font-medium text-brand-red" role="alert">
                  {{ authError() }}
                </p>
              }

              <button
                type="submit"
                [disabled]="signingIn()"
                class="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-brand-blue px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-blue-deep disabled:cursor-wait disabled:opacity-60"
              >
                @if (signingIn()) {
                  Đang đăng nhập...
                } @else {
                  Đăng nhập
                }
              </button>
            </form>
          </div>
        } @else {
          <!-- Authenticated Dashboard -->
          <div class="space-y-8">
            <!-- Summary Stats -->
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div class="rounded-2xl border border-line bg-surface p-5">
                <p class="font-mono text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
                  Tổng khách tham dự
                </p>
                <p class="mt-2 font-display text-3xl font-bold text-brand-blue-deep">
                  {{ store.attendingTotalGuests() }}
                </p>
                <p class="mt-1 text-xs text-ink-muted">
                  Từ {{ store.attendingCount() }} phản hồi tham dự
                </p>
              </div>

              <div class="rounded-2xl border border-line bg-surface p-5">
                <p class="font-mono text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
                  Bận không tham dự
                </p>
                <p class="mt-2 font-display text-3xl font-bold text-ink">
                  {{ store.declinedCount() }}
                </p>
                <p class="mt-1 text-xs text-ink-muted">Tổng cộng {{ store.adminRsvps().length }} phản hồi</p>
              </div>

              <div class="rounded-2xl border border-brand-red/25 bg-brand-red-soft/50 p-5">
                <p class="font-mono text-[11px] font-semibold tracking-[0.16em] text-brand-red uppercase">
                  Lời chúc Riêng tư
                </p>
                <p class="mt-2 font-display text-3xl font-bold text-brand-red">
                  {{ store.privateVoicesCount() }}
                </p>
                <p class="mt-1 text-xs text-ink-muted">Chỉ hiển thị tại trang quản trị này</p>
              </div>

              <div class="rounded-2xl border border-line bg-surface p-5">
                <p class="font-mono text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
                  Lời chúc Công khai
                </p>
                <p class="mt-2 font-display text-3xl font-bold text-brand-blue">
                  {{ publicVoicesCount() }}
                </p>
                <p class="mt-1 text-xs text-ink-muted">Đang hiển thị trên Tường Lời Chúc</p>
              </div>
            </div>

            <!-- Tabs & Refresh -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="activeTab.set('voices')"
                  class="cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
                  [class]="
                    activeTab() === 'voices'
                      ? 'bg-brand-blue text-white'
                      : 'border border-line bg-surface text-ink-muted hover:text-ink'
                  "
                >
                  Lời chúc ({{ store.adminVoices().length }})
                </button>
                <button
                  type="button"
                  (click)="activeTab.set('rsvps')"
                  class="cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
                  [class]="
                    activeTab() === 'rsvps'
                      ? 'bg-brand-blue text-white'
                      : 'border border-line bg-surface text-ink-muted hover:text-ink'
                  "
                >
                  Xác nhận RSVP ({{ store.adminRsvps().length }})
                </button>
                <button
                  type="button"
                  (click)="activeTab.set('guests')"
                  class="cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition-colors"
                  [class]="
                    activeTab() === 'guests'
                      ? 'bg-brand-blue text-white'
                      : 'border border-line bg-surface text-ink-muted hover:text-ink'
                  "
                >
                  Link khách mời ({{ guests().length }})
                </button>
              </div>

              <button
                type="button"
                (click)="refreshAll()"
                [disabled]="store.loadingAdmin()"
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand-blue hover:text-brand-blue disabled:opacity-50"
              >
                Làm mới dữ liệu
              </button>
            </div>

            <!-- TAB 1: VOICE MESSAGES (PUBLIC + PRIVATE) -->
            @if (activeTab() === 'voices') {
              <div class="space-y-5">
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    (click)="voiceFilter.set('all')"
                    class="cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors"
                    [class]="
                      voiceFilter() === 'all'
                        ? 'bg-ink text-white'
                        : 'border border-line bg-surface text-ink-muted hover:text-ink'
                    "
                  >
                    Tất cả ({{ store.adminVoices().length }})
                  </button>
                  <button
                    type="button"
                    (click)="voiceFilter.set('private')"
                    class="cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors"
                    [class]="
                      voiceFilter() === 'private'
                        ? 'bg-brand-red text-white'
                        : 'border border-brand-red/25 bg-brand-red-soft text-brand-red'
                    "
                  >
                    Riêng tư ({{ store.privateVoicesCount() }})
                  </button>
                  <button
                    type="button"
                    (click)="voiceFilter.set('public')"
                    class="cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors"
                    [class]="
                      voiceFilter() === 'public'
                        ? 'bg-brand-blue text-white'
                        : 'border border-brand-blue/25 bg-brand-blue-soft text-brand-blue-deep'
                    "
                  >
                    Công khai ({{ publicVoicesCount() }})
                  </button>
                </div>

                @if (filteredVoices().length === 0) {
                  <div class="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-sm text-ink-muted">
                    Chưa có lời chúc nào trong mục này.
                  </div>
                } @else {
                  <div class="grid gap-5 md:grid-cols-2">
                    @for (msg of filteredVoices(); track msg.id) {
                      <article class="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-xs">
                        <div class="flex items-start justify-between gap-3">
                          <div>
                            <h3 class="font-display text-lg font-semibold text-ink">
                              {{ msg.senderName }}
                            </h3>
                            <p class="font-mono text-[11px] text-ink-muted">
                              {{ formatDateTime(msg.createdAt) }}
                              @if (msg.guestId) {
                                &middot; ID: {{ msg.guestId }}
                              }
                            </p>
                          </div>

                          <div class="flex items-center gap-2">
                            <span
                              class="rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold uppercase"
                              [class]="
                                msg.visibility === 'private'
                                  ? 'bg-brand-red-soft text-brand-red'
                                  : 'bg-brand-blue-soft text-brand-blue-deep'
                              "
                            >
                              {{ msg.visibility === 'private' ? 'Riêng tư' : 'Công khai' }}
                            </span>
                            <button
                              type="button"
                              (click)="onDeleteVoice(msg)"
                              aria-label="Xóa lời chúc"
                              class="cursor-pointer rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-brand-red-soft hover:text-brand-red"
                            >
                              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        @if (msg.audioUrl) {
                          <div class="mt-4 flex items-center gap-3 rounded-xl border border-line bg-canvas px-3.5 py-2.5">
                            <button
                              type="button"
                              (click)="togglePlay(msg)"
                              [attr.aria-label]="playingId() === msg.id ? 'Tạm dừng' : 'Phát ghi âm'"
                              class="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-colors"
                              [class]="
                                playingId() === msg.id
                                  ? 'bg-brand-red'
                                  : 'bg-brand-blue hover:bg-brand-blue-deep'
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

                            <div class="flex h-8 flex-1 items-center gap-[3px]" aria-hidden="true">
                              @for (bar of msg.waveform; track $index) {
                                <span
                                  class="flex-1 rounded-full transition-colors duration-150"
                                  [style.height.%]="bar"
                                  [class]="
                                    playingId() === msg.id && $index / msg.waveform.length <= playbackProgress()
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
                      </article>
                    }
                  </div>
                }
              </div>
            }

            <!-- TAB 2: RSVPs -->
            @if (activeTab() === 'rsvps') {
              @if (store.adminRsvps().length === 0) {
                <div class="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-sm text-ink-muted">
                  Chưa có phản hồi xác nhận tham dự nào.
                </div>
              } @else {
                <div class="space-y-3">
                  @for (rsvp of store.adminRsvps(); track rsvp.id) {
                    <article class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
                      <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-2.5">
                          <h3 class="font-display text-lg font-semibold text-ink">
                            {{ rsvp.guestName }}
                          </h3>
                          <span
                            class="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase"
                            [class]="
                              rsvp.attending === 'yes'
                                ? 'bg-brand-blue-soft text-brand-blue-deep'
                                : 'bg-brand-red-soft text-brand-red'
                            "
                          >
                            @if (rsvp.attending === 'yes') {
                              Tham dự ({{ rsvp.guestCount }} người)
                            } @else {
                              Không tham dự
                            }
                          </span>
                        </div>
                        @if (rsvp.note) {
                          <p class="mt-1.5 text-sm text-ink-muted">
                            &ldquo;{{ rsvp.note }}&rdquo;
                          </p>
                        }
                        <p class="mt-1 font-mono text-[11px] text-ink-muted">
                          {{ formatDateTime(rsvp.submittedAt) }}
                          @if (rsvp.guestId) {
                            &middot; ID: {{ rsvp.guestId }}
                          }
                        </p>
                      </div>

                      <button
                        type="button"
                        (click)="onDeleteRsvp(rsvp.id)"
                        aria-label="Xóa phản hồi RSVP"
                        class="cursor-pointer rounded-lg p-2 text-ink-muted transition-colors hover:bg-brand-red-soft hover:text-brand-red"
                      >
                        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                          <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                        </svg>
                      </button>
                    </article>
                  }
                </div>
              }
            }

            <!-- TAB 3: GUEST LINKS MANAGER -->
            @if (activeTab() === 'guests') {
              <div class="space-y-6">
                <!-- Default Host Voice Invitation Card -->
                <div class="rounded-2xl border border-brand-blue/25 bg-brand-blue-soft/45 p-5">
                  <div class="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p class="font-mono text-[11px] font-semibold tracking-[0.16em] text-brand-blue-deep uppercase">
                        Lời mời giọng nói chung (Mặc định)
                      </p>
                      <p class="mt-1 text-sm text-ink-muted">
                        Dùng cho khách mở link chung hoặc chưa có lời nhắn riêng. Nếu bạn ghi âm riêng cho một người, họ sẽ nghe bản ghi âm riêng của mình.
                      </p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                      @if (defaultHostVoice(); as defVoice) {
                        <button
                          type="button"
                          (click)="toggleUrlPlay('host-default', defVoice.audioUrl, defVoice.durationSec)"
                          class="cursor-pointer rounded-xl border border-brand-blue/30 bg-surface px-3.5 py-2 text-xs font-semibold text-brand-blue-deep transition-colors hover:bg-brand-blue hover:text-white"
                        >
                          {{ playingId() === 'host-default' ? 'Tạm dừng' : 'Nghe (' + formatDuration(defVoice.durationSec) + ')' }}
                        </button>
                        <button
                          type="button"
                          (click)="openHostRecorder('default', 'Lời mời giọng nói mặc định')"
                          class="cursor-pointer rounded-xl bg-brand-blue px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-deep"
                        >
                          Thu lại
                        </button>
                        <button
                          type="button"
                          (click)="onDeleteDefaultVoice()"
                          class="cursor-pointer rounded-xl border border-brand-red/25 bg-brand-red-soft px-3 py-2 text-xs font-semibold text-brand-red transition-colors hover:bg-brand-red hover:text-white"
                        >
                          Xóa
                        </button>
                      } @else {
                        <button
                          type="button"
                          (click)="openHostRecorder('default', 'Lời mời giọng nói mặc định')"
                          class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-blue px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-deep"
                        >
                          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
                          </svg>
                          Ghi âm lời mời chung
                        </button>
                      }
                    </div>
                  </div>
                </div>

                <!-- Inline Host Voice Recorder Studio (when active for default or a guest) -->
                @if (recordingTargetId()) {
                  <div class="rounded-2xl border-2 border-brand-red/35 bg-surface p-5 shadow-md">
                    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                      <div>
                        <p class="font-mono text-[11px] font-semibold tracking-wider text-brand-red uppercase">
                          Phòng thu của chủ nhân buổi lễ
                        </p>
                        <h3 class="font-display text-lg font-semibold text-ink">
                          {{ recordingTargetLabel() }}
                        </h3>
                      </div>
                      <div class="flex items-center gap-3">
                        <span class="font-mono text-xs font-semibold text-ink-muted">
                          {{ formatDuration(hostRecorder.elapsedSeconds()) }} / 01:00
                        </span>
                        <button
                          type="button"
                          (click)="closeHostRecorder()"
                          class="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold text-ink-muted hover:bg-canvas hover:text-ink"
                        >
                          Đóng
                        </button>
                      </div>
                    </div>

                    <div class="mt-4 flex flex-col items-center gap-4 text-center">
                      @if (hostRecorder.status() === 'idle' || hostRecorder.status() === 'error' || hostRecorder.status() === 'requesting') {
                        <button
                          type="button"
                          (click)="hostRecorder.startRecording()"
                          [disabled]="hostRecorder.status() === 'requesting'"
                          class="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-brand-red px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-red-bright disabled:opacity-60"
                        >
                          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
                          </svg>
                          Bắt đầu thu âm
                        </button>
                      }

                      @if (hostRecorder.status() === 'recording') {
                        <div class="flex h-12 w-full max-w-sm items-center justify-center gap-1.5" aria-hidden="true">
                          @for (bar of hostRecorder.liveBars(); track $index) {
                            <span
                              class="w-1.5 rounded-full bg-brand-red transition-all duration-75"
                              [style.height.%]="bar"
                            ></span>
                          }
                        </div>
                        <button
                          type="button"
                          (click)="hostRecorder.stopRecording()"
                          class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand-red px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-red-bright"
                        >
                          <span class="h-3.5 w-3.5 rounded-xs bg-white" aria-hidden="true"></span>
                          Dừng thu âm
                        </button>
                      }

                      @if (hostRecorder.status() === 'recorded' && hostRecorder.recordedUrl()) {
                        <div class="flex flex-wrap items-center justify-center gap-3">
                          <button
                            type="button"
                            (click)="toggleUrlPlay('host-preview', hostRecorder.recordedUrl()!, hostRecorder.recordedDuration())"
                            class="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-blue/30 bg-brand-blue-soft px-4 py-2 text-xs font-semibold text-brand-blue-deep hover:bg-brand-blue hover:text-white"
                          >
                            {{ playingId() === 'host-preview' ? 'Tạm dừng' : 'Nghe thử (' + formatDuration(hostRecorder.recordedDuration()) + ')' }}
                          </button>
                          <button
                            type="button"
                            (click)="hostRecorder.reset()"
                            class="inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-brand-red hover:text-brand-red"
                          >
                            Thu lại
                          </button>
                          <button
                            type="button"
                            (click)="saveRecordedHostVoice()"
                            [disabled]="savingHostVoice()"
                            class="inline-flex min-h-10 cursor-pointer items-center rounded-xl bg-brand-blue px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-blue-deep disabled:opacity-60"
                          >
                            {{ savingHostVoice() ? 'Đang tải lên...' : 'Lưu lời nhắn giọng nói' }}
                          </button>
                        </div>
                      }

                      @if (hostRecorder.errorMessage() || hostVoiceError()) {
                        <p class="text-xs font-medium text-brand-red" role="alert">
                          {{ hostRecorder.errorMessage() || hostVoiceError() }}
                        </p>
                      }
                    </div>
                  </div>
                }

                <form
                  (ngSubmit)="onAddGuest()"
                  class="grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-12 sm:items-end"
                >
                  <div class="sm:col-span-9">
                    <label for="new-guest-name" class="block text-sm font-medium text-ink">
                      Tên hiển thị của bạn bè *
                    </label>
                    <input
                      id="new-guest-name"
                      name="newGuestName"
                      type="text"
                      required
                      [ngModel]="newGuestName()"
                      (ngModelChange)="newGuestName.set($event)"
                      placeholder="VD: Nguyễn Minh Anh (UUID sẽ được hệ thống tự tạo)"
                      class="mt-1.5 block w-full rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm text-ink focus:border-brand-blue focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <div class="sm:col-span-3">
                    <button
                      type="submit"
                      [disabled]="savingGuest()"
                      class="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-deep disabled:opacity-60"
                    >
                      {{ savingGuest() ? 'Đang tạo...' : 'Tạo link mời' }}
                    </button>
                  </div>
                  @if (guestError()) {
                    <p class="text-xs font-medium text-brand-red sm:col-span-12" role="alert">
                      {{ guestError() }}
                    </p>
                  }
                </form>

                <!-- Guest Status Filter Pills -->
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    (click)="guestFilter.set('all')"
                    class="cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors"
                    [class]="
                      guestFilter() === 'all'
                        ? 'bg-ink text-white'
                        : 'border border-line bg-surface text-ink-muted hover:text-ink'
                    "
                  >
                    Tất cả ({{ guestRows().length }})
                  </button>
                  <button
                    type="button"
                    (click)="guestFilter.set('pending')"
                    class="cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors"
                    [class]="
                      guestFilter() === 'pending'
                        ? 'bg-brand-red text-white'
                        : 'border border-brand-red/25 bg-brand-red-soft text-brand-red'
                    "
                  >
                    Chưa phản hồi ({{ pendingGuestsCount() }})
                  </button>
                  <button
                    type="button"
                    (click)="guestFilter.set('confirmed')"
                    class="cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors"
                    [class]="
                      guestFilter() === 'confirmed'
                        ? 'bg-brand-blue text-white'
                        : 'border border-brand-blue/25 bg-brand-blue-soft text-brand-blue-deep'
                    "
                  >
                    Đã RSVP ({{ rsvpedGuestsCount() }})
                  </button>
                  <button
                    type="button"
                    (click)="guestFilter.set('voiced')"
                    class="cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors"
                    [class]="
                      guestFilter() === 'voiced'
                        ? 'bg-brand-blue-deep text-white'
                        : 'border border-line bg-surface text-ink-muted hover:text-ink'
                    "
                  >
                    Đã gửi lời chúc ({{ voicedGuestsCount() }})
                  </button>
                </div>

                <div class="grid gap-3 sm:grid-cols-2">
                  @for (row of filteredGuestRows(); track row.guest.id) {
                    <div class="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
                      <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                          <p class="font-display text-base font-semibold text-ink">{{ row.guest.name }}</p>
                          <p class="truncate font-mono text-[11px] text-brand-blue">
                            /invite/{{ row.guest.id }}
                          </p>
                        </div>
                        <div class="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            (click)="copyInviteLink(row.guest)"
                            class="cursor-pointer rounded-xl border border-brand-blue/25 bg-brand-blue-soft px-3 py-1.5 text-xs font-semibold text-brand-blue-deep transition-colors hover:bg-brand-blue hover:text-white"
                          >
                            {{ copiedGuestId() === row.guest.id ? 'Đã chép!' : 'Chép link' }}
                          </button>
                          <button
                            type="button"
                            (click)="onDeleteGuest(row.guest)"
                            aria-label="Xóa khách mời"
                            class="cursor-pointer rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-brand-red-soft hover:text-brand-red"
                          >
                            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      <!-- Per-guest RSVP & Voice Status Badges -->
                      <div class="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
                        @if (row.rsvp) {
                          <span
                            class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                            [class]="
                              row.rsvp.attending === 'yes'
                                ? 'bg-brand-blue-soft text-brand-blue-deep'
                                : 'bg-brand-red-soft text-brand-red'
                            "
                          >
                            @if (row.rsvp.attending === 'yes') {
                              ✓ Tham dự ({{ row.rsvp.guestCount }})
                            } @else {
                              ✕ Không tham dự
                            }
                          </span>
                        } @else {
                          <span class="rounded-full bg-canvas px-2.5 py-0.5 font-mono text-[11px] text-ink-muted ring-1 ring-line">
                            Chưa RSVP
                          </span>
                        }

                        @if (row.voiceCount > 0) {
                          <span class="inline-flex items-center gap-1 rounded-full bg-brand-blue-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-brand-blue-deep">
                            ✓ Đã gửi {{ row.voiceCount }} lời chúc
                          </span>
                        } @else {
                          <span class="rounded-full bg-canvas px-2.5 py-0.5 font-mono text-[11px] text-ink-muted ring-1 ring-line">
                            Chưa gửi lời chúc
                          </span>
                        }
                      </div>

                      <!-- Personalized Host Voice Invite Controls -->
                      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                        @if (row.guest.voiceUrl) {
                          <span class="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-brand-red">
                            <span class="h-1.5 w-1.5 rounded-full bg-brand-red" aria-hidden="true"></span>
                            Lời nhắn riêng ({{ formatDuration(row.guest.voiceDurationSec ?? 0) }})
                          </span>
                          <div class="flex items-center gap-1.5">
                            <button
                              type="button"
                              (click)="toggleUrlPlay('guest-voice-' + row.guest.id, row.guest.voiceUrl!, row.guest.voiceDurationSec ?? 0)"
                              class="cursor-pointer rounded-lg border border-brand-blue/25 bg-brand-blue-soft px-2.5 py-1 text-[11px] font-semibold text-brand-blue-deep hover:bg-brand-blue hover:text-white"
                            >
                              {{ playingId() === 'guest-voice-' + row.guest.id ? 'Dừng' : 'Nghe' }}
                            </button>
                            <button
                              type="button"
                              (click)="openHostRecorder(row.guest.id, 'Lời nhắn riêng gửi ' + row.guest.name)"
                              class="cursor-pointer rounded-lg border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand-blue hover:text-brand-blue"
                            >
                              Thu lại
                            </button>
                            <button
                              type="button"
                              (click)="onDeleteGuestVoice(row.guest)"
                              class="cursor-pointer rounded-lg border border-brand-red/25 bg-brand-red-soft px-2.5 py-1 text-[11px] font-semibold text-brand-red hover:bg-brand-red hover:text-white"
                            >
                              Xóa
                            </button>
                          </div>
                        } @else {
                          <span class="text-xs text-ink-muted">Chưa có lời nhắn riêng</span>
                          <button
                            type="button"
                            (click)="openHostRecorder(row.guest.id, 'Lời nhắn riêng gửi ' + row.guest.name)"
                            class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-brand-red/30 bg-brand-red-soft px-2.5 py-1 text-[11px] font-semibold text-brand-red transition-colors hover:bg-brand-red hover:text-white"
                          >
                            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                              <path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 0 0 6-6v-1.5m-6 7.5a6 6 0 0 1-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 0 1-3-3V4.5a3 3 0 1 1 6 0v8.25a3 3 0 0 1-3 3Z" />
                            </svg>
                            Ghi âm riêng
                          </button>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </main>
    </div>
  `,
})
export class AdminPageComponent implements OnDestroy {
  readonly supabase = inject(SupabaseService);
  readonly store = inject(InvitationStoreService);
  readonly hostRecorder = inject(VoiceRecorderService);
  private readonly guestLookup = inject(GuestLookupService);

  protected readonly info = GRADUATION_INFO;

  readonly defaultHostVoice = signal<HostVoiceClip | null>(null);
  readonly recordingTargetId = signal<string | null>(null);
  readonly recordingTargetLabel = signal('');
  readonly savingHostVoice = signal(false);
  readonly hostVoiceError = signal<string | null>(null);

  readonly email = signal('');
  readonly password = signal('');
  readonly signingIn = signal(false);
  readonly authError = signal<string | null>(null);

  readonly activeTab = signal<AdminTab>('voices');
  readonly voiceFilter = signal<VoiceFilter>('all');
  readonly guestFilter = signal<GuestFilter>('all');

  readonly guests = signal<GuestProfile[]>([]);
  readonly newGuestName = signal('');
  readonly savingGuest = signal(false);
  readonly guestError = signal<string | null>(null);
  readonly copiedGuestId = signal<string | null>(null);

  readonly playingId = signal<string | null>(null);
  readonly playbackProgress = signal(0);
  private activeAudio: HTMLAudioElement | null = null;

  readonly publicVoicesCount = computed(
    () => this.store.adminVoices().filter((m) => m.visibility === 'public').length
  );

  readonly filteredVoices = computed(() => {
    const filter = this.voiceFilter();
    const list = this.store.adminVoices();
    if (filter === 'all') return list;
    return list.filter((m) => m.visibility === filter);
  });

  readonly guestRows = computed(() => {
    const rsvps = this.store.adminRsvps();
    const voices = this.store.adminVoices();
    return this.guests().map((guest) => {
      const rsvp = rsvps.find((r) => r.guestId === guest.id) ?? null;
      const voiceCount = voices.filter((v) => v.guestId === guest.id).length;
      return { guest, rsvp, voiceCount };
    });
  });

  readonly pendingGuestsCount = computed(
    () => this.guestRows().filter((row) => !row.rsvp).length
  );
  readonly rsvpedGuestsCount = computed(
    () => this.guestRows().filter((row) => !!row.rsvp).length
  );
  readonly voicedGuestsCount = computed(
    () => this.guestRows().filter((row) => row.voiceCount > 0).length
  );

  readonly filteredGuestRows = computed(() => {
    const filter = this.guestFilter();
    const rows = this.guestRows();
    if (filter === 'pending') return rows.filter((r) => !r.rsvp);
    if (filter === 'confirmed') return rows.filter((r) => !!r.rsvp);
    if (filter === 'voiced') return rows.filter((r) => r.voiceCount > 0);
    return rows;
  });

  constructor() {
    effect(() => {
      if (this.supabase.isAuthenticated()) {
        this.refreshAll();
      }
    });
  }

  async onSignIn(): Promise<void> {
    this.authError.set(null);
    if (!this.email().trim() || !this.password()) {
      this.authError.set('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    this.signingIn.set(true);
    const { error } = await this.supabase.signIn(this.email().trim(), this.password());
    this.signingIn.set(false);

    if (error) {
      this.authError.set('Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.');
    } else {
      this.password.set('');
    }
  }

  async onSignOut(): Promise<void> {
    this.stopPlayback();
    await this.supabase.signOut();
  }

  async refreshAll(): Promise<void> {
    await Promise.all([
      this.store.loadAdminData(),
      this.guestLookup
        .listGuests()
        .then((list) => this.guests.set(list))
        .catch(() => {}),
      this.guestLookup
        .fetchDefaultHostVoice()
        .then((clip) => this.defaultHostVoice.set(clip))
        .catch(() => {}),
    ]);
  }

  openHostRecorder(targetId: string, label: string): void {
    this.stopPlayback();
    this.hostVoiceError.set(null);
    this.hostRecorder.reset();
    this.recordingTargetId.set(targetId);
    this.recordingTargetLabel.set(label);
  }

  closeHostRecorder(): void {
    this.stopPlayback();
    this.hostRecorder.reset();
    this.hostVoiceError.set(null);
    this.recordingTargetId.set(null);
  }

  async saveRecordedHostVoice(): Promise<void> {
    const targetId = this.recordingTargetId();
    const blob = this.hostRecorder.recordedBlob();
    if (!targetId || !blob || this.savingHostVoice()) {
      return;
    }

    const duration = this.hostRecorder.recordedDuration();
    const waveform = this.hostRecorder.recordedWaveform();
    this.savingHostVoice.set(true);
    this.hostVoiceError.set(null);

    try {
      if (targetId === 'default') {
        const saved = await this.guestLookup.saveDefaultHostVoice(
          blob,
          duration,
          waveform,
          this.defaultHostVoice()?.audioPath
        );
        this.defaultHostVoice.set(saved);
      } else {
        const current = this.guests().find((g) => g.id === targetId);
        const updated = await this.guestLookup.saveGuestVoice(
          targetId,
          blob,
          duration,
          waveform,
          current?.voicePath
        );
        this.guests.update((list) => list.map((g) => (g.id === updated.id ? updated : g)));
      }
      this.closeHostRecorder();
    } catch (err) {
      this.hostVoiceError.set(
        err instanceof Error ? err.message : 'Không thể lưu lời nhắn giọng nói.'
      );
    } finally {
      this.savingHostVoice.set(false);
    }
  }

  async onDeleteGuestVoice(guest: GuestProfile): Promise<void> {
    if (this.playingId() === `guest-voice-${guest.id}`) {
      this.stopPlayback();
    }
    try {
      const updated = await this.guestLookup.removeGuestVoice(guest.id, guest.voicePath);
      this.guests.update((list) => list.map((g) => (g.id === updated.id ? updated : g)));
    } catch {
      // Ignore error
    }
  }

  async onDeleteDefaultVoice(): Promise<void> {
    if (this.playingId() === 'host-default') {
      this.stopPlayback();
    }
    try {
      await this.guestLookup.removeDefaultHostVoice(this.defaultHostVoice()?.audioPath);
      this.defaultHostVoice.set(null);
    } catch {
      // Ignore error
    }
  }

  toggleUrlPlay(key: string, url: string, _durationSec: number): void {
    if (this.playingId() === key) {
      this.stopPlayback();
      return;
    }
    this.stopPlayback();
    this.playingId.set(key);
    this.playbackProgress.set(0);

    const audio = new Audio(url);
    this.activeAudio = audio;
    audio.onended = () => this.stopPlayback();
    audio.onerror = () => this.stopPlayback();
    audio.play().catch(() => this.stopPlayback());
  }

  async onAddGuest(): Promise<void> {
    this.guestError.set(null);
    this.savingGuest.set(true);
    try {
      const saved = await this.guestLookup.createGuest(this.newGuestName());
      this.guests.update((list) => [saved, ...list.filter((g) => g.id !== saved.id)]);
      this.newGuestName.set('');
    } catch (err) {
      this.guestError.set(err instanceof Error ? err.message : 'Không thể tạo khách mời.');
    } finally {
      this.savingGuest.set(false);
    }
  }

  async onDeleteGuest(guest: GuestProfile): Promise<void> {
    try {
      await this.guestLookup.deleteGuest(guest.id, guest.voicePath);
      this.guests.update((list) => list.filter((g) => g.id !== guest.id));
    } catch {
      // Ignore error
    }
  }

  async copyInviteLink(guest: GuestProfile): Promise<void> {
    const url = new URL(`invite/${guest.id}`, document.baseURI).toString();
    try {
      await navigator.clipboard.writeText(url);
      this.copiedGuestId.set(guest.id);
      setTimeout(() => {
        if (this.copiedGuestId() === guest.id) {
          this.copiedGuestId.set(null);
        }
      }, 2000);
    } catch {
      // Fallback
    }
  }

  async onDeleteRsvp(id: string): Promise<void> {
    await this.store.deleteRsvp(id);
  }

  async onDeleteVoice(msg: VoiceMessage): Promise<void> {
    if (this.playingId() === msg.id) {
      this.stopPlayback();
    }
    await this.store.deleteVoiceMessage(msg);
  }

  togglePlay(message: VoiceMessage): void {
    if (this.playingId() === message.id) {
      this.stopPlayback();
      return;
    }
    if (!message.audioUrl) {
      return;
    }

    this.stopPlayback();
    this.playingId.set(message.id);
    this.playbackProgress.set(0);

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
  }

  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  formatDateTime(iso: string): string {
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  ngOnDestroy(): void {
    this.stopPlayback();
  }

  private stopPlayback(): void {
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio = null;
    }
    this.playingId.set(null);
    this.playbackProgress.set(0);
  }
}
