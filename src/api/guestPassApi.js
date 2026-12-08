import axiosClient from "./axiosClient";

export const guestPassApi = {
  // 1. Cư dân đăng ký khách đến thăm
  create: (data) => {
    return axiosClient.post("/v1/visitor-registrations/create", data);
  },

  // 2. Cư dân lấy danh sách khách đã đăng ký của căn hộ mình
  getMyRegistrations: () => {
    return axiosClient.get("/v1/visitor-registrations/my-registrations");
  },

  // 3. Admin / Bảo vệ lấy toàn bộ danh sách khách
  getAll: () => {
    return axiosClient.get("/v1/visitor-registrations/get-all");
  },

  // 4. Admin / Bảo vệ lấy danh sách khách trong ngày hôm nay
  getToday: () => {
    return axiosClient.get("/v1/visitor-registrations/today");
  },

  // 5. Lấy chi tiết đăng ký theo ID
  getById: (id) => {
    return axiosClient.get(`/v1/visitor-registrations/get/${id}`);
  },

  // 6. Tra cứu thông tin vé qua mã vào cửa (Access Code)
  getByAccessCode: (accessCode) => {
    return axiosClient.get(`/v1/visitor-registrations/by-code/${encodeURIComponent(accessCode)}`);
  },

  // 7. Lấy ảnh mã QR (Base64)
  getQrCode: (id) => {
    return axiosClient.get(`/v1/visitor-registrations/qr/${id}`);
  },

  // 8. Bảo vệ xác nhận check-in (Quét QR hoặc nhập mã)
  checkIn: (accessCode) => {
    return axiosClient.post(`/v1/visitor-registrations/check-in/${encodeURIComponent(accessCode)}`);
  },

  // 9. Bảo vệ xác nhận check-out (Khách rời đi)
  checkOut: (accessCode) => {
    return axiosClient.post(`/v1/visitor-registrations/check-out/${encodeURIComponent(accessCode)}`);
  },

  // 10. Cư dân hủy đăng ký vé
  cancel: (id) => {
    return axiosClient.put(`/v1/visitor-registrations/cancel/${id}`);
  },

  // 11. Xóa bản ghi (Admin)
  delete: (id) => {
    return axiosClient.delete(`/v1/visitor-registrations/delete/${id}`);
  },

  // 12. Lấy danh sách khách quen từng đến căn hộ
  getMyVisitors: () => {
    return axiosClient.get("/v1/visitor-registrations/my-visitors");
  },
};

export default guestPassApi;
