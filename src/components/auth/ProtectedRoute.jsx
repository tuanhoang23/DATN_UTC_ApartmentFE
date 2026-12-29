import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getAuthUser, normalizeRole } from "../../utils/auth";
import { toast } from "react-toastify";

/**
 * ProtectedRoute: Chặn người dùng chưa đăng nhập hoặc không đủ quyền
 * @param {Array<string>} allowedRoles - Danh sách role được phép truy cập, ví dụ: ['ADMIN'] hoặc ['RESIDENT']
 */
export default function ProtectedRoute({ allowedRoles = [] }) {
  const location = useLocation();
  const user = getAuthUser();

  // 1. Chưa đăng nhập hoặc token đã hết hạn
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Kiểm tra phân quyền role (Role-based authorization)
  if (allowedRoles.length > 0) {
    const userRole = normalizeRole(user.role);
    const hasPermission = allowedRoles.some(
      (role) => normalizeRole(role) === userRole
    );

    if (!hasPermission) {
      toast.warning("Bạn không có quyền truy cập vào trang này!");
      if (userRole === "ADMIN") {
        return <Navigate to="/admin" replace />;
      } else if (userRole === "RESIDENT") {
        return <Navigate to="/resident" replace />;
      } else if (userRole === "SECURITY") {
        return <Navigate to="/security" replace />;
      }
      return <Navigate to="/login" replace />;
    }
  }
  // đổi mk lần đầu 
  const mustChangePassword = localStorage.getItem("mustChangePassword") === "true";
  if (mustChangePassword && !location.pathname.endsWith("/profile")) {
    if (userRole === "RESIDENT") {
      return <Navigate to="/resident/profile" replace />;
    }
    if (userRole === "SECURITY") {
      return <Navigate to="/security/profile" replace />;
    }
  }

  return <Outlet />;
}
