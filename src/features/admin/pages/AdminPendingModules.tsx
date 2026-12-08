import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  BookOpenCheck,
  Compass,
  Download,
  FolderKanban,
  KeyRound,
  Mail,
  Printer,
  School,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { ROUTES } from '../../../constants/routes';
import { adminApi } from '../services/adminApi';
import { adminAccessApi, type AdminExtendedOverview } from '../services/adminAccessApi';

const PUBLISHED_STATIONS = [
  {
    id: 'HUE-01',
    name: 'Di chỉ khảo cổ (Tiền sử – Chămpa Huế)',
    grade: 'Lớp 6',
    missions: 5,
    stamp: 'NHÀ KHẢO CỔ NHÍ',
    status: 'PUBLISHED',
    assets: '5 bộ tranh minh họa chuẩn + Isometric 2.5D',
  },
  {
    id: 'HUE-02',
    name: 'Chùa Thiên Mụ – Biểu tượng Cố đô bên sông Hương',
    grade: 'Lớp 7–8',
    missions: 5,
    stamp: 'HỘ CHIẾU THIÊN MỤ',
    status: 'PUBLISHED',
    assets: 'Bản đồ tương tác + kiến trúc Tháp Phước Duyên 7 tầng',
  },
  {
    id: 'HUE-03',
    name: 'Đại Nội Huế – Hoàng thành triều Nguyễn',
    grade: 'Lớp 6–8',
    missions: 6,
    stamp: 'SỨ GIẢ HOÀNG CUNG',
    status: 'PUBLISHED',
    assets: '4 ảnh chính thức Ngọ Môn – Điện Thái Hòa – Đại Nội + 6 nhiệm vụ 5K',
  },
  {
    id: 'HUE-04',
    name: 'Lăng Tự Đức (Khiêm Lăng)',
    grade: 'Lớp 7–8',
    missions: 0,
    stamp: 'Chờ xuất bản',
    status: 'PLANNED',
    assets: 'Đang chuẩn hóa tư liệu GDĐP',
  },
  {
    id: 'HUE-05',
    name: 'Cầu Trường Tiền & Sông Hương',
    grade: 'Lớp 6–8',
    missions: 0,
    stamp: 'Chờ xuất bản',
    status: 'PLANNED',
    assets: 'Đang chuẩn hóa tư liệu GDĐP',
  },
];

export function AdminClassesPage() {
  const [data, setData] = useState<AdminExtendedOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAccessApi
      .getExtendedOverview()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
            <School className="h-5 w-5 text-[#b5872f]" />
            Quản lý Lớp học toàn hệ thống ({data?.classes.length ?? 0})
          </h2>
          <p className="text-xs text-[#5b6961] mt-1">
            Dữ liệu đồng bộ trực tiếp từ Teacher Workspace (bảng <code>teacher_classes</code> &amp; <code>users.class_code</code>).
          </p>
        </div>
        <Link
          to={ROUTES.ADMIN_ACCESS_CODES}
          className="inline-flex items-center gap-1.5 rounded-xl bg-heritage-green px-3.5 py-2 text-xs font-bold text-white"
        >
          <KeyRound className="h-3.5 w-3.5" /> Tạo mã truy cập gắn lớp
        </Link>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-[#6b7a72]">Đang tải danh sách lớp học...</p>
      ) : !data || data.classes.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#6b7a72]">
          Chưa có lớp học nào được giáo viên khởi tạo.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#ece3cf] bg-[#faf6ec] text-[#4c5b53]">
                <th className="py-2.5 px-3">Tên lớp</th>
                <th className="py-2.5 px-3">Khối</th>
                <th className="py-2.5 px-3">Mã tham gia</th>
                <th className="py-2.5 px-3">Giáo viên phụ trách</th>
                <th className="py-2.5 px-3">Học sinh</th>
                <th className="py-2.5 px-3">Bài giao</th>
                <th className="py-2.5 px-3">Năm học</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2ebdc]">
              {data.classes.map((c) => (
                <tr key={c.classId} className="hover:bg-[#fcfaf5]">
                  <td className="py-3 px-3 font-bold text-[#1a4d3a]">{c.className}</td>
                  <td className="py-3 px-3">{c.gradeBand}</td>
                  <td className="py-3 px-3 font-mono font-bold">{c.joinCode}</td>
                  <td className="py-3 px-3">{c.teacherName}</td>
                  <td className="py-3 px-3 font-bold">{c.studentCount}</td>
                  <td className="py-3 px-3">{c.assignmentCount}</td>
                  <td className="py-3 px-3 text-[#64736b]">{c.schoolYear}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AdminHeritagesPage() {
  const [stats, setStats] = useState<AdminExtendedOverview['stationStats']>([]);

  useEffect(() => {
    adminAccessApi
      .getExtendedOverview()
      .then((res) => setStats(res.stationStats))
      .catch(() => {});
  }, []);

  const statMap = new Map(stats.map((s) => [s.stationId, s]));

  return (
    <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
          <Compass className="h-5 w-5 text-[#b5872f]" />
          Quản lý Kho Di sản Huế (Chương trình GDĐP THCS)
        </h2>
        <p className="text-xs text-[#5b6961] mt-1">
          Theo dõi trạng thái xuất bản của các trạm di sản và lượt khám phá thực tế từ bảng <code>heritage_progress</code>.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#ece3cf] bg-[#faf6ec] text-[#4c5b53]">
              <th className="py-2.5 px-3">Mã trạm</th>
              <th className="py-2.5 px-3">Tên di sản</th>
              <th className="py-2.5 px-3">Khối</th>
              <th className="py-2.5 px-3">Dấu mộc Hộ chiếu</th>
              <th className="py-2.5 px-3">Lượt khám phá</th>
              <th className="py-2.5 px-3">Hoàn thành</th>
              <th className="py-2.5 px-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f2ebdc]">
            {PUBLISHED_STATIONS.map((st) => {
              const live = statMap.get(st.id);
              return (
                <tr key={st.id} className="hover:bg-[#fcfaf5]">
                  <td className="py-3 px-3 font-mono font-bold text-[#1a4d3a]">{st.id}</td>
                  <td className="py-3 px-3 font-bold text-[#1f2924]">{st.name}</td>
                  <td className="py-3 px-3">{st.grade}</td>
                  <td className="py-3 px-3 text-[#8a601b] font-semibold">{st.stamp}</td>
                  <td className="py-3 px-3 font-bold">{live?.startedCount ?? 0}</td>
                  <td className="py-3 px-3 font-bold text-emerald-700">{live?.completedCount ?? 0}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        st.status === 'PUBLISHED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {st.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function AdminMissionsPage() {
  const [aiStats, setAiStats] = useState<AdminExtendedOverview['aiStats']>([]);

  useEffect(() => {
    adminAccessApi
      .getExtendedOverview()
      .then((res) => setAiStats(res.aiStats))
      .catch(() => {});
  }, []);

  return (
    <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
          <BookOpenCheck className="h-5 w-5 text-[#b5872f]" />
          Quản lý Hệ thống Nhiệm vụ 5K & Rubric 0–2
        </h2>
        <p className="text-xs text-[#5b6961] mt-1">
          Tổng hợp chuẩn nhiệm vụ Khám phá – Kết nối – Kiến tạo – Kể chuyện – Kính trọng cùng nhật ký hỗ trợ AI sư phạm.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PUBLISHED_STATIONS.filter((s) => s.status === 'PUBLISHED').map((st) => (
          <div key={st.id} className="rounded-xl border border-[#e3dac7] bg-[#faf7ef] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-extrabold text-[#1a4d3a]">{st.id}</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                {st.missions} nhiệm vụ
              </span>
            </div>
            <p className="text-sm font-bold text-[#1f2924]">{st.name}</p>
            <p className="text-xs text-[#55645c]">
              Áp dụng phân hóa {st.grade}. Đánh giá tự luận phản tư bằng thang Rubric 0–2 do giáo viên chấm trực tiếp.
            </p>
          </div>
        ))}
      </div>

      <div className="border-t border-[#efe7d6] pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#28483E] mb-3">
          Thống kê lượt sử dụng Trợ lý AI Sư phạm (Teacher AI Logs)
        </h3>
        {aiStats.length === 0 ? (
          <p className="text-xs text-[#64736b]">Chưa có lượt gọi Trợ lý AI nào được ghi nhận.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {aiStats.map((a) => (
              <div key={a.featureType} className="rounded-xl border border-[#e3dac7] p-3 text-xs">
                <p className="font-bold text-[#1a4d3a]">{a.featureType}</p>
                <p className="mt-1 text-lg font-extrabold">{a.count}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function AdminAssetsPage() {
  const assetGroups = [
    {
      name: 'Trang chủ 2.5D Đa lớp (SC-01)',
      path: '/public/assets/welcome/',
      count: '14 depth planes + cảnh quan sạch Việt Nam',
      status: 'VERIFIED',
    },
    {
      name: 'FPT School Huế & Thư viện 7 phân khu (SC-05..SC-10)',
      path: '/public/assets/school/',
      count: '8 ảnh WebP kiến trúc chính thức + 3D floorplan',
      status: 'VERIFIED',
    },
    {
      name: 'Hệ thống Nhân vật 2.5D & Studio 3D (SC-04)',
      path: '/src/features/character/',
      count: '6 hoạt ảnh (IDLE/WALK/RUN/WAVE/THINK/CELEBRATE) + tùy biến 6 bước',
      status: 'VERIFIED',
    },
    {
      name: 'Trạm Di sản HUE-01, HUE-02, HUE-03 (Đại Nội Huế)',
      path: '/public/assets/heritage/hue_03/',
      count: '4 ảnh chính thức Ngọ Môn – Điện Thái Hòa – Đại Nội + bộ tranh HUE-01/02',
      status: 'VERIFIED',
    },
    {
      name: 'Bản đồ Việt Nam & Bản đồ Di sản Huế (SC-12..SC-13)',
      path: '/src/features/maps/',
      count: 'Tọa độ chuẩn Hoàng Sa, Trường Sa & 8 ghim di sản Huế',
      status: 'VERIFIED',
    },
  ];

  return (
    <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
          <FolderKanban className="h-5 w-5 text-[#b5872f]" />
          Kho Tài nguyên Đồ họa & Tư liệu Học thuật
        </h2>
        <p className="text-xs text-[#5b6961] mt-1">
          Danh mục tài nguyên đã kiểm định về chủ quyền lãnh thổ, tính chính xác lịch sử Huế và hiệu năng tải trang.
        </p>
      </div>

      <div className="divide-y divide-[#efe7d6] border border-[#e7deca] rounded-xl overflow-hidden">
        {assetGroups.map((g) => (
          <div key={g.name} className="p-4 flex flex-wrap items-center justify-between gap-3 bg-white hover:bg-[#fcfaf5]">
            <div>
              <p className="text-sm font-bold text-[#1f2924]">{g.name}</p>
              <p className="text-xs text-[#5a6961] mt-0.5">{g.count}</p>
              <p className="font-mono text-[11px] text-[#7c6a43] mt-0.5">{g.path}</p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
              {g.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function AdminReportsPage() {
  const [dash, setDash] = useState<Awaited<ReturnType<typeof adminApi.getDashboard>> | null>(null);
  const [ext, setExt] = useState<AdminExtendedOverview | null>(null);

  useEffect(() => {
    Promise.all([adminApi.getDashboard({ range: '30d' }), adminAccessApi.getExtendedOverview()])
      .then(([d, e]) => {
        setDash(d);
        setExt(e);
      })
      .catch(() => {});
  }, []);

  const exportEducampCsv = () => {
    const rows = [
      ['ChiSo', 'GiaTri'],
      ['TongNguoiDung', String(dash?.kpis.totalUsers ?? 0)],
      ['TongHocSinh', String(dash?.kpis.totalStudents ?? 0)],
      ['TongGiaoVien', String(dash?.kpis.totalTeachers ?? 0)],
      ['DaCapHoChieuDiSan', String(dash?.kpis.passportIssuedCount ?? 0)],
      ['TongLopHoc', String(ext?.classes.length ?? 0)],
      ['TongMaTruyCap', String(ext?.accessSummary.totalCodes ?? 0)],
      ['TongLuotKichHoatMa', String(ext?.accessSummary.totalRedemptions ?? 0)],
    ];
    const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-ai-educamp-2027-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#b5872f]" />
            Báo cáo Tổng hợp Minh chứng — AI Educamp 2027
          </h2>
          <p className="text-xs text-[#5b6961] mt-1">
            Số liệu thực từ SQLite, sẵn sàng xuất CSV hoặc in PDF phục vụ báo cáo ban giám khảo và nhà trường.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportEducampCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-heritage-green px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Xuất CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#dfd5be] bg-[#faf6ec] px-3.5 py-2 text-xs font-bold text-[#1a4d3a] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> In / Lưu PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#e3dac7] bg-[#faf7ef] p-4">
          <p className="text-[11px] font-bold text-[#64736b] uppercase">Tổng tài khoản</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1a4d3a]">{dash?.kpis.totalUsers ?? 0}</p>
        </div>
        <div className="rounded-xl border border-[#e3dac7] bg-[#faf7ef] p-4">
          <p className="text-[11px] font-bold text-[#64736b] uppercase">Hộ chiếu Di sản đã cấp</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">{dash?.kpis.passportIssuedCount ?? 0}</p>
        </div>
        <div className="rounded-xl border border-[#e3dac7] bg-[#faf7ef] p-4">
          <p className="text-[11px] font-bold text-[#64736b] uppercase">Lớp học hoạt động</p>
          <p className="mt-1 text-2xl font-extrabold text-[#8a601b]">{ext?.classes.length ?? 0}</p>
        </div>
        <div className="rounded-xl border border-[#e3dac7] bg-[#faf7ef] p-4">
          <p className="text-[11px] font-bold text-[#64736b] uppercase">Lượt kích hoạt Mã</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1a4d3a]">{ext?.accessSummary.totalRedemptions ?? 0}</p>
        </div>
      </div>
    </section>
  );
}

export function AdminSettingsPage() {
  return (
    <section className="rounded-2xl border border-[#e3dac7] bg-white p-5 sm:p-6 shadow-xs space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-[#1a4d3a] flex items-center gap-2">
          <Settings className="h-5 w-5 text-[#b5872f]" />
          Trung tâm Cấu hình Hệ thống DẤU CHÂN DI SẢN
        </h2>
        <p className="text-xs text-[#5b6961] mt-1">
          Truy cập nhanh các phân hệ cấu hình cốt lõi đã kết nối trực tiếp cơ sở dữ liệu SQLite.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to={ROUTES.ADMIN_ACCESS_SETTINGS}
          className="rounded-2xl border border-[#e3dac7] bg-[#faf7ef] hover:border-[#1a4d3a] p-5 space-y-2 transition"
        >
          <KeyRound className="h-6 w-6 text-[#1a4d3a]" />
          <h3 className="font-bold text-sm text-[#1a4d3a]">Chính sách Mã truy cập</h3>
          <p className="text-xs text-[#55645c]">
            Chuyển đổi giữa Mã truy cập bắt buộc, Mở tự do, Chế độ 1/2 và di cư tài khoản cũ.
          </p>
        </Link>

        <Link
          to={ROUTES.ADMIN_EMAIL_SETTINGS}
          className="rounded-2xl border border-[#e3dac7] bg-[#faf7ef] hover:border-[#1a4d3a] p-5 space-y-2 transition"
        >
          <Mail className="h-6 w-6 text-[#b5872f]" />
          <h3 className="font-bold text-sm text-[#1a4d3a]">Trung tâm Email & Khôi phục</h3>
          <p className="text-xs text-[#55645c]">
            Kiểm tra Resend/Brevo/SMTP Relay, gửi email thử nghiệm và xem nhật ký gửi thực tế.
          </p>
        </Link>

        <Link
          to={ROUTES.ADMIN_SECURITY}
          className="rounded-2xl border border-[#e3dac7] bg-[#faf7ef] hover:border-[#1a4d3a] p-5 space-y-2 transition"
        >
          <ShieldCheck className="h-6 w-6 text-emerald-700" />
          <h3 className="font-bold text-sm text-[#1a4d3a]">Bảo mật & Nhật ký Kiểm toán</h3>
          <p className="text-xs text-[#55645c]">
            Cấu hình thời hạn phiên đăng nhập, ngưỡng hoạt động gần đây và kiểm toán hành động Admin.
          </p>
        </Link>
      </div>
    </section>
  );
}
