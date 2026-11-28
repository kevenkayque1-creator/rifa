const DB_KEY = 'tonasorte_db_v1';

const seedDB = () => ({
  raffles: [
    {id:'r-iPhone',name:'iPhone 18 Pro Max',modality:'tradicional',description:'Concorra ao novo iPhone 18 Pro Max. Participação 100% demonstrativa.',prize:'iPhone 18 Pro Max',image:'assets/images/iphone 18 pro max.avif',images:'',ticketPrice:3,totalTickets:2000,startDate:new Date().toISOString().slice(0,10),endDate:'',status:'ativa',published:true,info:'Sorteio realizado entre cotas confirmadas.',premiumNumbers:[],productValue:0},
    {id:'r-premiada',name:'Cota Premiada',modality:'premiada',description:'Garanta suas cotas e concorra a R$ 100 em dinheiro.',prize:'R$ 100,00',image:'assets/images/Cota_Premiada.png',images:'',ticketPrice:1,totalTickets:1000,startDate:new Date().toISOString().slice(0,10),endDate:'',status:'ativa',published:true,info:'Confira os números premiados desta rifa.',premiumCount:0,premiumNumbers:[],productValue:0},
  ],
  orders: [],
  pix:{key:'tonasorte@exemplo.com',holder:'TôNaSorte Demonstrativo',bank:'Banco Demonstrativo',type:'E-mail'},
  expenses:{},
  winners:[]
});

function getDB(){
  const raw=localStorage.getItem(DB_KEY);
  if(!raw){const db=seedDB();localStorage.setItem(DB_KEY,JSON.stringify(db));return db;}
  try{
    const db=JSON.parse(raw);
    let changed=false;
    db.raffles?.forEach(r=>{
      if(r.modality==='premiada'){
        if(!Array.isArray(r.premiumNumbers)){r.premiumNumbers=[];changed=true;}
      }else if(r.premiumNumbers?.length){r.premiumNumbers=[];changed=true;}
      if(r.productValue===undefined){r.productValue=Number(db.expenses?.[r.id]?.product||0);changed=true;}
    });
    if(!db.expenses){db.expenses={};changed=true;}
    if(!db.winners){db.winners=[];changed=true;}
    if(changed)saveDB(db);
    return db;
  }catch(e){const db=seedDB();localStorage.setItem(DB_KEY,JSON.stringify(db));return db;}
}
function saveDB(db){localStorage.setItem(DB_KEY,JSON.stringify(db));}
function money(v){return Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});}
function uid(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
function randomInt(max){if(window.crypto?.getRandomValues){const a=new Uint32Array(1);window.crypto.getRandomValues(a);return a[0]%max;}return Math.floor(Math.random()*max);}
function shuffle(arr){for(let i=arr.length-1;i>0;i--){const j=randomInt(i+1);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
function normalizeCPF(v){return (v||'').replace(/\D/g,'').slice(0,11);}
function formatCPF(v){const n=normalizeCPF(v);return n.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');}
function validCPF(v){
  const cpf=normalizeCPF(v);if(cpf.length!==11||/^(\d)\1+$/.test(cpf))return false;
  let sum=0;for(let i=0;i<9;i++)sum+=Number(cpf[i])*(10-i);
  let d=(sum*10)%11;if(d===10)d=0;if(d!==Number(cpf[9]))return false;
  sum=0;for(let i=0;i<10;i++)sum+=Number(cpf[i])*(11-i);d=(sum*10)%11;if(d===10)d=0;return d===Number(cpf[10]);
}
function formatPhone(v){const n=(v||'').replace(/\D/g,'').slice(0,11);return n.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');}
function toast(msg){const el=document.getElementById('toast');if(!el)return;el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),3000);}
document.addEventListener('DOMContentLoaded',()=>{const t=document.querySelector('.menu-toggle'),n=document.querySelector('.nav');if(t&&n)t.addEventListener('click',()=>n.classList.toggle('open'));document.querySelectorAll('[data-cpf]').forEach(i=>i.addEventListener('input',()=>i.value=formatCPF(i.value)));const modal=document.getElementById('raffle-modal');if(modal)modal.addEventListener('click',e=>{if(e.target===modal)closeRaffle();});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeRaffle();});});

function confirmedNumbers(db,raffleId){
  return db.orders.filter(o=>o.raffleId===raffleId&&o.status==='Pagamento confirmado').flatMap(o=>o.numbers);
}
function reservedNumbers(db,raffleId){
  return db.orders.filter(o=>o.raffleId===raffleId&&['Aguardando pagamento','Pagamento confirmado'].includes(o.status)).flatMap(o=>o.numbers);
}
function soldCount(db,raffleId){return confirmedNumbers(db,raffleId).length;}

function renderPublicRaffles(){
  const grid=document.getElementById('raffle-grid');if(!grid)return;
  const db=getDB(),raffles=db.raffles.filter(r=>r.published&&r.status!=='encerrada');
  grid.innerHTML=raffles.length?raffles.map(r=>{
    const sold=soldCount(db,r.id),pct=Math.min(100,sold/r.totalTickets*100);
    return `<article class="raffle-card">
      <img src="${r.image||'assets/images/Cota_Premiada.png'}" alt="${r.prize||r.name}">
      <div class="card-body"><span class="card-tag">${r.modality==='premiada'?'COTA PREMIADA':'RIFA TRADICIONAL'}</span>
      <h3>${r.name}</h3><p>${r.description||''}</p>
      <div class="price-row"><strong>${money(r.ticketPrice)}</strong><span>por cota</span></div>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="stats"><span>${sold} vendidas</span><span>${r.totalTickets-sold} disponíveis</span></div>
      <button class="btn primary full" onclick="openRaffle('${r.id}')">PARTICIPAR</button></div></article>`;
  }).join(''):'<p>Nenhuma rifa publicada no momento.</p>';
}
function openRaffle(id){
  const db=getDB(),r=db.raffles.find(x=>x.id===id);if(!r)return;
  const modal=document.getElementById('raffle-modal'),sold=soldCount(db,id),available=r.totalTickets-sold,reserved=reservedNumbers(db,id).length,pct=Math.min(100,sold/r.totalTickets*100);
  modal.innerHTML=`<div class="modal-box"><div class="detail-layout">
    <div class="detail-image"><img src="${r.image||'assets/images/Cota_Premiada.png'}" alt="${r.prize}"></div>
    <div class="detail-content"><button class="close-modal" onclick="closeRaffle()">×</button>
      <span class="card-tag">${r.modality==='premiada'?'COTA PREMIADA':'RIFA TRADICIONAL'}</span>
      <h2>${r.name}</h2><p>${r.description||''}</p><p><strong>Prêmio:</strong> ${r.prize||r.name}</p>
      ${r.modality==='premiada'&&r.premiumNumbers?.length?`<p><strong>Números premiados:</strong> ${r.premiumNumbers.join(', ')}</p>`:''}
      <div class="progress"><div style="width:${pct}%"></div></div><div class="stats"><span>${sold} confirmadas</span><span>${available} disponíveis</span></div>
      ${r.status==='pausada'?'<p><strong>Esta rifa está pausada.</strong></p>':''}
      <form id="purchase-form">
      <label>Quantidade de cotas<input id="buy-qty" type="number" min="1" max="${Math.max(0,available)}" value="1" required></label>
      <label>Nome completo<input id="buy-name" minlength="3" required></label>
      <label>CPF<input id="buy-cpf" placeholder="000.000.000-00" maxlength="14" required></label>
      <label>WhatsApp<input id="buy-phone" placeholder="(00) 00000-0000" maxlength="15" required></label>
      <div class="purchase-summary"><strong id="buy-total">Total: ${money(r.ticketPrice)}</strong></div>
      <button class="btn gold full" type="submit" ${r.status==='pausada'||available<1?'disabled':''}>GERAR PEDIDO</button></form>
    </div></div></div>`;
  modal.classList.add('open');modal.setAttribute('aria-hidden','false');
  const qty=document.getElementById('buy-qty'),cpf=document.getElementById('buy-cpf'),phone=document.getElementById('buy-phone');
  qty.addEventListener('input',()=>document.getElementById('buy-total').textContent='Total: '+money(Number(qty.value||0)*r.ticketPrice));
  cpf.addEventListener('input',()=>cpf.value=formatCPF(cpf.value));phone.addEventListener('input',()=>phone.value=formatPhone(phone.value));
  document.getElementById('purchase-form').onsubmit=e=>{e.preventDefault();submitPurchase(r.id);};
}
function closeRaffle(){const m=document.getElementById('raffle-modal');if(m){m.classList.remove('open');m.setAttribute('aria-hidden','true');}}
function submitPurchase(raffleId){
  const db=getDB(),r=db.raffles.find(x=>x.id===raffleId),qty=Number(document.getElementById('buy-qty').value),name=document.getElementById('buy-name').value.trim(),cpf=document.getElementById('buy-cpf').value,phone=document.getElementById('buy-phone').value;
  if(!name||name.length<3)return toast('Informe seu nome completo.');
  if(!validCPF(cpf))return toast('Informe um CPF válido.');
  if(normalizeCPF(phone).length<10)return toast('Informe um WhatsApp válido.');
  if(!Number.isInteger(qty)||qty<1)return toast('Quantidade inválida.');
  const unavailable=new Set(reservedNumbers(db,raffleId));let available=[];
  for(let n=1;n<=r.totalTickets;n++)if(!unavailable.has(n))available.push(n);
  if(qty>available.length)return toast('Não há cotas suficientes disponíveis.');
  shuffle(available);const numbers=available.slice(0,qty).sort((a,b)=>a-b);
  const order={id:uid('pedido'),raffleId,participant:name,cpf:normalizeCPF(cpf),phone:normalizeCPF(phone),numbers,quantity:qty,total:qty*r.ticketPrice,status:'Aguardando pagamento',createdAt:new Date().toISOString()};
  db.orders.push(order);saveDB(db);
  const pix=db.pix;
  const modal=document.getElementById('raffle-modal');
  modal.innerHTML=`<div class="modal-box"><div class="detail-content" style="max-width:620px;margin:auto"><button class="close-modal" onclick="closeRaffle()">×</button><h2>Pedido gerado</h2><p>Seu pedido está aguardando confirmação administrativa.</p><div class="purchase-summary"><strong>Resumo</strong><br>${name}<br>Números: ${numbers.join(', ')}<br>Quantidade: ${qty}<br>Total: ${money(order.total)}</div><div class="pix-box"><strong id="pix-key">${pix.key||'Chave não cadastrada'}</strong><span>Titular: ${pix.holder||'-'} • ${pix.bank||'-'} • ${pix.type||'-'}</span></div><button class="btn primary full" onclick="navigator.clipboard?.writeText('${(pix.key||'').replace(/'/g,"\\'")}').then(()=>toast('Chave PIX copiada'))">COPIAR CHAVE PIX</button><button class="btn ghost full" style="margin-top:8px" onclick="closeRaffle()">FECHAR</button></div></div>`;
  toast('Pedido criado! Aguarde a confirmação do pagamento.');
}

function renderPublicWinners(){
  const grid=document.getElementById('winners-grid');if(!grid)return;
  const db=getDB();
  grid.innerHTML=db.winners.length?db.winners.map(w=>{
    const r=db.raffles.find(x=>x.id===w.raffleId);
    return `<article class="raffle-card"><img src="${w.image||r?.image||'assets/images/Cota_Premiada.png'}" alt="${w.prize||''}"><div class="card-body"><span class="card-tag">GANHADOR</span><h3>${w.name}</h3><p>${r?.name||w.raffleName||''}</p><div class="stats"><span>Número ${w.number||'-'}</span><span>${w.date?new Date(w.date).toLocaleDateString('pt-BR'):'-'}</span></div></div></article>`;
  }).join(''):'<p>Nenhum ganhador publicado ainda.</p>';
}
document.addEventListener('DOMContentLoaded',renderPublicRaffles);
