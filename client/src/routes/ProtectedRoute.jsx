import { Navigate, useLocation } from "react-router-dom";
import jwtDecode from "jwt-decode";

const isExpired = (decoded) => decoded?.exp && decoded.exp * 1000 < Date.now();

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const location = useLocation();
  const token = localStorage.getItem("newsToken");

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  try {
    const decoded = jwtDecode(token);

    if (isExpired(decoded)) {
      localStorage.removeItem("newsToken");
      localStorage.removeItem("role");
      return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    if (decoded.role) {
      localStorage.setItem("role", decoded.role);
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
      return <Navigate to="/" replace />;
    }

    return children;
  } catch (error) {
    localStorage.removeItem("newsToken");
    localStorage.removeItem("role");
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
};

export default ProtectedRoute;
