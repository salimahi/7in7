// Renders the monthly prompt card: img/prompts/YYYY-MM.jpg (2160x1996, the site/email thumbnail) and .png in
// img/prompts/social/, plus the 1080x1920 story PNG and 10s MP4 (TikTok / Reels / Shorts).
// Usage: node tools/render-prompt.js <data.json>
// data.json: { month:'2026-12', monthLabel:'December 2026', mode:'photo'|'text', type:'Photo',
//   text:'prompt text', photoUrl:'https://...' (photo mode), attribution:'...', windowLabel:'December 7 - 14, 7pm ET' }
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { renderStory } = require('./render-story');

const ROOT = path.join(__dirname, '..');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataUri = (file, mime) => `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
const HTML_KEYS = ['media', 'wordmark', 'logo'];
const fill = (tpl, vals) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (HTML_KEYS.includes(k) ? vals[k] ?? '' : esc(vals[k])));

async function downloadPhoto(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'write7in7-prompt-card/1.0' }, redirect: 'follow' });
  if (!res.ok) throw new Error(`Could not download the photo (${res.status}): ${url}`);
  const type = (res.headers.get('content-type') || '').split(';')[0].trim();
  if (!/^image\/(jpeg|png|webp|gif)$/.test(type)) throw new Error(`Photo URL is not a JPG/PNG/WebP image (got "${type}"): ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 30 * 1024 * 1024) throw new Error('Photo is larger than 30 MB.');
  return `data:${type};base64,${buf.toString('base64')}`;
}

async function main() {
  const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  if (!/^\d{4}-\d{2}$/.test(data.month)) throw new Error(`Bad month "${data.month}" (expected YYYY-MM)`);
  const photo = data.mode === 'photo';
  if (photo && !data.photoUrl) throw new Error('Photo mode needs photoUrl.');

  const media = photo
    ? `<div class="photo"><img src="${await downloadPhoto(data.photoUrl)}" alt=""></div>`
    : `<div class="text"><div>${esc(data.cardText ?? data.text)}</div></div>`;
  const vals = {
    promptType: data.type,
    media,
    attribution: data.attribution || '',
    date: data.monthLabel,
    window: data.windowLabel || '',
    wordmark: dataUri(path.join(ROOT, '7in7logos', 'Wordmark Black n Gold.svg'), 'image/svg+xml'),
    logo: dataUri(path.join(ROOT, '7in7logos', '7in7 Black n Gold.svg'), 'image/svg+xml'),
  };

  const promptsDir = path.join(ROOT, 'img', 'prompts');
  const socialDir = path.join(promptsDir, 'social');
  fs.mkdirSync(socialDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 998 }, deviceScaleFactor: 2 });
  await page.setContent(fill(fs.readFileSync(path.join(__dirname, 'prompt-card', 'template.html'), 'utf8'), vals), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300); // let the fit-to-width script run after fonts load
  const clip = { x: 0, y: 0, width: 1080, height: 998 };
  await page.screenshot({ path: path.join(promptsDir, `${data.month}.jpg`), clip, type: 'jpeg', quality: 92 });
  await page.screenshot({ path: path.join(socialDir, `${data.month}.png`), clip });
  await browser.close();
  console.log(`Wrote img/prompts/${data.month}.jpg and social/${data.month}.png`);

  const storyHtml = fill(fs.readFileSync(path.join(__dirname, 'prompt-card', 'template-story.html'), 'utf8'), vals);
  await renderStory(chromium, storyHtml, path.join(socialDir, `${data.month}-story`));
  console.log(`Wrote img/prompts/social/${data.month}-story.png and .mp4`);
}
main().catch((e) => { console.error(e); process.exit(1); });
