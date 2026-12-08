import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getAuthUser, normalizeRole } from "../../utils/auth";

/**
 * PublicOnlyRoute: Dành cho trang /login
 * Nếu người dùng ĐÃ ĐĂNG NHẬP rồi thì tự động đá vào Dashboard tương ứng, không cho vào lại /login
 */
export default function PublicOnlyRoute() {
  const user = getAuthUser();

  if (user) {
    const role = normalizeRole(user.role);
    if (role === "ADMIN") {
      return <Navigate to="/admin" replace />;
    } else if (role === "RESIDENT") {
      return <Navigate to="/resident" replace />;
    } else if (role === "SECURITY") {
      return <Navigate to="/security" replace />;
    }
  }

  return <Outlet />;
}
