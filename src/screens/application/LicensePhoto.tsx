import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { uploadPhoto } from '../../api/photoUpload';
import { useAction } from '../../hooks/useAction';
import { Icon } from '../../ui/Icon';
import { color, text } from '../../ui/theme';

/** 사업자등록증 사진. 고르면 바로 올리고, 올리는 동안에는 url을 비워 신청하지 못하게 한다. */
export function LicensePhoto({ url, onChange }: { url: string; onChange: (url: string) => void }) {
  const [preview, setPreview] = useState<string>();
  const [unreadable, setUnreadable] = useState(false);
  const { busy, run } = useAction();

  const pick = () => run(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: Platform.OS === 'android' ? 1 : 0.9 });
    if (result.canceled || !result.assets[0]) return;
    const [photo] = result.assets;
    onChange('');
    try {
      onChange(await uploadPhoto('BUSINESS_REGISTRATION', photo));
      setPreview(photo.uri);
      setUnreadable(false);
    } catch (error) {
      onChange(url);
      throw error;
    }
  });

  const label = busy ? '사진을 올리고 있어요' : url ? '사진 바꾸기' : '사진 올리기';
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`사업자등록증 ${label}`} accessibilityState={{ busy, disabled: busy }}
      disabled={busy} onPress={pick} style={({ pressed }) => [styles.box, pressed && styles.pressed]}
    >
      {busy ? <ActivityIndicator color={color.brand} />
        : url && !unreadable
          ? <Image source={{ uri: preview ?? url }} style={styles.photo} contentFit="contain" onError={() => setUnreadable(true)} />
          : <Icon name={url ? 'check-badge' : 'image-add'} size={url ? 40 : 24} />}
      <Text style={[text.rowStrong, styles.muted]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 118, padding: 16, gap: 8, alignItems: 'center', justifyContent: 'center',
    borderRadius: 12, backgroundColor: color.page,
  },
  pressed: { opacity: 0.68 },
  photo: { width: '100%', height: 200 },
  muted: { color: color.body },
});
