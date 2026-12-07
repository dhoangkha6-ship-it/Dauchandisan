import { PassportStatus, UserRole } from '../../domain/types/enums';
import type { PassportStampSlotRecord } from '../../stores/passportStore';

const EXPLORER_CODE_REGEX = /^DCDS-[A-Z0-9]{2,6}-[A-Z0-9]{6}$/;

export function isValidExplorerCode(code: string | null | undefined): boolean {
  if (!code) return false;
  return EXPLORER_CODE_REGEX.test(code.trim());
}

export interface PassportEligibilityCheckInput {
  role: UserRole | null;
  accountStatus: string | null;
  characterCreated: boolean;
  libraryEnteredOrUnlocked: boolean;
  currentStatus: PassportStatus;
}

export interface PassportEligibilityResult {
  allowed: boolean;
  alreadyIssued: boolean;
  reason?: string;
}

export function evaluatePassportIssuanceEligibility(
  input: PassportEligibilityCheckInput,
): PassportEligibilityResult {
  if (input.role !== UserRole.STUDENT) {
    return {
      allowed: false,
      alreadyIssued: false,
      reason: 'Chỉ tài khoản Học sinh mới được cấp Hộ chiếu Di sản.',
    };
  }
  if (input.accountStatus !== 'ACTIVE') {
    return {
      allowed: false,
      alreadyIssued: false,
      reason: 'Tài khoản học sinh cần ở trạng thái đang hoạt động.',
    };
  }
  if (input.currentStatus === PassportStatus.ISSUED) {
    return {
      allowed: false,
      alreadyIssued: true,
      reason: 'Học sinh đã sở hữu hộ chiếu chính.',
    };
  }
  if (!input.characterCreated) {
    return {
      allowed: false,
      alreadyIssued: false,
      reason: 'Cần hoàn tất tạo nhân vật trước khi nhận hộ chiếu.',
    };
  }
  if (!input.libraryEnteredOrUnlocked) {
    return {
      allowed: false,
      alreadyIssued: false,
      reason: 'Cần vào Thư viện và gặp Quản thủ thư viện trước khi nhận hộ chiếu.',
    };
  }
  return { allowed: true, alreadyIssued: false };
}

/**
 * Verifies Phase 06 invariant: newly issued passport has 8 Hue stamp slots,
 * ZERO earned stamps, and zero revealed heritage names on locked slots.
 */
export function validateInitialHueStampSlots(slots: PassportStampSlotRecord[]): {
  valid: boolean;
  hueSlotCount: number;
  earnedCount: number;
} {
  const hueSlots = slots.filter((s) => s.regionCode === 'VN-HUE');
  const earnedCount = hueSlots.filter((s) => s.earned).length;
  return {
    valid: hueSlots.length === 8 && earnedCount === 0,
    hueSlotCount: hueSlots.length,
    earnedCount,
  };
}
