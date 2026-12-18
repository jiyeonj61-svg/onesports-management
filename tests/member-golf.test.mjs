import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingData, scheduleHtml } from '../assets/member-golf.js';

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
  for (const settings of [{ closed: true }, { privacy: '' }, { online: false, slots: [], rooms: [] }]) {
    const html = scheduleHtml({ ...day, ...settings }, 1, null);
    assert.equal(html.match(/data-date=/g).length, 8);
    assert.equal(html.match(/data-players=/g).length, 4);
    assert.match(html, /3번방/);
    assert.match(html, /\/members\/golf\/my/);
    assert.doesNotMatch(html, /data-action="review"|<input/);
  }
});

test('booking fields normalize household suffixes and do not forward extra values', () => {
  const input = { guest: ' 가상 ', building: '101동', unit: '1001호', phone: '010-0000-0000', consent: 'on', end: '21:00', payment: 'x' };
  assert.deepEqual(bookingData(input), { guest: '가상', building: '101', unit: '1001', phone: '01000000000', consent: true });
  for (const invalid of [{ building: '' }, { unit: 'a' }, { guest: ' ' }, { phone: '1234' }, { consent: '' }]) {
    assert.throws(() => bookingData({ ...input, ...invalid }));
  }
});
