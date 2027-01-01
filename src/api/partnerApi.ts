import api from './axiosInstance';
import type { MovingScale, PartnerApplicationRequest, PartnerProfile, PartnerServiceInfoRequest } from '../types/partner';
import type { Settlement, SettlementAccount, SettlementStatus } from '../types/settlement';
import type { Page } from '../types/quote';
import { errorCode } from './errors';

const APPLICATION = '/api/v1/partner-applications';

/** 신청한 적이 없으면 null. */
export async function getMyApplication(): Promise<PartnerProfile | null> {
  try {
    return (await api.get(`${APPLICATION}/me`)).data.data;
  } catch (error) {
    if (errorCode(error) === 'PARTNER-001') return null;
    throw error;
  }
}

/** 승인된 업체만 들어오는 화면에서 쓴다. */
export async function getMyProfile(): Promise<PartnerProfile> {
  return (await api.get(`${APPLICATION}/me`)).data.data;
}

export async function createApplication(body: PartnerApplicationRequest): Promise<PartnerProfile> {
  return (await api.post(APPLICATION, body)).data.data;
}

export async function updateApplication(body: PartnerApplicationRequest): Promise<PartnerProfile> {
  return (await api.patch(`${APPLICATION}/me`, body)).data.data;
}

export async function deleteApplication(): Promise<void> {
  await api.delete(`${APPLICATION}/me`);
}

export async function updateServiceInfo(body: PartnerServiceInfoRequest): Promise<void> {
  await api.put('/api/v1/partner/service-info', body);
}

export async function updateMovingScales(movingScales: MovingScale[]): Promise<void> {
  await api.put('/api/v1/partner/service-info/moving-scales', { movingScales });
}

export async function getSettlements(page: number, status?: SettlementStatus, size = 20): Promise<Page<Settlement>> {
  return (await api.get('/api/v1/partner/settlements', { params: { status, page, size } })).data.data;
}

/** 등록한 계좌가 없으면 null. 계좌번호는 뒤 네 자리만 보인다. */
export async function getSettlementAccount(): Promise<SettlementAccount | null> {
  const account: Partial<SettlementAccount> | undefined = (await api.get('/api/v1/partner/settlement-account')).data.data;
  // 서버는 계좌가 없어도 null 필드를 뺀 빈 객체를 준다.
  return account?.accountNumber ? account as SettlementAccount : null;
}

export async function saveSettlementAccount(body: SettlementAccount): Promise<void> {
  await api.put('/api/v1/partner/settlement-account', body);
}
