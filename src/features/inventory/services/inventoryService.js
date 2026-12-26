
import api from "../../../lib/axios";

const inventoryService = {
  async getProducts(params = {}) {
    const response = await api.get("/products", { params });
    return response.data;
  },

  async adjustStock(productId, variantId, payload) {
    const response = await api.patch(
      `/products/${productId}/variants/${variantId}/inventory`,
      payload
    );
    return response.data;
  },

  async getMovementHistory(productId, variantId, params = {}) {
    const response = await api.get(
      `/products/${productId}/variants/${variantId}/inventory/movements`,
      { params }
    );
    return response.data;
  },
};

export default inventoryService;
