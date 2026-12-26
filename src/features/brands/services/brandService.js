import api from "../../../lib/axios";

const brandService = {
  getAll: async (params = {}) => {
    const response = await api.get("/brands", { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/brands/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post("/brands", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/brands/${id}`, data);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.patch(`/brands/${id}/status`, {
      status,
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/brands/${id}`);
    return response.data;
  },
};

export default brandService;