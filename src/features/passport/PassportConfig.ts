import type { PassportStampSlotRecord } from '../../stores/passportStore';

export const PASSPORT_IDENTITY = {
  titleVi: 'HỘ CHIẾU DI SẢN',
  titleEn: 'HERITAGE PASSPORT',
  brandName: 'DẤU CHÂN DI SẢN',
  editionLabel: 'PHIÊN BẢN DI SẢN VIỆT NAM · SỔ SƯU TẦM ĐIỆN TỬ',
  defaultRegionCode: 'VN-HUE',
  defaultRegionName: 'Huế',
  hueStampSlotCount: 8,
} as const;

export const PASSPORT_REVEAL_COPY = {
  heading: 'HỘ CHIẾU DI SẢN ĐÃ SẴN SÀNG!',
  subheading: 'Hành trình khám phá di sản của em chính thức bắt đầu.',
  viewCta: 'Mở hộ chiếu',
  continueCta: 'Tiếp tục hành trình',
  skipAnimationLabel: 'Bỏ qua hiệu ứng',
} as const;

export interface PassportFutureSection {
  id: string;
  title: string;
  description: string;
  phaseLabel: string;
}

export const PASSPORT_EXTENSION_SECTIONS: readonly PassportFutureSection[] = [
  {
    id: 'other-regions',
    title: 'Di sản các vùng miền khác',
    description: 'Kiến trúc hộ chiếu sẵn sàng mở rộng thêm nhiều vùng di sản Việt Nam trong các chặng tiếp theo.',
    phaseLabel: 'Sắp mở rộng',
  },
  {
    id: 'badges',
    title: 'Bộ sưu tập huy hiệu',
    description: 'Lưu giữ các huy hiệu ghi nhận sự kiên trì, quan sát tinh tế và tinh thần học hỏi của em.',
    phaseLabel: 'Sắp mở rộng',
  },
  {
    id: 'journal',
    title: 'Nhật ký hành trình',
    description: 'Ghi chép lại những câu chuyện lịch sử và cảm nhận cá nhân sau mỗi điểm đến.',
    phaseLabel: 'Sắp mở rộng',
  },
  {
    id: 'achievements',
    title: 'Thành tích học tập',
    description: 'Đồng bộ với hệ thống tích lũy khi em hoàn thành từng nhiệm vụ thực tế.',
    phaseLabel: 'Sắp mở rộng',
  },
];

export function createDefaultHueStampSlots(): PassportStampSlotRecord[] {
  return Array.from({ length: PASSPORT_IDENTITY.hueStampSlotCount }, (_, idx) => {
    const slotNumber = idx + 1;
    const padded = String(slotNumber).padStart(2, '0');
    return {
      stampId: `STAMP-HUE-${padded}`,
      regionId: 'REG-HUE',
      regionCode: 'VN-HUE',
      slotNumber,
      slotCode: `HUE-${padded}`,
      earned: false,
      awardedAt: null,
    };
  });
}

export function formatPassportDateVi(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Đang cập nhật';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'Đang cập nhật';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
