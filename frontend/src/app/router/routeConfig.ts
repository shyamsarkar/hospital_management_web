import { createElement, type ComponentType } from "react";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import LocalHospitalOutlinedIcon from "@mui/icons-material/LocalHospitalOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import DevicesOutlinedIcon from "@mui/icons-material/DevicesOutlined";
import SyncOutlinedIcon from "@mui/icons-material/SyncOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import HistoryEduOutlinedIcon from "@mui/icons-material/HistoryEduOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LoginOutlinedIcon from "@mui/icons-material/LoginOutlined";
import type { SvgIconProps } from "@mui/material";
import { PERMISSION_CODES } from "@/lib/permissions";

export interface NavRouteItem {
  path: string;
  label: string;
  shortLabel?: string;
  group: "Overview" | "Organization" | "Operations" | "System";
  icon: ComponentType<SvgIconProps>;
  showInSidebar: boolean;
  /** Exact code from Rails `Authorization::Permissions::CATALOG`, if one exists. */
  requiredPermission?: string;
  /** Whether non-Super-Admin users must select an active hospital first. */
  requireHospital?: boolean;
}

export const APP_ROUTES = {
  root: "/",
  login: "/login",
  dashboard: "/dashboard",
  hospitals: "/hospitals",
  users: "/users",
  rolesPermissions: "/roles-permissions",
  devices: "/devices",
  synchronization: "/synchronization",
  reports: "/reports",
  auditLogs: "/audit-logs",
  settings: "/settings",
} as const;

export const NAV_ITEMS: readonly NavRouteItem[] = [
  {
    path: APP_ROUTES.dashboard,
    label: "Dashboard",
    group: "Overview",
    icon: DashboardOutlinedIcon,
    showInSidebar: true,
  },
  {
    path: APP_ROUTES.hospitals,
    label: "Hospitals",
    group: "Organization",
    icon: LocalHospitalOutlinedIcon,
    showInSidebar: true,
    requiredPermission: PERMISSION_CODES.hospitalsRead,
  },
  {
    path: APP_ROUTES.users,
    label: "Users",
    group: "Organization",
    icon: PeopleOutlineIcon,
    showInSidebar: true,
    requiredPermission: PERMISSION_CODES.usersRead,
    requireHospital: true,
  },
  {
    path: APP_ROUTES.rolesPermissions,
    label: "Roles & Permissions",
    group: "Organization",
    icon: AdminPanelSettingsOutlinedIcon,
    showInSidebar: true,
    // Rails `Authorization::Permissions::CATALOG` has no `roles.*` permission code;
    // do not invent one. Route requires authentication and hospital context for non-Super-Admin.
    requireHospital: true,
  },
  {
    path: APP_ROUTES.devices,
    label: "Devices",
    group: "Operations",
    icon: DevicesOutlinedIcon,
    showInSidebar: true,
    requiredPermission: PERMISSION_CODES.devicesRead,
    requireHospital: true,
  },
  {
    path: APP_ROUTES.synchronization,
    label: "Synchronization",
    group: "Operations",
    icon: SyncOutlinedIcon,
    showInSidebar: true,
    requiredPermission: PERMISSION_CODES.synchronizationRead,
    requireHospital: true,
  },
  {
    path: APP_ROUTES.reports,
    label: "Reports",
    group: "Operations",
    icon: AssessmentOutlinedIcon,
    showInSidebar: true,
    requiredPermission: PERMISSION_CODES.reportsRead,
    requireHospital: true,
  },
  {
    path: APP_ROUTES.auditLogs,
    label: "Audit Logs",
    group: "Operations",
    icon: HistoryEduOutlinedIcon,
    showInSidebar: true,
    requiredPermission: PERMISSION_CODES.auditLogsRead,
    requireHospital: true,
  },
  {
    path: APP_ROUTES.settings,
    label: "Settings",
    group: "System",
    icon: SettingsOutlinedIcon,
    showInSidebar: true,
    requiredPermission: PERMISSION_CODES.settingsRead,
  },
  {
    path: APP_ROUTES.login,
    label: "Sign In",
    group: "System",
    icon: LoginOutlinedIcon,
    showInSidebar: false,
  },
];

export const NAV_GROUPS: readonly NavRouteItem["group"][] = [
  "Overview",
  "Organization",
  "Operations",
  "System",
];

export function renderNavIcon(icon: ComponentType<SvgIconProps>) {
  return createElement(icon, { fontSize: "small" });
}
