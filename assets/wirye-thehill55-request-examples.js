import { renderRequestDemo } from './proposal-request-demo.js';

const cases = [
  {
    facility: '헬스장',
    category: '시설 점검',
    title: '실내자전거 안장이 운동 중에 움직여요',
    body: '두 번째 실내자전거에서 안장을 조여도 조금씩 내려갑니다. 고정 손잡이를 점검해 주세요.',
    closed: {
      title: '러닝머신 이용법 안내가 잘 보이지 않습니다',
      body: '기기 옆 안내문의 글자가 지워져 시작과 정지 버튼을 확인하기 어렵습니다.',
      reply: '안내문을 큰 글씨로 다시 인쇄해 조작부 옆에 부착했습니다. 다음 순회 때 다른 기기의 안내문도 확인하겠습니다.',
      times: ['08:20', '08:45', '10:10']
    }
  },
  {
    facility: '샤워실',
    category: '시설 점검',
    title: '샤워기 거치대가 고정되지 않습니다',
    body: '샤워기를 올려 두면 거치대가 아래로 미끄러집니다. 높이 조절부를 확인해 주세요.',
    closed: {
      title: '배수구 주변에 물이 오래 고여요',
      body: '샤워를 마친 뒤에도 바닥에 물이 남아 미끄럽습니다.',
      reply: '해당 구역에 안내 표지를 세우고 배수구 거름망을 청소했습니다. 물을 흘려 배수 상태를 확인하고 바닥 물기를 제거했습니다.',
      times: ['08:40', '08:55', '09:30']
    }
  },
  {
    facility: 'GX룸',
    category: '운영 건의',
    title: '수업별 준비물을 시간표에 적어 주세요',
    body: '수업을 처음 이용합니다. 운동 매트와 개인 수건 중 무엇을 가져가야 하는지 알고 싶습니다.',
    closed: {
      title: '수업 중 스피커 소리가 끊깁니다',
      body: '동작을 따라 하는 중에 음악이 몇 차례 끊겼습니다.',
      reply: '스피커 연결선을 교체하고 강사와 함께 수업 음원을 재생해 끊김이 없는지 확인했습니다.',
      times: ['10:00', '10:20', '10:50']
    }
  },
  {
    facility: '골프연습장',
    category: '시설 점검',
    title: '타석 옆 공 바구니 손잡이가 흔들립니다',
    body: '공 바구니를 들어 올리면 손잡이 한쪽이 빠질 듯이 흔들립니다. 교체를 부탁드립니다.',
    closed: {
      title: '골프연습장 타석 매트가 들떠 있습니다',
      body: '연습 타석의 매트 끝이 들떠 발에 걸립니다. 다음 이용 전에 고정해 주세요.',
      reply: '해당 타석의 이용을 잠시 중지하고 들뜬 매트를 다시 고정했습니다. 시험 타격으로 밀림이 없는지 확인한 뒤 11:20에 이용을 재개하고 접수자에게 안내했습니다.',
      times: ['09:10', '09:25', '11:20']
    }
  },
  {
    facility: '라커',
    category: '시설 점검',
    title: '라커 번호 표시가 흐려졌습니다',
    body: '아래쪽 라커의 번호가 닳아 열쇠에 적힌 번호와 맞는지 알아보기 어렵습니다.',
    closed: {
      title: '라커 문이 잘 닫히지 않습니다',
      body: '문을 닫아도 걸쇠가 제대로 맞물리지 않아 잠그기 어렵습니다.',
      reply: '이용자와 함께 빈 라커임을 확인한 뒤 걸쇠 위치와 경첩을 조정했습니다. 문이 잘 닫히고 열쇠로 잠기는 것을 확인했습니다.',
      times: ['13:10', '13:25', '14:00']
    }
  }
];

const examples = Object.fromEntries(cases.map((example, index) => [
  index + 1, {
    ...example,
    building: '예시동',
    location: example.facility,
    closed: { ...example.closed, location: example.facility }
  }
]));
renderRequestDemo(examples, { receiptPrefix: 'WH55', date: '2026-11-25' });
