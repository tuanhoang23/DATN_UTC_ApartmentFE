import axiosClient from "./axiosClient";

export const dashboardApi = {
  // Lấy toàn bộ số liệu tổng quan hệ thống được tổng hợp từ Backend
  getOverview: () => {
    return axiosClient.get("/v1/dashboard/overview");
  },
  // Xuất file Excel báo cáo thống kê tổng hợp theo format chuẩn Apache POI (.xlsx)
  exportExcel: (rows) => {
    return axiosClient.post("/v1/dashboard/export/excel", rows, {
      responseType: "blob",
    });
  },
};

export default dashboardApi;
