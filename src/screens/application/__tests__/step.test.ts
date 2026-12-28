import { describe, expect, it } from '@jest/globals';
import type { ApprovalStatus, PartnerProfile } from '../../../types/partner';
import { applicationView, previousStep } from '../step';

const profile = (approvalStatus: ApprovalStatus) => ({ approvalStatus }) as PartnerProfile;

describe('applicationView', () => {
  it('신청한 적이 없으면 규모 선택부터 시작한다', () => {
    expect(applicationView(null, null)).toBe('scale');
    expect(applicationView(null, 'form')).toBe('form');
  });

  it('신청했으면 심사 상태를 보여주고, 고치는 동안에는 신청서를 보여준다', () => {
    expect(applicationView(profile('PENDING'), null)).toBe('PENDING');
    expect(applicationView(profile('REJECTED'), null)).toBe('REJECTED');
    expect(applicationView(profile('REJECTED'), 'form')).toBe('form');
  });

  it('고치는 사이 승인되면 승인 화면으로 바뀐다', () => {
    expect(applicationView(profile('APPROVED'), 'form')).toBe('APPROVED');
  });
});

describe('previousStep', () => {
  it('신청서에서는 규모 선택으로 돌아간다', () => {
    expect(previousStep('form', false)).toBe('scale');
  });

  it('규모 선택에서는 신청한 사람만 심사 상태로 돌아간다', () => {
    expect(previousStep('scale', true)).toBeNull();
    expect(previousStep('scale', false)).toBeUndefined();
  });

  it('심사 상태에서는 앞 단계가 없다', () => {
    expect(previousStep('PENDING', true)).toBeUndefined();
  });
});
