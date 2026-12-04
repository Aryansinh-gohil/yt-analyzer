import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseVideoNumbering,
  validateYouTubePlaylistUrl,
  formatChapterHeading,
} from '../chapterParser.js';
import {
  computePlaylistProgressMetrics,
  formatDuration,
  getSpeedBreakdown,
} from '../durationCalculator.js';
import { parseYouTubeDuration } from '../youtubeDurationParser.js';
import { resolveApiBaseUrl } from '../../config/env.js';

test('validateYouTubePlaylistUrl validates playlist URLs properly', () => {
  assert.equal(
    validateYouTubePlaylistUrl('https://www.youtube.com/playlist?list=PLxCzCOWd7aiEKtKSIHYusizkESC42dive').valid,
    true
  );
  assert.equal(
    validateYouTubePlaylistUrl('https://www.youtube.com/watch?v=abc123&list=PLxCzCOWd7aiEKtKSIHYusizkESC42dive').valid,
    true
  );
  assert.equal(validateYouTubePlaylistUrl('https://google.com/playlist?list=PL1234567890').valid, false);
  assert.equal(validateYouTubePlaylistUrl('not-a-url').valid, false);
});

test('computePlaylistProgressMetrics computes watched, remaining, and speed breakdowns accurately', () => {
  const chapters = [
    {
      chapterNumber: 1,
      chapterTitle: 'Introduction to Compiler Design',
      videos: [
        { videoId: 'v1', duration: 630 },  // 10:30
        { videoId: 'v2', duration: 1540 }, // 25:40
        { videoId: 'v3', duration: 1100 }, // 18:20
        { videoId: 'v4', duration: 930 },  // 15:30 -> sum = 4200s = 70m
      ],
    },
    {
      chapterNumber: 2,
      chapterTitle: 'Lexical Analysis',
      videos: [
        { videoId: 'v5', duration: 1800 }, // 30m
        { videoId: 'v6', duration: 1200 }, // 20m -> sum = 3000s = 50m
      ],
    },
  ];

  // Mark v1 and v2 watched (2170s watched, 5030s remaining out of 7200s total)
  const completed = new Set(['v1', 'v2']);
  const metrics = computePlaylistProgressMetrics(chapters, completed, 1.5);

  assert.equal(metrics.totalChapters, 2);
  assert.equal(metrics.totalVideos, 6);
  assert.equal(metrics.completedVideos, 2);
  assert.equal(metrics.remainingVideos, 4);
  assert.equal(metrics.totalDuration, 7200);
  assert.equal(metrics.watchedDuration, 2170);
  assert.equal(metrics.remainingDuration, 5030);
  assert.equal(metrics.chapterMetrics[0].status, 'in_progress');
  assert.equal(metrics.chapterMetrics[1].status, 'not_started');

  // 7200s = 120m -> 1x=120m, 1.5x=80m, 2x=60m, 2.5x=48m
  assert.deepEqual(getSpeedBreakdown(7200), {
    1: 7200,
    1.5: 4800,
    2: 3600,
    2.5: 2880,
  });

  assert.equal(formatChapterHeading(1, 'Introduction to Compiler Design'), 'CHAPTER 01 — Introduction to Compiler Design');
  assert.equal(formatChapterHeading(-1, 'Miscellaneous'), 'Miscellaneous');
  assert.equal(formatDuration(4200, { verbose: true }), '1 Hour 10 Minutes');
  assert.equal(parseYouTubeDuration('PT1H10M'), 4200);
  assert.equal(parseVideoNumbering('1.10 - Edge Case').subtopicNumber, 10);
  assert.equal(parseVideoNumbering('Lexical Analysis | 2.10').chapterNumber, 2);
  assert.equal(parseVideoNumbering('Lexical Analysis | 2.10').subtopicNumber, 10);
  assert.equal(parseVideoNumbering('Compiler Design | 3.4 | Code Generation').chapterNumber, 3);
  assert.equal(parseVideoNumbering('Compiler Design | 3.4 | Code Generation').subtopicNumber, 4);
  assert.equal(parseVideoNumbering('General Study Tips').chapterNumber, -1);
  assert.equal(metrics.chapterMetrics[0].averageVideoDuration, 1050);
  assert.equal(Number(metrics.chapterMetrics[0].playlistSharePercent.toFixed(2)), 58.33);
});

test('resolveApiBaseUrl normalizes VITE_API_BASE_URL properly', () => {
  assert.equal(resolveApiBaseUrl('http://localhost:5000/api'), 'http://localhost:5000/api');
  assert.equal(resolveApiBaseUrl('http://localhost:5000/api/'), 'http://localhost:5000/api');
  assert.equal(resolveApiBaseUrl('http://localhost:5000'), 'http://localhost:5000/api');
  assert.equal(resolveApiBaseUrl('https://api.example.com/'), 'https://api.example.com/api');
  assert.equal(resolveApiBaseUrl('/api'), '/api');
  assert.equal(resolveApiBaseUrl(''), '/api');
});
