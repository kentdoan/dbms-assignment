export function formatRelativeTime(isoDate?: string | null): string {
  if (!isoDate) return 'Vừa xong';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Vừa xong';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Vừa xong';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;

  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function extractHashtagsFromCaption(caption: string): string[] {
  const matches = caption.match(/#([a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/g);
  if (!matches) return [];
  const unique = new Set<string>();
  for (const raw of matches) {
    const clean = raw.slice(1).toLowerCase().trim();
    if (clean) unique.add(clean);
  }
  return Array.from(unique);
}

export function getInitials(label?: string | null): string {
  const clean = (label ?? '').trim();
  if (!clean) return 'IB';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}
