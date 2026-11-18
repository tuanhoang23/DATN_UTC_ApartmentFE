import axiosClient from "./axiosClient";

export const dashboardApi = {
  // Lấy toàn bộ số liệu tổng quan hệ thống được tổng hợp từ Backend
  getOverview: () => {
    return axiosClient.get("/v1/dashboard/overview");
  },
};

export default dashboardApi;
