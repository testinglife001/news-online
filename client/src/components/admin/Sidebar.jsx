import React, { useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import jwtDecode from "jwt-decode";
import {
  Bookmark,
  ChartNoAxesCombined,
  FileText,
  FolderTree,
  History,
  Home,
  MessageSquareMore,
  Newspaper,
  Settings,
  Tag,
  Users,
  Search,
  ArrowRightFromLine,
  Activity,
  Radio,
  Image,
  Mail,
  Building2,
  HelpCircle,
  Share2,
  Bot,
  FileSearch,
} from "lucide-react";

const getRole = () => {
  const token = localStorage.getItem("newsToken");
  if (!token) return "guest";
  try {
    return jwtDecode(token)?.role || "guest";
  } catch {
    return "guest";
  }
};

const ROLE_MENU = {
  admin: [
    {
      title: "Overview",
      items: [
        { to: "/admin/dashboard", label: "Dashboard", icon: Home },
        { to: "/admin/guidance", label: "Guidance", icon: HelpCircle },
      ],
    },
    {
      title: "Content",
      items: [
        { to: "/admin/guidance", label: "Guidance", icon: HelpCircle },
        { to: "/admin/reports", label: "Reports", icon: FileText },
        { to: "/admin/news", label: "News", icon: Newspaper },
        { to: "/admin/breaking-news", label: "Breaking News", icon: Radio },
        { to: "/admin/categories", label: "Categories", icon: FolderTree },
        { to: "/admin/subcategories", label: "Subcategories", icon: FolderTree },
        { to: "/admin/tags", label: "Tags", icon: Tag },
        { to: "/admin/media", label: "Media Assets", icon: Image },
        { to: "/admin/social-automation", label: "Social Automation", icon: Share2 },
        { to: "/admin/ai-news-studio", label: "AI News Studio", icon: Bot },
        { to: "/admin/ingestion-review", label: "Ingestion Review", icon: FileSearch },
        { to: "/admin/comments", label: "Comments", icon: MessageSquareMore },
        { to: "/admin/newsletter", label: "Newsletter", icon: Mail },
        { to: "/admin/publisher-profiles", label: "Publisher Profiles", icon: Building2 },
      ],
    },
    {
      title: "System Config",
      items: [
        { to: "/admin/users", label: "Users", icon: Users },
        { to: "/admin/redirects", label: "Redirects", icon: ArrowRightFromLine },
        { to: "/admin/settings", label: "Site Settings", icon: Settings },
        { to: "/admin/navigation", label: "Navigation Config", icon: ChartNoAxesCombined },
        { to: "/admin/home/cms", label: "Homepage Config", icon: ChartNoAxesCombined },
      ],
    },
  ],
  author: [
    {
      title: "Content",
      items: [
        { to: "/admin/reports", label: "Reports", icon: FileText },
        { to: "/admin/news", label: "News", icon: Newspaper },
        { to: "/admin/categories", label: "Categories", icon: FolderTree },
        { to: "/admin/subcategories", label: "Subcategories", icon: FolderTree },
        { to: "/admin/tags", label: "Tags", icon: Tag },
        { to: "/admin/media", label: "Media Assets", icon: Image },
        { to: "/admin/ingestion-review", label: "Ingestion Review", icon: FileSearch },
      ],
    },
  ],
  user: [
    {
      title: "Overview",
      items: [
        { to: "/admin/dashboard", label: "Dashboard", icon: Home },
        { to: "/admin/guidance", label: "Guidance", icon: HelpCircle },
      ],
    },
  ],
};

const linkClass = ({ isActive }) =>
  [
    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all",
    isActive ? "bg-slate-700 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white",
  ].join(" ");

const Sidebar = ({ collapsed }) => {
  const role = getRole();
  const menu = useMemo(() => ROLE_MENU[role] || ROLE_MENU.user, [role]);
  const [openGroup, setOpenGroup] = useState(menu[0]?.title || "Overview");

  return (
    <aside
      className={[
        "shrink-0 border-r border-slate-800 bg-slate-950 text-slate-200 transition-all",
        collapsed ? "w-20" : "w-72",
      ].join(" ")}
    >
      <div className="border-b border-slate-800 px-4 py-5">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">News Control</p>
        <h2 className="mt-2 text-lg font-bold text-white">{collapsed ? "NC" : "Dashboard"}</h2>
        {!collapsed && (
          <p className="mt-1 text-xs text-slate-400">Role: {role.toUpperCase()}</p>
        )}
      </div>

      <nav className="h-[calc(100vh-96px)] overflow-y-auto px-3 py-4">
        {menu.map((group) => (
          <div key={group.title} className="mb-3">
            <button
              type="button"
              onClick={() => setOpenGroup((prev) => (prev === group.title ? "" : group.title))}
              className="w-full rounded-lg px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 transition hover:bg-slate-900"
            >
              {collapsed ? group.title.charAt(0) : group.title}
            </button>

            {!collapsed && openGroup === group.title && (
              <div className="mt-1 space-y-1 pl-2">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink key={`${group.title}-${item.label}`} to={item.to} className={linkClass}>
                      <Icon size={15} />
                      {item.label}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
