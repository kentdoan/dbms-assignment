import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Heart,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
} from 'lucide-react';
import { interactionService, postService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from './Avatar';
import { CaptionText } from './CaptionText';
import { PostImage } from './PostImage';
import { UserListModal } from './UserListModal';
import type { PostItem } from '../types/api';

interface PostCardProps {
  post: PostItem;
  onOpenDetail: (post: PostItem) => void;
  onPostUpdated: (updated: PostItem) => void;
  onPostDeleted: (postId: number) => void;
}

export function PostCard({
  post,
  onOpenDetail,
  onPostUpdated,
  onPostDeleted,
}: PostCardProps) {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [captionDraft, setCaptionDraft] = useState(post.caption ?? '');
  const [saving, setSaving] = useState(false);
  const [liking, setLiking] = useState(false);
  const [quickComment, setQuickComment] = useState('');
  const [commenting, setCommenting] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);

  const isOwner = Boolean(user && user.id === post.user.id);
  const canDelete = isOwner || isAdmin;

  const handleToggleLike = async () => {
    if (liking) return;
    setLiking(true);
    const liked = Boolean(post.is_liked);
    try {
      if (liked) {
        await interactionService.unlikePost(post.id);
        onPostUpdated({
          ...post,
          is_liked: false,
          likes_count: Math.max(0, post.likes_count - 1),
        });
      } else {
        await interactionService.likePost(post.id);
        onPostUpdated({
          ...post,
          is_liked: true,
          likes_count: post.likes_count + 1,
        });
      }
    } catch (err) {
      showToast(extractApiError(err, 'Không thể thực hiện thao tác thích'), 'error');
    } finally {
      setLiking(false);
    }
  };

  const handleQuickComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickComment.trim() || commenting) return;
    setCommenting(true);
    try {
      await postService.addComment(post.id, { content: quickComment.trim() });
      setQuickComment('');
      onPostUpdated({
        ...post,
        comments_count: post.comments_count + 1,
      });
      showToast('Đã thêm bình luận');
    } catch (err) {
      showToast(extractApiError(err, 'Không thể đăng bình luận'), 'error');
    } finally {
      setCommenting(false);
    }
  };

  const handleSaveCaption = async () => {
    if (!captionDraft.trim() || saving) return;
    setSaving(true);
    try {
      const updated = await postService.updatePost(post.id, {
        caption: captionDraft.trim(),
      });
      onPostUpdated({ ...post, ...updated, is_liked: post.is_liked });
      setEditing(false);
      showToast('Đã cập nhật bài viết');
    } catch (err) {
      showToast(extractApiError(err, 'Không thể chỉnh sửa bài viết'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setMenuOpen(false);
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài viết này?')) return;
    try {
      await postService.deletePost(post.id);
      onPostDeleted(post.id);
      showToast('Đã xóa bài viết');
    } catch (err) {
      showToast(extractApiError(err, 'Không thể xóa bài viết'), 'error');
    }
  };

  return (
    <>
      <article className="bg-white border border-[#DBDBDB] rounded-lg overflow-hidden">
        {/* Card Header */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <Link to={`/profile/${post.user.id}`} className="flex items-center gap-2.5 min-w-0">
            <Avatar src={post.user.avatar_url} alt={post.user.username} size="sm" ring />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-[#262626] truncate hover:opacity-75">
                  {post.user.username}
                </span>
                <span className="text-[#8E8E8E] text-xs">•</span>
                <span className="text-xs text-[#737373] shrink-0">
                  {formatRelativeTime(post.created_at)}
                </span>
              </div>
              {post.user.full_name && (
                <p className="text-[11px] text-[#737373] truncate">{post.user.full_name}</p>
              )}
            </div>
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="p-1.5 text-[#262626] hover:bg-[#FAFAFA] rounded-full cursor-pointer"
              aria-label="Tùy chọn bài viết"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1 w-44 bg-white border border-[#DBDBDB] rounded-lg shadow-lg py-1 z-20 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenDetail(post);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-[#FAFAFA] text-[#262626] cursor-pointer"
                >
                  Xem chi tiết bài viết
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setCaptionDraft(post.caption ?? '');
                      setEditing(true);
                    }}
                    className="w-full text-left px-3.5 py-2 hover:bg-[#FAFAFA] text-[#262626] flex items-center gap-2 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Chỉnh sửa caption
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="w-full text-left px-3.5 py-2 hover:bg-[#FEF2F2] text-[#ED4956] flex items-center gap-2 font-medium cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa bài viết
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Media */}
        {post.image_url && (
          <div
            className="aspect-[4/3] bg-[#F5F5F5] border-y border-[#EFEFEF] cursor-pointer overflow-hidden"
            onClick={() => onOpenDetail(post)}
          >
            <PostImage
              src={post.image_url}
              alt={post.caption ?? 'Ảnh bài viết'}
              caption={post.caption}
            />
          </div>
        )}

        {/* Action Bar */}
        <div className="px-3.5 pt-2.5 pb-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                disabled={liking}
                onClick={handleToggleLike}
                className="hover:opacity-70 transition cursor-pointer"
                aria-label={post.is_liked ? 'Bỏ thích' : 'Thích'}
              >
                <Heart
                  className={`w-6 h-6 ${
                    post.is_liked ? 'fill-[#ED4956] text-[#ED4956]' : 'text-[#262626]'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => onOpenDetail(post)}
                className="hover:opacity-70 transition cursor-pointer"
                aria-label="Mở bình luận"
              >
                <MessageCircle className="w-6 h-6 text-[#262626]" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenDetail(post)}
              className="text-xs font-medium text-[#737373] hover:text-[#262626] cursor-pointer"
            >
              Chi tiết
            </button>
          </div>

          {/* Likes Count (Clickable to open Likes modal - API 23) */}
          <div>
            <button
              type="button"
              onClick={() => setLikesOpen(true)}
              className="text-sm font-semibold text-[#262626] hover:underline cursor-pointer"
            >
              {post.likes_count.toLocaleString('vi-VN')} lượt thích
            </button>
          </div>

          {/* Caption or inline edit */}
          {editing ? (
            <div className="space-y-2 pt-1">
              <textarea
                rows={3}
                value={captionDraft}
                onChange={(e) => setCaptionDraft(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#DBDBDB] rounded-lg focus:outline-none focus:border-[#0095F6]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveCaption}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#0095F6] text-white rounded-md hover:bg-[#1877F2] cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  Lưu thay đổi
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#EFEFEF] text-[#262626] rounded-md cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <div className="text-sm text-[#262626] leading-relaxed">
              <Link
                to={`/profile/${post.user.id}`}
                className="font-semibold mr-1.5 hover:underline"
              >
                {post.user.username}
              </Link>
              <CaptionText text={post.caption} />
            </div>
          )}

          {/* View comments link */}
          {post.comments_count > 0 && (
            <button
              type="button"
              onClick={() => onOpenDetail(post)}
              className="text-xs text-[#737373] hover:text-[#262626] cursor-pointer block"
            >
              Xem tất cả {post.comments_count} bình luận
            </button>
          )}
        </div>

        {/* Quick Comment Form */}
        <form
          onSubmit={handleQuickComment}
          className="px-3.5 py-2 border-t border-[#EFEFEF] flex items-center gap-2"
        >
          <input
            type="text"
            value={quickComment}
            onChange={(e) => setQuickComment(e.target.value)}
            placeholder="Thêm bình luận..."
            className="flex-1 text-sm bg-transparent focus:outline-none text-[#262626] placeholder:text-[#8E8E8E]"
          />
          {quickComment.trim().length > 0 && (
            <button
              type="submit"
              disabled={commenting}
              className="text-sm font-semibold text-[#0095F6] hover:text-[#1877F2] disabled:opacity-50 cursor-pointer"
            >
              {commenting ? 'Đang gửi...' : 'Đăng'}
            </button>
          )}
        </form>
      </article>

      <UserListModal
        open={likesOpen}
        mode="likes"
        targetId={post.id}
        title="Người đã thích bài viết"
        onClose={() => setLikesOpen(false)}
      />
    </>
  );
}
