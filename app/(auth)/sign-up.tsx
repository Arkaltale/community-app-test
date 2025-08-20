import { Link, Redirect, Stack } from 'expo-router';
import { SafeAreaView, Text, TextInput, View, Pressable, Alert } from 'react-native';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '../../src/lib/firebase';
import { useState } from 'react';
import { useAuth } from '../../src/providers/AuthProvider';
import React from 'react';

export default function SignUpScreen() {
    const { user } = useAuth();
    const [email, setEmail] = useState('');
    const [pw, setPw] = useState('');
    const [nickname, setNickname] = useState('');
    const [busy, setBusy] = useState(false);

    if (user) return <Redirect href="/" />;

    const onSubmit = async () => {
        if (!email || !pw) return Alert.alert('안내', '이메일과 비밀번호를 입력하세요.');
        try {
            setBusy(true);
            const cred = await createUserWithEmailAndPassword(auth, email.trim(), pw);
            if (nickname) {
                await updateProfile(cred.user, { displayName: nickname });
            }
            Alert.alert('완료', '회원가입이 완료되었습니다. 자동 로그인 됩니다.');
        } catch (e: any) {
            Alert.alert('회원가입 실패', e?.message ?? 'Unknown error');
        } finally {
            setBusy(false);
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff', padding: 16, gap: 12 }}>
            <Stack.Screen options={{ title: "" }} />
            <Text style={{ fontSize: 22, fontWeight: '700', marginBottom: 12 }}>회원가입</Text>
            <TextInput
                placeholder="닉네임 (선택)"
                value={nickname}
                onChangeText={setNickname}
                style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12 }}
            />
            <TextInput
                placeholder="이메일"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12 }}
            />
            <TextInput
                placeholder="비밀번호 (6자 이상)"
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
                <Text style={{ color: '#fff', fontWeight: '700' }}>회원가입</Text>
            </Pressable>

            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                <Text>이미 계정이 있나요?</Text>
                <Link href="/(auth)/sign-in"><Text style={{ color: '#007aff' }}>로그인</Text></Link>
            </View>
        </SafeAreaView>
    );
}
