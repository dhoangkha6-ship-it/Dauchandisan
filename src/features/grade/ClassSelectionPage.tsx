import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, GraduationCap, ShieldCheck } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { useSessionStore } from '../../stores/sessionStore';

interface SchoolClassOption {
  id: string;
  classCode: string;
  className: string;
  gradeLevel: 6 | 7 | 8;
  academicYear: string;
}

/**
 * Master Prompt V9.0 §11 — Post-Login Class Selection & Server-Confirmed Grade Level.
 * Lists only real active classes configured by teachers/admins in SQLite.
 */
export function ClassSelectionPage() {
  const navigate = useNavigate();
  const token = useSessionStore((s) => s.accessToken);
  const [classes, setClasses] = useState<SchoolClassOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch('/api/grade-access/classes', { headers, credentials: 'include' });
        const data = await res.json();
        if (!active) return;
        if (data.ok && Array.isArray(data.classes)) {
          setClasses(data.classes);
        } else {
          setError(data.message || 'Không thể tải danh sách lớp học.');
        }
      } catch {
        if (active) setError('Không thể kết nối máy chủ để tải danh sách lớp.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [token]);

  const handleConfirm = async () => {
    if (!selectedId) return;
    setSubmitting(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/grade-access/select-class', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ classId: selectedId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.message || 'Không thể xác nhận lớp học.');
        return;
      }
      navigate(ROUTES.STUDENT_SCHOOL);
    } catch {
      setError('Lỗi kết nối khi xác nhận lớp học.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FFF8E8] px-4 py-10 text-[#243A36]">
      <div className="mx-auto max-w-3xl rounded-3xl border-2 border-[#EBD9B5] bg-[#FFFCF5] p-6 shadow-xl sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#28584C] text-[#F8CC65]">
            <GraduationCap className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1E4B3E] sm:text-3xl">
              Chọn lớp học của em
            </h1>
            <p className="text-sm text-[#4D665E] sm:text-base">
              Hệ thống sẽ tải đúng nội dung Giáo dục địa phương theo khối lớp được nhà trường phân quyền.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-6 text-base text-[#4D665E]">Đang tải danh sách lớp học...</p>
        ) : classes.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#DFCCA3] bg-[#FFF8E8] p-5 text-base text-[#3E5953]">
            Chưa có lớp học nào được giáo viên hoặc quản trị viên mở trong năm học hiện tại. Vui lòng liên hệ giáo viên bộ môn để mở lớp.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {classes.map((cls) => {
              const active = selectedId === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setSelectedId(cls.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-left transition ${
                    active
                      ? 'border-[#28584C] bg-[#EAF6F0] shadow-sm'
                      : 'border-[#EBD9B5] bg-white hover:border-[#C8A96E]'
                  }`}
                >
                  <div>
                    <p className="text-lg font-extrabold text-[#1E4B3E]">{cls.className}</p>
                    <p className="text-sm font-medium text-[#536D65]">
                      Khối {cls.gradeLevel} · Năm học {cls.academicYear}
                    </p>
                  </div>
                  {active && <CheckCircle2 className="h-6 w-6 text-[#28584C]" />}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EBD9B5] pt-5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#58726B] sm:text-sm">
            <ShieldCheck className="h-4 w-4 text-[#28584C]" />
            <span>Quyền truy cập nhiệm vụ khối 6, 7, 8 được xác thực tại máy chủ.</span>
          </span>
          <button
            type="button"
            disabled={!selectedId || submitting}
            onClick={() => void handleConfirm()}
            className="cursor-pointer rounded-2xl bg-[#28584C] px-6 py-3 text-base font-bold text-[#FFF9EC] shadow-md hover:bg-[#1E473D] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Đang xác nhận...' : 'Xác nhận lớp học'}
          </button>
        </div>
      </div>
    </main>
  );
}