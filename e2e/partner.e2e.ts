import { expect, test } from '@playwright/test';

const mockOrigin = `http://127.0.0.1:${process.env.MOCK_PORT || '8170'}`;

test.beforeEach(async ({ page, request, baseURL }) => {
  const webOrigin = new URL('/', baseURL).origin;
  await page.route(url => url.origin !== webOrigin && url.origin !== mockOrigin, route => route.abort());
  await expect(await request.get(`${mockOrigin}/__set?app=APPROVED`)).toBeOK();

  await page.goto('/');
  await page.getByRole('button', { name: '카카오로 시작하기' }).click();
  await expect(page.getByRole('heading', { name: '한결익스프레스' })).toBeVisible();
});

test('새 요청에 견적을 보내면 보낸 견적에서 금액과 설명을 확인할 수 있다', async ({ page }) => {
  const message = '포장과 가구 조립이 포함된 금액이에요';
  await page.getByRole('button', { name: /새 견적 요청/ }).click();
  await page.getByRole('button', { name: /새 요청.*마포구.*고양시/ }).click();
  await page.getByRole('button', { name: '견적 작성하기' }).click();
  await page.getByRole('textbox', { name: '이사 총금액' }).fill('735000');
  await page.getByRole('textbox', { name: '고객에게 보낼 설명' }).fill(message);
  await page.getByRole('button', { name: '견적 보내기' }).click();

  const confirmation = page.getByRole('dialog');
  await expect(confirmation).toContainText('735,000원');
  await confirmation.getByRole('button', { name: '견적 보내기' }).click();
  await expect(page.getByText('견적을 보냈어요')).toBeVisible();
  await page.getByRole('button', { name: '보낸 견적 보기' }).click();
  await expect(page.getByRole('tab', { name: '견적 요청', selected: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: /보낸 견적/, selected: true })).toBeVisible();
  await page.getByRole('button', { name: /고객 확인 중.*마포구.*고양시.*735,000원/ }).click();
  await expect(page.getByText(message)).toBeVisible();
});

test('예약 취소 후 상세 조회에 실패해도 고객 이름과 상세 주소가 남지 않는다', async ({ page }) => {
  await page.getByRole('tab', { name: '일정', exact: true }).click();
  await page.getByRole('button', { name: /예약 확정.*950,000원/ }).click();
  const privateInfo = ['김서연', '101동 1203호', '3층 301호'];
  for (const text of privateInfo) await expect(page.getByText(text)).toBeVisible();

  await page.getByRole('button', { name: '예약 취소하기' }).click();
  const reason = '트럭 수리가 필요해요';
  await page.getByRole('textbox', { name: '취소하는 이유' }).fill(reason);
  // 상세 조회만 끊고 하위 경로인 /cancel 요청은 모의 서버에서 처리한다.
  const detail = `${mockOrigin}/api/v1/partner/quote-requests/*`;
  await page.route(detail, route => route.abort());
  await page.getByRole('button', { name: '예약 취소하기' }).click();
  await expect(page.getByText('인터넷에 연결되지 않았어요')).toBeVisible();
  for (const text of privateInfo) await expect(page.getByText(text)).toHaveCount(0);

  await page.unroute(detail);
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect(page.getByText('예약이 취소됐어요')).toBeVisible();
  await expect(page.getByText(reason)).toBeVisible();
  for (const text of privateInfo) await expect(page.getByText(text)).toHaveCount(0);
});

test('고객 사진 주소가 만료되면 한 번 다시 조회해 사진을 보여 준다', async ({ page }) => {
  let issued = 0;
  let valid = 2;
  const photoRequests: string[] = [];
  await page.route(`${mockOrigin}/api/v1/partner/quote-requests/*`, async route => {
    const response = await route.fetch();
    const body = await response.json();
    issued += 1;
    for (const image of body.data.estimate.images) image.imageUrl += `?X-Amz-Signature=${issued}`;
    await route.fulfill({ response, json: body });
  });
  await page.route(`${mockOrigin}/img/room-*`, route => {
    const { searchParams } = new URL(route.request().url());
    photoRequests.push(route.request().url());
    return Number(searchParams.get('X-Amz-Signature')) >= valid ? route.continue() : route.fulfill({ status: 403 });
  });
  const photo = page.getByLabel('사진 1 크게 보기').locator('img');
  const loaded = () => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);

  await page.getByRole('button', { name: /새 견적 요청/ }).click();
  await page.getByRole('button', { name: /새 요청.*마포구.*고양시/ }).click();
  await expect(photo).toHaveAttribute('src', /Signature=2$/);
  await expect.poll(loaded).toBe(true);
  expect(issued).toBe(2);

  // 새 주소도 열리지 않으면 조회를 되풀이하지 않는다.
  valid = Infinity;
  photoRequests.length = 0;
  await page.goBack();
  await page.getByRole('button', { name: /새 요청.*마포구.*고양시/ }).click();
  await expect.poll(() => photoRequests.some(url => url.endsWith('Signature=4'))).toBe(true);
  await page.waitForTimeout(1500);
  expect(issued).toBe(4);
});
