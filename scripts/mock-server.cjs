// 로컬 화면 검증용. 서버를 재시작하거나 /__set?app=APPROVED 로 초기화한다.
const http = require('node:http');
const { Server: WebSocketServer } = require('ws');

const port = Number(process.env.MOCK_PORT || 8170);
const apiOrigin = `http://127.0.0.1:${port}`;
const webOrigin = `http://localhost:${Number(process.env.MOCK_WEB_PORT || 8171)}`;
const appCallback = 'isajjim-partner://oauth2/callback';
const log = [];

const kst = (offsetMin = 0) => new Date(Date.now() + 9 * 3600e3 + offsetMin * 60e3).toISOString().slice(0, 19);
const day = d => kst(d * 1440).slice(0, 10);
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = () => ({
  accessToken: `${b64({ alg: 'none' })}.${b64({ sub: '7', exp: Date.now() / 1000 + 3600 })}.mock`,
  refreshToken: 'mock-refresh',
});
const img = (n, c) => `${apiOrigin}/img/${n}-${c}.svg`;

let state;
function reset(app = 'APPROVED') {
  const base = { movingScale: 'FAMILY', startArea: '서울 강남구 테헤란로', endArea: '서울 송파구 올림픽로', customerId: 21 };
  const q = (id, status, o) => ({
    ...base,
    quoteRequestId: id,
    status,
    movingDate: day(13),
    expiresAt: kst(480),
    canSendQuote: false,
    createdDate: kst(-600 - id),
    ...o,
  });
  state = {
    profile:
      app === 'NONE'
        ? null
        : {
            id: 3,
            userId: 7,
            companyName: '한결익스프레스',
            representativeName: '김한결',
            businessRegistrationNumber: '123-45-67890',
            businessAddress: '서울 강남구 테헤란로 123',
            contactPhone: '010-1234-5678',
            introduction: '포장이사 경력 10년이에요',
            businessRegistrationImageUrl: img('biz', 'ccc'),
            movingScales: ['SMALL', 'FAMILY'],
            serviceInfo: {
              regions: ['SEOUL', 'GYEONGGI'],
              oneTonTruckCount: 2,
              twoPointFiveTonTruckCount: 1,
              fiveTonTruckCount: 1,
              availableDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
              closedDates: [day(5)],
            },
            approvalStatus: app,
            ...(app === 'REJECTED' ? { rejectionReason: '사업자등록증 사진이 흐려서 번호를 읽을 수 없어요' } : {}),
            createdDate: kst(-3000),
          },
    account: { bankName: '국민은행', accountNumber: '**********1234', holderName: '김한결' },
    quotes: [
      q(1, 'RECEIVED', { canSendQuote: true, customerId: undefined }),
      q(2, 'RECEIVED', {
        canSendQuote: true,
        movingScale: 'SMALL',
        startArea: '서울 마포구 월드컵로',
        endArea: '경기 고양시 일산동구 중앙로',
        customerId: undefined,
        movingDate: day(20),
      }),
      q(3, 'SENT', { canSendQuote: true, price: 1150000, message: '포장, 사다리차가 포함된 금액이에요' }),
      q(4, 'SENT', { price: 890000, movingScale: 'SMALL', expiresAt: kst(-30) }),
      q(5, 'SELECTED', { movingDate: day(0), price: 950000 }),
      q(6, 'SELECTED', { movingDate: day(14), customerId: 22, price: 1150000 }),
      q(7, 'SELECTED', {
        movingDate: day(21),
        price: 1150000,
        proposedPrice: 1250000,
        proposedReason: '짐이 늘어서 트럭이 한 대 더 필요해요',
      }),
      q(8, 'COMPLETED', { movingDate: day(-3), price: 950000, completedAt: kst(-3 * 1440) }),
      q(9, 'COMPLETED', { movingDate: day(-10), price: 700000, completedAt: kst(-10 * 1440), movingScale: 'SMALL' }),
      q(10, 'CLOSED', { customerId: undefined, price: 890000 }),
      q(11, 'DECLINED', { canSendQuote: true, customerId: undefined }),
      q(12, 'CANCELED', { price: 990000, canceledBy: 'CUSTOMER', cancelReason: '이사 날짜가 바뀌었어요' }),
      q(13, 'SELECTED', { movingDate: day(-2), price: 800000, issueReportedAt: kst(-60) }),
      // 6번과 같은 날이라 견적을 보낼 수 없다.
      q(14, 'RECEIVED', { movingDate: day(14), dayBooked: true, customerId: undefined }),
      // 쉬는 날이라 견적을 보낼 수 없다.
      q(15, 'RECEIVED', { movingDate: day(5), dayClosed: true, customerId: undefined }),
    ],
    settlements: [
      {
        settlementId: 1,
        quoteRequestId: 8,
        paidAmount: 950000,
        feeAmount: 47500,
        payoutAmount: 902500,
        status: 'PENDING',
        dueDate: day(2),
      },
      {
        settlementId: 2,
        quoteRequestId: 9,
        paidAmount: 700000,
        feeAmount: 35000,
        payoutAmount: 665000,
        status: 'PAID',
        dueDate: day(-7),
        paidOutAt: kst(-8 * 1440),
      },
    ],
    rooms: [
      {
        roomId: 1,
        creatorId: 21,
        targetId: 7,
        target: { name: '김서연' },
        lastMessageContent: '네, 그날 뵙겠습니다',
        lastMessageAt: kst(-20),
        unreadCount: 2,
        myRole: 'PARTNER',
        blockedByMe: false,
        qid: 3,
      },
      {
        roomId: 2,
        creatorId: 22,
        targetId: 7,
        target: { name: '박민준' },
        lastMessageContent: '사다리차도 되나요?',
        lastMessageAt: kst(-1500),
        unreadCount: 0,
        myRole: 'PARTNER',
        blockedByMe: false,
        qid: 6,
      },
    ],
    messages: [
      { messageId: 1, roomId: 1, senderId: 21, content: '안녕하세요, 견적 보고 연락드려요', type: 'TEXT', createdAt: kst(-1500) },
      {
        messageId: 2,
        roomId: 1,
        senderId: 7,
        content: '안녕하세요. 포장과 사다리차가 모두 포함된 금액이에요',
        type: 'TEXT',
        createdAt: kst(-1490),
      },
      { messageId: 3, roomId: 1, senderId: 21, content: '네, 그날 뵙겠습니다', type: 'TEXT', createdAt: kst(-20) },
      { messageId: 4, roomId: 2, senderId: 22, content: '사다리차도 되나요?', type: 'TEXT', createdAt: kst(-1500) },
    ],
    notes: [
      {
        notificationId: 3,
        type: 'REQUEST_RECEIVED',
        title: '새 견적 요청이 왔어요',
        body: '강남구에서 송파구로 가는 이사예요',
        quoteRequestId: 1,
        read: false,
        createdDate: kst(-15),
      },
      {
        notificationId: 2,
        type: 'SETTLEMENT_PAID',
        title: '정산금이 입금됐어요',
        body: '665,000원을 확인해 주세요',
        quoteRequestId: 9,
        read: true,
        createdDate: kst(-8 * 1440),
      },
    ],
    delay: 0,
    empty: false,
  };
}
reset();
const estimate = (request, selected) => ({
  estimateId: 5,
  startLocation: {
    address: request.startArea,
    ...(selected ? { detailAddress: '101동 1203호' } : {}),
    buildingType: 'APARTMENT',
    floor: 'FL_12',
    elevator: true,
    ladderTruck: 'REQUIRED',
    parking: true,
  },
  endLocation: {
    address: request.endArea,
    ...(selected ? { detailAddress: '3층 301호' } : {}),
    buildingType: 'OFFICETEL',
    floor: 'FL_3',
    elevator: false,
    ladderTruck: 'NEED_CONFIRM',
    parking: false,
  },
  images: ['fca', 'acf', 'cfa', 'fac', 'ddd'].map((c, i) => ({
    imageId: i + 1,
    imageUrl: img('room', c),
    furnitureList: [
      [
        { furnitureId: 1, label: 'SOFA', quantity: 1 },
        { furnitureId: 2, label: 'TV', quantity: 1 },
      ],
      [
        { furnitureId: 3, label: 'CHAIR', quantity: 4 },
        { furnitureId: 4, label: 'DESK', quantity: 1 },
      ],
      [{ furnitureId: 5, label: 'BED', quantity: 1 }],
      [{ furnitureId: 6, label: 'REFRIGERATOR', quantity: 1 }],
      [{ furnitureId: 7, label: 'WARDROBE', quantity: 2 }],
    ][i],
  })),
  items: [
    { category: 'TRUCK', itemType: 'TRUCK_5_TON', quantity: 1 },
    { category: 'BOX', itemType: 'BOX_5', quantity: 6 },
  ],
});

function paginate(list, params, defaultSize = 20) {
  const page = Number(params.get('page') || 0);
  const size = Number(params.get('size') || defaultSize);
  const content = list.slice(page * size, (page + 1) * size);
  return { content, last: (page + 1) * size >= list.length, totalElements: list.length, page, size };
}

function roomView({ qid, ...room }) {
  const { quoteRequestId, status, movingDate, startArea, endArea, price } = state.quotes.find(q => q.quoteRequestId === qid);
  return { ...room, quote: { quoteRequestId, status, movingDate, startArea, endArea, price } };
}

function fail(code, message, status = 400) {
  throw Object.assign(new Error(message), { code, status });
}

function quoteRoute(route, id, body) {
  const request = state.quotes.find(q => q.quoteRequestId === id);
  if (!request) fail('QUOTE-001', '견적 요청을 찾을 수 없습니다.', 404);
  const selected = request.status === 'SELECTED';
  switch (route) {
    case 'GET partner/quote-requests/:id':
      return {
        request,
        customerName: selected ? (request.customerId === 22 ? '박민준' : '김서연') : undefined,
        estimate: ['CLOSED', 'CANCELED'].includes(request.status) ? undefined : estimate(request, selected),
        payment:
          selected || request.status === 'COMPLETED'
            ? { paidAmount: request.price, unpaidAmount: 0, refundAmount: 0, confirming: false }
            : undefined,
      };
    case 'PUT partner/quote-requests/:id/quote':
      if (!state.account) fail('SETTLEMENT-003', '정산 계좌를 먼저 등록해 주세요.', 409);
      if (!request.canSendQuote) fail('QUOTE-007', '견적 접수가 마감되었습니다.', 409);
      return Object.assign(request, { status: 'SENT', price: body.price, message: body.message, customerId: 21 });
    case 'DELETE partner/quote-requests/:id/quote':
      if (request.status !== 'SENT') break;
      return Object.assign(request, { status: 'RECEIVED', price: undefined, message: undefined, customerId: undefined });
    case 'POST partner/quote-requests/:id/decline':
      if (!['RECEIVED', 'SENT'].includes(request.status)) break;
      return Object.assign(request, { status: 'DECLINED', price: undefined, message: undefined, customerId: undefined });
    case 'PUT partner/quote-requests/:id/price-change':
      if (!selected) break;
      if (body.price === request.price) fail('COMMON-002', '지금 금액과 다른 금액을 입력해 주세요.');
      return Object.assign(request, { proposedPrice: body.price, proposedReason: body.reason });
    case 'POST partner/quote-requests/:id/cancel':
      if (!selected) break;
      return Object.assign(request, { status: 'CANCELED', canceledBy: 'PARTNER', cancelReason: body.reason });
    case 'POST partner/quote-requests/:id/completion-request':
      if (!selected) break;
      if (request.movingDate > day(0)) fail('QUOTE-011', '이사 당일부터 완료할 수 있습니다.', 409);
      return;
    default:
      fail('COMMON-005', '없는 주소입니다.', 404);
  }
  fail('QUOTE-008', '현재 상태에서는 처리할 수 없습니다.', 409);
}

function route(method, path, params, body) {
  const id = Number(path.match(/\/(\d+)(?:\/|$)/)?.[1]);
  const key = `${method} ${path.replace(/\/\d+(?=\/|$)/, '/:id')}`;
  const approved = state.profile?.approvalStatus === 'APPROVED';
  if (path.startsWith('partner/') && !approved) fail('COMMON-004', '업체 승인이 필요합니다.', 403);
  if (path.startsWith('partner/quote-requests/')) return quoteRoute(key, id, body);
  const room = state.rooms.find(r => r.roomId === id);
  if (path.startsWith('chat/rooms/') && !room) fail('CHAT-001', '채팅방을 찾을 수 없습니다.', 404);
  const status = params.get('status');
  switch (key) {
    case 'POST users/reissue':
      return token();
    case 'GET users/me':
      return { name: '김한결' };
    case 'GET users/role':
      return approved ? 'PARTNER' : 'CUSTOMER';
    case 'GET auth/agree-terms':
      return true;
    case 'POST auth/agree-terms':
    case 'POST auth/logout':
    case 'POST users/device-token':
    case 'DELETE users/device-token':
      return;
    case 'DELETE users/withdrawal':
      fail('QUOTE-012', '진행 중인 예약이 있어 탈퇴할 수 없습니다.', 409);
    case 'GET partner-applications/me':
      return state.profile ?? fail('PARTNER-001', '신청 내역이 없습니다.', 404);
    case 'POST partner-applications':
    case 'PATCH partner-applications/me':
      state.profile = { ...body, serviceInfo: { closedDates: [], ...body.serviceInfo }, id: 3, userId: 7, approvalStatus: 'PENDING', createdDate: kst() };
      return state.profile;
    case 'DELETE partner-applications/me':
      state.profile = null;
      return;
    case 'PUT partner/service-info/moving-scales':
      if (!body.movingScales?.length) fail('COMMON-002', '이사 규모를 선택해주세요.');
      if (body.movingScales.includes('FAMILY') && !state.profile.movingScales.includes('FAMILY')) {
        fail('PARTNER-005', '승인이 필요합니다.', 403);
      }
      state.profile.movingScales = body.movingScales;
      return state.profile;
    case 'PUT partner/service-info':
      if (body.closedDates?.some(date => state.quotes.some(q => q.status === 'SELECTED' && q.movingDate === date))) {
        fail('PARTNER-006', '예약된 이사가 있는 날은 쉬는 날로 지정할 수 없습니다.', 409);
      }
      state.profile.serviceInfo = { ...state.profile.serviceInfo, ...body };
      return state.profile;
    case 'GET partner/quote-requests':
      return paginate(state.empty ? [] : state.quotes.filter(q => q.status === status).reverse(), params);
    case 'GET partner/schedule':
      return state.empty
        ? []
        : state.quotes
            .filter(q => q.status === 'SELECTED' && q.movingDate >= params.get('from') && q.movingDate <= params.get('to'))
            .sort((a, b) => a.movingDate.localeCompare(b.movingDate));
    case 'GET partner/settlements':
      return paginate(state.empty ? [] : state.settlements.filter(s => !status || s.status === status), params);
    case 'GET partner/settlement-account':
      return state.account ?? {};
    case 'PUT partner/settlement-account':
      if (!/^\d{8,20}$/.test(body.accountNumber)) fail('COMMON-001', '계좌번호가 올바르지 않습니다.');
      state.account = { ...body, accountNumber: body.accountNumber.replace(/\d(?=\d{4})/g, '*') };
      return state.account;
    case 'GET chat/rooms':
      return state.empty ? [] : state.rooms.map(roomView);
    case 'POST chat/rooms': {
      const existing = state.rooms.find(r => r.creatorId === body.targetId);
      if (!existing) fail('CHAT-003', '견적을 보낸 고객에게만 먼저 채팅할 수 있습니다.', 403);
      return roomView(existing);
    }
    case 'GET chat/rooms/:id':
      return roomView(room);
    case 'GET chat/rooms/:id/messages': {
      const result = paginate(state.messages.filter(m => m.roomId === id).reverse(), params, 30);
      return { messages: result.content, hasNext: !result.last, page: result.page, size: result.size };
    }
    case 'PUT chat/rooms/:id/read':
      room.unreadCount = 0;
      return;
    case 'PUT chat/rooms/:id/block':
    case 'DELETE chat/rooms/:id/block':
      room.blockedByMe = method === 'PUT';
      return;
    case 'POST chat/rooms/:id/reports':
      return;
    case 'GET notifications': {
      const result = paginate(state.empty ? [] : state.notes, params, 30);
      return { notifications: result.content, hasNext: !result.last };
    }
    case 'GET notifications/unread-count':
      return { unreadCount: state.empty ? 0 : state.notes.filter(n => !n.read).length };
    case 'PUT notifications/:id/read':
      state.notes = state.notes.map(n => (n.notificationId === id ? { ...n, read: true } : n));
      return;
    case 'POST presigned-url':
      return {
        urls: body.fileNames.map(key => ({
          presignedUrl: `${apiOrigin}/upload/${encodeURIComponent(key)}`,
          fileUrl: img('up', 'bbb'),
          key,
        })),
      };
    default:
      fail('COMMON-005', '없는 주소입니다.', 404);
  }
}

function configure(params) {
  const app = params.get('app');
  if (app !== null) {
    if (!['APPROVED', 'NONE', 'PENDING', 'REJECTED'].includes(app)) fail('COMMON-002', '심사 상태를 확인하세요.');
    reset(app);
  }
  if (params.has('account')) state.account = undefined;
  if (params.has('empty')) state.empty = params.get('empty') === '1';
  if (params.has('delay')) state.delay = Number(params.get('delay'));
  if (params.has('push')) post(1, 21, params.get('push'), 'TEXT');
}

function redirect(res, params) {
  const target = params.get('redirect_uri');
  if (params.getAll('redirect_uri').length !== 1 || ![`${webOrigin}/oauth2/callback`, appCallback].includes(target)) {
    fail('AUTH-007', '허용되지 않은 redirect_uri입니다.');
  }
  const separator = target === appCallback ? '?' : '#';
  res.writeHead(302, { Location: `${target}${separator}${new URLSearchParams(token())}` });
  res.end();
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', webOrigin);
  res.setHeader('Access-Control-Allow-Headers', 'authorization,content-type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE');
  res.setHeader('Cache-Control', 'no-store');
  try {
    const { pathname, searchParams } = new URL(req.url, apiOrigin);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }
    const image = pathname.match(/^\/img\/\w+-([a-f0-9]{3})\.svg$/);
    if (image) {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      return res.end(
        `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#${image[1]}"/><circle cx="200" cy="200" r="90" fill="#fff8"/></svg>`,
      );
    }
    if (pathname.startsWith('/oauth2/authorization/')) return redirect(res, searchParams);
    if (pathname.startsWith('/upload/') && req.method === 'PUT') {
      req.resume();
      return res.end();
    }
    if (pathname === '/__log') return json(res, 200, log.splice(0));
    if (pathname === '/__set') {
      configure(searchParams);
      return res.end('ok');
    }
    if (!pathname.startsWith('/api/v1/')) fail('COMMON-005', '없는 주소입니다.', 404);
    if (state.delay) await new Promise(resolve => setTimeout(resolve, state.delay));
    const path = pathname.slice('/api/v1/'.length);
    if (path !== 'users/reissue' && !req.headers.authorization) fail('AUTH-002', '로그인이 필요합니다.', 401);

    let raw = '';
    req.setEncoding('utf8');
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw, (key, value) => (/token|authorization/i.test(key) ? undefined : value)) : undefined;
    if (req.method !== 'GET') {
      const privateBody = /^(users|auth|partner-applications)(\/|$)|^partner\/settlement-account$/.test(path);
      log.push({ m: req.method, p: pathname, b: privateBody ? undefined : body });
    }
    const data = route(req.method, path, searchParams, body);
    json(res, 200, { code: 'OK', message: '요청이 성공적으로 처리되었습니다.', data });
  } catch (error) {
    if (error.status) return json(res, error.status, { code: error.code, message: error.message });
    if (error instanceof SyntaxError) return json(res, 400, { code: 'COMMON-002', message: '잘못된 요청입니다.' });
    json(res, 500, { code: 'COMMON-007', message: '모의 서버에서 처리하지 못한 요청입니다.' });
  }
});

const sockets = new WebSocketServer({ server, path: '/ws/chat' });

function send(destination, body) {
  for (const socket of sockets.clients) {
    for (const [subscription, path] of socket.subscriptions) {
      if (path === destination) {
        socket.send(
          `MESSAGE\ndestination:${destination}\nmessage-id:${Math.random()}\nsubscription:${subscription}\ncontent-type:application/json\n\n${JSON.stringify(body)}\0`,
        );
      }
    }
  }
}

function post(roomId, senderId, content, type) {
  const room = state.rooms.find(r => r.roomId === roomId);
  if (!room || room.blockedByMe) return;
  const message = { messageId: state.messages.length + 1, roomId, senderId, content, type, createdAt: kst() };
  state.messages.push(message);
  const update = {
    roomId,
    lastMessageContent: type === 'IMAGE' ? '사진' : content,
    lastMessageAt: message.createdAt,
    unreadCount: senderId === 7 ? 0 : room.unreadCount + 1,
    myRole: 'PARTNER',
  };
  Object.assign(room, update);
  send(`/sub/chat/rooms/${roomId}`, message);
  send('/sub/user/7', update);
}

sockets.on('connection', socket => {
  socket.subscriptions = new Map();
  socket.on('error', () => socket.terminate());
  socket.on('message', data => {
    for (const frame of data.toString().split('\0')) {
      const [head, ...body] = frame.trimStart().split('\n\n');
      const [command, ...lines] = head.split('\n');
      const headers = Object.fromEntries(
        lines.map(line => {
          const colon = line.indexOf(':');
          return [line.slice(0, colon), line.slice(colon + 1)];
        }),
      );
      switch (command) {
        case 'CONNECT':
        case 'STOMP':
          if (!headers.Authorization) return socket.close(1008);
          socket.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0');
          break;
        case 'SUBSCRIBE':
          socket.subscriptions.set(headers.id, headers.destination);
          break;
        case 'UNSUBSCRIBE':
          socket.subscriptions.delete(headers.id);
          break;
        case 'SEND': {
          const match = headers.destination?.match(/^\/pub\/chat\/rooms\/(\d+)\/messages$/);
          if (!match) return socket.close(1008);
          try {
            const { content, type } = JSON.parse(body.join('\n\n'));
            post(Number(match[1]), 7, content, type);
          } catch {
            return socket.close(1007);
          }
          break;
        }
        case 'DISCONNECT':
          if (headers.receipt) socket.send(`RECEIPT\nreceipt-id:${headers.receipt}\n\n\0`);
          return socket.close();
      }
    }
  });
});

server.listen(port, '127.0.0.1', () => console.log(`모의 서버 ${apiOrigin} (웹 ${webOrigin})`));
