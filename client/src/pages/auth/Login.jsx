// 📁 src/pages/auth/Login.jsx
import React, { useState, useContext, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import storeContext from "../../context/storeContext";
import axiosInstance, { BASE_URL } from "../../config/axiosConfig";
import jwtDecode from "jwt-decode";

const Login = () => {
  const navigate = useNavigate();
  const { setToken } = useContext(storeContext);

  const [loader, setLoader] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  // Redirect if already logged in
  useEffect(() => {
    const token = localStorage.getItem("newsToken");
    if (token) {
      const decoded = jwtDecode(token);
      if (["admin", "author", "user"].includes(decoded?.role)) navigate("/admin/dashboard");
      else navigate("/");
    }
  }, [navigate]);

  const inputHandle = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      return toast.error("All fields are required");
    }

    try {
      setLoader(true);

      const { data } = await axiosInstance.post(`${BASE_URL}/login`, form);

      // Save token
      localStorage.setItem("newsToken", data.token);
      setToken(data.token);

      const decoded = jwtDecode(data.token);
      toast.success(data.message);
      setLoader(false);

      // Role-based redirect
      if (["admin", "author", "user"].includes(decoded.role)) navigate("/admin/dashboard");
      else navigate("/");
    } catch (error) {
      setLoader(false);
      toast.error(error.response?.data?.message || "Login failed");
    }
  };

  const fillDemoAdmin = () => {
    setForm({
      email: "admin@newsdemo.com",
      password: "Demo@12345",
    });
  };

  return (
    <div className="auth-container">
      <Toaster position="bottom-center" />
      <h2>Login</h2>

      <form onSubmit={submit}>
        <input
          type="email"
          name="email"
          placeholder="Email"
          value={form.email}
          onChange={inputHandle}
          required
        />

        <input
          type="password"
          name="password"
          placeholder="Password"
          value={form.password}
          onChange={inputHandle}
          required
        />

        <button disabled={loader}>
          {loader ? "Logging in..." : "Login"}
        </button>
      </form>

      <button
        type="button"
        onClick={fillDemoAdmin}
        disabled={loader}
        style={{ marginTop: 10 }}
      >
        Use demo admin
      </button>

      <p style={{ fontSize: 13, opacity: 0.8 }}>
        Demo admin: admin@newsdemo.com / Demo@12345
      </p>

      <p>
        Don’t have an account? <Link to="/register">Register</Link>
      </p>
    </div>
  );
};

export default Login;
