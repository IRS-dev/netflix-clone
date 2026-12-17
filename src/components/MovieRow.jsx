import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieCard from './MovieCard';

export default function MovieRow({
  title,
  items = [],
  onPlayTrailer,
  onMoreInfo,
  isInMyList,
  onToggleMyList,
}) {
  const rowRef = useRef(null);

  if (!items.length) return null;

  const scroll = (direction) => {
    if (!rowRef.current) return;
    const { clientWidth } = rowRef.current;
    const offset = direction === 'left' ? -clientWidth * 0.78 : clientWidth * 0.78;
    rowRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section className="relative group/row py-3 sm:py-4">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        <h2 className="mb-2 sm:mb-3 text-base sm:text-xl font-bold tracking-tight text-white/95">
          {title}
        </h2>
      </div>

      <div className="relative mx-auto max-w-[1600px]">
        {/* Left Scroll Button */}
        <button
          type="button"
          onClick={() => scroll('left')}
          className="hidden md:flex absolute left-2 top-1/2 z-30 -translate-y-1/2 h-12 w-12 items-center justify-center rounded-full bg-black/75 border border-white/15 text-white opacity-0 group-hover/row:opacity-100 hover:bg-black hover:scale-105 transition cursor-pointer"
          aria-label={`Scroll ${title} left`}
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        {/* Horizontal Carousel */}
        <div
          ref={rowRef}
          className="no-scrollbar flex gap-3 sm:gap-4 overflow-x-auto px-4 sm:px-8 lg:px-12 py-2 sm:py-3 scroll-smooth snap-x snap-mandatory sm:snap-none"
        >
          {items.map((item) => (
            <MovieCard
              key={item.id}
              item={item}
              onPlayTrailer={onPlayTrailer}
              onMoreInfo={onMoreInfo}
              saved={isInMyList(item.id)}
              onToggleMyList={onToggleMyList}
            />
          ))}
        </div>

        {/* Right Scroll Button */}
        <button
          type="button"
          onClick={() => scroll('right')}
          className="hidden md:flex absolute right-2 top-1/2 z-30 -translate-y-1/2 h-12 w-12 items-center justify-center rounded-full bg-black/75 border border-white/15 text-white opacity-0 group-hover/row:opacity-100 hover:bg-black hover:scale-105 transition cursor-pointer"
          aria-label={`Scroll ${title} right`}
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
    </section>
  );
}
