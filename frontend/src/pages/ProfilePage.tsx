import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Grid3X3,
  Heart,
  Loader2,
  MessageCircle,
  Pencil,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { postService, userService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/Avatar';
import { EditProfileModal } from '../components/EditProfileModal';
import { PostImage } from '../components/PostImage';
import { PostDetailModal } from '../components/PostDetailModal';
import { UserListModal, type UserListModalMode } from '../components/UserListModal';
import { POST_CREATED_EVENT } from '../components/Layout';
import type { PostItem, UserProfile } from '../types/api';

export function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const targetUserId = Number(id);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userPosts, setUserPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [listModalMode, setListModalMode] = useState<UserListModalMode | null>(null);
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);

  const loadProfileData = useCallback(async () => {
    if (!Number.isSafeInteger(targetUserId) || targetUserId <= 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const profileRes = await userService.getProfile(targetUserId);
      setProfile(profileRes);

      // Fetch user posts from GET /api/posts (pagination-safe loop up to 5 pages of 50)
      const collected: PostItem[] = [];
      let page = 1;
      const pageSize = 50;
      let total = 0;

      do {
        const res = await postService.getPosts({ pageIndex: page, pageSize });
        total = res.total;
        for (const item of res.items) {
          if (item.user.id === targetUserId) {
            collected.push(item);
          }
        }
        page += 1;
      } while ((page - 1) * pageSize < total && page <= 5);

      setUserPosts(collected);
    } catch (err) {
      showToast(extractApiError(err, 'Không thể tải thông tin hồ sơ'), 'error');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [targetUserId, showToast]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  useEffect(() => {
    const onPostCreated = () => loadProfileData();
    window.addEventListener(POST_CREATED_EVENT, onPostCreated);
    return () => window.removeEventListener(POST_CREATED_EVENT, onPostCreated);
  }, [loadProfileData]);

  const handleToggleFollow = async () => {
    if (!profile || followBusy) return;
    setFollowBusy(true);
    try {
      if (profile.isFollowing) {
        await userService.unfollow(profile.id);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: false,
                followersCount: Math.max(0, prev.followersCount - 1),
              }
            : null,
        );
        showToast(`Đã bỏ theo dõi ${profile.username}`);
      } else {
        await userService.follow(profile.id);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: true,
                followersCount: prev.followersCount + 1,
              }
            : null,
        );
        showToast(`Đã theo dõi ${profile.username}`);
      }
    } catch (err) {
      showToast(extractApiError(err, 'Không thể thay đổi trạng thái theo dõi'), 'error');
    } finally {
      setFollowBusy(false);
    }
  };

  const handlePostUpdated = (updated: PostItem) => {
    setUserPosts((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
    if (selectedPost?.id === updated.id) {
      setSelectedPost((prev) => (prev ? { ...prev, ...updated } : null));
    }
  };

  const handlePostDeleted = (postId: number) => {
    setUserPosts((prev) => prev.filter((p) => p.id !== postId));
    setProfile((prev) =>
      prev ? { ...prev, postsCount: Math.max(0, prev.postsCount - 1) } : null,
    );
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#8E8E8E]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-white border border-[#DBDBDB] rounded-lg p-10 text-center text-sm text-[#737373]">
        Không tìm thấy hồ sơ người dùng này.
      </div>
    );
  }

  const isOwnProfile = Boolean(currentUser && currentUser.id === profile.id);

  return (
    <div className="space-y-8">
      {/* Profile Header */}
      <section className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-12 px-2 sm:px-6">
        <Avatar src={profile.avatar_url} alt={profile.username} size="xl" ring />

        <div className="flex-1 space-y-4 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <h1 className="text-xl font-normal text-[#262626]">{profile.username}</h1>

            {isOwnProfile ? (
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold bg-[#EFEFEF] hover:bg-[#DBDBDB] text-[#262626] rounded-lg transition cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" /> Chỉnh sửa trang cá nhân
              </button>
            ) : (
              <button
                type="button"
                disabled={followBusy}
                onClick={handleToggleFollow}
                className={`inline-flex items-center gap-1.5 px-5 py-1.5 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  profile.isFollowing
                    ? 'bg-[#EFEFEF] hover:bg-[#DBDBDB] text-[#262626]'
                    : 'bg-[#0095F6] hover:bg-[#1877F2] text-white'
                }`}
              >
                {followBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : profile.isFollowing ? (
                  <>
                    <UserCheck className="w-4 h-4" /> Đang theo dõi
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" /> Theo dõi
                  </>
                )}
              </button>
            )}
          </div>

          {/* Stats row */}
          <div className="flex items-center justify-center sm:justify-start gap-6 sm:gap-9 text-sm sm:text-base">
            <span>
              <strong className="font-semibold text-[#262626]">
                {profile.postsCount}
              </strong>{' '}
              <span className="text-[#262626]">bài viết</span>
            </span>

            <button
              type="button"
              onClick={() => setListModalMode('followers')}
              className="hover:opacity-70 cursor-pointer"
            >
              <strong className="font-semibold text-[#262626]">
                {profile.followersCount}
              </strong>{' '}
              <span className="text-[#262626]">người theo dõi</span>
            </button>

            <button
              type="button"
              onClick={() => setListModalMode('following')}
              className="hover:opacity-70 cursor-pointer"
            >
              <span className="text-[#262626]">Đang theo dõi </span>
              <strong className="font-semibold text-[#262626]">
                {profile.followingCount}
              </strong>
            </button>
          </div>

          {/* Full name & bio */}
          <div className="space-y-1 text-sm">
            {profile.full_name && (
              <p className="font-semibold text-[#262626]">{profile.full_name}</p>
            )}
            {profile.bio && (
              <p className="text-[#262626] whitespace-pre-wrap">{profile.bio}</p>
            )}
          </div>
        </div>
      </section>

      {/* Posts Tab Divider */}
      <div className="border-t border-[#DBDBDB]">
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-1.5 border-t border-[#262626] -mt-px py-3 px-2 text-xs font-semibold tracking-wider uppercase text-[#262626]">
            <Grid3X3 className="w-3.5 h-3.5" /> Bài viết
          </div>
        </div>

        {userPosts.length === 0 ? (
          <div className="bg-white border border-[#DBDBDB] rounded-lg p-12 text-center space-y-2 mt-2">
            <p className="text-base font-semibold text-[#262626]">Chưa có bài viết nào</p>
            <p className="text-xs text-[#737373]">
              Khi có bài viết mới được chia sẻ, chúng sẽ hiển thị tại lưới ảnh trên trang cá nhân.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1 sm:gap-2 mt-1">
            {userPosts.map((post) => (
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
                  <div className="w-full h-full bg-white border border-[#DBDBDB] p-3 flex items-center justify-center text-center">
                    <p className="text-xs text-[#262626] line-clamp-4">{post.caption}</p>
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
        )}
      </div>

      {/* Edit Profile Modal (API 7) */}
      <EditProfileModal
        open={editModalOpen}
        profile={profile}
        onClose={() => setEditModalOpen(false)}
        onSaved={loadProfileData}
      />

      {/* Followers / Following Modal (API 8 & 9) */}
      {listModalMode && (
        <UserListModal
          open={Boolean(listModalMode)}
          mode={listModalMode}
          targetId={profile.id}
          title={listModalMode === 'followers' ? 'Người theo dõi' : 'Đang theo dõi'}
          onClose={() => setListModalMode(null)}
        />
      )}

      {/* Post Detail Modal */}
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
