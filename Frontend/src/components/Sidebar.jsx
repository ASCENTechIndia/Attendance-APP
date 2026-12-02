
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSidebar } from "../context/SidebarContext";
import logo from "../../public/assets/images/dhule-logo.png";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const { isSidebarOpen, toggleSidebar } = useSidebar();

  const [expandedMenus, setExpandedMenus] = useState({
  Attendance: [
    "/monthly-attendance-summary",
    "/daily-attendance-summary",
    "/daily-attendance-details",
  ].includes(location.pathname),

  "Bulk Attendance": [
    "/bulk-attendance/sanitary-inspector",
    "/bulk-attendance/supervisor",
    "/bulk-attendance/employee",
  ].includes(location.pathname),

  "Shift Mapping": [
    "/employee-shift-mapping",
  ].includes(location.pathname),
});
 const getNavLinks = () => {
  const allLinks = {
    supervisor: [
      // 1. Attendance Parent
      {
        label: "Attendance",
        icon: "bi-calendar-check",
        children: [
          {
            path: "/monthly-attendance-summary",
            icon: "bi-calendar-check",
            label: "Monthly Attendance",
          },
          {
            path: "/daily-attendance-summary",
            icon: "bi-calendar-day",
            label: "Daily Attendance",
          },
          {
            path: "/daily-attendance-details",
            icon: "bi-calendar-day",
            label: "Daily Attendance Details",
          },
        ],
      },

      // 2. Attendance Report
      {
        path: "/attendance-report",
        icon: "bi-file-earmark-bar-graph",
        label: "Attendance Report",
      },

      // 3. Bulk Attendance Parent
      {
        label: "Bulk Attendance",
        icon: "bi-people",
        children: [
          {
            path: "/bulk-attendance/sanitary-inspector",
            icon: "bi-person-badge",
            label: "Sanitary Inspector",
          },
          {
            path: "/bulk-attendance/supervisor",
            icon: "bi-person-workspace",
            label: "Supervisor",
          },
          {
            path: "/bulk-attendance/employee",
            icon: "bi-person",
            label: "Employee",
          },
        ],
      },

      // 4. Shift Mapping Parent
      {
        label: "Shift Mapping",
        icon: "bi-clock-history",
        children: [
          {
            path: "/employee-shift-mapping",
            icon: "bi-clock",
            label: "Employee Shift",
          },
        ],
      },

      // 5. Employee Transfer
      {
        path: "/employee-transfer",
        icon: "bi-arrow-left-right",
        label: "Employee Transfer",
      },
    ],
  };

  if (user?.designation === "Supervisor") return allLinks.supervisor;
  if (user?.designation === "Sanitary Inspector") return allLinks.sanitary || [];
  if (user?.designation === "Vendor") return allLinks.vendor || [];

  return [];
};

  const navLinks = getNavLinks();

  const handleNavigation = () => {
    if (window.innerWidth < 992) {
      toggleSidebar();
    }
  };

  return (
    <aside
      className="admin-sidebar"
      id="adminSidebar"
      aria-label="Main navigation"
      style={{
        transform: isSidebarOpen ? "translateX(0)" : "translateX(-100%)",
        transition: "transform 0.2s ease",
      }}
    >
      <div className="sidebar-header">
        <img
          src={logo}
          alt="Dhule Municipal Corporation Logo"
          className="m-auto d-lg-block d-none"
        />
      </div>

      <nav className="sidebar-nav mt-lg-0 mt-4">
       {navLinks.map((link) => {
  const hasChildren = Array.isArray(link.children);
  const isExpanded = !!expandedMenus[link.label];

  if (hasChildren) {
    const isChildActive = link.children.some(
      (child) => location.pathname === child.path
    );

    return (
      <div key={link.label} className="sidebar-menu-group">
        <button
          type="button"
          className={`nav-link w-100 border-0 ${
            isChildActive ? "active" : ""
          }`}
          onClick={() =>
            setExpandedMenus((previous) => ({
              ...previous,
              [link.label]: !previous[link.label],
            }))
          }
          aria-expanded={isExpanded}
        >
          <span className="nav-icon">
            <i className={`bi ${link.icon}`} aria-hidden="true"></i>
          </span>

          <span className="nav-text">{link.label}</span>

          <i
            className={`bi ms-auto ${
              isExpanded
                ? "bi-chevron-down"
                : "bi-chevron-right"
            }`}
            aria-hidden="true"
          ></i>
        </button>

        {isExpanded && (
          <div className="sidebar-submenu">
            {link.children.map((child) => (
              <Link
                key={child.path}
                to={child.path}
                className={`nav-link ${
                  location.pathname === child.path ? "active" : ""
                }`}
                aria-current={
                  location.pathname === child.path ? "page" : undefined
                }
                onClick={handleNavigation}
              >
                <span className="nav-icon">
                  <i
                    className={`bi ${child.icon}`}
                    aria-hidden="true"
                  ></i>
                </span>

                <span className="nav-text">{child.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      key={link.path}
      to={link.path}
      className={`nav-link ${
        location.pathname === link.path ? "active" : ""
      }`}
      aria-current={
        location.pathname === link.path ? "page" : undefined
      }
      onClick={handleNavigation}
    >
      <span className="nav-icon">
        <i className={`bi ${link.icon}`} aria-hidden="true"></i>
      </span>

      <span className="nav-text">{link.label}</span>
    </Link>
  );
})}
      </nav>
    </aside>
  );
}
