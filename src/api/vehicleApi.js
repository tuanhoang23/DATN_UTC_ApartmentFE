import axiosClient from "./axiosClient";

/**
 * Hàm tiện ích tính đơn giá gửi xe theo quy định ban quản lý
 */
export const calculateVehicleMonthlyFee = (vehicleType) => {
  const type = String(vehicleType || "").toUpperCase();
  switch (type) {
    case "CAR":
      return 1200000;
    case "MOTORBIKE":
      return 100000;
    case "ELECTRIC_BIKE":
    case "BICYCLE":
      return 50000;
    default:
      return 100000;
  }
};

/**
 * Service API Quản lý Phương tiện & Thẻ gửi xe
 * Đồng bộ chuẩn 100% với Backend VehicleController (/v1/vehicle)
 */
export const vehicleApi = {
  // 1. Lấy danh sách toàn bộ xe (Admin - hỗ trợ phân trang, lọc, tìm kiếm)
  getAll: (params = {}) => {
    return axiosClient.get("/v1/vehicle/getAll", { params });
  },

  // 2. Lấy chi tiết phương tiện theo ID
  getById: (id) => {
    return axiosClient.get(`/v1/vehicle/${id}`);
  },

  // 3. Cư dân xem danh sách xe của chính mình
  getMyVehicles: () => {
    return axiosClient.get("/v1/vehicle/my-vehicles");
  },

  // 4. Lấy danh sách xe theo căn hộ
  getByApartmentId: (apartmentId) => {
    return axiosClient.get(`/v1/vehicle/apartment/${apartmentId}`);
  },

  // 5. Cư dân gửi đơn đăng ký xe mới
  register: (data) => {
    return axiosClient.post("/v1/vehicle/register", data);
  },

  // 6. Ban quản lý tạo mới phương tiện cho cư dân
  createByAdmin: (data) => {
    return axiosClient.post("/v1/vehicle/admin-create", data);
  },

  // Alias create() để đồng bộ với chuẩn residentApi & apartmentApi
  create: (data) => {
    return axiosClient.post("/v1/vehicle/admin-create", data);
  },

  // 7. Cập nhật thông tin phương tiện
  update: (id, data) => {
    return axiosClient.put(`/v1/vehicle/update/${id}`, data);
  },

  // 8. Đổi trạng thái phương tiện (ACTIVE, INACTIVE, REJECTED)
  changeStatus: (id, status) => {
    return axiosClient.put(`/v1/vehicle/status/${id}`, null, {
      params: { status },
    });
  },

  // 9. Xóa / Hủy đăng ký phương tiện
  delete: (id) => {
    return axiosClient.delete(`/v1/vehicle/${id}`);
  },

  // 10. Tính tổng phí gửi xe hàng tháng theo căn hộ
  calculateFee: (apartmentId) => {
    return axiosClient.get(`/v1/vehicle/parking-fee/${apartmentId}`);
  },
};

export default vehicleApi;
