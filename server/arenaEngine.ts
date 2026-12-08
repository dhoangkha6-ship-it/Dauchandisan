import type { DatabaseSync } from 'node:sqlite';
import { generateId } from './security.ts';

export type ArenaCategory = 'CIPHER' | 'MORSE' | 'MAP' | 'MEMORY' | 'LOGIC' | 'SKILLS';
export type ArenaDifficulty = 'EASY' | 'STANDARD' | 'HARD';

export interface ArenaQuestionPrompt {
  id: string;
  category: ArenaCategory;
  subType: string;
  prompt: string;
  clue?: string;
  cipherText?: string;
  morseSignal?: string;
  options?: string[];
  inputMode: 'TEXT' | 'CHOICE';
}

export interface ArenaAnswerKeyEntry {
  id: string;
  expectedNormalized: string;
  displayAnswer: string;
  explanation: string;
}

export const ITU_MORSE_TABLE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
  '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

export function normalizeVietnameseAnswer(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function encodeCaesar(text: string, shift: number): string {
  const norm = normalizeVietnameseAnswer(text);
  return norm
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + shift + 26) % 26) + 65);
      }
      return ch;
    })
    .join('');
}

export function encodeNumericCipher(text: string): string {
  const norm = normalizeVietnameseAnswer(text);
  return norm
    .split(' ')
    .map((word) =>
      word
        .split('')
        .map((ch) => {
          const code = ch.charCodeAt(0);
          return code >= 65 && code <= 90 ? String(code - 64) : ch;
        })
        .join('-'),
    )
    .join(' / ');
}

export function encodeToMorse(text: string): string {
  const norm = normalizeVietnameseAnswer(text);
  return norm
    .split(' ')
    .map((word) =>
      word
        .split('')
        .map((ch) => ITU_MORSE_TABLE[ch] ?? '')
        .filter(Boolean)
        .join(' '),
    )
    .join(' / ');
}

interface GeneratedChallengeSet {
  prompts: ArenaQuestionPrompt[];
  answerKey: ArenaAnswerKeyEntry[];
}

export function generateArenaChallengeSet(
  category: ArenaCategory,
  difficulty: ArenaDifficulty,
): GeneratedChallengeSet {
  const shift = difficulty === 'EASY' ? 1 : difficulty === 'STANDARD' ? 3 : 5;

  if (category === 'CIPHER') {
    const items = [
      {
        id: 'cip-1',
        subType: 'CAESAR_SHIFT',
        word: 'SONG HUONG',
        clue: `Mật thư dịch chuyển Caesar (+${shift}): lùi mỗi chữ cái về trước ${shift} bước trong bảng chữ cái A–Z (không dấu).`,
        cipherText: encodeCaesar('SONG HUONG', shift),
        explanation: 'Sông Hương là dòng sông biểu tượng chảy qua trung tâm thành phố Huế.',
      },
      {
        id: 'cip-2',
        subType: 'NUMERIC_ALPHABET',
        word: 'NGO MON',
        clue: 'Mật thư số (A=1, B=2, ..., Z=26): giải mã từng số thành chữ cái không dấu.',
        cipherText: encodeNumericCipher('NGO MON'),
        explanation: 'Ngọ Môn là cổng chính phía Nam của Hoàng thành Huế.',
      },
      {
        id: 'cip-3',
        subType: 'CAESAR_SHIFT',
        word: 'CUU DINH',
        clue: `Mật thư dịch chuyển Caesar (+${shift}): tên bảo vật đúc bằng đồng trước Thế Tổ Miếu (viết không dấu).`,
        cipherText: encodeCaesar('CUU DINH', shift),
        explanation: 'Cửu Đỉnh nhà Nguyễn gồm 9 đỉnh đồng đúc thời vua Minh Mạng (1835–1837).',
      },
    ];
    return {
      prompts: items.map((it) => ({
        id: it.id,
        category: 'CIPHER',
        subType: it.subType,
        prompt: 'Giải mã mật thư di sản sau (nhập tiếng Việt không dấu):',
        clue: it.clue,
        cipherText: it.cipherText,
        inputMode: 'TEXT',
      })),
      answerKey: items.map((it) => ({
        id: it.id,
        expectedNormalized: normalizeVietnameseAnswer(it.word),
        displayAnswer: it.word,
        explanation: it.explanation,
      })),
    };
  }

  if (category === 'MORSE') {
    const words =
      difficulty === 'EASY'
        ? [
            { id: 'mrs-1', word: 'HUE', hint: 'Tên vùng đất Cố đô (3 chữ cái).' },
            { id: 'mrs-2', word: 'SEN', hint: 'Loài hoa biểu trưng thanh cao ở Huế (3 chữ cái).' },
            { id: 'mrs-3', word: 'NON LA', hint: 'Sản phẩm thủ công truyền thống nổi tiếng (viết không dấu).' },
          ]
        : [
            { id: 'mrs-1', word: 'NHA NHAC', hint: 'Di sản văn hóa phi vật thể đại diện của nhân loại tại Huế (không dấu).' },
            { id: 'mrs-2', word: 'DAI NOI', hint: 'Quần thể kiến trúc cung đình trung tâm (không dấu).' },
            { id: 'mrs-3', word: 'TAM GIANG', hint: 'Hệ đầm phá lớn nhất Đông Nam Á tại Huế (không dấu).' },
          ];
    return {
      prompts: words.map((w) => ({
        id: w.id,
        category: 'MORSE',
        subType: 'ITU_MORSE_SIGNAL',
        prompt: 'Nghe / quan sát tín hiệu Morse và giải mã từ khóa (tiếng Việt không dấu):',
        clue: w.hint,
        morseSignal: encodeToMorse(w.word),
        inputMode: 'TEXT',
      })),
      answerKey: words.map((w) => ({
        id: w.id,
        expectedNormalized: normalizeVietnameseAnswer(w.word),
        displayAnswer: w.word,
        explanation: `Tín hiệu Morse "${encodeToMorse(w.word)}" giải mã thành "${w.word}".`,
      })),
    };
  }

  if (category === 'MAP') {
    const items = [
      {
        id: 'map-1',
        prompt: 'Trên bản đồ địa lí Huế, cửa chính Ngọ Môn của Hoàng thành hướng về phía nào?',
        options: ['Hướng Nam (nhìn ra Sông Hương)', 'Hướng Bắc', 'Hướng Tây Bắc', 'Hướng Đông Bắc'],
        answer: 'Hướng Nam (nhìn ra Sông Hương)',
        explanation: 'Hoàng thành Huế quay mặt về hướng Nam, nhìn ra Sông Hương và núi Ngự Bình.',
      },
      {
        id: 'map-2',
        prompt: 'Nếu đi từ Rừng quốc gia Bạch Mã xuôi theo dòng nước ra biển, tuyến địa lí đúng là:',
        options: [
          'Núi Bạch Mã → Sông Hương → Đầm phá Tam Giang → Biển Đông',
          'Biển Đông → Đầm phá Tam Giang → Núi Bạch Mã',
          'Đầm phá Tam Giang → Núi Bạch Mã → Sông Hương',
          'Sông Hương → Núi Bạch Mã → Đầm phá Tam Giang',
        ],
        answer: 'Núi Bạch Mã → Sông Hương → Đầm phá Tam Giang → Biển Đông',
        explanation: 'Địa hình Huế dốc dần từ Tây (dãy Trường Sơn / Bạch Mã) sang Đông (đồng bằng, đầm phá, biển).',
      },
      {
        id: 'map-3',
        prompt: 'Di tích Tháp Chăm Phú Diên (di chỉ khảo cổ ven biển) nằm ở khu vực nào của Huế?',
        options: ['Vùng ven biển Phú Vang (phía Đông)', 'Đỉnh núi Bạch Mã (phía Tây)', 'Trong Tử Cấm Thành', 'Thượng nguồn A Lưới'],
        answer: 'Vùng ven biển Phú Vang (phía Đông)',
        explanation: 'Tháp Phú Diên được phát hiện sâu dưới cồn cát ven biển xã Phú Diên, Phú Vang.',
      },
    ];
    return {
      prompts: items.map((it) => ({
        id: it.id,
        category: 'MAP',
        subType: 'GEO_ORIENTATION',
        prompt: it.prompt,
        options: it.options,
        inputMode: 'CHOICE',
      })),
      answerKey: items.map((it) => ({
        id: it.id,
        expectedNormalized: normalizeVietnameseAnswer(it.answer),
        displayAnswer: it.answer,
        explanation: it.explanation,
      })),
    };
  }

  if (category === 'MEMORY') {
    const items = [
      {
        id: 'mem-1',
        prompt: 'Cặp hiện vật — làng nghề truyền thống nào sau đây khớp chính xác?',
        options: [
          'Tranh dân gian Làng Sình — In mộc bản & tô màu tự nhiên',
          'Hoa giấy Thanh Tiên — Đúc đồng nguyên khối',
          'Pháp lam Huế — Đan lát tre nứa',
          'Gốm Phước Tích — Dệt lụa tơ tằm',
        ],
        answer: 'Tranh dân gian Làng Sình — In mộc bản & tô màu tự nhiên',
        explanation: 'Tranh Làng Sình nổi tiếng với kỹ thuật khắc ván gỗ in nét đen và tô màu thủ công.',
      },
      {
        id: 'mem-2',
        prompt: 'Đặc trưng nhận diện kiến trúc Nhà Rường cổ xứ Huế là gì?',
        options: [
          'Hệ vì kèo gỗ liên kết mộng hoàn toàn không dùng đinh sắt',
          'Tường kính hiện đại nhiều tầng',
          'Mái vòm thép công nghiệp',
          'Xây hoàn toàn bằng gạch đỏ không có sân vườn',
        ],
        answer: 'Hệ vì kèo gỗ liên kết mộng hoàn toàn không dùng đinh sắt',
        explanation: 'Nhà Rường Huế nổi tiếng với kết cấu cột – kèo gỗ chạm khắc lắp ghép bằng mộng gỗ tinh xảo.',
      },
      {
        id: 'mem-3',
        prompt: 'Chín đỉnh đồng đúc nổi 162 hình tượng non sông, sản vật Việt Nam có tên là gì?',
        options: ['Cửu Đỉnh nhà Nguyễn', 'Trống đồng Đông Sơn', 'Chuông chùa Thiên Mụ', 'Bia Tiến sĩ Văn Miếu'],
        answer: 'Cửu Đỉnh nhà Nguyễn',
        explanation: 'Cửu Đỉnh đặt trước Thế Tổ Miếu được UNESCO ghi danh Di sản Tư liệu Thế giới khu vực châu Á – Thái Bình Dương năm 2024.',
      },
    ];
    return {
      prompts: items.map((it) => ({
        id: it.id,
        category: 'MEMORY',
        subType: 'ARTIFACT_MATCH',
        prompt: it.prompt,
        options: it.options,
        inputMode: 'CHOICE',
      })),
      answerKey: items.map((it) => ({
        id: it.id,
        expectedNormalized: normalizeVietnameseAnswer(it.answer),
        displayAnswer: it.answer,
        explanation: it.explanation,
      })),
    };
  }

  if (category === 'LOGIC') {
    const items = [
      {
        id: 'log-1',
        prompt: 'Sắp xếp đúng trình tự thời gian của các dấu mốc văn hóa – lịch sử trên đất Huế:',
        options: [
          'Văn hóa Sa Huỳnh → Văn hóa Chăm-pa → Phú Xuân – Đàng Trong → Kinh đô triều Nguyễn',
          'Kinh đô triều Nguyễn → Văn hóa Sa Huỳnh → Phú Xuân – Đàng Trong → Văn hóa Chăm-pa',
          'Phú Xuân – Đàng Trong → Văn hóa Chăm-pa → Văn hóa Sa Huỳnh → Kinh đô triều Nguyễn',
          'Văn hóa Chăm-pa → Kinh đô triều Nguyễn → Văn hóa Sa Huỳnh → Phú Xuân – Đàng Trong',
        ],
        answer: 'Văn hóa Sa Huỳnh → Văn hóa Chăm-pa → Phú Xuân – Đàng Trong → Kinh đô triều Nguyễn',
        explanation: 'Các tầng văn hóa Huế nối tiếp nhau từ Tiền sử/Sa Huỳnh, Chăm-pa, Đàng Trong đến triều Nguyễn.',
      },
      {
        id: 'log-2',
        prompt: 'Quy luật dãy số di sản: 1, 3, 6, 10, 15, ? — Số tiếp theo là:',
        options: ['21', '18', '20', '25'],
        answer: '21',
        explanation: 'Hiệu giữa các số tăng dần (+2, +3, +4, +5, +6), nên 15 + 6 = 21.',
      },
      {
        id: 'log-3',
        prompt: 'Ba bạn An, Bình, Chi lần lượt ghé Trạm 1, Trạm 3, Trạm 5. Biết An không đi Trạm 1 và Trạm 5; Bình không đi Trạm 5. Vậy Chi đi trạm nào?',
        options: ['Trạm 5', 'Trạm 1', 'Trạm 3', 'Không xác định được'],
        answer: 'Trạm 5',
        explanation: 'An chỉ có thể đi Trạm 3; Bình không đi Trạm 5 nên Bình đi Trạm 1; suy ra Chi đi Trạm 5.',
      },
    ];
    return {
      prompts: items.map((it) => ({
        id: it.id,
        category: 'LOGIC',
        subType: 'DEDUCTION',
        prompt: it.prompt,
        options: it.options,
        inputMode: 'CHOICE',
      })),
      answerKey: items.map((it) => ({
        id: it.id,
        expectedNormalized: normalizeVietnameseAnswer(it.answer),
        displayAnswer: it.answer,
        explanation: it.explanation,
      })),
    };
  }

  // SKILLS
  const items = [
    {
      id: 'skl-1',
      prompt: 'Khi nhận được tin nhắn từ người lạ gửi đường link lạ kèm lời hứa tặng quà trong game học tập, em nên làm gì?',
      options: [
        'Không bấm vào liên kết, chặn và báo cáo cho giáo viên',
        'Bấm vào xem thử rồi thoát ra',
        'Chia sẻ mật khẩu để nhận quà',
        'Gửi lại số điện thoại của mình để xác nhận',
      ],
      answer: 'Không bấm vào liên kết, chặn và báo cáo cho giáo viên',
      explanation: 'An toàn số học đường: tuyệt đối không mở link lạ, không chia sẻ thông tin cá nhân và báo ngay cho giáo viên.',
    },
    {
      id: 'skl-2',
      prompt: 'Khi tham quan di tích Hoàng thành Huế cùng lớp, hành động nào thể hiện ý thức bảo vệ di sản đúng nhất?',
      options: [
        'Đi đúng lối quy định, không chạm vào hiện vật cổ và giữ vệ sinh chung',
        'Khắc tên lưu niệm lên tường thành',
        'Leo lên bệ đá để chụp ảnh gần hơn',
        'Tách đoàn đi vào khu vực đang trùng tu có biển cấm',
      ],
      answer: 'Đi đúng lối quy định, không chạm vào hiện vật cổ và giữ vệ sinh chung',
      explanation: 'Bảo vệ di sản bắt đầu từ việc tôn trọng quy định bảo tồn và giữ nguyên trạng hiện vật.',
    },
    {
      id: 'skl-3',
      prompt: 'Để kiểm chứng một thông tin lịch sử về Huế em đọc trên mạng xã hội, cách đáng tin cậy nhất là:',
      options: [
        'Đối chiếu với Tài liệu Giáo dục địa phương, bảo tàng hoặc nguồn chính thống',
        'Tin ngay nếu bài viết có nhiều lượt thích',
        'Hỏi ngẫu nhiên một tài khoản ẩn danh',
        'Chia sẻ lại ngay trước khi kiểm tra',
      ],
      answer: 'Đối chiếu với Tài liệu Giáo dục địa phương, bảo tàng hoặc nguồn chính thống',
      explanation: 'Tư duy phản biện và năng lực thông tin luôn đối chiếu nguồn học thuật chính thống.',
    },
  ];
  return {
    prompts: items.map((it) => ({
      id: it.id,
      category: 'SKILLS',
      subType: 'CITIZENSHIP_SKILLS',
      prompt: it.prompt,
      options: it.options,
      inputMode: 'CHOICE',
    })),
    answerKey: items.map((it) => ({
      id: it.id,
      expectedNormalized: normalizeVietnameseAnswer(it.answer),
      displayAnswer: it.answer,
      explanation: it.explanation,
    })),
  };
}

/**
 * Transparent Server-Side Scoring (V9.0 §22):
 * - Accuracy: up to 800 pts
 * - Time Bonus: up to 200 pts, awarded ONLY for correct answers (accuracy > speed!)
 * - Never trusts frontend-supplied scores.
 */
export function gradeArenaSubmission(
  answerKey: ArenaAnswerKeyEntry[],
  submittedAnswers: Record<string, string>,
  elapsedSec: number,
  maxDurationSec = 180,
): {
  correctCount: number;
  totalQuestions: number;
  accuracyScore: number;
  timeBonus: number;
  totalScore: number;
  breakdown: Array<{ id: string; correct: boolean; expected: string; explanation: string }>;
} {
  const totalQuestions = Math.max(1, answerKey.length);
  let correctCount = 0;

  const breakdown = answerKey.map((entry) => {
    const raw = String(submittedAnswers[entry.id] ?? '');
    const correct = normalizeVietnameseAnswer(raw) === entry.expectedNormalized;
    if (correct) correctCount += 1;
    return {
      id: entry.id,
      correct,
      expected: entry.displayAnswer,
      explanation: entry.explanation,
    };
  });

  const accuracyRatio = correctCount / totalQuestions;
  const accuracyScore = Math.round(accuracyRatio * 800);

  // Time bonus scales with remaining time AND ONLY proportional to correct answers
  const clampedElapsed = Math.max(0, Math.min(maxDurationSec, elapsedSec));
  const timeFactor = Math.max(0, (maxDurationSec - clampedElapsed) / maxDurationSec);
  const timeBonus = correctCount > 0 ? Math.round(accuracyRatio * timeFactor * 200) : 0;

  return {
    correctCount,
    totalQuestions,
    accuracyScore,
    timeBonus,
    totalScore: accuracyScore + timeBonus,
    breakdown,
  };
}

/**
 * Deterministic, idempotent Achievement Badges (V9.0 §24 — zero duplicates, zero random loot).
 */
export function evaluateAndAwardArenaBadges(
  db: DatabaseSync,
  userId: string,
  category: ArenaCategory,
  correctCount: number,
  totalQuestions: number,
): string[] {
  const awarded: string[] = [];
  const grant = (code: string, name: string, cat = 'ARENA') => {
    const res = db
      .prepare(
        `INSERT OR IGNORE INTO student_badges (id, user_id, badge_code, badge_name, category)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(generateId('bdg'), userId, code, name, cat);
    if (res.changes > 0) awarded.push(code);
  };

  if (correctCount === totalQuestions && totalQuestions > 0) {
    if (category === 'CIPHER') grant('CIPHER_MASTER', 'Bậc thầy mật mã');
    if (category === 'MORSE') grant('MORSE_DECODER', 'Người giải mã Morse');
    if (category === 'LOGIC') grant('LOGIC_THINKER', 'Nhà tư duy logic');
    if (category === 'MEMORY' || category === 'MAP') grant('SHARP_EXPLORER', 'Nhà khám phá tinh mắt');
    if (category === 'SKILLS') grant('HERITAGE_GUARDIAN', 'Người bảo vệ di sản');
  }

  const completedMatches = (
    db
      .prepare(`SELECT COUNT(*) AS cnt FROM arena_match_players WHERE user_id = ? AND submitted_at IS NOT NULL`)
      .get(userId) as { cnt: number }
  ).cnt;
  if (completedMatches >= 3) {
    grant('PERSISTENT_EXPLORER', 'Nhà khám phá bền bỉ');
  }

  return awarded;
}