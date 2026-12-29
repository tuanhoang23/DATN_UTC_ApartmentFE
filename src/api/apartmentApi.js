import axiosClient from "./axiosClient";


export const apartmentApi = {

  getAll: (params = {}) => {
     return axiosClient.get("/v1/apartments", { params });
  },

  getById: (id) => {
    return axiosClient.get(`/v1/apartments/${id}`);
  },

  create: (data) => {
    return axiosClient.post("/v1/apartments", data);
  },

  update: (id, data) => {
    return axiosClient.put(`/v1/apartments/${id}`, data);
  },

  updateStatus: (id, status) => {
    return axiosClient.patch(`/v1/apartments/${id}/status`, JSON.stringify(status), {
      headers: { "Content-Type": "application/json" },
    });
  },

  delete: (id) => {
    return axiosClient.delete(`/v1/apartments/${id}`);
  },

  getFloorByBuildingId: (buildingId) => {
    return axiosClient.get(`/v1/floors/by-building/${buildingId}`);
  },


  addOwner: (apartmentId, data) => {
    return axiosClient.post(`/v1/apartments/${apartmentId}/owner`, data);
  },

  changeOwner: (data) => {
     return axiosClient.put(`/v1/apartments/owner`, data);
  },


  addResidentToApartment: (apartmentId, data) => {
     return axiosClient.post(`/v1/residents/apartments/${apartmentId}`, data);
  },

  getMemberInHousehold: (apartmentId) => {
     return axiosClient.get(`/v1/residents/apartments/${apartmentId}/members`);
  },

  removeResidentFromApartment: (apartmentId, residentId) => {
     return axiosClient.delete(`/v1/residents/apartments/${apartmentId}/members/${residentId}`);
  },

  getMyApartments: () => {
    return axiosClient.get("/v1/apartments/my-apartments");
  },
  getByBuildingId: (buildingId) => {
  return axiosClient.get(`/v1/apartments/by-building/${buildingId}`);
},

};

export default apartmentApi;
