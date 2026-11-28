const examples = {
  1: {
    building: '101동 (예시)',
    category: '시설 점검',
    title: '헬스장 실내자전거 안장 고정 상태를 확인해 주세요',
    body: '실내자전거 2번의 안장 높이를 맞춰도 운동 중 조금씩 내려갑니다. 고정 손잡이를 점검해 주세요.',
    location: '1단지 헬스장 · 실내자전거 2번',
    closed: {
      title: '스트레칭 공간에 매트를 더 비치해 주세요',
      body: '저녁 시간에는 매트가 부족합니다. 스트레칭 공간에서 함께 쓸 매트가 더 있으면 좋겠습니다.',
      location: '1단지 헬스장 · 스트레칭 공간',
      reply: '스트레칭 공간에 매트 3장을 추가하고, 사용 후 돌려놓을 선반 위치를 표시했습니다. 매일 마감 점검 때 매트 수량과 상태도 함께 확인하겠습니다.',
      times: ['08:40', '09:15', '11:30']
    }
  },
  4: {
    building: '401동 (예시)',
    category: '시설 점검',
    title: '스크린골프장 2번방 센서를 점검해 주세요',
    body: '어드레스 후 공이 준비됐다는 표시가 늦게 뜹니다. 센서 인식 상태를 확인해 주세요.',
    location: '4단지 스크린골프장 · 2번방',
    closed: {
      title: '스크린골프장 3번방의 화면 초점을 맞춰 주세요',
      body: '스크린 오른쪽의 남은 거리 숫자가 흐리게 보입니다. 다음 이용 때 잘 보이도록 확인 부탁드립니다.',
      location: '4단지 스크린골프장 · 3번방',
      reply: '프로젝터 렌즈를 청소하고 초점을 다시 맞췄습니다. 시타 화면에서 거리와 점수가 선명하게 보이는 것을 확인한 뒤 3번방을 다시 열었습니다.',
      times: ['09:20', '09:45', '10:30']
    }
  }
};

const controls = document.getElementById('demoControls');
const container = document.getElementById('examples');
const template = document.getElementById('example');
const sections = new Map();
let currentComplex = '1';
let currentView = 'form';

function showView(view, focusHeading = false) {
  currentView = view;
  for (const [number, section] of sections) {
    section.hidden = number !== currentComplex;
    for (const panel of section.querySelectorAll('[data-panel]')) {
      panel.hidden = panel.dataset.panel !== view;
    }
  }
  for (const button of controls.querySelectorAll('[data-complex]')) {
    button.setAttribute('aria-pressed', String(button.dataset.complex === currentComplex));
  }
  for (const button of controls.querySelectorAll('[data-view]')) {
    const active = button.dataset.view === (view === 'receipt' ? 'form' : view);
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  if (focusHeading) {
    const heading = sections.get(currentComplex).querySelector('[data-panel="' + view + '"] h2');
    heading.tabIndex = -1;
    heading.focus();
    heading.scrollIntoView({ block: 'start' });
  }
}

function previewPhotos(section, input) {
  const preview = section.querySelector('[data-photos]');
  const error = section.querySelector('[data-photo-error]');
  for (const img of preview.querySelectorAll('img')) URL.revokeObjectURL(img.src);
  preview.replaceChildren();
  const files = [...input.files];
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const invalid = files.length > 3 || files.some(file => file.size > 8 * 1024 * 1024 || !supportedTypes.includes(file.type));
  input.setCustomValidity(invalid ? 'JPG·PNG·WebP 사진을 최대 3장, 장당 8MB 이내로 선택해 주세요.' : '');
  error.hidden = !invalid;
  error.textContent = input.validationMessage;
  preview.hidden = invalid || files.length === 0;
  if (invalid) return;
  files.forEach((file, index) => {
    const img = new Image();
    img.alt = '선택한 사진 ' + (index + 1);
    img.src = URL.createObjectURL(file);
    preview.append(img);
  });
}

for (const [number, example] of Object.entries(examples)) {
  const section = document.createElement('div');
  section.setAttribute('aria-label', number + '단지 건의·요청 예시');
  section.append(template.content.cloneNode(true));
  const form = section.querySelector('form');
  const fields = form.elements;
  section.querySelector('[data-building]').value = example.building;
  fields.category.value = example.category;
  fields.title.value = example.title;
  fields.body.value = example.body;
  fields.location.value = example.location;
  fields.photos.addEventListener('change', () => previewPhotos(section, fields.photos));
  const closed = example.closed;
  section.querySelector('[data-case-id]').textContent = '예시 접수번호 IND-' + number + '-1125-01';
  section.querySelector('[data-case-title]').textContent = closed.title;
  section.querySelector('[data-case-location]').textContent = closed.location;
  section.querySelector('[data-case-body]').textContent = closed.body;
  section.querySelector('[data-case-reply]').textContent = closed.reply;
  const history = section.querySelector('.case-history');
  ['건의 접수', '현장 확인', '조치 및 답변 완료'].forEach((step, index) => {
    const entry = document.createElement('li');
    const time = document.createElement('time');
    time.dateTime = '2026-11-25T' + closed.times[index] + ':00+09:00';
    time.textContent = '2026. 11. 25. ' + closed.times[index];
    const label = document.createElement('strong');
    label.textContent = step;
    entry.append(time, label);
    history.append(entry);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    section.querySelector('[data-receipt-number]').textContent = '예시 접수번호 IND-' + number + '-1125-02';
    section.querySelector('[data-subject]').textContent = fields.title.value;
    section.querySelector('[data-body]').textContent = fields.body.value;
    section.querySelector('[data-location]').textContent = [fields.category.value, fields.location.value].filter(Boolean).join(' · ');
    showView('receipt', true);
  });
  section.querySelector('[data-open-reply]').addEventListener('click', () => showView('reply', true));
  sections.set(number, section);
  container.append(section);
}

for (const button of controls.querySelectorAll('[data-complex]')) {
  button.addEventListener('click', () => {
    currentComplex = button.dataset.complex;
    showView(currentView === 'receipt' ? 'form' : currentView);
  });
}
for (const button of controls.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => showView(button.dataset.view));
}
showView('form');
controls.hidden = false;
