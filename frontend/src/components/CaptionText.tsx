import { Fragment } from 'react';
import { Link } from 'react-router-dom';

interface CaptionTextProps {
  text?: string | null;
}

export function CaptionText({ text }: CaptionTextProps) {
  if (!text) return null;

  const tokens = text.split(/(#[a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/g);

  return (
    <span className="whitespace-pre-wrap break-words">
      {tokens.map((part, idx) => {
        if (part.startsWith('#') && part.length > 1) {
          const tag = part.slice(1).toLowerCase();
          return (
            <Link
              key={`${idx}-${tag}`}
              to={`/search?keyword=${encodeURIComponent(tag)}`}
              className="text-[#00376B] hover:underline font-medium"
            >
              {part}
            </Link>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </span>
  );
}
