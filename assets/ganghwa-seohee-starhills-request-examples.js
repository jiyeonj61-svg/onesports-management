import { renderRequestDemo } from './proposal-request-demo.js';

const cases = [
  {
    facility: '헬스장',
    category: '시설 점검',
    title: '실내자전거 안장 고정 손잡이를 점검해 주세요',
    body: '실내자전거 안장의 높이를 맞춘 뒤 손잡이를 조여도 안장이 움직입니다. 이용 전에 점검을 부탁드립니다.',
    closed: {
      title: '러닝머신 비상정지 클립이 빠져 있습니다',
      body: '러닝머신을 이용하려는데 비상정지 끈 끝에 달린 클립이 보이지 않았습니다.',
      reply: '해당 기기에 사용 중지 안내를 붙이고 비상정지 클립을 교체했습니다. 시운전 중 끈을 당겨 벨트가 멈추는지 확인한 뒤 이용을 재개했습니다.',
      times: ['08:25', '08:40', '09:20']
    }
  },
  {
    facility: '화장실',
    category: '시설 점검',
    title: '세면대 수전에서 물이 조금씩 샙니다',
    body: '물을 잠근 뒤에도 오른쪽 세면대에서 물방울이 계속 떨어집니다. 수전을 확인해 주세요.',
    closed: {
      title: '세면대 손 세정제를 보충해 주세요',
      body: '세면대 옆 용기를 눌러도 손 세정제가 나오지 않습니다.',
      reply: '세면대의 빈 용기에 손 세정제를 보충하고 펌프 작동을 확인했습니다. 다음 순회 점검에 쓸 예비 손 세정제도 채워 두었습니다.',
      times: ['13:50', '14:00', '14:15']
    }
  },
  {
    facility: '독서실',
    category: '시설 점검',
    title: '독서실 의자 다리가 흔들립니다',
    body: '독서실 안쪽 좌석의 의자가 앉을 때마다 기웁니다. 다리 고정 상태를 살펴봐 주세요.',
    closed: {
      title: '독서실 3번 좌석 스탠드가 깜빡입니다',
      body: '3번 좌석의 스탠드를 켜면 불빛이 반복해서 깜빡여 책을 읽기 어렵습니다.',
      reply: '09:25에 3번 좌석의 조명 점멸을 확인하고 스탠드를 교체했습니다. 새 스탠드가 깜빡이지 않는지 확인한 뒤 11:20에 이용을 재개했습니다.',
      times: ['09:10', '09:25', '11:20']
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

renderRequestDemo(examples, { receiptPrefix: 'GHSH', date: '2026-12-08' });
