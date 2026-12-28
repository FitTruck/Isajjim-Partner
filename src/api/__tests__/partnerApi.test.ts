import { expect, it, jest } from '@jest/globals';
import api from '../axiosInstance';
import { updateMovingScales } from '../partnerApi';

jest.mock('../axiosInstance', () => ({ put: jest.fn() }));

it('이사 규모만 바꿀 때 영업 정보와 별도로 선택한 규모 전체를 보낸다', async () => {
  await updateMovingScales(['FAMILY', 'SMALL']);
  expect(api.put).toHaveBeenCalledTimes(1);
  expect(api.put).toHaveBeenCalledWith('/api/v1/partner/service-info/moving-scales', { movingScales: ['FAMILY', 'SMALL'] });
});
