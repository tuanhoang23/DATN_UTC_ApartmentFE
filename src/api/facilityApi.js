import axiosClient from "./axiosClient";

/**
 * Service API Tiện ích & Đặt chỗ trực tuyến
 * Đồng bộ với FacilityController (/v1/facilities)
 */
export const facilityApi = {
  // 1. Lấy danh sách tất cả tiện ích chung cư
  getAll: () => {
    return axiosClient.get("/v1/facilities");
  },

  // 2. Chi tiết 1 tiện ích
  getById: (id) => {
    return axiosClient.get(`/v1/facilities/${id}`);
  },

  // 3. Cư dân lấy danh sách đặt chỗ của chính mình
  getMyBookings: () => {
    return axiosClient.get("/v1/facilities/bookings/my-bookings");
  },

  // 4. Cư dân đặt chỗ tiện ích mới
  createBooking: (data) => {
    return axiosClient.post("/v1/facilities/bookings", data);
  },

  // 5. Cư dân hủy đặt chỗ
  cancelBooking: (id) => {
    return axiosClient.put(`/v1/facilities/bookings/${id}/cancel`);
  },

  // 6. Admin lấy toàn bộ danh sách đặt chỗ
  getAllBookings: () => {
    return axiosClient.get("/v1/facilities/bookings");
  },

  // 7. Admin duyệt / từ chối đặt chỗ
  changeBookingStatus: (id, status) => {
    return axiosClient.put(`/v1/facilities/bookings/${id}/status`, null, {
      params: { status },
    });
  },

  // 8. Admin thêm tiện ích mới
  create: (data) => {
    return axiosClient.post("/v1/facilities", data);
  },

  // 9. Admin cập nhật tiện ích
  update: (id, data) => {
    return axiosClient.put(`/v1/facilities/${id}`, data);
  },

  // 10. Admin xóa tiện ích
  delete: (id) => {
    return axiosClient.delete(`/v1/facilities/${id}`);
  },

  // 11. Lấy danh sách các khung giờ đã đặt của tiện ích theo ngày
  getBusySlots: (facilityId, date) => {
    return axiosClient.get("/v1/facilities/bookings/busy-slots", {
      params: { facilityId, date },
    });
  },

  // 12. Admin xóa đơn đặt chỗ
  deleteBooking: (id) => {
    return axiosClient.delete(`/v1/facilities/bookings/${id}`);
  },
};

export default facilityApi;
