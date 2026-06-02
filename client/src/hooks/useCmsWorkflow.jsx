import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import jwtDecode from "jwt-decode";

const getUser = () => {
  const token = localStorage.getItem("newsToken");
  try {
    const decoded = token ? jwtDecode(token) : {};
    return {
      id: decoded.id || "local-admin",
      name: decoded.name || decoded.email || "CMS Admin",
      email: decoded.email || "",
      role: decoded.role || "admin",
    };
  } catch {
    return { id: "local-admin", name: "CMS Admin", role: "admin" };
  }
};

const makeNotification = (type, message) => ({
  id: `${Date.now()}-${Math.random()}`,
  type,
  message,
});

export function useCmsWorkflow({ type, configId, onReload, onOpenPreview, getLocalSummary }) {
  const [notifications, setNotifications] = useState([]);
  const [presence, setPresence] = useState([]);
  const [conflict, setConflict] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef(null);
  const user = useMemo(getUser, []);

  const notify = useCallback((message, variant = "info") => {
    const notification = makeNotification(variant, message);
    setNotifications((prev) => [notification, ...prev].slice(0, 4));
    window.setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== notification.id));
    }, 5000);
  }, []);

  const markConflict = useCallback((message, details = {}) => {
    setConflict({ message, details, createdAt: new Date().toISOString() });
    notify(message, "warning");
  }, [notify]);

  useEffect(() => {
    if (!type || !configId) return undefined;
    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    const payload = { type, configId, user };
    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("cms-join", payload);
    });
    socket.on("disconnect", () => setSocketConnected(false));
    socket.on("cms-presence-update", (entries = []) => {
      setPresence(entries.filter((entry) => entry.socketId !== socket.id));
    });

    return () => {
      socket.emit("cms-leave", payload);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [configId, type, user]);

  const othersEditing = presence.filter((entry) => entry.editing);

  const markEditing = useCallback(() => {
    socketRef.current?.emit("cms-editing", { type, configId, editing: true });
  }, [configId, type]);

  const markIdle = useCallback(() => {
    socketRef.current?.emit("cms-editing", { type, configId, editing: false });
  }, [configId, type]);

  return {
    notifications,
    notify,
    presence,
    othersEditing,
    conflict,
    setConflict,
    markConflict,
    socketConnected,
    markEditing,
    markIdle,
    reloadLatest: onReload,
    openUnsavedPreview: onOpenPreview,
    localSummary: getLocalSummary?.() || "",
  };
}

export function CMSWorkflowPanel({
  workflow,
  activity = [],
  previewBasePath,
  title = "CMS Workflow",
}) {
  const tone = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    error: "border-rose-200 bg-rose-50 text-rose-800",
    info: "border-sky-200 bg-sky-50 text-sky-800",
  };

  return (
    <div className="space-y-3">
      {workflow.notifications.map((item) => (
        <div key={item.id} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${tone[item.type] || tone.info}`}>
          {item.message}
        </div>
      ))}

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-slate-950">{title}</h3>
          <span className={`rounded-full px-2 py-1 text-[10px] font-black uppercase ${workflow.socketConnected ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
            {workflow.socketConnected ? "Live" : "Offline"}
          </span>
        </div>
        <div className="mt-3 space-y-2 text-xs text-slate-600">
          {workflow.presence.length ? workflow.presence.map((entry) => (
            <div key={entry.socketId} className="rounded-xl bg-slate-50 px-3 py-2">
              <span className="font-bold text-slate-900">{entry.name}</span>
              <span className="ml-2">{entry.editing ? "editing" : "viewing"}</span>
            </div>
          )) : <p>No other admins currently in this CMS draft.</p>}
          {!!workflow.othersEditing.length && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-semibold text-amber-800">
              Another admin may be editing this draft. Review before saving.
            </p>
          )}
        </div>
      </div>

      {workflow.conflict && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-black">Version conflict detected</p>
          <p className="mt-1">{workflow.conflict.message}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={workflow.reloadLatest} className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white">
              Reload Latest
            </button>
            <button type="button" onClick={workflow.openUnsavedPreview} className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-800">
              Open Unsaved Preview
            </button>
          </div>
          {workflow.localSummary && (
            <pre className="mt-3 max-h-24 overflow-auto rounded-lg bg-white p-2 text-xs text-slate-700">{workflow.localSummary}</pre>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <h3 className="font-bold text-slate-950">Recent CMS Activity</h3>
        <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
          {activity.slice(0, 8).map((log) => (
            <ActivityLogItem key={log._id} log={log} previewBasePath={previewBasePath} />
          ))}
          {!activity.length && <p className="text-sm text-slate-500">No recent CMS activity yet.</p>}
        </div>
      </div>
    </div>
  );
}

function ActivityLogItem({ log, previewBasePath }) {
  const resolvedPreviewBasePath =
    log.configType === "home"
      ? "/admin/cms/preview/home"
      : log.configType === "navigation"
        ? "/admin/cms/preview/navigation"
        : previewBasePath;

  return (
    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
      <p className="font-bold capitalize text-slate-900">{String(log.action || "").replace(/_/g, " ")}</p>
      <p>{log.configType || "cms"} / v{log.after?.version || log.before?.version || "-"}</p>
      <p>{log.actor?.name || log.actor?.email || "System"}</p>
      {resolvedPreviewBasePath && log.configId && (
        <a href={`${resolvedPreviewBasePath}/${log.configId}`} className="mt-2 inline-flex font-bold text-sky-700">
          Preview
        </a>
      )}
    </div>
  );
}
