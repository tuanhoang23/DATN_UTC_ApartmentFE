import axiosClient from "./axiosClient";

export const userApi = {
  // Lấy danh sách tất cả người dùng
  getAll: (params = {}) => {
    return axiosClient.get("/v1/user/get", { params });
  },

  // Lấy chi tiết 1 người dùng theo ID
  getById: (id) => {
    return axiosClient.get(`/v1/user/getOne/${id}`);
  },

  // Thêm mới người dùng
  create: (data) => {
    return axiosClient.post("/v1/user/add", data);
  },

  // Cập nhật thông tin người dùng
  update: (id, data) => {
    return axiosClient.put(`/v1/user/update/${id}`, data);
  },

  // Lấy hồ sơ tài khoản đang đăng nhập (mọi vai trò)
  getMyProfile: () => {
    return axiosClient.get("/v1/user/profile");
  },

  // Đổi mật khẩu
  updatePassword: (data) => {
    return axiosClient.put("/v1/user/update/pwd/", data);
  },

  // Xóa người dùng theo ID
  delete: (id) => {
    return axiosClient.delete(`/v1/user/delete/${id}`);
  },
};

export default userApi;
