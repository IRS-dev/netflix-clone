import { useEffect, useRef, useState } from 'react';
import { Search, X, ExternalLink, Film } from 'lucide-react';

const NAV_TABS = [
  { id: 'home', label: 'Home' },
  { id: 'tv', label: 'TV Shows' },
  { id: 'movies', label: 'Movies' },
  { id: 'mylist', label: 'My List' },
];

export default function Navbar({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  myListCount,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const desktopInputRef = useRef(null);
  const mobileInputRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      if (window.innerWidth < 640 && mobileInputRef.current) {
        mobileInputRef.current.focus();
      } else if (desktopInputRef.current) {
        desktopInputRef.current.focus();
      }
    }
  }, [searchOpen]);

  const handleClearSearch = () => {
    onSearchChange('');
    setSearchOpen(false);
  };

  const isMobileSearchVisible = searchOpen || Boolean(searchQuery);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled || isMobileSearchVisible
          ? 'bg-[#141414]/95 backdrop-blur-md shadow-lg shadow-black/40'
          : 'bg-gradient-to-b from-black/90 via-black/55 to-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-8 sm:py-3.5 lg:px-12">
        {/* Left: Logo + Desktop Nav Links */}
        <div className="flex items-center gap-6 lg:gap-10">
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setSearchOpen(false);
              onTabChange('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-netflix text-3xl sm:text-4xl text-[#E50914] tracking-wider hover:opacity-90 transition cursor-pointer select-none leading-none"
            aria-label="Netflix Home"
          >
            NETFLIX
          </button>

          <nav className="hidden md:flex items-center gap-6">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id && !searchQuery;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    onTabChange(tab.id);
                  }}
                  className={`relative text-sm font-medium transition cursor-pointer ${
                    isActive ? 'text-white font-semibold' : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'mylist' && myListCount > 0 && (
                    <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-[#E50914] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {myListCount}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute -bottom-1.5 left-0 right-0 h-0.5 rounded-full bg-[#E50914]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Search + TMDB Badge + Netflix Link */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* Desktop / Tablet expandable search */}
          <div
            className={`hidden sm:flex items-center rounded border transition-all duration-300 ${
              searchOpen || searchQuery
                ? 'w-64 md:w-80 border-white/60 bg-black/85 px-3 py-1.5'
                : 'w-9 border-transparent bg-transparent justify-center'
            }`}
          >
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="text-white/90 hover:text-white cursor-pointer shrink-0"
              aria-label="Search TMDB"
            >
              <Search className="h-5 w-5" />
            </button>

            {(searchOpen || searchQuery) && (
              <>
                <input
                  ref={desktopInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search TMDB movies, series..."
                  className="ml-2.5 w-full bg-transparent text-sm text-white placeholder-neutral-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="ml-1 text-neutral-400 hover:text-white cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Mobile Search Toggle Button */}
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            className={`sm:hidden flex h-9 w-9 items-center justify-center rounded-full border transition ${
              isMobileSearchVisible
                ? 'border-white/50 bg-white/15 text-white'
                : 'border-white/15 bg-black/40 text-white/90'
            }`}
            aria-label="Toggle Search"
          >
            {isMobileSearchVisible ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <span className="hidden lg:inline-flex items-center gap-1.5 rounded bg-[#01B4E4]/15 border border-[#01B4E4]/40 px-2.5 py-1 text-xs font-semibold text-[#01B4E4]">
            <Film className="h-3.5 w-3.5" />
            TMDB API
          </span>

          <a
            href="https://www.netflix.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded bg-[#E50914] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#f6121d] active:scale-95 transition"
          >
            <span className="hidden sm:inline">Open</span> Netflix
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Mobile Full-Width Search Input Row */}
      {isMobileSearchVisible && (
        <div className="sm:hidden border-t border-white/10 bg-[#141414]/95 px-4 py-2.5">
          <div className="flex items-center rounded-lg border border-white/25 bg-black/80 px-3 py-2">
            <Search className="h-4 w-4 text-neutral-400 shrink-0" />
            <input
              ref={mobileInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search TMDB movies, series..."
              className="ml-2.5 w-full bg-transparent text-sm text-white placeholder-neutral-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="ml-1.5 p-0.5 text-neutral-400 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Pill Nav Tabs */}
      <nav className="flex md:hidden items-center justify-center gap-2 border-t border-white/10 bg-[#141414]/85 backdrop-blur-md px-3 py-2 overflow-x-auto no-scrollbar">
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id && !searchQuery;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onSearchChange('');
                setSearchOpen(false);
                onTabChange(tab.id);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? 'bg-white text-black'
                  : 'border border-white/15 bg-white/5 text-neutral-300'
              }`}
            >
              {tab.label}
              {tab.id === 'mylist' && myListCount > 0 ? ` (${myListCount})` : ''}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
