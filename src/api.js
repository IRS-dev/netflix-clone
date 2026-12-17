const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG_POSTER = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMG_BACKDROP = 'https://image.tmdb.org/t/p/original';

const VITE_TMDB_TOKEN = import.meta.env.VITE_TMDB_READ_ACCESS_TOKEN;
const VITE_TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY;
const USE_LOCAL_PROXY = import.meta.env.DEV;

let genreMapPromise = null;

function buildNetflixUrl(title, homepage) {
  if (homepage && homepage.includes('netflix.com')) {
    return homepage;
  }
  return `https://www.netflix.com/search?q=${encodeURIComponent(title || '')}`;
}

export function getNetflixRedirectUrl(item) {
  if (item?.netflixUrl) return item.netflixUrl;
  if (item?.title) {
    return `https://www.netflix.com/search?q=${encodeURIComponent(item.title)}`;
  }
  return 'https://www.netflix.com';
}

async function tmdbDirectFetch(endpoint) {
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  const headers = { Accept: 'application/json' };

  if (VITE_TMDB_TOKEN) {
    headers.Authorization = `Bearer ${VITE_TMDB_TOKEN}`;
  } else if (VITE_TMDB_KEY) {
    url.searchParams.set('api_key', VITE_TMDB_KEY);
  } else {
    throw new Error('TMDB API credentials are not configured');
  }

  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`TMDB API responded with ${res.status}`);
  return res.json();
}

async function getGenreMap() {
  if (!genreMapPromise) {
    genreMapPromise = Promise.all([
      tmdbDirectFetch('/genre/movie/list?language=en-US'),
      tmdbDirectFetch('/genre/tv/list?language=en-US'),
    ]).then(([movieGenres, tvGenres]) => {
      const map = new Map();
      for (const g of [...(movieGenres.genres || []), ...(tvGenres.genres || [])]) {
        map.set(g.id, g.name);
      }
      return map;
    });
  }
  return genreMapPromise;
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

export async function fetchCatalog() {
  if (USE_LOCAL_PROXY) {
    try {
      const res = await fetch('/api/catalog');
      if (res.ok) return res.json();
    } catch {
      // Fallback to direct TMDB API
    }
  }

  const genresLookup = await getGenreMap();
  const [trending, originals, topMovies, popularTv, action, scifi, anime] = await Promise.all([
    tmdbDirectFetch('/trending/all/week?language=en-US'),
    tmdbDirectFetch('/discover/tv?with_networks=213&sort_by=popularity.desc&language=en-US'),
    tmdbDirectFetch('/movie/top_rated?language=en-US'),
    tmdbDirectFetch('/tv/popular?language=en-US'),
    tmdbDirectFetch('/discover/movie?with_genres=28&sort_by=popularity.desc&language=en-US'),
    tmdbDirectFetch('/discover/movie?with_genres=878&sort_by=popularity.desc&language=en-US'),
    tmdbDirectFetch('/discover/tv?with_genres=16&sort_by=popularity.desc&language=en-US'),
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
  const uniqueMap = new Map();
  for (const row of rows) {
    for (const item of row.items) {
      if (!uniqueMap.has(item.id)) uniqueMap.set(item.id, item);
    }
  }

  return { hero, rows, all: Array.from(uniqueMap.values()) };
}

export async function searchTitles(query) {
  if (USE_LOCAL_PROXY) {
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (res.ok) return res.json();
    } catch {
      // Fallback to direct TMDB API
    }
  }

  const genresLookup = await getGenreMap();
  const data = await tmdbDirectFetch(
    `/search/multi?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`
  );
  const results = (data.results || [])
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r) => normalizeItem(r, r.media_type, genresLookup));

  return { query, results };
}

export async function fetchTitleDetails(mediaType, tmdbId) {
  if (USE_LOCAL_PROXY) {
    try {
      const res = await fetch(
        `/api/title/${encodeURIComponent(mediaType)}/${encodeURIComponent(tmdbId)}`
      );
      if (res.ok) return res.json();
    } catch {
      // Fallback to direct TMDB API
    }
  }

  const raw = await tmdbDirectFetch(
    `/${mediaType}/${tmdbId}?append_to_response=videos,credits,external_ids&language=en-US`
  );
  const normalized = normalizeItem(raw, mediaType, null);
  const bestTrailer = pickBestYoutubeTrailer(raw.videos?.results || []);
  const castList = (raw.credits?.cast || [])
    .slice(0, 6)
    .map((c) => c.name)
    .join(', ');
  const imdbId = raw.external_ids?.imdb_id || raw.imdb_id || null;

  return {
    ...normalized,
    cast: castList,
    tagline: raw.tagline || '',
    trailerId: bestTrailer?.key || null,
    trailerName: bestTrailer?.name || null,
    imdbId,
    imdbUrl: imdbId ? `https://www.imdb.com/title/${imdbId}/` : null,
    netflixUrl: buildNetflixUrl(normalized.title, raw.homepage),
  };
}

export async function fetchTrailer(mediaType, tmdbId, title) {
  if (USE_LOCAL_PROXY) {
    try {
      const params = new URLSearchParams();
      if (title) params.set('q', title);
      const res = await fetch(
        `/api/trailer/${encodeURIComponent(mediaType)}/${encodeURIComponent(
          tmdbId
        )}?${params.toString()}`
      );
      if (res.ok) return res.json();
    } catch {
      // Fallback to direct TMDB API
    }
  }

  const data = await tmdbDirectFetch(`/${mediaType}/${tmdbId}/videos?language=en-US`);
  const best = pickBestYoutubeTrailer(data.results || []);

  if (best) {
    return {
      videoId: best.key,
      name: best.name,
      embedUrl: `https://www.youtube.com/embed/${best.key}?autoplay=1&rel=0&modestbranding=1`,
    };
  }

  return {
    videoId: null,
    name: null,
    embedUrl: null,
    youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(
      `${title || ''} official trailer`
    )}`,
  };
}
