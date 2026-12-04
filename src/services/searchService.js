import api from './api';

export const searchService = {
  async globalSearch(query) {
    const { data } = await api.get('/search', {
      params: { q: query },
    });
    return data;
  },
};
