/* 방사몰계산기 효과음 — 소리 파일 없이 웹 오디오로 그 자리에서 만들어 냄
   - 내려받을 파일이 없어서 첫 화면 속도에 영향 없음 (이 파일 약 5KB)
   - 소리는 오디오 쪽에서 따로 울려서 계산·화면 그리기를 기다리게 하지 않음
   - 아이폰 무음 스위치를 켜 두면 소리가 나지 않고, 음악을 듣는 중이어도 끊지 않음
   쓰는 법: sfx.play('tap' | 'plus' | 'minus' | 'price' | 'add' | 'done' | 'error')
            sfx.on(true/false), sfx.volume(0~1), sfx.set('A'|'B'|'C'), sfx.buzz(true/false) */
(function(){
  'use strict';
  let ctx = null, out = null, noise = null;
  let 켜짐 = true, 크기 = 0.28, 세트 = 'C', 진동 = false; // 전무님 선택 2026-12-21: C 계산기 (12/20 B에서 바꿈), 처음엔 켜짐·작게
  const 마지막 = {};
  const 간격 = { tap: 0.035, plus: 0.035, minus: 0.035, price: 0.15, add: 0.1, done: 0.4, error: 0.25 };

  try {
    const s = JSON.parse(localStorage.getItem('bsm_sfx') || '{}');
    if (typeof s.on === 'boolean') 켜짐 = s.on;
    if (typeof s.vol === 'number') 크기 = s.vol;
    if (s.set) 세트 = s.set;
    if (typeof s.buzz === 'boolean') 진동 = s.buzz;
  } catch (e) {}
  function 저장(){ try { localStorage.setItem('bsm_sfx', JSON.stringify({ on: 켜짐, vol: 크기, set: 세트, buzz: 진동 })); } catch (e) {} }

  function 준비(){
    if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
    out = ctx.createGain(); out.gain.value = 크기;
    const 누름 = ctx.createDynamicsCompressor(); // 여러 소리가 겹쳐도 찢어지지 않게
    out.connect(누름); 누름.connect(ctx.destination);
    const n = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noise = n;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }
  // 휴대폰은 화면을 처음 누를 때 소리를 열어 줘야 함
  ['pointerdown', 'touchend', 'keydown'].forEach(ev =>
    addEventListener(ev, () => { if (켜짐) 준비(); }, { capture: true, passive: true }));

  // ── 소리 재료 ──
  function 음(t, o){
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide || o.dur));
    const a = o.attack || 0.003, v = o.gain || 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + o.dur + 0.02);
  }
  function 잡음(t, o){
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise;
    f.type = o.filter || 'bandpass'; f.frequency.value = o.freq || 2000; f.Q.value = o.q || 1;
    const v = o.gain || 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f); f.connect(g); g.connect(out);
    src.start(t); src.stop(t + o.dur + 0.02);
  }
  function 종(t, f, v){ // 작은 종소리 (배음을 겹쳐서 만듦)
    [[1, 1, 0.9], [2, 0.35, 0.5], [2.76, 0.22, 0.35], [4.07, 0.1, 0.22]].forEach(([r, g, d]) =>
      음(t, { f: f * r, dur: d, gain: v * g, attack: 0.002 }));
  }

  // ── 세트 3가지 ──
  const 소리 = {
    // A 딸깍: 조용한 도구 소리. 볼펜 딸깍, 줄자 걸리는 느낌
    A: {
      tap:   t => { 잡음(t, { freq: 3400, q: 4, dur: 0.025, gain: 0.5 }); 음(t, { f: 1900, dur: 0.03, gain: 0.06 }); },
      plus:  t => { 잡음(t, { freq: 3800, q: 5, dur: 0.02, gain: 0.35 }); 음(t, { f: 950, f2: 1150, dur: 0.06, gain: 0.18 }); },
      minus: t => { 잡음(t, { freq: 3000, q: 5, dur: 0.02, gain: 0.35 }); 음(t, { f: 950, f2: 780, dur: 0.06, gain: 0.18 }); },
      price: t => { 음(t, { f: 1320, dur: 0.09, gain: 0.16 }); 음(t + 0.07, { f: 1760, dur: 0.18, gain: 0.15 }); },
      add:   t => { 잡음(t, { freq: 900, q: 1.5, dur: 0.045, gain: 0.6 }); 음(t, { f: 520, f2: 340, dur: 0.1, gain: 0.25 }); },
      done:  t => { [784, 988, 1318].forEach((f, i) => 음(t + i * 0.08, { f, dur: i === 2 ? 0.35 : 0.16, gain: 0.16 })); },
      error: t => { 음(t, { f: 320, dur: 0.07, gain: 0.22, type: 'triangle' }); 음(t + 0.11, { f: 300, dur: 0.09, gain: 0.22, type: 'triangle' }); }
    },
    // B 뿅: 가볍고 통통 튀는 놀이 소리
    B: {
      tap:   t => 음(t, { f: 520, f2: 1150, dur: 0.06, slide: 0.04, gain: 0.25 }),
      plus:  t => 음(t, { f: 700, f2: 1500, dur: 0.07, slide: 0.05, gain: 0.25 }),
      minus: t => 음(t, { f: 1100, f2: 480, dur: 0.07, slide: 0.05, gain: 0.25 }),
      price: t => { 음(t, { f: 988, dur: 0.07, gain: 0.18, type: 'triangle' }); 음(t + 0.07, { f: 1480, dur: 0.28, gain: 0.18, type: 'triangle' }); },
      add:   t => { 음(t, { f: 300, f2: 1400, dur: 0.12, slide: 0.1, gain: 0.25 }); 음(t + 0.1, { f: 1760, dur: 0.06, gain: 0.15 }); },
      done:  t => { [523, 659, 784, 1046].forEach((f, i) => 음(t + i * 0.07, { f, dur: i === 3 ? 0.4 : 0.12, gain: 0.16, type: 'triangle' })); },
      error: t => 음(t, { f: 480, f2: 230, dur: 0.24, slide: 0.2, gain: 0.25, type: 'triangle' })
    },
    // C 계산기: 계산기 단추 삑, 금전등록기 차-칭. "계산"과 "돈" 느낌
    C: {
      tap:   t => 음(t, { f: 2100, dur: 0.035, gain: 0.07, type: 'square' }),
      plus:  t => 음(t, { f: 2350, dur: 0.035, gain: 0.07, type: 'square' }),
      minus: t => 음(t, { f: 1760, dur: 0.035, gain: 0.07, type: 'square' }),
      price: t => { 음(t, { f: 2600, dur: 0.045, gain: 0.07, type: 'square' }); 음(t + 0.07, { f: 3100, dur: 0.07, gain: 0.07, type: 'square' }); },
      add:   t => { 잡음(t, { freq: 1500, q: 1.2, dur: 0.05, gain: 0.5 }); 종(t + 0.03, 2093, 0.12); },
      done:  t => { 잡음(t, { filter: 'lowpass', freq: 1200, dur: 0.12, gain: 0.45 }); 종(t + 0.1, 2637, 0.2); 종(t + 0.1, 3136, 0.12); },
      error: t => { 음(t, { f: 440, dur: 0.09, gain: 0.06, type: 'square' }); 음(t + 0.14, { f: 440, dur: 0.09, gain: 0.06, type: 'square' }); }
    }
  };
  const 떨림 = { tap: 6, plus: 6, minus: 6, price: 12, add: 18, done: [20, 40, 30], error: [30, 40, 30] };

  function play(이름, 세트이름){
    if (!켜짐) return;
    const s = 소리[세트이름 || 세트] || 소리.C, fn = s[이름];
    if (!fn) return;
    if (!준비()) return;
    const t = ctx.currentTime, k = (세트이름 || 세트) + 이름;
    if (마지막[k] && t - 마지막[k] < (간격[이름] || 0.03)) return; // 너무 빨리 겹치면 하나만
    마지막[k] = t;
    try { fn(t + 0.005); } catch (e) {}
    if (진동 && navigator.vibrate) { try { navigator.vibrate(떨림[이름]); } catch (e) {} }
  }

  window.sfx = {
    play,
    on(v){ if (v === undefined) return 켜짐; 켜짐 = !!v; 저장(); if (켜짐) 준비(); },
    volume(v){ if (v === undefined) return 크기; 크기 = v; if (out) out.gain.setTargetAtTime(v, ctx.currentTime, 0.02); 저장(); },
    set(v){ if (v === undefined) return 세트; if (소리[v]) { 세트 = v; 저장(); } },
    buzz(v){ if (v === undefined) return 진동; 진동 = !!v; 저장(); },
    canBuzz: !!navigator.vibrate
  };
})();
