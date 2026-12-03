'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  FileText,
  ImagePlus,
  Link2,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { getDriveImageCandidates, normalizeDriveImageUrl } from '@/lib/visaPrograms';

export type MediaBucket = 'logos' | 'countries' | 'blogs' | 'stories' | 'notices' | 'marketing';

interface MediaUploaderProps {
  token: string;
  bucket: MediaBucket;
  subfolder?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  label: string;
  hint?: string;
  aspect?: 'wide' | 'landscape' | 'square' | 'logo' | 'document';
  acceptPdf?: boolean;
  pdfOnly?: boolean;
  preservePng?: boolean;
  lang?: 'en' | 'bn';
}

async function compressImageFile(
  file: File,
  options: { maxDim: number; preservePng?: boolean }
): Promise<{ base64: string; mimeType: string; fileName: string; savedKb: number; originalKb: number }> {
  const originalKb = Math.round(file.size / 1024);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const scale = Math.min(1, options.maxDim / Math.max(img.width, img.height, 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const keepPng = options.preservePng && file.type === 'image/png';
        const outMime = keepPng ? 'image/png' : 'image/webp';
        let dataUrl = canvas.toDataURL(outMime, keepPng ? undefined : 0.84);
        // Safari fallback if webp isn't supported in canvas.toDataURL
        if (!keepPng && !dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        }
        const finalMime = dataUrl.startsWith('data:image/png')
          ? 'image/png'
          : dataUrl.startsWith('data:image/webp')
          ? 'image/webp'
          : 'image/jpeg';
        const ext = finalMime === 'image/png' ? 'png' : finalMime === 'image/webp' ? 'webp' : 'jpg';
        const base64 = dataUrl.split(',')[1] || '';
        const savedKb = Math.round((base64.length * 3) / 4 / 1024);
        const cleanStem = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_');

        resolve({
          base64,
          mimeType: finalMime,
          fileName: `${cleanStem || 'photo'}.${ext}`,
          savedKb,
          originalKb,
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function readRawFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.readAsDataURL(file);
  });
}

export default function MediaUploader({
  token,
  bucket,
  subfolder,
  value,
  onChange,
  label,
  hint,
  aspect = 'landscape',
  acceptPdf = false,
  pdfOnly = false,
  preservePng = false,
  lang = 'en',
}: MediaUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [previewAttempt, setPreviewAttempt] = useState(0);

  const isPdfUrl =
    pdfOnly ||
    (value && (/\.pdf($|\?)/i.test(value) || (acceptPdf && value.includes('drive.google.com/file/'))));
  const previewCandidates = useMemo(
    () => (!isPdfUrl ? getDriveImageCandidates(value) : []),
    [isPdfUrl, value]
  );
  const previewImageUrl = previewCandidates[previewAttempt] || '';
  const previewExhausted = !isPdfUrl && previewCandidates.length > 0 && !previewImageUrl;

  useEffect(() => {
    setPreviewAttempt(0);
  }, [value]);

  const aspectBoxClass =
    aspect === 'logo'
      ? 'h-24 w-48'
      : aspect === 'square'
      ? 'h-32 w-32'
      : aspect === 'wide'
      ? 'aspect-[16/9] w-full max-w-md'
      : aspect === 'document'
      ? 'min-h-[72px] w-full'
      : 'aspect-[16/10] w-full max-w-sm';

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    setError('');
    setStatusNote('');

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');

    if (pdfOnly && !isPdf) {
      setError(lang === 'bn' ? 'শুধু PDF ফাইল আপলোড করুন।' : 'Please select a PDF document.');
      return;
    }
    if (!isImage && !(acceptPdf && isPdf)) {
      setError(
        lang === 'bn'
          ? 'শুধু JPG, PNG, WebP ছবি' + (acceptPdf ? ' অথবা PDF' : '') + ' আপলোড করা যাবে।'
          : 'Only JPG, PNG, WebP images' + (acceptPdf ? ' or PDF files' : '') + ' are supported.'
      );
      return;
    }
    if (isPdf && file.size > 3.8 * 1024 * 1024) {
      setError(lang === 'bn' ? 'PDF ফাইল সর্বোচ্চ 3.8 MB হতে পারবে।' : 'PDF file must be under 3.8 MB.');
      return;
    }

    setUploading(true);
    try {
      let payload: { fileName: string; mimeType: string; base64Content: string };
      let compressionInfo = '';

      if (isImage) {
        const compressed = await compressImageFile(file, {
          maxDim: aspect === 'logo' ? 800 : 1600,
          preservePng: preservePng || aspect === 'logo',
        });
        payload = {
          fileName: compressed.fileName,
          mimeType: compressed.mimeType,
          base64Content: compressed.base64,
        };
        if (compressed.originalKb > compressed.savedKb) {
          compressionInfo =
            lang === 'bn'
              ? `অপ্টিমাইজড (${compressed.originalKb}KB → ${compressed.savedKb}KB)`
              : `Optimized (${compressed.originalKb}KB → ${compressed.savedKb}KB)`;
        }
      } else {
        const base64 = await readRawFileAsBase64(file);
        payload = {
          fileName: file.name,
          mimeType: 'application/pdf',
          base64Content: base64,
        };
      }

      const res = await fetch('/api/admin/media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bucket,
          subfolder,
          ...payload,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        data?: { url: string; directImageUrl?: string; fileName?: string };
      };
      if (!res.ok || !json.ok || !json.data?.url) {
        throw new Error(json.error || 'Upload failed.');
      }

      onChange(json.data.url);
      setStatusNote(
        compressionInfo ||
          (lang === 'bn' ? 'সফলভাবে আপলোড হয়েছে' : 'Uploaded to Drive')
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
          ? 'আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
          : 'Upload failed. Please try again.'
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#334155]">{label}</label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUrlInput((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#9A6D14] hover:underline"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>
              {showUrlInput
                ? lang === 'bn'
                  ? 'লিংক বক্স লুকান'
                  : 'Hide URL'
                : lang === 'bn'
                ? 'অথবা লিংক পেস্ট করুন'
                : 'Or paste URL'}
            </span>
          </button>
          {value ? (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setStatusNote('');
              }}
              aria-label={`Remove ${label}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{lang === 'bn' ? 'মুছুন' : 'Remove'}</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 transition-colors hover:border-[#94A3B8]">
        {previewImageUrl || previewExhausted ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              className={`relative overflow-hidden rounded-lg border border-[#E2E8F0] bg-white ${aspectBoxClass}`}
            >
              {previewImageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={previewImageUrl}
                  alt={label}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  onError={() => setPreviewAttempt((n) => n + 1)}
                  className={`h-full w-full ${aspect === 'logo' ? 'object-contain p-2' : 'object-cover'}`}
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[#091324] p-3 text-center text-[#F3E5C2]">
                  <AlertTriangle className="h-4 w-4 text-[#D49B2A]" />
                  <p className="text-[11px] font-medium leading-snug">
                    {lang === 'bn'
                      ? 'প্রিভিউ লোড হয়নি — Drive পারমিশন যাচাই করুন'
                      : 'Preview failed — check Drive sharing'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewAttempt(0)}
                    className="inline-flex items-center gap-1 rounded bg-[#D49B2A] px-2.5 py-1 text-[10px] font-semibold text-[#091324] hover:bg-[#BC8720] cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>{lang === 'bn' ? 'আবার চেষ্টা করুন' : 'Retry'}</span>
                  </button>
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1E36] hover:border-[#D49B2A] hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9A6D14]" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-[#9A6D14]" />
                )}
                <span>
                  {uploading
                    ? lang === 'bn'
                      ? 'আপলোড হচ্ছে...'
                      : 'Uploading...'
                    : lang === 'bn'
                    ? 'নতুন ছবি বদলান'
                    : 'Replace Photo'}
                </span>
              </button>
              {statusNote ? (
                <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{statusNote}</span>
                </p>
              ) : null}
            </div>
          </div>
        ) : value && isPdfUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F3E5C2]/40 text-[#9A6D14]">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#0F1E36]">
                  {lang === 'bn' ? 'সংযুক্ত ডকুমেন্ট / PDF' : 'Attached Document / PDF'}
                </p>
                <a
                  href={value}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A6D14] hover:underline"
                >
                  <span>{lang === 'bn' ? 'ফাইল দেখুন' : 'Open attachment'}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F1E36] hover:border-[#D49B2A] hover:bg-[#F8FAFC]"
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              <span>{lang === 'bn' ? 'বদলান' : 'Replace'}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-3 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#9A6D14] shadow-xs border border-[#F3E5C2]">
              {pdfOnly ? <FileText className="h-5 w-5" /> : <ImagePlus className="h-5 w-5" />}
            </div>
            <p className="mt-2 text-xs font-medium text-[#334155]">
              {pdfOnly
                ? lang === 'bn'
                  ? 'Google Drive-এ PDF ব্রোশিউর বা চেকলিস্ট আপলোড করুন'
                  : 'Upload PDF checklist or brochure directly to Drive'
                : lang === 'bn'
                ? 'ছবি সিলেক্ট করুন (অটো-কম্প্রেস হয়ে Google Drive-এ আপলোড হবে)'
                : 'Upload photo directly to Drive (auto-compressed for fast loading)'}
            </p>
            {hint ? <p className="mt-0.5 text-[11px] text-[#64748B]">{hint}</p> : null}
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0F1E36] px-4 py-2 text-xs font-semibold text-[#F3E5C2] transition-colors hover:bg-[#193052] disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>
                {uploading
                  ? lang === 'bn'
                    ? 'আপলোড হচ্ছে...'
                    : 'Uploading...'
                  : pdfOnly
                  ? lang === 'bn'
                    ? 'PDF ফাইল বাছুন'
                    : 'Choose PDF File'
                  : acceptPdf
                  ? lang === 'bn'
                    ? 'ছবি বা PDF আপলোড করুন'
                    : 'Upload Image or PDF'
                  : lang === 'bn'
                  ? 'ছবি আপলোড করুন'
                  : 'Upload Photo'}
              </span>
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept={
            pdfOnly
              ? 'application/pdf'
              : acceptPdf
              ? 'image/jpeg,image/png,image/webp,image/gif,application/pdf'
              : 'image/jpeg,image/png,image/webp,image/gif'
          }
          className="hidden"
          onChange={(e) => void handleFileSelect(e.target.files?.[0])}
        />
      </div>

      {showUrlInput ? (
        <input
          type="url"
          value={value}
          onChange={(e) => {
            const raw = e.target.value;
            onChange(pdfOnly ? raw : normalizeDriveImageUrl(raw, 'image'));
          }}
          placeholder={
            pdfOnly
              ? 'https://drive.google.com/file/d/.../view'
              : 'https://lh3.googleusercontent.com/... or Google Drive share link'
          }
          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
        />
      ) : null}

      {error ? (
        <p className="text-xs font-medium text-[#DC2626]">{error}</p>
      ) : null}
    </div>
  );
}
