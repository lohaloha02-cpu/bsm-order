// ── 방사몰계산기: 통계 (12/23 전무님) ──
// 매출 = 내 고객에게 결제받은 금액. '결제 받음'으로 직접 표시한 것만 셈. 이 휴대폰에만 저장하고 방사몰로 보내지 않음.
// 매입 = 방사몰계산기로 방사몰에 보낸 주문의 입금액 (접수 창구 '내주문', 취소 뺌).
(function(){
  const 쉼 = n => Number(n || 0).toLocaleString('ko-KR');
  const 원 = n => (n < 0 ? '−' : '') + 쉼(Math.abs(n)) + '원';
  const 숫 = v => Number(String(v == null ? '' : v).replace(/[^\d]/g, '')) || 0;
  const 두 = n => ('0' + n).slice(-2);
  const 오늘 = () => { const t = new Date(); return t.getFullYear() + '-' + 두(t.getMonth() + 1) + '-' + 두(t.getDate()); };
  const 주문칸 = () => 'orders_' + 열쇠.slice(0, 12);
  const 소리 = n => { try{ window.sfx && window.sfx.play(n); }catch(e){} };
  const 매출들 = () => { const a = 보관.get('sales'); return Array.isArray(a) ? a : []; };
  // 돈 기록이라 저장이 안 됐으면 꼭 알림 (보관.set 은 조용히 넘어감)
  function 매출저장(a){
    try{ localStorage.setItem('bsm_sales', JSON.stringify(a)); return true; }
    catch(e){ 토스트('휴대폰에 저장할 공간이 부족해서 기록하지 못했어요'); return false; }
  }
  const 받은돈 = 번호 => 매출들().filter(x => x.견적 === 번호).reduce((a, x) => a + x.금액, 0);

  // ── 결제 받음 넣기 ──
  let 넣는견적 = null;
  function 열기(r){
    넣는견적 = r || null;
    const 받음 = r ? 받은돈(r.번호) : 0, 남음 = r ? Math.max(0, r.합계 - 받음) : 0;
    $('pInfo').textContent = r ? r.고객 + ' 님 견적 ' + 원(r.합계) + (받음 ? ' · 지금까지 받은 금액 ' + 원(받음) : '') : '견적서 없이 받은 금액도 넣을 수 있어요.';
    $('pNameBox').hidden = !!r; $('pName').value = '';
    $('pAmt').value = 남음 ? 쉼(남음) : ''; $('pDate').value = 오늘(); $('pDate').max = 오늘();
    $('pErr').hidden = true; $('pWrap').hidden = false;
    if(!r) setTimeout(() => $('pName').focus(), 60);
  }
  function 닫기(){ $('pWrap').hidden = true; }
  $('pClose').onclick = 닫기;
  $('pWrap').addEventListener('click', e => { if(e.target === $('pWrap')) 닫기(); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('pWrap').hidden) 닫기(); });
  $('pAmt').addEventListener('input', () => { const n = 숫($('pAmt').value); $('pAmt').value = n ? 쉼(n) : ''; });
  $('pSave').onclick = () => {
    const 금액 = 숫($('pAmt').value), 날짜 = $('pDate').value;
    const 오류 = !금액 ? '받은 금액을 넣어 주세요.' : !/^\d{4}-\d{2}-\d{2}$/.test(날짜) ? '받은 날짜를 골라 주세요.' : 날짜 > 오늘() ? '받은 날짜가 오늘보다 뒤예요.' : '';
    if(오류){ $('pErr').textContent = 오류; $('pErr').hidden = false; 소리('error'); return; }
    const a = 매출들();
    a.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), 견적: 넣는견적 ? 넣는견적.번호 : '', 고객: 넣는견적 ? 넣는견적.고객 : $('pName').value.trim(), 날짜, 금액 });
    if(!매출저장(a)) return;
    닫기(); 소리('add'); 토스트('매출에 넣었어요. 통계에서 볼 수 있어요');
    if(넣는견적) window.견적기록그리기(); else { 때맞추기(날짜); }
    if(!$('v-stats').hidden) 그리기();
  };

  // ── 매입: 접수 창구에서 받아 휴대폰에 둔 것과 합침 (창구가 최근 것만 줘도 전에 받은 것은 남음) ──
  let 주문상태 = '';
  function 주문들(){ const a = 보관.get(주문칸()); return Array.isArray(a) ? a : []; }
  async function 주문받기(){
    주문상태 = '불러오는중'; 그리기();
    try{
      const r = await 접수({요청:'내주문', 전체:true});
      if(!r || r.상태 !== 'ok') 주문상태 = (r && 접수문구[r.상태]) || '방사몰 주문을 불러오지 못했어요.';
      else{
        const 새 = r.목록.map(o => { const m = String(o.시각).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
          return { 번호: o.접수번호, 날짜: m ? m[1] + '-' + 두(+m[2]) + '-' + 두(+m[3]) : '', 상태: o.상태 || '접수', 금액: 숫(o.입금액) || 숫(o.합계), 품목: String(o.품목 || '').slice(0, 120) }; }).filter(o => o.날짜);
        const 있음 = new Set(새.map(o => o.번호));
        보관.set(주문칸(), 새.concat(r.전체 ? [] : 주문들().filter(o => !있음.has(o.번호))));
        주문상태 = !r.전체 && r.목록.length >= 30 ? '방사몰 주문은 최근 30건과 이 휴대폰에서 전에 본 주문만 들어 있어요.' : '';
      }
    }catch(e){ 주문상태 = '연결이 끊겨 전에 받아 둔 주문만 보여요.'; }
    그리기();
  }

  // ── 화면 ──
  let 단위 = '월', 해 = 0, 달 = 0;
  function 때맞추기(날짜){ 해 = +날짜.slice(0, 4); 달 = +날짜.slice(5, 7); }
  const 앞글 = () => 단위 === '년' ? String(해) : 해 + '-' + 두(달);
  function 옮기기(n){
    if(단위 === '년') 해 += n; else { const d = new Date(해, 달 - 1 + n, 1); 해 = d.getFullYear(); 달 = d.getMonth() + 1; }
    그리기();
  }
  const 짧게 = n => n >= 1e8 ? (n / 1e8).toFixed(1).replace(/\.0$/, '') + '억' : n >= 1e4 ? 쉼(Math.round(n / 1e4)) + '만' : 쉼(n);
  function 그리기(){
    if(!해) 때맞추기(오늘());
    const 이번 = 오늘().slice(0, 단위 === '년' ? 4 : 7), 앞 = 앞글();
    const 매출 = 매출들(), 매입 = 주문들().filter(o => !/취소/.test(o.상태));
    const 고름 = a => a.filter(x => x.날짜.indexOf(앞) === 0).sort((p, q) => p.날짜 < q.날짜 ? 1 : -1);
    const 합 = a => a.reduce((s, x) => s + x.금액, 0);
    const 산 = 고름(매입), 판 = 고름(매출), 판합 = 합(판), 산합 = 합(산), 첫받기 = 주문상태 === '불러오는중' && !매입.length;
    document.querySelectorAll('#tUnit button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.u === 단위)));
    $('tWhen').textContent = 단위 === '년' ? 해 + '년' : 해 + '년 ' + 달 + '월';
    $('tNext').disabled = 앞 >= 이번;
    $('tSell').textContent = 원(판합); $('tSellN').textContent = '결제 ' + 판.length + '건';
    $('tBuy').textContent = 첫받기 ? '불러오는 중…' : 원(산합); $('tBuyN').textContent = 첫받기 ? '' : '주문 ' + 산.length + '건';
    $('tLeft').textContent = 첫받기 ? '…' : 원(판합 - 산합);
    $('tMsg').textContent = 주문상태 === '불러오는중' ? '' : 주문상태; $('tMsg').hidden = !$('tMsg').textContent;

    // 막대: 월 = 고른 달까지 6개월, 년 = 그 해 1~12월. 막대를 누르면 그 달로
    const 달들 = [];
    if(단위 === '년') for(let m = 1; m <= 12; m++) 달들.push([해, m]);
    else for(let i = 5; i >= 0; i--){ const d = new Date(해, 달 - 1 - i, 1); 달들.push([d.getFullYear(), d.getMonth() + 1]); }
    const 값 = 달들.map(([y, m]) => { const k = y + '-' + 두(m), f = a => 합(a.filter(x => x.날짜.indexOf(k) === 0)); return { y, m, k, 판: f(매출), 산: f(매입) }; });
    const 큰 = Math.max(0, ...값.map(v => Math.max(v.판, v.산)));
    const 높 = n => n ? Math.max(2, Math.round(n / 큰 * 100)) : 0;
    $('tChart').hidden = !큰;
    $('tMax').textContent = 큰 ? '가장 높은 막대 ' + 짧게(큰) + '원' : '';
    $('tBars').innerHTML = 값.map(v => { const 글 = v.y + '년 ' + v.m + '월 매출 ' + 원(v.판) + ', 매입 ' + 원(v.산);
      return `<button type="button" data-k="${v.k}" title="${글}" aria-label="${글}"${단위 === '월' && v.k === 앞 ? ' aria-current="true"' : ''}><span class="col"><i class="s" style="height:${높(v.판)}%"></i><i class="b" style="height:${높(v.산)}%"></i></span><small>${v.m}${단위 === '년' ? '' : '월'}</small></button>`; }).join('');

    $('tSales').innerHTML = 판.length ? 판.map(x => `<li><span><b>${esc(x.고객 || '고객 이름 없음')}</b><small>${esc(x.날짜)}${x.견적 ? ' · 견적서' : ' · 직접 넣음'}</small></span><em>${쉼(x.금액)}원</em><button type="button" data-del="${esc(x.id)}" aria-label="${esc((x.고객 || '이름 없는') + ' 매출 지우기')}">지우기</button></li>`).join('')
      : '<li class="none">받은 결제가 아직 없어요.<br>견적 기록에서 "결제 받음"을 누르면 여기에 모여요.</li>';
    $('tOrders').innerHTML = 산.length ? 산.map(x => `<li><span><b>${esc(x.번호)}</b><small>${esc(x.날짜)} · ${esc(x.상태)}</small></span><em>${쉼(x.금액)}원</em></li>`).join('')
      : '<li class="none">' + (첫받기 ? '불러오는 중…' : '방사몰에 보낸 주문이 없어요.') + '</li>';
  }
  $('tUnit').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return;
    if(단위 === '년' && b.dataset.u === '월' && 앞글() === 오늘().slice(0, 4)) 때맞추기(오늘());
    단위 = b.dataset.u; if(단위 === '월' && 앞글() > 오늘().slice(0, 7)) 때맞추기(오늘()); 그리기(); });
  $('tPrev').onclick = () => 옮기기(-1); $('tNext').onclick = () => 옮기기(1);
  $('tBars').addEventListener('click', e => { const b = e.target.closest('button'); if(!b || b.dataset.k > 오늘().slice(0, 7)) return; 단위 = '월'; 때맞추기(b.dataset.k + '-01'); 소리('tap'); 그리기(); });
  $('tAdd').onclick = () => 열기(null);
  $('tSales').addEventListener('click', e => { const b = e.target.closest('button[data-del]'); if(!b) return;
    if(!b.dataset.ok){ b.dataset.ok = '1'; b.textContent = '정말 지우기'; setTimeout(() => { if(b.isConnected){ delete b.dataset.ok; b.textContent = '지우기'; } }, 4000); return; }   // 잘못 눌러 지우지 않게 두 번
    if(매출저장(매출들().filter(x => x.id !== b.dataset.del))){ 토스트('지웠어요'); 그리기(); } });

  window.통계 = { 보이기(){ 때맞추기(오늘()); 단위 = '월'; 주문받기(); }, 결제넣기: 열기, 받은돈 };
})();
