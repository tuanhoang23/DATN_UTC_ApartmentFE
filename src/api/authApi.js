import axiosClient from "./axiosClient";

export const login = (userName, password) => {
  return axiosClient.post("/auth/login", {
    username: userName,
    password: password,
  });
};

export const logoutApi = (token) => {
  return axiosClient.post("/auth/logout", {
    token: token,
  });
};