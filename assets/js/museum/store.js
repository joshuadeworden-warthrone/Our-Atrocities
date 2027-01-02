// What a visitor's browser remembers about the museum: where they were, their bookmarks and settings. It never leaves the browser and no search on this site reads it.
const KEY = 'oa-museum', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const store = {
  get(film) { return { mark: null, journey: 'full', bookmarks: [], seen: [], ...(read().films?.[film] || {}) }; },
  set(film, part) { if (document.documentElement.classList.contains('oa-no-trace')) { if (!part.bookmarks?.length && !read().films?.[film]) return true; part = { bookmarks: part.bookmarks || [] }; }  // Don't remember my visit: only what was saved on purpose
    const all = read(); all.films = { ...all.films, [film]: { ...all.films?.[film], ...part, when: Date.now() } }; try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; } },
  settings() { return { rate: 1, voice: true, volume: 1, captions: true, still: null, flat: false, hard: true, each: false, describe: false, music: true, musicVolume: .5, audio: false, opening: true, ...(read().settings || {}), ...(document.documentElement.classList.contains('oa-blur') ? { hard: false } : {}) }; },
  setSettings(s) { const all = read(); all.settings = document.documentElement.classList.contains('oa-blur') ? { ...s, hard: all.settings?.hard ?? true } : s; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private window: the choice lasts for this visit */ } },
  forget(film) { const all = read(); if (all.films) delete all.films[film]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* nothing was kept */ } },
};
