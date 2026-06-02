// 3️⃣ DashboardHome.jsx
import React from "react";

export default function DashboardHome() {
  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-indigo-600 text-white p-6 rounded shadow hover:bg-indigo-700 transition">
          <h2 className="text-xl font-semibold">Categories</h2>
          <p className="mt-2">Manage all categories</p>
        </div>

        <div className="bg-green-600 text-white p-6 rounded shadow hover:bg-green-700 transition">
          <h2 className="text-xl font-semibold">Subcategories</h2>
          <p className="mt-2">Manage all subcategories</p>
        </div>

        <div className="bg-yellow-400 text-white p-6 rounded shadow hover:bg-yellow-500 transition">
          <h2 className="text-xl font-semibold">Tags</h2>
          <p className="mt-2">Manage all tags</p>
        </div>

        <div className="bg-red-600 text-white p-6 rounded shadow hover:bg-red-700 transition">
          <h2 className="text-xl font-semibold">Reports</h2>
          <p className="mt-2">Review and approve reports</p>
        </div>
      </div>
    </div>
  );
}
