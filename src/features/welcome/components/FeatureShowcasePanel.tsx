import { useState } from 'react';
import {
  BookMarked,
  Bot,
  ChevronRight,
  Compass,
  GraduationCap,
  Puzzle,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import dauCompanionImg from '../../../assets/images/dau_companion_robot_1796363517223.jpg';
import scenicLandscapeImg from '../../../assets/images/welcome_vietnam_scenic_1796363505914.jpg';

export interface WelcomeFeatureItem {
  id: string;
  number: string;
  category: string;
  headline: string;
  description: string;
  statusLabel: string;
  statusTone: 'live' | 'partial' | 'scripted';
  previewImage: string;
  previewAlt: string;
  icon: typeof Compass;
}

export const WELCOME_FEATURE_ITEMS: readonly WelcomeFeatureItem[] = [
  {
    id: 'explore-heritage',
    number: '01',
    category: 'Khám phá di sản',
    headline: '8 trạm khám phá',
    description: 'Bước vào hành trình tìm hiểu lịch sử, văn hóa và thiên nhiên xứ Huế.',
    statusLabel: 'Trạm 01–03 đã mở · 04–08 đang phát triển',
    statusTone: 'partial',
    previewImage: scenicLandscapeImg,
    previewAlt: 'Minh họa hành trình 8 trạm khám phá xứ Huế',
    icon: Compass,
  },
  {
    id: 'learning-games',
    number: '02',
    category: 'Trò chơi học tập',
    headline: '45 nhiệm vụ tương tác',
    description: 'Quan sát, giải mã, lắp ghép và khám phá kiến thức qua trò chơi.',
    statusLabel: '16/45 nhiệm vụ đã hoạt động · Quy mô thiết kế 45',
    statusTone: 'partial',
    previewImage: '/assets/heritage/hue_01/primitive_artifacts_plate.jpg',
    previewAlt: 'Minh họa trò chơi giải mã hiện vật khảo cổ',
    icon: Puzzle,
  },
  {
    id: 'heritage-passport',
    number: '03',
    category: 'Hộ chiếu di sản',
    headline: 'Hộ chiếu của riêng em',
    description: 'Ghi lại hành trình và tích lũy những con dấu đã chinh phục.',
    statusLabel: 'Đã hoạt động',
    statusTone: 'live',
    previewImage: '/assets/heritage/hue_01/stamp_nha_khao_co_nhi.jpg',
    previewAlt: 'Minh họa con dấu Hộ chiếu Di sản',
    icon: BookMarked,
  },
  {
    id: 'robot-dau',
    number: '04',
    category: 'Robot AI DẤU',
    headline: 'Người bạn đồng hành AI',
    description: 'Gợi ý, hỗ trợ và hướng dẫn trong hành trình khám phá.',
    statusLabel: 'Chế độ gợi ý kịch bản (chưa nối AI trực tuyến)',
    statusTone: 'scripted',
    previewImage: dauCompanionImg,
    previewAlt: 'Robot đồng hành DẤU',
    icon: Bot,
  },
  {
    id: 'custom-character',
    number: '05',
    category: 'Nhân vật cá nhân hóa',
    headline: 'Nhân vật của riêng mình',
    description: 'Tạo hình, lựa chọn trang phục và bắt đầu cuộc phiêu lưu theo phong cách riêng.',
    statusLabel: 'Đã hoạt động',
    statusTone: 'live',
    previewImage: '/assets/fpt-school-hue/02_cong_chinh_fpt_school_hue.webp',
    previewAlt: 'Minh họa nhân vật học sinh khám phá',
    icon: UserRound,
  },
  {
    id: 'teacher-lms',
    number: '06',
    category: 'Học tập cùng giáo viên',
    headline: 'Không gian học tập kết nối',
    description: 'Giáo viên tổ chức nhiệm vụ, theo dõi và hỗ trợ hành trình học tập.',
    statusLabel: 'Teacher LMS đã hoạt động',
    statusTone: 'live',
    previewImage: '/assets/fpt-school-hue/05_khong_gian_thu_vien.webp',
    previewAlt: 'Minh họa không gian học tập kết nối cùng giáo viên',
    icon: GraduationCap,
  },
] as const;

interface FeatureShowcasePanelProps {
  highlighted?: boolean;
  onStartJourney: () => void;
}

/**
 * V4.0 Section VI — Interactive Feature Showcase Panel for Welcome Screen.
 * - Desktop: Compact vertical icon+title rail docked cleanly on the right; hover/focus/click reveals a single detail card.
 * - Mobile: Horizontal scrollable strip + tap-to-open detail card.
 * - Never auto-cycles rapidly, never obscures the main title or explorer duo, and never bypasses onboarding into stations.
 */
export function FeatureShowcasePanel({
  highlighted = false,
  onStartJourney,
}: FeatureShowcasePanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeFeature =
    WELCOME_FEATURE_ITEMS.find((item) => item.id === selectedId) ?? null;

  return (
    <aside
      data-testid="welcome-feature-showcase"
      aria-label="Tính năng nổi bật của Dấu Chân Di Sản"
      className="relative z-20 w-full lg:w-[310px] lg:shrink-0"
    >
      {/* Mobile Compact Toggle Header */}
      <div className="mb-2 flex items-center justify-between lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e6c881]/45 bg-[#122a22]/85 px-3 py-1.5 text-xs font-bold text-[#f9f1dd]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#f0c05a]" aria-hidden="true" />
          <span>{mobileOpen ? 'Thu gọn 6 tính năng' : 'Khám phá 6 tính năng nổi bật'}</span>
        </button>
      </div>

      {/* Interactive Feature Rail */}
      <div
        className={`${
          mobileOpen ? 'flex' : 'hidden lg:flex'
        } flex-row gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0 ${
          highlighted ? 'ring-2 ring-[#f0c05a]/75 rounded-2xl p-1.5 bg-[#10261e]/45' : ''
        }`}
      >
        <div className="hidden items-center justify-between px-1 pb-0.5 lg:flex">
          <span className="text-[11px] font-extrabold tracking-[0.14em] text-[#f2cf7e] uppercase">
            Điểm nổi bật
          </span>
          <span className="text-[10px] font-medium text-[#d8ceb8]/80">
            Chạm hoặc di chuột xem chi tiết
          </span>
        </div>

        {WELCOME_FEATURE_ITEMS.map((item) => {
          const Icon = item.icon;
          const isSelected = selectedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`feature-pill-${item.id}`}
              aria-expanded={isSelected}
              onMouseEnter={() => setSelectedId(item.id)}
              onFocus={() => setSelectedId(item.id)}
              onClick={() => setSelectedId(item.id)}
              className={`group flex shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-all duration-150 lg:w-full ${
                isSelected
                  ? 'border-[#f0c05a]/85 bg-[#15352a]/95 text-[#fffaf0] shadow-[0_8px_22px_rgba(8,20,16,0.36)]'
                  : 'border-[#f5e7c4]/20 bg-[#122921]/78 text-[#f2ead6] hover:border-[#e6c478]/55 hover:bg-[#17362b]/90'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                  isSelected
                    ? 'bg-[#e6a938] text-[#172c24]'
                    : 'bg-[#21483b] text-[#f2cf7e] group-hover:bg-[#2a5949]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold tracking-wide text-[#e8c980] uppercase">
                  {item.number} · {item.category}
                </span>
                <span className="block truncate text-xs font-extrabold text-[#fffaf0]">
                  {item.headline}
                </span>
              </span>
              <ChevronRight
                className={`hidden h-3.5 w-3.5 shrink-0 transition lg:block ${
                  isSelected ? 'translate-x-0.5 text-[#f0c05a]' : 'text-[#d8ceb8]/50'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {/* Single Focused Feature Detail Popover Card */}
      {activeFeature && (
        <div
          data-testid="welcome-feature-detail"
          onMouseLeave={() => setSelectedId(null)}
          className="mt-2.5 overflow-hidden rounded-2xl border border-[#e6c478]/55 bg-[#122b22]/96 text-[#faf3e2] shadow-[0_18px_38px_rgba(7,18,14,0.52)] lg:absolute lg:top-8 lg:right-[324px] lg:mt-0 lg:w-[300px]"
        >
          <div className="relative h-28 w-full overflow-hidden bg-[#1a3a2f]">
            <img
              src={activeFeature.previewImage}
              alt={activeFeature.previewAlt}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#122b22] via-transparent to-transparent" />
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Đóng bảng chi tiết tính năng"
              className="absolute top-2 right-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#0d1f19]/80 text-[#f5ebd4] hover:bg-[#193b30]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span
              className={`absolute bottom-2 left-2.5 rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                activeFeature.statusTone === 'live'
                  ? 'bg-[#17684f] text-[#ecfdf5]'
                  : activeFeature.statusTone === 'partial'
                    ? 'bg-[#7c4c12] text-[#fef3c7]'
                    : 'bg-[#2c4552] text-[#e0f2fe]'
              }`}
            >
              {activeFeature.statusLabel}
            </span>
          </div>

          <div className="p-3.5">
            <p className="text-[10px] font-extrabold tracking-wider text-[#e8c675] uppercase">
              Tính năng {activeFeature.number} · {activeFeature.category}
            </p>
            <h3
              className="mt-0.5 text-base font-bold text-[#fffaf0]"
              style={{ fontFamily: "'Lora', Georgia, serif" }}
            >
              {activeFeature.headline}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#dfd5bf]">
              {activeFeature.description}
            </p>
            <button
              type="button"
              onClick={onStartJourney}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#f2cb72] hover:underline"
            >
              <span>Bắt đầu hành trình để trải nghiệm</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
