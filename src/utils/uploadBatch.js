export const MAX_UPLOAD_BATCH_SIZE = 20;
export const MAX_UPLOAD_FILE_SIZE = 1024 * 1024 * 1024;

function isPdf(file) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
}

export function getUploadTitle(file) {
  return String(file.name || 'file').replace(/\.[^/.]+$/, '').slice(0, 200);
}

export function getUploadSelectionError(files) {
  if (!files.length) return 'يرجى اختيار ملف لرفعه';
  if (files.length > MAX_UPLOAD_BATCH_SIZE) {
    return `يمكنك رفع ${MAX_UPLOAD_BATCH_SIZE} ملفاً كحد أقصى في المرة الواحدة`;
  }
  if (files.some((file) => file.size > MAX_UPLOAD_FILE_SIZE)) {
    return 'حجم الملف يتجاوز الحد المسموح (1 جيجابايت)';
  }
  if (files.length > 1 && files.some((file) => !isPdf(file))) {
    return 'يمكنك اختيار عدة ملفات PDF معاً؛ ارفع ملفات الفيديو والصور والصوت كل ملف على حدة';
  }
  return null;
}

export async function uploadFiles(files, metadata, onProgress, uploader) {
  const totalBytes = files.reduce((total, file) => total + file.size, 0);
  let completedBytes = 0;
  const uploaded = [];
  const failures = [];

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const formData = new FormData();
    formData.append('file', file, file.name);
    const title = files.length === 1 ? metadata.title || getUploadTitle(file) : getUploadTitle(file);
    formData.append('title', title.slice(0, 200));
    formData.append('subjectId', metadata.subjectId || '');
    formData.append('tags', metadata.tags || '');

    try {
      const result = await uploader(formData, (fileProgress) => {
        if (!onProgress) return;
        const progress = totalBytes
          ? Math.floor(((completedBytes + (file.size * fileProgress) / 100) / totalBytes) * 100)
          : Math.floor(((index + fileProgress / 100) / files.length) * 100);
        onProgress(Math.min(progress, 99), file, index, files.length);
      });
      uploaded.push(result);
    } catch (error) {
      failures.push({ file, error: error.message || 'تعذر رفع الملف' });
    }

    completedBytes += file.size;
    if (onProgress) {
      const progress = totalBytes
        ? Math.floor((completedBytes / totalBytes) * 100)
        : Math.floor(((index + 1) / files.length) * 100);
      onProgress(Math.min(progress, 99), file, index, files.length);
    }
  }

  return { uploaded, failures };
}
