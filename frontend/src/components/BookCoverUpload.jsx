import { useId, useRef, useState } from 'react';
import { UploadCloud, Trash2, AlertCircle, Link as LinkIcon, Image as ImageIcon } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useToastStore } from '../stores/useToastStore';
import { getErrorMessage } from '../utils/format';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function BookCoverUpload({
  value,
  onChange,
  onUploadingChange,
}) {
  const showToast = useToastStore((s) => s.showToast);
  const fileInputRef = useRef(null);
  const dropzoneId = useId();
  const manualUrlId = useId();

  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const setBusy = (state) => {
    setUploading(state);
    onUploadingChange?.(state);
  };

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadFile = async (file) => {
    if (!file) return;
    setUploadError('');

    if (!ALLOWED_TYPES.has(file.type)) {
      setUploadError('Chỉ hỗ trợ file ảnh JPG, PNG hoặc WEBP');
      resetFileInput();
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setUploadError('Kích thước ảnh không được vượt quá 5MB');
      resetFileInput();
      return;
    }

    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('cover', file);

      const { data } = await axiosClient.post('/upload/book-cover', formData);
      setPreviewFailed(false);
      onChange(data.url);
      showToast('Đã tải ảnh bìa lên Cloudinary', 'success');
    } catch (err) {
      setUploadError(getErrorMessage(err, 'Không thể tải ảnh lên'));
    } finally {
      setBusy(false);
      resetFileInput();
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (uploading) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) handleUploadFile(file);
  };

  const handleClearImage = () => {
    setUploadError('');
    setPreviewFailed(false);
    resetFileInput();
    onChange('');
  };

  return (
    <div className="form-control space-y-2.5">
      <label htmlFor={dropzoneId} className="block text-xs font-semibold text-base-content">
        Ảnh bìa sách
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
        {/* Khu vực kéo thả hoặc chọn file */}
        <div
          id={dropzoneId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          role="button"
          tabIndex={uploading ? -1 : 0}
          aria-disabled={uploading}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`sm:col-span-8 flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
            dragging
              ? 'border-primary bg-[#E7F0EC]'
              : 'border-base-300 bg-base-200/60 hover:border-primary/60 hover:bg-base-200'
          } ${uploading ? 'opacity-70 cursor-wait' : ''}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleUploadFile(e.target.files?.[0])}
          />

          <div className="flex flex-col items-center gap-1.5">
            {uploading ? (
              <>
                <span className="loading loading-spinner loading-sm text-primary" />
                <span className="text-xs font-semibold text-primary">
                  Đang tải ảnh lên Cloudinary...
                </span>
              </>
            ) : (
              <>
                <div className="p-2 rounded-full bg-primary/10 text-primary">
                  <UploadCloud className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="text-xs font-medium text-base-content">
                  Kéo thả ảnh vào đây hoặc{' '}
                  <span className="text-primary font-semibold underline">chọn từ máy</span>
                </span>
                <span className="text-[11px] text-[#5E574E]">
                  JPG, PNG, WEBP — tối đa 5MB (khuyên dùng tỉ lệ bìa 2:3)
                </span>
              </>
            )}
          </div>
        </div>

        {/* Ảnh Preview tỉ lệ 2:3 + Nút xóa */}
        <div className="sm:col-span-4 flex flex-col items-center justify-center border border-base-300 rounded-xl p-2.5 bg-base-100 min-h-32">
          {value && !previewFailed ? (
            <div className="w-full flex flex-col items-center gap-2">
              <img
                src={value}
                alt="Preview ảnh bìa"
                onError={() => setPreviewFailed(true)}
                className="aspect-[2/3] w-20 object-cover rounded-lg border border-base-300 shadow-xs"
              />
              <button
                type="button"
                onClick={handleClearImage}
                disabled={uploading}
                className="btn btn-ghost btn-xs text-error gap-1 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Xóa ảnh
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 text-[#5E574E] text-center px-2">
              <ImageIcon className="w-5 h-5 opacity-60" aria-hidden="true" />
              <span className="text-xs">
                {previewFailed ? 'Không tải được ảnh xem trước' : 'Chưa có ảnh bìa'}
              </span>
            </div>
          )}
        </div>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-error" aria-hidden="true" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Ô nhập URL thủ công giữ lại để linh hoạt */}
      <div>
        <label htmlFor={manualUrlId} className="sr-only">
          Hoặc dán URL ảnh bìa thủ công
        </label>
        <div className="relative">
          <LinkIcon
            className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#5E574E]"
            aria-hidden="true"
          />
          <input
            id={manualUrlId}
            type="text"
            value={value}
            onChange={(e) => {
              setPreviewFailed(false);
              onChange(e.target.value);
            }}
            placeholder="Hoặc dán URL ảnh bìa thủ công (https://...)"
            className="input input-bordered input-sm w-full pl-8 pr-16 bg-base-100 rounded-xl"
          />
          {value && (
            <button
              type="button"
              onClick={handleClearImage}
              className="btn btn-ghost btn-xs absolute right-1.5 top-1/2 -translate-y-1/2 text-[#5E574E]"
            >
              Xóa
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
