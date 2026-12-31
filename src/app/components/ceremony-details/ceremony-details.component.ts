import { Component, computed, input } from '@angular/core';
import { GraduationInfo } from '../../models/invitation.model';

@Component({
  selector: 'app-ceremony-details',
  standalone: true,
  template: `
    <section id="ceremony" class="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-22">
      <div class="mx-auto max-w-2xl text-center">
        <p class="font-mono text-xs font-semibold tracking-[0.18em] text-brand-red uppercase">
          01 &middot; Thông tin buổi lễ
        </p>
        <h2 class="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Chi Tiết Lễ Tốt Nghiệp
        </h2>
        <p class="mt-3 text-base text-ink-muted">
          Tất cả thông tin cần thiết để bạn cùng đến chung vui trong buổi sáng tốt nghiệp tại {{ info().universityShort }}.
        </p>
      </div>

      <!-- 3-Column Editorial Detail Cards -->
      <div class="mt-12 grid gap-5 sm:grid-cols-3">
        <!-- Date & Time -->
        <article class="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-xs transition-colors duration-200 hover:border-brand-blue/40">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blue-soft text-brand-blue">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
            </svg>
          </div>
          <p class="mt-4 font-mono text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
            Thời gian
          </p>
          <h3 class="mt-1.5 font-display text-lg font-semibold text-ink">
            {{ info().ceremony.dateLabel }}
          </h3>
          <p class="mt-1 text-sm font-medium text-brand-blue-deep">
            {{ info().ceremony.timeLabel }}
          </p>

          <div class="mt-auto pt-5">
            <a
              [href]="googleCalendarUrl()"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
            >
              Thêm vào Google Calendar
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
          </div>
        </article>

        <!-- Venue & Location -->
        <article class="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-xs transition-colors duration-200 hover:border-brand-blue/40">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-red-soft text-brand-red">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
            </svg>
          </div>
          <p class="mt-4 font-mono text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
            Địa điểm
          </p>
          <h3 class="mt-1.5 font-display text-lg font-semibold text-ink">
            {{ info().ceremony.venueName }}
          </h3>
          <p class="mt-1 text-sm leading-relaxed text-ink-muted">
            {{ info().ceremony.venueHall }} &middot; {{ info().ceremony.address }}
          </p>

          <div class="mt-auto pt-5">
            <a
              [href]="info().ceremony.googleMapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-red transition-colors hover:text-brand-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
            >
              Xem trên Google Maps
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
          </div>
        </article>

        <!-- Dress Code & Notes -->
        <article class="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-xs transition-colors duration-200 hover:border-brand-blue/40">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blue-soft text-brand-blue">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
            </svg>
          </div>
          <p class="mt-4 font-mono text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
            Trang phục &amp; Gửi xe
          </p>
          <h3 class="mt-1.5 font-display text-lg font-semibold text-ink">
            Gợi ý trang phục
          </h3>
          <p class="mt-1 text-sm leading-relaxed text-ink-muted">
            {{ info().ceremony.dressCode }}
          </p>
          <p class="mt-3 border-t border-line pt-3 text-xs text-ink-muted">
            {{ info().ceremony.parkingNote }}
          </p>
        </article>
      </div>

      <!-- Ceremony Morning Timeline -->
      <div class="mt-10 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
          <h3 class="font-display text-xl font-semibold text-ink">Lịch trình buổi lễ</h3>
          <span class="font-mono text-xs tracking-wide text-brand-blue">
            {{ info().ceremony.dateLabel }}
          </span>
        </div>

        <ol
          class="mt-6 grid gap-5"
          [class]="info().ceremony.schedule.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'"
        >
          @for (item of info().ceremony.schedule; track item.time; let idx = $index) {
            <li class="relative flex items-start gap-4 rounded-xl border border-line/80 bg-canvas/70 p-5 transition-colors duration-200 hover:border-brand-blue/35">
              <div
                class="flex shrink-0 flex-col items-center rounded-xl px-3 py-2 text-center"
                [class]="
                  idx === 0
                    ? 'bg-brand-blue-soft text-brand-blue-deep'
                    : 'bg-brand-red-soft text-brand-red'
                "
              >
                <span class="font-mono text-sm font-bold tracking-wider">
                  {{ item.time }}
                </span>
                <span class="mt-0.5 font-mono text-[10px] tracking-widest uppercase opacity-75">
                  Phần {{ idx + 1 }}
                </span>
              </div>

              <div class="min-w-0">
                <h4 class="font-display text-base font-semibold text-ink sm:text-lg">
                  {{ item.title }}
                </h4>
                <p class="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  {{ item.detail }}
                </p>
              </div>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
})
export class CeremonyDetailsComponent {
  readonly info = input.required<GraduationInfo>();

  readonly googleCalendarUrl = computed(() => {
    const data = this.info();
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: `Lễ Tốt Nghiệp — ${data.graduateName} (${data.universityShort})`,
      dates: `${data.ceremony.isoDateStart}/${data.ceremony.isoDateEnd}`,
      details: `Cùng chung vui trong Lễ Tốt Nghiệp của ${data.graduateName} (${data.degree}) tại ${data.universityFull}.`,
      location: `${data.ceremony.venueName}, ${data.ceremony.address}`,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  });
}
