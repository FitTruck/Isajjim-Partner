import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import type { EstimateImage } from '../../types/quote';
import { Card } from '../../ui/Card';
import ImageViewerModal from '../../ui/ImageViewer';
import { RemotePhoto, useRetry } from '../../ui/RemotePhoto';

/** onExpired는 사진이 열리지 않을 때 새 주소를 받아 온다. */
export function PhotosCard({ images, onExpired }: { images: EstimateImage[]; onExpired: () => unknown }) {
  const retry = useRetry(onExpired);
  const [opened, setOpened] = useState<number | null>(null);
  return (
    <Card title="고객이 올린 사진">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.list} contentContainerStyle={styles.content}>
        {images.map(({ imageId, imageUrl }, i) => (
          <Pressable key={imageId} accessibilityRole="imagebutton" accessibilityLabel={`사진 ${i + 1} 크게 보기`} onPress={() => setOpened(i)}>
            <RemotePhoto uri={imageUrl} onFail={retry} style={styles.photo} contentFit="cover" />
          </Pressable>
        ))}
      </ScrollView>
      {opened !== null && (
        <ImageViewerModal
          visible count={images.length} initialIndex={opened} onClose={() => setOpened(null)}
          renderImage={(i, width, height) => (
            <RemotePhoto uri={images[i].imageUrl} onFail={retry} style={{ width, height: height * 0.8 }} contentFit="contain"
              accessibilityLabel={`사진 ${i + 1}`} />
          )}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { marginHorizontal: -16 },
  content: { gap: 8, paddingHorizontal: 16 },
  photo: { width: 76, height: 76, borderRadius: 12 },
});
