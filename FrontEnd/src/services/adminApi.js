import axios from "axios";

const ADMIN_API_ROOT = (
  import.meta.env.VITE_ADMIN_API_URL || "http://localhost:5000/api/admin"
).replace(/\/+$/, "");

const getUserId = () =>
  sessionStorage.getItem("userId") || localStorage.getItem("userId") || "";

const createAdminClient = () => {
  const client = axios.create({
    baseURL: ADMIN_API_ROOT,
    headers: {
      "Content-Type": "application/json",
    },
  });

  client.interceptors.request.use((config) => {
    const userId = getUserId();
    const token = localStorage.getItem("token");

    if (userId) {
      config.headers["x-user-id"] = userId;
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  return client;
};

const adminClient = createAdminClient();

const unwrap = (response) => response.data;

export const adminApi = {
  getOverview: async () => {
    const response = await adminClient.get("/overview");
    return unwrap(response);
  },

  getCourses: async () => {
    const response = await adminClient.get("/courses");
    return unwrap(response);
  },

  createCourse: async (payload) => {
    const response = await adminClient.post("/courses", payload);
    return unwrap(response);
  },

  updateCourse: async (id, payload) => {
    const response = await adminClient.put(`/courses/${id}`, payload);
    return unwrap(response);
  },

  deleteCourse: async (id) => {
    const response = await adminClient.delete(`/courses/${id}`);
    return unwrap(response);
  },

  getModules: async (courseId) => {
    const response = await adminClient.get(`/modules/${courseId}`);
    return unwrap(response);
  },

  createModule: async (payload) => {
    const response = await adminClient.post("/modules", payload);
    return unwrap(response);
  },

  updateModule: async (id, payload) => {
    const response = await adminClient.put(`/modules/${id}`, payload);
    return unwrap(response);
  },

  deleteModule: async (id) => {
    const response = await adminClient.delete(`/modules/${id}`);
    return unwrap(response);
  },

  getLessons: async (moduleId) => {
    const response = await adminClient.get(`/lessons/${moduleId}`);
    return unwrap(response);
  },

  createLesson: async (payload) => {
    const response = await adminClient.post("/lessons", payload);
    return unwrap(response);
  },

  updateLesson: async (id, payload) => {
    const response = await adminClient.put(`/lessons/${id}`, payload);
    return unwrap(response);
  },

  deleteLesson: async (id) => {
    const response = await adminClient.delete(`/lessons/${id}`);
    return unwrap(response);
  },

  uploadVideo: async (file) => {
    const formData = new FormData();
    formData.append("video", file);

    const response = await adminClient.post("/upload-video", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return unwrap(response);
  },

  getUsers: async (search = "") => {
    const response = await adminClient.get("/users", {
      params: search ? { search } : {},
    });
    return unwrap(response);
  },

  toggleUserBlock: async (id) => {
    const response = await adminClient.patch(`/users/${id}/block`);
    return unwrap(response);
  },

  deleteUser: async (id) => {
    const response = await adminClient.delete(`/users/${id}`);
    return unwrap(response);
  },

  getEmotionAnalytics: async () => {
    const response = await adminClient.get("/analytics/emotions");
    return unwrap(response);
  },

  getLearningAnalytics: async () => {
    const response = await adminClient.get("/analytics/learning");
    return unwrap(response);
  },

  getInsights: async () => {
    const response = await adminClient.get("/insights");
    return unwrap(response);
  },

  getSettings: async () => {
    const response = await adminClient.get("/settings");
    return unwrap(response);
  },

  updateSettings: async (payload) => {
    const response = await adminClient.patch("/settings", payload);
    return unwrap(response);
  },
};

export default adminApi;
