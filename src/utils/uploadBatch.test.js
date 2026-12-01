import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getUploadSelectionError,
  getUploadTitle,
  MAX_UPLOAD_BATCH_SIZE,
  MAX_UPLOAD_FILE_SIZE,
  uploadFiles
} from './uploadBatch.js';

function makePdf(name, content = 'pdf') {
  const file = new Blob([content], { type: 'application/pdf' });
  Object.defineProperty(file, 'name', { value: name });
  return file;
}

test('multi-file selection is limited to PDFs and the supported batch size', () => {
  assert.equal(getUploadSelectionError([makePdf('one.pdf'), makePdf('two.pdf')]), null);
  assert.equal(getUploadTitle(makePdf(`${'a'.repeat(210)}.pdf`)).length, 200);
  assert.match(getUploadSelectionError([makePdf('one.pdf'), new Blob(['image'])]), /عدة ملفات PDF/);
  const oversized = makePdf('large.pdf');
  Object.defineProperty(oversized, 'size', { value: MAX_UPLOAD_FILE_SIZE + 1 });
  assert.match(getUploadSelectionError([oversized]), /1 جيجابايت/);
  assert.match(
    getUploadSelectionError(Array.from({ length: MAX_UPLOAD_BATCH_SIZE + 1 }, (_, index) => makePdf(`${index}.pdf`))),
    /20 ملفاً/
  );
});

test('batch uploads use per-file names, report aggregate progress, and retain partial failures', async () => {
  const files = [makePdf('first.pdf', 'one'), makePdf('second.pdf', 'two'), makePdf('third.pdf', 'three')];
  const attempted = [];
  const progress = [];
  const result = await uploadFiles(
    files,
    { title: '', subjectId: 'math', tags: 'revision' },
    (percent) => progress.push(percent),
    async (formData, onUploadProgress) => {
      const file = formData.get('file');
      attempted.push({ name: file.name, title: formData.get('title') });
      onUploadProgress(100);
      if (file.name === 'second.pdf') throw new Error('network error');
      return { id: file.name };
    }
  );

  assert.deepEqual(attempted.map(({ name }) => name), ['first.pdf', 'second.pdf', 'third.pdf']);
  assert.deepEqual(attempted.map(({ title }) => title), ['first', 'second', 'third']);
  assert.deepEqual(result.uploaded.map(({ id }) => id), ['first.pdf', 'third.pdf']);
  assert.deepEqual(result.failures.map(({ file, error }) => [file.name, error]), [['second.pdf', 'network error']]);
  assert.ok(progress.every((value) => value <= 99));
  assert.equal(progress.at(-1), 99);
});
