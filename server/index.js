import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');

// Load .env if variables aren't already injected
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG_POSTER = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMG_BACKDROP = 'https://image.tmdb.org/t/p/original';
const TMDB_TOKEN = process.env.TMDB_READ_ACCESS_TOKEN;
const TMDB_API_KEY = process.env.TMDB_API_KEY;
const PORT = process.env.PORT || 3001;

const app = express();
app.use(cors());
app.use(express.json());

// Short-TTL memory caches
const CACHE_TTL_MS = 10 * 60 * 1000;
let genreMap = null;
let catalogCache = { data: null, expiresAt: 0 };
const detailCache = new Map();
const trailerCache = new Map();

function buildNetflixUrl(title, homepage) {
  if (homepage && homepage.includes('netflix.com')) {
    return homepage;
  }
  return `https://www.netflix.com/search?q=${encodeURIComponent(title || '')}`;
}

async function tmdbFetch(endpoint) {
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  const headers = { Accept: 'application/json' };

  if (TMDB_TOKEN) {
    headers.Authorization = `Bearer ${TMDB_TOKEN}`;
  } else if (TMDB_API_KEY) {
    url.searchParams.set('api_key', TMDB_API_KEY);
  } else {
    throw new Error('Missing TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY in .env');
  }

  const resp = await fetch(url, { headers });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`TMDB API ${resp.status}: ${errText.slice(0, 180)}`);
  }
  return resp.json();
}

async function getGenreMap() {
  if (genreMap) return genreMap;
  const [movieGenres, tvGenres] = await Promise.all([
    tmdbFetch('/genre/movie/list?language=en-US'),
    tmdbFetch('/genre/tv/list?language=en-US'),
  ]);
  const map = new Map();
  for (const g of [...(movieGenres.genres || []), ...(tvGenres.genres || [])]) {
    map.set(g.id, g.name);
  }
  genreMap = map;
  return map;
}

function pickBestYoutubeTrailer(videos = []) {
  const yt = videos.filter((v) => v.site === 'YouTube' && v.key);
  if (!yt.length) return null;

  const priority = [
    (v) => v.type === 'Trailer' && v.official,
    (v) => v.type === 'Trailer',
    (v) => v.type === 'Teaser' && v.official,
    (v) => v.type === 'Teaser',
    () => true,
  ];

  for (const matcher of priority) {
    const found = yt.find(matcher);
    if (found) return found;
  }
  return yt[0];
}

function formatDuration(details, mediaType) {
  if (mediaType === 'movie' && details.runtime) {
    const hrs = Math.floor(details.runtime / 60);
    const mins = details.runtime % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }
  if (mediaType === 'tv' && details.number_of_seasons) {
    return `${details.number_of_seasons} Season${details.number_of_seasons > 1 ? 's' : ''}`;
  }
  return '';
}

function normalizeItem(raw, forcedMediaType, genresLookup) {
  const mediaType = forcedMediaType || (raw.media_type === 'tv' ? 'tv' : 'movie');
  const title = raw.title || raw.name || 'Untitled';
  const releaseDate = raw.release_date || raw.first_air_date || '';
  const year = releaseDate ? releaseDate.slice(0, 4) : '';
  const genres = Array.isArray(raw.genres)
    ? raw.genres.map((g) => g.name)
    : (raw.genre_ids || []).map((id) => genresLookup?.get(id)).filter(Boolean);

  return {
    id: `${mediaType}-${raw.id}`,
    tmdbId: raw.id,
    mediaType,
    type: mediaType === 'tv' ? 'tvSeries' : 'movie',
    typeLabel: mediaType === 'tv' ? 'TV Series' : 'Movie',
    title,
    year,
    rating: raw.vote_average ? Number(raw.vote_average.toFixed(1)) : null,
    voteCount: raw.vote_count || 0,
    maturity: raw.adult ? 'R' : mediaType === 'tv' ? 'TV-14' : 'PG-13',
    duration: formatDuration(raw, mediaType),
    genres,
    synopsis: raw.overview || '',
    cast: '',
    poster: raw.poster_path ? `${TMDB_IMG_POSTER}${raw.poster_path}` : null,
    backdrop: raw.backdrop_path ? `${TMDB_IMG_BACKDROP}${raw.backdrop_path}` : null,
    trailerId: null,
    netflixUrl: buildNetflixUrl(title, raw.homepage),
    tmdbUrl: `https://www.themoviedb.org/${mediaType}/${raw.id}`,
    imdbId: null,
    imdbUrl: null,
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    source: 'TMDB API v3',
    configured: Boolean(TMDB_TOKEN || TMDB_API_KEY),
  });
});

// Live TMDB Netflix Catalog
app.get('/api/catalog', async (_req, res) => {
  try {
    if (catalogCache.data && Date.now() < catalogCache.expiresAt) {
      return res.json(catalogCache.data);
    }

    const genresLookup = await getGenreMap();

    const [trending, originals, topMovies, popularTv, action, scifi, anime] = await Promise.all([
      tmdbFetch('/trending/all/week?language=en-US'),
      tmdbFetch('/discover/tv?with_networks=213&sort_by=popularity.desc&language=en-US'),
      tmdbFetch('/movie/top_rated?language=en-US'),
      tmdbFetch('/tv/popular?language=en-US'),
      tmdbFetch('/discover/movie?with_genres=28&sort_by=popularity.desc&language=en-US'),
      tmdbFetch('/discover/movie?with_genres=878&sort_by=popularity.desc&language=en-US'),
      tmdbFetch('/discover/tv?with_genres=16&sort_by=popularity.desc&language=en-US'),
    ]);

    const rows = [
      {
        id: 'trending',
        title: 'Trending Now',
        items: (trending.results || [])
          .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
          .map((r) => normalizeItem(r, r.media_type, genresLookup)),
      },
      {
        id: 'originals',
        title: 'Netflix Originals',
        items: (originals.results || []).map((r) => normalizeItem(r, 'tv', genresLookup)),
      },
      {
        id: 'topMovies',
        title: 'Top Rated Movies',
        items: (topMovies.results || []).map((r) => normalizeItem(r, 'movie', genresLookup)),
      },
      {
        id: 'popularTv',
        title: 'Popular TV Shows',
        items: (popularTv.results || []).map((r) => normalizeItem(r, 'tv', genresLookup)),
      },
      {
        id: 'action',
        title: 'Action & Adventure Hits',
        items: (action.results || []).map((r) => normalizeItem(r, 'movie', genresLookup)),
      },
      {
        id: 'scifi',
        title: 'Sci-Fi & Mind-Bending Movies',
        items: (scifi.results || []).map((r) => normalizeItem(r, 'movie', genresLookup)),
      },
      {
        id: 'anime',
        title: 'Anime & Animation',
        items: (anime.results || []).map((r) => normalizeItem(r, 'tv', genresLookup)),
      },
    ];

    const hero = rows[0].items.filter((item) => item.backdrop && item.synopsis).slice(0, 6);

    // Deduplicated pool for Movies / TV tab hero banners
    const uniqueMap = new Map();
    for (const row of rows) {
      for (const item of row.items) {
        if (!uniqueMap.has(item.id)) uniqueMap.set(item.id, item);
      }
    }

    const payload = { hero, rows, all: Array.from(uniqueMap.values()) };
    catalogCache = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };
    res.json(payload);
  } catch (err) {
    console.error('[TMDB Catalog Error]', err.message);
    res.status(500).json({ error: 'Failed to load TMDB catalog' });
  }
});

// Live TMDB Multi Search
app.get('/api/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ query: '', results: [] });

  try {
    const genresLookup = await getGenreMap();
    const data = await tmdbFetch(
      `/search/multi?query=${encodeURIComponent(q)}&include_adult=false&language=en-US&page=1`
    );

    const results = (data.results || [])
      .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
      .map((r) => normalizeItem(r, r.media_type, genresLookup));

    res.json({ query: q, results });
  } catch (err) {
    console.error('[TMDB Search Error]', err.message);
    res.status(500).json({ error: 'Failed to search TMDB' });
  }
});

// Full TMDB Title Details (with videos, credits, external IDs)
app.get('/api/title/:mediaType/:tmdbId', async (req, res) => {
  const { mediaType, tmdbId } = req.params;
  if (!['movie', 'tv'].includes(mediaType) || !/^\d+$/.test(tmdbId)) {
    return res.status(400).json({ error: 'Invalid mediaType or tmdbId' });
  }

  const key = `${mediaType}-${tmdbId}`;
  const cached = detailCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return res.json(cached.data);
  }

  try {
    const raw = await tmdbFetch(
      `/${mediaType}/${tmdbId}?append_to_response=videos,credits,external_ids&language=en-US`
    );
    const normalized = normalizeItem(raw, mediaType, null);
    const bestTrailer = pickBestYoutubeTrailer(raw.videos?.results || []);
    const castList = (raw.credits?.cast || [])
      .slice(0, 6)
      .map((c) => c.name)
      .join(', ');

    const imdbId = raw.external_ids?.imdb_id || raw.imdb_id || null;

    const details = {
      ...normalized,
      cast: castList,
      tagline: raw.tagline || '',
      trailerId: bestTrailer?.key || null,
      trailerName: bestTrailer?.name || null,
      imdbId,
      imdbUrl: imdbId ? `https://www.imdb.com/title/${imdbId}/` : null,
      netflixUrl: buildNetflixUrl(normalized.title, raw.homepage),
    };

    detailCache.set(key, { data: details, expiresAt: Date.now() + CACHE_TTL_MS });
    res.json(details);
  } catch (err) {
    console.error('[TMDB Detail Error]', err.message);
    res.status(500).json({ error: 'Failed to load TMDB title details' });
  }
});

// Official TMDB YouTube Trailer Resolver
app.get('/api/trailer/:mediaType/:tmdbId', async (req, res) => {
  const { mediaType, tmdbId } = req.params;
  const titleQuery = String(req.query.q || '').trim();

  if (!['movie', 'tv'].includes(mediaType) || !/^\d+$/.test(tmdbId)) {
    return res.status(400).json({ error: 'Invalid mediaType or tmdbId' });
  }

  const key = `${mediaType}-${tmdbId}`;
  const cached = trailerCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return res.json(cached.data);
  }

  try {
    const data = await tmdbFetch(`/${mediaType}/${tmdbId}/videos?language=en-US`);
    const best = pickBestYoutubeTrailer(data.results || []);

    const payload = best
      ? {
          videoId: best.key,
          name: best.name,
          embedUrl: `https://www.youtube.com/embed/${best.key}?autoplay=1&rel=0&modestbranding=1`,
        }
      : {
          videoId: null,
          name: null,
          embedUrl: null,
          youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
            `${titleQuery} official trailer`
          )}`,
        };

    trailerCache.set(key, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });
    res.json(payload);
  } catch (err) {
    console.error('[TMDB Trailer Error]', err.message);
    res.status(500).json({ error: 'Failed to fetch trailer from TMDB' });
  }
});

app.listen(PORT, () => {
  console.log(`[Netflix-TMDB API] Server running at http://localhost:${PORT}`);
});
