import { useRef, useState, type ChangeEvent } from 'react';
import { CloudUpload, Image as ImageIcon, Link2, Loader2, CheckCircle2, Info } from 'lucide-react';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../lib/cloudinary';
import { extractApiError } from '../lib/api';

interface CloudinaryImageInputProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  previewAspect?: 'square' | 'avatar';
}

export function CloudinaryImageInput({
  label,
  value,
  onChange,
  placeholder = 'https://...',
  previewAspect = 'square',
}: CloudinaryImageInputProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const configured = isCloudinaryConfigured();

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    if (!configured) {
      setUploadError(
        'Chưa điền VITE_CLOUDINARY_CLOUD_NAME / VITE_CLOUDINARY_UPLOAD_PRESET trong frontend/.env. Bạn vẫn có thể dán URL ảnh trực tiếp bên dưới.',
      );
      e.target.value = '';
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      const url = await uploadImageToCloudinary(file, (pct) => setProgress(pct));
      onChange(url);
    } catch (err) {
      setUploadError(extractApiError(err, 'Tải ảnh lên Cloudinary thất bại'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold uppercase tracking-wide text-[#737373]">
          {label}
        </label>
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
            configured
              ? 'bg-[#DCFCE7] text-[#15803D]'
              : 'bg-[#F3F4F6] text-[#525252]'
          }`}
        >
          {configured ? (
            <>
              <CheckCircle2 className="w-3 h-3" /> Cloudinary sẵn sàng
            </>
          ) : (
            <>
              <Info className="w-3 h-3" /> Cloudinary chưa cấu hình .env
            </>
          )}
        </span>
      </div>

      {/* Preview & Upload Area */}
      <div className="border border-dashed border-[#DBDBDB] rounded-lg bg-[#FAFAFA] p-3 flex flex-col sm:flex-row items-center gap-3">
        {value.trim() ? (
          <img
            src={value}
            alt="Xem trước ảnh"
            className={
              previewAspect === 'avatar'
                ? 'w-16 h-16 rounded-full object-cover border border-[#DBDBDB] shrink-0 bg-white'
                : 'w-20 h-20 rounded-md object-cover border border-[#DBDBDB] shrink-0 bg-white'
            }
          />
        ) : (
          <div
            className={
              previewAspect === 'avatar'
                ? 'w-16 h-16 rounded-full bg-[#EFEFEF] flex items-center justify-center text-[#8E8E8E] shrink-0'
                : 'w-20 h-20 rounded-md bg-[#EFEFEF] flex items-center justify-center text-[#8E8E8E] shrink-0'
            }
          >
            <ImageIcon className="w-6 h-6" />
          </div>
        )}

        <div className="flex-1 w-full space-y-2 text-center sm:text-left">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0095F6] text-white hover:bg-[#1877F2] disabled:opacity-60 transition cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang tải lên ({progress}%)...
              </>
            ) : (
              <>
                <CloudUpload className="w-4 h-4" />
                Chọn ảnh tải lên Cloudinary
              </>
            )}
          </button>
          <p className="text-[11px] text-[#737373]">
            {configured
              ? 'Hỗ trợ JPG, PNG, WEBP tối đa 10MB. Tự động điền URL sau khi upload.'
              : 'Điền VITE_CLOUDINARY_* vào frontend/.env để bật upload, hoặc dán link ảnh trực tiếp bên dưới.'}
          </p>
        </div>
      </div>

      {uploadError && (
        <p className="text-xs text-[#ED4956] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3 py-2">
          {uploadError}
        </p>
      )}

      {/* Direct URL Fallback Input */}
      <div className="relative">
        <Link2 className="w-4 h-4 text-[#8E8E8E] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DBDBDB] rounded-lg focus:outline-none focus:border-[#A8A8A8]"
        />
      </div>
    </div>
  );
}
