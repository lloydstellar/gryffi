/**
 * Help videos: the instruction videos on YouTube that belong to the help pages.
 *
 * The list is help-base/videos.json, written by `node youtube.js export` in
 * help-base/video-generator: per video the YouTube id, the length, the
 * languages of its captions and the help pages it explains. The help window
 * shows a video above its article, and an empty screen can point to one.
 * Videos about Gryffi Cloud only (signing up, plans, partners) are left out
 * of the Community Edition.
 */

import fs from 'fs';
import { isCommunity } from '../edition.js';

const VIDEOS_FILE = '/help-base/videos.json';
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const NAME = /^[a-z0-9-]{1,80}$/;

let cache = [];
let cacheMtime = 0;

/** The videos in the list, read again when the file changed. */
function loadVideos() {
  try {
    const { mtimeMs } = fs.statSync(VIDEOS_FILE);
    if (mtimeMs !== cacheMtime) {
      const data = JSON.parse(fs.readFileSync(VIDEOS_FILE, 'utf8'));
      cache = (Array.isArray(data.videos) ? data.videos : [])
        .filter(v => YOUTUBE_ID.test(v.youtubeId) && NAME.test(v.name) && Array.isArray(v.helpPages))
        .filter(v => !(v.cloudOnly && isCommunity()));
      cacheMtime = mtimeMs;
    }
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('[HelpVideos] Could not read videos.json:', err.message);
    cache = [];
    cacheMtime = 0;
  }
  return cache;
}

/**
 * What the browser needs to show a video.
 * captionLanguage: the maker's language when the video has captions in it,
 * otherwise English (the spoken language).
 */
function present(video, language) {
  const captions = Array.isArray(video.captions) ? video.captions : ['en'];
  return {
    name: video.name,
    youtubeId: video.youtubeId,
    minutes: Math.max(1, Math.round((Number(video.seconds) || 60) / 60)),
    captionLanguage: captions.includes(language) ? language : 'en',
    thumbnail: `/help-images/videos/${video.name}.webp`,
    // The help page the video is about, opened from an empty screen
    page: video.helpPages.includes(video.name) ? video.name : video.helpPages[0]
  };
}

/**
 * The video for one help page: the video made for that page, otherwise the
 * most specific video that explains it (the one that covers the fewest pages).
 * @param {string} pageId - feature_id of the help page
 * @param {string} language - Maker interface language
 * @returns {Object|null}
 */
export function helpVideoForPage(pageId, language = 'en') {
  const videos = loadVideos();
  const video = videos.find(v => v.name === pageId)
    || videos.filter(v => v.helpPages.includes(pageId)).sort((a, b) => a.helpPages.length - b.helpPages.length)[0];
  return video ? present(video, language) : null;
}

/**
 * One video by its name (the name of its folder in the video generator).
 * @param {string} name
 * @param {string} language - Maker interface language
 * @returns {Object|null}
 */
export function helpVideo(name, language = 'en') {
  const video = loadVideos().find(v => v.name === name);
  return video ? present(video, language) : null;
}
