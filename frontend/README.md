# TempoStudy — YouTube Playlist Study Time Planner

A full-stack MERN + Tailwind CSS application that analyzes educational YouTube playlists, automatically groups videos into chapters based on leading numbering (`1.0`, `1.1`, `1.10`, `2.0`, etc.), calculates study durations across playback speeds (`1x`, `1.5x`, `2x`, `2.5x`), tracks per-video watch completion in MongoDB, and maintains per-user search history and global search.

## Setup

1. **Configure Environment Variables**
   Edit `backend/.env` and set your YouTube Data API v3 key:
   ```env
   YOUTUBE_API_KEY=your_youtube_data_api_v3_key
   ```

2. **Start MongoDB**
   Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017/yt_study_planner` (or update `MONGO_URI` in `backend/.env`).

3. **Run Backend & Frontend**
   In terminal 1 (Backend):
   ```bash
   cd backend
   npm run dev
   ```
   In terminal 2 (Frontend):
   ```bash
   npm run dev
   ```

4. **Run Tests & Build**
   ```bash
   npm test
   cd backend && npm test
   npm run build
   ```
