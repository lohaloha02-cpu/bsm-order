/* 방사몰계산기 효과음 연결 (C 계산기, 전무님 선택 2026-12-21. 12/20 B 뿅에서 바꿈)
   계산기 본문 코드는 고치지 않고, 금액 신호('bsm:price')와 화면 변화를 듣고 소리를 냅니다.
   넣는 법: index.html 맨 끝 </body> 바로 앞에 (움직임 파일과 순서 상관없음)
     <script src="sfx.js"></script><script src="sfx-hooks.js"></script>
   소리를 내는 순간
     모든 단추·링크 누름 → tap   글자 치기 → plus, 지우기 → minus   수량 +/− → plus/minus   금액 나옴·바뀜 → price
     주문 목록 담기 → add    주문 보내기 완료·견적서 완성 → done
     빠진 옵션·주문 오류 → error
   화면 맨 위 오른쪽에 소리 켜기/끄기 단추를 붙입니다(다음에 열어도 기억). */
(function(){
  if (!window.sfx) return;
  window.sfx.set('C'); // 계산기에서는 C 계산기 한 가지만 씀 (전에 저장된 세트가 있어도)
  const $ = id => document.getElementById(id);
  const 소리 = n => window.sfx.play(n);

  // 1) 금액 신호 (계산기 본문이 보내는 'bsm:price')
  //    금액이 새로 나오거나 바뀌면 "띠링" 한 번. 치는 도중 여러 번 바뀌면 마지막 한 번만 (0.08초 안에 다시 바뀌면 앞의 것은 취소)
  let 금액대기 = null, 들은금액 = null, 신호있음 = false;
  document.addEventListener('bsm:price', e => {
    신호있음 = true;
    const d = e.detail || {};
    clearTimeout(금액대기);
    if (d.state === 'done' && d.amount != null && d.amount !== 들은금액) {
      const 금액 = d.amount;
      금액대기 = setTimeout(() => { 들은금액 = 금액; 소리('price'); }, 80);
    } else if (d.state === 'fail') {
      들은금액 = null; 소리('error');
    } else if (d.state === 'need' || d.state === 'idle') {
      들은금액 = null;
    }
  });

  // 1-2) 금액 신호가 없는 판(12/18 계산기)에서는 금액 칸(#dim-price)을 직접 봄
  const 금액칸 = $('dim-price');
  if (금액칸) {
    let 전모양 = 금액칸.className;
    new MutationObserver(() => {
      if (신호있음) return;
      const 모양 = 금액칸.className;
      if (모양 === 'dim-price') {
        const v = 금액칸.querySelector('.v'), 금액 = v ? +(v.textContent.replace(/[^0-9]/g, '') || 0) : 0;
        clearTimeout(금액대기);
        if (금액 && 금액 !== 들은금액) 금액대기 = setTimeout(() => { 들은금액 = 금액; 소리('price'); }, 80);
      } else if (/bad/.test(모양)) {
        clearTimeout(금액대기); 들은금액 = null; if (!/bad/.test(전모양)) 소리('error');
      } else if (/wait/.test(모양)) {
        clearTimeout(금액대기); if (!/계산 중/.test(금액칸.textContent)) 들은금액 = null;
      }
      전모양 = 모양;
    }).observe(금액칸, { childList: true, attributes: true, attributeFilter: ['class'] });
  }

  // 2) 움직임 파일(motion-b.js)의 신호 중 "빠진 옵션"만 씀 (나머지는 아래에서 직접 들음)
  let 빠짐들음 = 0;
  document.addEventListener('bsm:cue', e => { if (e.detail && e.detail.name === 'missing') { 빠짐들음 = Date.now(); 소리('error'); } });

  // 3) 누르는 순간: 모든 단추·링크 (12/23), 수량 +/−, 빠진 옵션 단추(움직임 파일이 없을 때)
  document.addEventListener('click', e => {
    const b = e.target.closest('button,a,summary,label,td.cell,input[type=checkbox],input[type=radio],input[type=file]');
    if (!b || b.disabled || b.id === 'sfx-mute') return;   // 소리 단추는 스스로 소리를 냄
    if (b.tagName === 'LABEL' && !b.querySelector('input[type=checkbox],input[type=radio],input[type=file]')) return;   // 글 칸 이름을 누른 것은 조용히
    if (b.id === 'qplus' || (b.dataset.d && +b.dataset.d > 0)) 소리('plus');
    else if (b.id === 'qminus' || (b.dataset.d && +b.dataset.d < 0)) 소리('minus');
    else if (b.dataset.act === 'goopt') setTimeout(() => { if (Date.now() - 빠짐들음 > 300) 소리('error'); }, 60);
    else 소리('tap');
  }, true);

  // 모든 단추·링크·체크·고르기, 글자 치기 (12/23 전무님): 칠 때 '삑', 지울 때 낮은 '삑'. 사람이 직접 친 것만 (화면이 스스로 채우는 칸은 조용히)
  document.addEventListener('input', e => {
    const t = e.target; if (!e.isTrusted || !t.matches || !t.matches('input,textarea') || /^(checkbox|radio|file|range)$/.test(t.type)) return;
    소리(/^delete/.test(e.inputType || '') ? 'minus' : 'plus');
  }, true);
  document.addEventListener('change', e => { if (e.isTrusted && e.target.matches && e.target.matches('select')) 소리('tap'); }, true);

  // 4) 주문 목록에 담김: 목록 개수가 늘 때
  const 목록 = $('cart');
  if (목록) {
    let 개수 = 목록.querySelectorAll(':scope > li').length;
    new MutationObserver(() => { const c = 목록.querySelectorAll(':scope > li').length; if (c > 개수) 소리('add'); 개수 = c; })
      .observe(목록, { childList: true });
  }

  // 5) 주문 보내기 완료, 견적서 완성: 숨겨져 있던 칸이 보일 때
  function 보이면(id, n){
    const el = $(id); if (!el) return;
    let 숨김 = el.hidden;
    new MutationObserver(() => { if (숨김 && !el.hidden) 소리(n); 숨김 = el.hidden; })
      .observe(el, { attributes: true, attributeFilter: ['hidden'] });
  }
  보이면('sec-done', 'done');
  보이면('qOut', 'done');

  // 6) 주문·가입 오류 글자가 새로 뜰 때
  ['ship-err', 'mem-err', 'pin-err'].forEach(id => {
    const el = $(id); if (!el) return;
    let 전 = el.textContent.trim();
    new MutationObserver(() => { const 지금 = el.textContent.trim(); if (지금 && 지금 !== 전 && !el.hidden) 소리('error'); 전 = 지금; })
      .observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  });

  // 7) 소리 켜기/끄기 단추 (머리글 오른쪽)
  const 머리 = document.querySelector('header'); if (!머리) return;
  const st = document.createElement('style');
  st.textContent = '#sfx-mute{margin-left:auto;flex:none;width:40px;height:40px;border-radius:999px;border:1px solid #E3E3E3;background:#F7F7F7;color:#111;display:grid;place-items:center;cursor:pointer;padding:0}' +
    'header h1:not(:empty) ~ #sfx-mute{margin-left:8px}#sfx-mute[aria-pressed=false]{background:#0C0C0C;color:#fff;border-color:#0C0C0C}' +
    '#sfx-mute:focus-visible{outline:3px solid #FC5230;outline-offset:2px}';
  document.head.appendChild(st);
  const 단추 = document.createElement('button');
  단추.type = 'button'; 단추.id = 'sfx-mute';
  const 켬 = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  const 끔 = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function 표시(){ const on = window.sfx.on(); 단추.innerHTML = on ? 켬 : 끔; 단추.setAttribute('aria-pressed', String(on)); 단추.setAttribute('aria-label', on ? '효과음 끄기' : '효과음 켜기'); }
  단추.onclick = () => { window.sfx.on(!window.sfx.on()); 표시(); 소리('tap'); };
  표시(); 머리.appendChild(단추);
})();
