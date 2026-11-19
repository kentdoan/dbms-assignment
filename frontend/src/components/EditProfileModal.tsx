import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { userService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CloudinaryImageInput } from './CloudinaryImageInput';
import type { UserProfile } from '../types/api';

interface EditProfileModalProps {
  open: boolean;
  profile: UserProfile;
  onClose: () => void;
  onSaved: () => void;
}

export function EditProfileModal({
  open,
  profile,
  onClose,
  onSaved,
}: EditProfileModalProps) {
  const { refreshMe } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(profile.full_name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(profile.full_name ?? '');
    setAvatarUrl(profile.avatar_url ?? '');
    setBio(profile.bio ?? '');
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userService.updateProfile({
        full_name: fullName.trim(),
        avatar_url: avatarUrl.trim(),
        bio: bio.trim(),
      });
      await refreshMe();
      showToast('Cập nhật hồ sơ cá nhân thành công');
      onSaved();
      onClose();
    } catch (err) {
      showToast(extractApiError(err, 'Cập nhật hồ sơ thất bại'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-xl border border-[#DBDBDB] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#DBDBDB] flex items-center justify-between">
          <div className="w-6" />
          <h3 className="font-semibold text-sm text-[#262626]">
            Chỉnh sửa trang cá nhân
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <CloudinaryImageInput
            label="Ảnh đại diện (Avatar)"
            value={avatarUrl}
            onChange={setAvatarUrl}
            placeholder="https://images.unsplash.com/..."
            previewAspect="avatar"
          />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wide text-[#737373]">
              Họ và tên (Full Name)
            </label>
            <input
              type="text"
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Đoàn Việt Đức"
              className="w-full px-3 py-2 text-sm bg-[#FAFAFA] border border-[#DBDBDB] rounded-lg focus:outline-none focus:bg-white focus:border-[#A8A8A8]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wide text-[#737373]">
              Tiểu sử (Bio)
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Giới thiệu đôi nét về bản thân..."
              className="w-full px-3 py-2 text-sm bg-[#FAFAFA] border border-[#DBDBDB] rounded-lg focus:outline-none focus:bg-white focus:border-[#A8A8A8] resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#EFEFEF]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-[#262626] bg-[#EFEFEF] hover:bg-[#DBDBDB] rounded-lg transition cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0095F6] hover:bg-[#1877F2] disabled:opacity-60 rounded-lg transition cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
