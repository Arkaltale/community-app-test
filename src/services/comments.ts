import {
    addDoc, collection, serverTimestamp, orderBy, query, onSnapshot,
    limit as qlimit, startAfter, getDocs, deleteDoc, doc, runTransaction, increment,
    updateDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export type CommentDoc = {
    text: string;
    authorUid: string;
    authorName?: string;
    createdAt: any;
    updatedAt: any;
    edited?: boolean;
};

const commentsCol = (postId: string) => collection(db, 'posts', postId, 'comments');

// 댓글 추가
export async function addComment(postId: string, params: {
    text: string; authorUid: string; authorName?: string;
}) {
    const now = serverTimestamp();
    await runTransaction(db, async (tx) => {
        const ref = await addDoc(commentsCol(postId), {
            text: params.text,
            authorUid: params.authorUid,
            authorName: params.authorName ?? '',
            createdAt: now,
            updatedAt: now,
        } as CommentDoc);

        const postRef = doc(db, 'posts', postId);
        tx.update(postRef, { updatedAt: now, commentCount: increment(1) });

        return ref.id;
    });
}

export type CommentsPage = {
    items: (CommentDoc & { id: string })[];
    nextCursor?: any;
};

// 댓글 페이지 가져오기
export async function fetchCommentsPage(postId: string, pageSize = 20, cursor?: any): Promise<CommentsPage> {
    const base = [orderBy('createdAt', 'asc'), qlimit(pageSize)];
    const q = cursor ? query(commentsCol(postId), ...base, startAfter(cursor)) : query(commentsCol(postId), ...base);
    const snap = await getDocs(q);
    const items = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
    const nextCursor = snap.docs.length ? snap.docs[snap.docs.length - 1] : undefined;
    return { items, nextCursor };
}

// 실시간 구독
export function subscribeComments(postId: string, cb: (items: (CommentDoc & { id: string })[]) => void) {
    const q = query(commentsCol(postId), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => {
        const items = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
        cb(items);
    });
}

// 댓글 수정
export async function updateComment(postId: string, commentId: string, text: string) {
  const ref = doc(db, 'posts', postId, 'comments', commentId);
  await updateDoc(ref, {
    text,
    updatedAt: serverTimestamp(),
    edited: true,
  });
}

// 댓글 삭제
export async function deleteComment(postId: string, commentId: string) {
    await runTransaction(db, async (tx) => {
        await deleteDoc(doc(db, 'posts', postId, 'comments', commentId));
        const postRef = doc(db, 'posts', postId);
        tx.update(postRef, { commentCount: increment(-1) });
    });
}
