import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/app/layout/AppLayout";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PERMISSION_CODES } from "@/lib/permissions";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { HospitalsPage } from "@/pages/HospitalsPage";
import { UsersPage } from "@/pages/UsersPage";
import { RolesPermissionsPage } from "@/pages/RolesPermissionsPage";
import { DevicesPage } from "@/pages/DevicesPage";
import { SynchronizationPage } from "@/pages/SynchronizationPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { AuditLogsPage } from "@/pages/AuditLogsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

export function AppRouteDefinitions() {
  return (
    <Routes>
      <Route path={APP_ROUTES.login} element={<LoginPage />} />

      <Route element={<AppLayout />}>
        <Route path={APP_ROUTES.root} element={<Navigate to={APP_ROUTES.dashboard} replace />} />
        <Route
          path={APP_ROUTES.dashboard}
          element={
            <ProtectedRoute routeLabel="Dashboard">
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={APP_ROUTES.hospitals}
          element={
            <ProtectedRoute
              routeLabel="Hospitals"
              requiredPermission={PERMISSION_CODES.hospitalsRead}
            >
              <HospitalsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={APP_ROUTES.users}
          element={
            <ProtectedRoute
              routeLabel="Users"
              requiredPermission={PERMISSION_CODES.usersRead}
              requireHospital
            >
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={APP_ROUTES.rolesPermissions}
          element={
            <ProtectedRoute routeLabel="Roles & Permissions" requireHospital>
              <RolesPermissionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={APP_ROUTES.devices}
          element={
            <ProtectedRoute
              routeLabel="Devices"
              requiredPermission={PERMISSION_CODES.devicesRead}
              requireHospital
            >
              <DevicesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={APP_ROUTES.synchronization}
          element={
            <ProtectedRoute
              routeLabel="Synchronization"
              requiredPermission={PERMISSION_CODES.synchronizationRead}
              requireHospital
            >
              <SynchronizationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={APP_ROUTES.reports}
          element={
            <ProtectedRoute
              routeLabel="Reports"
              requiredPermission={PERMISSION_CODES.reportsRead}
              requireHospital
            >
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={APP_ROUTES.auditLogs}
          element={
            <ProtectedRoute
              routeLabel="Audit Logs"
              requiredPermission={PERMISSION_CODES.auditLogsRead}
              requireHospital
            >
              <AuditLogsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={APP_ROUTES.settings}
          element={
            <ProtectedRoute
              routeLabel="Settings"
              requiredPermission={PERMISSION_CODES.settingsRead}
            >
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRouteDefinitions />
    </BrowserRouter>
  );
}
