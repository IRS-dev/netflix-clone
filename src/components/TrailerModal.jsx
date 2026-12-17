import { useEffect, useState } from 'react';
import { X, ExternalLink, Star, Loader2, Youtube, Film } from 'lucide-react';
import { fetchTrailer, getNetflixRedirectUrl } from '../api';

export default function TrailerModal({ item, onClose }) {
  const [embedUrl, setEmbedUrl] = useState(null);
  const [trailerName, setTrailerName] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!item) return;

    let cancelled = false;

    async function loadTrailer() {
      setLoading(true);
      setEmbedUrl(null);
      setTrailerName('');
      setFallbackUrl(null);

      if (item.trailerId) {
        setEmbedUrl(
          `https://www.youtube.com/embed/${item.trailerId}?autoplay=1&rel=0&modestbranding=1`
        );
        setTrailerName(item.trailerName || 'Official Trailer');
        setLoading(false);
        return;
      }

      try {
        const data = await fetchTrailer(item.mediaType || 'movie', item.tmdbId, item.title);
        if (cancelled) return;
        if (data.embedUrl) {
          setEmbedUrl(data.embedUrl);
          setTrailerName(data.name || 'Official Trailer');
        } else {
          setFallbackUrl(data.youtubeSearchUrl);
        }
      } catch {
        if (!cancelled) {
          setFallbackUrl(
            `https://www.youtube.com/results?search_query=${encodeURIComponent(
              `${item.title} official trailer`
            )}`
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTrailer();
    return () => {
      cancelled = true;
    };
  }, [item]);

  if (!item) return null;

  const netflixUrl = getNetflixRedirectUrl(item);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-xl border border-white/15 bg-[#181818] shadow-2xl shadow-black"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-netflix text-2xl leading-none text-[#E50914]">N</span>
            <div className="min-w-0">
              <h3 className="truncate text-base sm:text-lg font-bold text-white">
                {item.title} — {trailerName || 'Official Trailer'}
              </h3>
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                {item.year && <span>{item.year}</span>}
                {item.rating && (
                  <span className="inline-flex items-center gap-1 text-[#01B4E4] font-semibold">
                    <Star className="h-3 w-3 fill-[#01B4E4]" />
                    TMDB {item.rating}
                  </span>
                )}
                {item.typeLabel && <span className="text-neutral-500">• {item.typeLabel}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            aria-label="Close trailer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 16:9 Embedded Trailer Player */}
        <div className="relative aspect-video w-full bg-black">
          {loading ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-neutral-300">
              <Loader2 className="h-10 w-10 animate-spin text-[#E50914]" />
              <p className="text-sm font-medium">Loading official TMDB trailer...</p>
            </div>
          ) : embedUrl ? (
            <iframe
              src={embedUrl}
              title={`${item.title} Official Trailer`}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
              <Film className="h-12 w-12 text-neutral-500" />
              <div>
                <p className="text-base font-semibold text-white">
                  No official trailer video found on TMDB for this title
                </p>
                <p className="mt-1 text-sm text-neutral-400">
                  You can search the trailer on YouTube or jump straight to Netflix.
                </p>
              </div>
              {fallbackUrl && (
                <a
                  href={fallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-sm font-bold text-black hover:bg-neutral-200 transition"
                >
                  <Youtube className="h-4 w-4 text-red-600" />
                  Search Trailer on YouTube
                </a>
              )}
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#141414] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-neutral-400">
            <span>Want to watch the full {item.mediaType === 'tv' ? 'series' : 'movie'}?</span>
            {item.tmdbUrl && (
              <a
                href={item.tmdbUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#01B4E4] hover:underline"
              >
                View on TMDB ↗
              </a>
            )}
          </div>

          <a
            href={netflixUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#E50914]/30 hover:bg-[#f6121d] transition"
          >
            <ExternalLink className="h-4 w-4" />
            Watch Now on Netflix
          </a>
        </div>
      </div>
    </div>
  );
}
