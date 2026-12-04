import api from './api';

export const playlistService = {
  async analyzePlaylist(playlistUrl) {
    const { data } = await api.post('/playlist/analyze', { playlistUrl });
    return data;
  },

  async getHistory({ page = 1, limit = 10, q = '', sort = 'newest' } = {}) {
    const { data } = await api.get('/playlist/history', {
      params: { page, limit, q, sort },
    });
    return data;
  },

  async getHistoryById(id) {
    const { data } = await api.get(`/playlist/history/${id}`);
    return data;
  },

  async updateChapterAssignment(historyId, { videoId, targetChapterNumber, chapterTitle }) {
    const { data } = await api.patch(`/playlist/history/${historyId}/chapters`, {
      videoId,
      targetChapterNumber,
      chapterTitle,
    });
    return data;
  },

  async deleteHistoryById(id) {
    const { data } = await api.delete(`/playlist/history/${id}`);
    return data;
  },

  async clearHistory() {
    const { data } = await api.delete('/playlist/history');
    return data;
  },

  async getPlaylistProgress(playlistId) {
    const { data } = await api.get(`/playlist/${playlistId}/progress`);
    return data;
  },

  async toggleVideoProgress(playlistId, videoId, isCompleted) {
    const { data } = await api.put(
      `/playlist/${playlistId}/progress/${encodeURIComponent(videoId)}`,
      { isCompleted }
    );
    return data;
  },
};
