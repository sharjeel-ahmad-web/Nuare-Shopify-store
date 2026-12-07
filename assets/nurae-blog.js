(() => {
  const journal = document.querySelector('[data-nurae-journal]');
  if (!journal) return;

  const requestedSlug = new URLSearchParams(window.location.search).get('story');
  if (!requestedSlug) return;

  const storySlug = requestedSlug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const story = journal.querySelector(`[data-journal-story="${CSS.escape(storySlug)}"]`);
  if (!story) return;

  const index = journal.querySelector('[data-journal-index]');
  if (index) index.hidden = true;
  story.hidden = false;

  const title = story.querySelector('h1')?.textContent?.trim();
  if (title) document.title = `${title} – NURAE`;
})();
