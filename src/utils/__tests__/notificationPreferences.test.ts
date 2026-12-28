import { expect, it, jest } from '@jest/globals';
import { pushDestination } from '../../domain/notification';
import { defaultPreferences, shouldNotify } from '../notificationPreferences';

jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('../../auth/tokenStorage', () => ({}));

it.each([
  { approvalStatus: 'APPROVED' },
  { approvalStatus: 'REJECTED', title: '파트너 신청 결과 안내' },
])('대상이 없는 심사 결과 $approvalStatus 알림은 표시하되 눌러도 화면을 열지 않는다', data => {
  expect(shouldNotify({ ...defaultPreferences, quote: false }, data)).toBe(true);
  expect(pushDestination(data)).toBeNull();
});

it('알림을 모두 끄면 심사 결과도 숨긴다', () => {
  expect(shouldNotify({ ...defaultPreferences, enabled: false }, { approvalStatus: 'APPROVED' })).toBe(false);
});

it('고객용 알림과 심사 결과가 아닌 대상 미지정 알림은 숨긴다', () => {
  expect(shouldNotify(defaultPreferences, { target: 'CUSTOMER', approvalStatus: 'APPROVED' })).toBe(false);
  expect(shouldNotify(defaultPreferences, { approvalStatus: 'PENDING' })).toBe(false);
  expect(shouldNotify(defaultPreferences, { type: 'CHAT_MESSAGE' })).toBe(false);
});
