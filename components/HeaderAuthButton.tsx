import React from 'react';
import { Alert, Pressable, Text, StyleSheet, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/src/providers/AuthProvider';

type Props = {
  style?: ViewStyle;
};

export function HeaderAuthButton({ style }: Props) {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const confirmSignOut = () => {
    Alert.alert('로그아웃', '정말 로그아웃할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '로그아웃', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  if (user) {
    return (
      <Pressable onPress={confirmSignOut} style={[styles.ghostBtn, style]}>
        <Text style={[styles.ghostText, styles.destructiveText]}>로그아웃</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => router.push('/(auth)/sign-in')}
      style={[styles.ghostBtn, style]}
    >
      <Text style={styles.ghostText}>로그인</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ghostBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB', // gray-300
    backgroundColor: 'transparent',
  },
  ghostText: {
    fontWeight: '700',
    color: '#111827', // gray-900
  },
  destructiveText: {
    color: '#DC2626', // red-600 
  },
});
