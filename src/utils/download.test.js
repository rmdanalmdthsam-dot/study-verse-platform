import { test } from 'node:test';
import assert from 'node:assert/strict';
import { downloadFile, playInteractionSound } from './download.js';

function installDownloadMocks(context, { response }) {
  const originalFetch = globalThis.fetch;
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalAudioContext = globalThis.AudioContext;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const calls = { sound: 0, clicked: 0, fetched: null };

  class MockAudioContext {
    state = 'running';
    currentTime = 0;
    destination = {};
    createOscillator() {
      return {
        frequency: { setValueAtTime() {} },
        connect() {},
        start() { calls.sound += 1; },
        stop() {},
        set onended(_handler) {}
      };
    }
    createGain() {
      return {
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}
      };
    }
    close() { this.state = 'closed'; return Promise.resolve(); }
  }

  globalThis.fetch = async (url, options) => {
    calls.fetched = { url, options };
    return response;
  };
  globalThis.window = {};
  globalThis.document = {
    body: { append() {} },
    createElement() {
      return {
        click() { calls.clicked += 1; },
        remove() {}
      };
    }
  };
  globalThis.AudioContext = MockAudioContext;
  URL.createObjectURL = () => 'blob:test-download';
  URL.revokeObjectURL = () => {};

  context.after(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
    if (originalAudioContext === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = originalAudioContext;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  return calls;
}

test('download plays a tick only after the file has been fetched and saved', async (context) => {
  const calls = installDownloadMocks(context, {
    response: { ok: true, blob: async () => new Blob(['file']) }
  });

  await downloadFile('https://api.example.test/file', 'notes.pdf');

  assert.equal(calls.fetched.options.credentials, 'include');
  assert.equal(calls.clicked, 1);
  assert.equal(calls.sound, 1);
});

test('failed downloads do not play a tick or start a file save', async (context) => {
  const calls = installDownloadMocks(context, {
    response: { ok: false, blob: async () => new Blob() }
  });

  await assert.rejects(downloadFile('https://api.example.test/missing', 'missing.pdf'), /تعذر تنزيل الملف/);

  assert.equal(calls.clicked, 0);
  assert.equal(calls.sound, 0);
});

test('interactive controls can play the shared, browser-compatible feedback sound', async (context) => {
  const calls = installDownloadMocks(context, {
    response: { ok: true, blob: async () => new Blob(['file']) }
  });

  assert.equal(playInteractionSound(), true);
  assert.equal(calls.sound, 1);
});
