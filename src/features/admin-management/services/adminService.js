import api from "../../../lib/axios";

const adminService = {
  async getAdmins(params = {}) {
    const response = await api.get("/admins", { params });
    return response.data;
  },

  async getAdminById(id) {
    const response = await api.get(`/admins/${id}`);
    return response.data;
  },

  async createAdmin(payload) {
    const response = await api.post("/admins", payload);
    return response.data;
  },

  async updateAdminStatus(id, status) {
    const response = await api.patch(`/admins/${id}/status`, { status });
    return response.data;
  },
};

export default adminService;