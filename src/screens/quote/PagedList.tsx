import React, { type ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl } from 'react-native';
import { Empty, LoadError, Loading, useListContent } from '../../ui/Screen';
import { color } from '../../ui/theme';

interface Props<T> {
  /** 목록과 함께 움직이는 위쪽 내용. */
  header: ReactElement;
  items: T[] | undefined;
  error: unknown;
  refreshing: boolean;
  refresh: () => void;
  reload: () => Promise<void>;
  loadingMore?: boolean;
  loadMore?: () => Promise<void>;
  keyOf: (item: T) => number;
  renderItem: (item: T) => ReactElement;
  empty: { title: string; description?: string };
}

/** 탭 화면의 목록. 불러오는 중, 오류, 빈 목록을 함께 그린다. */
export function PagedList<T>({ header, items, error, refreshing, refresh, reload, loadingMore, loadMore, keyOf, renderItem, empty }: Props<T>) {
  const content = useListContent(true);
  const state = items ? <Empty {...empty} /> : error ? <LoadError error={error} retry={() => void reload()} /> : <Loading />;
  return (
    <FlatList
      data={items ?? []} keyExtractor={item => String(keyOf(item))} renderItem={({ item }) => renderItem(item)}
      contentContainerStyle={content} showsVerticalScrollIndicator={false}
      ListHeaderComponent={header} ListEmptyComponent={state}
      ListFooterComponent={loadingMore ? <ActivityIndicator accessibilityLabel="더 불러오는 중" color={color.brand} /> : null}
      onEndReached={loadMore && (() => void loadMore())} onEndReachedThreshold={0.5}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brand} />}
    />
  );
}
