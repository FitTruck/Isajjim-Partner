import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { won } from '../../domain/format';
import type { InfoRow } from '../../domain/quote';
import type { PaymentSummary, QuoteDetail, QuoteRequest } from '../../types/quote';
import { Button } from '../../ui/Button';
import { Card, Notice, QuoteCard, Rows } from '../../ui/Card';
import { useAppNavigation } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { BelongingsCard } from './BelongingList';
import type { DetailView } from './detailView';
import { LocationsCard } from './Locations';
import { PhotosCard } from './Photos';

/** 고객의 ID는 견적을 보낸 뒤에만 온다. */
function ChatButton({ label, customerId }: { label: string; customerId?: number }) {
  const navigation = useAppNavigation();
  if (customerId == null) return null;
  return <Button kind="gray" height={48} label={label} onPress={() => navigation.navigate('ChatRoom', { customerId })} />;
}

function SentQuoteCard({ price, message, customerId }: QuoteRequest) {
  const rows: InfoRow[] = [
    { label: '이사 총금액', value: price == null ? '-' : won(price) }, ...(message ? [{ label: '설명', value: message }] : []),
  ];
  return <Card title="보낸 견적"><Rows rows={rows} /><ChatButton label="고객과 채팅하기" customerId={customerId} /></Card>;
}

function PaymentCard({ paidAmount, unpaidAmount, refundAmount }: PaymentSummary) {
  const rows: InfoRow[] = [
    { label: '결제한 금액', value: won(paidAmount) }, { label: '남은 금액', value: won(unpaidAmount) },
    ...(refundAmount > 0 ? [{ label: '환불한 금액', value: won(refundAmount) }] : []),
  ];
  return <Card title="결제 정보"><Rows rows={rows} /></Card>;
}

export function DetailCards({ detail, view, reload }: { detail: QuoteDetail; view: DetailView; reload: () => unknown }) {
  const navigation = useAppNavigation();
  const { request, customerName, estimate, payment } = detail;
  const reserved = request.status === 'SELECTED';
  const images = estimate?.images ?? [];
  return (
    <>
      <QuoteCard request={request} status={view.status} rows={view.rows} />
      {view.notice.length > 0 && <Notice lines={view.notice} />}
      {request.status === 'CANCELED' && (
        <Card title="취소 이유"><Text style={[text.row, styles.reason]}>{request.cancelReason ?? '-'}</Text></Card>
      )}
      {reserved ? (
        <Card title="고객">
          <Rows rows={[{ label: '이름', value: customerName ?? '-' }]} />
          <ChatButton label="채팅하기" customerId={request.customerId} />
        </Card>
      ) : request.price != null && <SentQuoteCard {...request} />}
      {estimate && <LocationsCard request={request} estimate={estimate} />}
      {payment && <PaymentCard {...payment} />}
      {images.length > 0 && <PhotosCard images={images} onExpired={reload} />}
      {estimate && (
        <BelongingsCard estimate={estimate}
          onShowAll={() => navigation.navigate('Belongings', { quoteRequestId: request.quoteRequestId })} />
      )}
    </>
  );
}

const styles = StyleSheet.create({ reason: { color: color.strong } });
