import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Search, X } from 'lucide-react';
import { interactionService, userService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { Avatar } from './Avatar';
import type { UserSummary } from '../types/api';

export type UserListModalMode = 'followers' | 'following' | 'likes';

interface UserListModalProps {
  open: boolean;
  mode: UserListModalMode;
  targetId: number;
  title: string;
  onClose: () => void;
}

export function UserListModal({
  open,
  mode,
  targetId,
  title,
  onClose,
}: UserListModalProps) {
  const [items, setItems] = useState<UserSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [pageIndex, setPageIndex] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 12;

  const fetchList = useCallback(
    async (page: number, kw: string, append: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const res =
          mode === 'followers'
            ? await userService.getFollowers(targetId, {
                pageIndex: page,
                pageSize,
                keyword: kw || undefined,
              })
            : mode === 'following'
              ? await userService.getFollowing(targetId, {
                  pageIndex: page,
                  pageSize,
                  keyword: kw || undefined,
                })
              : await interactionService.getLikes(targetId, {
                  pageIndex: page,
                  pageSize,
                });

        setTotal(res.total);
        setPageIndex(res.pageIndex);
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
      } catch (err) {
        setError(extractApiError(err, 'Không thể tải danh sách người dùng'));
      } finally {
        setLoading(false);
      }
    },
    [mode, targetId],
  );

  useEffect(() => {
    if (!open) return;
    setKeyword('');
    fetchList(1, '', false);
  }, [open, fetchList]);

  useEffect(() => {
    if (!open || mode === 'likes') return;
    const timer = window.setTimeout(() => {
      fetchList(1, keyword, false);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [keyword, open, mode, fetchList]);

  if (!open) return null;

  const hasMore = items.length < total;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-xl border border-[#DBDBDB] shadow-xl overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#DBDBDB] flex items-center justify-between">
          <div className="w-6" />
          <h3 className="font-semibold text-sm text-[#262626]">
            {title} ({total})
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#262626] hover:opacity-60 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search input for followers/following */}
        {mode !== 'likes' && (
          <div className="p-3 border-b border-[#EFEFEF]">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8E8E8E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm kiếm theo username hoặc họ tên..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#EFEFEF] rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#DBDBDB]"
              />
            </div>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#EFEFEF]">
          {error && (
            <p className="p-4 text-center text-sm text-[#ED4956]">{error}</p>
          )}

          {!loading && !error && items.length === 0 && (
            <p className="p-8 text-center text-sm text-[#737373]">
              Chưa có người dùng nào trong danh sách này.
            </p>
          )}

          {items.map((person) => (
            <div
              key={person.id}
              className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#FAFAFA]"
            >
              <Link
                to={`/profile/${person.id}`}
                onClick={onClose}
                className="flex items-center gap-3 min-w-0 flex-1"
              >
                <Avatar src={person.avatar_url} alt={person.username} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#262626] truncate">
                    {person.username}
                  </p>
                  <p className="text-xs text-[#737373] truncate">
                    {person.full_name || 'Thành viên instaBK'}
                  </p>
                </div>
              </Link>
              <Link
                to={`/profile/${person.id}`}
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#EFEFEF] hover:bg-[#DBDBDB] text-[#262626] shrink-0 transition"
              >
                Xem hồ sơ
              </Link>
            </div>
          ))}

          {loading && (
            <div className="py-5 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#8E8E8E]" />
            </div>
          )}

          {hasMore && !loading && (
            <div className="p-3 text-center">
              <button
                type="button"
                onClick={() => fetchList(pageIndex + 1, keyword, true)}
                className="text-xs font-semibold text-[#0095F6] hover:text-[#1877F2] cursor-pointer"
              >
                Tải thêm người dùng
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
