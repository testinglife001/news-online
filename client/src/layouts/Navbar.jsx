// 📌 4️⃣ Navbar Component
// 📁 src/components/admin/Navbar.jsx
import React from "react";

const Navbar = ({ toggleSidebar }) => {
  const username = localStorage.getItem("username") || "Admin";

  return (
    <nav className="bg-white shadow px-6 py-4 flex justify-between items-center">
      <button
        onClick={toggleSidebar}
        className="text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded"
      >
        ☰
      </button>
      <div className="flex items-center space-x-4">
        <span className="text-gray-800 font-semibold">Welcome, {username}</span>
        <button className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded">
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
