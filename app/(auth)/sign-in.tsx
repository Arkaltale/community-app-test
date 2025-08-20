import { Link, Redirect, Stack } from 'expo-router';
import { SafeAreaView, Text, TextInput, View, Pressable, Alert } from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../src/lib/firebase';
import { useState } from 'react';
import { useAuth } from '../../src/providers/AuthProvider';
import React from 'react';

export default function SignInScreen() {
    const { user } = useAuth();
    const [email, setEmail] = useState('');
    const [pw, setPw] = useState('');
    const [busy, setBusy] = useState(false);

    if (user) return <Redirect href="/" />;

    const onSubmit = async () => {
        if (!email || !pw) return Alert.alert('안내', '이메일과 비밀번호를 입력하세요.');
        try {
            setBusy(true);
            await signInWithEmailAndPassword(auth, email.trim(), pw);
        } catch (e: any) {
            Alert.alert('로그인 실패', e?.message ?? 'Unknown error');
        } finally {
            setBusy(false);
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff', padding: 16, gap: 12 }}>
            <Stack.Screen options={{ title: "" }} />
            <Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 12 }}>로그인</Text>
            <TextInput
                placeholder="이메일"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12 }}
            />
            <TextInput
                placeholder="비밀번호"
                secureTextEntry
                value={pw}
                onChangeText={setPw}
                style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12 }}
            />
            <Pressable
                disabled={busy}
                onPress={onSubmit}
                style={{
                    backgroundColor: busy ? '#bbb' : '#222',
                    padding: 14,
                    borderRadius: 10,
                    alignItems: 'center',
                    marginTop: 6,
                }}
            >
                <Text style={{ color: '#fff', fontWeight: '700' }}>로그인</Text>
            </Pressable>

            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                <Text>처음이신가요?</Text>
                <Link href="/(auth)/sign-up"><Text style={{ color: '#007aff' }}>회원가입</Text></Link>
            </View>
        </SafeAreaView>
    );
}
