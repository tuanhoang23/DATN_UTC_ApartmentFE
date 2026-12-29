import axiosClient from "./axiosClient";

const buildingApi = {
  // Lấy danh sách toàn bộ tòa nhà
  getAll: () => axiosClient.get("/v1/buildings"),

  create: (data) => axiosClient.post("/v1/buildings", data),

  update: (id, data) => axiosClient.put(`/v1/buildings/${id}`, data),

  delete: (id) => axiosClient.delete(`/v1/buildings/${id}`),

  getFloorsByBuildingId: (buildingId) =>
    axiosClient.get(`/v1/floors/by-building/${buildingId}`),

  getFloor: () => axiosClient.get("/v1/floors"),

  createFloor: (data) => axiosClient.post("/v1/floors", data),

  updateFloor: (id, data) => axiosClient.put(`/v1/floors/${id}`, data),


  deleteFloor: (id) => axiosClient.delete(`/v1/floors/${id}`),
};

export default buildingApi;