import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserRound,
  Upload,
  Settings,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { useAuthStore } from "../features/auth/auth.store";

const navigation = [
  {
    label: "Overview",
    items: [
      { name: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    label: "Management",
    items: [
      { name: "Students", path: "/admin/students", icon: GraduationCap },
      { name: "Import Students", path: "/admin/students/import", icon: Upload },
      { name: "Staff", path: "/admin/staff", icon: Users },
    ],
  },
  {
    label: "Administration",
    items: [
      { name: "Settings", path: "/admin/settings", icon: Settings },
      { name: "My Profile", path: "/admin/profile", icon: UserRound },
    ],
  },
];

export default function AdminLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  // Restore desktop sidebar preference.
  useEffect(() => {
    const saved = localStorage.getItem("identity-admin-sidebar");

    if (saved === "collapsed") {
      setSidebarCollapsed(true);
    }
  }, []);

  // Lock background scrolling and support Escape on mobile.
  useEffect(() => {
    if (!mobileSidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileSidebarOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileSidebarOpen]);

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((current) => {
      const next = !current;

      localStorage.setItem(
        "identity-admin-sidebar",
        next ? "collapsed" : "expanded",
      );

      return next;
    });
  };

  const closeMobileSidebar = () => {
    setMobileSidebarOpen(false);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      await logout();
    } finally {
      setLogoutModalOpen(false);
      setIsLoggingOut(false);
      closeMobileSidebar();
      navigate("/admin/login", { replace: true });
    }
  };

  // Collapsed mode applies only to the desktop sidebar.
  const desktopCollapsed = sidebarCollapsed && !mobileSidebarOpen;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Mobile backdrop */}
      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        aria-label="Main navigation"
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-72 max-w-[85vw] flex-col
          border-r border-gray-200 bg-white
          shadow-xl shadow-black/5
          transition-all duration-300 ease-in-out
          lg:shadow-none
          ${desktopCollapsed ? "lg:w-[76px]" : "lg:w-64"}
          ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Sidebar header */}
        {/* Sidebar header */}
        <div
          className={`
    flex h-20 shrink-0 items-center border-b border-gray-100
    ${desktopCollapsed ? "justify-center px-2" : "justify-between px-5"}
  `}
        >
          {!desktopCollapsed && (
            <h1 className="text-xl font-bold tracking-tight text-gray-900">
              IDENTITY
            </h1>
          )}

          {/* Mobile close button */}
          <button
            type="button"
            onClick={closeMobileSidebar}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 active:bg-gray-200 lg:hidden"
          >
            <X size={20} />
          </button>

          {/* Desktop collapse button */}
          {!desktopCollapsed && (
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 lg:block"
            >
              <PanelLeftClose size={18} />
            </button>
          )}
        </div>

        {/* Expand collapsed desktop sidebar */}
        {desktopCollapsed && (
          <button
            type="button"
            onClick={toggleDesktopSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mx-auto mt-4 hidden rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 lg:block"
          >
            <PanelLeftOpen size={19} />
          </button>
        )}

        {/* Navigation */}
        <nav className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-3 py-6">
          {navigation.map((group) => (
            <div key={group.label}>
              {!desktopCollapsed && (
                <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                  {group.label}
                </p>
              )}

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end
                      title={desktopCollapsed ? item.name : undefined}
                      onClick={closeMobileSidebar}
                      className={({ isActive }) =>
                        `
                          flex min-h-11 items-center rounded-xl
                          py-3 text-sm font-medium
                          transition-colors duration-150
                          active:scale-[0.99]
                          ${
                            desktopCollapsed
                              ? "justify-center px-2"
                              : "gap-3 px-3"
                          }
                          ${
                            isActive
                              ? "bg-gray-900 text-white shadow-sm"
                              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                          }
                        `
                      }
                    >
                      <Icon size={19} className="shrink-0" />

                      {!desktopCollapsed && <span>{item.name}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar footer */}
        <div className="shrink-0 border-t border-gray-100 p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            title={desktopCollapsed ? "Sign out" : undefined}
            className={`
              flex min-h-11 w-full items-center rounded-xl
              py-3 text-sm font-medium
              text-gray-600 transition
              hover:bg-red-50 hover:text-red-600
              active:bg-red-100
              ${desktopCollapsed ? "justify-center px-2" : "gap-3 px-3"}
            `}
          >
            <LogOut size={19} />
            {!desktopCollapsed && "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div
        className={`
          min-h-screen transition-[padding] duration-200
          ${sidebarCollapsed ? "lg:pl-[76px]" : "lg:pl-64"}
        `}
      >
        {/* Top header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur sm:h-20 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileSidebarOpen}
              aria-controls="admin-sidebar"
              className="shrink-0 rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 active:bg-gray-200 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">
                College Administration Portal
              </p>
              <p className="hidden text-xs text-gray-500 sm:block">
                Manage your college from one place
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label="Notifications"
              className="rounded-xl border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-50 active:bg-gray-100 sm:p-2.5"
            >
              <Bell size={18} />
            </button>

            <div className="hidden items-center gap-3 border-l border-gray-200 pl-4 sm:flex">
              <div className="flex size-9 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-700">
                {user?.fullName?.charAt(0).toUpperCase() ?? "A"}
              </div>

              <div className="max-w-40">
                <p className="truncate text-sm font-medium text-gray-900">
                  {user?.fullName ?? "Administrator"}
                </p>
                <p className="text-xs text-gray-500">College Admin</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-7 lg:p-8">
          <Outlet />
        </main>
      </div>
      {/* Sign out confirmation modal */}
      {logoutModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-4 backdrop-blur-[2px]"
          onClick={() => {
            if (!isLoggingOut) setLogoutModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <LogOut size={22} />
            </div>

            <h2
              id="logout-modal-title"
              className="mt-5 text-lg font-semibold text-gray-900"
            >
              Sign out?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Are you sure you want to sign out of your Identity admin account?
              You will need to sign in again to access the administration
              portal.
            </p>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => setLogoutModalOpen(false)}
                className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoggingOut ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing out...
                  </>
                ) : (
                  <>
                    <LogOut size={16} />
                    Sign out
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
