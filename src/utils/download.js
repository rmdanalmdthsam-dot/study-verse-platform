function playTone(frequency, volume, duration) {
  const AudioContextConstructor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioContextConstructor) return false;

  let context;
  try {
    context = new AudioContextConstructor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startTime = context.currentTime;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration - 0.005);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.onended = () => { void context.close(); };

    if (context.state === 'suspended') void context.resume().catch(() => {});
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
    return true;
  } catch {
    if (context && context.state !== 'closed') void context.close();
    return false;
  }
}

export function playDownloadSound() {
  return playTone(1250, 0.07, 0.06);
}

export function playInteractionSound() {
  return playTone(880, 0.025, 0.045);
}

export async function downloadFile(url, filename) {
  const safeFilename = String(filename || 'download').replace(/[\\/:*?"<>|]/g, '_');
  const canSaveToDisk = typeof window !== 'undefined' &&
    typeof window.showSaveFilePicker === 'function';
  const fileHandle = canSaveToDisk
    ? await window.showSaveFilePicker({ suggestedName: safeFilename })
    : null;

  const response = await fetch(url, { credentials: 'include' });
  if (!response.ok) throw new Error('تعذر تنزيل الملف');

  if (fileHandle) {
    const writable = await fileHandle.createWritable();
    if (response.body) await response.body.pipeTo(writable);
    else {
      await writable.write(await response.blob());
      await writable.close();
    }
  } else {
    const objectUrl = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = safeFilename;
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  playDownloadSound();
}
