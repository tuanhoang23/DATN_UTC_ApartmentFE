import axiosClient from "./axiosClient";

export const extraFeeApi = {
  // 1. Lấy danh sách chi phí phát sinh chờ thu của căn hộ trong tháng
  getPending: (apartmentId, month) => {
    return axiosClient.get(`/v1/extra-fee/apartment/${apartmentId}/pending`, {
      params: { month },
    });
  },

  // 2. Lấy tổng số tiền chi phí phát sinh chờ thu
  getPendingTotal: (apartmentId, month) => {
    return axiosClient.get(`/v1/extra-fee/apartment/${apartmentId}/pending-total`, {
      params: { month },
    });
  },

  // 3. Lấy danh sách chi phí phát sinh gắn theo hóa đơn
  getByInvoiceId: (invoiceId) => {
    return axiosClient.get(`/v1/extra-fee/invoice/${invoiceId}`);
  },

  // 4. Ban quản lý tạo mới khoản chi phí phát sinh (Cấp thẻ, đền bù, phạt...)
  create: (data) => {
    return axiosClient.post("/v1/extra-fee/create", data);
  },

  // 5. Hủy khoản chi phí phát sinh
  cancel: (id) => {
    return axiosClient.put(`/v1/extra-fee/cancel/${id}`);
  },
};

export default extraFeeApi;
