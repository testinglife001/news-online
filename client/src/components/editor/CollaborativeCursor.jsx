export default function CollaborativeCursor({ activeUsers }) {
  const usersArray = Array.isArray(activeUsers)
    ? activeUsers
    : Object.entries(activeUsers || {}).map(([userId, userData]) => ({
        userId,
        ...userData,
      }));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <h4 className="mb-2 text-sm font-black text-slate-900">Active Users</h4>
      {usersArray.length === 0 && <p>No active collaborators</p>}

      {usersArray.map((user) => (
        <div key={user.userId} className="mb-1 flex items-center gap-2 text-sm text-slate-700">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: user.color || "#111827" }} />
          <span>{user.name || "User"}</span>
        </div>
      ))}
    </div>
  );
}
