// 📁 src/pages/auth/Register.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import axiosInstance, { BASE_URL } from "../../config/axiosConfig";

const Register = () => {
  const navigate = useNavigate();

  const [loader, setLoader] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
    category: "",
  });

  const inputHandle = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      return toast.error("All required fields must be filled");
    }

    try {
      setLoader(true);

      const { data } = await axiosInstance.post(`${BASE_URL}/register`, form);

      toast.success(data.message);
      setLoader(false);

      navigate("/login");
    } catch (error) {
      setLoader(false);
      if (error.response?.status === 409) {
        toast.error("This email already exists. Use Login, or register with a different email.");
        return;
      }
      toast.error(error.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="auth-container">
      <Toaster position="bottom-center" />
      <h2>Register</h2>

      <form onSubmit={submit}>
        <input
          type="text"
          name="name"
          placeholder="Full Name"
          value={form.name}
          onChange={inputHandle}
          required
        />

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
          placeholder="Password (min 6 chars)"
          value={form.password}
          onChange={inputHandle}
          required
        />

        <select name="role" value={form.role} onChange={inputHandle}>
          <option value="user">User</option>
          <option value="author">Author</option>
          <option value="admin">Admin</option>
        </select>

        <input
          type="text"
          name="category"
          placeholder="Category (optional)"
          value={form.category}
          onChange={inputHandle}
        />

        <button disabled={loader}>
          {loader ? "Registering..." : "Register"}
        </button>
      </form>

      <p>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  );
};

export default Register;
