import axiosClient from "./axiosClient";

/**
 * Service API Yêu cầu kỹ thuật & Phản ánh sự cố
 * Kết nối với MaintenanceRequestController (/v1/maintenance)
 */
export const maintenanceApi = {
  // 1. Cư dân tạo yêu cầu sửa chữa mới
  create: (data) => {
    return axiosClient.post("/v1/maintenance/create", data);
  },

  // 2. Cư dân lấy danh sách yêu cầu của chính mình
  getMyRequests: () => {
    return axiosClient.get("/v1/maintenance/my-requests");
  },

  // 3. Lấy chi tiết một yêu cầu
  getDetail: (id) => {
    return axiosClient.get(`/v1/maintenance/get-detail/${id}`);
  },

  // 4. Cư dân hủy yêu cầu đã gửi
  cancel: (id) => {
    return axiosClient.put(`/v1/maintenance/${id}/cancel`);
  },

  // 5. Admin lấy tất cả yêu cầu
  getAll: () => {
    return axiosClient.get("/v1/maintenance/get-all");
  },

  // 6. Admin đổi trạng thái
  approve: (id) => axiosClient.put(`/v1/maintenance/${id}/approve`),
  reject: (id) => axiosClient.put(`/v1/maintenance/${id}/reject`),
  startProgress: (id) => axiosClient.put(`/v1/maintenance/${id}/start`),
  complete: (id) => axiosClient.put(`/v1/maintenance/${id}/complete`),

  // 7. Admin xóa yêu cầu
  delete: (id) => axiosClient.delete(`/v1/maintenance/${id}`),
};

export default maintenanceApi;
