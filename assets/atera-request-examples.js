import { renderRequestDemo } from './proposal-request-demo.js';

const cases = [
  {
    facility: '헬스장',
    category: '시설 점검',
    title: '실내자전거 페달 스트랩을 점검해 주세요',
    body: '실내자전거 2번의 오른쪽 발등 스트랩이 운동 중에 자꾸 풀립니다.',
    closed: {
      title: '스트레칭 매트를 더 비치해 주세요',
      body: '저녁에는 매트가 부족해 스트레칭 자리를 기다리게 됩니다.',
      reply: '스트레칭 구역에 매트 3장과 보관대를 추가했습니다. 마감 때 수량과 오염 상태도 확인하겠습니다.',
      times: ['08:40', '09:15', '11:30']
    }
  },
  {
    facility: 'GX룸',
    category: '운영 건의',
    title: '저녁 수업 시간표를 출입문에도 붙여 주세요',
    body: 'GX룸을 찾아갔다가 수업 중인지 알기 어려웠습니다. 출입문 옆에서도 시간표를 보고 싶습니다.',
    closed: {
      title: 'GX 수업 때 스피커 소리가 끊깁니다',
      body: '스트레칭 수업 중에 음악이 간헐적으로 끊겨 동작을 맞추기 어려웠습니다.',
      reply: '스피커 연결 케이블을 교체하고 강사와 함께 음악을 재생해 소리가 고르게 나오는지 확인했습니다.',
      times: ['09:05', '09:40', '10:30']
    }
  },
  {
    facility: '스마트멀티룸 1실',
    category: '시설 점검',
    title: '화면 연결 안내를 보완해 주세요',
    body: '노트북을 연결한 뒤 어떤 입력을 선택해야 하는지 알기 어렵습니다.',
    closed: {
      title: '화면 연결선이 헐거워요',
      body: '테이블을 조금만 움직여도 화면이 잠시 끊깁니다.',
      reply: 'HDMI 케이블을 교체하고 연결부를 정리했습니다. 노트북으로 영상과 소리가 함께 재생되는지 점검했습니다.',
      times: ['10:00', '10:25', '11:10']
    }
  },
  {
    facility: '스마트멀티룸 2실',
    category: '운영 건의',
    title: '리모컨 보관 위치를 표시해 주세요',
    body: '리모컨을 어디서 꺼내고 반납하면 되는지 한눈에 보이면 좋겠습니다.',
    closed: {
      title: '리모컨 버튼이 반응하지 않아요',
      body: '리모컨으로 화면을 켜거나 음량을 조정할 수 없었습니다.',
      reply: '리모컨 건전지를 교체하고 전원과 음량 버튼을 확인했습니다. 보관함에 교체일을 적었습니다.',
      times: ['13:10', '13:30', '13:50']
    }
  },
  {
    facility: '주민카페(무인)',
    category: '환경·청결',
    title: '음료 기기 옆에 정리용 냅킨을 채워 주세요',
    body: '음료가 조금 흘렀는데 바로 닦을 냅킨이 없어 불편했습니다.',
    closed: {
      title: '종이컵 보관함이 비어 있습니다',
      body: '무인카페에서 음료를 주문하려는데 종이컵이 모두 소진되었습니다.',
      reply: '종이컵을 보충하고 예비 컵을 보관함에 채웠습니다. 오전과 오후 순회 때 소모품 잔량을 확인하겠습니다.',
      times: ['14:10', '14:20', '14:35']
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
renderRequestDemo(examples, { receiptPrefix: 'AT', date: '2026-11-25' });
