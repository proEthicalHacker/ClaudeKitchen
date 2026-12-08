import { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';

interface DishImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
}

export function DishImage({
  src,
  alt,
  className = '',
  aspectClassName = 'aspect-[4/3]',
}: DishImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3F2EE] text-[#63615C] ${aspectClassName} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Utensils className="mb-2 h-7 w-7 text-[#9A968E]" strokeWidth={1.5} />
        <span className="px-4 text-center text-xs font-medium text-[#63615C]">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F3F2EE] ${aspectClassName}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    </div>
  );
}
