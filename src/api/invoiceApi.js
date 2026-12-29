import axiosClient from "./axiosClient";

export const invoiceApi = {
  // 1. Lấy tất cả hóa đơn (API Backend: GET /v1/invoices)
  getAll: () => {
    return axiosClient.get("/v1/invoices");
  },
  // 2. Lấy hóa đơn theo căn hộ
  getByApartment: (apartmentId) => {
    return axiosClient.get(`/v1/invoices/apartment/${apartmentId}`);
  },
  // 3. Lấy hóa đơn chưa thanh toán
  getUnpaid: () => {
    return axiosClient.get("/v1/invoices/unpaid");
  },
  // 4. Lập hóa đơn mới
  create: (data) => {
    return axiosClient.post("/v1/invoices", data);
  },
  // 5. Cập nhật hóa đơn
  update: (id, data) => {
    return axiosClient.put(`/v1/invoices/${id}`, data);
  },
  // 6. Lấy mã QR thanh toán VietQR
  getPaymentQr: (invoiceId) => {
    return axiosClient.get(`/v1/invoices/${invoiceId}/payment-qr`);
  },
  // 7. Xác nhận thanh toán
  confirmPayment: (data) => {
    return axiosClient.post("/v1/invoices/confirm", data);
  },
  // 8. Xóa hóa đơn
  delete: (id) => {
    return axiosClient.delete(`/v1/invoices/${id}`);
  },
  // 9. Lấy phí đặt tiện ích theo căn hộ và tháng
  getFacilityFee: (apartmentId, month) => {
    return axiosClient.get(`/v1/invoices/facility-fee/${apartmentId}`, {
      params: { month },
    });
  },
  // 10. Xuất file Excel danh sách hóa đơn
  exportExcel: () => {
    return axiosClient.get("/v1/invoices/export/excel", {
      responseType: "blob",
    });
  },
  // 11. Lập hóa đơn hàng loạt theo tháng / tòa nhà (Backend: POST /v1/invoices/generate-batch)
  generateBatch: (data) => {
    return axiosClient.post("/v1/invoices/generate-batch", data);
  },
  // 12. Quét hóa đơn quá hạn (+100k/ngày) và gửi thông báo sắp đến hạn / quá hạn
  processOverdueReminders: () => {
    return axiosClient.post("/v1/invoices/process-overdue-reminders");
  },
};

export default invoiceApi;
