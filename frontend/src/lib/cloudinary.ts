import axios from 'axios';

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  folder: string;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  return {
    cloudName: (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME ?? '').trim(),
    uploadPreset: (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET ?? '').trim(),
    folder: (import.meta.env.VITE_CLOUDINARY_FOLDER ?? 'instabk').trim() || 'instabk',
  };
}

export function isCloudinaryConfigured(): boolean {
  const { cloudName, uploadPreset } = getCloudinaryConfig();
  return Boolean(cloudName && uploadPreset);
}

export async function uploadImageToCloudinary(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const { cloudName, uploadPreset, folder } = getCloudinaryConfig();

  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Chưa cấu hình VITE_CLOUDINARY_CLOUD_NAME hoặc VITE_CLOUDINARY_UPLOAD_PRESET trong frontend/.env',
    );
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chỉ chọn tệp hình ảnh (JPG, PNG, WEBP, GIF)');
  }

  const maxSizeMb = 10;
  if (file.size > maxSizeMb * 1024 * 1024) {
    throw new Error(`Kích thước ảnh vượt quá giới hạn ${maxSizeMb}MB`);
  }

  // Unsigned client-side uploads must NOT include api_key without signature/timestamp
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  if (folder) {
    formData.append('folder', folder);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
  try {
    const response = await axios.post<{ secure_url: string }>(endpoint, formData, {
      onUploadProgress: (progressEvent) => {
        if (!onProgress || !progressEvent.total) return;
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percent);
      },
    });

    if (!response.data?.secure_url) {
      throw new Error('Cloudinary không trả về đường dẫn ảnh hợp lệ');
    }

    return response.data.secure_url;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const cloudErr = (err.response?.data as { error?: { message?: string } } | undefined)?.error
        ?.message;
      if (cloudErr) {
        throw new Error(`Cloudinary: ${cloudErr}`);
      }
    }
    throw err;
  }
}
