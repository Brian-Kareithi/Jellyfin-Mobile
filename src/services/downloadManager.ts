import { File } from 'expo-file-system';
import { jellyfinApi } from './jellyfinApi';
import { MediaItem } from '../types/jellyfin';
import { DOWNLOADS_DIR, useDownloadStore } from '../store/downloadStore';

function fileFor(itemId: string, extension = 'mp4'): File {
  return new File(DOWNLOADS_DIR, `${itemId}.${extension}`);
}

/** Finds a previously-created download file for this item regardless of container extension. */
function existingFileFor(itemId: string): File | null {
  if (!DOWNLOADS_DIR.exists) return null;
  const match = DOWNLOADS_DIR.list().find((f) => f instanceof File && f.name.startsWith(`${itemId}.`));
  return (match as File) || null;
}

function titleFor(item: MediaItem): { title: string; subtitle?: string } {
  if (item.Type === 'Episode') {
    const subtitle =
      item.SeasonNumber != null && item.IndexNumber != null
        ? `S${item.SeasonNumber}:E${item.IndexNumber} · ${item.Name}`
        : item.Name;
    return { title: item.SeriesName || item.Name, subtitle };
  }
  return { title: item.Name };
}

export function isDownloaded(itemId: string): boolean {
  const record = useDownloadStore.getState().downloads.find((d) => d.id === itemId);
  if (!record || record.status !== 'completed') return false;
  return new File(record.localUri).exists;
}

export function getLocalPlaybackUri(itemId: string): string | null {
  const record = useDownloadStore.getState().downloads.find((d) => d.id === itemId);
  if (!record || record.status !== 'completed') return null;
  const file = new File(record.localUri);
  return file.exists ? file.uri : null;
}

export function startDownload(item: MediaItem) {
  const store = useDownloadStore.getState();
  if (!DOWNLOADS_DIR.exists) {
    DOWNLOADS_DIR.create({ intermediates: true });
  }

  const stale = existingFileFor(item.Id);
  if (stale?.exists) {
    stale.delete();
  }

  const extension = item.MediaSources?.[0]?.Container?.toLowerCase() || 'mp4';
  const destination = fileFor(item.Id, extension);
  const url = jellyfinApi.getDownloadUrl(item.Id);
  const { title, subtitle } = titleFor(item);

  store.upsert({
    id: item.Id,
    title,
    subtitle,
    imageUri: jellyfinApi.getImageUrl(item.Id, 'Primary'),
    localUri: destination.uri,
    status: 'downloading',
    progress: 0,
    createdAt: Date.now(),
  });

  const downloadTask = File.createDownloadTask(url, destination, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      const current = useDownloadStore.getState().downloads.find((d) => d.id === item.Id);
      if (!current || current.status !== 'downloading') return;
      store.upsert({
        ...current,
        progress: totalBytes > 0 ? bytesWritten / totalBytes : current.progress,
        totalBytes: totalBytes > 0 ? totalBytes : current.totalBytes,
      });
    },
  });

  store.setTask(item.Id, downloadTask);

  downloadTask
    .downloadAsync()
    .then((file) => {
      store.clearTask(item.Id);
      if (!file) return; // cancelled/paused — leave state as-is
      const current = useDownloadStore.getState().downloads.find((d) => d.id === item.Id);
      if (current) {
        store.upsert({ ...current, status: 'completed', progress: 1, localUri: file.uri });
      }
    })
    .catch(() => {
      store.clearTask(item.Id);
      const current = useDownloadStore.getState().downloads.find((d) => d.id === item.Id);
      if (current && current.status === 'downloading') {
        store.upsert({ ...current, status: 'error' });
      }
    });
}

export function cancelDownload(itemId: string) {
  const store = useDownloadStore.getState();
  const task = store.getTask(itemId);
  task?.cancel();
  store.clearTask(itemId);
  deleteDownload(itemId);
}

export function deleteDownload(itemId: string) {
  try {
    const record = useDownloadStore.getState().downloads.find((d) => d.id === itemId);
    const file = record ? new File(record.localUri) : existingFileFor(itemId);
    if (file?.exists) file.delete();
  } catch {
    // file may already be gone — fine
  }
  useDownloadStore.getState().remove(itemId);
}
