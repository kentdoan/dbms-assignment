import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Heart,
  Loader2,
  MessageCircle,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { feedService, userService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/Avatar';
import { PostImage } from '../components/PostImage';
import { PostDetailModal } from '../components/PostDetailModal';
import { POST_CREATED_EVENT } from '../components/Layout';
import type { PostItem, SuggestionUser } from '../types/api';

export function ExplorePage() {
  const { showToast } = useToast();

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [total, setTotal] = useState(0);
  const [pageIndex, setPageIndex] = useState(1);
  const [loadingPosts, setLoadingPosts] = useState(true);

  const [suggestions, setSuggestions] = useState<SuggestionUser[]>([]);
  const [followedIds, setFollowedIds] = useState<Record<number, boolean>>({});
  const [togglingFollow, setTogglingFollow] = useState<Record<number, boolean>>({});
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);

  const pageSize = 12;

  const loadExplore = useCallback(
    async (page: number, append: boolean) => {
      setLoadingPosts(true);
      try {
        const res = await feedService.getExploreFeed({ pageIndex: page, pageSize });
        setTotal(res.total);
        setPageIndex(res.pageIndex);
        setPosts((prev) => (append ? [...prev, ...res.items] : res.items));
      } catch (err) {
        showToast(extractApiError(err, 'Không thể tải danh sách khám phá'), 'error');
      } finally {
        setLoadingPosts(false);
      }
    },
    [showToast],
  );

  const loadSuggestions = useCallback(async () => {
    try {
      const res = await userService.getSuggestions(8);
      setSuggestions(res);
    } catch {
      // Optional discovery strip
    }
  }, []);

  useEffect(() => {
    loadExplore(1, false);
    loadSuggestions();
  }, [loadExplore, loadSuggestions]);

  useEffect(() => {
    const onPostCreated = () => loadExplore(1, false);
    window.addEventListener(POST_CREATED_EVENT, onPostCreated);
    return () => window.removeEventListener(POST_CREATED_EVENT, onPostCreated);
  }, [loadExplore]);

  const handleToggleFollow = async (targetUserId: number) => {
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
    } catch (err) {
      showToast(extractApiError(err, 'Không thể cập nhật theo dõi'), 'error');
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
  };

  const hasMore = posts.length < total;

  return (
    <div className="space-y-7">
      {/* Neo4j Friend-of-Friends Discovery Cards (API 12: /api/users/suggestions) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0095F6]" />
            <h2 className="text-sm font-semibold text-[#262626]">
              Khám phá bạn bè quanh bạn (Neo4j Friend-of-Friends)
            </h2>
          </div>
          <span className="text-xs text-[#737373]">
            {suggestions.length} gợi ý
          </span>
        </div>

        {suggestions.length === 0 ? (
          <div className="bg-white border border-[#DBDBDB] rounded-lg px-4 py-4 text-xs text-[#737373]">
            Hiện chưa có gợi ý bạn chung mới từ đồ thị Neo4j (bạn đã theo dõi hầu hết mạng lưới bạn bè).
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {suggestions.map((person) => {
              const isFollowed = Boolean(followedIds[person.userId]);
              const busy = Boolean(togglingFollow[person.userId]);
              return (
                <div
                  key={person.userId}
                  className="bg-white border border-[#DBDBDB] rounded-lg p-3.5 flex flex-col items-center text-center gap-2"
                >
                  <Link to={`/profile/${person.userId}`}>
                    <Avatar src={person.avatar_url} alt={person.username} size="lg" ring />
                  </Link>
                  <div className="min-w-0 w-full">
                    <Link
                      to={`/profile/${person.userId}`}
                      className="text-sm font-semibold text-[#262626] hover:underline block truncate"
                    >
                      {person.username}
                    </Link>
                    <p className="text-xs text-[#737373] truncate">
                      {person.full_name || 'Thành viên instaBK'}
                    </p>
                    <p className="text-[11px] text-[#0095F6] font-medium mt-0.5">
                      {person.mutualFollowersCount} bạn chung
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleFollow(person.userId)}
                    className={`w-full py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                      isFollowed
                        ? 'bg-[#EFEFEF] text-[#262626] hover:bg-[#DBDBDB]'
                        : 'bg-[#0095F6] text-white hover:bg-[#1877F2]'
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
      </section>

      {/* Trending Explore Grid (API 25: /api/feed/explore) */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-[#ED4956]" />
          <h2 className="text-sm font-semibold text-[#262626]">
            Bài viết thịnh hành (Explore Feed)
          </h2>
        </div>

        {loadingPosts && posts.length === 0 ? (
          <div className="grid grid-cols-3 gap-1 sm:gap-2">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="aspect-square bg-[#EFEFEF] animate-pulse rounded-sm" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white border border-[#DBDBDB] rounded-lg p-8 text-center text-sm text-[#737373]">
            Chưa có bài viết công khai nào.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1 sm:gap-2">
              {posts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setSelectedPost(post)}
                  className="group relative aspect-square bg-[#EFEFEF] overflow-hidden cursor-pointer focus:outline-none"
                >
                  {post.image_url ? (
                    <PostImage
                      src={post.image_url}
                      alt={post.caption ?? 'Bài viết khám phá'}
                      caption={post.caption}
                      className="group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-white border border-[#DBDBDB] p-3 flex flex-col justify-center items-center text-center">
                      <p className="text-xs font-semibold text-[#262626] mb-1">
                        @{post.user.username}
                      </p>
                      <p className="text-xs text-[#737373] line-clamp-3">
                        {post.caption}
                      </p>
                    </div>
                  )}

                  {/* Instagram Hover Overlay */}
                  <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-5 text-white font-semibold text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <Heart className="w-5 h-5 fill-white" />
                      {post.likes_count}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="w-5 h-5 fill-white" />
                      {post.comments_count}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {hasMore && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  disabled={loadingPosts}
                  onClick={() => loadExplore(pageIndex + 1, true)}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-[#262626] bg-white border border-[#DBDBDB] hover:bg-[#FAFAFA] rounded-lg cursor-pointer"
                >
                  {loadingPosts && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Xem thêm bài viết
                </button>
              </div>
            )}
          </>
        )}
      </section>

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
