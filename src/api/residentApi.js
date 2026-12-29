import axiosClient from "./axiosClient";

export const residentApi = {
  // Lấy danh sách cư dân (hỗ trợ phân trang, tìm kiếm, lọc)
  getAll: (params = {}) => {
    return axiosClient.get("/v1/residents", { params });
  },

  // Lấy chi tiết hồ sơ 1 cư dân
  getById: (id) => {
    return axiosClient.get(`/v1/residents/${id}`);
  },

  // Thêm mới hồ sơ cư dân
  create: (data) => {
    return axiosClient.post("/v1/residents", data);
  },

  // Cập nhật hồ sơ cư dân
  update: (id, data) => {
    return axiosClient.put(`/v1/residents/${id}`, data);
  },

  // Xóa cư dân khỏi hệ thống
  delete: (id) => {
    return axiosClient.delete(`/v1/residents/${id}`);
  },

  restore: (id) => {
    return axiosClient.put(`/v1/residents/${id}/status`);
  },

  // Lấy hồ sơ cá nhân của cư dân đang đăng nhập (/v1/residents/me)
  getMyProfile: () => {
    return axiosClient.get("/v1/residents/me");
  },

  // Lấy các thành viên trong căn hộ (Backend: /v1/residents/apartments/{apartmentId}/members)
  getMembersByApartmentId: (apartmentId) => {
    return axiosClient.get(`/v1/residents/apartments/${apartmentId}/members`);
  },
};

export default residentApi;
