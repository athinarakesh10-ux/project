import axios from "axios";

const API_URL = "http://127.0.0.1:8000";

export const signup = (body) => axios.post(`${API_URL}/auth/signup`, body);
export const login = (body) => axios.post(`${API_URL}/login`, body);
export const getUserById = (userId) => axios.get(`${API_URL}/auth/me?user_id=${userId}`);
