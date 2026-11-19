import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Compass,
  Home,
  LogOut,
  PlusSquare,
  Search,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';
import { CreatePostModal } from './CreatePostModal';
import type { PostItem } from '../types/api';

export const POST_CREATED_EVENT = 'instabk:post-created';

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handlePostCreated = (post: PostItem) => {
    window.dispatchEvent(new CustomEvent(POST_CREATED_EVENT, { detail: post }));
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3.5 px-3 py-3 rounded-lg text-[15px] transition ${
      isActive
        ? 'font-bold text-[#262626] bg-[#F5F5F5]'
        : 'font-normal text-[#262626] hover:bg-[#FAFAFA]'
    }`;

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-[220px] xl:w-[244px] bg-white border-r border-[#DBDBDB] px-3 py-6 z-30">
        <Link to="/" className="px-3 mb-6 flex items-baseline gap-2">
          <span className="font-brand text-3xl text-[#262626] tracking-wide">
            instaBK
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#0095F6]">
            HCMUT
          </span>
        </Link>

        <nav className="flex-1 space-y-1">
          <NavLink to="/" end className={navLinkClass}>
            <Home className="w-6 h-6 shrink-0" />
            <span>Trang chủ</span>
          </NavLink>

          <NavLink to="/search" className={navLinkClass}>
            <Search className="w-6 h-6 shrink-0" />
            <span>Tìm kiếm</span>
          </NavLink>

          <NavLink to="/explore" className={navLinkClass}>
            <Compass className="w-6 h-6 shrink-0" />
            <span>Khám phá</span>
          </NavLink>

          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="w-full flex items-center gap-3.5 px-3 py-3 rounded-lg text-[15px] text-[#262626] hover:bg-[#FAFAFA] transition cursor-pointer"
          >
            <PlusSquare className="w-6 h-6 shrink-0" />
            <span>Tạo bài viết</span>
          </button>

          {user && (
            <NavLink to={`/profile/${user.id}`} className={navLinkClass}>
              <Avatar src={user.avatar_url} alt={user.username} size="xs" />
              <span>Trang cá nhân</span>
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="w-6 h-6 shrink-0 text-[#0095F6]" />
              <span>Quản trị Admin</span>
            </NavLink>
          )}
        </nav>

        <div className="pt-4 border-t border-[#EFEFEF] space-y-2">
          {user && (
            <Link
              to={`/profile/${user.id}`}
              className="px-3 py-2 rounded-lg flex items-center gap-2.5 hover:bg-[#FAFAFA] transition"
            >
              <Avatar src={user.avatar_url} alt={user.username} size="sm" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#262626] truncate">
                  {user.username}
                </p>
                <p className="text-[11px] text-[#737373] truncate">
                  {user.account.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
                </p>
              </div>
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[#ED4956] hover:bg-[#FEF2F2] transition cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-white border-b border-[#DBDBDB] px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-brand text-2xl text-[#262626]">
          instaBK
        </Link>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="p-1.5 text-[#0095F6]"
              aria-label="Quản trị"
            >
              <ShieldCheck className="w-5 h-5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="p-1.5 text-[#262626]"
            aria-label="Tạo bài viết"
          >
            <PlusSquare className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="p-1.5 text-[#ED4956]"
            aria-label="Đăng xuất"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 md:pl-[220px] xl:pl-[244px] pb-16 md:pb-10">
        <div className="max-w-[975px] mx-auto px-3 sm:px-6 pt-5 sm:pt-7">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#DBDBDB] h-12 flex items-center justify-around">
        <NavLink to="/" end className="p-2 text-[#262626]">
          <Home className="w-6 h-6" />
        </NavLink>
        <NavLink to="/search" className="p-2 text-[#262626]">
          <Search className="w-6 h-6" />
        </NavLink>
        <NavLink to="/explore" className="p-2 text-[#262626]">
          <Compass className="w-6 h-6" />
        </NavLink>
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="p-2 text-[#262626]"
          aria-label="Tạo bài viết"
        >
          <PlusSquare className="w-6 h-6" />
        </button>
        {user && (
          <NavLink to={`/profile/${user.id}`} className="p-2 text-[#262626]">
            <UserIcon className="w-6 h-6" />
          </NavLink>
        )}
      </nav>

      <CreatePostModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={handlePostCreated}
      />
    </div>
  );
}
