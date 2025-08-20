import { storage } from '../lib/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

// URI를 Blob으로 변환
async function uriToBlob(uri: string): Promise<Blob> {
  const res = await fetch(uri);
  return await res.blob();
}

export async function uploadImageWithProgress(
  localUri: string,
  remotePath: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  const blob = await uriToBlob(localUri);
  const storageRef = ref(storage, remotePath);
  const task = uploadBytesResumable(storageRef, blob);

  return await new Promise<string>((resolve, reject) => {
    task.on(
      'state_changed',
      (snap) => {
        const pct = Math.floor((snap.bytesTransferred / snap.totalBytes) * 100);
        onProgress?.(pct);
      },
      (err) => reject(err),
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        resolve(url);
      }
    );
  });
}
