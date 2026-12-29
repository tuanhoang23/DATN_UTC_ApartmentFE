import axiosClient from "./axiosClient";

/**
 * Service API Thông báo nội bộ tòa nhà
 * Kết nối với NotificationController (/v1/notifications)
 */
export const notificationApi = {
  // 1. Cư dân lấy danh sách thông báo của mình (GET /v1/notifications)
  getMyNotifications: () => {
    return axiosClient.get("/v1/notifications");
  },

  // 2. Đếm số thông báo chưa đọc
  getUnreadCount: () => {
    return axiosClient.get("/v1/notifications/unread");
  },

  // 3. Đánh dấu đã đọc một thông báo
  markAsRead: (notificationId) => {
    return axiosClient.put(`/v1/notifications/${notificationId}/read`);
  },

  // 4. Đánh dấu tất cả thông báo đã đọc
  markReadAll: () => {
    return axiosClient.put("/v1/notifications/read-all");
  },

  // 5. Xem chi tiết thông báo
  getDetail: (notificationId) => {
    return axiosClient.get(`/v1/notifications/${notificationId}`);
  },

  // 6. Gửi thông báo mới (Admin)
  sendNotification: (data) => {
    return axiosClient.post("/v1/notifications", data);
  },
};

export default notificationApi;
