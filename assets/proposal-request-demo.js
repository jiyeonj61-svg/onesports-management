const requestTemplate = `
    <section data-panel="form">
      <p class="member-notice">예시 신청자와 건의 내용을 채워 두었습니다. 실제 개인정보를 입력할 필요 없이 접수 과정을 체험할 수 있습니다.</p>
      <form class="member-form" autocomplete="off">
        <section class="member-form-section">
          <h2>1. 신청자 정보</h2>
          <div class="member-form">
            <div class="member-two-columns">
              <label class="member-field">신청자 이름<input value="예시 입주민" readonly /></label>
              <label class="member-field">휴대폰 번호<input value="010-XXXX-XXXX" readonly /></label>
            </div>
            <div class="member-two-columns">
              <label class="member-field">동<input data-building readonly /></label>
              <label class="member-field">호수<input value="0000호 (예시)" readonly /></label>
            </div>
          </div>
        </section>
        <section class="member-form-section">
          <h2>2. 건의·요청 내용</h2>
          <div class="member-form">
            <label class="member-field">분류<select name="category" required>
              <option>시설 점검</option><option>환경·청결</option><option>운영 건의</option><option>기타</option>
            </select></label>
            <label class="member-field">제목<input name="title" required maxlength="150" /></label>
            <label class="member-field">내용<textarea name="body" required maxlength="10000"></textarea></label>
            <label class="member-field">관련 시설 또는 위치 (선택)<input name="location" maxlength="120" /></label>
            <label class="member-field">사진 첨부 (선택)<input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple />
              <small>JPG·PNG·WebP, 최대 3장, 장당 8MB. 선택한 사진은 이 화면에서만 미리 봅니다.</small>
            </label>
            <p class="member-error" data-photo-error role="alert" hidden></p>
            <div class="member-upload-preview" data-photos hidden></div>
          </div>
        </section>
        <section class="member-form-section">
          <h2>3. 개인정보 안내·동의</h2>
          <div class="member-term">
            <label class="member-check"><input type="checkbox" required /><span>개인정보 수집·이용 안내를 확인했습니다. (예시)</span></label>
            <details><summary>내용 보기</summary><p class="member-pre">실제 접수에서는 신청자 확인과 답변 안내에 이름, 동·호수, 연락처를 사용합니다. 이 시연에서 입력한 내용과 사진은 서버로 전송되지 않습니다.</p></details>
          </div>
        </section>
        <button class="member-button member-full" type="submit">예시 요청 접수하기</button>
      </form>
    </section>
    <section data-panel="receipt" hidden>
      <article class="member-card member-receipt">
        <div class="member-success-mark" aria-hidden="true">✓</div>
        <h2 tabindex="-1">예시 요청이 접수되었습니다</h2>
        <p class="member-muted">화면에서만 확인할 수 있는 시연용 접수내역입니다.</p>
        <p class="member-meta"><span class="member-badge waiting">접수 완료</span><span data-receipt-number></span></p>
        <h3 data-subject></h3>
        <p class="member-pre" data-body></p>
        <p class="member-muted" data-location></p>
        <div class="member-reply"><strong>처리 상태</strong><p>담당자 확인 대기</p></div>
      </article>
      <button type="button" class="member-secondary member-full" data-open-reply>조치가 끝난 예시 보기</button>
    </section>
    <section data-panel="reply" hidden>
      <article class="member-card case-card">
        <div class="case-meta"><span class="member-badge">조치 완료</span><span data-case-id></span></div>
        <h2 data-case-title></h2>
        <p class="member-muted" data-case-location></p>
        <p class="member-pre" data-case-body></p>
        <div class="member-reply"><h3>센터 답변</h3><p data-case-reply></p></div>
        <h3 class="history-heading">처리 이력</h3>
        <ol class="case-history"></ol>
      </article>
    </section>
`;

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

export function renderRequestDemo(examples, { receiptPrefix, date }) {
  const controls = document.getElementById('demoControls');
  const container = document.getElementById('examples');
  const template = document.getElementById('example');
  template.innerHTML = requestTemplate;
  const sections = new Map();
  const firstExample = Object.keys(examples)[0];
  let currentComplex = firstExample;
  let currentView = 'form';
  const facilitySelect = controls.querySelector('[data-example-select]');
  const displayDate = date.replaceAll('-', '. ') + '.';
  const dayCode = date.slice(5).replace('-', '');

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

  for (const [number, example] of Object.entries(examples)) {
    const section = document.createElement('div');
    section.setAttribute('aria-label', (example.facility || number + '단지') + ' 건의·요청 예시');
    if (facilitySelect) facilitySelect.append(new Option(example.facility, number));
    const receiptBase = '예시 접수번호 ' + receiptPrefix + '-' + number + '-' + dayCode;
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
    section.querySelector('[data-case-id]').textContent = receiptBase + '-01';
    section.querySelector('[data-case-title]').textContent = closed.title;
    section.querySelector('[data-case-location]').textContent = closed.location;
    section.querySelector('[data-case-body]').textContent = closed.body;
    section.querySelector('[data-case-reply]').textContent = closed.reply;
    const history = section.querySelector('.case-history');
    history.setAttribute('aria-label', displayDate + ' 처리 이력');
    ['건의 접수', '현장 확인', '조치 및 답변 완료'].forEach((step, index) => {
      const entry = document.createElement('li');
      const time = document.createElement('time');
      time.dateTime = date + 'T' + closed.times[index] + ':00+09:00';
      time.textContent = displayDate + ' ' + closed.times[index];
      const label = document.createElement('strong');
      label.textContent = step;
      entry.append(time, label);
      history.append(entry);
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      section.querySelector('[data-receipt-number]').textContent = receiptBase + '-02';
      section.querySelector('[data-subject]').textContent = fields.title.value;
      section.querySelector('[data-body]').textContent = fields.body.value;
      section.querySelector('[data-location]').textContent = [fields.category.value, fields.location.value].filter(Boolean).join(' · ');
      showView('receipt', true);
    });
    section.querySelector('[data-open-reply]').addEventListener('click', () => showView('reply', true));
    sections.set(number, section);
    container.append(section);
  }

  if (facilitySelect) facilitySelect.addEventListener('change', () => {
    currentComplex = facilitySelect.value;
    showView(currentView === 'receipt' ? 'form' : currentView);
  });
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
}
