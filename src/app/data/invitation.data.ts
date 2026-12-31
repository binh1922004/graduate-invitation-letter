import { GraduationInfo, GuestProfile, VoiceMessage } from '../models/invitation.model';

/**
 * Chỉnh sửa file này để cập nhật thông tin lễ tốt nghiệp của bạn.
 * Thay `portraitUrl` bằng ảnh chân dung thật của bạn đặt trong thư mục `public/`.
 */
export const GRADUATION_INFO: GraduationInfo = {
  graduateName: 'Hồ Vũ Thanh Bình',
  vietnameseTitle: 'Thiệp Mời Lễ Tốt Nghiệp Đại Học',
  degree: 'Kỹ sư Công nghệ Thông tin',
  major: 'Công nghệ Thông tin',
  faculty: 'Khoa Công nghệ Thông tin',
  universityShort: 'HCMUTE',
  universityFull: 'Trường Đại học Sư phạm Kỹ thuật TP.HCM',
  classYear: 'Niên khóa 2022 – 2026',
  portraitUrl: '/personal-pic.png',
  portraitScale: 1.15, // Tăng/giảm độ phóng to ảnh (VD: 1 = mặc định, 1.25 = phóng to 25%)
  portraitPosition: 'center 20%', // Căn vị trí ảnh trong khung (VD: 'center top', 'center 30%')
  logoUrl: '/hcmute-logo.png',
  personalLetter: [
    'Cuối cùng cũng đã kết thúc 4 năm đại học với nhiều cảm xúc, hoài bão, ước mơ và cả những kỉ niệm. Giờ đây, cần trưởng thành hơn để tiếp tục trên con đường sự nghiệp dài phía trước.',
    'Mình thật sự rất vui và trân quý nếu được cùng bạn chia sẻ khoảnh khắc ý nghĩa này — dù là gặp nhau trực tiếp tại hội trường hay qua một lời chúc bằng giọng nói mà mình có thể lưu giữ mãi về sau.',
  ],
  ceremony: {
    dateLabel: 'Thứ Bảy, ngày 20 tháng 06 năm 2026',
    isoDateStart: '20260620T010000Z',
    isoDateEnd: '20260620T050000Z',
    timeLabel: '11:00 - 13:00',
    venueName: 'Hội trường lớn — Trường ĐH Sư phạm Kỹ thuật TP.HCM',
    venueHall: 'Khu A',
    address: 'Số 01 Võ Văn Ngân, Phường Linh Chiểu, TP. Thủ Đức, TP. Hồ Chí Minh',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Truong+Dai+hoc+Su+pham+Ky+thuat+TPHCM+01+Vo+Van+Ngan',
    dressCode: 'Trang phục yêu thích bất kỳ',
    parkingNote: 'Khách mời có thể gửi xe tại Cổng 1 (đường Võ Văn Ngân).',
    schedule: [
      // {
      //   time: '08:00',
      //   title: 'Đón khách & Chụp ảnh lưu niệm',
      //   detail: 'Gặp gỡ tại Sân trước Tòa nhà Trung tâm & Đài phun nước HCMUTE trước giờ vào hội trường.',
      // },
      {
        time: '07:00',
        title: 'Lễ Trao Bằng Tốt Nghiệp',
        detail: 'Nghi thức khai mạc, công bố quyết định tốt nghiệp và nghi lễ trao bằng tại Hội trường lớn.',
      },
      {
        time: '11:00',
        title: 'Chụp ảnh cùng Gia đình & Bạn bè',
        detail: 'Lưu giữ những khung hình kỷ niệm, tặng hoa và gửi lời chúc tại khuôn viên Khu A.',
      },
    ],
  },
};

/**
 * Danh sách khách mời mẫu theo ID trên URL (VD: /invite/minh-khoa hoặc /minh-khoa).
 * Sau này bạn chỉ cần thay thế bằng API từ Backend trong GuestLookupService.
 */
export const MOCK_GUESTS: Record<string, GuestProfile> = {
  'minh-khoa': { id: 'minh-khoa', name: 'Minh Khoa' },
  'thao-vy': { id: 'thao-vy', name: 'Thảo Vy' },
  'hoang-nam': { id: 'hoang-nam', name: 'Hoàng Nam' },
  'anh-tuan': { id: 'anh-tuan', name: 'Anh Tuấn' },
};

export const INITIAL_PUBLIC_VOICES: VoiceMessage[] = [
  {
    id: 'mock-voice-1',
    guestId: 'minh-khoa',
    senderName: 'Minh Khoa',
    visibility: 'public',
    durationSec: 18,
    audioUrl: null,
    waveform: [22, 48, 65, 42, 80, 92, 68, 54, 75, 88, 60, 44, 70, 84, 58, 40, 62, 76, 48, 30, 52, 66, 38, 24],
    textNote: 'Từ những đêm fix bug tới 3 giờ sáng đến ngày khoác áo cử nhân — tự hào về ông bạn lắm!',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    isMock: true,
  },
  {
    id: 'mock-voice-2',
    guestId: 'thao-vy',
    senderName: 'Thảo Vy',
    visibility: 'public',
    durationSec: 24,
    audioUrl: null,
    waveform: [18, 35, 58, 72, 64, 48, 82, 95, 76, 52, 66, 88, 74, 58, 44, 70, 82, 64, 50, 38, 60, 45, 32, 20],
    textNote: 'Chúc Bình chặng đường mới thật rực rỡ và nhiều thành công nhé! Nhớ dành lịch chụp hình lúc 11h nha!',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    isMock: true,
  },
  {
    id: 'mock-voice-3',
    guestId: 'anh-tuan',
    senderName: 'Anh Tuấn',
    visibility: 'public',
    durationSec: 14,
    audioUrl: null,
    waveform: [28, 55, 74, 62, 45, 86, 78, 64, 50, 72, 90, 68, 54, 42, 66, 58, 48, 36, 52, 44, 34, 28, 22, 18],
    textNote: 'Chúc mừng tân kỹ sư HCMUTE! Chúc em luôn giữ vững ngọn lửa nhiệt huyết trên hành trình mới.',
    createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    isMock: true,
  },
];
