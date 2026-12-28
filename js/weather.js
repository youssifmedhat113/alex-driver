// الساعة والجو: بيتغيروا لوحدهم على مدار الوردية
import { SHIFT } from './career.js'; import { clamp } from './core.js';
const START = [9.5, 14.5, 18]; // صباحي، بعد الضهر، سهرة
export class Weather {
  constructor(sky) { this.sky = sky; this.rain = 0; this.wet = 0; this.goal = 0; this.h = 10; this.dirty = false; this.t = 90; this.forced = null; }
  begin(day) { this.h0 = START[(day - 1) % 3]; this.h = this.h0; this.goal = this.rain = this.wet = 0; this.forced = null; this.t = day === 1 ? 170 : 60 + Math.random() * 160; if (day > 1 && Math.random() < .25) { this.goal = this.rain = this.wet = 1; this.t = 90; } this.sky.set(this.want()); this.dirty = true; }
  want() { const h = this.h % 24, wet = this.goal > .3; return h < 5.5 || h > 18.6 ? (wet ? 'nightrain' : 'night') : wet ? 'storm' : h > 16.8 || h < 6.6 ? 'sunset' : 'day'; }
  force(k) { this.forced = k ? 1 : null; if (k) { this.goal = 1; } else { this.goal = 0; this.t = 80; } }
  step(dt, t) {
    this.h = this.h0 + t / SHIFT * 8; if (this.forced == null) { this.t -= dt; if (this.t < 0) { const on = this.goal > 0; this.goal = on ? 0 : Math.random() < .5 ? .55 : 1; this.t = on ? 130 + Math.random() * 170 : 60 + Math.random() * 90; } }
    const w = this.want(); if (w !== this.sky.to) this.sky.fade(w);
    // المطر يبدأ بعد ما السما تغيّم، والأسفلت ينشف على مهله
    const g = this.goal > 0 && (this.sky.to === 'storm' || this.sky.to === 'nightrain') && this.sky.k > .45 ? this.goal : this.goal > 0 ? this.rain : 0, r = this.rain, q = this.wet; this.rain += clamp(g - r, -dt / 9, dt / 12); this.wet = clamp(this.wet + (this.rain > .05 ? dt / 16 : -dt / 45), 0, 1); this.dirty = r !== this.rain || q !== this.wet;
  }
  clock() { const h = Math.floor(this.h % 24), m = Math.floor(this.h * 60 % 60); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`; }
  label() { return this.rain > .7 ? 'نوة' : this.rain > .05 ? 'مطر' : this.goal > 0 ? 'بتغيّم' : this.wet > .3 ? 'الشارع مبلول' : 'صحو'; }
}
