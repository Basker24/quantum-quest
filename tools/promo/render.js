// Рекламные ролики для Яндекс Игр: покадровый рендер promo.html → PNG → ffmpeg (MP4, H.264 + AAC, музыка меню).
// Запуск: node tools/promo/render.js [имя_ролика]   (без имени — все)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const IMG = (f) => 'file://' + path.join(ROOT, 'game/img', f);
const OUT = path.join(ROOT, 'docs/press/yandex/promo');
const TMP = process.env.PROMO_TMP || path.join(require('os').tmpdir(), 'qq-promo');
const MUSIC = path.join(ROOT, 'game/music/suno_z1_v1.mp3');
const FPS = 30;

const FINAL = (lang) => lang === 'en'
  ? { img: IMG('Я-01.jpg'), title: 'The One Who Stayed', sub: 'A TEXT GAME ABOUT QUANTUM IMMORTALITY', hand: 'Synchronize watches.', dur: 3.2 }
  : { img: IMG('Я-01.jpg'), title: 'Тот, кто остался', sub: 'ТЕКСТОВАЯ ИГРА О КВАНТОВОМ БЕССМЕРТИИ', hand: 'Сверим часы.', dur: 3.2 };

const STORY = {
  ru: [
    { img: IMG('Т-01.jpg'), kick: 'Кемерово, 1996', main: 'Лето. Мне семь лет.', fx: .5, fy: .45, dur: 2.7 },
    { img: IMG('Т-02.jpg'), kick: 'Чёрная заводь', main: 'Я утонул.', fx: .5, fy: .4, dur: 2.5, z0: 1.12, z1: 1.0 },
    { img: IMG('Т-06.jpg'), kick: '04:12', main: 'Через четыре минуты двенадцать секунд я снова дышал.', fx: .45, fy: .4, dur: 3.0 },
    { img: IMG('Ф-01.jpg'), kick: 'С тех пор', main: 'я помню каждую свою смерть.', fx: .5, fy: .5, dur: 3.0, dx: -2 },
  ],
  en: [
    { img: IMG('Т-01.jpg'), kick: 'Kemerovo, 1996', main: 'Summer. I am seven.', fx: .5, fy: .45, dur: 2.7 },
    { img: IMG('Т-02.jpg'), kick: 'The Black Backwater', main: 'I drowned.', fx: .5, fy: .4, dur: 2.5, z0: 1.12, z1: 1.0 },
    { img: IMG('Т-06.jpg'), kick: '04:12', main: 'Four minutes and twelve seconds later, I was breathing again.', fx: .45, fy: .4, dur: 3.0 },
    { img: IMG('Ф-01.jpg'), kick: 'Ever since', main: 'I remember every one of my deaths.', fx: .5, fy: .5, dur: 3.0, dx: -2 },
  ],
};
const FEATURES = {
  ru: [
    { img: IMG('В1-03.jpg'), kick: 'Смерть — не конец', main: 'Умираешь и просыпаешься в ту же минуту.', fx: .5, fy: .5, dur: 2.6 },
    { img: IMG('Т-00.jpg'), kick: 'Откат', main: 'Возвращайся в прошлое и исправляй ошибки.', fx: .5, fy: .5, dur: 2.6, dx: 2 },
    { img: IMG('Т-10.jpg'), kick: 'Ни одной случайности', main: 'Каждый выбор меняет всю жизнь.', fx: .55, fy: .5, dur: 2.6 },
    { img: IMG('В7-11.jpg'), kick: 'Хор', main: 'Тени прожитых жизней помнят за тебя.', fx: .4, fy: .5, dur: 2.6 },
    { img: IMG('⊣К-06.jpg'), kick: 'Финалы', main: 'Проживи несколько жизней. Найди ту, где ты остался.', fx: .5, fy: .5, dur: 2.8, dx: -2 },
  ],
  en: [
    { img: IMG('В1-03.jpg'), kick: 'Death is not the end', main: 'You die and wake up in the same minute.', fx: .5, fy: .5, dur: 2.6 },
    { img: IMG('Т-00.jpg'), kick: 'Rewind', main: 'Go back into the past and fix your mistakes.', fx: .5, fy: .5, dur: 2.6, dx: 2 },
    { img: IMG('Т-10.jpg'), kick: 'No randomness', main: 'Every choice changes your whole life.', fx: .55, fy: .5, dur: 2.6 },
    { img: IMG('В7-11.jpg'), kick: 'The Choir', main: 'The shadows of lives you have lived remember for you.', fx: .4, fy: .5, dur: 2.6 },
    { img: IMG('⊣К-06.jpg'), kick: 'Endings', main: 'Live several lives. Find the one where you stayed.', fx: .5, fy: .5, dur: 2.8, dx: -2 },
  ],
};

const JOBS = [];
for (const lang of ['ru', 'en'])
  for (const [name, set] of [['story', STORY], ['features', FEATURES]])
    for (const [o, w, h] of [['h', 1920, 1080], ['v', 1080, 1920]])
      JOBS.push({ id: `${name}_${o}_${lang}`, w, h, shots: set[lang], final: FINAL(lang) });

(async () => {
  const only = process.argv.slice(2);
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const J of JOBS.filter(j => !only.length || only.some(o => j.id.includes(o)))) {
    const dir = path.join(TMP, J.id); fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
    const p = await b.newPage({ viewport: { width: J.w, height: J.h } });
    await p.goto('file://' + path.join(__dirname, 'promo.html'));
    await p.evaluate((C) => window.start(C), J);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => Promise.all([...document.querySelectorAll('.img,.bg')].map(e => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = getComputedStyle(e).backgroundImage.slice(5, -2); }))));
    const total = await p.evaluate(() => window.TOTAL), n = Math.round(total * FPS);
    for (let i = 0; i < n; i++) {
      await p.evaluate((t) => window.setTime(t), i / FPS);
      await p.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
    }
    await p.close();
    const mp4 = path.join(OUT, J.id + '.mp4');
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'), '-i', MUSIC,
      '-filter_complex', `[1:a]atrim=0:${total},asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=${(total - 1.5).toFixed(2)}:d=1.5[a]`,
      '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', mp4]);
    console.log(J.id, total.toFixed(1) + ' с', (fs.statSync(mp4).size / 1e6).toFixed(1) + ' МБ');
  }
  await b.close();
})();
