// Checks the Ukrainian translation of the FM1 Workbench (sdk/I18n.js).
// Run: node --test tests/i18n-uk.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../sdk/I18n.js');

const I = globalThis.FM1I18n;
const english = [...new Set(Object.values(I.messages))];

// Tokens that must survive translation unchanged: panel labels, formats, names.
const TOKEN = /\b(?:[A-Z][A-Z0-9]+|K[1-4]|V1[3-5]|FM1|FM-1(?:_015)?|DX7|SysEx|\.syx|\.fm1s|\d+(?:[.,]\d+)?)\b/g;
const tokens = text => (text.match(TOKEN) || []).map(t => t.replace(',', '.')).sort();

test('every English message has a Ukrainian translation', () => {
  const missing = english.filter(en => !Object.hasOwn(I.uk, en));
  assert.deepEqual(missing, []);
});

test('no stale Ukrainian entries without an English source', () => {
  const known = new Set(english);
  assert.deepEqual(Object.keys(I.uk).filter(en => !known.has(en)), []);
});

test('leading and trailing spaces are kept, so glued fragments still read', () => {
  const edge = s => [s.match(/^\s*/)[0], s.match(/\s*$/)[0]];
  for (const en of english) assert.deepEqual(edge(I.uk[en]), edge(en), en);
});

// Every label and number of the English text must appear in the translation at
// least as often; a translation may repeat one ("MIDI input and MIDI output").
test('numbers, panel labels and file names are not changed or lost', () => {
  for (const en of english) {
    const left = tokens(I.uk[en]);
    for (const token of tokens(en)) {
      const at = left.indexOf(token);
      assert.notEqual(at, -1, `${token} missing in: ${I.uk[en]}`);
      left.splice(at, 1);
    }
  }
});

test('no Russian letters', () => {
  for (const en of english) assert.doesNotMatch(I.uk[en], /[ыэёъЫЭЁЪ]/, en);
  for (const f of I.patternsUk) assert.doesNotMatch(f.toString(), /[ыэёъЫЭЁЪ]/);
});

test('every number pattern has a Ukrainian formatter', () => {
  assert.equal(I.patternsUk.length, I.patterns.length);
  assert.equal(I.t('轨道 3', 'uk'), 'Доріжка 3');
  assert.equal(I.t('找到 2 / 10 章', 'uk'), 'Знайдено 2 з 10 розділів');
  assert.equal(I.t('轨道 2 · 16 步 · 下轮 32 步 · 静音', 'uk'), 'Доріжка 2 · 16 кроків · наступний цикл: 32 кроки · без звуку');
  assert.equal(I.t('设备操作失败：7', 'uk'), 'Операція на пристрої не вдалася: 7');
});

// One sample per number pattern, with the Ukrainian text written out by hand, so a
// formatter that says the opposite («зменшити» for increase) or loses a number fails.
// Pattern 1 stops at the first «。», so the longer «已载入 X。播放状态保留…» reaches pattern 22
// instead of showing «Loaded X。播放状态保留…» with a Chinese tail. Empty: every pattern is reachable.
const SHADOWED = [];
const SAMPLES = [
  ['已保存到仿真独立音色库的音色 5。', 'Звук збережено в бібліотеку симулятора, позиція 5.'],
  ['已载入 BASS 1。', 'Завантажено: BASS 1.'],
  ['当前槽最多可放 19.55 秒；写入会自动导入当前选段。', 'У цю комірку вміститься до 19,55 с. Під час запису виділений фрагмент імпортується автоматично.'],
  ['已替换网页采样库中的槽 3。尚未写入设备。', 'Комірку семпла 3 у браузері замінено. На пристрої нічого не змінилося.'],
  ['设备固件不同；如需迁移，请开启强制烧录并确认风险：V15', 'На пристрої інша прошивка. Щоб перейти на цю, увімкніть «Примусовий запис» і підтвердьте ризики: V15'],
  ['找到 3 / 10 章', 'Знайдено 3 з 10 розділів'],
  ['共 2 章', '2 розділи'],
  ['已保存到设备槽 7，读回校验通过。', 'Збережено в комірку пристрою 7, перевірка зчитуванням пройшла.'],
  ['保存未确认完成：已取消', 'Не вдалося підтвердити збереження: Скасовано'],
  ['轨道 4', 'Доріжка 4'],
  ['轨道 2 · 拨弦', 'Доріжка 2 · Pluck'],
  ['替换轨道 3 的音源和音色？鼓与旋律互换会清空此轨步进。', 'Замінити рушій і звук доріжки 3? Якщо змінити ударні на мелодію чи навпаки, кроки цієї доріжки зітруться.'],
  ['替换轨道 5 的音色？该轨道的音符会停止。', 'Замінити звук доріжки 5? Ноти на цій доріжці зупиняться.'],
  ['已校验 32 个音色，请选择音色与目标 DX7 轨道。', 'Перевірено 32 звуки. Виберіть звук і доріжку DX7, куди його покласти.'],
  ['面板 PRESETS 旋钮：已取消。网页“内置预设”始终切换整套项目。', 'Ручка PRESETS на панелі: Скасовано. Список «Заводські пресети» завжди змінює весь проєкт.'],
  ['轨道 8 · 64 步 · 下轮 16 步 · 静音 · 独奏', 'Доріжка 8 · 64 кроки · наступний цикл: 16 кроків · без звуку · соло'],
  ['CUTOFF：拖动、滚轮或点击调节', 'CUTOFF: перетягніть, прокрутіть або клацніть, щоб змінити'],
  ['CUTOFF 减少', 'CUTOFF: зменшити'],
  ['CUTOFF 增加', 'CUTOFF: збільшити'],
  ['REC（Shift 点击或右击可锁定按住）', 'REC (Shift + клік або правий клік — утримувати)'],
  ['音符／步 12', 'Нота / крок 12'],
  ['已打开已取消；用面板旋钮调整，HOME 返回。', 'Відкрито: Скасовано. Змінюйте ручками панелі, HOME — назад.'],
  ['已载入 PIANO。播放状态保留；EDIT 调当前轨音色，保存项目保留修改。', 'Завантажено: PIANO. Відтворення не зупинилося. EDIT змінює звук доріжки; щоб зміни лишилися, збережіть проєкт.'],
  ['将替换仿真工作区项目，继续吗？', 'Замінити проєкт у робочій області браузера і продовжити?'],
  ['采样槽 9 无效', 'Комірка семпла 9 недійсна'],
  ['2 · KICK · 0.75 秒', '2 · KICK · 0,75 с'],
  ['已用 100.5 / 436.0 KiB；余 15.25 秒（按 SEA5 估算）。', 'Зайнято 100,5 / 436,0 KiB; лишилося 15,25 с (оцінка для SEA5).'],
  ['音频 2.5 秒，已重采样到 32 kHz。调整起止时间，试听后替换选中槽位。', 'Аудіо: 2,5 с, перетворено на 32 кГц. Налаштуйте початок і кінець, прослухайте, а тоді замініть вибрану комірку.'],
  ['已替换网页采样库中的槽 6。可送入仿真试听，或写入设备。', 'Комірку семпла 6 у браузері замінено. Надішліть її в симулятор або запишіть на пристрій.'],
  ['清空网页采样库槽 4？写入设备前仍不会修改实机。', 'Очистити комірку семпла 4 у браузері? Пристрій не зміниться, доки ви не запишете банк.'],
  ['固件内容校验失败：CRC', 'Перевірка вмісту прошивки не вдалася: CRC'],
  ['设备不属于此固件包：FM-1', 'Цей пакет прошивки не підходить до пристрою: FM-1'],
  ['DX7 参数越界：140', 'Параметр DX7 поза допустимими межами: 140'],
  ['设备操作失败：3', 'Операція на пристрої не вдалася: 3'],
  ['12.5 KiB', '12,5 KiB'],
];

test('every number pattern turns its sample into the Ukrainian text written here', () => {
  assert.equal(SAMPLES.length, I.patterns.length, 'a pattern was added or removed: add its sample');
  SAMPLES.forEach((sample, i) => {
    if (SHADOWED.includes(i)) return assert.equal(sample, null);
    const [zh, uk] = sample;
    assert.equal(I.patterns.findIndex(([p]) => p.test(zh)), i, `sample ${i} is caught by another pattern`);
    assert.equal(I.t(zh, 'uk'), uk, `pattern ${i}`);
  });
});

test('a loaded sound with the playback note shows no Chinese tail', () => {
  const zh = '已载入 PIANO 1。播放状态保留；EDIT 调当前轨音色，保存项目保留修改。';
  assert.equal(I.t(zh, 'en'), 'Loaded PIANO 1. Playback state preserved. EDIT changes the track sound; save the project to keep edits.');
  assert.doesNotMatch(I.t(zh, 'uk'), /[\u3000-\u9fff]/);
});

// Boundaries of the Ukrainian plural rule (card «Аналіз граничних значень», 06 Brookshear, p. 421).
test('a counted noun takes the Ukrainian form for its number', () => {
  const forms = { 0: 'розділів', 1: 'розділ', 2: 'розділи', 4: 'розділи', 5: 'розділів',
    11: 'розділів', 14: 'розділів', 21: 'розділ', 22: 'розділи' };
  for (const [n, word] of Object.entries(forms)) assert.equal(I.t(`共 ${n} 章`, 'uk'), `${n} ${word}`);
  assert.equal(I.t('轨道 1 · 1 步 · 下轮 22 步', 'uk'), 'Доріжка 1 · 1 крок · наступний цикл: 22 кроки');
  assert.equal(I.t('已校验 21 个音色，请选择音色与目标 DX7 轨道。', 'uk'), 'Перевірено 21 звук. Виберіть звук і доріжку DX7, куди його покласти.');
  assert.equal(I.t('找到 1 / 21 章', 'uk'), 'Знайдено 1 з 21 розділу');
  assert.equal(I.t('找到 0 / 14 章', 'uk'), 'Знайдено 0 з 14 розділів');
});

// Chosen terms: "send" is «посил», "Workbench" is Майстерня
// without quotes, and the M-VAVE build name stays Latin "Official Open".
test('glossary terms are spelled one way', () => {
  for (const en of english) {
    const ua = I.uk[en];
    assert.doesNotMatch(ua, /«Майстерн/, en);
    if (/\bOfficial Open\b/.test(en)) assert.match(ua, /Official Open/, en);
    if (/\bsends?\b/i.test(en) && /reverb|delay|effect|FX|K1/.test(en)) assert.match(ua, /[Пп]осил/, en);
  }
});

// A glued " кроків" / " розділів" fragment cannot agree with its number
// ("1 кроків"); counted steps and chapters go only through the templates above.
test('Ukrainian decimals use a comma and keep their digits', () => {
  assert.match(I.t('音频 0.5 秒，已重采样到 32 kHz。调整起止时间，试听后替换选中槽位。', 'uk'), /^Аудіо: 0,5 с,/);
  assert.match(I.t('当前槽最多可放 19.55 秒；写入会自动导入当前选段。', 'uk'), /^У цю комірку вміститься до 19,55 с\./);
  assert.equal(I.t('3 · 空槽 · 0.60 秒', 'uk'), '3 · Порожня комірка · 0,60 с');
  assert.equal(I.t('已用 12.0 / 436.0 KiB；余 19.55 秒（按 SEA5 估算）。', 'uk'), 'Зайнято 12,0 / 436,0 KiB; лишилося 19,55 с (оцінка для SEA5).');
  assert.equal(I.t('123.4 KiB', 'uk'), '123,4 KiB');
  assert.equal(I.t('3 · 空槽 · 5 秒', 'uk'), '3 · Порожня комірка · 5 с');
  for (const en of english) assert.doesNotMatch(I.uk[en], /\d\.\d/, en);
});

test('other languages are unchanged', () => {
  assert.match(I.t('音频 0.5 秒，已重采样到 32 kHz。调整起止时间，试听后替换选中槽位。', 'en'), /^Audio: 0\.5 seconds,/);
  assert.equal(I.t('共 3 章', 'en'), '3 chapters');
  assert.equal(I.t('123.4 KiB', 'en'), '123.4 KiB');
  assert.equal(I.t('123.4 KiB', 'zh-CN'), '123.4 KiB');
  const [zh, en] = Object.entries(I.messages)[0];
  assert.equal(I.t(zh, 'zh-CN'), zh);
  assert.equal(I.t(zh, 'en'), en);
  assert.equal(I.t('轨道 3', 'en'), 'Track 3');
  assert.equal(I.t(zh, 'uk'), I.uk[en]);
});

test('an unknown language falls back to English', () => {
  I.setLanguage('xx');
  assert.equal(I.language, 'en');
  I.setLanguage('uk');
  assert.equal(I.language, 'uk');
  I.setLanguage('en');
});

// sdk/Build.ps1 refuses to build when an SDK file differs from its SHA-256 in
// sdk/manifest.json, so a translation change must update the pinned hash too.
test('sdk/manifest.json pins the current bytes of every SDK file', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const crypto = require('node:crypto');
  const root = path.join(__dirname, '..');
  const { files } = JSON.parse(fs.readFileSync(path.join(root, 'sdk/manifest.json'), 'utf8'));
  for (const [file, pinned] of Object.entries(files)) {
    const actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex');
    assert.equal(actual, pinned, `update sdk/manifest.json for ${file}`);
  }
});

// The device screen stays English in this build, so the Ukrainian text names
// screen labels exactly as the English screen draws them ("SYNC / LOOP"), never
// as a Ukrainian screen would. Any run of two or more Ukrainian capitals would be
// such a name.
test('the Ukrainian text names screen labels as the English screen shows them', () => {
  const names = Object.values(I.uk).flatMap(ua => ua.match(/[А-ЯІЇЄҐ]{2,}/g) || []);
  assert.deepEqual(names, []);
});

// Audit of 20.12.2026 (Написи_Майстерні_аудит.md): the help must name the buttons as the page labels them,
// and each idea keeps one word, so a reader never looks for a control or term that is not there.
test('the help names Workbench buttons by their Ukrainian labels', () => {
  const all = Object.values(I.uk).join('\n');
  assert.match(all, new RegExp(`«${I.uk['More editing']}»`));
  assert.doesNotMatch(all, /Більше редагування/);
  assert.doesNotMatch(all, /(?:[Нн]атисніть(?: клавішу)?(?: або)?|Кнопка) Play\b/);
  assert.match(all, new RegExp(`Кнопка «${I.uk.Play}»`));
  assert.doesNotMatch(all, /Відкриті проєкти/);
  assert.doesNotMatch(all, /гучності Monitor/);
});

test('one word for one idea, Ukrainian units, no Chinese left', () => {
  for (const ua of Object.values(I.uk)) {
    assert.doesNotMatch(ua, /[Нн]екоректн|за замовчуванням|барабан|[Вв]еб-|засіб оновлення|не пройшла|мелодійн|очищає|очистьте|семплу\b/, ua);
    assert.doesNotMatch(ua, /\d\s?(?:ms|kHz|Hz)(?![A-Za-z])/, ua);
    assert.doesNotMatch(ua, /[一-鿿：]/, ua);
  }
});
