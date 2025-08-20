import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ActivityIndicator, Image, Pressable, SafeAreaView, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../src/lib/firebase';
import { useAuth } from '../src/providers/AuthProvider';
import { createPost, updatePost } from '../src/services/posts';
import { uploadImageWithProgress } from '../src/services/storage';

export default function WriteScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const router = useRouter();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // 수정 모드일 때 기존 글 로딩
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      const snap = await getDoc(doc(db, 'posts', String(id)));
      if (snap.exists()) {
        const d = snap.data() as any;
        setTitle(d.title ?? '');
        setContent(d.content ?? '');
        setImages(d.images ?? []);
      }
    })();
  }, [isEdit, id]);

  // 이미지 선택/업로드
  const pickImages = useCallback(async () => {
    if (!user) return Alert.alert('안내', '로그인이 필요합니다.');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('권한 필요', '사진 보관함 접근 권한이 필요합니다.');

    const res = await ImagePicker.launchImageLibraryAsync({ allowsMultipleSelection: true, quality: 0.9 });
    if (res.canceled) return;

    setUploading(true);
    try {
      const urls: string[] = [];
      for (const a of res.assets) {
        const path = `posts/${user.uid}/${Date.now()}_${Math.floor(Math.random()*1e6)}.jpg`;
        const url = await uploadImageWithProgress(a.uri, path);
        urls.push(url);
      }
      setImages(prev => [...prev, ...urls]);
    } catch (e: any) {
      Alert.alert('업로드 실패', e?.message ?? '이미지 업로드 중 오류');
    } finally {
      setUploading(false);
    }
  }, [user]);

  const removeImage = (idx: number) => {
    setImages(prev => prev.filter((_, i) => i !== idx));
  };

  const onSubmit = useCallback(async () => {
    if (!user) return Alert.alert('안내', '로그인이 필요합니다.');
    if (!title.trim()) return Alert.alert('안내', '제목을 입력하세요.');
    if (!content.trim() && images.length === 0) {
      return Alert.alert('안내', '본문을 입력하거나 이미지를 첨부하세요.');
    }
    try {
      setSubmitting(true);
      if (isEdit) {
        await updatePost(String(id), {
          title: title.trim(),
          content: content.trim(),
          images,
        });
        Alert.alert('완료', '수정되었습니다.');
      } else {
        await createPost({
          title: title.trim(),
          content: content.trim(),
          images,
          authorUid: user.uid,
          authorName: user.displayName ?? '',
        });
        Alert.alert('완료', '등록되었습니다.');
      }
      router.replace('/');
    } catch (e: any) {
      Alert.alert('오류', e?.message ?? (isEdit ? '수정 실패' : '등록 실패'));
    } finally {
      setSubmitting(false);
    }
  }, [user, isEdit, id, title, content, images, router]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff', padding: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 12 }}>
        {isEdit ? '글 수정' : '글 작성'}
      </Text>

      <TextInput
        placeholder="제목"
        value={title}
        onChangeText={setTitle}
        style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, marginBottom: 12, backgroundColor: '#fff' }}
      />

      <TextInput
        placeholder="내용을 입력하세요"
        value={content}
        onChangeText={setContent}
        multiline
        style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, minHeight: 160, backgroundColor: '#fff', marginBottom: 12 }}
      />

      {/* 이미지 프리뷰 + 삭제 */}
      <View style={{ gap: 8, marginBottom: 12 }}>
        {images.map((u, idx) => (
          <View key={idx} style={{ borderWidth: 1, borderColor: '#eee', borderRadius: 8, overflow: 'hidden' }}>
            <Image source={{ uri: u }} style={{ width: '100%', height: 200 }} resizeMode="cover" />
            <Pressable onPress={() => removeImage(idx)} style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>
              <Text style={{ color: '#fff' }}>삭제</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <Pressable disabled={uploading} onPress={pickImages} style={{ paddingVertical: 10, borderRadius: 8, backgroundColor: uploading ? '#bbb' : '#efefef', alignItems: 'center', marginBottom: 12 }}>
        <Text>{uploading ? '업로드 중…' : '+ 이미지 첨부'}</Text>
      </Pressable>

      <Pressable disabled={submitting} onPress={onSubmit} style={{ backgroundColor: submitting ? '#bbb' : '#222', padding: 14, borderRadius: 10, alignItems: 'center' }}>
        {submitting ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '700' }}>{isEdit ? '수정 완료' : '등록'}</Text>}
      </Pressable>
    </SafeAreaView>
  );
}
