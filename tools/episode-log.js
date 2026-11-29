// Upserts one episode into podcast/episodes.json (so the next kit knows the next episode number).
// Usage: node tools/episode-log.js <data.json>
// Kept separate from the renderer so the workflow can run it AFTER pulling main: overlapping runs then never conflict.
const fs = require('fs');
const path = require('path');

const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const logFile = path.join(__dirname, '..', 'podcast', 'episodes.json');
fs.mkdirSync(path.dirname(logFile), { recursive: true });
const log = fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile, 'utf8')) : { episodes: [] };
const entry = {
  number: Number(data.episode),
  cycle: data.month,
  title: data.title,
  writer: data.writer,
  writerImdb: data.imdbWriter || '',
  cast: data.cast || [],
  spotify: data.spotify || '',
  renderedAt: new Date().toISOString(),
};
const i = log.episodes.findIndex((e) => e.number === entry.number);
if (i >= 0) log.episodes[i] = { ...log.episodes[i], ...entry };
else log.episodes.push(entry);
log.episodes.sort((a, b) => a.number - b.number);
fs.writeFileSync(logFile, JSON.stringify(log, null, 2) + '\n');
