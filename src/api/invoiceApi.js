import axiosClient from "./axiosClient";

export const invoiceApi = {
  // 1. Lấy tất cả hóa đơn (API Backend: /v1/invoice/get-invoice)
  getAll: () => {
    return axiosClient.get("/v1/invoice/get-invoice");
  },
  // 2. Lấy hóa đơn theo căn hộ
  getByApartment: (apartmentId) => {
    return axiosClient.get(`/v1/invoice/get-invoice/apartment/${apartmentId}`);
  },
  // 3. Lấy hóa đơn chưa thanh toán
  getUnpaid: () => {
    return axiosClient.get("/v1/invoice/unpaid");
  },
  // 4. Lập hóa đơn mới
  create: (data) => {
    return axiosClient.post("/v1/invoice/create", data);
  },
  // 5. Cập nhật hóa đơn
  update: (id, data) => {
    return axiosClient.put(`/v1/invoice/update/${id}`, data);
  },
  // 6. Lấy mã QR thanh toán VietQR
  getPaymentQr: (invoiceId) => {
    return axiosClient.get(`/v1/invoice/payment-qr/${invoiceId}`);
  },
  // 7. Xác nhận thanh toán
  confirmPayment: (data) => {
    return axiosClient.post("/v1/invoice/confirm", data);
  },
  // 8. Xóa hóa đơn
  delete: (id) => {
    return axiosClient.delete(`/v1/invoice/${id}`);
  },
  // 9. Lấy phí đặt tiện ích theo căn hộ và tháng
  getFacilityFee: (apartmentId, month) => {
    return axiosClient.get(`/v1/invoice/facility-fee/${apartmentId}`, {
      params: { month },
    });
  },
  // 10. Xuất file Excel danh sách hóa đơn
  exportExcel: () => {
    return axiosClient.get("/v1/invoice/export/excel", {
      responseType: "blob",
    });
  },
};

export default invoiceApi;
