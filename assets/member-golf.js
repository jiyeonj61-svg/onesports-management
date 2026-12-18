import { escapeHtml as e } from './common.js';

const rules = '이용 요금은 현장에서 결제해 주세요. 예약 취소는 센터 전화로만 가능합니다.';
const awaiting = '인포 직원이 확인한 뒤 예약이 확정됩니다.';
const provisionalNotice = '외부 예약·점검 일정을 대조한 뒤 인포에서 예약을 확정합니다. 일정이 겹치면 이용이 어려울 수 있습니다.';
const acceptsBookings = day => day.online === true && Boolean(day.privacy?.trim());
const states = {
  pending: '신청 접수 · 확정 대기', confirmed: '예약 확정', unavailable: '예약 불가',
  cancel_pending: '전화 취소 처리 중', cancelled: '취소 완료',
};
const weekday = date => '일월화수목금토'[new Date(date + 'T00:00:00Z').getUTCDay()];
const dayLabel = date => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일 (${weekday(date)})`;
const duration = players => `${players}시간 30분`;
const instructions = deskHours => `<aside class="golf-notice"><p>${rules}</p>${deskHours ? `<p>인포 응대 시간 · ${e(deskHours)}<br>응대 시간 외 신청은 다음 근무 시간에 확인합니다.</p>` : ''}</aside>`;
const back = '<a href="/members" aria-label="회원 홈" data-member-route>‹</a>';
const mine = '<a href="/members/golf/my" data-member-route>내 예약</a>';
const header = (title, left = back, right = mine) => `<div class="golf-header">${left}<h1>${title}</h1>${right}</div>`;
const errorBox = '<div class="member-error" role="alert" hidden></div>';
const receiptKeyPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

async function request(query, body, timeout = 22000) {
  const response = await fetch('/api/golf' + query, {
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(timeout),
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error || '예약 정보를 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function getSchedule(date, players = 1, timeout = 12000) {
  const query = new URLSearchParams({ players });
  if (date) query.set('date', date);
  const data = await request('?' + query, null, timeout);
  if (!Array.isArray(data.dates) || !Array.isArray(data.rooms) || !Array.isArray(data.slots)) {
    throw new Error('센터의 예약 시간표를 불러오지 못했습니다.');
  }
  return data;
}

function callCenter(phone) {
  if (!/^0[\d -]{8,14}$/.test(phone) || !/^0\d{8,10}$/.test(phone.replace(/[- ]/g, ''))) return '';
  return `<div class="golf-contact">
    <a class="member-secondary" href="tel:${phone.replace(/[- ]/g, '')}">센터에 전화하기 · ${e(phone)}</a>
    <button class="member-text-button" data-action="copy-phone" type="button">번호 복사</button>
  </div>`;
}

export function scheduleHtml(day, players, selected, message, loading = false, exactStart = '') {
  const { dates, date, today, slots } = day;
  const first = dayLabel(dates[0]), last = dayLabel(dates.at(-1));
  const ready = acceptsBookings(day) && !day.closed;
  const flexible = day.flexible === true && ready && slots.some(s => s.available.length);
  return `${header('스크린골프장 예약')}
    <div class="golf-row"><h2>이용일</h2><span>${first} ~ ${last}</span></div>
    <div class="golf-dates" role="group" aria-label="예약 날짜">
      ${dates.map(d => `<button data-date="${e(d)}" aria-label="${dayLabel(d)}${d === today ? ' 오늘' : ''}" aria-pressed="${d === date}">
        <span>${d === today ? '오늘' : weekday(d)}</span>${Number(d.slice(8))}
      </button>`).join('')}
    </div>
    <div class="golf-row"><h2>이용 인원</h2><span aria-live="polite">이용 시간　${duration(players)}</span></div>
    <div class="golf-players" role="group" aria-label="이용 인원">
      ${[1, 2, 3, 4].map(n => `<button data-players="${n}" aria-pressed="${n === players}">${n}명</button>`).join('')}
    </div>
    ${day.provisional === true && ready ? `<p class="golf-notice">${provisionalNotice}</p>` : ''}
    ${message ? `<p class="golf-notice" role="status">${e(message)} <button data-action="refresh" type="button">다시 조회</button></p>` : ''}
    ${flexible ? `<div class="golf-start">
      <label for="golfMinute">시작 시간 직접 입력</label>
      <input id="golfMinute" class="member-inline-input" type="time" step="60" value="${e(exactStart)}"
        min="${e(slots[0].start)}" max="${e(slots.at(-1).start)}" aria-describedby="golfTimeHint" ${loading ? 'disabled' : ''}>
      <small id="golfTimeHint">${e(slots[0].start)}~${e(slots.at(-1).start)} · 분 단위 입력 또는 아래 시간표에서 선택</small>
    </div>` : ''}
    <div data-golf-times>${timesHtml(day, players, selected, loading, flexible ? exactStart : '')}</div>`;
}

function timesHtml(day, players, selected, loading, exactStart) {
  const { date, online, closed, slots } = day;
  // The Sangdo room labels are fixed. A missing facility never supplies a bookable ID.
  const rooms = online ? day.rooms : ['골프존', '골프존', '카카오'].map((model, index) => {
    const name = (index + 1) + '번방';
    return day.rooms.find(r => r.name === name) || { id: '', name, model };
  });
  const ready = acceptsBookings(day) && !closed;
  const room = rooms.find(r => r.id === selected?.roomId);
  const current = room && slots.find(s => s.start === selected.start && s.available.includes(room.id));
  const reason = !acceptsBookings(day) ? '온라인 예약을 준비하고 있습니다. 예약은 센터에 문의해 주세요.'
    : closed ? '이날은 휴무입니다. 다른 날짜를 선택해 주세요.'
    : !slots.some(s => s.available.length) ? '이 인원으로 예약 가능한 시간이 없습니다. 다른 날짜를 선택해 주세요.' : '';
  const exact = exactStart && slots.find(s => s.start === exactStart);
  const exactHint = !exactStart || loading ? ''
    : !exact ? '표시된 범위 안에서 시작 시간을 입력해 주세요.'
    : !exact.available.length ? `${e(exact.start)}에 시작할 수 있는 방이 없습니다.`
    : current === exact ? '' : `${e(exact.start)} 시작 · 아래 첫 줄에서 방을 선택하세요.`;
  // Keep the first opening of each room, including after an existing booking, alongside half-hour shortcuts.
  const rows = day.flexible === true ? slots.filter((s, i) => s !== exact && (
    s === current || /:(00|30)$/.test(s.start) || s.available.some(id => !slots[i - 1]?.available.includes(id))
  )) : slots;
  if (exact) rows.unshift(exact);
  return `<div class="golf-table" aria-busy="${loading}">
      <div role="status" class="golf-time-status">${exactHint}</div>
      <div class="golf-grid golf-head"><span>시작</span>${rooms.map(r => `<strong>${e(r.name)}<small>${e(r.model)}</small></strong>`).join('')}</div>
      ${reason ? `<p class="member-empty">${reason}</p>` : ''}
      ${rows.map(s => `<div class="golf-grid${s === exact ? ' golf-exact' : ''}">
        <time>${e(s.start)}</time>${rooms.map(r => {
          const allowed = ready && !loading && s.available.includes(r.id);
          const active = allowed && current === s && room === r;
          const label = active ? '선택' : allowed ? '가능' : '불가';
          return `<button data-room="${e(r.id)}" data-start="${e(s.start)}" aria-label="${e(r.name)} ${e(r.model)} ${e(s.start)} ${label}"
            aria-pressed="${active}" ${allowed ? '' : 'disabled'}>${label}</button>`;
        }).join('')}
      </div>`).join('')}
    </div>
    ${instructions(day.deskHours)}${callCenter(day.phone)}
    <div class="golf-dock"><div>
      <div aria-live="polite">${loading ? '시간표를 확인하고 있습니다.' : current
        ? `<strong>${dayLabel(date)} · ${e(room.name)} ${e(room.model)}</strong><span>${players}명 · ${duration(players)} · ${e(current.start)}~${e(current.end)}</span>`
        : `<strong>${dayLabel(date)} · ${players}명</strong><span>${!ready ? '예약 현황은 내 예약에서 확인하세요.' : '원하는 방의 시작 시간을 선택하세요.'}</span>`}</div>
      ${ready ? `<button class="member-button" data-action="review" ${current && !loading ? '' : 'disabled'}>선택한 시간 확인하기</button>` : `<a href="/members/golf/my" class="member-button" data-member-route>내 예약</a>`}
    </div></div>`;
}

function summary(item) {
  return `<div class="golf-summary">
    <strong>${dayLabel(item.date)}　${e(item.start)}~${e(item.end)}</strong>
    <div>${e(item.roomName)} · ${e(item.model)}<span>${e(item.players)}명 / ${duration(Number(item.players))}</span></div>
  </div>`;
}

export function reviewHtml(item, day, draft) {
  const input = (label, name, extra) => `<label class="member-field">${label}<input name="${name}" required value="${e(draft[name] || '')}" ${extra}></label>`;
  return `${header('신청 내용 확인', '<button aria-label="시간표로 돌아가기" data-action="edit">‹</button>', '')}
    <form class="member-form" data-golf="book" method="post">
      <fieldset class="member-form-fieldset">
        <button type="button" class="golf-review" data-action="edit">${summary(item)}<span>신청 내용 다시 선택 <b>›</b></span></button>
        <div class="member-two-columns">
          ${input('동', 'building', 'inputmode="numeric" maxlength="11" placeholder="동"')}
          ${input('호수', 'unit', 'inputmode="numeric" maxlength="12" placeholder="호수"')}
        </div>
        ${input('예약자 이름', 'guest', 'maxlength="50" autocomplete="name"')}
        ${input('연락처', 'phone', 'type="tel" autocomplete="tel" inputmode="tel" maxlength="16"')}
        <div class="golf-privacy">
          <h2>개인정보 수집·이용 안내</h2>
          <div id="golfPrivacy" class="member-pre">${e(day.privacy)}</div>
          <label class="member-check"><input type="checkbox" name="consent" required aria-describedby="golfPrivacy">[필수] 개인정보 수집·이용에 동의합니다.</label>
        </div>
        ${instructions(day.deskHours)}
        ${errorBox}
        <div class="golf-last"><p>${day.provisional === true ? provisionalNotice : awaiting}</p><button class="member-button member-full" type="submit">예약 신청하기</button></div>
      </fieldset>
    </form>`;
}

function lookupHtml(day) {
  return `${header('내 예약', back, '<a href="/members/golf" data-member-route>시간표</a>')}
    <p class="member-muted">접수할 때 받은 스크린골프 예약 접수증으로 조회하세요.</p>
    <form class="member-form" data-golf="lookup" method="post" autocomplete="off">
      <fieldset class="member-form-fieldset">
        <label class="member-field">접수번호<input required name="receipt" maxlength="64" spellcheck="false"></label>
        <label class="member-field">비공개 확인키<input required type="password" name="key" spellcheck="false" maxlength="36"></label>
        ${errorBox}
        <button class="member-button" type="submit">내 예약 조회</button>
        <label class="member-secondary golf-upload">저장한 접수증으로 조회<input type="file" accept=".txt,text/plain" class="visually-hidden"></label>
      </fieldset>
    </form>
    ${instructions(day.deskHours)}${callCenter(day.phone)}`;
}

function receiptHtml(item, key, fresh, provisional) {
  return `${header('내 예약', back, '<button data-action="end">조회 끝내기</button>')}
    <section class="golf-result">
      <h2 aria-live="polite">${states[item.status] || '예약 상태 확인 중'}</h2>
      ${summary(item)}
      ${item.status === 'pending' ? `<p>${provisional ? provisionalNotice : awaiting}</p>` : ''}
      ${item.reason ? `<p class="member-pre">${e(item.reason)}</p>` : ''}
    </section>
    ${instructions(item.deskHours)}${callCenter(item.phone)}
    <div class="golf-ticket">
      <strong>접수번호　${e(item.receipt)}</strong>
      <details><summary>비공개 확인키 보기</summary><code class="member-receipt-key">${e(key)}</code></details>
      ${fresh ? '<p>이 화면을 나가기 전에 접수증을 저장하세요. 확인키는 브라우저에 저장되지 않습니다.</p>' : ''}
      <p>확인키가 있으면 예약을 조회할 수 있습니다. 다른 사람에게 공유하지 마세요.</p>
      <button class="member-button member-full" data-action="save">예약 접수증 저장</button>
    </div>
    <div class="golf-row"><small data-poll role="status">예약 상태를 자동으로 확인합니다.</small><button class="member-text-button" data-action="refresh">새로고침</button></div>`;
}

export function bookingData(values) {
  const guest = values.guest.trim();
  const building = values.building.trim().replace(/동$/, '').trim();
  const unit = values.unit.trim().replace(/호(?:실)?$/, '').trim();
  const phone = values.phone.replace(/[- ]/g, '');
  if (!/^\d{1,10}$/.test(building) || !/^\d{1,10}$/.test(unit)) throw new Error('동과 호수를 숫자로 입력해 주세요.');
  if (!guest || guest.length > 50) throw new Error('예약자 이름을 입력해 주세요.');
  if (!/^0\d{9,10}$/.test(phone)) throw new Error('연락처를 10~11자리로 입력해 주세요.');
  if (values.consent !== 'on' && values.consent !== true) throw new Error('개인정보 수집·이용 안내를 확인해 주세요.');
  return { guest, building, unit, phone, consent: true };
}

function download(item, key) {
  const text = `더원스포츠 스크린골프장 예약 접수증
접수번호: ${item.receipt}
확인키: ${key}
조회 주소: ${location.origin}/members/golf/my

${item.date} · ${item.roomName} ${item.model} · ${item.players}명
${item.start}~${item.end} · ${duration(item.players)}
확정 여부는 내 예약에서 확인해 주세요.
${rules}
이 파일로 예약을 조회할 수 있습니다. 타인에게 공유하지 마세요.
`;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `스크린골프-접수증-${item.date}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function showGolf(root, initial, lookup, toast, setBusy) {
  let day = initial, date = day.date, players = 1, selected = null;
  let exactStart = '';
  let stage = lookup ? 'lookup' : 'schedule';
  let draft = {}, key = '', receipt = null, needsSave = false;
  let serial = 0, sending = false, loading = false, timer, previousY = 0;
  let message = '';
  const listeners = new AbortController();
  const { signal } = listeners;
  const listen = (el, event, handler) => el.addEventListener(event, handler, { signal });

  function selection() {
    const room = day.rooms.find(r => r.id === selected?.roomId);
    const slot = room && day.slots.find(s => s.start === selected.start && s.available.includes(room.id));
    if (!slot || !acceptsBookings(day) || day.closed || date !== day.date) return null;
    return { date, roomName: room.name, model: room.model, players, start: slot.start, end: slot.end };
  }

  function display() {
    root.classList.toggle('golf-choosing', stage === 'schedule');
    if (stage === 'schedule') root.innerHTML = scheduleHtml({ ...day, date }, players, selected, message, loading, exactStart);
    if (stage === 'review') root.innerHTML = reviewHtml(selection(), day, draft);
    if (stage === 'lookup') root.innerHTML = lookupHtml(day);
    if (stage === 'receipt') root.innerHTML = receiptHtml(receipt, key, needsSave, (receipt.provisional ?? day.provisional) === true);
  }

  function start(next) {
    serial++;
    clearTimeout(timer);
    stage = next;
    loading = false;
    display();
    window.scrollTo({ top: next === 'schedule' ? previousY : 0, behavior: 'instant' });
    poll();
  }

  function poll() {
    clearTimeout(timer);
    if (signal.aborted || document.hidden || !['schedule', 'receipt'].includes(stage)) return;
    // Refresh the calendar boundary in Seoul even with a device set to another zone.
    const midnight = 86400000 - (Date.now() + 9 * 3600000) % 86400000;
    timer = setTimeout(() => refresh(false), stage === 'receipt' ? 20000 : Math.min(30000, midnight + 100));
  }

  async function refresh(changed, warning = '') {
    if (signal.aborted || sending || !['schedule', 'receipt'].includes(stage)) return;
    const run = ++serial;
    clearTimeout(timer);
    if (changed && stage === 'schedule') {
      loading = true;
      message = '';
      display();
    }
    try {
      if (stage === 'receipt') {
        const updated = await request('', { action: 'lookup', receipt: receipt.receipt, key });
        if (run !== serial) return;
        if (JSON.stringify(receipt) !== JSON.stringify(updated)) {
          receipt = updated;
          display();
        }
        root.querySelector('[data-poll]').textContent = '예약 상태를 자동으로 확인합니다.';
      } else {
        const updated = await getSchedule(date, players);
        if (run !== serial) return;
        const redraw = loading || message || JSON.stringify(day) !== JSON.stringify(updated);
        day = updated;
        loading = false;
        message = warning;
        if (day.flexible !== true || day.date !== date) exactStart = '';
        if (selected && !selection()) {
          selected = null;
          message = '선택하신 시간에는 이용할 수 없습니다. 다른 시간을 선택해 주세요.';
        }
        date = day.date;
        if (redraw || message) display();
      }
    } catch {
      if (run !== serial) return;
      if (stage === 'receipt') root.querySelector('[data-poll]').textContent = '최근 상태를 확인하지 못했습니다. 다시 조회해 주세요.';
      else {
        loading = true;
        message = '시간표를 새로 불러오지 못했습니다.';
        display();
      }
    } finally {
      if (run === serial) poll();
    }
  }

  function problem(error) {
    const box = root.querySelector('[role="alert"]');
    box.hidden = false;
    box.textContent = error.message;
    box.scrollIntoView({ block: 'nearest' });
  }

  async function submit(form) {
    if (sending) return;
    if (!navigator.onLine) { problem(new Error('인터넷 연결을 확인하고 다시 시도해 주세요.')); return; }
    const values = Object.fromEntries(new FormData(form));
    const isBook = stage === 'review';
    let payload;
    try {
      if (isBook) {
        draft = bookingData(values);
        key ||= crypto.randomUUID();
        payload = { action: 'book', key, date, roomId: selected.roomId, players, start: selected.start, ...draft, privacy: day.privacy };
      } else {
        key = values.key.trim().toLowerCase();
        if (!receiptKeyPattern.test(key)) throw new Error('접수증의 비공개 확인키를 확인해 주세요.');
        payload = { action: 'lookup', receipt: values.receipt.trim(), key };
      }
    } catch (error) { problem(error); return; }
    sending = true;
    setBusy(true);
    form.querySelector('fieldset').disabled = true;
    try {
      const result = await request('', payload);
      if (signal.aborted) return;
      if (!result.receipt || !Object.hasOwn(states, result.status)) throw new Error();
      draft = {};
      receipt = result;
      needsSave = isBook;
      if (isBook) history.replaceState({}, '', '/members/golf/my');
      start('receipt');
    } catch (error) {
      if (signal.aborted) return;
      if (isBook && [400, 409].includes(error.status)) {
        selected = null;
        key = '';
        start('schedule');
        sending = false;
        await refresh(true, error.message);
        root.querySelector('[role="status"]')?.scrollIntoView({ block: 'center' });
      } else {
        problem(error.status && error.status < 500 ? error : new Error(isBook
          ? '접수 결과를 확인하지 못했습니다. 이 화면에서 같은 내용으로 다시 신청해 주세요.'
          : '예약 정보를 확인하지 못했습니다. 잠시 후 다시 조회해 주세요.'));
      }
    } finally {
      sending = false;
      setBusy(false);
      form.querySelector('fieldset').disabled = false;
    }
  }

  listen(root, 'submit', event => {
    event.preventDefault();
    if (event.target.matches('[data-golf]')) void submit(event.target);
  });
  listen(root, 'input', event => {
    if (event.target.id !== 'golfMinute' || stage !== 'schedule' || loading) return;
    selected = null;
    exactStart = event.target.value;
    // Leave the native time editor in place while the user types or scrolls the picker.
    root.querySelector('[data-golf-times]').innerHTML = timesHtml(day, players, selected, loading, exactStart);
  });
  listen(root, 'change', async event => {
    const file = event.target.files?.[0];
    if (!file || stage !== 'lookup') return;
    const form = event.target.form;
    event.target.value = '';
    try {
      const text = file.size < 4096 && await file.text();
      const number = text && text.match(/^접수번호: (\S{1,64})$/m)?.[1];
      const secret = text && text.match(/^확인키: (\S+)$/m)?.[1];
      if (!number || !receiptKeyPattern.test(secret)) throw new Error();
      if (!form.isConnected || signal.aborted) return;
      form.elements.receipt.value = number;
      form.elements.key.value = secret;
      form.requestSubmit();
    } catch { if (form.isConnected) problem(new Error('저장한 스크린골프 예약 접수증 파일을 선택하세요.')); }
  });

  listen(root, 'click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || sending) return;
    const data = button.dataset;
    if (data.date || data.players) {
      if (data.date && data.date !== date) {
        selected = null;
        exactStart = '';
      }
      date = data.date || date;
      players = Number(data.players || players);
      await refresh(true);
    } else if (data.room && !loading) {
      selected = { roomId: data.room, start: data.start };
      if (data.start !== exactStart) exactStart = '';
      message = '';
      display();
      root.querySelector('[data-room][aria-pressed="true"]')?.focus({ preventScroll: true });
    } else if (data.action === 'review' && !loading && selection()) {
      previousY = window.scrollY;
      start('review');
    } else if (data.action === 'edit') {
      draft = Object.fromEntries(new FormData(root.querySelector('form')));
      key = '';
      start('schedule');
      await refresh(true);
    } else if (data.action === 'refresh') await refresh(false);
    else if (data.action === 'end') {
      receipt = null;
      key = '';
      needsSave = false;
      start('lookup');
    } else if (data.action === 'save') {
      download(receipt, key);
      needsSave = false;
      toast('접수증 저장을 요청했습니다. 파일을 안전하게 보관하세요.');
    } else if (data.action === 'copy-phone') {
      try { await navigator.clipboard.writeText((receipt || day).phone); toast('센터 전화번호를 복사했습니다.'); }
      catch { toast('표시된 전화번호를 직접 복사해 주세요.'); }
    }
  });
  listen(window, 'beforeunload', event => {
    if (needsSave) { event.preventDefault(); event.returnValue = ''; }
  });
  listen(window, 'online', () => refresh(false));
  listen(document, 'visibilitychange', () => {
    if (document.hidden) clearTimeout(timer);
    else void refresh(false);
  });
  start(stage);
  return {
    dispose() {
      serial++;
      listeners.abort();
      clearTimeout(timer);
      root.classList.remove('golf-choosing');
      root.replaceChildren();
    },
  };
}
