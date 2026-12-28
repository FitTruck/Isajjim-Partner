import { getMyProfile } from '../../api/partnerApi';
import { getMe } from '../../api/userApi';
import type { PartnerProfile } from '../../types/partner';

export interface CompanyProfile { profile: PartnerProfile; photo?: string }

/** 업체 정보와 대표 사진. 사진은 계정에 있어 따로 받고, 못 받아도 업체 정보는 보여준다. */
export async function getCompany(): Promise<CompanyProfile> {
  const [profile, me] = await Promise.all([getMyProfile(), getMe().catch(() => undefined)]);
  return { profile, photo: me?.profileImageUrl };
}
