import { Router } from 'express';
import {
  analyzePlaylist,
  getHistory,
  getHistoryById,
  updateChapterAssignments,
  deleteHistoryById,
  clearHistory,
} from '../controllers/playlistController.js';
import {
  getPlaylistProgress,
  toggleVideoProgress,
} from '../controllers/progressController.js';
import { protect } from '../middleware/authMiddleware.js';
import { analyzeLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(protect);

router.post('/analyze', analyzeLimiter, analyzePlaylist);
router.get('/history', getHistory);
router.get('/history/:id', getHistoryById);
router.patch('/history/:id/chapters', updateChapterAssignments);
router.delete('/history/:id', deleteHistoryById);
router.delete('/history', clearHistory);

router.get('/:playlistId/progress', getPlaylistProgress);
router.put('/:playlistId/progress/:videoId', toggleVideoProgress);

export default router;
