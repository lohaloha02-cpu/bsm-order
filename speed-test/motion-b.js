/* 방사몰계산기 움직임 시안 B "착착" (전무님 선택 2026-12-20)
   계산기 본문 코드는 고치지 않고, 화면이 다시 그려진 직후에 움직임만 얹습니다.
   넣는 법: index.html 맨 끝 </body> 바로 앞에
     <link rel="stylesheet" href="motion-b.css"><script src="motion-b.js"></script>
   - 금액 숫자: 바뀐 자릿수만 계산기 숫자판처럼 돌아감 (0.18초, 끝나면 원래 글자로 되돌림)
     자리: 치수 아래 금액 상자, 아래 막대, 오른쪽 금액 상자
   - 계산 완료 도장: 옵션까지 다 골라 '주문 목록에 담기'가 처음 나온 순간 1.5초
   - 빠진 옵션: '옵션 고르고 담기'를 누르면 그 옵션 이름이 주황색, 살짝 흔들림
   - 주문 목록에 담김: 아래 막대가 '착' 한 번 튐
   효과음 연결용: 순간마다 document에 'bsm:cue' 이벤트 (이름: option, price, done, missing, add) */
(function(){
  const $ = id => document.getElementById(id);
  const sum = $('summary'), bar = $('bar'), dim = $('dim-price'), cart = $('cart');
  if(!sum || !bar) return;
  const 끔 = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cue = name => { try{ document.dispatchEvent(new CustomEvent('bsm:cue', {detail:{name}})); }catch(e){} };
  const 숫자 = t => +(String(t).replace(/[^0-9]/g, '') || 0);

  // 숫자 글자 폭 재기 (글꼴·크기별로 한 번)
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

  // 숫자판 한 칸 간격(1.7em)을 보이는 창(1.1em)보다 넓게 잡아 위아래 숫자가 비치지 않게 함
  const 칸 = 1.7, 창 = 1.1, 띄움 = (칸 - 창) / 2;
  const 위치 = d => -(d * 칸 + 띄움);
  // 돌고 있는 금액들: 끝나면(또는 다음 금액이 오면) 꼭 원래 글자로 되돌림
  const 도는중 = new Set();
  function 되돌림(el){
    도는중.delete(el);
    if(el.isConnected && el.querySelector('.mb-col')){ el.textContent = el.dataset.mbS || el.getAttribute('aria-label') || el.textContent; el.removeAttribute('aria-label'); delete el.dataset.mbS; }
  }

  // 바뀐 자릿수만 오른쪽부터 돌아감. 끝나면 원래 글자로 되돌림
  function roll(el, from, to){
    도는중.forEach(되돌림);
    const s = el.textContent;
    if(!/[0-9]/.test(s) || from === to || 끔()) return;
    const nd = String(to), od = String(from).padStart(nd.length, '0').slice(-nd.length);
    if(숫자(s) !== to) return;
    const w = 폭(el), cs = getComputedStyle(el);
    // 글자 크기·색을 금액 칸에서 그대로 가져와 칸마다 직접 붙임 (다른 규칙이 작게·흐리게 바꾸지 못하게)
    const 글자 = `font-size:${cs.fontSize};font-weight:${cs.fontWeight};color:${cs.color};letter-spacing:${cs.letterSpacing}`;
    let i = 0;
    el.setAttribute('aria-label', s); el.dataset.mbS = s;
    el.innerHTML = [...s].map(ch => {
      if(!/[0-9]/.test(ch)) return `<span class="mb-ch" aria-hidden="true" style="${글자}">${ch}</span>`;
      const f = +od[i++];
      return `<span class="mb-col" aria-hidden="true" style="${글자};width:${w[ch].toFixed(2)}px"><span class="mb-reel" data-to="${ch}" style="${글자};transform:translateY(${위치(f)}em)">${'0123456789'.split('').map(d => `<i>${d}</i>`).join('')}</span></span>`;
    }).join('');
    const rs = el.querySelectorAll('.mb-reel');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      rs.forEach((r, k) => { r.style.transitionDelay = ((rs.length - 1 - k) * 12) + 'ms'; r.style.transform = `translateY(${위치(+r.dataset.to)}em)`; });
    }));
    도는중.add(el);
    const 끝 = 180 + rs.length * 12 + 40;
    if(rs.length) rs[0].addEventListener('transitionend', () => 되돌림(el), {once:true});
    setTimeout(() => 되돌림(el), 끝);
  }

  // 금액 자리 셋: 자리마다 마지막으로 보인 금액을 기억 (계산 중에도 예전 금액이 남아 있어 이어짐)
  const 자리 = [[dim, '.v'], [bar, '.amt'], [sum, '.price-row.total strong']].filter(x => x[0]);
  const 마지막 = new Map();
  let 가격cue = 0;
  자리.forEach(([box, sel]) => new MutationObserver(() => {
    const el = box.querySelector(sel); if(!el) return;
    const n = 숫자(el.textContent), old = 마지막.get(box);
    if(old != null && old !== n){ roll(el, old, n); if(Date.now() - 가격cue > 50){ 가격cue = Date.now(); cue('price'); } }
    마지막.set(box, n);
  }).observe(box, {childList:true}));

  // "계산 완료" 도장: 담기 단추가 처음 나온 순간 1.5초. 그사이 다시 그려지면 움직임 없이 다시 붙임
  let 준비 = false, 도장까지 = 0, 도장타이머 = null;
  function 도장(움직임){
    [[sum.querySelector('.price-row.total'), ''], [bar.querySelector('.top .lbl'), ' inl']].forEach(([row, cls]) => {
      if(!row || row.querySelector('.mb-stamp')) return;
      const t = document.createElement('span'); t.className = 'mb-stamp' + cls + (움직임 ? '' : ' still'); t.textContent = '계산 완료';
      row.appendChild(t);
    });
  }
  function 도장치우기(){ document.querySelectorAll('.mb-stamp').forEach(t => { t.classList.add('out'); setTimeout(() => t.remove(), 200); }); }
  const 도장보기 = new MutationObserver(() => {
    const 지금 = !!(sum.querySelector('[data-act="add"]') || bar.querySelector('[data-act="add"]'));
    if(지금 && !준비){ 도장까지 = Date.now() + 1500; 도장(true); cue('done'); clearTimeout(도장타이머); 도장타이머 = setTimeout(도장치우기, 1500); }
    else if(지금 && Date.now() < 도장까지) 도장(false);
    // 계산 중(예전 금액이 흐리게 남은 화면)은 상태가 바뀐 걸로 보지 않음
    if(!sum.querySelector('.loading')) 준비 = 지금;
  });
  도장보기.observe(sum, {childList:true}); 도장보기.observe(bar, {childList:true});

  function 막대튐(){ if(끔()) return; bar.classList.remove('mb-tick'); void bar.offsetWidth; bar.classList.add('mb-tick'); }

  // 주문 목록에 담김: 목록 개수가 늘면 아래 막대가 "착" 튐
  if(cart){
    let 개수 = cart.children.length;
    new MutationObserver(() => {
      const c = cart.querySelectorAll(':scope > li').length;
      if(c > 개수){ 막대튐(); cue('add'); }
      개수 = c;
    }).observe(cart, {childList:true});
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if(!b) return;
    if(b.classList.contains('chip')) cue('option');
    if(b.dataset.act === 'goopt'){
      // 빠진 옵션: 이름이 주황색으로 바뀌고 살짝 흔들림
      setTimeout(() => {
        const 이름 = typeof window.안고른옵션 === 'function' ? window.안고른옵션()[0] : null;
        const grp = 이름 ? [...document.querySelectorAll('#opts [role=group]')].find(x => x.getAttribute('aria-label') === 이름) : null;
        const g = grp ? grp.closest('.opt') : [...document.querySelectorAll('#opts .opt')].find(o => o.querySelector('[role=group]') && !o.querySelector('[aria-pressed=true]'));
        if(!g) return;
        cue('missing');
        if(끔()) return;
        g.classList.remove('mb-miss'); void g.offsetWidth; g.classList.add('mb-miss');
        setTimeout(() => g.classList.remove('mb-miss'), 1200);
      }, 0);
    }
  }, true);
})();
