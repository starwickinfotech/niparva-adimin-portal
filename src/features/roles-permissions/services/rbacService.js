import api from "../../../lib/axios";

const rbacService = {
  async getRoles() {
    const response = await api.get("/rbac/roles");
    return response.data;
  },

  async getPermissions() {
    const response = await api.get("/rbac/permissions");
    return response.data;
  },

  async getRolePermissions(roleId) {
    const response = await api.get(`/rbac/roles/${roleId}/permissions`);
    return response.data;
  },

  async updateRolePermissions(roleId, permissions) {
    const response = await api.put(
      `/rbac/roles/${roleId}/permissions`,
      { permissions }
    );
    return response.data;
  },

  async createCustomRole(payload) {
    const response = await api.post("/rbac/roles/custom", payload);
    return response.data;
  },

  async getCustomRoles() {
    const response = await api.get("/rbac/roles/custom");
    return response.data;
  },

  async assignRoleToAdmin(payload) {
    const response = await api.post("/rbac/roles/assign", payload);
    return response.data;
  },

  async removeRoleFromAdmin(userId, roleId) {
    const response = await api.delete(
      `/rbac/users/${userId}/roles/${roleId}`
    );
    return response.data;
  },
};

export default rbacService;