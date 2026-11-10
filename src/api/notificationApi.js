import axiosClient from "./axiosClient";

/**
 * Service API Thông báo nội bộ tòa nhà
 * Kết nối với NotificationController (/v1/notification)
 */
export const notificationApi = {
  // 1. Cư dân lấy danh sách thông báo của mình (Backend dùng PUT /get-all)
  getMyNotifications: () => {
    return axiosClient.put("/v1/notification/get-all");
  },

  // 2. Đếm số thông báo chưa đọc
  getUnreadCount: () => {
    return axiosClient.get("/v1/notification/unread");
  },

  // 3. Đánh dấu đã đọc một thông báo
  markAsRead: (notificationId) => {
    return axiosClient.put(`/v1/notification/${notificationId}/read`);
  },

  // 4. Đánh dấu tất cả thông báo đã đọc
  markReadAll: () => {
    return axiosClient.put("/v1/notification/read-all");
  },

  // 5. Xem chi tiết thông báo
  getDetail: (notificationId) => {
    return axiosClient.get(`/v1/notification/${notificationId}`);
  },

  // 6. Gửi thông báo mới (Admin)
  sendNotification: (data) => {
    return axiosClient.post("/v1/notification/send-notification", data);
  },
};

export default notificationApi;
