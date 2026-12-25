'use strict';
// 모든 소리는 WebAudio로 즉석에서 합성한다
let AC = null, master, noiseBuf, lastSnd = {};
function audioOn() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    AC = new C(); master = AC.createDynamicsCompressor();
    const g = AC.createGain(); g.gain.value = .5; master.connect(g).connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (AC.state !== 'running') AC.resume().catch(() => {});
}
function tone(type, f0, f1, len, vol, at = 0) {
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len);
}
function hiss(f, len, vol, q = 1, type = 'lowpass', at = 0) {
  const t = AC.currentTime + at, s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(60, f * .2), t + len); b.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(b).connect(g).connect(master); s.start(t, Math.random() * .5, len);
}
const SND = {
  pop:  () => { hiss(3200,.09,.35); tone('square',520,130,.08,.16); },
  tick: () => { hiss(4200,.05,.25); tone('square',420,150,.05,.1); },
  shot: () => { hiss(2600,.1,.38); tone('sawtooth',340,80,.09,.16); },
  boom: () => { hiss(1900,.24,.7); tone('triangle',190,45,.2,.45); },
  heavy:() => { hiss(3400,.3,.6); tone('sawtooth',260,40,.24,.32); },
  boing:() => tone('sine',300,900,.12,.25),
  fire: () => hiss(900,.16,.22),
  ice:  () => { tone('sine',1500,700,.08,.12); hiss(7000,.06,.12,1,'highpass'); },
  saw:  () => tone('sawtooth',700,240,.18,.14),
  thump:() => { tone('sine',220,60,.2,.5); hiss(1200,.12,.3); },
  zap:  () => { tone('sawtooth',1500,180,.12,.15); hiss(5000,.1,.2,3,'bandpass'); },
  laser:() => tone('sawtooth',950,680,.08,.09),
  hole: () => tone('sine',60,420,.5,.45),
  bang: () => { hiss(1100,.5,.9); tone('sine',130,30,.42,.7); },
  hit:  () => tone('triangle',420,190,.05,.13),
  clang:() => tone('square',1300,900,.06,.09),
  die:  () => { tone('square',380,90,.13,.12); hiss(1500,.08,.16); },
  ouch: () => { tone('sawtooth',300,90,.22,.32); },
  coin: () => { tone('square',988,988,.05,.07); tone('square',1319,1319,.1,.07,.05); },
  get:  () => [523,659,784,1047].forEach((f,i) => tone('square',f,f,.1,.12,i*.06)),
  roll: () => hiss(700,.2,.32,1,'bandpass'),
  reload:()=> { hiss(3000,.04,.2,4,'bandpass'); hiss(3800,.04,.25,4,'bandpass',.09); },
  ui:   () => tone('square',620,820,.05,.1),
  wave: () => [392,392,587].forEach((f,i) => tone('sawtooth',f,f,.14,.15,i*.13)),
  boss: () => [110,104,98,82].forEach((f,i) => tone('sawtooth',f,f*.97,.4,.3,i*.28)),
  win:  () => [523,659,784,1047,784,1047,1319].forEach((f,i) => tone('square',f,f,.17,.15,i*.12)),
  lose: () => [392,349,311,196].forEach((f,i) => tone('triangle',f,f*.95,.3,.32,i*.22)),
};
function sfx(n) {
  if (!SAVE.sfx || !AC || AC.state !== 'running') return;
  if (AC.currentTime - (lastSnd[n] ?? -1) < .04) return;
  lastSnd[n] = AC.currentTime; SND[n]();
}
// 배경음: 16칸 순환
const BGM = {on:false, root:0, step:0, t:0, hot:false};
const BASS = [0,null,0,7,null,0,10,null,5,null,5,12,null,3,2,null], LEAD = [12,null,15,null,19,null,17,15,null,12,null,10,12,null,null,null];
setInterval(() => {
  if (!AC || AC.state !== 'running' || !BGM.on || !SAVE.bgm) { BGM.t = 0; return; }
  if (BGM.t < AC.currentTime) BGM.t = AC.currentTime + .05;
  const len = BGM.hot ? .108 : .13;
  while (BGM.t < AC.currentTime + .25) {
    const i = BGM.step % 16, bar = BGM.step >> 4, at = BGM.t - AC.currentTime, hz = n => 55 * 2 ** ((n + BGM.root + 3) / 12);
    if (BASS[i] !== null) tone('triangle', hz(BASS[i]), hz(BASS[i]), .16, .24, at);
    if (LEAD[i] !== null && bar % 4 > 1) tone('square', hz(LEAD[i] + 24), hz(LEAD[i] + 24), .11, .028, at);
    if (i % 8 === 0 || (BGM.hot && i % 4 === 0)) tone('sine', 150, 40, .13, .38, at);
    if (i % 8 === 4) hiss(2600, .1, .13, 1, 'lowpass', at);
    if (i % 2 === 0) hiss(8000, .03, .05, 1, 'highpass', at);
    BGM.step++; BGM.t += len;
  }
}, 80);
