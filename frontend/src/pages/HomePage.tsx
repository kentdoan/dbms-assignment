import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Hash, Loader2, Sparkles, UserCheck, UserPlus } from 'lucide-react';
import { feedService, userService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/Avatar';
import { PostCard } from '../components/PostCard';
import { PostDetailModal } from '../components/PostDetailModal';
import { POST_CREATED_EVENT } from '../components/Layout';
import type { PostItem, SuggestionUser, TrendingHashtag } from '../types/api';

export function HomePage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [total, setTotal] = useState(0);
  const [pageIndex, setPageIndex] = useState(1);
  const [loadingFeed, setLoadingFeed] = useState(true);

  const [suggestions, setSuggestions] = useState<SuggestionUser[]>([]);
  const [followedIds, setFollowedIds] = useState<Record<number, boolean>>({});
  const [togglingFollow, setTogglingFollow] = useState<Record<number, boolean>>({});
  const [trendingTags, setTrendingTags] = useState<TrendingHashtag[]>([]);

  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);

  const pageSize = 8;

  const loadFeed = useCallback(
    async (page: number, append: boolean) => {
      setLoadingFeed(true);
      try {
        const res = await feedService.getHomeFeed({ pageIndex: page, pageSize });
        setTotal(res.total);
        setPageIndex(res.pageIndex);
        setPosts((prev) => (append ? [...prev, ...res.items] : res.items));
      } catch (err) {
        showToast(extractApiError(err, 'Không thể tải bảng tin cá nhân'), 'error');
      } finally {
        setLoadingFeed(false);
      }
    },
    [showToast],
  );

  const loadSidebarData = useCallback(async () => {
    try {
      const [sug, tags] = await Promise.all([
        feedService.getFeedSuggestions(5),
        feedService.getTrendingHashtags(8),
      ]);
      setSuggestions(sug);
      setTrendingTags(tags);
    } catch {
      // Non-blocking sidebar widgets
    }
  }, []);

  useEffect(() => {
    loadFeed(1, false);
    loadSidebarData();
  }, [loadFeed, loadSidebarData]);

  useEffect(() => {
    const onPostCreated = () => {
      loadFeed(1, false);
      loadSidebarData();
    };
    window.addEventListener(POST_CREATED_EVENT, onPostCreated);
    return () => window.removeEventListener(POST_CREATED_EVENT, onPostCreated);
  }, [loadFeed, loadSidebarData]);

  const handleToggleSuggestionFollow = async (targetUserId: number) => {
    if (togglingFollow[targetUserId]) return;
    const isFollowed = Boolean(followedIds[targetUserId]);
    setTogglingFollow((prev) => ({ ...prev, [targetUserId]: true }));
    try {
      if (isFollowed) {
        await userService.unfollow(targetUserId);
        setFollowedIds((prev) => ({ ...prev, [targetUserId]: false }));
        showToast('Đã hủy theo dõi');
      } else {
        await userService.follow(targetUserId);
        setFollowedIds((prev) => ({ ...prev, [targetUserId]: true }));
        showToast('Đã theo dõi thành công');
      }
      loadFeed(1, false);
    } catch (err) {
      showToast(extractApiError(err, 'Không thể thay đổi trạng thái theo dõi'), 'error');
    } finally {
      setTogglingFollow((prev) => ({ ...prev, [targetUserId]: false }));
    }
  };

  const handlePostUpdated = (updated: PostItem) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
    if (selectedPost?.id === updated.id) {
      setSelectedPost((prev) => (prev ? { ...prev, ...updated } : null));
    }
  };

  const handlePostDeleted = (postId: number) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setTotal((prev) => Math.max(0, prev - 1));
    loadSidebarData();
  };

  const hasMore = posts.length < total;

  return (
    <div className="flex justify-center gap-12 items-start">
      {/* Center Column: Home Feed */}
      <div className="w-full max-w-[470px] space-y-5">
        {loadingFeed && posts.length === 0 ? (
          <div className="space-y-5">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-white border border-[#DBDBDB] rounded-lg p-4 space-y-3 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#EFEFEF]" />
                  <div className="h-3.5 w-32 rounded bg-[#EFEFEF]" />
                </div>
                <div className="w-full h-72 rounded bg-[#F5F5F5]" />
                <div className="h-3 w-3/4 rounded bg-[#EFEFEF]" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white border border-[#DBDBDB] rounded-lg p-8 text-center space-y-3">
            <Compass className="w-10 h-10 text-[#0095F6] mx-auto" />
            <h2 className="text-base font-semibold text-[#262626]">
              Bảng tin cá nhân của bạn đang trống
            </h2>
            <p className="text-sm text-[#737373]">
              Hãy theo dõi thêm bạn bè ở mục Gợi ý hoặc khám phá các bài viết thịnh hành để xem cập nhật mới nhất.
            </p>
            <div className="pt-2">
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0095F6] hover:bg-[#1877F2] rounded-lg transition"
              >
                Đi tới Khám phá
              </Link>
            </div>
          </div>
        ) : (
          <>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onOpenDetail={(item) => setSelectedPost(item)}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
              />
            ))}

            {hasMore && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  disabled={loadingFeed}
                  onClick={() => loadFeed(pageIndex + 1, true)}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-[#262626] bg-white border border-[#DBDBDB] hover:bg-[#FAFAFA] rounded-lg cursor-pointer"
                >
                  {loadingFeed && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Tải thêm bài viết
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Right Sidebar: Current User + Neo4j Suggestions + Trending Hashtags */}
      <aside className="hidden lg:block w-[310px] shrink-0 space-y-6 pt-2 sticky top-7">
        {/* Current User Summary */}
        {user && (
          <div className="flex items-center justify-between gap-3">
            <Link to={`/profile/${user.id}`} className="flex items-center gap-3 min-w-0">
              <Avatar src={user.avatar_url} alt={user.username} size="md" ring />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#262626] truncate">
                  {user.username}
                </p>
                <p className="text-xs text-[#737373] truncate">
                  {user.full_name || user.account.email}
                </p>
              </div>
            </Link>
            <Link
              to={`/profile/${user.id}`}
              className="text-xs font-semibold text-[#0095F6] hover:text-[#00376B] shrink-0"
            >
              Hồ sơ
            </Link>
          </div>
        )}

        {/* Neo4j Friend-of-Friends Suggestions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#0095F6]" />
              <h3 className="text-xs font-semibold text-[#737373]">
                Gợi ý cho bạn (Neo4j FoF)
              </h3>
            </div>
            <Link
              to="/explore"
              className="text-xs font-semibold text-[#262626] hover:opacity-60"
            >
              Xem tất cả
            </Link>
          </div>

          {suggestions.length === 0 ? (
            <p className="text-xs text-[#8E8E8E]">
              Chưa có gợi ý bạn chung mới từ đồ thị Neo4j.
            </p>
          ) : (
            <div className="space-y-3">
              {suggestions.map((sug) => {
                const isFollowed = Boolean(followedIds[sug.userId]);
                const busy = Boolean(togglingFollow[sug.userId]);
                return (
                  <div
                    key={sug.userId}
                    className="flex items-center justify-between gap-2.5"
                  >
                    <Link
                      to={`/profile/${sug.userId}`}
                      className="flex items-center gap-2.5 min-w-0 flex-1"
                    >
                      <Avatar src={sug.avatar_url} alt={sug.username} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#262626] truncate hover:underline">
                          {sug.username}
                        </p>
                        <p className="text-[11px] text-[#8E8E8E] truncate">
                          {sug.mutualFollowersCount} bạn chung
                          {sug.full_name ? ` • ${sug.full_name}` : ''}
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleSuggestionFollow(sug.userId)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 cursor-pointer ${
                        isFollowed
                          ? 'text-[#737373] hover:text-[#262626]'
                          : 'text-[#0095F6] hover:text-[#00376B]'
                      }`}
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isFollowed ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" /> Đang theo dõi
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" /> Theo dõi
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Trending Hashtags */}
        <div className="bg-white border border-[#DBDBDB] rounded-lg p-3.5 space-y-2.5">
          <div className="flex items-center gap-1.5">
            <Hash className="w-3.5 h-3.5 text-[#0095F6]" />
            <h3 className="text-xs font-semibold text-[#262626]">
              Hashtag thịnh hành
            </h3>
          </div>
          {trendingTags.length === 0 ? (
            <p className="text-xs text-[#8E8E8E]">Chưa có dữ liệu hashtag.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {trendingTags.map((tag) => (
                <Link
                  key={tag.id}
                  to={`/search?keyword=${encodeURIComponent(tag.tag_name)}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-[#F3F4F6] hover:bg-[#E0F2FE] text-[#262626] hover:text-[#0369A1] transition"
                >
                  <span className="font-medium">#{tag.tag_name}</span>
                  <span className="text-[10px] text-[#737373]">({tag.post_count})</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <p className="text-[11px] text-[#A3A3A3] leading-relaxed">
          instaBK • Hệ Quản trị CSDL (HK261 - L01)
          <br />
          PostgreSQL 18 (Prisma ORM) &amp; Neo4j 5.26 LTS
        </p>
      </aside>

      <PostDetailModal
        postId={selectedPost?.id ?? null}
        initialPost={selectedPost}
        onClose={() => setSelectedPost(null)}
        onPostUpdated={handlePostUpdated}
        onPostDeleted={handlePostDeleted}
      />
    </div>
  );
}
