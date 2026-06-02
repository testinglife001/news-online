// 📁 src/layouts/AdminLayout.jsx
// 📁 src/layouts/AdminLayout.jsx
import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/admin/Sidebar";
import Navbar from "../components/admin/Navbar";
import "./AdminLayout.css";

const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="admin-container">
      <Sidebar collapsed={collapsed} />

      <div className="admin-main">
        <Navbar toggleSidebar={() => setCollapsed(!collapsed)} />
        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
