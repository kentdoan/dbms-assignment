import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Grid3X3,
  Hash,
  Heart,
  LayoutList,
  Loader2,
  MessageCircle,
  Search,
  X,
} from 'lucide-react';
import { feedService, postService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/Avatar';
import { CaptionText } from '../components/CaptionText';
import { PostImage } from '../components/PostImage';
import { PostDetailModal } from '../components/PostDetailModal';
import { POST_CREATED_EVENT } from '../components/Layout';
import type { PostItem, TrendingHashtag } from '../types/api';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialKeyword = searchParams.get('keyword') ?? '';
  const [inputValue, setInputValue] = useState(initialKeyword);
  const [activeKeyword, setActiveKeyword] = useState(initialKeyword);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [total, setTotal] = useState(0);
  const [pageIndex, setPageIndex] = useState(1);
  const [loading, setLoading] = useState(true);
  const [trendingTags, setTrendingTags] = useState<TrendingHashtag[]>([]);
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);

  const pageSize = 12;

  const fetchPosts = useCallback(
    async (kw: string, page: number, append: boolean) => {
      setLoading(true);
      try {
        const res = await postService.getPosts({
          keyword: kw.trim() || undefined,
          pageIndex: page,
          pageSize,
        });
        setTotal(res.total);
        setPageIndex(res.pageIndex);
        setPosts((prev) => (append ? [...prev, ...res.items] : res.items));
      } catch (err) {
        showToast(extractApiError(err, 'Không thể tìm kiếm bài viết'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    const paramKw = searchParams.get('keyword') ?? '';
    setInputValue(paramKw);
    setActiveKeyword(paramKw);
    fetchPosts(paramKw, 1, false);
  }, [searchParams, fetchPosts]);

  useEffect(() => {
    feedService
      .getTrendingHashtags(10)
      .then(setTrendingTags)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onPostCreated = () => fetchPosts(activeKeyword, 1, false);
    window.addEventListener(POST_CREATED_EVENT, onPostCreated);
    return () => window.removeEventListener(POST_CREATED_EVENT, onPostCreated);
  }, [activeKeyword, fetchPosts]);

  const applyKeyword = (kw: string) => {
    const trimmed = kw.trim();
    if (trimmed) {
      setSearchParams({ keyword: trimmed });
    } else {
      setSearchParams({});
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    applyKeyword(inputValue);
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
    <div className="space-y-6">
      {/* Search Header Card */}
      <div className="bg-white border border-[#DBDBDB] rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-[#262626]">
              Tìm kiếm bài viết &amp; Hashtags
            </h1>
            <p className="text-xs text-[#737373]">
              Tìm kiếm nội dung caption công khai qua PostgreSQL (GET /api/posts)
            </p>
          </div>

          <div className="inline-flex items-center border border-[#DBDBDB] rounded-lg p-0.5 bg-[#FAFAFA] self-start">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-[#262626] shadow-xs' : 'text-[#737373]'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" /> Lưới ảnh
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-[#262626] shadow-xs' : 'text-[#737373]'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" /> Danh sách
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8E8E8E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhập từ khóa trong caption hoặc hashtag (ví dụ: hcmut, dbms, travel)..."
              className="w-full pl-9 pr-9 py-2 text-sm bg-[#EFEFEF] rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#DBDBDB]"
            />
            {inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue('');
                  applyKeyword('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8E8E] hover:text-[#262626] cursor-pointer"
                aria-label="Xóa từ khóa"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0095F6] hover:bg-[#1877F2] rounded-lg transition cursor-pointer"
          >
            Tìm kiếm
          </button>
        </form>

        {/* Trending Hashtag Pills */}
        {trendingTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#737373] mr-1">
              <Hash className="w-3.5 h-3.5" /> Phổ biến:
            </span>
            {trendingTags.map((tag) => {
              const selected = activeKeyword.toLowerCase() === tag.tag_name.toLowerCase();
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => applyKeyword(selected ? '' : tag.tag_name)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                    selected
                      ? 'bg-[#0095F6] text-white'
                      : 'bg-[#F3F4F6] text-[#262626] hover:bg-[#E0F2FE] hover:text-[#0369A1]'
                  }`}
                >
                  #{tag.tag_name} ({tag.post_count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-[#737373] px-1">
        <span>
          {activeKeyword
            ? `Kết quả cho từ khóa "${activeKeyword}": ${total} bài viết`
            : `Tất cả bài viết công khai: ${total} bài viết`}
        </span>
      </div>

      {/* Results Body */}
      {loading && posts.length === 0 ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#8E8E8E]" />
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white border border-[#DBDBDB] rounded-lg p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#262626]">
            Không tìm thấy bài viết phù hợp
          </p>
          <p className="text-xs text-[#737373]">
            Hãy thử một từ khóa khác hoặc chọn từ danh sách hashtag thịnh hành phía trên.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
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
                  alt={post.caption ?? 'Bài viết'}
                  caption={post.caption}
                  className="group-hover:scale-105 transition duration-300"
                />
              ) : (
                <div className="w-full h-full bg-white border border-[#DBDBDB] p-3 flex flex-col justify-center items-center text-center">
                  <p className="text-xs font-semibold text-[#262626] mb-1">
                    @{post.user.username}
                  </p>
                  <p className="text-xs text-[#737373] line-clamp-3">{post.caption}</p>
                </div>
              )}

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
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="bg-white border border-[#DBDBDB] rounded-lg p-4 flex flex-col sm:flex-row gap-4"
            >
              {post.image_url && (
                <button
                  type="button"
                  onClick={() => setSelectedPost(post)}
                  className="w-full sm:w-44 h-44 shrink-0 rounded-md overflow-hidden bg-[#EFEFEF] cursor-pointer"
                >
                  <PostImage
                    src={post.image_url}
                    alt={post.caption ?? 'Bài viết'}
                    caption={post.caption}
                  />
                </button>
              )}
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/profile/${post.user.id}`}
                      className="flex items-center gap-2 min-w-0"
                    >
                      <Avatar src={post.user.avatar_url} alt={post.user.username} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#262626] truncate hover:underline">
                          {post.user.username}
                        </p>
                        <p className="text-[11px] text-[#8E8E8E]">
                          {formatRelativeTime(post.created_at)}
                        </p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setSelectedPost(post)}
                      className="text-xs font-semibold text-[#0095F6] hover:underline cursor-pointer shrink-0"
                    >
                      Mở bài viết
                    </button>
                  </div>

                  <div className="text-sm text-[#262626]">
                    <CaptionText text={post.caption} />
                  </div>

                  {post.hashtags && post.hashtags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {post.hashtags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => applyKeyword(tag)}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#00376B] hover:bg-[#E0F2FE] cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-[#737373] pt-2 border-t border-[#EFEFEF]">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-4 h-4 text-[#ED4956]" /> {post.likes_count} lượt thích
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="w-4 h-4" /> {post.comments_count} bình luận
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {hasMore && (
        <div className="text-center pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={() => fetchPosts(activeKeyword, pageIndex + 1, true)}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-[#262626] bg-white border border-[#DBDBDB] hover:bg-[#FAFAFA] rounded-lg cursor-pointer"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Tải thêm kết quả
          </button>
        </div>
      )}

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
