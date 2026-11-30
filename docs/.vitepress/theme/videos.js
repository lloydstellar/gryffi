// Instruction videos of the user guide (see scripts/generate.mjs, videoBlock).
// The page shows a preview image from this site; only a click loads the
// video from YouTube (youtube-nocookie.com), with English captions on.

export function initVideos() {
  document.querySelectorAll('.vp-doc .guide-video').forEach((box) => {
    const poster = box.querySelector('.guide-video-poster');
    if (!poster || poster.dataset.ready) return;
    poster.dataset.ready = '1';
    poster.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(box.dataset.youtube)}` +
        '?autoplay=1&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&cc_load_policy=1&cc_lang_pref=en&hl=en';
      iframe.title = box.dataset.title || 'Video';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      poster.replaceWith(iframe);
      iframe.focus();
    });
  });
}
