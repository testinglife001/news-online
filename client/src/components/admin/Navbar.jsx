import React, { useState } from "react";
import { Link } from "react-router-dom";
import jwtDecode from "jwt-decode";
import { Bell, ChevronDown, HelpCircle, LogOut, Menu, Shield } from "lucide-react";

const Navbar = ({ toggleSidebar }) => {
  const [dropdown, setDropdown] = useState(false);
  const token = localStorage.getItem("newsToken");
  let role = "user";

  try {
    role = token ? jwtDecode(token)?.role || "user" : "user";
  } catch {
    role = "user";
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3 md:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={toggleSidebar}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            type="button"
          >
            <Menu size={16} />
          </button>
          <h3 className="text-lg font-semibold text-slate-900">Management Workspace</h3>
        </div>

        <div className="relative flex items-center gap-2">
          <Link
            to="/admin/guidance"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <HelpCircle size={15} />
            Guide
          </Link>
          <button
            className="rounded-lg border border-slate-300 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
            type="button"
            title="Notifications"
          >
            <Bell size={15} />
          </button>
          <button
            onClick={() => setDropdown((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-700 transition hover:bg-slate-50"
            type="button"
          >
            <Shield size={14} />
            {role}
            <ChevronDown size={14} />
          </button>

          {dropdown && (
            <div className="absolute right-0 top-11 w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
              <div className="px-3 py-2 text-xs text-slate-500">Role: {role}</div>
              <button
                onClick={() => {
                  localStorage.removeItem("newsToken");
                  localStorage.removeItem("role");
                  window.location.href = "/login";
                }}
                className="inline-flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
                type="button"
              >
                <LogOut size={14} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
