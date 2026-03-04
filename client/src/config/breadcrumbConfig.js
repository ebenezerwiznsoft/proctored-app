export const breadcrumbMap = {

  "/admin": { label: "Dashboard", },
  "/admin/courses": { label: "Courses", hideParent: true },
  "/admin/audit-logs": { label: "Audit Logs", hideParent: true },
  "/admin/exams": { label: "Exams", hideParent: true },
  "/admin/exams/:id/questions": { label: "Questions", },
  "/admin/rooms": { label: "Rooms", hideParent: true },
  "/admin/proctors": { label: "Proctors", hideParent: true },
  "/admin/candidates": { label: "Candidates", hideParent: true },
  "/admin/customize": { label: "Customize", hideParent: true },

  "/proctor": { label: "Dashboard", },
  "/proctor/room/:id": { label: "Control Center", hideParent: true },
  "/proctor/session-history": { label: "Session History", hideParent: true },

  "/superuser": { label: "Dashboard", },
  "/superuser/users": { label: "User Management", hideParent: true },
  "/superuser/courses": { label: "Courses", hideParent: true },
  "/superuser/audit-logs": { label: "Audit Logs", hideParent: true },
  "/superuser/customize": { label: "Customize", hideParent: true },

};

/**
 * getBreadcrumbData helper function
 * Used to match both static paths and dynamic patterns like :id
 */
export const getBreadcrumbData = (path) => {
  if (breadcrumbMap[path]) {
    return breadcrumbMap[path];
  }

  const entries = Object.entries(breadcrumbMap);
  for (const [key, value] of entries) {
    if (key.includes(':')) {
      const regex = new RegExp(`^${key.replace(/:[^\s/]+/g, '[^/]+')}$`);
      if (regex.test(path)) {
        return value;
      }
    }
  }

  return null;
};