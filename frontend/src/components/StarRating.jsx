import { Star } from 'lucide-react';

export default function StarRating({
  rating = 0,
  max = 5,
  size = 15,
  interactive = false,
  onChange,
}) {
  const numericRating = Number(rating || 0);

  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`Đánh giá ${numericRating.toFixed(1)}/${max} sao`}
    >
      {Array.from({ length: max }, (_, idx) => {
        const starValue = idx + 1;
        const filled = starValue <= Math.round(numericRating);

        if (interactive) {
          return (
            <button
              key={starValue}
              type="button"
              onClick={() => onChange?.(starValue)}
              className="min-w-8 min-h-8 inline-flex items-center justify-center rounded-md hover:bg-amber-100/70 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
              aria-label={`Chọn ${starValue} sao`}
              aria-pressed={starValue === Math.round(numericRating)}
            >
              <Star
                size={size}
                strokeWidth={1.75}
                className={
                  filled
                    ? 'fill-[#E09F2D] text-[#C87D1A]'
                    : 'text-[#8C8375] hover:text-[#E09F2D]'
                }
              />
            </button>
          );
        }

        return (
          <Star
            key={starValue}
            size={size}
            strokeWidth={1.75}
            aria-hidden="true"
            className={filled ? 'fill-[#E09F2D] text-[#C87D1A]' : 'text-[#8C8375]'}
          />
        );
      })}
    </div>
  );
}
