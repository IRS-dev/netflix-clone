import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, BookmarkX, ExternalLink } from 'lucide-react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import MovieRow from './components/MovieRow';
import MovieCard from './components/MovieCard';
import TrailerModal from './components/TrailerModal';
import DetailModal from './components/DetailModal';
import { fetchCatalog, searchTitles } from './api';

const MY_LIST_STORAGE_KEY = 'netflix_tmdb_clone_mylist_v1';

export default function App() {
  const [catalog, setCatalog] = useState({ hero: [], rows: [], all: [] });
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [activeTab, setActiveTab] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const [trailerItem, setTrailerItem] = useState(null);
  const [detailItem, setDetailItem] = useState(null);

  const [myList, setMyList] = useState(() => {
    try {
      const saved = localStorage.getItem(MY_LIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Load initial live TMDB catalog
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingCatalog(true);
      setCatalogError('');
      try {
        const data = await fetchCatalog();
        if (!cancelled) setCatalog(data);
      } catch (err) {
        if (!cancelled) setCatalogError(err.message || 'Failed to connect to local TMDB API');
      } finally {
        if (!cancelled) setLoadingCatalog(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist My List
  useEffect(() => {
    try {
      localStorage.setItem(MY_LIST_STORAGE_KEY, JSON.stringify(myList));
    } catch {
      // ignore storage quota errors
    }
  }, [myList]);

  // Debounced live TMDB search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const data = await searchTitles(q);
        if (!cancelled) setSearchResults(data.results || []);
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Escape key closes active modal
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (trailerItem) setTrailerItem(null);
        else if (detailItem) setDetailItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [trailerItem, detailItem]);

  const isInMyList = (id) => myList.some((m) => m.id === id);

  const handleToggleMyList = (item) => {
    setMyList((prev) => {
      if (prev.some((m) => m.id === item.id)) {
        return prev.filter((m) => m.id !== item.id);
      }
      return [item, ...prev];
    });
  };

  const handlePlayTrailer = (item) => {
    setDetailItem(null);
    setTrailerItem(item);
  };

  const filteredHero = useMemo(() => {
    if (activeTab === 'tv') {
      return catalog.all.filter((i) => i.mediaType === 'tv' && i.backdrop).slice(0, 5);
    }
    if (activeTab === 'movies') {
      return catalog.all.filter((i) => i.mediaType === 'movie' && i.backdrop).slice(0, 5);
    }
    return catalog.hero;
  }, [activeTab, catalog]);

  const filteredRows = useMemo(() => {
    if (activeTab === 'tv') {
      return catalog.rows
        .map((row) => ({
          ...row,
          items: row.items.filter((i) => i.mediaType === 'tv'),
        }))
        .filter((row) => row.items.length > 0);
    }
    if (activeTab === 'movies') {
      return catalog.rows
        .map((row) => ({
          ...row,
          items: row.items.filter((i) => i.mediaType === 'movie'),
        }))
        .filter((row) => row.items.length > 0);
    }
    return catalog.rows;
  }, [activeTab, catalog]);

  return (
    <div className="min-h-screen bg-[#141414] text-white flex flex-col">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        myListCount={myList.length}
      />

      <main className="flex-1">
        {/* LIVE TMDB SEARCH MODE */}
        {searchQuery.trim() ? (
          <section className="mx-auto max-w-[1600px] px-4 pt-36 md:pt-28 pb-16 sm:px-8 lg:px-12">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#01B4E4]">
                  Live TMDB API Search
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-bold">
                  Results for “{searchQuery.trim()}”
                </h1>
              </div>

              {searching && (
                <span className="inline-flex items-center gap-2 text-sm text-neutral-400">
                  <Loader2 className="h-4 w-4 animate-spin text-[#E50914]" />
                  Searching TMDB...
                </span>
              )}
            </div>

            {!searching && searchResults.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#1a1a1a] py-20 text-center">
                <Search className="h-12 w-12 text-neutral-600 mb-3" />
                <p className="text-lg font-semibold text-white">No titles found on TMDB</p>
                <p className="mt-1 text-sm text-neutral-400">
                  Try another movie title or TV series name.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-5">
                {searchResults.map((item) => (
                  <MovieCard
                    key={item.id}
                    item={item}
                    compact
                    onPlayTrailer={handlePlayTrailer}
                    onMoreInfo={setDetailItem}
                    saved={isInMyList(item.id)}
                    onToggleMyList={handleToggleMyList}
                  />
                ))}
              </div>
            )}
          </section>
        ) : activeTab === 'mylist' ? (
          /* MY LIST TAB */
          <section className="mx-auto max-w-[1600px] px-4 pt-32 md:pt-28 pb-16 sm:px-8 lg:px-12">
            <div className="mb-8">
              <h1 className="text-3xl font-extrabold">My List</h1>
              <p className="mt-1 text-sm text-neutral-400">
                Titles you saved to preview trailers or watch on Netflix later.
              </p>
            </div>

            {myList.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#1a1a1a] py-20 text-center">
                <BookmarkX className="h-12 w-12 text-neutral-600 mb-3" />
                <p className="text-lg font-semibold">Your list is empty</p>
                <p className="mt-1 text-sm text-neutral-400">
                  Click the + button on any movie or series to save it here.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="mt-5 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#f6121d] transition cursor-pointer"
                >
                  Browse Titles
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-5">
                {myList.map((item) => (
                  <MovieCard
                    key={item.id}
                    item={item}
                    compact
                    onPlayTrailer={handlePlayTrailer}
                    onMoreInfo={setDetailItem}
                    saved={isInMyList(item.id)}
                    onToggleMyList={handleToggleMyList}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          /* HOME / TV SHOWS / MOVIES VIEW */
          <>
            <HeroBanner
              items={filteredHero}
              onPlayTrailer={handlePlayTrailer}
              onMoreInfo={setDetailItem}
              isInMyList={isInMyList}
              onToggleMyList={handleToggleMyList}
            />

            {catalogError ? (
              <div className="mx-auto my-12 max-w-xl rounded-xl border border-red-500/30 bg-red-950/30 p-6 text-center">
                <p className="font-semibold text-red-300">{catalogError}</p>
                <p className="mt-2 text-xs text-neutral-400">
                  Make sure the local TMDB API server is running on port 3001.
                </p>
              </div>
            ) : loadingCatalog ? (
              <div className="mx-auto max-w-[1600px] space-y-8 px-4 py-10 sm:px-8 lg:px-12">
                {[1, 2, 3].map((row) => (
                  <div key={row} className="space-y-3">
                    <div className="h-6 w-52 rounded bg-neutral-800 animate-pulse" />
                    <div className="flex gap-4 overflow-hidden">
                      {[1, 2, 3, 4, 5, 6].map((card) => (
                        <div
                          key={card}
                          className="aspect-[2/3] w-[200px] shrink-0 rounded-lg bg-neutral-800/80 animate-pulse"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="-mt-4 sm:-mt-10 relative z-20 pb-16 space-y-1 sm:space-y-2">
                {myList.length > 0 && activeTab === 'home' && (
                  <MovieRow
                    title="My List"
                    items={myList}
                    onPlayTrailer={handlePlayTrailer}
                    onMoreInfo={setDetailItem}
                    isInMyList={isInMyList}
                    onToggleMyList={handleToggleMyList}
                  />
                )}

                {filteredRows.map((row) => (
                  <MovieRow
                    key={row.id}
                    title={row.title}
                    items={row.items}
                    onPlayTrailer={handlePlayTrailer}
                    onMoreInfo={setDetailItem}
                    isInMyList={isInMyList}
                    onToggleMyList={handleToggleMyList}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#111111] py-10 text-neutral-400">
        <div className="mx-auto flex max-w-[1600px] flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-8 lg:px-12 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-netflix text-2xl text-[#E50914]">NETFLIX</span>
            <span>Clone Portfolio — Powered by TMDB API & Embedded Trailers</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Watch Now redirects directly to</span>
            <a
              href="https://www.netflix.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-white hover:text-[#E50914] transition"
            >
              netflix.com
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </footer>

      {/* Embedded Trailer Modal */}
      <TrailerModal item={trailerItem} onClose={() => setTrailerItem(null)} />

      {/* Title Detail Modal */}
      <DetailModal
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onPlayTrailer={handlePlayTrailer}
        saved={detailItem ? isInMyList(detailItem.id) : false}
        onToggleMyList={handleToggleMyList}
      />
    </div>
  );
}
