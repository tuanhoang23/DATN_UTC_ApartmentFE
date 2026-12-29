import axiosClient from "./axiosClient";

export const extraFeeApi = {
  // 1. Lấy danh sách chi phí phát sinh chờ thu của căn hộ trong tháng
  getPending: (apartmentId, month) => {
    return axiosClient.get(`/v1/extra-fees/apartment/${apartmentId}/pending`, {
      params: { month },
    });
  },

  // 2. Lấy tổng số tiền chi phí phát sinh chờ thu
  getPendingTotal: (apartmentId, month) => {
    return axiosClient.get(`/v1/extra-fees/apartment/${apartmentId}/pending-total`, {
      params: { month },
    });
  },

  // 3. Lấy danh sách chi phí phát sinh gắn theo hóa đơn
  getByInvoiceId: (invoiceId) => {
    return axiosClient.get(`/v1/extra-fees/invoice/${invoiceId}`);
  },

  // 4. Ban quản lý tạo mới khoản chi phí phát sinh (Cấp thẻ, đền bù, phạt...)
  create: (data) => {
    return axiosClient.post("/v1/extra-fees", data);
  },

  // 5. Thêm trực tiếp khoản chi phí phát sinh vào hóa đơn đã tồn tại
  addToInvoice: (invoiceId, data) => {
    return axiosClient.post(`/v1/extra-fees/invoice/${invoiceId}`, data);
  },

  // 6. Hủy khoản chi phí phát sinh
  cancel: (id) => {
    return axiosClient.put(`/v1/extra-fees/${id}/cancel`);
  },
};

export default extraFeeApi;
