import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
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
    return Promise.reject(customError);
  }
);

export default api;
