import {
  faTachometerAlt,
  faUserGraduate,
  faList,
  faBook,
  faHistory,
  faLayerGroup,
  faUserShield,
  faUsers
} from "@fortawesome/free-solid-svg-icons";

export const adminNav = [
  {
    label: "Dashboard",
    path: "/admin",
    icon: faTachometerAlt,
    permission: "VIEW_DASHBOARD",
  },
  {
    label: "Courses",
    path: "/admin/courses",
    icon: faBook,
    permission: "MANAGE_COURSES",
  },

  {
    label: "Candidates",
    path: "/admin/candidates",
    icon: faUserGraduate,
    permission: "MANAGE_CANDIDATES",
  },
  {
    label: "Exams",
    path: "/admin/exams",
    icon: faList,
    permission: "MANAGE_EXAMS",
  },
  {
    label: "Rooms",
    path: "/admin/rooms",
    icon: faLayerGroup,
    permission: "MANAGE_ROOMS",
  },
  {
    label: "Proctors",
    path: "/admin/proctors",
    icon: faUserShield,
    permission: "MANAGE_PROCTORS",
  },
  {
    label: "Audit Logs",
    path: "/admin/audit-logs",
    icon: faHistory,
    permission: "VIEW_AUDIT_LOGS",
  },
  {
    label: "Customize",
    path: "/admin/customize",
    icon: faLayerGroup,
    permission: "MANAGE_CUSTOMIZATION",
  },

];

export const proctorNav = [
  {
    label: "Dashboard",
    path: "/proctor",
    icon: faTachometerAlt,
    permission: "VIEW_PROCTOR_DASHBOARD",
  },
  {
    label: "Session History",
    path: "/proctor/session-history",
    icon: faHistory,
    permission: "VIEW_PROCTOR_DASHBOARD",
  },
];
export const superUserNav = [
  {
    label: "Dashboard",
    path: "/superuser",
    icon: faTachometerAlt,
    permission: "VIEW_SUPERUSER_DASHBOARD",
  },
  {
    label: "Courses",
    path: "/superuser/courses",
    icon: faBook,
    permission: "MANAGE_COURSES",
  },
  {
    label: "User Management",
    path: "/superuser/users",
    icon: faUsers,
    permission: "MANAGE_USERS",
  },
  {
    label: "Audit Logs",
    path: "/superuser/audit-logs",
    icon: faHistory,
    permission: "VIEW_AUDIT_LOGS",
  },
  {
    label: "Customize",
    path: "/superuser/customize",
    icon: faLayerGroup,
    permission: "MANAGE_CUSTOMIZATION",
  },
];
