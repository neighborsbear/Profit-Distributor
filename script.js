'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=s=>{const n=Number(String(s).replace(/[^\d.]/g,''));return isFinite(n)?n:0};
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const kor=n=>{n=Math.round(n);if(!n)return '0';const e=Math.floor(n/1e8),m=Math.floor(n%1e8/1e4),r=n%1e4;return [e?e+'억':'',m?m+'만':'',r?r:''].filter(Boolean).join(' ')};
const R={floor:Math.floor,round:Math.round,ceil:Math.ceil};
const MN={tax:'타서버 경매장 (관세)',mm:'메소마켓 이동',same:'같은 서버'};
const NM='ABCDEFGH';

let st={total:'564,722,222',fee:3,round:'floor',sale:'594,444,444',saleFee:5,
  people:[{n:'A',w:50},{n:'B',w:50,m:'tax',f:3}]};
try{const s=JSON.parse(localStorage.getItem('mesoCalc3')||'null');if(s&&s.people)st=Object.assign(st,s)}catch(e){}
st.people.forEach(p=>{if(p.f!==3&&p.f!==5)p.f=st.fee===5?5:3});if(!st.basis)st.basis='real';
const save=()=>{try{localStorage.setItem('mesoCalc3',JSON.stringify(st))}catch(e){}};

st.saleFee=+st.saleFee===3?3:5;
['total','round','sale'].forEach(k=>{$(k).value=st[k]});
$('round').addEventListener('input',()=>{st.round=$('round').value;go()});
// 판매가격 ↔ 실수령액 연동 (판매 수수료는 버림)
const netOf=S=>S-Math.floor(S*st.saleFee/100);
const saleOf=N=>{const r=st.saleFee/100,b=Math.floor(N/(1-r));let best=null;
  for(let S=b-4;S<=b+4;S++){if(S<0)continue;const d=Math.abs(netOf(S)-N);if(!best||d<best.d)best={S,d}}return best};
function saleInfo(){const S=num(st.sale),fee=S-netOf(S);
  $('saleOut').innerHTML=S?`수수료 ${st.saleFee}% −<span class="num">${fmt(fee)}</span> · 보증금은 돌려받는 돈이라 빼고 계산해요.`:'판매가격이나 실수령액 중 하나만 넣으면 나머지가 자동으로 채워져요.'}
$('sale').addEventListener('input',()=>{st.sale=$('sale').value;const S=num(st.sale);st.total=$('total').value=S?fmt(netOf(S)):'';saleInfo();go()});
$('total').addEventListener('input',()=>{st.total=$('total').value;const N=num(st.total);if(N){const b=saleOf(N);st.sale=$('sale').value=fmt(b.S);saleInfo();if(b.d)$('saleOut').innerHTML+=` 이 금액이 딱 나오는 판매가격은 없어서 가장 가까운 값을 넣었어요.`}else{st.sale=$('sale').value='';saleInfo()}go()});
$('saleSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.saleFee=+b.dataset.v;segSync();const S=num(st.sale);if(S)st.total=$('total').value=fmt(netOf(S));saleInfo();go()});
document.querySelectorAll('input[inputmode=numeric]').forEach(el=>el.addEventListener('blur',()=>{const v=num(el.value);el.value=v?fmt(v):'';if(el.id in st)st[el.id]=el.value;save()}));

const MH={pool:'모든 비용을 나눠 내요. 모두 정한 비율대로 받아요.',
  fee:'수수료만 나눠 내요. 관세·메소마켓 손실은 그 방법을 고른 사람만 내요.',
  tax:'관세만 고른 사람이 내요. 수수료·메소마켓 손실은 나눠 내요.'};
if(!MH[st.mode])st.mode='fee';
function segSync(){
  $('saleSeg').querySelectorAll('button').forEach(b=>{const on=+b.dataset.v===st.saleFee;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  $('basisSeg').querySelectorAll('button').forEach(b=>{const on=b.dataset.v===st.basis;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  $('basisHint').textContent=st.basis==='b3'?'5%인 사람은 추가 2%를 혼자 내요.':'각자 실제 수수료를 나눠 내요.';
  $('modeSeg').querySelectorAll('button').forEach(b=>{const on=b.dataset.v===st.mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
  $('modeHint').textContent=MH[st.mode];
}
$('basisSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.basis=b.dataset.v;segSync();go()});
$('modeSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.mode=b.dataset.v;segSync();go()});

function drawPeople(){
  $('ppl').innerHTML=st.people.map((p,i)=>`<div class="pr" data-i="${i}">
    <input aria-label="이름 ${i+1}" data-k="n" value="${esc(p.n)}">
    <div class="pct"><input aria-label="${esc(p.n)} 비율" data-k="w" inputmode="decimal" value="${esc(p.w)}"><span>%</span></div>
    ${i===0?'<div class="own m">메소 보유 · 남는 돈을 가져요</div>':`<select class="m" aria-label="${esc(p.n)} 받는 방법" data-k="m">${Object.entries(MN).map(([v,t])=>`<option value="${v}"${p.m===v?' selected':''}>${t}</option>`).join('')}</select><select class="fs" aria-label="${esc(p.n)} 경매장 수수료" data-k="f"><option value="3"${p.f===3?' selected':''}>수수료 3%</option><option value="5"${p.f===5?' selected':''}>수수료 5%</option></select>`}
    ${i===0?'':`<button type="button" class="x" data-del="${i}" aria-label="${esc(p.n)} 빼기">×</button>`}
  </div>`).join('');
  $('add').disabled=st.people.length>=6;
}
$('ppl').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;const i=+e.target.closest('.pr').dataset.i;st.people[i][k]=k==='f'?+e.target.value:e.target.value;go()});
$('ppl').addEventListener('click',e=>{const d=e.target.dataset.del;if(d==null)return;st.people.splice(+d,1);drawPeople();go()});
$('add').addEventListener('click',()=>{if(st.people.length>=6)return;const used=st.people.map(p=>p.n);const n=[...NM].find(c=>!used.includes(c))||'?';st.people.push({n,w:0,m:'tax',f:3});drawPeople();go()});
$('even').addEventListener('click',()=>{const k=st.people.length;st.people.forEach(p=>p.w=+(100/k).toFixed(2));drawPeople();go()});

// 받는 사람 한 명: 등록가 P → 보유자가 내는 돈, 최종 수령
function sim(P,m,f,t,mm,rd){ // f = 이 사람의 수수료율
  const fee=R[rd](P*f),got=P-fee,tax=m==='tax'?R[rd](P*t):0,loss=m==='mm'?R[rd](got*mm):0;
  return {P,fee,tax,loss,pay:P+tax,fin:got-loss};
}
function go(){
  save();
  const T=num(st.total),t=0.1,mm=0.01,rd=st.round;
  $('totalKor').textContent=T?kor(T)+' 메소':'';
  const ws=st.people.map(p=>num(p.w)),W=ws.reduce((a,b)=>a+b,0);
  $('sumok').innerHTML=`비율 합 <b class="num${Math.abs(W-100)>0.05?' warn':''}">${+W.toFixed(2)}%</b>`;
  const out=$('prices');
  if(!T||!W||!ws[0]&&st.people.length<2){out.innerHTML='<p>총 메소와 비율을 입력하세요.</p>';$('share').innerHTML=$('tb').innerHTML=$('note').textContent='';return}
  const mode=st.mode;
  // 최종 금액이 목표에 가장 가까운 가격
  const forTarget=(tgt,m,f)=>{const r=(1-f)*(m==='mm'?1-mm:1),P0=tgt/r;let best=null;
    for(let P=Math.floor(P0)-6;P<=Math.ceil(P0)+6;P++){if(P<1)continue;const s=sim(P,m,f,t,mm,rd);s.d=Math.abs(s.fin-tgt);if(!best||s.d<best.d-1e-9||(Math.abs(s.d-best.d)<1e-9&&s.pay<best.pay))best=s}
    best.tgt=tgt;return best};
  // 주는 사람이 쓰는 돈이 예산 B를 넘지 않는 가장 높은 가격
  const forBudget=(B,m,f)=>{const P0=B/(m==='tax'?1+t:1);
    for(let P=Math.ceil(P0)+3;P>=Math.max(1,Math.floor(P0)-8);P--){const s=sim(P,m,f,t,mm,rd);if(s.pay<=B)return s}
    return sim(1,m,f,t,mm,rd)};
  // 같이 부담할 때 쓰는 받는 방법: base 모드에서는 관세를 메소마켓으로 보고 계산
  // 몫을 나눌 때 보는 기준: fee 모드는 관세·메소마켓 무시, tax 모드는 관세만 무시
  const em=p=>mode==='fee'||(mode==='tax'&&p.m==='tax')?'same':p.m;
  const ef=p=>st.basis==='b3'?0.03:p.f/100;
  const rc=st.people.map((p,i)=>{if(!i)return null;const m=em(p),f=ef(p);return {r:(1-f)*(m==='mm'?1-mm:1),c:m==='tax'?1+t:1}});
  const S=T/(ws[0]/W+st.people.reduce((a,p,i)=>i?a+(ws[i]/W)*rc[i].c/rc[i].r:a,0));
  const res=st.people.map((p,i)=>{
    if(!i)return null;if(ws[i]<=0)return {skip:true};
    const pf=p.f/100;
    const s0=forTarget(S*ws[i]/W,em(p),ef(p));
    if(em(p)!==p.m||ef(p)!==pf){const s=forBudget(s0.pay,p.m,pf);s.alt=s0.fin;s.why=[em(p)!==p.m?{tax:'관세',mm:'메소마켓 손실'}[p.m]:'',ef(p)!==pf?'수수료 '+p.f+'%':''].filter(Boolean).join('·');s.tgt=s.fin;return s}
    return s0;
  });
  const spend=res.reduce((a,s)=>a+(s&&!s.skip?s.pay:0),0),keep=T-spend;
  if(keep<0){out.innerHTML='<p>비율이 맞지 않아 계산할 수 없어요.</p>';return}
  const fins=st.people.map((p,i)=>i?(res[i].skip?0:res[i].fin):keep),F=fins.reduce((a,b)=>a+b,0);

  out.innerHTML=st.people.map((p,i)=>{if(!i||res[i].skip)return '';const s=res[i];return `<div class="pc">
    <div class="who"><span><b>${esc(p.n)}</b>이(가) 올릴 가격</span><span>${MN[p.m]}</span></div>
    <div class="line"><span class="big num">${fmt(s.P)}</span><span>메소</span><button type="button" class="btn" data-copy="${s.P}">숫자 복사</button></div>
    <div class="kr num">${kor(s.P)}</div></div>`}).join('')||'<p>받을 사람이 없어요.</p>';

  $('share').innerHTML=st.people.map((p,i)=>`<div><small>${esc(p.n)}${i?'':' (보유자)'} · ${F?(fins[i]/F*100).toFixed(2):0}%</small><b class="num">${fmt(fins[i])}</b><small>${kor(fins[i])}</small>${i&&res[i].alt!=null?`<small class="alt">${res[i].why} 본인 부담 −${fmt(res[i].alt-fins[i])}</small>`:''}</div>`).join('');

  let rows=[['h',`${esc(st.people[0].n)} (메소 보유)`,''],['','처음 총 메소',fmt(T)]];
  st.people.forEach((p,i)=>{if(!i||res[i].skip)return;const s=res[i];rows.push(['',`${esc(p.n)} 템 구매`,'− '+fmt(s.P),'neg']);if(s.tax)rows.push(['','관세 10%','− '+fmt(s.tax),'neg'])});
  rows.push(['sum','남는 돈',fmt(keep),'pos']);
  st.people.forEach((p,i)=>{if(!i||res[i].skip)return;const s=res[i];
    rows.push(['h',`${esc(p.n)} · ${MN[p.m]}`,'']);
    rows.push(['','판매 가격',fmt(s.P)]);
    rows.push(['',`경매장 수수료 ${p.f}%`,'− '+fmt(s.fee),'neg']);
    if(p.m==='mm'){rows.push(['','받은 금액',fmt(s.P-s.fee)]);rows.push(['','메소마켓 손실 1%','− '+fmt(s.loss),'neg'])}
    rows.push(['sum','최종 수령',fmt(s.fin),'pos']);
  });
  rows.push(['h','사라진 메소 합계',fmt(T-F)]);
  $('tb').innerHTML=rows.map(([c,a,v,cl])=>`<tr class="${c}"><td>${a}</td><td class="num ${cl||''}">${v}</td></tr>`).join('');

  if(st.people.some((p,i)=>i&&!res[i].skip&&res[i].alt!=null)){$('note').textContent='혼자 내는 비용은 그 사람 몫에서만 빠져요. 다른 사람 몫은 그대로예요.';return}
  const dev=Math.max(...st.people.map((p,i)=>i&&res[i].skip?0:Math.abs(fins[i]-(i?res[i].tgt:S*ws[0]/W))));
  $('note').textContent=dev<1?'정한 비율대로 1메소까지 맞췄어요.':`메소 단위 때문에 최대 ${fmt(Math.ceil(dev))}메소 차이가 나요.`;
}
$('prices').addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='복사됨'}catch(err){b.textContent='복사 실패'}setTimeout(()=>b.textContent='숫자 복사',1400)});

segSync();drawPeople();saleInfo();go();
