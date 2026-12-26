
import api from "../lib/axios";

const authService = {
  async login(credentials) {
    const response = await api.post(
      "/auth/login",
      credentials
    );

    const result = response.data.data;

    sessionStorage.setItem(
      "accessToken",
      result.accessToken
    );

    sessionStorage.setItem(
      "refreshToken",
      result.refreshToken
    );

    sessionStorage.setItem(
      "authUser",
      JSON.stringify(result.user)
    );

    return result;
  },

  async getMe() {
    const response = await api.get("/auth/me");
    const user = response.data.data;

    sessionStorage.setItem(
      "authUser",
      JSON.stringify(user)
    );

    return user;
  },

  async logout() {
    const refreshToken =
      sessionStorage.getItem("refreshToken");

    try {
      if (refreshToken) {
        await api.post("/auth/logout", {
          refreshToken,
        });
      }
    } finally {
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("refreshToken");
      sessionStorage.removeItem("authUser");
    }
  },
};

export default authService;
