import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck2,
  Landmark,
  Plus,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { HERITAGE_STATION_REGISTRY } from '../../features/maps/hue/HeritageStationRegistry';
import {
  teacherApi,
  type TeacherAssignmentItem,
  type TeacherClassItem,
  type TeacherClassStudent,
  type TeacherOverviewResponse,
  type TeacherRubricSubmission,
} from '../../features/teacher/teacherApi';
import { useSessionStore } from '../../stores/sessionStore';
import { TeacherContentReviewCenter } from '../../features/teacher/TeacherContentReviewCenter';

function TeacherSectionHeader({
  code,
  title,
  subtitle,
  action,
}: {
  code: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#dfd4be] pb-4">
      <div>
        <span className="inline-block rounded-lg bg-[#184f40] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#f7dca0]">
          TEACHER LMS · {code} · PHASE 13
        </span>
        <h1 className="mt-1.5 font-display text-2xl font-black text-[#17322b]">{title}</h1>
        <p className="mt-1 text-xs text-[#4b625a]">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

/* ============================================================================
 * T01 — TEACHER DASHBOARD OVERVIEW (Real SQLite KPIs & Activity Analytics)
 * ========================================================================== */
export function TeacherDashboardPage() {
  const [data, setData] = useState<TeacherOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void teacherApi
      .fetchOverview()
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const kpis = data?.kpis;

  return (
    <section data-testid="teacher-dashboard-page" className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T01"
        title="Bảng điều khiển Giáo viên · Dấu chân di sản"
        subtitle="Số liệu thực tế đồng bộ trực tiếp từ cơ sở dữ liệu SQLite (không tạo số liệu học sinh giả)."
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              to={ROUTES.TEACHER_CLASSES}
              className="rounded-xl bg-[#18594b] px-3.5 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c]"
            >
              Quản lý lớp (T02)
            </Link>
            <Link
              to={ROUTES.TEACHER_ASSESSMENT}
              className="rounded-xl border border-[#c69943] bg-[#fffaf0] px-3.5 py-2 text-xs font-extrabold text-[#6c4812] hover:bg-[#f7ecd2]"
            >
              Chấm Rubric 0–2 (T09)
            </Link>
            <Link
              to={ROUTES.TEACHER_MISSIONS}
              className="rounded-xl border border-[#18594b]/40 bg-[#eef7f4] px-3.5 py-2 text-xs font-extrabold text-[#18594b] hover:bg-[#dff1eb]"
            >
              Kiểm duyệt học liệu GDĐP (T06)
            </Link>
          </div>
        }
      />

      {loading ? (
        <div className="rounded-2xl border border-[#dfd4be] bg-white p-6 text-sm text-[#4a6159]">
          Đang tải số liệu thật từ máy chủ...
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Lớp học đang quản lý', value: kpis?.classesCount ?? 0, icon: Users },
              { label: 'Học sinh hoạt động', value: kpis?.activeStudentsCount ?? 0, icon: BookOpen },
              { label: 'Con dấu đã khắc (thật)', value: kpis?.earnedStampsCount ?? 0, icon: Award },
              { label: 'Bài phản tư chờ chấm Rubric', value: kpis?.pendingRubricReviewsCount ?? 0, icon: FileCheck2 },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between text-[#18594b]">
                    <span className="text-xs font-bold text-[#4e645d]">{card.label}</span>
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="mt-2 font-display text-3xl font-black text-[#17322b]">{card.value}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm">
            <h2 className="font-display text-base font-black text-[#17322b]">
              Tiến độ thực tế theo trạm di sản ({data?.analytics.length ?? 0} bản ghi)
            </h2>
            {!data || data.analytics.length === 0 ? (
              <p className="mt-3 text-xs text-[#546b63]">
                Chưa có học sinh nào ghi nhận tiến độ trạm di sản trong hệ thống. Khi học sinh tham gia Trạm 01–03, bảng thống kê sẽ tự động cập nhật.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e5dac2] text-[#4e645d]">
                      <th className="py-2 pr-3">Học sinh</th>
                      <th className="py-2 pr-3">Trạm</th>
                      <th className="py-2 pr-3">Nhiệm vụ xong</th>
                      <th className="py-2 pr-3">Lượt thử</th>
                      <th className="py-2 pr-3">Phản tư</th>
                      <th className="py-2">Con dấu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.analytics.map((row) => (
                      <tr key={`${row.userId}-${row.stationId}`} className="border-b border-[#f2ead8]">
                        <td className="py-2 pr-3 font-bold text-[#17322b]">{row.displayName}</td>
                        <td className="py-2 pr-3 font-mono font-bold text-[#18594b]">{row.stationId}</td>
                        <td className="py-2 pr-3">{row.completedQuestsCount}</td>
                        <td className="py-2 pr-3">{row.attemptsCount}</td>
                        <td className="py-2 pr-3">{row.reflectionsCount}</td>
                        <td className="py-2">
                          {row.stampEarned ? (
                            <span className="rounded-md bg-[#ecfdf5] px-2 py-0.5 font-bold text-[#15803d]">
                              ✓ Đã khắc dấu
                            </span>
                          ) : (
                            <span className="rounded-md bg-[#faf3e0] px-2 py-0.5 text-[#7c5817]">Đang khám phá</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/* ============================================================================
 * T02 — CLASS MANAGEMENT (Create real classes & join codes)
 * ========================================================================== */
export function TeacherClassesPage() {
  const [classes, setClasses] = useState<TeacherClassItem[]>([]);
  const [className, setClassName] = useState('');
  const [gradeBand, setGradeBand] = useState<'GRADE_6' | 'GRADE_7' | 'GRADE_8'>('GRADE_7');
  const [schoolYear, setSchoolYear] = useState('2026–2027');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = async () => {
    const list = await teacherApi.fetchClasses();
    setClasses(list);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const res = await teacherApi.createClass({ className, gradeBand, schoolYear });
    if (res.ok && res.classItem) {
      setClassName('');
      setStatusMsg(`Đã tạo lớp "${res.classItem.className}" với mã tham gia ${res.classItem.joinCode}.`);
      await load();
    } else {
      setStatusMsg(res.message || 'Không thể tạo lớp mới.');
    }
  };

  return (
    <section data-testid="teacher-classes-page" className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T02"
        title="Quản lý lớp học & Mã tham gia"
        subtitle="Tạo lớp thực tế cho Khối 6, 7, 8. Học sinh nhập mã lớp khi đăng ký để đồng bộ danh sách và bài giao."
      />

      <form
        onSubmit={(e) => void handleCreate(e)}
        className="grid gap-3 rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-end"
      >
        <div>
          <label className="block text-xs font-extrabold text-[#184f40]">Tên lớp học</label>
          <input
            data-testid="teacher-class-name-input"
            type="text"
            required
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Ví dụ: Lớp 7A1 · FPT School Huế"
            className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-extrabold text-[#184f40]">Khối lớp</label>
          <select
            value={gradeBand}
            onChange={(e) => setGradeBand(e.target.value as 'GRADE_6' | 'GRADE_7' | 'GRADE_8')}
            className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-2 text-xs font-bold"
          >
            <option value="GRADE_6">Khối 6</option>
            <option value="GRADE_7">Khối 7</option>
            <option value="GRADE_8">Khối 8</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-extrabold text-[#184f40]">Năm học</label>
          <input
            type="text"
            value={schoolYear}
            onChange={(e) => setSchoolYear(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          data-testid="teacher-create-class-btn"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tạo lớp</span>
        </button>
      </form>

      {statusMsg && (
        <p className="rounded-xl border border-[#d4a446] bg-[#fff6df] px-3.5 py-2 text-xs font-bold text-[#6e460d]">
          {statusMsg}
        </p>
      )}

      {classes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c9b793] bg-[#fdfaf2] p-6 text-center text-xs text-[#546b63]">
          Chưa có lớp học nào. Hãy tạo lớp đầu tiên ở biểu mẫu phía trên.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => (
            <div key={cls.classId} className="rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-md bg-[#eef6f3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#18594b]">
                    {cls.gradeBand} · {cls.schoolYear}
                  </span>
                  <h3 className="mt-1 font-display text-base font-black text-[#17322b]">{cls.className}</h3>
                </div>
                <span className="rounded-lg bg-[#9c2824] px-2 py-1 font-mono text-xs font-black text-[#fff7e8]">
                  {cls.joinCode}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#4f645d]">
                Sĩ số thật: <strong>{cls.enrolledStudentsCount}</strong> học sinh · Bài giao đang mở:{' '}
                <strong>{cls.activeAssignmentsCount}</strong>
              </p>
              <Link
                to={`/teacher/classes/${cls.classId}`}
                className="mt-3 inline-flex rounded-xl border border-[#18594b] px-3 py-1.5 text-xs font-extrabold text-[#18594b] hover:bg-[#edf7f4]"
              >
                Xem danh sách học sinh →
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * T03 — CLASS DETAIL (Real student roster & progress per join code)
 * ========================================================================== */
export function TeacherClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<{
    classItem: TeacherClassItem;
    students: TeacherClassStudent[];
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    void teacherApi.fetchClassDetail(id).then(setDetail);
  }, [id]);

  return (
    <section className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T03"
        title={detail ? `Lớp ${detail.classItem.className}` : `Chi tiết lớp (${id ?? ''})`}
        subtitle={
          detail
            ? `Mã tham gia: ${detail.classItem.joinCode} · ${detail.classItem.gradeBand} · ${detail.classItem.schoolYear}`
            : 'Đang tải danh sách học sinh thực tế thuộc lớp...'
        }
        action={
          <Link
            to={ROUTES.TEACHER_CLASSES}
            className="rounded-xl border border-[#cdb891] bg-white px-3.5 py-2 text-xs font-bold text-[#2b453e]"
          >
            ← Quản lý lớp (T02)
          </Link>
        }
      />

      {!detail ? (
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 text-xs text-[#546b63]">
          Không tìm thấy dữ liệu lớp học hoặc bạn chưa tạo lớp tương ứng.
        </div>
      ) : detail.students.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#cdb891] bg-[#fdfaf2] p-6 text-center text-xs text-[#546b63]">
          Chưa có học sinh nào đăng ký bằng mã lớp <strong>{detail.classItem.joinCode}</strong>. Hệ thống tuyệt đối không sinh danh sách học sinh giả.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#e5dac2] text-[#4e645d]">
                <th className="py-2 pr-3">Học sinh</th>
                <th className="py-2 pr-3">Tài khoản</th>
                <th className="py-2 pr-3">Hộ chiếu</th>
                <th className="py-2 pr-3">Nhiệm vụ xong</th>
                <th className="py-2 pr-3">Phản tư</th>
                <th className="py-2">Con dấu</th>
              </tr>
            </thead>
            <tbody>
              {detail.students.map((st) => (
                <tr key={st.userId} className="border-b border-[#f2ead8]">
                  <td className="py-2 pr-3 font-bold text-[#17322b]">{st.displayName}</td>
                  <td className="py-2 pr-3 font-mono text-[11px]">{st.identifier}</td>
                  <td className="py-2 pr-3">{st.passportReceived ? '✓ Đã nhận' : 'Chưa nhận'}</td>
                  <td className="py-2 pr-3">{st.completedQuestsCount}</td>
                  <td className="py-2 pr-3">{st.reflectionsCount}</td>
                  <td className="py-2 font-bold text-[#9c2824]">{st.stampsCount}/8</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * T04 & T05 — HERITAGE STATION CATALOG & STATION CURRICULUM VIEW
 * ========================================================================== */
export function TeacherHeritagesPage() {
  return (
    <section className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T04"
        title="Kho di sản Huế (8 Trạm chính thức)"
        subtitle="Theo dõi trạng thái phát hành nội dung GDĐP lớp 6–7–8: Trạm 01, 02, 03 đã phát hành đầy đủ; Trạm 04–08 dự phòng mở rộng."
      />
      <div className="grid gap-3 md:grid-cols-2">
        {HERITAGE_STATION_REGISTRY.map((st) => (
          <div key={st.stationId} className="rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#184f40] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#fff8e8]">
                <Landmark className="h-3.5 w-3.5 text-[#f4d482]" />
                {st.stationId}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                  st.availabilityStatus === 'AVAILABLE'
                    ? 'bg-[#ecfdf5] text-[#15803d]'
                    : 'bg-[#fef3c7] text-[#92400e]'
                }`}
              >
                {st.availabilityStatus === 'AVAILABLE' ? 'ĐÃ PHÁT HÀNH' : 'CONTENT PENDING'}
              </span>
            </div>
            <h3 className="mt-2 font-display text-base font-black text-[#17322b]">{st.stationTitle}</h3>
            <p className="mt-1 text-xs text-[#4b625a]">{st.stationDescription}</p>
            <p className="mt-2 text-[11px] font-semibold text-[#6b563a]">
              Nguồn: {st.curriculumReferences.join(' · ')}
            </p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] text-[#556a62]">
                Nhiệm vụ: {st.missionIds.length > 0 ? st.missionIds.join(', ') : 'Chờ phê duyệt'}
              </span>
              <Link
                to={`/teacher/heritages/edit/${st.stationId}`}
                className="font-extrabold text-[#18594b] hover:underline"
              >
                Chi tiết →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TeacherHeritageEditPage() {
  const { id } = useParams<{ id: string }>();
  const station = HERITAGE_STATION_REGISTRY.find((s) => s.stationId === id) ?? HERITAGE_STATION_REGISTRY[0];
  return (
    <section className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T05"
        title={`Hồ sơ học liệu Trạm ${station.stationNumber}: ${station.stationTitle}`}
        subtitle="Đối chiếu mục tiêu bài học, số trang in sách GDĐP và danh sách mã nhiệm vụ đã khóa."
        action={
          <Link to={ROUTES.TEACHER_HERITAGES} className="rounded-xl border border-[#cdb891] bg-white px-3.5 py-2 text-xs font-bold">
            ← Kho di sản (T04)
          </Link>
        }
      />
      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 space-y-3 text-xs">
        <p><strong>Mã trạm chuẩn:</strong> {station.stationId} · <strong>Mã con dấu:</strong> {station.stampId}</p>
        <p><strong>Địa điểm đại diện:</strong> {station.locationReference}</p>
        <p><strong>Tài liệu tham chiếu:</strong> {station.curriculumReferences.join('; ')}</p>
        <div>
          <p className="font-extrabold text-[#184f40]">Mục tiêu học tập:</p>
          <ul className="mt-1 list-disc pl-5 space-y-1 text-[#3d544c]">
            {station.learningObjectives.map((obj) => (
              <li key={obj}>{obj}</li>
            ))}
          </ul>
        </div>
        <p className="rounded-xl bg-[#faf3e0] p-3 text-[#6c4812]">
          Lưu ý biên tập: Dữ liệu nhiệm vụ gốc được bảo vệ kiểm soát phiên bản (seed draft → giáo viên đối chiếu số trang in sách gốc).
        </p>
      </div>
    </section>
  );
}

/* ============================================================================
 * T06 & T07 — MISSION BANK & MISSION DESIGNER
 * ========================================================================== */
const PUBLISHED_MISSIONS_CATALOG = [
  { id: 'H01_M01', station: 'HUE-01', title: 'Hố khai quật mô phỏng', grades: 'L6 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H01_M02', station: 'HUE-01', title: 'Phân loại hiện vật cổ', grades: 'L6 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H01_M03', station: 'HUE-01', title: 'Phục dựng hiện vật Sa Huỳnh', grades: 'L6 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H01_M04', station: 'HUE-01', title: 'Dòng thời gian văn hóa cổ', grades: 'L6–L8', review: 'Tự động (đóng)' },
  { id: 'H01_M05', station: 'HUE-01', title: 'Kiến trúc & điêu khắc Chăm-pa', grades: 'L6–L8', review: 'Tự động (đóng)' },
  { id: 'H02_M01', station: 'HUE-02', title: 'Cỗ máy thời gian', grades: 'L7, L8 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H02_M02', station: 'HUE-02', title: 'Mảnh ghép Thuận Hóa', grades: 'L7 chính khóa · L8 mở rộng', review: 'Tự động (đóng)' },
  { id: 'H02_M03', station: 'HUE-02', title: 'Nhân vật bí ẩn', grades: 'L7, L8 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H02_M04', station: 'HUE-02', title: 'Sử liệu biết nói', grades: 'L7, L8 chính khóa', review: 'Rubric 0–2 (GV duyệt)' },
  { id: 'H02_M05', station: 'HUE-02', title: 'Khôi phục sử ký', grades: 'L7, L8 chính khóa', review: 'Tự động + Sử ký điện tử' },
  { id: 'H03_M01', station: 'HUE-03', title: 'Kiến trúc sư kinh đô', grades: 'L7 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H03_M02', station: 'HUE-03', title: 'Truy tìm hoa văn', grades: 'L7 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H03_M03', station: 'HUE-03', title: 'Giám định hiện vật', grades: 'L7 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H03_M04', station: 'HUE-03', title: 'Sắp xếp bộ máy triều đình', grades: 'L8 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H03_M05', station: 'HUE-03', title: 'Người nhạc công cung đình', grades: 'L6 chính khóa', review: 'Tự động (đóng)' },
  { id: 'H03_M06', station: 'HUE-03', title: 'Bảo vệ di sản', grades: 'L6, L7, L8 chính khóa', review: '4 tình huống + Cam kết GV duyệt' },
] as const;

export function TeacherMissionsPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [activeTab, setActiveTab] = useState<'review' | 'bank'>('review');
  const [bankItems, setBankItems] = useState<
    Array<{
      id: string;
      stationId: string;
      gradeBand: string;
      questionType: string;
      prompt: string;
      rubricHint: string;
      source: string;
      status: string;
    }>
  >([]);
  const [stationId, setStationId] = useState('HUE-01');
  const [gradeBand, setGradeBand] = useState('GRADE_6');
  const [questionType, setQuestionType] = useState('OPEN_REFLECTION');
  const [prompt, setPrompt] = useState('');
  const [rubricHint, setRubricHint] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadBank = async () => {
    if (!token) return;
    const resp = await fetch('/api/teacher/question-bank', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; items?: typeof bankItems };
    if (data.ok && Array.isArray(data.items)) setBankItems(data.items);
  };

  useEffect(() => {
    void loadBank();
  }, [token]);

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || prompt.trim().length < 8) return;
    setMsg(null);
    const resp = await fetch('/api/teacher/question-bank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        stationId,
        gradeBand,
        questionType,
        prompt: prompt.trim(),
        rubricHint: rubricHint.trim(),
        source: 'MANUAL',
        status: 'DRAFT',
      }),
    });
    const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; message?: string };
    if (resp.ok && data.ok) {
      setPrompt('');
      setRubricHint('');
      setMsg('Đã thêm câu hỏi mới vào Ngân hàng (trạng thái Nháp — sẵn sàng duyệt).');
      await loadBank();
    } else {
      setMsg(data.message || 'Không thể lưu câu hỏi.');
    }
  };

  const handleApprove = async (id: string, nextStatus: 'APPROVED' | 'DRAFT') => {
    if (!token) return;
    await fetch(`/api/teacher/question-bank/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadBank();
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    await fetch(`/api/teacher/question-bank/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadBank();
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T06"
        title="Trung tâm Kiểm duyệt Học liệu GDĐP & Ngân hàng nhiệm vụ"
        subtitle="Đối chiếu 33 mục tri thức GDĐP Lớp 6–7–8 với trang sách gốc, phê duyệt xuất bản và quản lý 16 nhiệm vụ chuẩn Trạm 01–03."
        action={
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              data-testid="tab-curriculum-review"
              onClick={() => setActiveTab('review')}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer ${
                activeTab === 'review'
                  ? 'bg-[#18594b] text-[#fff8e8]'
                  : 'border border-[#cdb891] bg-white text-[#233d35]'
              }`}
            >
              Kiểm duyệt học liệu GDĐP (33)
            </button>
            <button
              type="button"
              data-testid="tab-question-bank"
              onClick={() => setActiveTab('bank')}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold cursor-pointer ${
                activeTab === 'bank'
                  ? 'bg-[#18594b] text-[#fff8e8]'
                  : 'border border-[#cdb891] bg-white text-[#233d35]'
              }`}
            >
              Ngân hàng câu hỏi & 16 nhiệm vụ
            </button>
          </div>
        }
      />

      {activeTab === 'review' ? (
        <TeacherContentReviewCenter />
      ) : (
        <>

      {/* Real Teacher Question Bank CRUD */}
      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm space-y-4">
        <h3 className="font-display text-sm font-black text-[#184f40]">
          Soạn câu hỏi / tình huống mới vào Ngân hàng ({bankItems.length} câu đã lưu)
        </h3>
        {msg && <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900">{msg}</p>}
        <form onSubmit={(e) => void handleAddQuestion(e)} className="grid gap-3 md:grid-cols-3">
          <select
            value={stationId}
            onChange={(e) => setStationId(e.target.value)}
            className="rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-bold"
          >
            <option value="HUE-01">Trạm HUE-01 (Khảo cổ)</option>
            <option value="HUE-02">Trạm HUE-02 (Chùa Thiên Mụ)</option>
            <option value="HUE-03">Trạm HUE-03 (Đại Nội Huế)</option>
          </select>
          <select
            value={gradeBand}
            onChange={(e) => setGradeBand(e.target.value)}
            className="rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-bold"
          >
            <option value="GRADE_6">Lớp 6</option>
            <option value="GRADE_7">Lớp 7</option>
            <option value="GRADE_8">Lớp 8</option>
          </select>
          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value)}
            className="rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-bold"
          >
            <option value="OPEN_REFLECTION">Tự luận / Phản tư (Rubric 0–2)</option>
            <option value="MULTIPLE_CHOICE">Trắc nghiệm khách quan</option>
            <option value="CASE_SCENARIO">Tình huống bảo vệ di sản</option>
          </select>
          <textarea
            rows={2}
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Nhập nội dung câu hỏi hoặc tình huống di sản (tối thiểu 8 ký tự)..."
            className="md:col-span-3 rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2.5 text-xs"
          />
          <input
            type="text"
            value={rubricHint}
            onChange={(e) => setRubricHint(e.target.value)}
            placeholder="Gợi ý đáp án / Tiêu chí Rubric 0–2..."
            className="md:col-span-2 rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
          >
            Lưu câu hỏi vào Ngân hàng
          </button>
        </form>

        {bankItems.length > 0 && (
          <div className="divide-y divide-[#efe5cf] border-t border-[#efe5cf] pt-2">
            {bankItems.map((q) => (
              <div key={q.id} className="py-3 flex flex-wrap items-start justify-between gap-3 text-xs">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-[#eef6f3] px-2 py-0.5 font-mono font-bold text-[#18594b]">
                      {q.stationId} · {q.gradeBand}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-bold ${
                        q.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {q.status === 'APPROVED' ? 'ĐÃ DUYỆT' : 'NHÁP (DRAFT)'}
                    </span>
                    {q.source === 'AI_DRAFT' && (
                      <span className="rounded bg-purple-100 px-2 py-0.5 font-bold text-purple-800">AI Draft</span>
                    )}
                  </div>
                  <p className="font-bold text-[#17322b]">{q.prompt}</p>
                  {q.rubricHint && <p className="text-[#566d65]">Tiêu chí: {q.rubricHint}</p>}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleApprove(q.id, q.status === 'APPROVED' ? 'DRAFT' : 'APPROVED')}
                    className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800 cursor-pointer"
                  >
                    {q.status === 'APPROVED' ? 'Chuyển nháp' : 'Duyệt câu hỏi'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(q.id)}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-bold text-rose-800 cursor-pointer"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Official 16 Published Station Missions */}
      <div className="overflow-x-auto rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm">
        <h3 className="mb-3 font-display text-sm font-black text-[#184f40]">
          Danh mục 16 nhiệm vụ chuẩn GDĐP Huế đã phát hành
        </h3>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#e5dac2] text-[#4e645d]">
              <th className="py-2 pr-3">Mã nhiệm vụ</th>
              <th className="py-2 pr-3">Trạm</th>
              <th className="py-2 pr-3">Tên nhiệm vụ</th>
              <th className="py-2 pr-3">Phân hóa khối lớp</th>
              <th className="py-2">Hình thức đánh giá</th>
            </tr>
          </thead>
          <tbody>
            {PUBLISHED_MISSIONS_CATALOG.map((m) => (
              <tr key={m.id} className="border-b border-[#f2ead8]">
                <td className="py-2 pr-3 font-mono font-bold text-[#9c2824]">{m.id}</td>
                <td className="py-2 pr-3 font-mono font-bold text-[#18594b]">{m.station}</td>
                <td className="py-2 pr-3 font-bold text-[#17322b]">{m.title}</td>
                <td className="py-2 pr-3">{m.grades}</td>
                <td className="py-2">{m.review}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
        </>
      )}
    </section>
  );
}

export function TeacherMissionCreatePage() {
  return (
    <section className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T07"
        title="Thiết kế nhiệm vụ mở rộng (Chuẩn 5K)"
        subtitle="Khung biên soạn phiếu học tập/nhiệm vụ mở rộng cho các trạm tiếp theo (HUE-04..HUE-08)."
        action={
          <Link to={ROUTES.TEACHER_MISSIONS} className="rounded-xl border border-[#cdb891] bg-white px-3.5 py-2 text-xs font-bold">
            ← Ngân hàng nhiệm vụ (T06)
          </Link>
        }
      />
      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 text-xs text-[#425951] space-y-2">
        <p className="font-bold text-[#17322b]">Quy chuẩn bắt buộc khi đề xuất nhiệm vụ mới:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Ghi rõ nguồn sách Giáo dục địa phương (số trang in trên sách, không dùng số trang PDF).</li>
          <li>Gắn ít nhất 2 bước trong mô hình 5K (K1 Khởi hành → K5 Khắc dấu).</li>
          <li>Câu tự luận/mở phải đi kèm Rubric 0–2 cho giáo viên duyệt, tuyệt đối không chấm tự động bằng từ khóa cứng.</li>
        </ul>
      </div>
    </section>
  );
}

/* ============================================================================
 * T08 — ASSIGNMENTS (Assign HUE-01..03 journeys to real classes)
 * ========================================================================== */
export function TeacherAssignmentsPage() {
  const [classes, setClasses] = useState<TeacherClassItem[]>([]);
  const [assignments, setAssignments] = useState<TeacherAssignmentItem[]>([]);
  const [classId, setClassId] = useState('');
  const [title, setTitle] = useState('');
  const [gradeBand, setGradeBand] = useState<'GRADE_6' | 'GRADE_7' | 'GRADE_8'>('GRADE_7');
  const [selectedStations, setSelectedStations] = useState<string[]>(['HUE-01', 'HUE-02', 'HUE-03']);
  const [dueDate, setDueDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    const [clsList, asgList] = await Promise.all([
      teacherApi.fetchClasses(),
      teacherApi.fetchAssignments(),
    ]);
    setClasses(clsList);
    setAssignments(asgList);
    if (clsList.length > 0 && !classId) setClassId(clsList[0].classId);
  };

  useEffect(() => {
    void load();
  }, []);

  const toggleStation = (sid: string) => {
    setSelectedStations((prev) =>
      prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const res = await teacherApi.createAssignment({
      classId,
      title,
      stationIds: selectedStations,
      gradeBand,
      dueDate: dueDate || undefined,
      instructions,
    });
    if (res.ok) {
      setTitle('');
      setInstructions('');
      setNotice('Đã giao hành trình khám phá di sản tới lớp học!');
      await load();
    } else {
      setNotice(res.message || 'Chưa thể tạo bài giao.');
    }
  };

  return (
    <section data-testid="teacher-assignments-page" className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T08"
        title="Giao hành trình di sản cho lớp"
        subtitle="Giao Trạm 01–03 theo khối lớp cho các lớp đã tạo; học sinh cùng mã lớp sẽ thấy ngay trong mục S12."
      />

      <form onSubmit={(e) => void handleSubmit(e)} className="rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm space-y-3">
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="block text-xs font-extrabold text-[#184f40]">Chọn lớp</label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-bold"
            >
              {classes.length === 0 && <option value="">-- Tạo lớp ở T02 trước --</option>}
              {classes.map((c) => (
                <option key={c.classId} value={c.classId}>
                  {c.className} ({c.joinCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#184f40]">Tiêu đề hành trình</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Khám phá Thuận Hóa & Đại Nội Huế tuần 4"
              className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#184f40]">Hạn hoàn thành</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-[#184f40]">Chọn trạm:</span>
          {['HUE-01', 'HUE-02', 'HUE-03', 'HUE-05', 'HUE-06', 'HUE-07', 'HUE-08'].map((sid) => (
            <button
              key={sid}
              type="button"
              onClick={() => toggleStation(sid)}
              className={`rounded-xl px-3 py-1 text-xs font-extrabold cursor-pointer ${
                selectedStations.includes(sid)
                  ? 'bg-[#18594b] text-[#fff8e8]'
                  : 'border border-[#cdb891] bg-[#fdfaf2] text-[#354c45]'
              }`}
            >
              {sid}
            </button>
          ))}
          <select
            value={gradeBand}
            onChange={(e) => setGradeBand(e.target.value as 'GRADE_6' | 'GRADE_7' | 'GRADE_8')}
            className="ml-auto rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-1 text-xs font-bold"
          >
            <option value="GRADE_6">Tuyến Lớp 6</option>
            <option value="GRADE_7">Tuyến Lớp 7</option>
            <option value="GRADE_8">Tuyến Lớp 8</option>
          </select>
        </div>

        <textarea
          rows={2}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Ghi chú hướng dẫn thêm cho học sinh..."
          className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs"
        />

        <div className="flex items-center justify-between">
          {notice ? <span className="text-xs font-bold text-[#6e460d]">{notice}</span> : <span />}
          <button
            type="submit"
            disabled={classes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8] disabled:opacity-50 cursor-pointer"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Giao hành trình</span>
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        {assignments.map((asg) => (
          <div key={asg.assignmentId} className="rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-black text-[#17322b]">{asg.title}</h3>
              <span className="rounded-lg bg-[#eef6f3] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18594b]">
                {asg.className} ({asg.joinCode}) · {asg.gradeBand}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#4b625a]">
              Trạm: <strong>{asg.stationIds.join(', ')}</strong>
              {asg.dueDate ? ` · Hạn: ${asg.dueDate}` : ''}
            </p>
            {asg.instructions && <p className="mt-1 text-xs italic text-[#5e6e67]">{asg.instructions}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ============================================================================
 * T09 — RUBRIC 0–2 ASSESSMENT GRADING (Real student reflections & open answers)
 * ========================================================================== */
export function TeacherAssessmentPage() {
  const [submissions, setSubmissions] = useState<TeacherRubricSubmission[]>([]);
  const [draftScores, setDraftScores] = useState<Record<string, 0 | 1 | 2>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const load = async () => {
    const list = await teacherApi.fetchAssessments();
    setSubmissions(list);
    const scores: Record<string, 0 | 1 | 2> = {};
    const notes: Record<string, string> = {};
    for (const s of list) {
      scores[s.reflectionId] = s.review?.rubricScore ?? 2;
      notes[s.reflectionId] = s.review?.feedbackNote ?? '';
    }
    setDraftScores(scores);
    setDraftNotes(notes);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleGrade = async (reflectionId: string, reviewStatus: 'REVIEWED' | 'NEEDS_REVISION') => {
    const res = await teacherApi.submitRubricReview(reflectionId, {
      rubricScore: draftScores[reflectionId] ?? 2,
      feedbackNote: draftNotes[reflectionId] ?? '',
      reviewStatus,
    });
    if (res.ok) {
      setSavedNotice('Đã lưu điểm Rubric 0–2 và nhận xét giáo viên vào SQLite.');
      await load();
      window.setTimeout(() => setSavedNotice(null), 3500);
    }
  };

  return (
    <section data-testid="teacher-assessment-page" className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T09"
        title="Đánh giá phản tư & tự luận theo Rubric 0–2"
        subtitle="Giáo viên trực tiếp duyệt bài H02_M04, cam kết H03_M06 và phản tư cuối trạm — tuyệt đối không chấm tự động bằng từ khóa."
      />

      {savedNotice && (
        <p className="rounded-xl border border-[#34a87e] bg-[#ecfdf5] px-3.5 py-2 text-xs font-bold text-[#145341]">
          ✓ {savedNotice}
        </p>
      )}

      {submissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#cdb891] bg-[#fdfaf2] p-6 text-center text-xs text-[#546b63]">
          Chưa có bài phản tư hoặc câu trả lời mở nào từ học sinh.
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map((sub) => (
            <div key={sub.reflectionId} className="rounded-2xl border border-[#dfd0b1] bg-white p-4 shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-sm text-[#17322b]">{sub.studentName}</span>
                  <span className="ml-2 rounded-md bg-[#eef6f3] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18594b]">
                    {sub.stationId} {sub.questId ? `· ${sub.questId}` : ''}
                  </span>
                </div>
                {sub.review ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-extrabold text-[#15803d]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Đã chấm: {sub.review.rubricScore}/2 ({sub.review.reviewStatus})
                  </span>
                ) : (
                  <span className="rounded-lg bg-[#fef3c7] px-2.5 py-0.5 text-xs font-extrabold text-[#92400e]">
                    pending_review · Chờ giáo viên duyệt
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-[#fdfaf2] p-3 text-xs space-y-1 text-[#243933]">
                <p><strong>Nội dung / Lập luận:</strong> {sub.impression}</p>
                {sub.questionOrWonder && <p><strong>Bằng chứng / Câu hỏi:</strong> {sub.questionOrWonder}</p>}
                {sub.conservationAction && <p><strong>Hành động / Cam kết:</strong> {sub.conservationAction}</p>}
              </div>

              <div className="grid gap-2 md:grid-cols-[170px_1fr_auto] md:items-center">
                <select
                  value={draftScores[sub.reflectionId] ?? 2}
                  onChange={(e) =>
                    setDraftScores((p) => ({ ...p, [sub.reflectionId]: Number(e.target.value) as 0 | 1 | 2 }))
                  }
                  className="rounded-xl border border-[#cdb891] bg-white p-2 text-xs font-bold"
                >
                  <option value={0}>0 điểm · Chưa phù hợp</option>
                  <option value={1}>1 điểm · Chưa kết nối rõ</option>
                  <option value={2}>2 điểm · Có căn cứ chặt chẽ</option>
                </select>
                <input
                  type="text"
                  value={draftNotes[sub.reflectionId] ?? ''}
                  onChange={(e) => setDraftNotes((p) => ({ ...p, [sub.reflectionId]: e.target.value }))}
                  placeholder="Nhận xét khích lệ của giáo viên dành cho học sinh..."
                  className="rounded-xl border border-[#cdb891] bg-[#fdfaf2] px-3 py-2 text-xs"
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleGrade(sub.reflectionId, 'REVIEWED')}
                    className="rounded-xl bg-[#18594b] px-3 py-2 text-xs font-extrabold text-[#fff8e8] hover:bg-[#1f6d5c] cursor-pointer"
                  >
                    Duyệt & Lưu
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleGrade(sub.reflectionId, 'NEEDS_REVISION')}
                    className="rounded-xl border border-[#c69943] bg-white px-3 py-2 text-xs font-bold text-[#7c5310] cursor-pointer"
                  >
                    Góp ý bổ sung
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * T10, T11, T12 — REPORTS CSV EXPORT, AI DISCLOSURE, SETTINGS
 * ========================================================================== */
export function TeacherReportsPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [data, setData] = useState<TeacherOverviewResponse | null>(null);
  const [heatmap, setHeatmap] = useState<{
    stations: string[];
    rows: Array<{
      userId: string;
      displayName: string;
      classCode: string;
      passportReceived: boolean;
      cells: Array<{ stationId: string; level: string; label: string; completedQuests: number }>;
    }>;
  } | null>(null);
  const [passports, setPassports] = useState<
    Array<{
      passportId: string;
      explorerCode: string;
      studentName: string;
      classCode: string | null;
      stampsCount: number;
      issuedAt: string;
    }>
  >([]);

  useEffect(() => {
    void teacherApi.fetchOverview().then(setData);
    if (!token) return;
    fetch('/api/teacher/progress-heatmap', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
      .then((r) => r.json())
      .then((res: { ok?: boolean; stations?: string[]; rows?: NonNullable<typeof heatmap>['rows'] }) => {
        if (res.ok && res.stations && res.rows) {
          setHeatmap({ stations: res.stations, rows: res.rows });
        }
      })
      .catch(() => {});

    fetch('/api/teacher/passports', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
      .then((r) => r.json())
      .then((res: { ok?: boolean; passports?: typeof passports }) => {
        if (res.ok && Array.isArray(res.passports)) setPassports(res.passports);
      })
      .catch(() => {});
  }, [token]);

  const handleExportCsv = () => {
    if (!data) return;
    const header = '\uFEFFStudent,Station,Status,CompletedQuests,Attempts,Reflections,StampEarned\n';
    const body = data.analytics
      .map(
        (r) =>
          `"${r.displayName.replace(/"/g, '""')}",${r.stationId},${r.status},${r.completedQuestsCount},${r.attemptsCount},${r.reflectionsCount},${r.stampEarned ? 'YES' : 'NO'}`,
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-dau-chan-di-san-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T10"
        title="Bản đồ nhiệt Tiến độ (Heatmap), Hộ chiếu & Báo cáo"
        subtitle="Theo dõi trực quan mức độ hoàn thành từng trạm di sản của học sinh trong lớp phụ trách và xuất báo cáo CSV/PDF."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!data || data.analytics.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#18594b] px-4 py-2 text-xs font-extrabold text-[#fff8e8] disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Xuất CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#cdb891] bg-white px-3.5 py-2 text-xs font-bold text-[#184f40] cursor-pointer"
            >
              In / Lưu PDF
            </button>
          </div>
        }
      />

      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 text-xs text-[#4b625a]">
        Tổng quan lớp học: <strong>{data?.analytics.length ?? 0}</strong> bản ghi tiến độ trạm,{' '}
        <strong>{data?.kpis.issuedPassportsCount ?? 0}</strong> Hộ chiếu đã cấp và{' '}
        <strong>{data?.kpis.earnedStampsCount ?? 0}</strong> con dấu đã xác thực từ máy chủ.
      </div>

      {/* Learning Progress Heatmap */}
      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-black text-[#184f40]">
            Bản đồ nhiệt Tiến độ Học sinh × Trạm Di sản (Heatmap)
          </h3>
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-600 inline-block" /> Đã khắc dấu</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-amber-400 inline-block" /> Đang học</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-slate-200 inline-block" /> Chưa bắt đầu</span>
          </div>
        </div>
        {!heatmap || heatmap.rows.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#546b63]">
            Chưa có học sinh nào tham gia lớp học của thầy/cô. Hãy chia sẻ Mã lớp (Join Code) hoặc Mã truy cập gắn lớp!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e5dac2] text-[#4e645d]">
                  <th className="py-2 pr-3">Học sinh</th>
                  <th className="py-2 pr-3">Mã lớp</th>
                  {heatmap.stations.map((st) => (
                    <th key={st} className="py-2 px-2 text-center font-mono">{st}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2ead8]">
                {heatmap.rows.map((row) => (
                  <tr key={row.userId}>
                    <td className="py-2.5 pr-3 font-bold text-[#17322b]">{row.displayName}</td>
                    <td className="py-2.5 pr-3 font-mono text-[11px]">{row.classCode}</td>
                    {row.cells.map((cell) => (
                      <td key={cell.stationId} className="py-2 px-2 text-center">
                        <span
                          className={`inline-block rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            cell.level === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : cell.level === 'IN_PROGRESS'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {cell.label}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student Passports List */}
      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm space-y-3">
        <h3 className="font-display text-sm font-black text-[#184f40]">
          Quản lý Hộ chiếu Di sản của học sinh ({passports.length})
        </h3>
        {passports.length === 0 ? (
          <p className="text-xs text-[#546b63]">Chưa có học sinh trong lớp nhận Hộ chiếu Di sản tại Thư viện.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {passports.map((p) => (
              <div key={p.passportId} className="rounded-xl border border-[#e3d6ba] bg-[#fdfaf2] p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#17322b]">{p.studentName}</span>
                  <span className="font-mono font-bold text-[#9c2824]">{p.stampsCount}/8 dấu</span>
                </div>
                <p className="font-mono text-[11px] text-[#18594b]">Mã HC: {p.explorerCode}</p>
                <p className="text-[11px] text-[#5e6e66]">Lớp: {p.classCode ?? '—'}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function TeacherAIAssistantPage() {
  const token = useSessionStore((s) => s.accessToken);
  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    model: string;
    honestNote: string;
  } | null>(null);
  const [featureType, setFeatureType] = useState('GENERATE_QUESTIONS');
  const [stationId, setStationId] = useState('HUE-03');
  const [gradeBand, setGradeBand] = useState('GRADE_7');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultText, setResultText] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedDraftNotice, setSavedDraftNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch('/api/platform/ai/status', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
      .then((r) => r.json())
      .then((res: { ok?: boolean; configured?: boolean; model?: string; honestNote?: string }) => {
        if (res.ok) {
          setAiStatus({
            configured: Boolean(res.configured),
            model: res.model ?? 'gemini-2.5-flash',
            honestNote: res.honestNote ?? '',
          });
        }
      })
      .catch(() => {});
  }, [token]);

  const handleRunAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || prompt.trim().length < 6) return;
    setLoading(true);
    setErrorMsg(null);
    setResultText(null);
    setSavedDraftNotice(null);
    try {
      const resp = await fetch('/api/platform/ai/teacher-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ featureType, stationId, gradeBand, prompt: prompt.trim() }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        output?: string;
        message?: string;
      };
      if (resp.ok && data.ok && data.output) {
        setResultText(data.output);
      } else {
        setErrorMsg(data.message || 'Không thể nhận phản hồi từ AI phía máy chủ.');
      }
    } catch {
      setErrorMsg('Không thể kết nối dịch vụ AI.');
    } finally {
      setLoading(false);
    }
  };

  const saveOutputAsDraft = async () => {
    if (!token || !resultText) return;
    const resp = await fetch('/api/teacher/question-bank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        stationId,
        gradeBand,
        questionType: 'OPEN_REFLECTION',
        prompt: resultText.slice(0, 580),
        rubricHint: 'Bản nháp do Gemini AI đề xuất — Giáo viên cần rà soát trước khi duyệt.',
        source: 'AI_DRAFT',
        status: 'DRAFT',
      }),
    });
    if (resp.ok) {
      setSavedDraftNotice('Đã lưu kết quả AI thành bản NHÁP (DRAFT) trong Ngân hàng câu hỏi (T06) để giáo viên kiểm duyệt.');
    }
  };

  return (
    <section className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T11"
        title="Trợ lý AI Giáo dục Di sản (Gemini Server-Side)"
        subtitle="Hỗ trợ soạn câu hỏi 5K, thiết kế nhiệm vụ, gợi ý nhận xét Rubric và kế hoạch bài dạy — luôn lưu dạng Nháp để giáo viên kiểm duyệt."
      />

      <div
        className={`rounded-2xl border-2 p-4 text-xs space-y-1.5 ${
          aiStatus?.configured
            ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
            : 'border-[#d4a446] bg-[#fffaf0] text-[#344942]'
        }`}
      >
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#184f40] px-3 py-1 font-bold text-[#fff8e8]">
          <Sparkles className="h-3.5 w-3.5 text-[#f4d482]" />
          <span>
            {aiStatus?.configured
              ? `GEMINI AI CONNECTED · ${aiStatus.model}`
              : 'AI CHƯA CẤU HÌNH KHÓA API (GEMINI_API_KEY) — CHẾ ĐỘ MINH BẠCH'}
          </span>
        </div>
        <p className="leading-relaxed">
          {aiStatus?.honestNote ||
            'Hệ thống gọi Gemini API an toàn từ phía máy chủ (không lộ khóa trên trình duyệt và không gửi thông tin cá nhân học sinh).'}
        </p>
      </div>

      <form onSubmit={(e) => void handleRunAI(e)} className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="block text-xs font-extrabold text-[#184f40] mb-1">Chức năng hỗ trợ AI</label>
            <select
              value={featureType}
              onChange={(e) => setFeatureType(e.target.value)}
              className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-bold"
            >
              <option value="GENERATE_QUESTIONS">1. Tạo bộ câu hỏi di sản</option>
              <option value="DESIGN_5K_MISSION">2. Thiết kế nhiệm vụ chuẩn 5K</option>
              <option value="CLASS_ANALYTICS_INSIGHTS">3. Phân tích kết quả lớp học</option>
              <option value="RUBRIC_FEEDBACK_SUGGESTION">4. Gợi ý nhận xét Rubric 0–2</option>
              <option value="LESSON_PLAN">5. Gợi ý kế hoạch bài dạy 45 phút</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#184f40] mb-1">Trạm di sản trọng tâm</label>
            <select
              value={stationId}
              onChange={(e) => setStationId(e.target.value)}
              className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-bold"
            >
              <option value="HUE-01">HUE-01 · Di chỉ khảo cổ</option>
              <option value="HUE-02">HUE-02 · Chùa Thiên Mụ</option>
              <option value="HUE-03">HUE-03 · Đại Nội Huế</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[#184f40] mb-1">Khối lớp</label>
            <select
              value={gradeBand}
              onChange={(e) => setGradeBand(e.target.value)}
              className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-2 text-xs font-bold"
            >
              <option value="GRADE_6">Lớp 6</option>
              <option value="GRADE_7">Lớp 7</option>
              <option value="GRADE_8">Lớp 8</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-extrabold text-[#184f40] mb-1">Yêu cầu chi tiết gửi Trợ lý AI</label>
          <textarea
            rows={3}
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ví dụ: Hãy đề xuất 3 câu hỏi mở kèm Rubric 0–2 về kiến trúc Ngọ Môn và trách nhiệm bảo tồn Đại Nội Huế cho học sinh lớp 7..."
            className="w-full rounded-xl border border-[#cdb891] bg-[#fdfaf2] p-3 text-xs"
          />
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#18594b] hover:bg-[#1f6d5c] px-5 py-2.5 text-xs font-extrabold text-[#fff8e8] cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4 text-[#f4d482]" />
            {loading ? 'Đang kết nối Gemini AI...' : 'Gửi yêu cầu cho Trợ lý AI'}
          </button>
        </div>
      </form>

      {resultText && (
        <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-black text-[#184f40]">
              Kết quả đề xuất từ Gemini AI (Cần giáo viên kiểm duyệt)
            </h3>
            <button
              type="button"
              onClick={() => void saveOutputAsDraft()}
              className="rounded-xl bg-[#b5872f] hover:bg-[#9c7222] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              Lưu thành Nháp (T06)
            </button>
          </div>
          {savedDraftNotice && (
            <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900">
              {savedDraftNotice}
            </p>
          )}
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#243933] bg-[#fdfaf2] p-4 rounded-xl border border-[#ece1c9]">
            {resultText}
          </pre>
        </div>
      )}
    </section>
  );
}

export function TeacherSettingsPage() {
  const displayName = useSessionStore((s) => s.displayName);
  const role = useSessionStore((s) => s.role);
  return (
    <section className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
      <TeacherSectionHeader
        code="T12"
        title="Cài đặt tài khoản Giáo viên"
        subtitle="Thông tin định danh giáo viên đã được Quản trị viên xác thực."
      />
      <div className="rounded-2xl border border-[#dfd0b1] bg-white p-5 text-xs space-y-2">
        <div className="flex items-center gap-2 text-[#184f40] font-extrabold">
          <Settings className="h-4 w-4" />
          <span>Hồ sơ phiên đăng nhập</span>
        </div>
        <p><strong>Họ tên hiển thị:</strong> {displayName ?? 'Giáo viên'}</p>
        <p><strong>Vai trò hệ thống:</strong> {role}</p>
        <p className="text-[#566d65]">
          Quyền phân lớp và bảo mật được kiểm soát nghiêm ngặt phía máy chủ (`requireActiveTeacherOrAdmin`).
        </p>
      </div>
    </section>
  );
}