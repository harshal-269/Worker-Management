import BrandMark from "../BrandMark";
import { ThemeToggle } from "../theme/ThemeProvider";

import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import {
  Menu,
  X,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import NotificationBell from "../../pages/NotificationBell";
import api from "../../api/axios";

export interface DashboardNavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  badge?: number;
}

interface DashboardLayoutProps {
  title: string;
  description: string;
  navItems: DashboardNavItem[];
  basePath: string;
  userName: string;
  roleLabel: string;
  userAvatar?: ReactNode;
  children: ReactNode;
}

export default function DashboardLayout({
  title,
  description,
  navItems,
  basePath,
  userName,
  roleLabel,
  userAvatar,
  children,
}: DashboardLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileMenuOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [mobileMenuOpen]);

  const initials = userName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  // Logout with backend refresh-token revocation
  const logout = async () => {
    try {
      await api.post(
        "/auth/logout",
        {},
        {
          withCredentials: true,
        }
      );
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      ["token", "role", "email", "name"].forEach((key) =>
        sessionStorage.removeItem(key)
      );

      navigate("/login", { replace: true });
    }
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const groups = [
    { title: "Workspace", items: navItems.filter(item => !["profile", "settings"].includes(item.path)) },
    { title: "Account", items: navItems.filter(item => ["profile", "settings"].includes(item.path)) },
  ].filter(group => group.items.length > 0);
  return (
    <div className="lw-workspace lw-redesign lw-studio min-h-screen" data-compact={compact}>
      <a href="#lw-main-content" className="lw-skip-link">Skip to content</a>
      {mobileMenuOpen && <button type="button" aria-label="Close navigation" onClick={closeMobileMenu} className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" />}
      <aside id="lw-dashboard-nav" aria-label="Workspace sidebar" className={`lw-new-sidebar ${mobileMenuOpen ? "lw-mobile-open" : ""}`}>
        <div className="lw-brand-row">
          <NavLink to="/" onClick={closeMobileMenu} className="flex min-w-0 items-center gap-3" aria-label="LocalWorker home">
            <BrandMark size={38} /><span className="lw-nav-label truncate text-xl font-bold tracking-tight">LocalWorker<span className="lw-accent">.</span></span>
          </NavLink>
          <button type="button" onClick={closeMobileMenu} aria-label="Close sidebar" className="shrink-0 lg:hidden"><X size={20}/></button>
        </div>
        <nav aria-label="Dashboard navigation" className="lw-sidebar-navigation flex-1 overflow-y-auto px-3 py-5">
          {groups.map(group => <div key={group.title} className="mb-7">
            <p className="lw-nav-label lw-muted px-3 pb-2 text-xs font-semibold" aria-hidden="true">{group.title}</p>
            {group.items.map(item => <NavLink key={item.path} to={`${basePath}/${item.path}`} end onClick={closeMobileMenu} title={item.label} aria-label={item.label} className={({isActive}) => `lw-nav-link ${isActive ? "lw-nav-active" : ""}`}>
              <item.icon size={19} className="shrink-0"/><span className="lw-nav-label min-w-0 flex-1 truncate">{item.label}</span>{!!item.badge && <span className="lw-nav-label lw-count">{item.badge}</span>}
            </NavLink>)}
          </div>)}
        </nav>
        <div className="lw-sidebar-bottom">
          <div className="lw-sidebar-profile flex items-center gap-3 min-w-0">{userAvatar ?? <span className="lw-avatar">{initials || "U"}</span>}<div className="lw-nav-label min-w-0"><p className="truncate text-sm font-semibold">{userName}</p><p className="lw-muted truncate text-xs">{roleLabel}</p></div></div>
          <button type="button" onClick={logout} title="Sign out" aria-label="Sign out" className="lw-nav-link mt-3 w-full"><LogOut size={19} className="shrink-0"/><span className="lw-nav-label">Sign out</span></button>
        </div>
      </aside>
      <div className="lw-new-main">
        <header className="lw-new-header" aria-label="Workspace header">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Open navigation" aria-controls="lw-dashboard-nav" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)} className="lw-icon-button lg:hidden"><Menu size={20}/></button>
            <button type="button" aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!compact} onClick={() => setCompact(!compact)} className="lw-icon-button hidden lg:flex" title={compact ? "Expand sidebar" : "Collapse sidebar"}>{compact ? <PanelLeftOpen size={19}/> : <PanelLeftClose size={19}/>}</button>
            <span className="lw-muted hidden shrink-0 text-sm sm:inline">{roleLabel} /</span><span className="truncate text-sm font-semibold">{title}</span>
          </div>
          <div className="flex shrink-0 items-center gap-3"><ThemeToggle/><NotificationBell/></div>
        </header>
        <main id="lw-main-content" tabIndex={-1} className="lw-new-content">
          <div className="studio-page-heading"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="lw-muted mt-1 text-sm">{description}</p></div>
          {children}
        </main>
      </div>
    </div>
  );
}
