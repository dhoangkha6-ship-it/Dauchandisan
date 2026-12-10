import { Route, Routes } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { UserRole } from '../../domain/types/enums';
import { useRouteTracker } from '../../hooks/useRouteTracker';
import { AccountStatusGuard } from '../guards/AccountStatusGuard';
import { ProtectedRoute } from '../guards/ProtectedRoute';
import { RoleGuard } from '../guards/RoleGuard';
import { AdminLayout } from '../../layouts/AdminLayout/AdminLayout';
import { PublicLayout } from '../../layouts/PublicLayout/PublicLayout';
import { StudentLayout } from '../../layouts/StudentLayout/StudentLayout';
import { GameLayout } from '../../layouts/GameLayout/GameLayout';
import { TeacherLayout } from '../../layouts/TeacherLayout/TeacherLayout';
import { WelcomeScene } from '../../features/welcome';
import {
  ActivateAccessPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  RoleSelectionPage,
  UnifiedAuthPage,
} from '../../features/auth';
import { CharacterCreationPage } from '../../features/character';
import { LibraryScene } from '../../features/library';
import { HueMapScene, VietnamMapScene } from '../../features/maps';
import { PassportPage } from '../../features/passport';
import { SchoolScene } from '../../features/school';
import { ClassSelectionPage } from '../../features/grade/ClassSelectionPage';
import { HeritageArenaPage } from '../../features/arena/HeritageArenaPage';
import { TeacherSupervisionPage } from '../../features/teacher/TeacherSupervisionPage';
import { TeacherArenaManagementPage } from '../../features/teacher/TeacherArenaManagementPage';
import {
  AdminAssetLibraryPage,
  AdminModerationCenterPage,
  AdminTournamentsPage,
} from '../../features/admin/pages/AdminV9ManagementPages';
import { SceneErrorBoundary } from '../../components/common/SceneErrorBoundary';
import { HeritageJourneyTransition } from '../../components/transitions/HeritageJourneyTransition';
import {
  AdminAccessCodesPage,
  AdminAccessSettingsPage,
  AdminActivityPage,
  AdminAssetsPage,
  AdminCharactersPage,
  AdminClassesPage,
  AdminDashboardPage,
  AdminEconomyPage,
  AdminEmailCenterPage,
  AdminHeritagesPage,
  AdminMissionsPage,
  AdminReportsPage,
  AdminSecurityPage,
  AdminSettingsPage,
  AdminTeachersPage,
  AdminUsersPage,
} from '../../features/admin';
import {
  AboutPlaceholderPage,
  GuidePlaceholderPage,
} from '../../pages/public/PublicPlaceholderPages';
import { CharacterTestScenePage } from '../../pages/public/CharacterTestScenePage';
import {
  StudentAchievementsPage,
  StudentAssignmentsPage,
  StudentHeritagePage,
  StudentInventoryPage,
  StudentJournalPage,
  StudentMissionPage,
  StudentResultPage,
  StudentSettingsPage,
} from '../../pages/student/StudentPlaceholderPages';
import {
  TeacherAIAssistantPage,
  TeacherAssessmentPage,
  TeacherAssignmentsPage,
  TeacherClassDetailPage,
  TeacherClassesPage,
  TeacherDashboardPage,
  TeacherHeritageEditPage,
  TeacherHeritagesPage,
  TeacherMissionCreatePage,
  TeacherMissionsPage,
  TeacherReportsPage,
  TeacherSettingsPage,
} from '../../pages/teacher/TeacherPlaceholderPages';
import {
  DataErrorPage,
  ForbiddenPage,
  NotFoundPage,
} from '../../pages/errors/ErrorPages';

export function AppRouter() {
  useRouteTracker();

  return (
    <>
      <HeritageJourneyTransition />
      <Routes>
      {/* SC-01: Fullscreen Cinematic Welcome Screen (P00) */}
      <Route
        path={ROUTES.HOME}
        element={
          <SceneErrorBoundary sceneId="SC-01" sceneName="Trang chủ Dấu Chân Di Sản">
            <WelcomeScene />
          </SceneErrorBoundary>
        }
      />

      {/* SC-02A: Dedicated Role Selection Stage -> Role-Locked Auth Pages */}
      <Route
        path={ROUTES.AUTH}
        element={
          <SceneErrorBoundary sceneId="SC-02" sceneName="Chọn vai trò hành trình">
            <RoleSelectionPage />
          </SceneErrorBoundary>
        }
      />
      <Route
        path={ROUTES.WELCOME}
        element={
          <SceneErrorBoundary sceneId="SC-02" sceneName="Chọn vai trò hành trình">
            <RoleSelectionPage />
          </SceneErrorBoundary>
        }
      />
      <Route
        path={ROUTES.AUTH_STUDENT}
        element={
          <SceneErrorBoundary sceneId="SC-03" sceneName="Xác thực tài khoản Học sinh">
            <UnifiedAuthPage mode="standard" lockedRole="student" />
          </SceneErrorBoundary>
        }
      />
      <Route
        path={ROUTES.AUTH_TEACHER}
        element={
          <SceneErrorBoundary sceneId="SC-03" sceneName="Xác thực tài khoản Giáo viên">
            <UnifiedAuthPage mode="standard" lockedRole="teacher" />
          </SceneErrorBoundary>
        }
      />
      <Route path={ROUTES.LOGIN} element={<LoginPage />} />
      <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
      <Route path={ROUTES.AUTH_FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
      <Route path={ROUTES.AUTH_RESET_PASSWORD} element={<ResetPasswordPage />} />
      <Route path={ROUTES.AUTH_ACTIVATE} element={<ActivateAccessPage />} />

      {/* Dedicated Super Admin Login Entry (shared Authentication Service & one-time Owner Setup) */}
      <Route
        path={ROUTES.ADMIN_LOGIN}
        element={
          <SceneErrorBoundary sceneId="ADMIN-AUTH" sceneName="Cổng Quản trị hệ thống">
            <UnifiedAuthPage mode="admin" />
          </SceneErrorBoundary>
        }
      />

      {/* Dedicated 3D Character Test Scene (Three.js GLB Studio) */}
      <Route
        path={ROUTES.CHARACTER_TEST}
        element={
          <SceneErrorBoundary sceneId="CHAR-3D-TEST" sceneName="Phòng Kiểm thử Nhân vật 3D">
            <CharacterTestScenePage />
          </SceneErrorBoundary>
        }
      />

      {/* A. PUBLIC INFO ROUTES (P04–P05) + Technical Error Routes */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.ABOUT} element={<AboutPlaceholderPage />} />
        <Route path={ROUTES.GUIDE} element={<GuidePlaceholderPage />} />
        <Route path={ROUTES.ERROR_FORBIDDEN} element={<ForbiddenPage />} />
        <Route path={ROUTES.ERROR_DATA} element={<DataErrorPage />} />
        <Route path={ROUTES.ERROR_NOT_FOUND} element={<NotFoundPage />} />
      </Route>

      {/* B0. STUDENT CHARACTER CREATION STUDIO — FULLSCREEN (SC-04) */}
      <Route
        path={ROUTES.STUDENT_CHARACTER}
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-04" sceneName="Phòng tạo nhân vật">
                  <CharacterCreationPage />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />

      {/* B0A. STUDENT CLASS SELECTION (V9.0 §11) */}
      <Route
        path={ROUTES.STUDENT_SELECT_CLASS}
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-04B" sceneName="Chọn lớp học">
                  <ClassSelectionPage />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />

      {/* B0B. STUDENT FPT SCHOOL HUẾ 2.5D SCENE — FULLSCREEN (SC-05..SC-08) */}
      <Route
        path={ROUTES.STUDENT_SCHOOL}
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-05" sceneName="FPT School Huế">
                  <SchoolScene />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />

      {/* B0C. STUDENT LIBRARY 2.5D SCENE — FULLSCREEN (SC-09..SC-10) */}
      <Route
        path={ROUTES.STUDENT_LIBRARY}
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-09" sceneName="Thư viện FPT School Huế">
                  <LibraryScene />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />

      {/* B0E. HERITAGE ARENA — ĐẤU TRƯỜNG TRÍ TUỆ (V9.0 §18) */}
      <Route
        path={ROUTES.STUDENT_ARENA}
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-ARENA" sceneName="Đấu trường Trí tuệ">
                  <HeritageArenaPage />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />

      {/* B0D. STUDENT VIETNAM MAP — FULLSCREEN CARTOGRAPHIC SCENE (SC-12) */}
      <Route
        path={ROUTES.STUDENT_WORLD_MAP}
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-12" sceneName="Bản đồ Việt Nam">
                  <VietnamMapScene />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />

      {/* B0E. STUDENT HUE EXPLORATION MAP — FULLSCREEN CARTOGRAPHIC SCENE (SC-13..SC-15) */}
      <Route
        path={ROUTES.STUDENT_MAP_HUE}
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-13" sceneName="Bản đồ Di sản Huế">
                  <HueMapScene />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />

      {/* B1. STUDENT ROUTES — HUB LAYOUT (S09–S14) */}
      <Route
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <StudentLayout />
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      >
        <Route path={ROUTES.STUDENT_INVENTORY} element={<StudentInventoryPage />} />
        <Route
          path={ROUTES.STUDENT_PASSPORT}
          element={
            <SceneErrorBoundary sceneId="SC-11" sceneName="Hộ chiếu Di sản">
              <PassportPage />
            </SceneErrorBoundary>
          }
        />
        <Route path={ROUTES.STUDENT_JOURNAL} element={<StudentJournalPage />} />
        <Route path={ROUTES.STUDENT_ASSIGNMENTS} element={<StudentAssignmentsPage />} />
        <Route path={ROUTES.STUDENT_ACHIEVEMENTS} element={<StudentAchievementsPage />} />
        <Route path={ROUTES.STUDENT_SETTINGS} element={<StudentSettingsPage />} />
      </Route>

      {/* B0F. STUDENT HERITAGE STATION SHELL & ISOLATED PHASE 09 SANDBOX — FULLSCREEN (S06) */}
      <Route
        path={ROUTES.STUDENT_HERITAGE}
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-16" sceneName="Không gian Trạm Di sản Huế">
                  <StudentHeritagePage />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/heritage/:id/:sceneId"
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <SceneErrorBoundary sceneId="SC-16B" sceneName="Phân cảnh Trạm Di sản Huế">
                  <StudentHeritagePage />
                </SceneErrorBoundary>
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      />

      {/* B2. STUDENT ROUTES — FUTURE MISSION / RESULT SLOTS (S07–S08) */}
      <Route
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.STUDENT]}>
                <GameLayout />
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      >
        <Route path={ROUTES.STUDENT_MISSION} element={<StudentMissionPage />} />
        <Route path={ROUTES.STUDENT_RESULT} element={<StudentResultPage />} />
      </Route>

      {/* C. TEACHER ROUTES — PROFESSIONAL LMS LAYOUT (T01–T12) */}
      <Route
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.TEACHER]}>
                <TeacherLayout />
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      >
        <Route path={ROUTES.TEACHER_DASHBOARD} element={<TeacherDashboardPage />} />
        <Route path={ROUTES.TEACHER_CLASSES} element={<TeacherClassesPage />} />
        <Route path={ROUTES.TEACHER_CLASS_DETAIL} element={<TeacherClassDetailPage />} />
        <Route path={ROUTES.TEACHER_HERITAGES} element={<TeacherHeritagesPage />} />
        <Route path={ROUTES.TEACHER_HERITAGE_EDIT} element={<TeacherHeritageEditPage />} />
        <Route path={ROUTES.TEACHER_MISSIONS} element={<TeacherMissionsPage />} />
        <Route path={ROUTES.TEACHER_MISSION_CREATE} element={<TeacherMissionCreatePage />} />
        <Route path={ROUTES.TEACHER_ASSIGNMENTS} element={<TeacherAssignmentsPage />} />
        <Route path={ROUTES.TEACHER_ASSESSMENT} element={<TeacherAssessmentPage />} />
        <Route path={ROUTES.TEACHER_SUPERVISION} element={<TeacherSupervisionPage />} />
        <Route path={ROUTES.TEACHER_ARENA} element={<TeacherArenaManagementPage />} />
        <Route path={ROUTES.TEACHER_REPORTS} element={<TeacherReportsPage />} />
        <Route path={ROUTES.TEACHER_AI_ASSISTANT} element={<TeacherAIAssistantPage />} />
        <Route path={ROUTES.TEACHER_SETTINGS} element={<TeacherSettingsPage />} />
      </Route>

      {/* D. SUPER ADMIN PORTAL ROUTES — STRICT RBAC (A01–A11) */}
      <Route
        element={
          <ProtectedRoute>
            <AccountStatusGuard>
              <RoleGuard allowedRoles={[UserRole.SUPER_ADMIN]}>
                <AdminLayout />
              </RoleGuard>
            </AccountStatusGuard>
          </ProtectedRoute>
        }
      >
        <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
        <Route path={ROUTES.ADMIN_USERS} element={<AdminUsersPage />} />
        <Route path={ROUTES.ADMIN_ACCESS_CODES} element={<AdminAccessCodesPage />} />
        <Route path={ROUTES.ADMIN_ACCESS_SETTINGS} element={<AdminAccessSettingsPage />} />
        <Route path={ROUTES.ADMIN_EMAIL_SETTINGS} element={<AdminEmailCenterPage />} />
        <Route path={ROUTES.ADMIN_CHARACTERS} element={<AdminCharactersPage />} />
        <Route path={ROUTES.ADMIN_TEACHERS} element={<AdminTeachersPage />} />
        <Route path={ROUTES.ADMIN_CLASSES} element={<AdminClassesPage />} />
        <Route path={ROUTES.ADMIN_ACTIVITY} element={<AdminActivityPage />} />
        <Route path={ROUTES.ADMIN_HERITAGES} element={<AdminHeritagesPage />} />
        <Route path={ROUTES.ADMIN_MISSIONS} element={<AdminMissionsPage />} />
        <Route path={ROUTES.ADMIN_ASSETS} element={<AdminAssetLibraryPage />} />
        <Route path={ROUTES.ADMIN_MODERATION} element={<AdminModerationCenterPage />} />
        <Route path={ROUTES.ADMIN_TOURNAMENTS} element={<AdminTournamentsPage />} />
        <Route path={ROUTES.ADMIN_REPORTS} element={<AdminReportsPage />} />
        <Route path={ROUTES.ADMIN_ECONOMY} element={<AdminEconomyPage />} />
        <Route path={ROUTES.ADMIN_SETTINGS} element={<AdminSettingsPage />} />
        <Route path={ROUTES.ADMIN_SECURITY} element={<AdminSecurityPage />} />
      </Route>

      {/* Fallback 404 Catch-All */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      </Routes>
    </>
  );
}