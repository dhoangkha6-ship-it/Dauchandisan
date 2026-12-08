import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Compass,
  Landmark,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

export interface ShowcaseFeatureItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  routeHint: string;
  imageUrl?: string;
  highlights: readonly string[];
  accentColor: string;
  icon: 'map' | 'school' | 'station' | 'passport' | 'teacher';
}

export const SHOWCASE_FEATURES: readonly ShowcaseFeatureItem[] = [
  {
    id: 'hue-stations',
    tag: '8 Trạm Di Sản · 45 Nhiệm Vụ',
    title: 'Hành trình khám phá Cố đô Huế',
    subtitle: 'Bám sát tài liệu Giáo dục địa phương Lớp 6, 7 & 8',
    description:
      'Đi qua 8 trạm tương tác giàu hình ảnh: Khảo cổ vùng đất cổ, Dòng lịch sử Thuận Hóa – Phú Xuân, Đại Nội Huế, Xưởng tranh Làng Sình, Nhà rường Thanh âm, Bản hòa ca Thiên nhiên và Quy hoạch Huế tương lai.',
    routeHint: 'Khởi đầu từ Bản đồ Việt Nam → Bản đồ 3D Huế',
    imageUrl: '/assets/heritage/hue_01/artifacts/primitive_artifacts_plate.jpg',
    highlights: [
      'Trải nghiệm tương tác trực quan: khai quật, ghép hiện vật, vẽ tranh Làng Sình, quy hoạch đô thị',
      'Phân hóa rõ lộ trình chính khóa và mở rộng theo từng khối Lớp 6, Lớp 7, Lớp 8',
      'Lưu tiến trình học tập thực trên hệ thống cho học sinh và giáo viên',
    ],
    accentColor: '#28584C',
    icon: 'station',
  },
  {
    id: 'fpt-school-library',
    tag: 'Điểm Khởi Hành Thực Tế',
    title: 'FPT School Huế & Thư viện Di sản',
    subtitle: 'Không gian học đường 2.5D ấm áp & sinh động',
    description:
      'Học sinh tạo nhân vật đồng hành, bước vào sân trường và sảnh FPT School Huế, trò chuyện cùng thủ thư tại Thư viện để nhận Hộ chiếu Di sản trước khi mở khóa chuyến đi.',
    routeHint: 'Tạo nhân vật → FPT School Huế → Thư viện',
    imageUrl: '/assets/environments/fpt-school-hue/school-entrance.webp',
    highlights: [
      'Không gian sân trường, sảnh đón và thư viện tái hiện gần gũi với FPT School Huế',
      'Trợ lý Robot DẤU đồng hành gợi ý sư phạm nhiều cấp độ xuyên suốt hành trình',
      'Có thể quay lại trường học và thư viện bất kỳ lúc nào mà không mất tiến trình',
    ],
    accentColor: '#E98B59',
    icon: 'school',
  },
  {
    id: 'world-hue-maps',
    tag: 'Bản Đồ Việt Nam & Huế 3D',
    title: 'Bản đồ tương tác tươi sáng',
    subtitle: 'Kết nối địa lý quê hương từ toàn quốc về Cố đô',
    description:
      'Quan sát bản đồ Việt Nam trực quan đầy đủ chủ quyền Hoàng Sa – Trường Sa, thu phóng tới Thừa Thiên Huế và khám phá mô hình địa hình 3D sông Hương với 8 điểm trạm tự do.',
    routeHint: 'Bản đồ Việt Nam → Bản đồ 3D Cố đô Huế',
    imageUrl: '/assets/environments/fpt-school-hue/library-main.webp',
    highlights: [
      'Khám phá tự do phi tuyến tính các trạm từ 01 đến 08 không bị khóa cứng',
      'Hỗ trợ xoay, thu phóng mượt mà và chế độ giảm chuyển động thân thiện',
      'Tích hợp trạng thái hoàn thành thực theo con dấu Hộ chiếu Di sản',
    ],
    accentColor: '#257099',
    icon: 'map',
  },
  {
    id: 'passport-stamps',
    tag: 'Hộ Chiếu & Con Dấu',
    title: 'Hộ chiếu Di sản & Sổ tay khám phá',
    subtitle: 'Ghi nhận từng dấu chân lịch sử & tác phẩm sáng tạo',
    description:
      'Mỗi trạm hoàn thành cùng phần phản tư sẽ khắc một con dấu riêng vào Hộ chiếu Di sản. Toàn bộ tranh vẽ, thẻ văn hóa và bản quy hoạch được lưu trong hồ sơ học tập.',
    routeHint: 'Hộ chiếu Di sản · Sổ tay · Tác phẩm sáng tạo',
    imageUrl: '/assets/heritage/hue_01/stamp/nha_khao_co_nhi_seal.jpg',
    highlights: [
      'Cơ chế cấp dấu chuẩn xác, chống trùng lặp và lưu bền vững trên máy chủ',
      'Sổ tay lưu lại hiện vật đã phát hiện và bài viết phản tư của học sinh',
      'Tải ảnh PNG các tác phẩm tranh Làng Sình, thẻ văn hóa và quy hoạch Huế',
    ],
    accentColor: '#B83D32',
    icon: 'passport',
  },
  {
    id: 'teacher-lms',
    tag: 'Đồng Hành Lớp Học',
    title: 'Cổng Giáo viên & Quản trị lớp học',
    subtitle: 'Theo dõi tiến trình, giao nhiệm vụ và chấm Rubric',
    description:
      'Giáo viên dễ dàng quản lý lớp học theo mã lớp, giao chặng khám phá theo khối 6–7–8, xem nhật ký học tập và chấm phản tư Rubric 0–2 ngay trên nền tảng.',
    routeHint: 'Cổng Giáo viên · Quản lý lớp học · Đánh giá',
    highlights: [
      'Phân quyền rõ ràng giữa Học sinh, Giáo viên và Quản trị viên',
      'Theo dõi số trạm đã hoàn thành, con dấu đạt được và bài nộp sáng tạo',
      'Báo cáo tiến độ lớp học trực quan từ dữ liệu thực tế',
    ],
    accentColor: '#559B72',
    icon: 'teacher',
  },
];

function FeatureIcon({ icon, className }: { icon: ShowcaseFeatureItem['icon']; className?: string }) {
  switch (icon) {
    case 'map':
      return <MapIcon className={className} aria-hidden="true" />;
    case 'school':
      return <Building2 className={className} aria-hidden="true" />;
    case 'passport':
      return <Award className={className} aria-hidden="true" />;
    case 'teacher':
      return <Users className={className} aria-hidden="true" />;
    default:
      return <Landmark className={className} aria-hidden="true" />;
  }
}

interface FeatureShowcasePanelProps {
  onStartJourney: () => void;
}

export function FeatureShowcasePanel({ onStartJourney }: FeatureShowcasePanelProps) {
  const [activeId, setActiveId] = useState<string>(SHOWCASE_FEATURES[0].id);
  const activeFeature =
    SHOWCASE_FEATURES.find((item) => item.id === activeId) ?? SHOWCASE_FEATURES[0];

  return (
    <section
      id="welcome-features"
      aria-labelledby="welcome-features-heading"
      className="relative z-10 mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
    >
      {/* Section Header */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#28584C]">
            <Compass className="h-4 w-4 text-[#E98B59]" aria-hidden="true" />
            <span>Hành trình học tập tương tác</span>
          </p>
          <h2
            id="welcome-features-heading"
            className="mt-1.5 font-display text-2xl font-bold text-[#243A36] sm:text-3xl"
          >
            Khám phá di sản theo cách sống động nhất
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#48635C]">
          Kết hợp bản đồ 3D, không gian học đường, trò chơi trải nghiệm và chương trình Giáo dục địa phương chuẩn xác.
        </p>
      </div>

      {/* Clean Asymmetric Feature Explorer */}
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Left Navigation List */}
        <div
          role="tablist"
          aria-label="Các trải nghiệm nổi bật của Dấu Chân Di Sản"
          className="flex flex-col gap-2.5"
        >
          {SHOWCASE_FEATURES.map((item) => {
            const isActive = item.id === activeFeature.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(item.id)}
                onMouseEnter={() => setActiveId(item.id)}
                className={`group flex items-start gap-3.5 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-[#28584C] bg-[#FFFCF5] shadow-[0_10px_24px_rgba(40,88,76,0.12)]'
                    : 'border-[#EBD9B5] bg-[#FFFCF5]/75 hover:border-[#D9C092] hover:bg-[#FFFCF5]'
                }`}
              >
                <span
                  className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs transition-transform group-hover:scale-105"
                  style={{ backgroundColor: item.accentColor }}
                >
                  <FeatureIcon icon={item.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#559B72]">
                    {item.tag}
                  </p>
                  <p className="mt-0.5 font-display text-[15px] font-bold leading-snug text-[#243A36]">
                    {item.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Detailed Preview Stage */}
        <div
          role="tabpanel"
          className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#EBD9B5] bg-[#FFFCF5] shadow-[0_18px_42px_rgba(36,58,54,0.1)]"
        >
          <div className="grid gap-0 md:grid-cols-[1.15fr_1fr]">
            {/* Copy & Highlights */}
            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#28584C]">
                  <Sparkles className="h-4 w-4 text-[#F5BF53]" aria-hidden="true" />
                  <span>{activeFeature.tag}</span>
                </div>
                <h3 className="mt-2 font-display text-2xl font-bold leading-tight text-[#243A36]">
                  {activeFeature.title}
                </h3>
                <p className="mt-1 text-sm font-semibold text-[#559B72]">
                  {activeFeature.subtitle}
                </p>
                <p className="mt-3.5 text-sm leading-relaxed text-[#48635C]">
                  {activeFeature.description}
                </p>

                <ul className="mt-5 space-y-2.5">
                  {activeFeature.highlights.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-sm text-[#243A36]">
                      <ShieldCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#559B72]"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EBD9B5] pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#48635C]">
                  <BookOpen className="h-3.5 w-3.5 text-[#28584C]" aria-hidden="true" />
                  {activeFeature.routeHint}
                </span>
                <button
                  type="button"
                  onClick={onStartJourney}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#28584C] px-4 py-2 text-xs font-extrabold text-[#FFF8E8] shadow-xs transition hover:bg-[#1E473D] cursor-pointer"
                >
                  <span>Trải nghiệm ngay</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Verified Visual Frame */}
            <div className="relative flex min-h-[240px] flex-col justify-end overflow-hidden bg-gradient-to-br from-[#DFF3FF] via-[#FFF8E8] to-[#EBD9B5]/45 p-5">
              {activeFeature.imageUrl ? (
                <div className="relative h-full min-h-[230px] w-full overflow-hidden rounded-2xl border border-[#EBD9B5] bg-white shadow-md">
                  <img
                    src={activeFeature.imageUrl}
                    alt={activeFeature.title}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    loading="lazy"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#243A36]/75 via-[#243A36]/25 to-transparent p-3.5">
                    <p className="text-xs font-bold text-[#FFF8E8]">{activeFeature.subtitle}</p>
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-[230px] flex-col justify-between rounded-2xl border border-[#EBD9B5] bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5F3EC] text-[#28584C]">
                      <Users className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#559B72]">
                        Hệ sinh thái lớp học
                      </p>
                      <p className="font-display text-base font-bold text-[#243A36]">
                        Giáo viên · Học sinh · Quản trị
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 py-4 text-center">
                    <div className="rounded-xl bg-[#FFF8E8] p-3 border border-[#EBD9B5]">
                      <p className="font-display text-xl font-black text-[#28584C]">8</p>
                      <p className="text-[11px] font-semibold text-[#48635C]">Trạm Huế</p>
                    </div>
                    <div className="rounded-xl bg-[#DFF3FF]/60 p-3 border border-[#87CEEB]/50">
                      <p className="font-display text-xl font-black text-[#257099]">45</p>
                      <p className="text-[11px] font-semibold text-[#48635C]">Nhiệm vụ</p>
                    </div>
                    <div className="rounded-xl bg-[#FDF1CF]/70 p-3 border border-[#F5BF53]/60">
                      <p className="font-display text-xl font-black text-[#B83D32]">5K</p>
                      <p className="text-[11px] font-semibold text-[#48635C]">Khung học</p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[#48635C]">
                    Đồng bộ tức thời kết quả khám phá, bài phản tư Rubric và con dấu Hộ chiếu Di sản.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
