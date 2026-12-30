import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { getCategoryFallbackImage, getProductImageUrl } from '../utils/productImages';

interface ProductThumbnailProps {
  name: string;
  category: string;
  imageUrl?: string;
  aspectClass?: string;
  className?: string;
}

export function ProductThumbnail({
  name,
  category,
  imageUrl,
  aspectClass = 'aspect-square',
  className = '',
}: ProductThumbnailProps) {
  const primarySrc = getProductImageUrl({ imageUrl, category });
  const fallbackSrc = getCategoryFallbackImage(category);
  const [src, setSrc] = useState(primarySrc);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(primarySrc);
    setFailed(false);
  }, [primarySrc]);

  const handleError = () => {
    if (src !== fallbackSrc) {
      setSrc(fallbackSrc);
    } else {
      setFailed(true);
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden bg-surface-muted ${aspectClass} ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleError}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-2 bg-gradient-to-br from-brand-soft to-surface-muted text-brand">
          <Package className="w-6 h-6 opacity-70" />
        </div>
      )}
    </div>
  );
}
