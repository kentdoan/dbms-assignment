import { useEffect, useState } from 'react';
import { getInitials } from '../lib/format';

interface AvatarProps {
  src?: string | null;
  alt?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-28 h-28 sm:w-36 sm:h-36 text-2xl sm:text-3xl',
};

export function Avatar({ src, alt, size = 'sm', ring = false, className = '' }: AvatarProps) {
  const [hasError, setHasError] = useState(false);
  const sizeClass = SIZE_CLASSES[size];
  const label = alt || 'User';

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const inner = (
    <div
      className={`${sizeClass} relative rounded-full overflow-hidden bg-gradient-to-tr from-[#0095F6] to-[#6366F1] text-white font-semibold flex items-center justify-center border border-[#DBDBDB] select-none`}
    >
      <span>{getInitials(label)}</span>
      {src && !hasError && (
        <img
          src={src}
          alt={label}
          onError={() => setHasError(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
    </div>
  );

  if (!ring) {
    return <div className={`inline-flex shrink-0 ${className}`}>{inner}</div>;
  }

  return (
    <div
      className={`inline-flex shrink-0 p-[2px] rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] ${className}`}
    >
      <div className="p-[2px] rounded-full bg-white">{inner}</div>
    </div>
  );
}
