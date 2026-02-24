import React, { useState, useEffect } from "react";
import SideNav from "../../SideNav/SideNav";
import TopBar from "../../TopBar/TopBar";
import Breadcrumb from "../../Breadcrumb/Breadcrumb";
import { Outlet } from "react-router-dom";
import { useBranding } from "../../../context/BrandingContext";

const MOBILE_BREAKPOINT = 768;

const Layout = ({ navItems, rootPath }) => {
  const { brandName, brandColor } = useBranding();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < MOBILE_BREAKPOINT);

  // Reactively track screen size — fixes stale window.innerWidth reads
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      // Auto-close mobile drawer when resizing to desktop
      if (!mobile) setIsMobileOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleSidebar = () => {
    if (isMobile) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsCollapsed((prev) => !prev);
    }
  };

  const closeMobileSidebar = () => setIsMobileOpen(false);

  // Desktop sidebar width — drives the flex layout (not fixed positioning)
  const desktopSidebarWidth = isCollapsed ? "w-16" : "w-64";

  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden">

      {/* TopBar */}
      <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 z-50 flex-shrink-0 shadow-sm">
        <TopBar onToggleSidebar={toggleSidebar} />
      </header>

      {/* Breadcrumb */}
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 md:px-6 py-2.5 z-40 flex-shrink-0">
        <Breadcrumb rootPath={rootPath} />
      </nav>

      {/* Body: Sidebar + Main */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── MOBILE: fixed drawer overlay ── */}
        {isMobile && (
          <>
            {/* Backdrop */}
            {isMobileOpen && (
              <div
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity duration-300"
                onClick={closeMobileSidebar}
              />
            )}

            {/* Drawer */}
            <aside
              className={`
                fixed top-0 left-0 h-full w-64 z-50
                bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl
                transition-transform duration-300 ease-in-out
                flex flex-col
                ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
              `}
            >
              {/* Mobile drawer header spacer */}
              <div className="h-16 border-b border-slate-100 flex items-center px-4 flex-shrink-0">
                <span className="font-semibold text-slate-800 tracking-widest">
                  {brandName.includes(' ') ? (
                    <>
                      {brandName.split(' ')[0]}<span style={{ color: brandColor }}> {brandName.split(' ').slice(1).join(' ')}</span>
                    </>
                  ) : (
                    brandName
                  )}
                </span>
              </div>
              <div className="overflow-hidden flex-1">
                <SideNav isCollapsed={false} navItems={navItems} onNavClick={closeMobileSidebar} />
              </div>
            </aside>
          </>
        )}

        {/* ── DESKTOP: static sidebar in flex flow ── */}
        {!isMobile && (
          <aside
            className={`
              flex-shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800
              transition-[width] duration-300 ease-in-out overflow-hidden will-change-[width]
              ${desktopSidebarWidth}
            `}
          >
            <SideNav isCollapsed={isCollapsed} navItems={navItems} onNavClick={undefined} />
          </aside>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 overflow-y-auto bg-slate-50 dark:bg-slate-950">
          <div className="p-4 md:p-8">
            <Outlet />
          </div>
        </main>

      </div>
    </div>
  );
};

export default Layout;
