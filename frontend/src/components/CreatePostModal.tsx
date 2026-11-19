import { useEffect, useState, type FormEvent } from 'react';
import { Hash, Loader2, Plus, X } from 'lucide-react';
import { postService } from '../services/endpoints';
import { extractApiError } from '../lib/api';
import { extractHashtagsFromCaption } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { CloudinaryImageInput } from './CloudinaryImageInput';
import type { PostItem } from '../types/api';

interface CreatePostModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (post: PostItem) => void;
}

export function CreatePostModal({ open, onClose, onCreated }: CreatePostModalProps) {
  const { showToast } = useToast();
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [manualTags, setManualTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) return;
    setCaption('');
    setImageUrl('');
    setManualTags([]);
    setTagInput('');
  }, [open]);

  if (!open) return null;

  const captionTags = extractHashtagsFromCaption(caption);
  const allHashtags = Array.from(new Set([...captionTags, ...manualTags]));

  const addTag = () => {
    const clean = tagInput.replace(/^#+/, '').trim().toLowerCase();
    if (!clean) return;
    if (!manualTags.includes(clean)) {
      setManualTags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const removeManualTag = (tag: string) => {
    setManualTags((prev) => prev.filter((item) => item !== tag));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) {
      showToast('Vui lòng nhập nội dung caption bài viết', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const created = await postService.createPost({
        caption: caption.trim(),
        image_url: imageUrl.trim() || undefined,
        hashtags: allHashtags.length > 0 ? allHashtags : undefined,
      });
      showToast('Đăng bài viết mới thành công');
      onCreated(created);
      onClose();
    } catch (err) {
      showToast(extractApiError(err, 'Không thể đăng bài viết'), 'error');
    } finally {
      setSubmitting(false);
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
            Tạo bài viết mới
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          <CloudinaryImageInput
            label="Hình ảnh bài viết"
            value={imageUrl}
            onChange={setImageUrl}
            placeholder="Dán link ảnh HTTPS hoặc tải lên qua Cloudinary"
            previewAspect="square"
          />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wide text-[#737373]">
              Nội dung bài viết (Caption)
            </label>
            <textarea
              rows={4}
              required
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Viết cảm nghĩ của bạn... (gõ #hashtag để tự động gắn thẻ)"
              className="w-full px-3 py-2 text-sm bg-[#FAFAFA] border border-[#DBDBDB] rounded-lg focus:outline-none focus:bg-white focus:border-[#A8A8A8] resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-[#737373]">
              Hashtags đi kèm
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Hash className="w-3.5 h-3.5 text-[#8E8E8E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Thêm hashtag (ví dụ: hcmut)"
                  className="w-full pl-8 pr-3 py-1.5 text-sm bg-[#FAFAFA] border border-[#DBDBDB] rounded-lg focus:outline-none focus:bg-white focus:border-[#A8A8A8]"
                />
              </div>
              <button
                type="button"
                onClick={addTag}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#EFEFEF] hover:bg-[#DBDBDB] rounded-lg text-[#262626] transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm
              </button>
            </div>

            {allHashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {allHashtags.map((tag) => {
                  const isFromCaption = captionTags.includes(tag);
                  return (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#E0F2FE] text-[#0369A1]"
                    >
                      #{tag}
                      {!isFromCaption && (
                        <button
                          type="button"
                          onClick={() => removeManualTag(tag)}
                          className="hover:text-[#ED4956] cursor-pointer"
                          aria-label={`Xóa hashtag ${tag}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            )}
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
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0095F6] hover:bg-[#1877F2] disabled:opacity-60 rounded-lg transition cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Chia sẻ bài viết
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
