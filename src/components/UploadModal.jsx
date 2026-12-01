import React, { useState, useRef } from 'react';
import { Upload, X, Check, Camera, AlertCircle } from 'lucide-react';
import { uploadFile } from '../utils/api';
import { getUploadSelectionError, getUploadTitle, uploadFiles } from '../utils/uploadBatch';

export default function UploadModal({ isOpen, onClose, subjects = [], onUploadSuccess }) {
  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || '');
  const [tags, setTags] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState('');
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFilesSelected = (selection) => {
    const selectedFiles = Array.from(selection || []);
    const selectionError = getUploadSelectionError(selectedFiles);
    if (selectionError) {
      setFiles([]);
      setTitle('');
      setError(selectionError);
      return;
    }

    setFiles(selectedFiles);
    setTitle(selectedFiles.length === 1 ? getUploadTitle(selectedFiles[0]) : '');
    setError(null);
  };

  const handleFileChange = (e) => {
    handleFilesSelected(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    handleFilesSelected(e.dataTransfer.files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const selectionError = getUploadSelectionError(files);
    if (selectionError) {
      setError(selectionError);
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const result = await uploadFiles(files, {
        title,
        subjectId: subjectId || subjects[0]?.id || '',
        tags
      }, (progress, file) => {
        setUploadProgress(progress);
        setCurrentFile(file.name);
      }, uploadFile);

      result.uploaded.forEach((uploadedFile) => {
        if (onUploadSuccess) onUploadSuccess(uploadedFile);
      });

      setIsUploading(false);
      if (result.failures.length) {
        const failedFiles = result.failures.map(({ file }) => file);
        setFiles(failedFiles);
        setTitle(failedFiles.length === 1 ? getUploadTitle(failedFiles[0]) : '');
        const failureDetails = result.failures
          .map(({ file, error: uploadError }) => `${file.name}: ${uploadError}`)
          .join('؛ ');
        setError(`تم رفع ${result.uploaded.length} من ${files.length} بنجاح. تعذر رفع: ${failureDetails}`);
        return;
      }

      resetForm();
      onClose();
    } catch (err) {
      setIsUploading(false);
      setError(err.message || 'حدث خطأ أثناء الرفع');
    }
  };

  const resetForm = () => {
    setFiles([]);
    setTitle('');
    setTags('');
    setUploadProgress(0);
    setCurrentFile('');
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600/20 border border-indigo-500/40 rounded-xl text-indigo-400">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">رفع محتوى تعليمي جديد</h3>
              <p className="text-xs text-slate-400">يدعم ملفات PDF، فيديوهات المحاضرات، الصور، والتسجيلات</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isUploading}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* File Drop Area */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            aria-label="اختيار ملفات للرفع"
            role="button"
            tabIndex={0}
            onClick={(e) => {
              if (e.target !== fileInputRef.current) fileInputRef.current?.click();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition ${
              files.length
                ? 'border-emerald-500/60 bg-emerald-950/20'
                : 'border-slate-700 hover:border-indigo-500/60 bg-slate-950/60'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              data-click-sound="off"
              multiple
              accept=".pdf,video/*,image/*,audio/*"
            />
            {/* Native Mobile Camera trigger */}
            <input
              type="file"
              ref={cameraInputRef}
              onChange={handleFileChange}
              className="hidden"
              data-click-sound="off"
              accept="image/*"
              capture="environment"
            />

            {files.length ? (
              <div className="text-center w-full">
                <div className="w-12 h-12 mx-auto mb-2 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400">
                  <Check className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-white">
                  {files.length === 1 ? files[0].name : `تم اختيار ${files.length} ملفات`}
                </p>
                <div className="mt-2 max-h-20 overflow-y-auto text-xs text-slate-400">
                  {files.slice(0, 4).map((selectedFile) => (
                    <p key={`${selectedFile.name}-${selectedFile.size}`} className="truncate">
                      {selectedFile.name} · {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  ))}
                  {files.length > 4 && <p>و {files.length - 4} ملفات أخرى</p>}
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-2 bg-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-slate-200">اسحب الملفات هنا، أو انقر للاختيار</p>
                <p className="text-xs text-slate-400 mt-1">يمكن اختيار حتى 20 ملف PDF معاً؛ 1 جيجابايت لكل ملف</p>
              </div>
            )}
          </div>

          {/* Quick Camera Capture Button (for Mobile phones photographing board) */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5 py-1 px-2.5 bg-indigo-950/40 border border-indigo-500/30 rounded-lg transition"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>تصوير مباشر بكاميرا الهاتف (سبورة / كشكول)</span>
            </button>
          </div>

          {/* One title applies to a single file; batches use each filename as the title. */}
          {files.length === 1 && <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">عنوان الملف / الدرس</label>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: محاضرة قوانين الحركة - الفصل الأول"
              className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition"
            />
          </div>}
          {files.length > 1 && (
            <p className="text-xs text-slate-400">
              سيُستخدم اسم كل ملف PDF كعنوان مستقل. يمكنك رفع ملفات الفيديو والصور والصوت بشكل منفصل.
            </p>
          )}

          {/* Subject Selector */}
          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">المادة الدراسية</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none transition"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.title} ({sub.code})
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div>
            <label className="text-xs font-medium text-slate-300 block mb-1.5">الوسوم / الكلمات المفتاحية (اختياري)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="مثال: مراجعة نهائية، قوانين، ملخص (مفصولة بفاصلة)"
              className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition"
            />
          </div>

          {/* Upload Progress Bar */}
          {isUploading && (
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-xs text-indigo-300">
                <span>جارٍ رفع {currentFile}...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-indigo-500 h-2 rounded-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Submit Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/30 transition flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>{isUploading ? 'جارٍ الرفع...' : 'رفع وحفظ'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
