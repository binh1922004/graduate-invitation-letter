export interface ScheduleItem {
  time: string;
  title: string;
  detail: string;
}

export interface HostVoiceClip {
  audioUrl: string;
  audioPath: string;
  durationSec: number;
  waveform: number[];
  isPersonalized: boolean;
}

export interface GuestProfile {
  id: string;
  name: string;
  voiceUrl?: string | null;
  voicePath?: string | null;
  voiceDurationSec?: number;
  voiceWaveform?: number[];
}

export interface GuestSubmissionStatus {
  hasRsvp: boolean;
  attending: AttendanceChoice | null;
  guestCount: number;
  note: string;
  voiceCount: number;
  lastVoiceVisibility: MessageVisibility | null;
}

export interface GraduationInfo {
  graduateName: string;
  vietnameseTitle: string;
  degree: string;
  major: string;
  faculty: string;
  universityShort: string;
  universityFull: string;
  classYear: string;
  portraitUrl: string;
  portraitScale?: number;
  portraitPosition?: string;
  logoUrl: string;
  personalLetter: string[];
  ceremony: {
    dateLabel: string;
    isoDateStart: string;
    isoDateEnd: string;
    timeLabel: string;
    venueName: string;
    venueHall: string;
    address: string;
    googleMapsUrl: string;
    dressCode: string;
    parkingNote: string;
    schedule: ScheduleItem[];
  };
}

export type AttendanceChoice = 'yes' | 'no';

export interface RsvpSubmission {
  id: string;
  guestId?: string;
  guestName: string;
  attending: AttendanceChoice;
  guestCount: number;
  note: string;
  submittedAt: string;
}

export type MessageVisibility = 'public' | 'private';

export interface VoiceMessage {
  id: string;
  guestId?: string;
  senderName: string;
  visibility: MessageVisibility;
  durationSec: number;
  audioUrl: string | null;
  audioPath?: string;
  waveform: number[];
  textNote?: string;
  createdAt: string;
  isMock?: boolean;
}
