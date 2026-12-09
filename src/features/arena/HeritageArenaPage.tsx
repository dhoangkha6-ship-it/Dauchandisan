import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Brain,
  Compass,
  KeyRound,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { useSessionStore } from '../../stores/sessionStore';

type ArenaCategory = 'CIPHER' | 'MORSE' | 'MAP' | 'MEMORY' | 'LOGIC' | 'SKILLS';

interface ArenaPrompt {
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

interface LeaderboardEntry {
  rank?: number;
  playerId?: string;
  nickname?: string;
  classCode?: string;
  class_code?: string;
  class_name?: string;
  totalArenaPoints?: number;
  avg_score?: number;
  wins?: number;
}

interface BadgeItem {
  id: string;
  badge_code: string;
  badge_name: string;
  category: string;
  awarded_at: string;
}

const CATEGORIES: Array<{ id: ArenaCategory; name: string; desc: string; icon: typeof KeyRound }> = [
  { id: 'CIPHER', name: 'Giải mã mật thư', desc: 'Caesar, mật thư số & từ khóa lịch sử', icon: KeyRound },
  { id: 'MORSE', name: 'Giải mã Morse', desc: 'Âm thanh Web Audio & tín hiệu đèn sáng', icon: Radio },
  { id: 'MAP', name: 'Giải mã bản đồ', desc: 'Phương hướng, tọa độ & tuyến di sản', icon: Compass },
  { id: 'MEMORY', name: 'Trí nhớ di sản', desc: 'Ghép hiện vật, làng nghề & kiến trúc', icon: Sparkles },
  { id: 'LOGIC', name: 'Tư duy logic', desc: 'Trình tự thời gian, quy luật & suy luận', icon: Brain },
  { id: 'SKILLS', name: 'Thử thách kỹ năng', desc: 'An toàn số, phản biện & bảo vệ di sản', icon: ShieldCheck },
];

/**
 * Web Audio API Morse tone & light lamp player (V9.0 §19B — zero AI audio required).
 */
function useMorsePlayer() {
  const [lampOn, setLampOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  const playMorse = async (signal: string) => {
    if (playing || !signal) return;
    setPlaying(true);
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ctxRef.current) ctxRef.current = new AudioCtx();
      const ctx = ctxRef.current;
      const unitMs = 110;

      const beep = (ms: number) =>
        new Promise<void>((resolve) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 680;
          gain.gain.value = 0.12;
          osc.connect(gain);
          gain.connect(ctx.destination);
          setLampOn(true);
          osc.start();
          window.setTimeout(() => {
            osc.stop();
            setLampOn(false);
            resolve();
          }, ms);
        });

      const pause = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

      for (const ch of signal) {
        if (ch === '.') {
          await beep(unitMs);
          await pause(unitMs);
        } else if (ch === '-') {
          await beep(unitMs * 3);
          await pause(unitMs);
        } else if (ch === ' ') {
          await pause(unitMs * 2);
        } else if (ch === '/') {
          await pause(unitMs * 4);
        }
      }
    } catch {
      // Audio playback blocked by browser autoplay policy
    } finally {
      setLampOn(false);
      setPlaying(false);
    }
  };

  return { lampOn, playing, playMorse };
}

/**
 * Master Prompt V9.0 §18–§24 — ĐẤU TRƯỜNG TRÍ TUỆ (Heritage Arena).
 * Bright 2D intellectual competition hub — zero violence, server-graded, separate from curriculum scores.
 */
export function HeritageArenaPage() {
  const token = useSessionStore((s) => s.accessToken);
  const { lampOn, playing, playMorse } = useMorsePlayer();

  const [tab, setTab] = useState<'PLAY' | 'LEADERBOARD' | 'BADGES'>('PLAY');
  const [selectedCategory, setSelectedCategory] = useState<ArenaCategory>('CIPHER');
  const [selectedMode, setSelectedMode] = useState<'PRACTICE' | 'DUEL_1V1' | 'INTERCLASS'>('PRACTICE');
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<ArenaPrompt[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{
    correctCount: number;
    totalQuestions: number;
    accuracyScore: number;
    timeBonus: number;
    totalScore: number;
    newlyAwardedBadges: string[];
  } | null>(null);
  const [leaderboardScope, setLeaderboardScope] = useState<'PERSONAL' | 'CLASS'>('PERSONAL');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [morseTable, setMorseTable] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const authHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  };

  useEffect(() => {
    void fetch('/api/arena/catalog', { headers: authHeaders(), credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.morseTable) setMorseTable(d.morseTable);
      })
      .catch(() => null);
  }, []);

  useEffect(() => {
    if (tab === 'LEADERBOARD') {
      void fetch(`/api/arena/leaderboard?scope=${leaderboardScope}`, {
        headers: authHeaders(),
        credentials: 'include',
      })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setLeaderboard(d.entries ?? []);
        })
        .catch(() => null);
    } else if (tab === 'BADGES') {
      void fetch('/api/arena/badges/my', { headers: authHeaders(), credentials: 'include' })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok) setBadges(d.badges ?? []);
        })
        .catch(() => null);
    }
  }, [tab, leaderboardScope]);

  const startMatch = async () => {
    setResult(null);
    setAnswers({});
    setStatusMessage(null);
    const res = await fetch('/api/arena/matches', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        mode: selectedMode,
        category: selectedCategory,
        difficulty: 'STANDARD',
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMessage(data.message || 'Không thể khởi tạo phòng thi đấu.');
      return;
    }
    setActiveMatchId(data.match.id);
    setPrompts(data.match.prompts ?? []);
    if (selectedMode !== 'PRACTICE') {
      setStatusMessage(`Đã tạo phòng ${selectedMode} (Mã phòng: ${data.match.id}). Chờ đối thủ tham gia và bấm Sẵn sàng!`);
    }
  };

  const submitMatch = async () => {
    if (!activeMatchId) return;
    const res = await fetch(`/api/arena/matches/${activeMatchId}/submit`, {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ answers }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setStatusMessage(data.message || 'Không thể chấm bài.');
      return;
    }
    setResult({ ...data.result, newlyAwardedBadges: data.newlyAwardedBadges ?? [] });
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#DFF3FF] via-[#FFF8E8] to-[#F4E9CF] px-4 py-6 text-[#243A36]">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5]/95 px-5 py-4 shadow-md">
          <div className="flex items-center gap-3">
            <Link
              to={ROUTES.STUDENT_MAP_HUE}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFCCA3] bg-[#FFF8E8] px-3 py-2 text-sm font-bold text-[#28584C] hover:bg-[#F3E5C8]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Bản đồ Huế</span>
            </Link>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1E4B3E] sm:text-3xl">
                ĐẤU TRƯỜNG DI SẢN
              </h1>
              <p className="text-xs font-medium text-[#536D65] sm:text-sm">
                Sân chơi mật thư, Morse, bản đồ, tư duy & thi vượt cấp · Tách biệt hoàn toàn với điểm chính khóa & Hộ chiếu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['PLAY', 'LEADERBOARD', 'BADGES'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${
                  tab === t
                    ? 'bg-[#1E4B3E] text-[#FFF9EC] shadow-xs'
                    : 'border border-[#DFCCA3] bg-white text-[#28584C] hover:bg-[#FFF8E8]'
                }`}
              >
                {t === 'PLAY' && <Users className="h-4 w-4" />}
                {t === 'LEADERBOARD' && <Trophy className="h-4 w-4 text-[#D99621]" />}
                {t === 'BADGES' && <Award className="h-4 w-4 text-[#D99621]" />}
                <span>{t === 'PLAY' ? 'Thi đấu' : t === 'LEADERBOARD' ? 'Bảng xếp hạng' : 'Huy hiệu'}</span>
              </button>
            ))}
          </div>
        </header>

        {tab === 'PLAY' && (
          <>
            {/* Mode & Category Selector */}
            {!activeMatchId && (
              <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ['PRACTICE', 'Luyện tập cá nhân'],
                      ['DUEL_1V1', 'Thách đấu 1v1'],
                      ['INTERCLASS', 'Thi vượt cấp / Liên lớp'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedMode(id)}
                      className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold ${
                        selectedMode === id
                          ? 'bg-[#C27812] text-[#FFFDF8]'
                          : 'border border-[#DFCCA3] bg-[#FFF8E8] text-[#28584C]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${
                          active
                            ? 'border-[#1E4B3E] bg-[#EAF6F0]'
                            : 'border-[#EBD9B5] bg-white hover:border-[#C8A96E]'
                        }`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E4B3E] text-[#F8CC65]">
                          <Icon className="h-5 w-5" />
                        </span>
                        <div>
                          <h2 className="font-bold text-[#1E4B3E]">{cat.name}</h2>
                          <p className="mt-0.5 text-xs text-[#536D65]">{cat.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    data-testid="arena-start-match"
                    onClick={() => void startMatch()}
                    className="cursor-pointer rounded-2xl bg-gradient-to-b from-[#F2B23D] to-[#C06B0E] px-7 py-3 text-base font-bold text-[#FFFDF8] shadow-md hover:brightness-105"
                  >
                    Bắt đầu thử thách
                  </button>
                </div>
              </section>
            )}

            {statusMessage && (
              <div className="rounded-2xl border border-[#DFCCA3] bg-[#FFF8DC] px-4 py-3 text-sm font-bold text-[#7C4D0B]">
                {statusMessage}
              </div>
            )}

            {/* Active Challenge Stage */}
            {activeMatchId && prompts.length > 0 && (
              <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-lg">
                <div className="flex items-center justify-between border-b border-[#EBD9B5] pb-3">
                  <h2 className="font-display text-xl font-bold text-[#1E4B3E]">
                    Thử thách {CATEGORIES.find((c) => c.id === selectedCategory)?.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMatchId(null);
                      setPrompts([]);
                      setResult(null);
                    }}
                    className="cursor-pointer rounded-xl border border-[#DFCCA3] px-3 py-1.5 text-xs font-bold text-[#28584C]"
                  >
                    Đổi chủ đề
                  </button>
                </div>

                {prompts.map((q, index) => (
                  <div key={q.id} className="space-y-2.5 rounded-2xl border border-[#EBD9B5] bg-white p-4">
                    <p className="text-base font-bold text-[#1E4B3E] sm:text-lg">
                      Câu {index + 1}: {q.prompt}
                    </p>
                    {q.clue && <p className="text-sm text-[#4D665E]">{q.clue}</p>}

                    {q.cipherText && (
                      <div className="rounded-xl bg-[#18382E] px-4 py-3 font-mono text-lg font-bold tracking-widest text-[#F8CC65]">
                        {q.cipherText}
                      </div>
                    )}

                    {q.morseSignal && (
                      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#18382E] px-4 py-3 text-[#FFF9EC]">
                        <span
                          className={`h-4 w-4 rounded-full transition ${
                            lampOn ? 'bg-[#F8CC65] shadow-[0_0_14px_#F8CC65]' : 'bg-white/25'
                          }`}
                        />
                        <span className="font-mono text-lg font-bold tracking-widest text-[#F8CC65]">
                          {q.morseSignal}
                        </span>
                        <button
                          type="button"
                          disabled={playing}
                          onClick={() => void playMorse(q.morseSignal!)}
                          className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#2C6B57] px-3 py-1.5 text-xs font-bold hover:bg-[#357D68] disabled:opacity-50"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>{playing ? 'Đang phát...' : 'Phát tín hiệu Morse'}</span>
                        </button>
                      </div>
                    )}

                    {q.inputMode === 'TEXT' ? (
                      <input
                        type="text"
                        value={answers[q.id] ?? ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Nhập đáp án giải mã (tiếng Việt không dấu)..."
                        className="w-full rounded-xl border-2 border-[#DFCCA3] px-4 py-2.5 font-mono text-base uppercase outline-none focus:border-[#1E4B3E]"
                      />
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(q.options ?? []).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`cursor-pointer rounded-xl border-2 px-4 py-2.5 text-left text-sm font-semibold ${
                              answers[q.id] === opt
                                ? 'border-[#1E4B3E] bg-[#EAF6F0] text-[#1E4B3E]'
                                : 'border-[#EBD9B5] bg-[#FFFDF8] hover:border-[#C8A96E]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {/* Practice Morse Reference Table */}
                {selectedCategory === 'MORSE' && selectedMode === 'PRACTICE' && Object.keys(morseTable).length > 0 && (
                  <details className="rounded-2xl border border-[#DFCCA3] bg-[#FFF8E8] p-3 text-xs">
                    <summary className="cursor-pointer font-bold text-[#1E4B3E]">
                      Bảng tra cứu mã Morse quốc tế (Chế độ luyện tập)
                    </summary>
                    <div className="mt-2 grid grid-cols-4 gap-1.5 font-mono sm:grid-cols-8">
                      {Object.entries(morseTable).map(([k, v]) => (
                        <span key={k} className="rounded bg-white px-2 py-1 text-center font-bold">
                          {k}: {v}
                        </span>
                      ))}
                    </div>
                  </details>
                )}

                {!result ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      data-testid="arena-submit-answers"
                      onClick={() => void submitMatch()}
                      className="cursor-pointer rounded-2xl bg-[#1E4B3E] px-7 py-3 text-base font-bold text-[#FFF9EC] shadow-md hover:bg-[#14352B]"
                    >
                      Nộp bài & Chấm điểm máy chủ
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-5 text-emerald-950">
                    <h3 className="font-display text-xl font-bold">
                      Kết quả: {result.correctCount}/{result.totalQuestions} câu đúng · Tổng {result.totalScore} điểm
                    </h3>
                    <p className="mt-1 text-sm">
                      Điểm chính xác: <strong>{result.accuracyScore}</strong> · Điểm thời gian:{' '}
                      <strong>{result.timeBonus}</strong>
                    </p>
                    {result.newlyAwardedBadges.length > 0 && (
                      <p className="mt-2 text-sm font-bold text-amber-800">
                        🏅 Huy hiệu mới đạt: {result.newlyAwardedBadges.join(', ')}
                      </p>
                    )}
                  </div>
                )}
              </section>
            )}
          </>
        )}

        {tab === 'LEADERBOARD' && (
          <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#1E4B3E]">Bảng xếp hạng Đấu trường</h2>
              <div className="flex gap-2">
                {(['PERSONAL', 'CLASS'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setLeaderboardScope(sc)}
                    className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-sm font-bold ${
                      leaderboardScope === sc ? 'bg-[#1E4B3E] text-[#FFF9EC]' : 'border border-[#DFCCA3] bg-white'
                    }`}
                  >
                    {sc === 'PERSONAL' ? 'Cá nhân' : 'Theo lớp (Trung bình công bằng)'}
                  </button>
                ))}
              </div>
            </div>

            {leaderboard.length === 0 ? (
              <p className="text-sm text-[#58726B]">Chưa có dữ liệu thi đấu. Hãy hoàn thành thử thách đầu tiên!</p>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((row, idx) => (
                  <div
                    key={row.playerId || row.class_code || idx}
                    className="flex items-center justify-between rounded-2xl border border-[#EBD9B5] bg-white px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F8CC65] font-mono text-sm font-black text-[#1E3B33]">
                        #{row.rank ?? idx + 1}
                      </span>
                      <div>
                        <p className="font-bold text-[#1E4B3E]">{row.nickname || row.class_name}</p>
                        <p className="text-xs text-[#58726B]">{row.classCode || row.class_code || 'FPT School Huế'}</p>
                      </div>
                    </div>
                    <span className="font-mono text-base font-black text-[#C27812]">
                      {row.totalArenaPoints ?? row.avg_score ?? 0} điểm
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'BADGES' && (
          <section className="space-y-4 rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-md">
            <h2 className="font-display text-xl font-bold text-[#1E4B3E]">Huy hiệu Kỹ năng & Đấu trường</h2>
            {badges.length === 0 ? (
              <p className="text-sm text-[#58726B]">
                Hoàn thành xuất sắc các thử thách Mật thư, Morse, Logic hoặc Kỹ năng để mở khóa huy hiệu!
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {badges.map((b) => (
                  <div key={b.id} className="flex items-center gap-3 rounded-2xl border border-[#F8CC65] bg-[#FFF9E6] p-4">
                    <Award className="h-7 w-7 text-[#C27812]" />
                    <div>
                      <p className="font-bold text-[#1E4B3E]">{b.badge_name}</p>
                      <p className="text-xs text-[#58726B]">{new Date(b.awarded_at).toLocaleDateString('vi-VN')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}