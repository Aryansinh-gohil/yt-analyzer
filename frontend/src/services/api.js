import axios from 'axios';
import { API_BASE_URL } from '../config/env';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'Something went wrong. Please try again.';
    const customError = new Error(message);
    customError.status = error?.response?.status;
    customError.code = error?.response?.data?.code;
    customError.data = error?.response?.data;
    return Promise.reject(customError);
  }
);

export default api;
