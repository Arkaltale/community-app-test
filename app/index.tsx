import React, { useEffect, useState, useCallback } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    SafeAreaView,
    Text,
    View,
    RefreshControl,
    Alert,
} from 'react-native';
import { Link, useRouter, useFocusEffect, Stack } from 'expo-router';
import { fetchPostsPage } from '../src/services/posts';
import { useAuth } from '../src/providers/AuthProvider';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { HeaderAuthButton } from '@/components/HeaderAuthButton';

type Item = {
    id: string;
    title: string;
    content?: string;
    images?: string[];
    commentCount?: number;
    createdAt?: any;
};

type ViewMode = 'list' | 'detail';

export default function IndexScreen() {
    const router = useRouter();
    const { user, loading: authLoading, signOut } = useAuth();
    const [items, setItems] = useState<Item[]>([]);
    const [cursor, setCursor] = useState<any>(null);
    const [busy, setBusy] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [viewMode, setViewMode] = useState<ViewMode>('detail'); // 목록/상세 보기 모드
    const pageSize = 10;

    const loadFirst = useCallback(async () => {
        setBusy(true);
        const { items, nextCursor } = await fetchPostsPage(pageSize);
        setItems(items);
        setCursor(nextCursor);
        setBusy(false);
    }, [pageSize]);

    const loadMore = useCallback(async () => {
        if (!cursor || loadingMore) return;
        setLoadingMore(true);
        const { items: more, nextCursor } = await fetchPostsPage(pageSize, cursor);
        setItems(prev => [...prev, ...more]);
        setCursor(nextCursor);
        setLoadingMore(false);
    }, [cursor, loadingMore, pageSize]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        const { items, nextCursor } = await fetchPostsPage(pageSize);
        setItems(items);
        setCursor(nextCursor);
        setRefreshing(false);
    }, [pageSize]);

    useFocusEffect(
        useCallback(() => {
            loadFirst();
        }, [loadFirst])
    );

    useEffect(() => {
        let first = true;
        const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(10));
        const unsub = onSnapshot(
            q,
            (snap) => {
                setItems((prev) => {
                    const prevMap = new Map(prev.map(p => [p.id, p]));
                    snap.docs.forEach(d => {
                        prevMap.set(d.id, { id: d.id, ...(d.data() as any) });
                    });
                    const next = Array.from(prevMap.values()).sort((a, b) => {
                        const as = a.createdAt?.seconds ?? 0;
                        const bs = b.createdAt?.seconds ?? 0;
                        return bs - as;
                    });
                    return next;
                });
                if (first) { setBusy(false); first = false; }
            },
            (err) => {
                console.error('posts snapshot error:', err);
                setBusy(false);
            }
        );
        return () => unsub();
    }, []);

    const TopBar = () => (
        <View
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
            }}
        >
            <Text style={{ fontSize: 20, fontWeight: '700' }}></Text>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                {/* 보기 모드 토글 */}
                <View style={{ flexDirection: 'row', backgroundColor: '#efefef', borderRadius: 8 }}>
                    <Pressable
                        onPress={() => setViewMode('list')}
                        style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                            backgroundColor: viewMode === 'list' ? '#ddd' : 'transparent',
                        }}
                    >
                        <Text style={{ fontWeight: viewMode === 'list' ? '700' : '500' }}>목록</Text>
                    </Pressable>
                    <Pressable
                        onPress={() => setViewMode('detail')}
                        style={{
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                            backgroundColor: viewMode === 'detail' ? '#ddd' : 'transparent',
                        }}
                    >
                        <Text style={{ fontWeight: viewMode === 'detail' ? '700' : '500' }}>상세</Text>
                    </Pressable>
                </View>

                {authLoading ? (
                    <ActivityIndicator />
                ) : user ? (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                        <Link href="/write" asChild>
                            <Pressable
                                style={{
                                    paddingHorizontal: 12,
                                    paddingVertical: 8,
                                    backgroundColor: '#222',
                                    borderRadius: 8,
                                }}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700' }}>글작성</Text>
                            </Pressable>
                        </Link>
                    </View>
                ) : null}
            </View>
        </View>
    );

    const renderItem = ({ item }: { item: Item }) => {
        const thumb = item.images?.[0];
        const preview = (item.content ?? '').trim();

        const showPreview = viewMode === 'detail';
        const showThumb = viewMode === 'detail' && !!thumb;

        const cardPadding = viewMode === 'list' ? 12 : 16;

        return (
            <Link href={`/post/${item.id}`} asChild>
                <Pressable
                    style={{
                        padding: cardPadding,
                        borderRadius: 12,
                        backgroundColor: '#f6f6f8',
                        borderWidth: 1,
                        borderColor: '#eee',
                        marginBottom: 12,
                    }}
                >
                    <Text style={{ fontSize: 16, fontWeight: '700' }}>{item.title}</Text>

                    {showThumb ? (
                        <Image
                            source={{ uri: thumb! }}
                            style={{
                                width: '100%',
                                height: 160,
                                borderRadius: 8,
                                marginTop: 8,
                                backgroundColor: '#eee',
                            }}
                            resizeMode="cover"
                        />
                    ) : null}

                    {showPreview && !!preview && (
                        <Text style={{ color: '#666', marginTop: 8 }} numberOfLines={2}>
                            {preview}
                        </Text>
                    )}

                    {'commentCount' in item && typeof item.commentCount === 'number' ? (
                        <Text style={{ color: '#888', marginTop: 8 }}>댓글 {item.commentCount}</Text>
                    ) : null}
                </Pressable>
            </Link>
        );
    };

    if (busy) {
        return (
            <>
                <Stack.Screen options={{ title: '케이엘피 커뮤니티' }} />
                <SafeAreaView style={{ flex: 1, backgroundColor: '#fff', padding: 16 }}>
                    <TopBar />
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                        <ActivityIndicator />
                    </View>
                </SafeAreaView>
            </>
        );
    }

    return (
        <>
            <Stack.Screen
                options={{
                    title: '케이엘피 커뮤니티',
                    headerRight: () => <HeaderAuthButton style={{ marginRight: 2 }} />,
                    headerBackVisible: false,
                }}
            />
            <SafeAreaView style={{ flex: 1, backgroundColor: '#fff', padding: 16 }}>
                <TopBar />

                <FlatList
                    data={items}
                    keyExtractor={(it) => it.id}
                    renderItem={renderItem}
                    onEndReached={loadMore}
                    onEndReachedThreshold={0.4}
                    ListFooterComponent={
                        loadingMore ? <ActivityIndicator style={{ marginVertical: 12 }} /> : null
                    }
                    ListEmptyComponent={<Text style={{ color: '#666' }}>표시할 글이 없어요.</Text>}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                    showsVerticalScrollIndicator={false}
                />
            </SafeAreaView>
        </>
    );
}
