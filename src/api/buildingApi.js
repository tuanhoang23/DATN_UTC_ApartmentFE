import axiosClient from "./axiosClient";

const buildingApi = {
  // Lấy danh sách toàn bộ tòa nhà
  getAll: () => axiosClient.get("/v1/building/getAll"),

  create: (data) => axiosClient.post("/v1/building/add", data),

  update: (id, data) => axiosClient.put(`/v1/building/update/${id}`, data),

  delete: (id) => axiosClient.delete(`/v1/building/delete/${id}`),

  getFloorsByBuildingId: (buildingId) =>
    axiosClient.get(`/v1/floor/floor/by-building/${buildingId}`),

  getFloor: () => axiosClient.get("v1/floor/getAll"),

  createFloor: (data) => axiosClient.post("/v1/floor/addone", data),

  updateFloor: (id, data) => axiosClient.put(`/v1/floor/update/${id}`, data),


  deleteFloor: (id) => axiosClient.delete(`/v1/floor/delete/${id}`),
};

export default buildingApi;