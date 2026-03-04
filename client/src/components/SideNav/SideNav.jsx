import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSignOutAlt } from "@fortawesome/free-solid-svg-icons";
import { useBranding } from "../../context/BrandingContext";
import { useAuth } from "../../context/AuthContext";

const SideNav = ({ navItems, isCollapsed, onNavClick }) => {
  const { logout } = useAuth();
  const { brandColor } = useBranding();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 hover:scrollbar-thumb-slate-300">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/admin" || item.path === "/proctor" || item.path === "/superuser"}
            onClick={onNavClick}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 
              ${isActive
                ? "shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"}`
            }
            style={({ isActive }) => isActive ? {
              backgroundColor: `${brandColor}15`, // Light version of brandColor
              color: brandColor
            } : {}}
          >
            <FontAwesomeIcon icon={item.icon} className="text-lg w-5 flex-shrink-0" />
            <span
              className={`text-sm font-medium whitespace-nowrap overflow-hidden transition-[opacity,width] duration-200
                ${isCollapsed ? "opacity-0 w-0" : "opacity-100 w-auto delay-150"}`}
            >
              {item.label}
            </span>
          </NavLink>
        ))}
      </div>

      {/* Logout Action at Bottom */}
      <div className="px-3 py-4 border-t border-slate-100 mt-auto">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all duration-200 group"
        >
          <FontAwesomeIcon
            icon={faSignOutAlt}
            className="text-lg w-5 flex-shrink-0 group-hover:scale-110 transition-transform"
          />
          <span
            className={`text-sm font-semibold whitespace-nowrap overflow-hidden transition-[opacity,width] duration-200
              ${isCollapsed ? "opacity-0 w-0" : "opacity-100 w-auto delay-150"}`}
          >
            Logout
          </span>
        </button>
      </div>
    </div>
  );
};

export default SideNav;
