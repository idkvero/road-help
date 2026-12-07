import axios from "axios";

const getApiUrl = () => {
  const configured = import.meta.env.VITE_API_URL;

  if (configured && configured.startsWith("/")) {
    return configured;
  }

  return "/api";
};

const api = axios.create({
  baseURL: getApiUrl(),
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const login = (email, password) =>
  api.post("/auth/login", { email, password });

export const register = (email, password) =>
  api.post("/auth/register", { email, password });

export const fetchRequests = (search = "") =>
  api.get("/requests", { params: search ? { search } : {} });

export const createRequest = (data) => api.post("/requests", data);

export const updateRequest = (id, data) => api.put(`/requests/${id}`, data);

export const deleteRequest = (id) => api.delete(`/requests/${id}`);

export const assignOperator = (id, operatorId) =>
  api.patch(`/requests/${id}/operator`, { operatorId });

export const fetchRequestHistory = (id) =>
  api.get(`/requests/${id}/history`);

export default api;
