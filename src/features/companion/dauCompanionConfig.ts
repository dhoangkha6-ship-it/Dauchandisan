export type RobotCompanionMood = 'IDLE_HOVER' | 'GREET' | 'HAPPY' | 'POINT' | 'THINK';

export interface DauDialogueLine {
  id: string;
  mood: RobotCompanionMood;
  text: string;
}

export interface DauHintContext {
  zone:
    | 'courtyard'
    | 'lobby'
    | 'corridor'
    | 'fstar_corner'
    | 'library_glass_view'
    | 'library_entrance'
    | 'library'
    | 'library_bookshelves';
  teacherMet: boolean;
  schoolIntroCompleted: boolean;
  librarianMet: boolean;
  passportReceived: boolean;
  worldMapUnlocked: boolean;
}

export const DAU_COMPANION_IDENTITY = {
  name: 'DẤU',
  title: 'Người bạn đồng hành di sản',
  modeNote:
    'Chế độ hội thoại theo kịch bản tương tác tại chỗ (chưa kết nối API AI thời gian thực ở giai đoạn này).',
} as const;

/**
 * Exact 4-line introductory script mandated for School Entrance.
 */
export const DAU_INTRO_SCRIPT: readonly DauDialogueLine[] = [
  {
    id: 'dau_01',
    mood: 'GREET',
    text: 'Xin chào! Mình là DẤU, người bạn đồng hành của bạn.',
  },
  {
    id: 'dau_02',
    mood: 'HAPPY',
    text: 'Chúng ta sẽ bắt đầu hành trình khám phá di sản từ FPT School Huế.',
  },
  {
    id: 'dau_03',
    mood: 'POINT',
    text: 'Trước tiên, hãy gặp thầy cô ở phía trước trường để nhận nhiệm vụ.',
  },
  {
    id: 'dau_04',
    mood: 'GREET',
    text: 'Sau đó, chúng ta sẽ đến thư viện để nhận Hộ chiếu di sản.',
  },
] as const;

/**
 * Contextual helper hints guided by live student journey state (no permanent screen clutter).
 */
export function getDauContextualHint(ctx: DauHintContext): {
  title: string;
  message: string;
  mood: RobotCompanionMood;
  nextStepLabel: string;
} {
  if (!ctx.schoolIntroCompleted && !ctx.passportReceived && ctx.zone !== 'library' && ctx.zone !== 'library_bookshelves') {
    if (ctx.zone !== 'courtyard') {
      return {
        title: 'Gặp giáo viên ở sân trước',
        message:
          'Thầy cô đang đợi ở khu vực cổng chính của FPT School Huế. Hãy đi qua cửa chính trở ra sân trước để nhận nhiệm vụ đầu tiên nhé!',
        mood: 'POINT',
        nextStepLabel: 'Quay ra cổng chính gặp thầy cô',
      };
    }
    return {
      title: 'Gặp thầy cô ở phía trước trường',
      message: ctx.teacherMet
        ? 'Hãy hoàn tất cuộc trò chuyện với cô giáo ngay phía trước trường để nhận hướng dẫn vào thư viện.'
        : 'Cô giáo đang đứng tại sân trước tòa nhà. Dùng phím WASD / mũi tên hoặc chạm trực tiếp lên sân để di chuyển đến gần.',
      mood: 'POINT',
      nextStepLabel: 'Tiến tới gặp thầy cô ở cổng chính',
    };
  }

  if (!ctx.passportReceived) {
    if (ctx.zone === 'courtyard') {
      return {
        title: 'Bước qua cửa kính chính vào sảnh',
        message:
          'Nhiệm vụ đã sẵn sàng! Hãy bước lên bậc thềm ngũ sắc đi qua cửa kính tự động ở giữa để vào Sảnh chính FPT School Huế.',
        mood: 'POINT',
        nextStepLabel: 'Đi qua cửa kính chính vào sảnh trường',
      };
    }
    if (ctx.zone === 'fstar_corner') {
      return {
        title: 'Tham quan F-STAR CORNER',
        message:
          'Đây là góc vinh danh F-STAR giữa dải ngân hà! Khi tham quan xong, hãy lùi về phía cửa dưới để quay lại Sảnh chính và rẽ sang Thư viện.',
        mood: 'HAPPY',
        nextStepLabel: 'Quay lại Sảnh chính để sang Thư viện',
      };
    }
    if (ctx.zone === 'lobby' || ctx.zone === 'corridor') {
      return {
        title: 'Từ Sảnh chính sang Thư viện',
        message:
          'Bạn có thể ghé F-STAR CORNER ở bên trái, hoặc rẽ sang hành lang vách kính bên phải để bước vào Phòng Đọc GAMMA 1.01.',
        mood: 'POINT',
        nextStepLabel: 'Đi sang bên phải vào Thư viện',
      };
    }
    if (ctx.zone === 'library_glass_view') {
      return {
        title: 'Dọc hành lang Vách kính Thư viện',
        message:
          'Qua vách kính Thư viện Thân Thiện là phòng đọc của trường! Hãy đi tiếp về phía bên phải để tới cửa kính đôi GAMMA 1.01.',
        mood: 'POINT',
        nextStepLabel: 'Tiếp tục sang phải tới Cửa Thư viện',
      };
    }
    if (ctx.zone === 'library_entrance') {
      return {
        title: 'Bước qua Cửa kính Phòng Đọc GAMMA 1.01',
        message:
          'Bạn đã đứng ngay trước cửa Phòng Đọc GAMMA 1.01! Hãy đi thẳng qua hai cánh cửa kính ở chính giữa để vào bên trong Thư viện.',
        mood: 'POINT',
        nextStepLabel: 'Đi qua cửa kính đôi vào Thư viện',
      };
    }
    if (ctx.zone === 'library_bookshelves') {
      return {
        title: 'Khu Kệ sách số 1 & số 2',
        message:
          'Kệ số 1 và số 2 lưu giữ nhiều đầu sách về Lịch sử Việt Nam và Di sản Huế. Hãy quay lại không gian chính để gặp cô thủ thư tại quầy INFORMATION nhé!',
        mood: 'HAPPY',
        nextStepLabel: 'Quay lại quầy INFORMATION nhận Hộ chiếu',
      };
    }
    return {
      title: 'Gặp cô thủ thư tại quầy INFORMATION',
      message:
        'Chào mừng bạn đến Thư viện FPT School Huế! Hãy tiến đến quầy INFORMATION màu trắng–cam bên trái để trò chuyện cùng cô thủ thư và nhận Hộ chiếu di sản.',
      mood: 'GREET',
      nextStepLabel: 'Gặp cô thủ thư tại quầy INFORMATION',
    };
  }

  if (!ctx.worldMapUnlocked) {
    return {
      title: 'Mở xem Hộ chiếu di sản',
      message:
        'Bạn đã nhận Hộ chiếu di sản! Hãy mở sổ hộ chiếu hoặc trò chuyện thêm với cô thủ thư để mở khóa Bản đồ Việt Nam.',
      mood: 'HAPPY',
      nextStepLabel: 'Mở Hộ chiếu di sản & mở khóa bản đồ',
    };
  }

  return {
    title: 'Sẵn sàng khám phá Bản đồ Việt Nam',
    message:
      'Hộ chiếu di sản đã được lưu trên tài khoản của bạn và Bản đồ Việt Nam đã mở khóa với điểm đến Huế sẵn sàng!',
    mood: 'HAPPY',
    nextStepLabel: 'Mở Hộ chiếu hoặc khám phá Bản đồ Việt Nam',
  };
}
