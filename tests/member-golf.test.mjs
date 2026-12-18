import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingData, reviewHtml, scheduleHtml } from '../assets/member-golf.js';

const dates = Array.from({ length: 8 }, (_, i) => new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10));
const day = {
  dates, today: dates[0], date: dates[7], online: true, privacy: '승인된 안내',
  rooms: [{ id: 'a', name: '1번방', model: '골프존' }, { id: 'b', name: '2번방', model: '골프존' },
    { id: 'c', name: '3번방', model: '카카오' }],
  slots: [{ start: '18:00', end: '20:30', available: ['b', 'c'] }],
};

test('resident schedule shows eight KST calendar dates across a year boundary and only offered starts', () => {
  const html = scheduleHtml(day, 2, { roomId: 'b', start: '18:00' });
  assert.equal(html.match(/data-date=/g).length, 8);
  assert.match(html, /12월 28일 \(월\) ~ 1월 4일 \(월\)/);
  assert.match(html, /1번방 골프존 18:00 불가"[^>]*disabled/);
  assert.match(html, /2번방 골프존 18:00 선택"[^>]*aria-pressed="true"/);
  assert.match(html, /3번방 카카오 18:00 가능/);
  assert.match(html, /2명 · 2시간 30분 · 18:00~20:30/);
  assert.doesNotMatch(html, /href="tel:|결제 수단|계좌|name="end"/);
});

test('closed schedules, missing consent and unconfigured sites do not offer a booking action', () => {
  for (const settings of [{ closed: true }, { privacy: '' }, { privacy: ' ' }, { online: false, slots: [], rooms: [] }]) {
    const html = scheduleHtml({ ...day, flexible: true, ...settings }, 1, null);
    assert.equal(html.match(/data-date=/g).length, 8);
    assert.equal(html.match(/data-players=/g).length, 4);
    assert.match(html, /3번방/);
    assert.match(html, /\/members\/golf\/my/);
    assert.doesNotMatch(html, /data-action="review"|<input/);
  }
});

const clock = minutes => new Date(Date.UTC(2026, 11, 28, 9, minutes)).toISOString().slice(11, 16);
const flexible = {
  ...day, flexible: true, provisional: true,
  slots: Array.from({ length: 481 }, (_, i) => ({
    start: clock(i), end: clock(i + 90), available: i < 5 ? [] : i < 77 ? ['a', 'b'] : ['a', 'b', 'c'],
  })),
};

test('minute schedules keep half-hour shortcuts and the first opening of each room', () => {
  const html = scheduleHtml(flexible, 1, null);
  assert.match(html, /외부 예약·점검.*인포.*확정/);
  assert.match(html, /<label for="golfMinute">/);
  assert.match(html, /id="golfMinute"[^>]+type="time" step="60"[^>]+min="09:00" max="17:00"/);
  assert.equal(html.match(/<time>/g).length, 19);
  assert.match(html, /1번방 골프존 09:05 가능/);
  assert.match(html, /2번방 골프존 09:30 가능/);
  assert.match(html, /3번방 카카오 10:17 가능/);
  assert.doesNotMatch(html, /data-start="10:11"/);
  const fixed = scheduleHtml({ ...day, slots: flexible.slots.slice(5, 8) }, 1, null);
  assert.equal(fixed.match(/<time>/g).length, 3);
  assert.doesNotMatch(fixed, /type="time"|외부 예약/);
});

test('a typed minute appears once with the server availability, duration and room selection', () => {
  for (const start of ['10:11', '10:30']) {
    const html = scheduleHtml(flexible, 1, { start, roomId: 'b' }, '', false, start);
    assert.equal(html.match(/<time>([^<]+)/)[1], start);
    assert.equal(html.split(`<time>${start}</time>`).length, 2);
    assert.match(html, new RegExp(`2번방 골프존 ${start} 선택`));
    if (start === '10:11') {
      assert.match(html, /3번방 카카오 10:11 불가"[^>]*disabled/);
      assert.match(html, /1명 · 1시간 30분 · 10:11~11:41/);
    }
  }
  for (const start of ['09:02', '23:43']) {
    const html = scheduleHtml(flexible, 1, null, '', false, start);
    assert.match(html, /data-action="review" disabled/);
    assert.doesNotMatch(html, new RegExp(`${start} 가능`));
  }
  assert.match(scheduleHtml(flexible, 1, null, '', true), /id="golfMinute"[^>]*disabled/);
});

test('review shows the complete privacy notice before mandatory, initially unchecked consent', () => {
  const item = { ...day.slots[0], date: day.date, roomName: '2번방', model: '골프존', players: 2 };
  const html = reviewHtml(item, { ...flexible, privacy: '수집 항목\n<보유기간>' }, { consent: 'on' });
  for (const name of ['guest', 'building', 'unit', 'phone']) assert.match(html, new RegExp(`name="${name}" required`));
  assert.match(html, /수집 항목\n&lt;보유기간&gt;[\s\S]+type="checkbox" name="consent" required aria-describedby="golfPrivacy"/);
  assert.doesNotMatch(html, /<details|checked|<보유기간>/);
  assert.match(html, /외부 예약·점검.*인포.*확정/);
});

test('booking fields normalize household suffixes and do not forward extra values', () => {
  const input = { guest: ' 가상 ', building: '101동', unit: '1001호', phone: '010-0000-0000', consent: 'on', end: '21:00', payment: 'x' };
  assert.deepEqual(bookingData(input), { guest: '가상', building: '101', unit: '1001', phone: '01000000000', consent: true });
  for (const invalid of [{ building: '' }, { unit: 'a' }, { guest: ' ' }, { phone: '1234' }, { consent: '' }, { consent: 'false' }]) {
    assert.throws(() => bookingData({ ...input, ...invalid }));
  }
});
