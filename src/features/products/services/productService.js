import api from "../../../lib/axios";

const productService = {
    getAll: async (params = {}) => {
        const response = await api.get("/products", { params });
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`/products/${id}`);
        return response.data;
    },

    create: async (payload) => {
        const response = await api.post("/products", payload);
        return response.data;
    },

    update: async (id, payload) => {
        const response = await api.put(`/products/${id}`, payload);
        return response.data;
    },

    updateStatus: async (id, status) => {
        const response = await api.patch(`/products/${id}/status`, { status });
        return response.data;
    },

    delete: async (id) => {
        const response = await api.delete(`/products/${id}`);
        return response.data;
    },

    uploadImages: async (id, files, makePrimary = true) => {
        const formData = new FormData();

        files.forEach((file) => {
            formData.append("images", file);
        });

        formData.append("make_primary", String(makePrimary));

        const response = await api.post(`/products/${id}/images`, formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });

        return response.data;
    },

    addVariant: async (productId, payload) => {
        const response = await api.post(
            `/products/${productId}/variants`,
            payload
        );
        return response.data;
    },
};

export default productService;