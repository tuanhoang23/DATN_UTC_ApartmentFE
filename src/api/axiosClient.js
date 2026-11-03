import axios from "axios";
import { clearAuthSession } from "../utils/auth";
import { toast } from "react-toastify";

const axiosClient = axios.create({
  baseURL: "http://localhost:8080",
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use((config) => {
  const isLoginRequest = config.url === "/auth/login";

  if (isLoginRequest) {
    delete config.headers.Authorization;
  } else {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  console.log("API URL:", config.baseURL + config.url);
  console.log(
    "Có token:",
    Boolean(config.headers.Authorization)
  );

  return config;
});

// Response Interceptor: Tự động bắt lỗi 401 (hết hạn / sai token) & 403 (cấm truy cập)
axiosClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const isLoginRequest = error.config?.url?.includes("/auth/login");

      if (status === 401 && !isLoginRequest) {
        clearAuthSession();
        toast.error("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!");
        if (window.location.pathname !== "/login") {
          setTimeout(() => {
            window.location.href = "/login";
          }, 600);
        }
      } else if (status === 403) {
        toast.error("Bạn không có quyền thực hiện thao tác này!");
      }
    } else {
      toast.error("Không thể kết nối đến máy chủ. Vui lòng thử lại!");
    }

    return Promise.reject(error);
  }
);

export default axiosClient;