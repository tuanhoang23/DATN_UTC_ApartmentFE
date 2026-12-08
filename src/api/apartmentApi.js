import axiosClient from "./axiosClient";


export const apartmentApi = {

  getAll: (params = {}) => {
     return axiosClient.get("/v1/apartment/getAll", { params });
  },

  getById: (id) => {
    return axiosClient.get(`/v1/apartment/getOne/${id}`);
  },

  create: (data) => {
    return axiosClient.post("/v1/apartment/add", data);
  },

  update: (id, data) => {
    return axiosClient.put(`/v1/apartment/update/${id}`, data);
  },

  updateStatus: (id, status) => {
    return axiosClient.patch(`/v1/apartment/${id}/status`, JSON.stringify(status), {
      headers: { "Content-Type": "application/json" },
    });
  },

  delete: (id) => {
    return axiosClient.delete(`/v1/apartment/delete/${id}`);
  },

  getFloorByBuildingId: (buildingId) => {
    return axiosClient.get(`/v1/floor/floor/by-building/${buildingId}`);
  },


  addOwner: (apartmentId, data) => {
    return axiosClient.post(`/v1/apartment/addowner/${apartmentId}`, data);
  },

  changeOwner: (data) => {
     return axiosClient.put(`/v1/apartment/change-owner`, data);
  },


  addResidentToApartment: (apartmentId, data) => {
     return axiosClient.post(`/v1/resdident/apartments/${apartmentId}`, data);
  },

  getMemberInHousehold: (apartmentId) => {
     return axiosClient.get(`/v1/resdident/apartment/members/${apartmentId}`);
  },

  removeResidentFromApartment: (apartmentId, residentId) => {
     return axiosClient.delete(`/v1/resdident/apartments/${apartmentId}/members/${residentId}`);
  },

  getMyApartments: () => {
    return axiosClient.get("/v1/apartment/my-apartments");
  },
  getByBuildingId: (buildingId) => {
  return axiosClient.get(`/v1/apartment/by-building/${buildingId}`);
},

};

export default apartmentApi;
