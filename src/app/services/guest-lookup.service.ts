import { Injectable, inject } from '@angular/core';
import { MOCK_GUESTS } from '../data/invitation.data';
import { GuestProfile, HostVoiceClip } from '../models/invitation.model';
import { SupabaseService } from './supabase.service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_WAVEFORM = [26, 44, 62, 48, 70, 56, 80, 64, 46, 58, 72, 52, 40, 66, 74, 54, 42, 60, 48, 36, 50, 44, 34, 24];

interface DbGuestRow {
  id: string;
  name: string;
  voice_path?: string | null;
  voice_duration_sec?: number | null;
  voice_waveform?: number[] | null;
}

interface DbSettingsRow {
  default_voice_path: string | null;
  default_voice_duration_sec: number | null;
  default_voice_waveform: number[] | null;
}

@Injectable({
  providedIn: 'root',
})
export class GuestLookupService {
  private readonly supabase = inject(SupabaseService);

  /**
   * Tra cứu nhanh đồng bộ cho dữ liệu mẫu (không bao giờ hiển thị chuỗi UUID thô làm tên).
   */
  resolveById(rawGuestId: string | null): GuestProfile | null {
    if (!rawGuestId) {
      return null;
    }

    const decoded = this.safeDecode(rawGuestId).trim();
    if (!decoded || UUID_REGEX.test(decoded)) {
      return null;
    }

    const normalizedKey = decoded.toLowerCase();
    if (MOCK_GUESTS[normalizedKey]) {
      return MOCK_GUESTS[normalizedKey];
    }

    return null;
  }

  /**
   * Tra cứu tên khách mời & lời nhắn giọng nói riêng theo đúng UUID qua RPC `get_guest_by_id`.
   * Không cho phép tìm kiếm theo tên hoặc liệt kê danh sách khách mời từ trình duyệt.
   */
  async fetchById(rawGuestId: string | null): Promise<GuestProfile | null> {
    if (!rawGuestId) {
      return null;
    }

    const decoded = this.safeDecode(rawGuestId).trim();
    if (!decoded) {
      return null;
    }

    try {
      const rpcRes = await this.supabase.client.rpc('get_guest_by_id', {
        p_guest_id: decoded,
      });

      if (!rpcRes.error && Array.isArray(rpcRes.data)) {
        const row = rpcRes.data[0] as DbGuestRow | undefined;
        return row ? this.mapGuestRow(row) : null;
      }

      // Fallback before 20261231_lock_guests_and_storage.sql is applied
      const { data, error } = await this.supabase.client
        .from('guests')
        .select('id, name, voice_path, voice_duration_sec, voice_waveform')
        .eq('id', decoded)
        .maybeSingle();

      if (!error && data) {
        return this.mapGuestRow(data as DbGuestRow);
      }

      if (error?.code === '42703') {
        const basic = await this.supabase.client
          .from('guests')
          .select('id, name')
          .eq('id', decoded)
          .maybeSingle();
        if (!basic.error && basic.data) {
          return this.mapGuestRow(basic.data as DbGuestRow);
        }
      }
    } catch {
      // Fallback gracefully when offline or in unit tests
    }

    return this.resolveById(rawGuestId);
  }

  async listGuests(): Promise<GuestProfile[]> {
    const { data, error } = await this.supabase.client
      .from('guests')
      .select('id, name, voice_path, voice_duration_sec, voice_waveform')
      .order('created_at', { ascending: false });

    if (error?.code === '42703') {
      const basic = await this.supabase.client
        .from('guests')
        .select('id, name')
        .order('created_at', { ascending: false });
      if (basic.error) {
        throw new Error(basic.error.message);
      }
      return ((basic.data ?? []) as DbGuestRow[]).map((row) => this.mapGuestRow(row));
    }

    if (error) {
      throw new Error(error.message);
    }
    return ((data ?? []) as DbGuestRow[]).map((row) => this.mapGuestRow(row));
  }

  /**
   * Tạo khách mời mới — ưu tiên để Backend (Postgres) tự sinh UUID;
   * nếu chưa chạy SQL default trên DB thì tự fallback sang crypto.randomUUID().
   */
  async createGuest(name: string): Promise<GuestProfile> {
    const cleanName = name.trim();
    if (!cleanName) {
      throw new Error('Vui lòng nhập tên khách mời.');
    }

    const firstAttempt = await this.supabase.client
      .from('guests')
      .insert({ name: cleanName })
      .select('id, name')
      .single();

    if (!firstAttempt.error && firstAttempt.data) {
      return this.mapGuestRow(firstAttempt.data as DbGuestRow);
    }

    const isMissingDefaultId =
      firstAttempt.error?.code === '23502' ||
      firstAttempt.error?.message?.includes('null value in column "id"');

    if (isMissingDefaultId) {
      const fallbackId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      const retry = await this.supabase.client
        .from('guests')
        .insert({ id: fallbackId, name: cleanName })
        .select('id, name')
        .single();

      if (!retry.error && retry.data) {
        return this.mapGuestRow(retry.data as DbGuestRow);
      }
      throw new Error(retry.error?.message ?? 'Không thể tạo khách mời.');
    }

    throw new Error(firstAttempt.error?.message ?? 'Không thể tạo khách mời.');
  }

  async deleteGuest(id: string, voicePath?: string | null): Promise<void> {
    const { error } = await this.supabase.client.from('guests').delete().eq('id', id);
    if (error) {
      throw new Error(error.message);
    }
    if (voicePath) {
      await this.supabase.client.storage.from('public-voices').remove([voicePath]);
    }
  }

  /**
   * Lưu lời nhắn giọng nói riêng của chủ nhân buổi lễ cho 1 khách mời cụ thể.
   */
  async saveGuestVoice(
    guestId: string,
    audioBlob: Blob,
    durationSec: number,
    waveform: number[],
    previousPath?: string | null
  ): Promise<GuestProfile> {
    const ext = this.extensionForMime(audioBlob.type);
    const safeId = guestId.replace(/[^a-z0-9-_]/gi, '').slice(0, 36) || 'guest';
    const randomSuffix = Math.random().toString(36).slice(2, 10);
    const newPath = `host-invites/${safeId}-${Date.now()}-${randomSuffix}.${ext}`;

    const { error: uploadError } = await this.supabase.client.storage
      .from('public-voices')
      .upload(newPath, audioBlob, {
        contentType: audioBlob.type || 'audio/webm',
        upsert: false,
      });

    if (uploadError) {
      throw new Error('Không thể tải file ghi âm lên máy chủ.');
    }

    const { data, error } = await this.supabase.client
      .from('guests')
      .update({
        voice_path: newPath,
        voice_duration_sec: durationSec,
        voice_waveform: waveform,
      })
      .eq('id', guestId)
      .select('id, name, voice_path, voice_duration_sec, voice_waveform')
      .single();

    if (error || !data) {
      await this.supabase.client.storage.from('public-voices').remove([newPath]);
      throw new Error(
        error?.code === '42703'
          ? 'Bạn cần chạy file SQL 20261231_host_voice_invites.sql trên Supabase trước khi lưu lời nhắn giọng nói.'
          : error?.message ?? 'Không thể lưu lời nhắn giọng nói.'
      );
    }

    if (previousPath && previousPath !== newPath) {
      await this.supabase.client.storage.from('public-voices').remove([previousPath]);
    }

    return this.mapGuestRow(data as DbGuestRow);
  }

  async removeGuestVoice(guestId: string, voicePath?: string | null): Promise<GuestProfile> {
    const { data, error } = await this.supabase.client
      .from('guests')
      .update({
        voice_path: null,
        voice_duration_sec: 0,
        voice_waveform: [],
      })
      .eq('id', guestId)
      .select('id, name, voice_path, voice_duration_sec, voice_waveform')
      .single();

    if (error || !data) {
      throw new Error(error?.message ?? 'Không thể xóa lời nhắn giọng nói.');
    }

    if (voicePath) {
      await this.supabase.client.storage.from('public-voices').remove([voicePath]);
    }

    return this.mapGuestRow(data as DbGuestRow);
  }

  /**
   * Lấy lời mời giọng nói mặc định (dùng cho khách chưa có lời nhắn riêng).
   */
  async fetchDefaultHostVoice(): Promise<HostVoiceClip | null> {
    try {
      const { data, error } = await this.supabase.client
        .from('invitation_settings')
        .select('default_voice_path, default_voice_duration_sec, default_voice_waveform')
        .eq('id', 'default')
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      const row = data as DbSettingsRow;
      if (!row.default_voice_path) {
        return null;
      }

      const url = this.getPublicAudioUrl(row.default_voice_path);
      if (!url) {
        return null;
      }

      return {
        audioUrl: url,
        audioPath: row.default_voice_path,
        durationSec: row.default_voice_duration_sec ?? 0,
        waveform:
          row.default_voice_waveform && row.default_voice_waveform.length > 0
            ? row.default_voice_waveform
            : DEFAULT_WAVEFORM,
        isPersonalized: false,
      };
    } catch {
      return null;
    }
  }

  async saveDefaultHostVoice(
    audioBlob: Blob,
    durationSec: number,
    waveform: number[],
    previousPath?: string | null
  ): Promise<HostVoiceClip> {
    const ext = this.extensionForMime(audioBlob.type);
    const newPath = `host-invites/default-${Date.now()}.${ext}`;

    const { error: uploadError } = await this.supabase.client.storage
      .from('public-voices')
      .upload(newPath, audioBlob, {
        contentType: audioBlob.type || 'audio/webm',
        upsert: false,
      });

    if (uploadError) {
      throw new Error('Không thể tải file ghi âm mặc định lên máy chủ.');
    }

    const { error } = await this.supabase.client.from('invitation_settings').upsert(
      {
        id: 'default',
        default_voice_path: newPath,
        default_voice_duration_sec: durationSec,
        default_voice_waveform: waveform,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      await this.supabase.client.storage.from('public-voices').remove([newPath]);
      throw new Error(
        error.code === '42P01'
          ? 'Bạn cần chạy file SQL 20261231_host_voice_invites.sql trên Supabase trước.'
          : error.message
      );
    }

    if (previousPath && previousPath !== newPath) {
      await this.supabase.client.storage.from('public-voices').remove([previousPath]);
    }

    return {
      audioUrl: this.getPublicAudioUrl(newPath)!,
      audioPath: newPath,
      durationSec,
      waveform: waveform.length > 0 ? waveform : DEFAULT_WAVEFORM,
      isPersonalized: false,
    };
  }

  async removeDefaultHostVoice(voicePath?: string | null): Promise<void> {
    const { error } = await this.supabase.client
      .from('invitation_settings')
      .upsert(
        {
          id: 'default',
          default_voice_path: null,
          default_voice_duration_sec: 0,
          default_voice_waveform: [],
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

    if (error) {
      throw new Error(error.message);
    }

    if (voicePath) {
      await this.supabase.client.storage.from('public-voices').remove([voicePath]);
    }
  }

  private mapGuestRow(row: DbGuestRow): GuestProfile {
    return {
      id: row.id,
      name: row.name,
      voicePath: row.voice_path ?? null,
      voiceUrl: this.getPublicAudioUrl(row.voice_path ?? null),
      voiceDurationSec: row.voice_duration_sec ?? 0,
      voiceWaveform:
        row.voice_waveform && row.voice_waveform.length > 0 ? row.voice_waveform : DEFAULT_WAVEFORM,
    };
  }

  private getPublicAudioUrl(path: string | null): string | null {
    if (!path) {
      return null;
    }
    const { data } = this.supabase.client.storage.from('public-voices').getPublicUrl(path);
    return data.publicUrl;
  }

  private extensionForMime(mime: string): string {
    if (mime.includes('mp4')) return 'm4a';
    if (mime.includes('ogg')) return 'ogg';
    if (mime.includes('mpeg')) return 'mp3';
    if (mime.includes('wav')) return 'wav';
    return 'webm';
  }

  private safeDecode(value: string): string {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
}
