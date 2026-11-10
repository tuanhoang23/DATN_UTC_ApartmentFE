import axiosClient from "./axiosClient";

export const residentApi = {
  // Lấy danh sách cư dân (hỗ trợ phân trang, tìm kiếm, lọc)
  getAll: (params = {}) => {
    return axiosClient.get("/v1/resdident/getAll", { params });
  },

  // Lấy chi tiết hồ sơ 1 cư dân
  getById: (id) => {
    return axiosClient.get(`/residents/${id}`);
  },

  // Thêm mới hồ sơ cư dân
  create: (data) => {
    return axiosClient.post("/v1/resdident/add", data);
  },

  // Cập nhật hồ sơ cư dân
  update: (id, data) => {
    return axiosClient.put(`/v1/resdident/update/${id}`, data);
  },

  // Xóa cư dân khỏi hệ thống
  delete: (id) => {
    return axiosClient.delete(`/v1/resdident/${id}`);
  },

  restore: (id) => {
    return axiosClient.put(`/v1/resdident/status/${id}`);
  },

  // Lấy hồ sơ cá nhân của cư dân đang đăng nhập (/v1/resdident/me)
  getMyProfile: () => {
    return axiosClient.get("/v1/resdident/me");
  },

  // Lấy các thành viên trong căn hộ (Backend: /v1/resdident/apartment/members/{apartmentId})
  getMembersByApartmentId: (apartmentId) => {
    return axiosClient.get(`/v1/resdident/apartment/members/${apartmentId}`);
  },
};

export default residentApi;
