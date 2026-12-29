import { jwtDecode } from "jwt-decode";
import { logoutApi } from "../api/authApi";

export const getStoredToken = () => {
  return localStorage.getItem("token");
};

export const clearAuthSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("mustChangePassword");
};

/**
 * Gọi API logout xuống Backend và sau đó dọn dẹp session phía Frontend
 */
export const doLogout = async () => {
  const token = getStoredToken();
  if (token) {
    try {
      await logoutApi(token);
    } catch (error) {
      console.warn("Backend logout warning:", error);
    }
  }
  clearAuthSession();
};

/**
 * Trả về decoded token nếu hợp lệ, ngược lại trả về null
 */
export const getAuthUser = () => {
  const token = getStoredToken();
  if (!token) return null;

  try {
    const decoded = jwtDecode(token);
    // Kiểm tra hết hạn: exp tính bằng giây
    if (decoded.exp && decoded.exp * 1000 < Date.now()) {
      clearAuthSession();
      return null;
    }
    return decoded;
  } catch (err) {
    clearAuthSession();
    return null;
  }
};

/**
 * Chuẩn hóa role (loại bỏ tiền tố ROLE_ nếu có)
 */
export const normalizeRole = (role) => {
  if (!role) return "";
  return role.startsWith("ROLE_") ? role.replace("ROLE_", "") : role;
};
