import test from 'node:test';
import assert from 'node:assert/strict';
import { parseYouTubeDuration } from '../utils/youtubeDurationParser.js';
import {
  parseVideoNumbering,
  groupVideosIntoChapters,
  regroupExistingChapters,
} from '../utils/chapterParser.js';
import {
  calculateRawPlaybackSeconds,
  roundDisplaySeconds,
  getSpeedBreakdown,
  formatDuration,
} from '../utils/durationCalculator.js';

test('parseYouTubeDuration parses ISO 8601 durations accurately', () => {
  assert.equal(parseYouTubeDuration('PT10M30S'), 630);
  assert.equal(parseYouTubeDuration('PT1H10M0S'), 4200);
  assert.equal(parseYouTubeDuration('PT45S'), 45);
  assert.equal(parseYouTubeDuration('PT2H5S'), 7205);
  assert.equal(parseYouTubeDuration('P1DT1H1M1S'), 90061);
  assert.equal(parseYouTubeDuration(''), 0);
  assert.equal(parseYouTubeDuration(null), 0);
});

test('parseVideoNumbering handles 1.0, 1.1, 1.10, 10.1, and unnumbered titles without confusing 1.10 and 1.1', () => {
  const a = parseVideoNumbering('1.1 - Translator, Compiler and Interpreter');
  assert.equal(a.chapterNumber, 1);
  assert.equal(a.subtopicNumber, 1);
  assert.equal(a.subtopicRaw, '1.1');
  assert.equal(a.cleanTitle, 'Translator, Compiler and Interpreter');

  const b = parseVideoNumbering('1.10 - Advanced Parsing Techniques');
  assert.equal(b.chapterNumber, 1);
  assert.equal(b.subtopicNumber, 10);
  assert.equal(b.subtopicRaw, '1.10');
  assert.notEqual(a.subtopicNumber, b.subtopicNumber);

  const c = parseVideoNumbering('10.1: Code Generation');
  assert.equal(c.chapterNumber, 10);
  assert.equal(c.subtopicNumber, 1);

  const d = parseVideoNumbering('Course Overview & Study Tips');
  assert.equal(d.isNumbered, false);
  assert.equal(d.chapterNumber, -1);
});

test('groupVideosIntoChapters groups by integer before decimal, sorts 1.10 after 1.2, preserves duplicate order, and isolates unnumbered', () => {
  const sampleVideos = [
    { videoId: 'v1', title: '1.10 - Subtopic Ten', duration: 300, sequenceNumber: 1 },
    { videoId: 'v2', title: '2.0 - Introduction to Lexical Analysis', duration: 600, sequenceNumber: 2 },
    { videoId: 'v3', title: '1.0 - Introduction to Compiler Design', duration: 630, sequenceNumber: 3 },
    { videoId: 'v4', title: '1.2 - Phases of Compiler', duration: 1100, sequenceNumber: 4 },
    { videoId: 'v5', title: '1.1 - Compiler vs Interpreter (Part A)', duration: 700, sequenceNumber: 5 },
    { videoId: 'v6', title: '1.1 - Compiler vs Interpreter (Part B)', duration: 840, sequenceNumber: 6 },
    { videoId: 'v7', title: 'Bonus Exam Tips', duration: 400, sequenceNumber: 7 },
  ];

  const grouped = groupVideosIntoChapters(sampleVideos);
  assert.equal(grouped.totalChapters, 2);
  assert.equal(grouped.totalVideos, 7);
  assert.equal(grouped.totalDuration, 4570);

  const ch1 = grouped.chapters[0];
  assert.equal(ch1.chapterNumber, 1);
  assert.equal(ch1.chapterTitle, 'Introduction to Compiler Design');
  assert.deepEqual(
    ch1.videos.map((v) => v.videoId),
    ['v3', 'v5', 'v6', 'v4', 'v1']
  );

  const ch2 = grouped.chapters[1];
  assert.equal(ch2.chapterNumber, 2);
  assert.equal(ch2.chapterTitle, 'Introduction to Lexical Analysis');

  const unnumbered = grouped.chapters[2];
  assert.equal(unnumbered.chapterNumber, -1);
  assert.equal(unnumbered.videos.length, 1);
});

test('regroupExistingChapters recalculates durations after manual reassignment', () => {
  const initial = groupVideosIntoChapters([
    { videoId: 'v1', title: '1.0 - Intro', duration: 600, sequenceNumber: 1 },
    { videoId: 'v2', title: 'Bonus Video', duration: 300, sequenceNumber: 2 },
  ]);

  initial.chapters[1].videos[0].chapterNumber = 1;
  const updated = regroupExistingChapters(initial.chapters);
  assert.equal(updated.totalChapters, 1);
  assert.equal(updated.chapters[0].videos.length, 2);
  assert.equal(updated.chapters[0].totalDuration, 900);
});

test('durationCalculator avoids intermediate rounding and computes speed breakdowns accurately', () => {
  // 70 minutes = 4200 seconds
  const breakdown = getSpeedBreakdown(4200);
  assert.equal(breakdown[1], 4200);
  assert.equal(breakdown[1.5], 2800); // 46m 40s
  assert.equal(breakdown[2], 2100);   // 35m
  assert.equal(breakdown[2.5], 1680); // 28m

  // Verify no intermediate rounding when summing unrounded playback durations
  const rawSum =
    calculateRawPlaybackSeconds(1, 1.5) +
    calculateRawPlaybackSeconds(1, 1.5) +
    calculateRawPlaybackSeconds(1, 1.5);
  assert.equal(roundDisplaySeconds(rawSum), 2); // 3 / 1.5 = 2, not 3 * round(0.666) = 3

  assert.equal(formatDuration(4200, { includeHoursVerbose: true }), '1 Hour 10 Minutes');
  assert.equal(formatDuration(2800), '46m 40s');
  assert.equal(formatDuration(1540, { compact: true }), '25:40');
});

test('parseVideoNumbering and groupVideosIntoChapters handle trailing X.Y format at the end of titles', () => {
  const trailingVideos = [
    { videoId: 't1', title: 'Advanced Parsing (1.10)', duration: 500, sequenceNumber: 1 },
    { videoId: 't2', title: 'Introduction to Compiler Design 1.0', duration: 600, sequenceNumber: 2 },
    { videoId: 't3', title: 'Phases of Compiler - 1.2', duration: 700, sequenceNumber: 3 },
    { videoId: 't4', title: 'Translator and Interpreter | 1.1', duration: 450, sequenceNumber: 4 },
    { videoId: 't5', title: 'Lexical Analysis Overview | Lec 2.0', duration: 800, sequenceNumber: 5 },
    { videoId: 't6', title: 'Tokens and Lexemes [2.1]', duration: 550, sequenceNumber: 6 },
    { videoId: 't7', title: 'Tooling Setup v2.0', duration: 300, sequenceNumber: 7 },
    { videoId: 't8', title: 'Release Notes 1.2.3', duration: 200, sequenceNumber: 8 },
  ];

  const grouped = groupVideosIntoChapters(trailingVideos);
  assert.equal(grouped.totalChapters, 2);

  const ch1 = grouped.chapters[0];
  assert.equal(ch1.chapterNumber, 1);
  assert.equal(ch1.chapterTitle, 'Introduction to Compiler Design');
  assert.deepEqual(
    ch1.videos.map((v) => v.subtopicRaw),
    ['1.0', '1.1', '1.2', '1.10']
  );

  const ch2 = grouped.chapters[1];
  assert.equal(ch2.chapterNumber, 2);
  assert.equal(ch2.chapterTitle, 'Lexical Analysis Overview');
  assert.deepEqual(
    ch2.videos.map((v) => v.subtopicRaw),
    ['2.0', '2.1']
  );

  const unnumbered = grouped.chapters[2];
  assert.equal(unnumbered.chapterNumber, -1);
  assert.equal(unnumbered.chapterTitle, 'Miscellaneous');
  assert.deepEqual(
    unnumbered.videos.map((v) => v.videoId),
    ['t7', 't8']
  );
});

test('parseVideoNumbering and groupVideosIntoChapters extract X.Y from anywhere and derive chapter names', () => {
  const mixedVideos = [
    { videoId: 'm1', title: 'Compiler Design | 1.2 | Phases of Compiler', duration: 600, sequenceNumber: 1 },
    { videoId: 'm2', title: 'Compiler Design | 1.1 | Translator vs Interpreter', duration: 500, sequenceNumber: 2 },
    { videoId: 'm3', title: 'Chapter 2: Lexical Analysis | Lec 2.1 Tokens', duration: 400, sequenceNumber: 3 },
    { videoId: 'm4', title: 'Regular Expressions (2.2) | GTU Exam Prep', duration: 450, sequenceNumber: 4 },
    { videoId: 'm5', title: 'General Study Strategy & Tips', duration: 300, sequenceNumber: 5 },
  ];

  const grouped = groupVideosIntoChapters(mixedVideos);
  assert.equal(grouped.totalChapters, 2);

  // Chapter 1 had no 1.0 video, so shared segment "Compiler Design" is extracted as chapter name
  assert.equal(grouped.chapters[0].chapterNumber, 1);
  assert.equal(grouped.chapters[0].chapterTitle, 'Compiler Design');
  assert.deepEqual(grouped.chapters[0].videos.map((v) => v.subtopicRaw), ['1.1', '1.2']);

  // Chapter 2 extracts explicit "Chapter 2: Lexical Analysis"
  assert.equal(grouped.chapters[1].chapterNumber, 2);
  assert.equal(grouped.chapters[1].chapterTitle, 'Lexical Analysis');
  assert.deepEqual(grouped.chapters[1].videos.map((v) => v.subtopicRaw), ['2.1', '2.2']);

  // Video without X.Y goes into Miscellaneous
  assert.equal(grouped.chapters[2].chapterNumber, -1);
  assert.equal(grouped.chapters[2].chapterTitle, 'Miscellaneous');
  assert.deepEqual(grouped.chapters[2].videos.map((v) => v.videoId), ['m5']);
});
