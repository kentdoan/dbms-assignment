import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  BarChart3,
  CheckCircle2,
  Eye,
  FileText,
  Heart,
  Loader2,
  MessageCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { adminService, postService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar } from '../components/Avatar';
import { PostImage } from '../components/PostImage';
import { PostDetailModal } from '../components/PostDetailModal';
import type {
  AdminAccountItem,
  AdminPostItem,
  AnalyticsOverview,
} from '../types/api';

type AdminTab = 'users' | 'posts';

export function AdminPage() {
  const { user: currentUser, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('users');
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  const [users, setUsers] = useState<AdminAccountItem[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [userKeywordInput, setUserKeywordInput] = useState('');
  const [userKeyword, setUserKeyword] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<'' | 'active' | 'banned'>('');
  const [userRoleFilter, setUserRoleFilter] = useState<'' | 'user' | 'admin'>('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);

  const [posts, setPosts] = useState<AdminPostItem[]>([]);
  const [postsTotal, setPostsTotal] = useState(0);
  const [postsPage, setPostsPage] = useState(1);
  const [postKeywordInput, setPostKeywordInput] = useState('');
  const [postKeyword, setPostKeyword] = useState('');
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);

  const pageSize = 10;

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await adminService.getAnalyticsOverview();
      setOverview(data);
    } catch (err) {
      showToast(extractApiError(err, 'Không thể tải thống kê hệ thống'), 'error');
    } finally {
      setLoadingOverview(false);
    }
  }, [showToast]);

  const loadUsers = useCallback(
    async (
      page: number,
      kw: string,
      status: '' | 'active' | 'banned' = '',
      role: '' | 'user' | 'admin' = '',
    ) => {
      setLoadingUsers(true);
      try {
        const res = await adminService.getUsers({
          pageIndex: page,
          pageSize,
          keyword: kw || undefined,
          status: status || undefined,
          role: role || undefined,
        });
        setUsers(res.items);
        setUsersTotal(res.total);
        setUsersPage(res.pageIndex);
      } catch (err) {
        showToast(extractApiError(err, 'Không thể tải danh sách tài khoản'), 'error');
      } finally {
        setLoadingUsers(false);
      }
    },
    [showToast],
  );

  const loadPosts = useCallback(
    async (page: number, kw: string) => {
      setLoadingPosts(true);
      try {
        const res = await adminService.getPosts({
          pageIndex: page,
          pageSize,
          keyword: kw || undefined,
        });
        setPosts(res.items);
        setPostsTotal(res.total);
        setPostsPage(res.pageIndex);
      } catch (err) {
        showToast(extractApiError(err, 'Không thể tải danh sách bài viết'), 'error');
      } finally {
        setLoadingPosts(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    if (!isAdmin) return;
    loadOverview();
    loadUsers(1, '', '', '');
    loadPosts(1, '');
  }, [isAdmin, loadOverview, loadUsers, loadPosts]);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-[#DBDBDB] rounded-lg p-10 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-[#ED4956] mx-auto" />
        <h1 className="text-base font-bold text-[#262626]">
          Không có quyền truy cập trang Quản trị
        </h1>
        <p className="text-xs text-[#737373]">
          Chỉ tài khoản có vai trò Quản trị viên (admin) mới được phép truy cập khu vực này.
        </p>
      </div>
    );
  }

  const handleToggleUserStatus = async (account: AdminAccountItem) => {
    if (updatingStatusId === account.id) return;
    const nextStatus = account.status === 'active' ? 'banned' : 'active';
    setUpdatingStatusId(account.id);
    try {
      await adminService.updateUserStatus(account.id, nextStatus);
      setUsers((prev) =>
        prev.map((u) => (u.id === account.id ? { ...u, status: nextStatus } : u)),
      );
      showToast(
        nextStatus === 'banned'
          ? `Đã khóa tài khoản ${account.user.username}`
          : `Đã mở khóa tài khoản ${account.user.username}`,
      );
      loadOverview();
      loadUsers(usersPage, userKeyword, userStatusFilter, userRoleFilter);
    } catch (err) {
      showToast(extractApiError(err, 'Không thể cập nhật trạng thái tài khoản'), 'error');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDeletePost = async (postId: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài viết này khỏi hệ thống?')) return;
    try {
      await postService.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setPostsTotal((prev) => Math.max(0, prev - 1));
      showToast('Đã xóa bài viết vi phạm');
      loadOverview();
    } catch (err) {
      showToast(extractApiError(err, 'Không thể xóa bài viết'), 'error');
    }
  };

  const handleSearchUsers = (e: FormEvent) => {
    e.preventDefault();
    setUserKeyword(userKeywordInput);
    loadUsers(1, userKeywordInput, userStatusFilter, userRoleFilter);
  };

  const handleResetUserFilters = () => {
    setUserKeywordInput('');
    setUserKeyword('');
    setUserStatusFilter('');
    setUserRoleFilter('');
    loadUsers(1, '', '', '');
  };

  const handleSearchPosts = (e: FormEvent) => {
    e.preventDefault();
    setPostKeyword(postKeywordInput);
    loadPosts(1, postKeywordInput);
  };

  const userTotalPages = Math.max(1, Math.ceil(usersTotal / pageSize));
  const postTotalPages = Math.max(1, Math.ceil(postsTotal / pageSize));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-[#DBDBDB] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#0095F6] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-[#262626]">
              Bảng điều khiển Quản trị Hệ thống (Admin)
            </h1>
            <p className="text-xs text-[#737373]">
              Thống kê tổng hợp PostgreSQL (GROUP BY &amp; COUNT), kiểm duyệt người dùng và bài viết
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            loadOverview();
            loadUsers(usersPage, userKeyword, userStatusFilter, userRoleFilter);
            loadPosts(postsPage, postKeyword);
          }}
          className="px-3.5 py-1.5 text-xs font-semibold bg-[#EFEFEF] hover:bg-[#DBDBDB] text-[#262626] rounded-lg self-start cursor-pointer"
        >
          Làm mới dữ liệu
        </button>
      </div>

      {/* Analytics Overview Cards (API 31) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: 'Tổng tài khoản',
            value: overview?.totalUsers ?? 0,
            icon: Users,
            tone: 'text-[#0095F6] bg-[#EFF6FF]',
          },
          {
            label: 'Đang hoạt động',
            value: overview?.totalActiveUsers ?? 0,
            icon: CheckCircle2,
            tone: 'text-[#15803D] bg-[#DCFCE7]',
          },
          {
            label: 'Đang bị khóa',
            value: overview?.totalBannedUsers ?? 0,
            icon: Ban,
            tone: 'text-[#ED4956] bg-[#FEF2F2]',
          },
          {
            label: 'Tổng bài viết',
            value: overview?.totalPosts ?? 0,
            icon: FileText,
            tone: 'text-[#7C3AED] bg-[#F3E8FF]',
          },
          {
            label: 'Tổng bình luận',
            value: overview?.totalComments ?? 0,
            icon: MessageCircle,
            tone: 'text-[#0369A1] bg-[#E0F2FE]',
          },
          {
            label: 'Tổng lượt thích',
            value: overview?.totalLikes ?? 0,
            icon: Heart,
            tone: 'text-[#DB2777] bg-[#FCE7F3]',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-[#DBDBDB] rounded-lg p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#737373]">
                  {card.label}
                </span>
                <span className={`p-1.5 rounded-md ${card.tone}`}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="text-xl font-bold text-[#262626]">
                {loadingOverview ? '...' : card.value.toLocaleString('vi-VN')}
              </p>
            </div>
          );
        })}
      </section>

      {/* Tabs Container */}
      <section className="bg-white border border-[#DBDBDB] rounded-lg overflow-hidden">
        <div className="border-b border-[#DBDBDB] px-4 flex items-center gap-6">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`py-3 text-sm font-semibold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              tab === 'users'
                ? 'border-[#262626] text-[#262626]'
                : 'border-transparent text-[#737373] hover:text-[#262626]'
            }`}
          >
            <Users className="w-4 h-4" />
            Quản lý Tài khoản ({usersTotal})
          </button>

          <button
            type="button"
            onClick={() => setTab('posts')}
            className={`py-3 text-sm font-semibold border-b-2 transition cursor-pointer flex items-center gap-2 ${
              tab === 'posts'
                ? 'border-[#262626] text-[#262626]'
                : 'border-transparent text-[#737373] hover:text-[#262626]'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Quản lý Bài viết ({postsTotal})
          </button>
        </div>

        {/* Tab 1: Users (API 28 & 29) */}
        {tab === 'users' && (
          <div className="p-4 space-y-4">
            <form onSubmit={handleSearchUsers} className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px] max-w-xs">
                <Search className="w-4 h-4 text-[#8E8E8E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userKeywordInput}
                  onChange={(e) => setUserKeywordInput(e.target.value)}
                  placeholder="Tìm email, username, họ tên..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FAFAFA] border border-[#DBDBDB] rounded-lg focus:outline-none focus:bg-white"
                />
              </div>
              <select
                aria-label="Lọc theo trạng thái"
                value={userStatusFilter}
                onChange={(e) => {
                  const nextStatus = e.target.value as '' | 'active' | 'banned';
                  setUserStatusFilter(nextStatus);
                  setUserKeyword(userKeywordInput);
                  loadUsers(1, userKeywordInput, nextStatus, userRoleFilter);
                }}
                className="px-3 py-1.5 text-xs bg-[#FAFAFA] border border-[#DBDBDB] rounded-lg text-[#262626] focus:outline-none focus:bg-white cursor-pointer"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="active">Đang hoạt động (active)</option>
                <option value="banned">Đang bị khóa (banned)</option>
              </select>
              <select
                aria-label="Lọc theo vai trò"
                value={userRoleFilter}
                onChange={(e) => {
                  const nextRole = e.target.value as '' | 'user' | 'admin';
                  setUserRoleFilter(nextRole);
                  setUserKeyword(userKeywordInput);
                  loadUsers(1, userKeywordInput, userStatusFilter, nextRole);
                }}
                className="px-3 py-1.5 text-xs bg-[#FAFAFA] border border-[#DBDBDB] rounded-lg text-[#262626] focus:outline-none focus:bg-white cursor-pointer"
              >
                <option value="">Tất cả vai trò</option>
                <option value="user">Người dùng (user)</option>
                <option value="admin">Quản trị viên (admin)</option>
              </select>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0095F6] hover:bg-[#1877F2] rounded-lg cursor-pointer"
              >
                Lọc
              </button>
              {(userKeywordInput || userKeyword || userStatusFilter || userRoleFilter) && (
                <button
                  type="button"
                  onClick={handleResetUserFilters}
                  className="px-3 py-1.5 text-xs font-semibold text-[#262626] bg-[#EFEFEF] hover:bg-[#DBDBDB] rounded-lg cursor-pointer"
                >
                  Đặt lại
                </button>
              )}
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#EFEFEF] text-xs text-[#737373] uppercase">
                    <th className="py-2.5 px-3 font-semibold">Người dùng</th>
                    <th className="py-2.5 px-3 font-semibold">Email</th>
                    <th className="py-2.5 px-3 font-semibold">Vai trò</th>
                    <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                    <th className="py-2.5 px-3 font-semibold">Ngày tạo</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFEF]">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center">
                        <Loader2 className="w-6 h-6 animate-spin text-[#8E8E8E] mx-auto" />
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#737373]">
                        Không có tài khoản nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    users.map((acc) => {
                      const isSelf = currentUser?.account.id === acc.id;
                      const busy = updatingStatusId === acc.id;
                      return (
                        <tr key={acc.id} className="hover:bg-[#FAFAFA]">
                          <td className="py-2.5 px-3">
                            <Link
                              to={`/profile/${acc.user.id}`}
                              className="flex items-center gap-2.5"
                            >
                              <Avatar
                                src={acc.user.avatar_url}
                                alt={acc.user.username}
                                size="sm"
                              />
                              <div>
                                <p className="font-semibold text-[#262626] hover:underline">
                                  {acc.user.username}
                                </p>
                                <p className="text-xs text-[#737373]">
                                  {acc.user.full_name || 'Chưa cập nhật'}
                                </p>
                              </div>
                            </Link>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-[#262626]">{acc.email}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                acc.role === 'admin'
                                  ? 'bg-[#EFF6FF] text-[#0369A1]'
                                  : 'bg-[#F3F4F6] text-[#525252]'
                              }`}
                            >
                              {acc.role}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                acc.status === 'active'
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : 'bg-[#FEF2F2] text-[#ED4956]'
                              }`}
                            >
                              {acc.status === 'active' ? 'active' : 'banned'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-[#737373]">
                            {formatRelativeTime(acc.created_at)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              disabled={isSelf || busy}
                              onClick={() => handleToggleUserStatus(acc)}
                              title={
                                isSelf
                                  ? 'Không thể tự khóa tài khoản đang đăng nhập'
                                  : undefined
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                acc.status === 'active'
                                  ? 'bg-[#FEF2F2] text-[#ED4956] hover:bg-[#FEE2E2]'
                                  : 'bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                              }`}
                            >
                              {busy
                                ? 'Đang xử lý...'
                                : acc.status === 'active'
                                  ? 'Khóa tài khoản'
                                  : 'Mở khóa'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {userTotalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs text-[#737373]">
                <span>
                  Trang {usersPage} / {userTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={usersPage <= 1}
                    onClick={() =>
                      loadUsers(usersPage - 1, userKeyword, userStatusFilter, userRoleFilter)
                    }
                    className="px-3 py-1 rounded border border-[#DBDBDB] disabled:opacity-40 cursor-pointer"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={usersPage >= userTotalPages}
                    onClick={() =>
                      loadUsers(usersPage + 1, userKeyword, userStatusFilter, userRoleFilter)
                    }
                    className="px-3 py-1 rounded border border-[#DBDBDB] disabled:opacity-40 cursor-pointer"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Posts (API 30 & API 17) */}
        {tab === 'posts' && (
          <div className="p-4 space-y-4">
            <form onSubmit={handleSearchPosts} className="flex gap-2 max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8E8E8E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={postKeywordInput}
                  onChange={(e) => setPostKeywordInput(e.target.value)}
                  placeholder="Tìm caption, tác giả, hashtag..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#FAFAFA] border border-[#DBDBDB] rounded-lg focus:outline-none focus:bg-white"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0095F6] hover:bg-[#1877F2] rounded-lg cursor-pointer"
              >
                Lọc
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#EFEFEF] text-xs text-[#737373] uppercase">
                    <th className="py-2.5 px-3 font-semibold">Bài viết</th>
                    <th className="py-2.5 px-3 font-semibold">Tác giả</th>
                    <th className="py-2.5 px-3 font-semibold">Tương tác</th>
                    <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFEF]">
                  {loadingPosts ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center">
                        <Loader2 className="w-6 h-6 animate-spin text-[#8E8E8E] mx-auto" />
                      </td>
                    </tr>
                  ) : posts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-[#737373]">
                        Không có bài viết nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    posts.map((post) => (
                      <tr key={post.id} className="hover:bg-[#FAFAFA]">
                        <td className="py-2.5 px-3 max-w-md">
                          <div className="flex items-center gap-3">
                            {post.image_url ? (
                              <div className="w-12 h-12 rounded overflow-hidden border border-[#DBDBDB] shrink-0">
                                <PostImage src={post.image_url} alt="Thumbnail" compact />
                              </div>
                            ) : (
                              <div className="w-12 h-12 rounded bg-[#EFEFEF] flex items-center justify-center text-[10px] text-[#737373] shrink-0">
                                Text
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#262626] line-clamp-2">
                                {post.caption || '(Không có caption)'}
                              </p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {post.hashtags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="text-[10px] px-1.5 py-0.5 rounded bg-[#F3F4F6] text-[#00376B]"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs">
                          <Link
                            to={`/profile/${post.user.id}`}
                            className="font-semibold text-[#262626] hover:underline"
                          >
                            @{post.user.username}
                          </Link>
                          <p className="text-[11px] text-[#8E8E8E]">
                            {formatRelativeTime(post.created_at)}
                          </p>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-[#525252]">
                          <div>{post.likesCount} thích</div>
                          <div>{post.commentsCount} bình luận</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              post.status === 'active'
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : 'bg-[#FEF2F2] text-[#ED4956]'
                            }`}
                          >
                            {post.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedPostId(post.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EFEFEF] hover:bg-[#DBDBDB] text-[#262626] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" /> Xem
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePost(post.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#ED4956] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {postTotalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs text-[#737373]">
                <span>
                  Trang {postsPage} / {postTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={postsPage <= 1}
                    onClick={() => loadPosts(postsPage - 1, postKeyword)}
                    className="px-3 py-1 rounded border border-[#DBDBDB] disabled:opacity-40 cursor-pointer"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={postsPage >= postTotalPages}
                    onClick={() => loadPosts(postsPage + 1, postKeyword)}
                    className="px-3 py-1 rounded border border-[#DBDBDB] disabled:opacity-40 cursor-pointer"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <PostDetailModal
        postId={selectedPostId}
        onClose={() => setSelectedPostId(null)}
        onPostDeleted={(deletedId) => {
          setPosts((prev) => prev.filter((p) => p.id !== deletedId));
          setPostsTotal((prev) => Math.max(0, prev - 1));
          loadOverview();
        }}
      />
    </div>
  );
}
