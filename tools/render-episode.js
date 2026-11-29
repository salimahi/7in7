// Renders the podcast episode thumbnail (1500x1500 PNG + JPG) and the vertical story versions
// (1080x1920 PNG + 10s MP4 for TikTok / YouTube Shorts / Reels). The episode log (podcast/episodes.json) is updated separately by tools/episode-log.js, after the workflow syncs with main.
// Usage: node tools/render-episode.js <data.json>
// data.json: { episode: 6, month: '2026-11', title, writer, imdbWriter?, cast: [{name, role, imdb}], spotify? ... }
// Prompt photo comes from img/prompts/<month>.jpg. Prints the repo-relative thumbnail path on the last line.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { renderStory } = require('./render-story');

const ROOT = path.join(__dirname, '..');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function dataUri(file, mime) {
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
}

function fill(tpl, vals) {
  // Data URIs are inserted as-is; text values are HTML-escaped.
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (['wordmark', 'logo', 'prompt'].includes(k) ? vals[k] : esc(vals[k])));
}

async function main() {
  const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  if (!/^\d{4}-\d{2}$/.test(data.month)) throw new Error(`Bad month "${data.month}" (expected YYYY-MM)`);

  const promptFile = path.join(ROOT, 'img', 'prompts', `${data.month}.jpg`);
  const hasPrompt = fs.existsSync(promptFile);
  if (!hasPrompt) console.warn(`WARNING: ${promptFile} not found; rendering without the prompt photo.`);
  // 1x1 transparent PNG stands in when the photo is missing.
  const blank = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const vals = {
    scriptTitle: data.title,
    scriptAuthor: `BY ${String(data.writer).toUpperCase()}`,
    episode: `EPISODE ${data.episode}`,
    wordmark: dataUri(path.join(ROOT, '7in7logos', 'Wordmark Black n Gold.svg'), 'image/svg+xml'),
    logo: dataUri(path.join(ROOT, '7in7logos', '7in7 Black n Gold.svg'), 'image/svg+xml'),
    prompt: hasPrompt ? dataUri(promptFile, 'image/jpeg') : blank,
  };

  const outDir = path.join(ROOT, 'img', 'Episode Thumbnails');
  fs.mkdirSync(outDir, { recursive: true });
  const base = path.join(outDir, data.month);

  const tpl = fs.readFileSync(path.join(__dirname, 'episode-thumbnail', 'template.html'), 'utf8');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 1500 }, deviceScaleFactor: 1 });
  await page.setContent(fill(tpl, vals), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const clip = { x: 0, y: 0, width: 1500, height: 1500 };
  await page.screenshot({ path: `${base}.png`, clip });
  await page.screenshot({ path: `${base}.jpg`, clip, type: 'jpeg', quality: 92 });
  await browser.close();

  const storyTpl = fs.readFileSync(path.join(__dirname, 'episode-thumbnail', 'template-story.html'), 'utf8');
  await renderStory(chromium, fill(storyTpl, vals), `${base}-story`);

  console.log(`img/Episode Thumbnails/${data.month}.png`);
}
main().catch((e) => { console.error(e); process.exit(1); });
