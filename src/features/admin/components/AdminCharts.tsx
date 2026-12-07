interface DailyLoginPoint {
  date: string;
  success: number;
  failed: number;
}

interface AccountGrowthPoint {
  date: string;
  students: number;
  teachers: number;
  total: number;
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export function DailyLoginChart({ data }: { data: DailyLoginPoint[] }) {
  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.success, d.failed)));
  const hasAny = data.some((d) => d.success > 0 || d.failed > 0);
  const labelStep = data.length > 14 ? Math.ceil(data.length / 7) : 1;

  return (
    <div className="rounded-2xl border border-[#e3dac7] bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#1f2924]">Biểu đồ đăng nhập theo ngày</h3>
          <p className="text-xs text-[#64736b]">Dữ liệu trực tiếp từ bảng login_events</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-[#54635b]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-heritage-green" /> Thành công
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#c7493a]" /> Thất bại
          </span>
        </div>
      </div>

      {!hasAny ? (
        <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-[#dfd6c3] bg-[#faf7f0] px-4 text-center">
          <p className="text-xs font-semibold text-[#5b6961]">Chưa có sự kiện đăng nhập trong khoảng thời gian này</p>
          <p className="mt-1 text-[11px] text-[#7c8a82]">Hệ thống hiển thị đúng 0 lượt thực tế, không sinh dữ liệu giả.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${Math.max(360, data.length * 42)} 180`}
            className="h-44 w-full min-w-[340px]"
            role="img"
            aria-label="Biểu đồ đăng nhập thành công và thất bại theo ngày"
          >
            {[0, 0.5, 1].map((ratio) => {
              const y = 140 - ratio * 116;
              return (
                <g key={ratio}>
                  <line x1="28" x2="100%" y1={y} y2={y} stroke="#eee7d8" strokeWidth="1" />
                  <text x="0" y={y + 4} fontSize="10" fill="#7c8a82">
                    {Math.round(maxVal * ratio)}
                  </text>
                </g>
              );
            })}
            {data.map((d, idx) => {
              const xBase = 36 + idx * 40;
              const successH = (d.success / maxVal) * 116;
              const failedH = (d.failed / maxVal) * 116;
              return (
                <g key={d.date}>
                  <rect
                    x={xBase}
                    y={140 - successH}
                    width="12"
                    height={Math.max(0, successH)}
                    rx="3"
                    fill="#1a4d3a"
                  >
                    <title>{`${d.date}: ${d.success} thành công`}</title>
                  </rect>
                  <rect
                    x={xBase + 14}
                    y={140 - failedH}
                    width="12"
                    height={Math.max(0, failedH)}
                    rx="3"
                    fill="#c7493a"
                  >
                    <title>{`${d.date}: ${d.failed} thất bại`}</title>
                  </rect>
                  {idx % labelStep === 0 && (
                    <text
                      x={xBase + 13}
                      y="162"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64736b"
                    >
                      {formatShortDate(d.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

export function AccountGrowthChart({ data }: { data: AccountGrowthPoint[] }) {
  const maxVal = Math.max(1, ...data.map((d) => d.total));
  const hasAny = data.some((d) => d.total > 0);
  const labelStep = data.length > 14 ? Math.ceil(data.length / 7) : 1;

  return (
    <div className="rounded-2xl border border-[#e3dac7] bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#1f2924]">Tăng trưởng tài khoản mới</h3>
          <p className="text-xs text-[#64736b]">Thống kê tài khoản Học sinh và Giáo viên tạo mới</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-[#54635b]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#d89328]" /> Học sinh
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#2c6b53]" /> Giáo viên
          </span>
        </div>
      </div>

      {!hasAny ? (
        <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-[#dfd6c3] bg-[#faf7f0] px-4 text-center">
          <p className="text-xs font-semibold text-[#5b6961]">Chưa có tài khoản mới trong khoảng thời gian này</p>
          <p className="mt-1 text-[11px] text-[#7c8a82]">Dữ liệu tự động cập nhật khi có tài khoản thật đăng ký.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${Math.max(360, data.length * 42)} 180`}
            className="h-44 w-full min-w-[340px]"
            role="img"
            aria-label="Biểu đồ tăng trưởng tài khoản theo ngày"
          >
            {[0, 0.5, 1].map((ratio) => {
              const y = 140 - ratio * 116;
              return (
                <g key={ratio}>
                  <line x1="28" x2="100%" y1={y} y2={y} stroke="#eee7d8" strokeWidth="1" />
                  <text x="0" y={y + 4} fontSize="10" fill="#7c8a82">
                    {Math.round(maxVal * ratio)}
                  </text>
                </g>
              );
            })}
            {data.map((d, idx) => {
              const xBase = 40 + idx * 40;
              const studentH = (d.students / maxVal) * 116;
              const teacherH = (d.teachers / maxVal) * 116;
              return (
                <g key={d.date}>
                  <rect
                    x={xBase}
                    y={140 - studentH}
                    width="18"
                    height={Math.max(0, studentH)}
                    rx="3"
                    fill="#d89328"
                  >
                    <title>{`${d.date}: ${d.students} học sinh`}</title>
                  </rect>
                  <rect
                    x={xBase}
                    y={140 - studentH - teacherH}
                    width="18"
                    height={Math.max(0, teacherH)}
                    rx="3"
                    fill="#2c6b53"
                  >
                    <title>{`${d.date}: ${d.teachers} giáo viên`}</title>
                  </rect>
                  {idx % labelStep === 0 && (
                    <text x={xBase + 9} y="162" textAnchor="middle" fontSize="10" fill="#64736b">
                      {formatShortDate(d.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

export function DistributionCard({
  title,
  subtitle,
  items,
  palette,
}: {
  title: string;
  subtitle: string;
  items: Array<{ key: string; label: string; count: number }>;
  palette: string[];
}) {
  const total = items.reduce((acc, item) => acc + item.count, 0);

  return (
    <div className="rounded-2xl border border-[#e3dac7] bg-white p-5 shadow-xs">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-[#1f2924]">{title}</h3>
        <p className="text-xs text-[#64736b]">{subtitle}</p>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          const color = palette[idx % palette.length];
          return (
            <div key={item.key}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-[#2d3b34]">{item.label}</span>
                <span className="font-mono font-semibold text-[#1f2924] tabular-nums">
                  {item.count} <span className="text-[#7c8a82]">({pct}%)</span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#f1ece0]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
