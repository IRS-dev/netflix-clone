import { useEffect, useState } from 'react';
import {
  X,
  Play,
  ExternalLink,
  Plus,
  Check,
  Star,
  Calendar,
  Clock,
  Loader2,
} from 'lucide-react';
import { fetchTitleDetails, getNetflixRedirectUrl } from '../api';

export default function DetailModal({
  item,
  onClose,
  onPlayTrailer,
  saved,
  onToggleMyList,
}) {
  const [details, setDetails] = useState(item);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!item) return;
    setDetails(item);

    let cancelled = false;
    async function loadDetails() {
      setLoading(true);
      try {
        const enriched = await fetchTitleDetails(item.mediaType || 'movie', item.tmdbId);
        if (!cancelled) {
          setDetails((prev) => ({ ...prev, ...enriched }));
        }
      } catch {
        // Keep base item info
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [item]);

  if (!item || !details) return null;

  const netflixUrl = getNetflixRedirectUrl(details);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-xl border border-white/15 bg-[#181818] shadow-2xl shadow-black"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 sm:right-4 sm:top-4 z-20 flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Crisp TMDB Widescreen Backdrop Header */}
        <div className="relative min-h-[240px] sm:h-76 w-full overflow-hidden bg-neutral-900 flex items-end">
          {details.backdrop && (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${details.backdrop})`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-[#181818]/50 to-black/30" />

          <div className="relative z-10 flex w-full items-end gap-4 sm:gap-5 p-4 sm:p-6 pt-14 sm:pt-6">
            {details.poster && (
              <img
                src={details.poster}
                alt={details.title}
                className="hidden sm:block h-44 w-30 shrink-0 rounded-lg object-cover shadow-xl border border-white/15"
              />
            )}

            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-netflix text-xl leading-none text-[#E50914]">NETFLIX</span>
                {details.rating && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#01B4E4] px-2 py-0.5 text-xs font-extrabold text-black">
                    <Star className="h-3 w-3 fill-black" />
                    TMDB {details.rating}
                  </span>
                )}
                {details.maturity && (
                  <span className="rounded border border-white/30 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-200">
                    {details.maturity}
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight drop-shadow">
                {details.title}
              </h2>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 pt-1">
                {/* Watch Now -> Redirect to Netflix */}
                <a
                  href={netflixUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[#E50914] px-4 sm:px-5 py-2.5 text-sm font-bold text-white hover:bg-[#f6121d] transition"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" />
                  Watch Now
                </a>

                {/* Play Trailer */}
                <button
                  type="button"
                  onClick={() => onPlayTrailer(details)}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-4 sm:px-5 py-2.5 text-sm font-bold text-black hover:bg-neutral-200 transition cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-black shrink-0" />
                  Play Trailer
                </button>

                {/* My List */}
                <button
                  type="button"
                  onClick={() => onToggleMyList(details)}
                  className={`col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-md border px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${
                    saved
                      ? 'border-[#E50914] bg-[#E50914]/20 text-white'
                      : 'border-white/30 bg-black/40 text-white hover:border-white'
                  }`}
                >
                  {saved ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  {saved ? 'In My List' : 'My List'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Body Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 p-4 sm:p-6">
          <div className="md:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-neutral-300">
              {details.year && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-neutral-400" />
                  {details.year}
                </span>
              )}
              {details.duration && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-neutral-400" />
                  {details.duration}
                </span>
              )}
              {details.voteCount > 0 && (
                <span className="text-neutral-400">
                  {details.voteCount.toLocaleString()} votes
                </span>
              )}
            </div>

            {details.tagline && (
              <p className="text-sm italic text-neutral-400">“{details.tagline}”</p>
            )}

            {loading && !details.synopsis ? (
              <div className="flex items-center gap-2 text-sm text-neutral-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading TMDB metadata...
              </div>
            ) : (
              <p className="text-sm sm:text-base text-neutral-200 leading-relaxed">
                {details.synopsis || 'No overview available for this title.'}
              </p>
            )}

            <div className="rounded-lg border border-white/10 bg-white/5 p-3.5 text-xs text-neutral-300">
              Trailers play embedded right here from TMDB. Clicking{' '}
              <span className="font-semibold text-white">Watch Now</span> redirects you directly to{' '}
              <span className="font-semibold text-[#E50914]">netflix.com</span>.
            </div>
          </div>

          <div className="space-y-3 text-xs sm:text-sm">
            {details.cast && (
              <div>
                <span className="text-neutral-400">Cast: </span>
                <span className="text-neutral-200">{details.cast}</span>
              </div>
            )}

            {details.genres?.length > 0 && (
              <div>
                <span className="text-neutral-400">Genres: </span>
                <span className="text-neutral-200">{details.genres.join(', ')}</span>
              </div>
            )}

            <div>
              <span className="text-neutral-400">Type: </span>
              <span className="text-neutral-200">{details.typeLabel || details.type}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {details.tmdbUrl && (
                <a
                  href={details.tmdbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#01B4E4] hover:underline"
                >
                  TMDB Page ↗
                </a>
              )}
              {details.imdbUrl && (
                <a
                  href={details.imdbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#F5C518] hover:underline"
                >
                  IMDb Page ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
