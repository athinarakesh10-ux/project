import axios from "axios";

const API_ROOT = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");
const EXPRESS_API_ROOT = (
  import.meta.env.VITE_NODE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const FASTAPI_LEARNING_URL = `${API_ROOT}/learning`;
const EXPRESS_LEARNING_URL = `${EXPRESS_API_ROOT}/learning`;
const EXPRESS_TRACKING_URL = `${EXPRESS_API_ROOT}/tracking`;

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const learningApi = {
  // Content now comes from Express so student lesson IDs match admin-managed Mongo content
  getCourses: async () => {
    const response = await axios.get(`${EXPRESS_LEARNING_URL}/courses`);
    return response.data;
  },

  getModules: async (courseId) => {
    const response = await axios.get(
      `${EXPRESS_LEARNING_URL}/modules/${courseId}`,
    );
    return response.data;
  },

  getLessons: async (moduleId) => {
    const response = await axios.get(
      `${EXPRESS_LEARNING_URL}/lessons/${moduleId}`,
    );
    return response.data;
  },

  // Video detail now comes from Express so lesson/video lookups stay aligned with Mongo lesson IDs
  getVideo: async (lessonId) => {
    const response = await axios.get(
      `${EXPRESS_LEARNING_URL}/videos/${lessonId}`,
    );
    return response.data?.data || response.data;
  },

  // Emotion analysis remains on existing learning service
  analyzeEmotion: async (base64Image) => {
    const response = await axios.post(
      `${FASTAPI_LEARNING_URL}/analyze-emotion`,
      {
        image: base64Image,
      },
    );
    return response.data;
  },

  // Legacy logging endpoint on learning service
  logEmotion: async (userId, lessonId, emotion, focus) => {
    const response = await axios.post(`${FASTAPI_LEARNING_URL}/log-emotion`, {
      user_id: userId,
      lesson_id: lessonId,
      emotion,
      focus,
    });
    return response.data;
  },

  // New secure Express tracking endpoints
  trackEmotion: async (lessonId, emotion, timestamp) => {
    const response = await axios.post(
      `${EXPRESS_TRACKING_URL}/emotion`,
      {
        lessonId,
        emotion,
        timestamp,
      },
      {
        headers: getAuthHeaders(),
      },
    );
    return response.data;
  },

  trackActivity: async (lessonId, watchTime, completed = false) => {
    const response = await axios.post(
      `${EXPRESS_TRACKING_URL}/activity`,
      {
        lessonId,
        watchTime,
        completed,
      },
      {
        headers: getAuthHeaders(),
      },
    );
    return response.data;
  },

  // AI Suggestion now comes from Express so recommendations use Mongo-backed lesson activity/emotion data
  recommendNext: async (lessonId, userId) => {
    const response = await axios.get(
      `${EXPRESS_API_ROOT}/recommended/${userId}`,
      {
        params: lessonId ? { lessonId } : {},
      },
    );
    return response.data;
  },

  // Progress Data now comes from Express so progress stays aligned with Mongo-backed lesson/activity IDs
  getProgress: async (userId) => {
    const response = await axios.get(`${EXPRESS_API_ROOT}/progress/${userId}`);
    return response.data;
  },
};

export const dashboardApi = {
  getUser: async (userId) => {
    const response = await axios.get(`${EXPRESS_API_ROOT}/user/${userId}`);
    return response.data;
  },
  getStats: async (userId) => {
    const response = await axios.get(`${EXPRESS_API_ROOT}/dashboard/${userId}`);
    return response.data;
  },
  getEmotionLogs: async (userId) => {
    const response = await axios.get(
      `${EXPRESS_API_ROOT}/emotion-logs/${userId}`,
    );
    return response.data;
  },
  getCurrentEmotion: async (userId) => {
    const response = await axios.get(
      `${EXPRESS_API_ROOT}/current-emotion/${userId}`,
    );
    return response.data;
  },
  getRecommended: async (userId) => {
    const response = await axios.get(
      `${EXPRESS_API_ROOT}/recommended/${userId}`,
    );
    return response.data;
  },
};
