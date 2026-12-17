import { Play, ExternalLink, Plus, Check, Info, Star, Film } from 'lucide-react';
import { getNetflixRedirectUrl } from '../api';

export default function MovieCard({
  item,
  onPlayTrailer,
  onMoreInfo,
  saved,
  onToggleMyList,
  compact = false,
}) {
  const netflixUrl = getNetflixRedirectUrl(item);

  return (
    <div
      className={`group relative overflow-hidden rounded-lg bg-[#1f1f1f] border border-white/5 transition-all duration-300 sm:hover:z-20 sm:hover:scale-[1.04] sm:hover:border-white/25 sm:hover:shadow-2xl sm:hover:shadow-black/90 snap-start ${
        compact ? 'w-full' : 'w-[144px] sm:w-[190px] md:w-[215px] shrink-0'
      }`}
    >
      {/* Poster Image */}
      <div
        onClick={() => onMoreInfo(item)}
        className="relative aspect-[2/3] w-full overflow-hidden bg-neutral-900 cursor-pointer"
      >
        {item.poster ? (
          <img
            src={item.poster}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 sm:group-hover:scale-110 sm:group-hover:brightness-75"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-neutral-800 to-neutral-950 p-3 text-center">
            <Film className="h-8 w-8 sm:h-10 sm:w-10 text-neutral-600 mb-2" />
            <span className="text-xs font-medium text-neutral-400 line-clamp-2">{item.title}</span>
          </div>
        )}

        {/* Top Badges */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
          <span className="font-netflix text-lg sm:text-xl leading-none text-[#E50914] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
            N
          </span>
          {item.rating && (
            <span className="inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-[#F5C518] backdrop-blur-sm">
              <Star className="h-2.5 w-2.5 fill-[#F5C518]" />
              {item.rating}
            </span>
          )}
        </div>

        {/* Desktop Hover Quick Actions Overlay */}
        <div className="hidden sm:flex absolute inset-x-0 bottom-0 flex-col justify-end bg-gradient-to-t from-black via-black/90 to-transparent p-3 pt-10 opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
          <div className="flex items-center gap-1.5 mb-2">
            {/* Play Trailer */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPlayTrailer(item);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black hover:bg-neutral-200 transition cursor-pointer"
              title="Play Embedded Trailer"
              aria-label={`Play trailer for ${item.title}`}
            >
              <Play className="h-3.5 w-3.5 fill-black ml-0.5" />
            </button>

            {/* Watch Now -> Redirect to Netflix */}
            <a
              href={netflixUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex h-8 items-center gap-1 rounded-full bg-[#E50914] px-2.5 text-[11px] font-bold text-white hover:bg-[#f6121d] transition"
              title="Watch Now on Netflix"
            >
              Watch
              <ExternalLink className="h-3 w-3" />
            </a>

            {/* My List */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMyList(item);
              }}
              className={`ml-auto flex h-8 w-8 items-center justify-center rounded-full border transition cursor-pointer ${
                saved
                  ? 'border-[#E50914] bg-[#E50914]/25 text-white'
                  : 'border-white/40 bg-black/60 text-white hover:border-white'
              }`}
              title={saved ? 'Remove from My List' : 'Add to My List'}
              aria-label={saved ? 'Remove from My List' : 'Add to My List'}
            >
              {saved ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            </button>

            {/* More Info */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onMoreInfo(item);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-black/60 text-white hover:border-white transition cursor-pointer"
              title="More Info"
              aria-label={`More info about ${item.title}`}
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>

          <h3 className="text-sm font-bold text-white line-clamp-1">{item.title}</h3>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-neutral-300">
            {item.year && <span>{item.year}</span>}
            {item.typeLabel && (
              <span className="rounded bg-white/15 px-1.5 py-0.2 text-[10px]">{item.typeLabel}</span>
            )}
          </div>
          {item.cast && (
            <p className="mt-1 text-[10px] text-neutral-400 line-clamp-1">{item.cast}</p>
          )}
        </div>
      </div>

      {/* Mobile Touch-Friendly Card Footer (always visible on < sm) */}
      <div className="sm:hidden p-2 space-y-2 bg-[#1a1a1a]">
        <div onClick={() => onMoreInfo(item)} className="cursor-pointer">
          <h3 className="text-xs font-bold text-white line-clamp-1">{item.title}</h3>
          <p className="text-[10px] text-neutral-400 mt-0.5">
            {item.year || item.typeLabel}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPlayTrailer(item)}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-black active:scale-95 transition"
            aria-label={`Play trailer for ${item.title}`}
          >
            <Play className="h-3 w-3 fill-black ml-0.5" />
          </button>

          <a
            href={netflixUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 h-7 items-center justify-center gap-1 rounded-full bg-[#E50914] px-2 text-[10px] font-bold text-white active:scale-95 transition"
          >
            Watch
            <ExternalLink className="h-2.5 w-2.5" />
          </a>

          <button
            type="button"
            onClick={() => onToggleMyList(item)}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border active:scale-95 transition ${
              saved
                ? 'border-[#E50914] bg-[#E50914]/25 text-white'
                : 'border-white/30 bg-black/50 text-white'
            }`}
            aria-label={saved ? 'Remove from My List' : 'Add to My List'}
          >
            {saved ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
          </button>
        </div>
      </div>
    </div>
  );
}
