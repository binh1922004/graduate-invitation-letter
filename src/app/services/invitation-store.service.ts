import { Injectable, computed, inject, signal } from '@angular/core';
import {
  AttendanceChoice,
  GuestSubmissionStatus,
  MessageVisibility,
  RsvpSubmission,
  VoiceMessage,
} from '../models/invitation.model';
import { SupabaseService } from './supabase.service';

interface DbRsvpRow {
  id: string;
  guest_id: string | null;
  guest_name: string;
  attending: AttendanceChoice;
  guest_count: number;
  note: string;
  created_at: string;
}

interface DbVoiceRow {
  id: string;
  guest_id: string | null;
  sender_name: string;
  visibility: MessageVisibility;
  duration_sec: number;
  audio_path: string | null;
  waveform: number[] | null;
  text_note: string | null;
  created_at: string;
}

export interface SaveVoiceInput {
  guestId?: string;
  senderName: string;
  visibility: MessageVisibility;
  durationSec: number;
  audioBlob: Blob | null;
  localAudioUrl: string | null;
  waveform: number[];
  textNote?: string;
}

@Injectable({
  providedIn: 'root',
})
export class InvitationStoreService {
  private readonly supabase = inject(SupabaseService);

  private readonly publicVoiceList = signal<VoiceMessage[]>([]);
  private readonly adminRsvpList = signal<RsvpSubmission[]>([]);
  private readonly adminVoiceList = signal<VoiceMessage[]>([]);

  readonly loadingPublicVoices = signal(false);
  readonly loadingAdmin = signal(false);

  readonly publicVoices = this.publicVoiceList.asReadonly();
  readonly adminRsvps = this.adminRsvpList.asReadonly();
  readonly adminVoices = this.adminVoiceList.asReadonly();

  readonly privateVoicesCount = computed(
    () => this.adminVoiceList().filter((m) => m.visibility === 'private').length
  );

  readonly attendingTotalGuests = computed(() =>
    this.adminRsvpList()
      .filter((r) => r.attending === 'yes')
      .reduce((sum, r) => sum + r.guestCount, 0)
  );

  readonly attendingCount = computed(
    () => this.adminRsvpList().filter((r) => r.attending === 'yes').length
  );

  readonly declinedCount = computed(
    () => this.adminRsvpList().filter((r) => r.attending === 'no').length
  );

  async loadPublicVoices(): Promise<void> {
    this.loadingPublicVoices.set(true);
    try {
      const { data, error } = await this.supabase.client
        .from('voice_messages')
        .select('id, guest_id, sender_name, visibility, duration_sec, audio_path, waveform, text_note, created_at')
        .eq('visibility', 'public')
        .order('created_at', { ascending: false });

      if (!error && data) {
        const mapped = (data as DbVoiceRow[]).map((row) => this.mapVoiceRow(row, this.getPublicAudioUrl(row.audio_path)));
        this.publicVoiceList.set(mapped);
      }
    } catch {
      // Keep current list if offline
    } finally {
      this.loadingPublicVoices.set(false);
    }
  }

  async fetchGuestStatus(guestId: string): Promise<GuestSubmissionStatus | null> {
    if (!guestId.trim()) {
      return null;
    }
    try {
      const { data, error } = await this.supabase.client.rpc('get_guest_status', {
        p_guest_id: guestId.trim(),
      });
      if (error || !data) {
        return null;
      }
      return data as GuestSubmissionStatus;
    } catch {
      return null;
    }
  }

  async saveRsvp(entry: Omit<RsvpSubmission, 'id' | 'submittedAt'>): Promise<{ ok: boolean; error: string | null; alreadySubmitted?: boolean }> {
    try {
      const { error } = await this.supabase.client.from('rsvps').insert({
        guest_id: entry.guestId ?? null,
        guest_name: entry.guestName,
        attending: entry.attending,
        guest_count: entry.guestCount,
        note: entry.note,
      });

      if (error) {
        if (error.code === '23505') {
          this.markLocalRsvp(entry.guestId, entry.attending, entry.guestCount);
          return { ok: false, error: 'Bạn đã gửi xác nhận tham dự trước đó rồi.', alreadySubmitted: true };
        }
        return { ok: false, error: 'Không thể gửi xác nhận lúc này. Vui lòng thử lại nhé.' };
      }
      this.markLocalRsvp(entry.guestId, entry.attending, entry.guestCount);
      return { ok: true, error: null };
    } catch {
      return { ok: false, error: 'Lỗi kết nối mạng. Vui lòng thử lại sau giây lát.' };
    }
  }

  getLocalRsvp(guestId?: string): { attending: AttendanceChoice; guestCount: number } | null {
    try {
      const raw = localStorage.getItem(`grad_rsvp_${guestId || 'anon'}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  getLocalVoice(guestId?: string): { visibility: MessageVisibility } | null {
    try {
      const raw = localStorage.getItem(`grad_voice_${guestId || 'anon'}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private markLocalRsvp(guestId: string | undefined, attending: AttendanceChoice, guestCount: number): void {
    try {
      localStorage.setItem(`grad_rsvp_${guestId || 'anon'}`, JSON.stringify({ attending, guestCount }));
    } catch {
      // Ignore storage errors
    }
  }

  private markLocalVoice(guestId: string | undefined, visibility: MessageVisibility): void {
    try {
      localStorage.setItem(`grad_voice_${guestId || 'anon'}`, JSON.stringify({ visibility }));
    } catch {
      // Ignore storage errors
    }
  }

  async addVoiceMessage(entry: SaveVoiceInput): Promise<{ ok: boolean; error: string | null; alreadySubmitted?: boolean }> {
    try {
      let audioPath: string | null = null;
      const bucket = entry.visibility === 'public' ? 'public-voices' : 'private-voices';

      if (entry.audioBlob) {
        const ext = this.extensionForMime(entry.audioBlob.type);
        const safePrefix = (entry.guestId || 'guest').replace(/[^a-z0-9-_]/gi, '').slice(0, 24) || 'guest';
        const uniqueSuffix = Math.random().toString(36).slice(2, 8);
        audioPath = `${safePrefix}/${Date.now()}-${uniqueSuffix}.${ext}`;

        const { error: uploadError } = await this.supabase.client.storage
          .from(bucket)
          .upload(audioPath, entry.audioBlob, {
            contentType: entry.audioBlob.type || 'audio/webm',
            upsert: false,
          });

        if (uploadError) {
          return { ok: false, error: 'Không thể tải đoạn ghi âm lên máy chủ. Vui lòng thử lại nhé.' };
        }
      }

      const { error: insertError } = await this.supabase.client.from('voice_messages').insert({
        guest_id: entry.guestId ?? null,
        sender_name: entry.senderName,
        visibility: entry.visibility,
        duration_sec: entry.durationSec,
        audio_path: audioPath,
        waveform: entry.waveform,
        text_note: entry.textNote ?? null,
      });

      if (insertError) {
        if (insertError.code === '23505') {
          this.markLocalVoice(entry.guestId, entry.visibility);
          return { ok: false, error: 'Bạn đã gửi lời chúc trước đó rồi.', alreadySubmitted: true };
        }
        return { ok: false, error: 'Không thể lưu lời chúc. Vui lòng thử lại nhé.' };
      }

      this.markLocalVoice(entry.guestId, entry.visibility);

      if (entry.visibility === 'public') {
        await this.loadPublicVoices();
      }

      return { ok: true, error: null };
    } catch {
      return { ok: false, error: 'Lỗi kết nối mạng. Vui lòng thử lại sau giây lát.' };
    }
  }

  async loadAdminData(): Promise<void> {
    this.loadingAdmin.set(true);
    try {
      const [rsvpRes, voiceRes] = await Promise.all([
        this.supabase.client
          .from('rsvps')
          .select('id, guest_id, guest_name, attending, guest_count, note, created_at')
          .order('created_at', { ascending: false }),
        this.supabase.client
          .from('voice_messages')
          .select('id, guest_id, sender_name, visibility, duration_sec, audio_path, waveform, text_note, created_at')
          .order('created_at', { ascending: false }),
      ]);

      if (!rsvpRes.error && rsvpRes.data) {
        this.adminRsvpList.set(
          (rsvpRes.data as DbRsvpRow[]).map((row) => ({
            id: row.id,
            guestId: row.guest_id ?? undefined,
            guestName: row.guest_name,
            attending: row.attending,
            guestCount: row.guest_count,
            note: row.note,
            submittedAt: row.created_at,
          }))
        );
      }

      if (!voiceRes.error && voiceRes.data) {
        const rows = voiceRes.data as DbVoiceRow[];
        const resolved = await Promise.all(
          rows.map(async (row) => {
            const audioUrl =
              row.visibility === 'public'
                ? this.getPublicAudioUrl(row.audio_path)
                : await this.getPrivateSignedUrl(row.audio_path);
            return this.mapVoiceRow(row, audioUrl);
          })
        );
        this.adminVoiceList.set(resolved);
      }
    } finally {
      this.loadingAdmin.set(false);
    }
  }

  async deleteRsvp(id: string): Promise<void> {
    const { error } = await this.supabase.client.from('rsvps').delete().eq('id', id);
    if (!error) {
      this.adminRsvpList.update((list) => list.filter((item) => item.id !== id));
    }
  }

  async deleteVoiceMessage(msg: VoiceMessage): Promise<void> {
    if (msg.audioPath) {
      const bucket = msg.visibility === 'public' ? 'public-voices' : 'private-voices';
      await this.supabase.client.storage.from(bucket).remove([msg.audioPath]);
    }
    const { error } = await this.supabase.client.from('voice_messages').delete().eq('id', msg.id);
    if (!error) {
      this.adminVoiceList.update((list) => list.filter((item) => item.id !== msg.id));
      this.publicVoiceList.update((list) => list.filter((item) => item.id !== msg.id));
    }
  }

  private getPublicAudioUrl(path: string | null): string | null {
    if (!path) {
      return null;
    }
    const { data } = this.supabase.client.storage.from('public-voices').getPublicUrl(path);
    return data.publicUrl;
  }

  private async getPrivateSignedUrl(path: string | null): Promise<string | null> {
    if (!path) {
      return null;
    }
    const { data, error } = await this.supabase.client.storage
      .from('private-voices')
      .createSignedUrl(path, 3600);
    return !error && data ? data.signedUrl : null;
  }

  private mapVoiceRow(row: DbVoiceRow, audioUrl: string | null): VoiceMessage {
    return {
      id: row.id,
      guestId: row.guest_id ?? undefined,
      senderName: row.sender_name,
      visibility: row.visibility,
      durationSec: row.duration_sec,
      audioUrl,
      audioPath: row.audio_path ?? undefined,
      waveform:
        row.waveform && row.waveform.length > 0
          ? row.waveform
          : [26, 44, 62, 48, 70, 56, 80, 64, 46, 58, 72, 52, 40, 66, 74, 54, 42, 60, 48, 36, 50, 44, 34, 24],
      textNote: row.text_note ?? undefined,
      createdAt: row.created_at,
    };
  }

  private extensionForMime(mime: string): string {
    if (mime.includes('mp4')) return 'm4a';
    if (mime.includes('ogg')) return 'ogg';
    if (mime.includes('mpeg')) return 'mp3';
    if (mime.includes('wav')) return 'wav';
    return 'webm';
  }
}
