import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface PostImageProps {
  src?: string | null;
  alt?: string;
  caption?: string | null;
  className?: string;
  compact?: boolean;
  fit?: 'cover' | 'contain';
}

export function PostImage({
  src,
  alt = 'Hình ảnh bài viết',
  caption,
  className = '',
  compact = false,
  fit = 'cover',
}: PostImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#F8FAFC] to-[#EEF2FF] flex flex-col items-center justify-center text-center p-3 text-[#64748B] ${className}`}
      >
        <ImageOff className={compact ? 'w-4 h-4 opacity-70' : 'w-7 h-7 mb-2 opacity-60'} />
        {!compact && (
          <p className="text-xs font-medium text-[#475569] max-w-xs line-clamp-2">
            {caption || 'Không thể tải hình ảnh từ đường dẫn này'}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#F3F4F6] ${className}`}>
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className={`w-full h-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
      />
    </div>
  );
}
