const API_BASE_URL = "http://localhost:5000/api";
const TOKEN_STORAGE_KEY = "drt_jwt_token";

const apiClient = {
  getToken() {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  },

  setToken(token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  },

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  },

  login(payload) {
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getShelters() {
    return this.request("/shelters");
  },

  getNearestShelters(lat, lng) {
    return this.request(`/shelters/nearest?lat=${lat}&lng=${lng}`);
  },

  getHospitals() {
    return this.request("/hospitals");
  },

  getNearbyHospitals(lat, lng) {
    return this.request(`/hospitals/nearby?lat=${lat}&lng=${lng}`);
  },

  getVolunteers() {
    return this.request("/volunteers");
  },

  getRequests() {
    return this.request("/requests");
  },

  createEmergencyRequest(payload) {
    return this.request("/requests/create", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  generateAiTriage(payload) {
    return this.request("/ai/triage", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
