import axiosClient from "./axiosClient";

export const userApi = {
  // Lấy danh sách tất cả người dùng
  getAll: (params = {}) => {
    return axiosClient.get("/v1/users", { params });
  },

  // Lấy chi tiết 1 người dùng theo ID
  getById: (id) => {
    return axiosClient.get(`/v1/users/${id}`);
  },

  // Thêm mới người dùng
  create: (data) => {
    return axiosClient.post("/v1/users", data);
  },

  // Cập nhật thông tin người dùng
  update: (id, data) => {
    return axiosClient.put(`/v1/users/${id}`, data);
  },

  // Lấy hồ sơ tài khoản đang đăng nhập (mọi vai trò)
  getMyProfile: () => {
    return axiosClient.get("/v1/users/profile");
  },

  // Đổi mật khẩu
  updatePassword: (data) => {
    return axiosClient.put("/v1/users/password", data);
  },

  // Xóa người dùng theo ID
  delete: (id) => {
    return axiosClient.delete(`/v1/users/${id}`);
  },
};

export default userApi;
