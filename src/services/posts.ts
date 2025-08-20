import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit as qLimit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
  deleteDoc,
  getDoc,
  QueryDocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export type PostItem = {
  id: string;
  title: string;
  content?: string;
  images?: string[];
  authorUid: string;
  authorName?: string;
  commentCount: number; 
  createdAt?: any;
  updatedAt?: any;
};

export async function createPost(params: {
  title: string;
  content: string;
  images?: string[];
  authorUid: string;
  authorName?: string;
}) {
  const now = serverTimestamp();
  const ref = await addDoc(collection(db, 'posts'), {
    title: params.title,
    content: params.content,
    images: params.images ?? [],
    authorUid: params.authorUid,
    authorName: params.authorName ?? '',
    commentCount: 0,
    createdAt: now,
    updatedAt: now,
  });
  return ref.id;
}

export async function updatePost(id: string, data: {
  title?: string;
  content?: string;
  images?: string[];
}) {
  await updateDoc(doc(db, 'posts', id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

// 댓글까지 같이 제거(옵션)
export async function deletePostCascade(id: string) {
  const cs = await getDocs(collection(db, 'posts', id, 'comments'));
  await Promise.all(cs.docs.map(d => deleteDoc(d.ref)));
  await deleteDoc(doc(db, 'posts', id));
}

export async function fetchPostsPage(pageSize: number, cursor?: QueryDocumentSnapshot<DocumentData>) {
  const base = query(
    collection(db, 'posts'),
    orderBy('createdAt', 'desc'),
    qLimit(pageSize)
  );
  const q = cursor ? query(base, startAfter(cursor)) : base;

  const snap = await getDocs(q);
  const items: PostItem[] = snap.docs.map(d => {
    const data = d.data() as any;
    return {
      id: d.id,
      ...data,
      commentCount: data?.commentCount ?? 0,
    } as PostItem;
  });

  const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null;

  return { items, nextCursor };
}
