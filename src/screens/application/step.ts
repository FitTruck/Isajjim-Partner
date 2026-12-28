import type { ApprovalStatus, PartnerProfile } from '../../types/partner';

/** 신청서를 쓰는 단계. 쓰고 있지 않으면 null. */
export type Step = 'scale' | 'form';

/** 신청 화면에서 보여줄 것. 쓰는 사이 승인되면 더 고칠 수 없으므로 승인 화면이 먼저다. */
export function applicationView(profile: PartnerProfile | null, step: Step | null): Step | ApprovalStatus {
  if (profile?.approvalStatus === 'APPROVED') return 'APPROVED';
  return step ?? profile?.approvalStatus ?? 'scale';
}

/** 앞 단계. 처음 신청하는 사람은 규모 선택보다 앞으로 갈 곳이 없어 undefined. */
export function previousStep(view: Step | ApprovalStatus, applied: boolean): Step | null | undefined {
  if (view === 'form') return 'scale';
  return view === 'scale' && applied ? null : undefined;
}
