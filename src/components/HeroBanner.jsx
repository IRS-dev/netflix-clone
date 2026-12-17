import { useEffect, useState } from 'react';
import {
  Play,
  ExternalLink,
  Info,
  Plus,
  Check,
  Star,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getNetflixRedirectUrl } from '../api';

export default function HeroBanner({
  items = [],
  onPlayTrailer,
  onMoreInfo,
  isInMyList,
  onToggleMyList,
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 9000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items.length) {
    return (
      <section className="relative h-[70vh] min-h-[500px] sm:h-[78vh] w-full bg-[#181818] animate-pulse" />
    );
  }

  const current = items[index % items.length];
  const saved = isInMyList(current.id);
  const netflixUrl = getNetflixRedirectUrl(current);

  const handlePrev = () => setIndex((prev) => (prev - 1 + items.length) % items.length);
  const handleNext = () => setIndex((prev) => (prev + 1) % items.length);

  return (
    <section className="relative min-h-[560px] sm:min-h-[620px] md:h-[82vh] md:max-h-[820px] w-full overflow-hidden flex items-end md:items-center">
      {/* Crisp widescreen cinematic backdrop from TMDB */}
      {current.backdrop && (
        <div
          className="absolute inset-0 bg-cover bg-center transition-all duration-700"
          style={{
            backgroundImage: `url(${current.backdrop})`,
          }}
        />
      )}

      {/* Atmospheric Netflix gradients (stronger bottom fade on mobile for text legibility) */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#141414]/95 via-[#141414]/65 to-[#141414]/20 md:via-[#141414]/75 md:to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/55 to-black/60 md:via-transparent md:to-black/55" />

      {/* Main Hero Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] items-end md:items-center justify-between gap-10 px-4 pt-32 pb-20 sm:px-8 sm:pt-36 sm:pb-24 md:py-24 lg:px-12">
        {/* Left info column */}
        <div className="w-full max-w-2xl space-y-3.5 sm:space-y-5">
          {/* N Series / Film badge + TMDB Rating */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="inline-flex items-center gap-1.5">
              <span className="font-netflix text-xl sm:text-2xl leading-none text-[#E50914]">N</span>
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.24em] text-neutral-300">
                {current.type === 'tvSeries' ? 'SERIES' : 'FILM'}
              </span>
            </div>

            {current.rating && (
              <span className="inline-flex items-center gap-1 rounded bg-[#01B4E4] px-2 py-0.5 text-[11px] sm:text-xs font-extrabold text-black">
                <Star className="h-3 w-3 fill-black" />
                TMDB {current.rating}
              </span>
            )}

            {current.year && (
              <span className="text-xs font-semibold text-neutral-300">{current.year}</span>
            )}

            {current.maturity && (
              <span className="rounded border border-white/30 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-neutral-200">
                {current.maturity}
              </span>
            )}

            {current.duration && (
              <span className="text-xs font-medium text-neutral-300">{current.duration}</span>
            )}
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white drop-shadow-xl leading-[1.08]">
            {current.title}
          </h1>

          {/* Genres */}
          {current.genres?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {current.genres.slice(0, 4).map((genre) => (
                <span
                  key={genre}
                  className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-medium text-neutral-200 backdrop-blur-sm"
                >
                  {genre}
                </span>
              ))}
            </div>
          )}

          {/* Synopsis */}
          <p className="text-xs sm:text-base text-neutral-200/95 leading-relaxed line-clamp-3 max-w-xl drop-shadow">
            {current.synopsis}
          </p>

          {current.cast && (
            <p className="hidden sm:block text-xs sm:text-sm text-neutral-400">
              <span className="text-neutral-300 font-medium">Starring:</span> {current.cast}
            </p>
          )}

          {/* Action Buttons: 2-column mobile grid, inline flex on sm+ */}
          <div className="pt-2 space-y-2.5 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <div className="grid grid-cols-2 gap-2.5 sm:contents">
              {/* Watch Now -> Redirect to Netflix */}
              <a
                href={netflixUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#E50914] px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base font-bold text-white shadow-lg shadow-[#E50914]/30 hover:bg-[#f6121d] active:scale-[0.98] transition"
              >
                <ExternalLink className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                Watch Now
              </a>

              {/* Play Trailer -> Embedded Trailer Modal */}
              <button
                type="button"
                onClick={() => onPlayTrailer(current)}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base font-bold text-black hover:bg-neutral-200 active:scale-[0.98] transition cursor-pointer"
              >
                <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-black shrink-0" />
                Play Trailer
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:contents">
              {/* More Info */}
              <button
                type="button"
                onClick={() => onMoreInfo(current)}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-white/15 px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base font-semibold text-white backdrop-blur-md hover:bg-white/25 active:scale-[0.98] transition cursor-pointer"
              >
                <Info className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                More Info
              </button>

              {/* My List */}
              <button
                type="button"
                onClick={() => onToggleMyList(current)}
                className={`inline-flex items-center justify-center gap-2 rounded-md sm:rounded-full border px-4 py-2.5 sm:p-3 text-sm font-semibold transition cursor-pointer ${
                  saved
                    ? 'border-[#E50914] bg-[#E50914]/25 text-white'
                    : 'border-white/35 bg-black/45 text-white hover:border-white'
                }`}
                title={saved ? 'Remove from My List' : 'Add to My List'}
                aria-label={saved ? 'Remove from My List' : 'Add to My List'}
              >
                {saved ? <Check className="h-4 w-4 sm:h-5 sm:w-5" /> : <Plus className="h-4 w-4 sm:h-5 sm:w-5" />}
                <span className="sm:hidden">{saved ? 'In My List' : 'My List'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right focal poster showcase on large desktop screens */}
        {current.poster && (
          <div className="hidden lg:flex relative shrink-0 items-center justify-center pr-6">
            <div className="group relative w-[290px] xl:w-[320px] aspect-[2/3] overflow-hidden rounded-xl border border-white/15 shadow-2xl shadow-black/80">
              <img
                src={current.poster}
                alt={current.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <button
                type="button"
                onClick={() => onPlayTrailer(current)}
                className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition duration-300 cursor-pointer"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E50914] text-white shadow-xl">
                  <Play className="h-7 w-7 fill-white ml-1" />
                </span>
                <span className="mt-3 text-sm font-semibold tracking-wide text-white">
                  Watch Trailer
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hero Carousel Controls: centered on mobile, bottom-right on desktop */}
      {items.length > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:bottom-6 md:right-12 z-20 flex items-center gap-3">
          <button
            type="button"
            onClick={handlePrev}
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white hover:bg-black/80 transition cursor-pointer"
            aria-label="Previous featured title"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === index ? 'w-7 bg-[#E50914]' : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
                aria-label={`Show ${item.title}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white hover:bg-black/80 transition cursor-pointer"
            aria-label="Next featured title"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </section>
  );
}
