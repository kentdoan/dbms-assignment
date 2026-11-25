import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Heart,
  Loader2,
  MessageCircle,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import {
  interactionService,
  postService,
} from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from './Avatar';
import { CaptionText } from './CaptionText';
import { PostImage } from './PostImage';
import { UserListModal } from './UserListModal';
import type { CommentItem, PostItem } from '../types/api';

interface PostDetailModalProps {
  postId: number | null;
  initialPost?: PostItem | null;
  onClose: () => void;
  onPostUpdated?: (updated: PostItem) => void;
  onPostDeleted?: (postId: number) => void;
}

export function PostDetailModal({
  postId,
  initialPost = null,
  onClose,
  onPostUpdated,
  onPostDeleted,
}: PostDetailModalProps) {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const commentInputRef = useRef<HTMLInputElement | null>(null);

  const [post, setPost] = useState<PostItem | null>(initialPost);
  const [loadingPost, setLoadingPost] = useState(false);

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [commentsPage, setCommentsPage] = useState(1);
  const [loadingComments, setLoadingComments] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [isEditingCaption, setIsEditingCaption] = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [savingCaption, setSavingCaption] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [liking, setLiking] = useState(false);
  const [likesModalOpen, setLikesModalOpen] = useState(false);

  const loadComments = useCallback(
    async (targetPostId: number, page: number, append: boolean) => {
      setLoadingComments(true);
      try {
        const res = await postService.getComments(targetPostId, {
          pageIndex: page,
          pageSize: 15,
        });
        setCommentsTotal(res.total);
        setCommentsPage(res.pageIndex);
        setComments((prev) => (append ? [...prev, ...res.items] : res.items));
      } catch (err) {
        showToast(extractApiError(err, 'Không thể tải bình luận'), 'error');
      } finally {
        setLoadingComments(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    if (!postId) return;
    let active = true;
    setPost(initialPost);
    setIsEditingCaption(false);
    setLoadingPost(true);

    postService
      .getPostById(postId)
      .then((detail) => {
        if (!active) return;
        setPost(detail);
        setEditCaption(detail.caption ?? '');
        onPostUpdated?.(detail);
      })
      .catch((err) => {
        if (active) {
          showToast(extractApiError(err, 'Không thể tải chi tiết bài viết'), 'error');
        }
      })
      .finally(() => {
        if (active) setLoadingPost(false);
      });

    loadComments(postId, 1, false);
    return () => {
      active = false;
    };
  }, [postId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!postId) return null;

  const isPostOwner = Boolean(user && post && user.id === post.user.id);
  const canDeletePost = isPostOwner || isAdmin;

  const handleToggleLike = async () => {
    if (!post || liking) return;
    setLiking(true);
    const currentlyLiked = Boolean(post.is_liked);
    try {
      if (currentlyLiked) {
        await interactionService.unlikePost(post.id);
        const updated: PostItem = {
          ...post,
          is_liked: false,
          likes_count: Math.max(0, post.likes_count - 1),
        };
        setPost(updated);
        onPostUpdated?.(updated);
      } else {
        await interactionService.likePost(post.id);
        const updated: PostItem = {
          ...post,
          is_liked: true,
          likes_count: post.likes_count + 1,
        };
        setPost(updated);
        onPostUpdated?.(updated);
      }
    } catch (err) {
      showToast(extractApiError(err, 'Không thể cập nhật trạng thái thích'), 'error');
    } finally {
      setLiking(false);
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!post || !commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      const created = await postService.addComment(post.id, {
        content: commentText.trim(),
      });
      setComments((prev) => [created, ...prev]);
      setCommentsTotal((prev) => prev + 1);
      setCommentText('');
      const updated: PostItem = {
        ...post,
        comments_count: post.comments_count + 1,
      };
      setPost(updated);
      onPostUpdated?.(updated);
    } catch (err) {
      showToast(extractApiError(err, 'Không thể đăng bình luận'), 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!post) return;
    try {
      await postService.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setCommentsTotal((prev) => Math.max(0, prev - 1));
      const updated: PostItem = {
        ...post,
        comments_count: Math.max(0, post.comments_count - 1),
      };
      setPost(updated);
      onPostUpdated?.(updated);
      showToast('Đã xóa bình luận');
    } catch (err) {
      showToast(extractApiError(err, 'Không thể xóa bình luận'), 'error');
    }
  };

  const handleSaveCaption = async () => {
    if (!post || !editCaption.trim() || savingCaption) return;
    setSavingCaption(true);
    try {
      const updated = await postService.updatePost(post.id, {
        caption: editCaption.trim(),
      });
      const merged: PostItem = {
        ...post,
        ...updated,
        is_liked: post.is_liked,
      };
      setPost(merged);
      onPostUpdated?.(merged);
      setIsEditingCaption(false);
      showToast('Đã cập nhật nội dung bài viết');
    } catch (err) {
      showToast(extractApiError(err, 'Không thể cập nhật bài viết'), 'error');
    } finally {
      setSavingCaption(false);
    }
  };

  const handleDeletePost = async () => {
    if (!post || deletingPost) return;
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài viết này không?')) return;
    setDeletingPost(true);
    try {
      await postService.deletePost(post.id);
      showToast('Đã xóa bài viết thành công');
      onPostDeleted?.(post.id);
      onClose();
    } catch (err) {
      showToast(extractApiError(err, 'Không thể xóa bài viết'), 'error');
    } finally {
      setDeletingPost(false);
    }
  };

  const hasMoreComments = comments.length < commentsTotal;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-2 sm:p-6"
        onClick={onClose}
      >
        <button
          type="button"
          onClick={onClose}
          className="fixed top-4 right-4 text-white hover:opacity-75 z-50 cursor-pointer"
          aria-label="Đóng chi tiết"
        >
          <X className="w-7 h-7" />
        </button>

        <div
          className="w-full max-w-4xl bg-white rounded-xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Left: Post image */}
          <div className="md:w-[55%] bg-[#0F0F0F] flex items-center justify-center min-h-[260px] max-h-[45vh] md:max-h-[90vh]">
            {post?.image_url ? (
              <PostImage
                src={post.image_url}
                alt={post.caption ?? 'Hình ảnh bài viết'}
                caption={post.caption}
                className="w-full h-full max-h-[45vh] md:max-h-[90vh]"
                fit="contain"
              />
            ) : (
              <div className="p-8 text-center text-white/80 text-sm">
                {loadingPost ? (
                  <Loader2 className="w-7 h-7 animate-spin mx-auto" />
                ) : (
                  <p className="max-w-xs mx-auto leading-relaxed">
                    {post?.caption || 'Bài viết không có hình ảnh'}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right: Metadata + Comments */}
          <div className="md:w-[45%] flex flex-col bg-white min-h-[340px] max-h-[50vh] md:max-h-[90vh]">
            {/* Author header */}
            <div className="px-4 py-3 border-b border-[#EFEFEF] flex items-center justify-between gap-2">
              {post ? (
                <Link
                  to={`/profile/${post.user.id}`}
                  onClick={onClose}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <Avatar src={post.user.avatar_url} alt={post.user.username} size="sm" ring />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#262626] truncate">
                      {post.user.username}
                    </p>
                    {post.user.full_name && (
                      <p className="text-[11px] text-[#737373] truncate">
                        {post.user.full_name}
                      </p>
                    )}
                  </div>
                </Link>
              ) : (
                <div className="h-8 w-32 bg-[#EFEFEF] rounded animate-pulse" />
              )}

              {post && (
                <div className="flex items-center gap-1.5">
                  {isPostOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditCaption(post.caption ?? '');
                        setIsEditingCaption((v) => !v);
                      }}
                      title="Chỉnh sửa caption"
                      className="p-1.5 text-[#525252] hover:text-[#262626] hover:bg-[#FAFAFA] rounded-lg cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  {canDeletePost && (
                    <button
                      type="button"
                      disabled={deletingPost}
                      onClick={handleDeletePost}
                      title="Xóa bài viết"
                      className="p-1.5 text-[#ED4956] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Caption + Comments scroll container */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
              {post && (
                <div className="flex items-start gap-2.5">
                  <Avatar src={post.user.avatar_url} alt={post.user.username} size="sm" />
                  <div className="flex-1 min-w-0 text-sm">
                    {isEditingCaption ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={editCaption}
                          onChange={(e) => setEditCaption(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm border border-[#DBDBDB] rounded-lg focus:outline-none focus:border-[#0095F6]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingCaption}
                            onClick={handleSaveCaption}
                            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold bg-[#0095F6] text-white rounded-md hover:bg-[#1877F2] cursor-pointer"
                          >
                            {savingCaption ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            Lưu
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsEditingCaption(false)}
                            className="px-3 py-1 text-xs font-semibold bg-[#EFEFEF] text-[#262626] rounded-md cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Link
                          to={`/profile/${post.user.id}`}
                          onClick={onClose}
                          className="font-semibold text-[#262626] mr-1.5 hover:underline"
                        >
                          {post.user.username}
                        </Link>
                        <CaptionText text={post.caption} />
                        {post.hashtags && post.hashtags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {post.hashtags.map((tag) => (
                              <Link
                                key={tag}
                                to={`/search?keyword=${encodeURIComponent(tag)}`}
                                onClick={onClose}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F3F4F6] text-[#00376B] hover:bg-[#E5E7EB]"
                              >
                                #{tag}
                              </Link>
                            ))}
                          </div>
                        )}
                        <p className="text-[11px] text-[#8E8E8E] mt-1">
                          {formatRelativeTime(post.created_at)}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="border-t border-[#EFEFEF] pt-3 space-y-3">
                {comments.length === 0 && !loadingComments && (
                  <p className="text-center text-xs text-[#8E8E8E] py-4">
                    Chưa có bình luận nào. Hãy là người đầu tiên bình luận.
                  </p>
                )}

                {comments.map((comment) => {
                  const canRemoveComment = Boolean(
                    user &&
                      (user.id === comment.user.id ||
                        (post && user.id === post.user.id) ||
                        isAdmin),
                  );
                  return (
                    <div key={comment.id} className="flex items-start gap-2.5 group">
                      <Link to={`/profile/${comment.user.id}`} onClick={onClose}>
                        <Avatar
                          src={comment.user.avatar_url}
                          alt={comment.user.username}
                          size="sm"
                        />
                      </Link>
                      <div className="flex-1 min-w-0 text-sm">
                        <p className="break-words">
                          <Link
                            to={`/profile/${comment.user.id}`}
                            onClick={onClose}
                            className="font-semibold text-[#262626] mr-1.5 hover:underline"
                          >
                            {comment.user.username}
                          </Link>
                          <span className="text-[#262626]">{comment.content}</span>
                        </p>
                        <p className="text-[11px] text-[#8E8E8E] mt-0.5">
                          {formatRelativeTime(comment.created_at)}
                        </p>
                      </div>
                      {canRemoveComment && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(comment.id)}
                          title="Xóa bình luận"
                          className="opacity-70 md:opacity-0 group-hover:opacity-100 text-[#8E8E8E] hover:text-[#ED4956] p-1 cursor-pointer transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}

                {loadingComments && (
                  <div className="py-3 flex justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-[#8E8E8E]" />
                  </div>
                )}

                {hasMoreComments && !loadingComments && (
                  <button
                    type="button"
                    onClick={() => loadComments(postId, commentsPage + 1, true)}
                    className="w-full py-1.5 text-xs font-semibold text-[#0095F6] hover:text-[#1877F2] cursor-pointer"
                  >
                    Xem thêm bình luận
                  </button>
                )}
              </div>
            </div>

            {/* Actions & Stats */}
            {post && (
              <div className="px-4 py-2.5 border-t border-[#EFEFEF] space-y-1">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={liking}
                    onClick={handleToggleLike}
                    className="hover:opacity-70 transition cursor-pointer"
                    aria-label={post.is_liked ? 'Bỏ thích' : 'Thích bài viết'}
                  >
                    <Heart
                      className={`w-6 h-6 ${
                        post.is_liked
                          ? 'fill-[#ED4956] text-[#ED4956]'
                          : 'text-[#262626]'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => commentInputRef.current?.focus()}
                    className="hover:opacity-70 transition cursor-pointer"
                    aria-label="Bình luận"
                  >
                    <MessageCircle className="w-6 h-6 text-[#262626]" />
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold text-[#262626]">
                  <button
                    type="button"
                    onClick={() => setLikesModalOpen(true)}
                    className="hover:underline cursor-pointer"
                  >
                    {post.likes_count.toLocaleString('vi-VN')} lượt thích
                  </button>
                  <span className="text-[#737373] font-normal">
                    {post.comments_count.toLocaleString('vi-VN')} bình luận
                  </span>
                </div>
              </div>
            )}

            {/* Add Comment Box */}
            <form
              onSubmit={handleAddComment}
              className="px-4 py-2.5 border-t border-[#EFEFEF] flex items-center gap-2"
            >
              <input
                ref={commentInputRef}
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Thêm bình luận..."
                className="flex-1 text-sm focus:outline-none text-[#262626] placeholder:text-[#8E8E8E]"
              />
              <button
                type="submit"
                disabled={!commentText.trim() || submittingComment}
                className="text-sm font-semibold text-[#0095F6] hover:text-[#1877F2] disabled:opacity-40 cursor-pointer"
              >
                {submittingComment ? 'Đang gửi...' : 'Đăng'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {post && (
        <UserListModal
          open={likesModalOpen}
          mode="likes"
          targetId={post.id}
          title="Lượt thích"
          onClose={() => setLikesModalOpen(false)}
        />
      )}
    </>
  );
}
