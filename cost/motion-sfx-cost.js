/* 원가계산기 움직임 B 착착 + 효과음 C 계산기 (전무님 요청 2026-12-21: "모션, 효과음 잘 됐으니깐 원가계산기에도 적용해줘")
   방사몰계산기와 같은 움직임·소리를 원가계산기 화면에 맞춰 붙입니다. 원가계산기 본문 코드는 고치지 않습니다.
   넣는 법: cost/index.html 맨 끝 </body> 바로 앞에
     <link rel="stylesheet" href="motion-cost.css?v=1"><script src="../sfx.js"></script><script src="motion-sfx-cost.js?v=2"></script>
   - 금액 숫자: 바뀐 자릿수만 계산기 숫자판처럼 돌아감 (0.16초, 끝나면 원래 글자로 되돌림)
   - 계산 완료 도장: 매입 단가가 처음 나온 순간 1.5초
   - 담기: 담은 치수 목록이 늘면 아래 막대가 한 번 튀고 "착" 소리
   - 소리 (방사몰계산기와 같게): 모든 단추 누름·글자 치기 삑(12/23), 수량 +/−, 금액 나옴·바뀜, 담기, 견적서 완성, 오류. 머리글에 소리 켜기/끄기 단추 */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const 끔 = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const 소리 = n => { try{ if(window.sfx) window.sfx.play(n); }catch(e){} };
  if(window.sfx) window.sfx.set('C');
  const 숫자 = t => +(String(t).replace(/[^0-9]/g, '') || 0);

  // ── 숫자판 ──
  const 칸 = 1.7, 창 = 1.1, 띄움 = (칸 - 창) / 2;
  const 위치 = d => -(d * 칸 + 띄움);
  const 폭기억 = new Map();
  function 폭(el){
    const cs = getComputedStyle(el), key = cs.font + cs.letterSpacing;
    if(폭기억.has(key)) return 폭기억.get(key);
    const m = document.createElement('span');
    m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit';
    el.appendChild(m);
    const w = {};
    for(let d = 0; d < 10; d++){ m.textContent = String(d).repeat(10); w[d] = m.getBoundingClientRect().width / 10; }
    m.remove(); 폭기억.set(key, w); return w;
  }
  const 도는중 = new Set();
  function 되돌림(el){
    도는중.delete(el);
    if(el.isConnected && el.querySelector('.mb-col')){ el.textContent = el.dataset.mbS; el.removeAttribute('aria-label'); delete el.dataset.mbS; }
  }
  function roll(el, from, to){
    const s = el.textContent;
    if(!/[0-9]/.test(s) || from === to || !from || !to || 끔() || 숫자(s) !== to) return;
    if(el.offsetParent === null) return;   // 안 보이는 칸은 그냥 둠
    const nd = String(to), od = String(from).padStart(nd.length, '0').slice(-nd.length);
    const w = 폭(el), cs = getComputedStyle(el);
    const 글자 = `font-size:${cs.fontSize};font-weight:${cs.fontWeight};color:${cs.color};letter-spacing:${cs.letterSpacing}`;
    let i = 0;
    el.setAttribute('aria-label', s); el.dataset.mbS = s;
    el.innerHTML = [...s].map(ch => {
      if(!/[0-9]/.test(ch)) return `<span class="mb-ch" aria-hidden="true" style="${글자}">${ch === '<' ? '&lt;' : ch === '&' ? '&amp;' : ch}</span>`;
      const f = +od[i++];
      return `<span class="mb-col" aria-hidden="true" style="${글자};width:${w[ch].toFixed(2)}px"><span class="mb-reel" data-to="${ch}" style="${글자};transform:translateY(${위치(f)}em)">${'0123456789'.split('').map(d => `<i>${d}</i>`).join('')}</span></span>`;
    }).join('');
    const rs = el.querySelectorAll('.mb-reel');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      rs.forEach((r, k) => { r.style.transitionDelay = ((rs.length - 1 - k) * 12) + 'ms'; r.style.transform = `translateY(${위치(+r.dataset.to)}em)`; });
    }));
    도는중.add(el);
    if(rs.length) rs[0].addEventListener('transitionend', () => 되돌림(el), {once:true});
    setTimeout(() => 되돌림(el), 160 + rs.length * 12 + 40);
  }

  // 금액 칸들: 원가계산기 본문이 글자를 바꾸면 그 자리에서 숫자판으로 돌림
  const 금액칸 = ['sCost', 'sTotal', 'sQtyAmt', 'mbCost', 'pSell', 'pTotal', 'pProfit', 'pQtyAmt'].map($).filter(Boolean);
  const 마지막 = new Map();
  let 금액대기 = null, 들은금액 = null;
  금액칸.forEach(el => {
    마지막.set(el, 숫자(el.textContent));
    new MutationObserver(() => {
      if(el.querySelector('.mb-col')) return;          // 숫자판을 그리는 중 (내가 바꾼 것)
      const n = 숫자(el.textContent), old = 마지막.get(el);
      if(n === old) return;
      roll(el, old, n);
      마지막.set(el, n);
      if(el.id === 'sCost' && n){ clearTimeout(금액대기); 금액대기 = setTimeout(() => { if(n !== 들은금액){ 들은금액 = n; 소리('price'); } }, 80); }
    }).observe(el, {childList:true, characterData:true, subtree:true});
  });

  // ── 계산 완료 도장: 매입 단가 칸(#sOk)이 숨김에서 보이게 된 순간 ──
  const ok = $('sOk'), 큰줄 = ok && ok.querySelector('.big');
  if(ok && 큰줄){
    let 숨김 = ok.hidden;
    new MutationObserver(() => {
      if(숨김 && !ok.hidden){
        큰줄.querySelectorAll('.mb-stamp').forEach(t => t.remove());
        const t = document.createElement('span'); t.className = 'mb-stamp'; t.textContent = '계산 완료';
        const 견적 = $('qOpen'); 견적 && 견적.parentNode === 큰줄 ? 큰줄.insertBefore(t, 견적) : 큰줄.appendChild(t);
        setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 200); }, 1500);
      }
      if(ok.hidden) 들은금액 = null;
      숨김 = ok.hidden;
    }).observe(ok, {attributes:true, attributeFilter:['hidden']});
  }

  // ── 담기: 담은 치수 목록이 늘면 아래 막대가 튀고 소리 ──
  const 목록 = $('slItems'), 막대 = $('mbar');
  if(목록){
    let 개수 = 목록.querySelectorAll(':scope > li').length;
    new MutationObserver(() => {
      const c = 목록.querySelectorAll(':scope > li').length;
      if(c > 개수){
        소리('add');
        if(막대 && !끔()){ 막대.classList.remove('mb-tick'); void 막대.offsetWidth; 막대.classList.add('mb-tick'); }
      }
      개수 = c;
    }).observe(목록, {childList:true});
  }

  // ── 누르는 소리 ──
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a,summary,label,input[type=checkbox],input[type=radio],input[type=file]');
    if(!b || b.disabled || b.id === 'sfx-mute') return;   // 소리 단추는 스스로 소리를 냄
    if(b.tagName === 'LABEL' && !b.querySelector('input[type=checkbox],input[type=radio],input[type=file]')) return;
    if(b.id === 'qPlus') 소리('plus');
    else if(b.id === 'qMinus') 소리('minus');
    else 소리('tap');
  }, true);

  // 모든 단추·링크·체크·고르기, 글자 치기 (12/23 전무님): 칠 때 '삑', 지울 때 낮은 '삑'. 사람이 직접 친 것만 (화면이 스스로 채우는 칸은 조용히)
  document.addEventListener('input', e => {
    const t = e.target; if (!e.isTrusted || !t.matches || !t.matches('input,textarea') || /^(checkbox|radio|file|range)$/.test(t.type)) return;
    소리(/^delete/.test(e.inputType || '') ? 'minus' : 'plus');
  }, true);
  document.addEventListener('change', e => { if (e.isTrusted && e.target.matches && e.target.matches('select')) 소리('tap'); }, true);

  // ── 견적서 완성 → done, 오류 → error ──
  function 보이면(id, n){
    const el = $(id); if(!el) return;
    let 숨김 = el.hidden;
    new MutationObserver(() => { if(숨김 && !el.hidden) 소리(n); 숨김 = el.hidden; }).observe(el, {attributes:true, attributeFilter:['hidden']});
  }
  보이면('qOut', 'done'); 보이면('qErr', 'error'); 보이면('loadErr', 'error');

  // ── 소리 켜기/끄기 단추 (머리글 오른쪽, 새로고침 단추 앞) ──
  const 자리 = document.querySelector('header .head-right');
  if(window.sfx && 자리){
    const 단추 = document.createElement('button');
    단추.type = 'button'; 단추.id = 'sfx-mute'; 단추.className = 'icon-btn';
    const 켬 = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
    const 끔글 = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const 표시 = () => { const on = window.sfx.on(); 단추.innerHTML = on ? 켬 : 끔글; 단추.setAttribute('aria-pressed', String(on)); 단추.setAttribute('aria-label', on ? '효과음 끄기' : '효과음 켜기'); 단추.title = on ? '효과음 끄기' : '효과음 켜기'; };
    단추.onclick = () => { window.sfx.on(!window.sfx.on()); 표시(); 소리('tap'); };
    표시(); 자리.insertBefore(단추, 자리.firstChild);
  }
})();
