// app/post/[id].tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Image,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../src/lib/firebase';
import { useAuth } from '../../src/providers/AuthProvider';
import {
  addComment,
  subscribeComments,
  deleteComment,
  CommentDoc,
  updateComment,
} from '../../src/services/comments';
import { useHeaderHeight } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deletePostCascade } from '@/src/services/posts';

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();

  const [post, setPost] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // 댓글 상태
  const [comments, setComments] = useState<(CommentDoc & { id: string })[]>([]);
  const [commentText, setCommentText] = useState('');
  const [sending, setSending] = useState(false);

  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();

  // 댓글 수정
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // 게시물 가져오기
  useEffect(() => {
    if (!id) return;
    const fetchPost = async () => {
      try {
        const snap = await getDoc(doc(db, 'posts', id));
        if (snap.exists()) setPost({ id: snap.id, ...snap.data() });
      } catch (e) {
        console.error('post fetch error', e);
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
  }, [id]);

  // 댓글 실시간 구독
  useEffect(() => {
    if (!id) return;
    const unsub = subscribeComments(id, (items) => setComments(items));
    return () => unsub();
  }, [id]);

  // 댓글 등록
  const onSend = useCallback(async () => {
    if (!user) {
      Alert.alert(
        '안내',
        '댓글을 작성하려면 로그인해주세요.',
        [
          { text: '취소', style: 'cancel' },
          { text: '로그인', onPress: () => router.push('/(auth)/sign-in') },
        ],
        { cancelable: true }
      );
      return;
    }

    const text = commentText.trim();
    if (!text) return;

    try {
      setSending(true);
      await addComment(id!, {
        text,
        authorUid: user.uid,
        authorName: user.displayName ?? '',
      });
      setCommentText('');
    } catch (e: any) {
      Alert.alert('오류', e?.message ?? '댓글 등록 실패');
    } finally {
      setSending(false);
    }
  }, [user, commentText, id, router]); // ✅ router 의존성 추가

  // 댓글 삭제
  const onDelete = useCallback(
    async (cid: string, authorUid: string) => {
      if (!user || user.uid !== authorUid) {
        return Alert.alert('안내', '본인 댓글만 삭제할 수 있습니다.');
      }
      try {
        await deleteComment(id!, cid);
      } catch (e: any) {
        Alert.alert('오류', e?.message ?? '삭제 실패');
      }
    },
    [user, id]
  );

  const startEdit = useCallback((c: CommentDoc & { id: string }) => {
    setEditingId(c.id);
    setEditingText(c.text ?? '');
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingText('');
  }, []);

  const saveEdit = useCallback(async () => {
    if (!user) return Alert.alert('안내', '로그인이 필요합니다.');
    if (!editingId) return;
    const newText = editingText.trim();
    if (!newText) return Alert.alert('안내', '내용을 입력하세요.');

    try {
      setSavingEdit(true);
      await updateComment(id!, editingId, newText);
      setEditingId(null);
      setEditingText('');
    } catch (e: any) {
      Alert.alert('오류', e?.message ?? '수정 실패');
    } finally {
      setSavingEdit(false);
    }
  }, [user, id, editingId, editingText]);

  const onEditPost = useCallback(() => {
    if (!post?.id) return;
    router.push({ pathname: '/write', params: { id: post.id } });
  }, [router, post?.id]);

  const onDeletePost = useCallback(() => {
    if (!post?.id) return;
    Alert.alert('삭제', '정말로 이 글을 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePostCascade(post.id);
            Alert.alert('삭제 완료', '글이 삭제되었습니다.');
            router.replace('/');
          } catch (e: any) {
            Alert.alert('오류', e?.message ?? '삭제 실패');
          }
        },
      },
    ]);
  }, [post?.id, router]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>게시물을 찾을 수 없습니다.</Text>
      </SafeAreaView>
    );
  }

  // ✅ 불리언 보장
  const isMine = !!user && user.uid === post.authorUid;

  return (
    <>
      <Stack.Screen
        options={{
          title: post.title ?? '게시글',
          headerRight: () =>
            isMine ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  onPress={onEditPost}
                  style={{ paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#eef2ff', borderRadius: 8 }}
                >
                  <Text style={{ color: '#3730a3' }}>수정</Text>
                </Pressable>
                <Pressable
                  onPress={onDeletePost}
                  style={{ paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#fee2e2', borderRadius: 8 }}
                >
                  <Text style={{ color: '#b91c1c' }}>삭제</Text>
                </Pressable>
              </View>
            ) : null,
        }}
      />

      <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          {/* 게시글 내용 */}
          {!!post.content && <Text style={{ fontSize: 16, lineHeight: 22 }}>{post.content}</Text>}

          {/* 게시글 이미지 */}
          {post.images?.length ? (
            <View style={{ marginTop: 12, gap: 12 }}>
              {post.images.map((uri: string, idx: number) => (
                <Image
                  key={idx}
                  source={{ uri }}
                  style={{ width: '100%', height: 200, borderRadius: 8 }}
                  resizeMode="cover"
                />
              ))}
            </View>
          ) : null}

          {/* 댓글 목록 */}
          <View
            style={{
              paddingTop: 16,
              borderTopWidth: 1,
              borderTopColor: '#eee',
              marginTop: 16,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', marginBottom: 8 }}>
              댓글 {comments.length}
            </Text>

            {comments.length === 0 ? (
              <Text style={{ color: '#888', marginBottom: 8 }}>첫 댓글을 남겨보세요.</Text>
            ) : (
              <View style={{ gap: 12 }}>
                {comments.map((c) => {
                  const mine = user?.uid === c.authorUid; // 변수명 충돌 피하기
                  const isEditing = editingId === c.id;

                  return (
                    <View
                      key={c.id}
                      style={{
                        paddingVertical: 8,
                        borderBottomWidth: 1,
                        borderBottomColor: '#f2f2f2',
                      }}
                    >
                      <Text style={{ fontWeight: '600' }}>{c.authorName || '익명'}</Text>

                      {isEditing ? (
                        <>
                          <TextInput
                            value={editingText}
                            onChangeText={setEditingText}
                            multiline
                            autoFocus
                            style={{
                              marginTop: 6,
                              borderWidth: 1,
                              borderColor: '#ddd',
                              borderRadius: 8,
                              padding: 10,
                              backgroundColor: '#fff',
                            }}
                          />
                          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                            <Pressable
                              disabled={savingEdit || !editingText.trim()}
                              onPress={saveEdit}
                              style={{
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 8,
                                backgroundColor:
                                  savingEdit || !editingText.trim() ? '#bbb' : '#222',
                              }}
                            >
                              <Text style={{ color: '#fff', fontWeight: '700' }}>
                                {savingEdit ? '저장중…' : '저장'}
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={cancelEdit}
                              style={{
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 8,
                                backgroundColor: '#efefef',
                              }}
                            >
                              <Text>취소</Text>
                            </Pressable>
                          </View>
                        </>
                      ) : (
                        <>
                          <Text style={{ marginTop: 4, lineHeight: 20 }}>{c.text}</Text>
                          {!!c.edited && (
                            <Text style={{ marginTop: 2, fontSize: 12, color: '#999' }}>
                              (수정됨)
                            </Text>
                          )}

                          {mine ? (
                            <View
                              style={{
                                flexDirection: 'row',
                                justifyContent: 'flex-end',
                                gap: 8,
                                marginTop: 6,
                              }}
                            >
                              <Pressable
                                onPress={() => startEdit(c)}
                                style={{
                                  paddingHorizontal: 10,
                                  paddingVertical: 6,
                                  borderRadius: 8,
                                  backgroundColor: '#eef2ff',
                                }}
                              >
                                <Text style={{ color: '#3730a3' }}>수정</Text>
                              </Pressable>

                              <Pressable
                                onPress={() => onDelete(c.id, c.authorUid)}
                                style={{
                                  paddingHorizontal: 10,
                                  paddingVertical: 6,
                                  borderRadius: 8,
                                  backgroundColor: '#fee2e2',
                                }}
                              >
                                <Text style={{ color: '#b91c1c' }}>삭제</Text>
                              </Pressable>
                            </View>
                          ) : null}
                        </>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* 댓글 입력창 */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={headerHeight + insets.bottom}
        >
          <View
            style={{
              flexDirection: 'row',
              gap: 8,
              alignItems: 'center',
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: '#eee',
              backgroundColor: '#fff',
            }}
          >
            <TextInput
              placeholder="댓글을 입력하세요"
              value={commentText}
              onChangeText={setCommentText}
              multiline
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#ddd',
                borderRadius: 10,
                padding: 12,
                minHeight: 44,
                backgroundColor: '#fff',
              }}
            />
            <Pressable
              disabled={sending || !commentText.trim()}
              onPress={onSend}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 10,
                backgroundColor: sending || !commentText.trim() ? '#bbb' : '#222',
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>등록</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}
