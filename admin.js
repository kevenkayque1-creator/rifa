let adminView='dashboard';
document.addEventListener('DOMContentLoaded',()=>{
  const logged=sessionStorage.getItem('tns_admin')==='true';
  if(logged)showAdmin();
  document.getElementById('login-form').addEventListener('submit',e=>{
    e.preventDefault();
    const user=document.getElementById('admin-user').value.trim();
    const pass=document.getElementById('admin-pass').value;
    const error=document.getElementById('login-error');
    if(user==='admin'&&pass==='admin123'){
      error.hidden=true;
      sessionStorage.setItem('tns_admin','true');showAdmin();
    }else{
      error.textContent='Usuário ou senha incorretos. Confira os dados de demonstração.';
      error.hidden=false;
    }
  });
  document.getElementById('logout').addEventListener('click',()=>{sessionStorage.removeItem('tns_admin');location.reload();});
  document.querySelectorAll('.side-link').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view,b)));
});
function showAdmin(){document.getElementById('login-view').hidden=true;document.getElementById('admin-app').hidden=false;switchView('dashboard',document.querySelector('[data-view="dashboard"]'));}
function switchView(view,btn){
  adminView=view;if(btn){document.querySelectorAll('.side-link').forEach(b=>b.classList.remove('active'));btn.classList.add('active');}
  const titles={dashboard:'Dashboard',raffles:'Gerenciar rifas',orders:'Compras',finance:'Controle financeiro',draw:'Sistema de sorteio',pix:'Configuração PIX',backup:'Backup'};
  document.getElementById('admin-title').textContent=titles[view];
  const fn={dashboard:renderDashboard,raffles:renderRaffles,orders:renderOrders,finance:renderFinance,draw:renderDraw,pix:renderPix,backup:renderBackup}[view];if(fn)fn();
}

function renderDashboard(){
  const db=getDB(),confirmed=db.orders.filter(o=>o.status==='Pagamento confirmado'),pending=db.orders.filter(o=>o.status==='Aguardando pagamento');
  const sold=confirmed.reduce((n,o)=>n+o.quantity,0),revenue=confirmed.reduce((n,o)=>n+o.total,0);
  const expenses=Object.values(db.expenses||{}).reduce((n,e)=>n+(Number(e.product||0)+Number(e.freight||0)+Number(e.package||0)+Number(e.fees||0)+Number(e.other||0)),0);
  document.getElementById('admin-content').innerHTML=`<div class="metrics">
  ${metric('Total de rifas',db.raffles.length)}${metric('Rifas em andamento',db.raffles.filter(r=>r.status==='ativa').length)}${metric('Rifas encerradas',db.raffles.filter(r=>r.status==='encerrada').length)}${metric('Cotas confirmadas',sold)}
  ${metric('Pagamentos confirmados',confirmed.length)}${metric('Pagamentos pendentes',pending.length)}${metric('Arrecadação confirmada',money(revenue))}${metric('Resultado financeiro',money(revenue-expenses))}</div>`;
}
function metric(label,value){return `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`;}

function renderRaffles(){
  const db=getDB();
  document.getElementById('admin-content').innerHTML=`<div class="panel"><div class="panel-head"><h2>Rifas cadastradas</h2><button class="btn primary" onclick="showRaffleForm()">Nova rifa</button></div><div id="raffle-form-area"></div><div class="table-wrap"><table><thead><tr><th>Rifa</th><th>Modalidade</th><th>Cota</th><th>Cotas</th><th>Números premiados</th><th>Status</th><th>Ações</th></tr></thead><tbody>${db.raffles.map(r=>`<tr><td>${r.name}</td><td>${r.modality==='premiada'?'Cota Premiada':'Tradicional'}</td><td>${money(r.ticketPrice)}</td><td>${r.totalTickets}</td><td>${r.modality==='premiada'?(r.premiumNumbers?.length?r.premiumNumbers.join(', '):'Nenhum cadastrado'):'-'}</td><td>${r.status||'ativa'}</td><td><div class="table-actions"><button class="btn ghost" onclick="showRaffleForm('${r.id}')">Editar</button><button class="btn ghost" onclick="duplicateRaffle('${r.id}')">Duplicar</button><button class="btn ghost" onclick="togglePause('${r.id}')">${r.status==='pausada'?'Reativar':'Pausar'}</button><button class="btn danger" onclick="deleteRaffle('${r.id}')">Excluir</button></div></td></tr>`).join('')}</tbody></table></div></div>`;
}
function showRaffleForm(id){
  const db=getDB(),r=id?db.raffles.find(x=>x.id===id):null;
  const area=document.getElementById('raffle-form-area');
  area.innerHTML=`<div class="panel" style="margin:0 0 16px"><h2>${r?'Editar rifa':'Nova rifa'}</h2><form id="raffle-form" class="form-grid">
  <label>Nome da rifa<input name="name" value="${r?.name||''}" required></label><label>Modalidade<select name="modality"><option value="tradicional" ${r?.modality==='tradicional'?'selected':''}>Tradicional</option><option value="premiada" ${r?.modality==='premiada'?'selected':''}>Cota Premiada</option></select></label>
  <label class="wide">Descrição<textarea name="description">${r?.description||''}</textarea></label><label>Prêmio<input name="prize" value="${r?.prize||''}" required></label><label>Imagem<input name="image" value="${r?.image||''}" placeholder="assets/images/..."></label>
  <label>Valor da cota<input name="ticketPrice" type="number" step=".01" min=".01" value="${r?.ticketPrice||1}" required></label><label>Total de cotas<input name="totalTickets" type="number" min="1" value="${r?.totalTickets||100}" required></label>
  <label>Data de início<input name="startDate" type="date" value="${r?.startDate||new Date().toISOString().slice(0,10)}"></label><label>Data de encerramento<input name="endDate" type="date" value="${r?.endDate||''}"></label>
  <label id="premium-numbers-field" class="wide">Números premiados<input name="premiumNumbers" value="${r?.premiumNumbers?.join(', ')||''}" placeholder="Ex.: 10, 25, 100"></label><label>Publicação<select name="published"><option value="true" ${r?.published!==false?'selected':''}>Publicado</option><option value="false" ${r?.published===false?'selected':''}>Não publicado</option></select></label>
  <label class="wide">Informações adicionais<textarea name="info">${r?.info||''}</textarea></label><div class="wide"><button class="btn primary" type="submit">Salvar rifa</button> <button class="btn ghost" type="button" onclick="renderRaffles()">Cancelar</button></div></form></div>`;
  const modality=document.querySelector('#raffle-form [name="modality"]'),premiumField=document.getElementById('premium-numbers-field');
  const updatePremiumField=()=>{premiumField.style.display=modality.value==='premiada'?'grid':'none';};
  modality.addEventListener('change',updatePremiumField);updatePremiumField();
  document.getElementById('raffle-form').addEventListener('submit',e=>{
    e.preventDefault();const f=new FormData(e.target),db=getDB();
    const isPremiada=f.get('modality')==='premiada';
    const premiumNumbers=isPremiada?[...new Set((f.get('premiumNumbers')||'').split(',').map(v=>Number(v.trim())).filter(v=>Number.isInteger(v)&&v>0))].sort((a,b)=>a-b):[];
    if(new Set(premiumNumbers).size!==premiumNumbers.length)return toast('Não repita números premiados.');
    const data={name:f.get('name').trim(),modality:f.get('modality'),description:f.get('description').trim(),prize:f.get('prize').trim(),image:f.get('image').trim(),ticketPrice:Number(f.get('ticketPrice')),totalTickets:Number(f.get('totalTickets')),startDate:f.get('startDate'),endDate:f.get('endDate'),premiumCount:premiumNumbers.length,premiumNumbers,published:f.get('published')==='true',info:f.get('info').trim(),status:r?.status||'ativa',productValue:r?.productValue||0};
    if(!data.name||!data.prize||data.ticketPrice<=0||data.totalTickets<1)return toast('Preencha os campos obrigatórios.');
    if(data.modality==='premiada'&&premiumNumbers.some(n=>n>data.totalTickets))return toast(`Todos os números premiados devem estar entre 1 e ${data.totalTickets}.`);
    if(r)Object.assign(r,data);else db.raffles.push({id:uid('rifa'),...data});
    saveDB(db);toast('Rifa salva com sucesso.');renderRaffles();
  });
}
function duplicateRaffle(id){const db=getDB(),r=db.raffles.find(x=>x.id===id);if(!r)return;const newId=uid('rifa');db.raffles.push({...r,id:newId,name:r.name+' (cópia)',status:'pausada',premiumNumbers:Array.isArray(r.premiumNumbers)?[...r.premiumNumbers]:[],productValue:Number(r.productValue||0)});db.expenses[newId]={product:Number(r.productValue||0)};saveDB(db);renderRaffles();toast('Rifa duplicada com os dados financeiros e premiados.');}
function togglePause(id){const db=getDB(),r=db.raffles.find(x=>x.id===id);r.status=r.status==='pausada'?'ativa':'pausada';saveDB(db);renderRaffles();}
function deleteRaffle(id){if(!confirm('Excluir esta rifa?'))return;const db=getDB();db.raffles=db.raffles.filter(r=>r.id!==id);db.orders=db.orders.filter(o=>o.raffleId!==id);delete db.expenses[id];saveDB(db);renderRaffles();toast('Rifa excluída.');}

function renderOrders(){
  const db=getDB();
  document.getElementById('admin-content').innerHTML=`<div class="panel"><div class="panel-head"><h2>Compras realizadas</h2><input id="order-search" placeholder="Localizar por CPF" oninput="filterOrders(this.value)"></div><div class="table-wrap" id="order-table">${orderTable(db.orders)}</div></div>`;
}
function orderTable(orders){
  const db=getDB();return `<table><thead><tr><th>Participante</th><th>CPF</th><th>WhatsApp</th><th>Rifa</th><th>Números</th><th>Total</th><th>Data</th><th>Status</th><th>Ações</th></tr></thead><tbody>${orders.map(o=>{
    const r=db.raffles.find(x=>x.id===o.raffleId);return `<tr><td>${o.participant}</td><td>${formatCPF(o.cpf)}</td><td>${formatPhone(o.phone)}</td><td>${r?.name||'-'}</td><td>${o.numbers.join(', ')}</td><td>${money(o.total)}</td><td>${new Date(o.createdAt).toLocaleDateString('pt-BR')}</td><td>${o.status}</td><td><div class="table-actions"><button class="btn primary" onclick="setOrderStatus('${o.id}','Pagamento confirmado')">Confirmar</button><button class="btn ghost" onclick="setOrderStatus('${o.id}','Pagamento recusado')">Recusar</button><button class="btn danger" onclick="setOrderStatus('${o.id}','Pedido cancelado')">Cancelar</button></div></td></tr>`;
  }).join('')||'<tr><td colspan="9">Nenhuma compra cadastrada.</td></tr>'}</tbody></table>`;
}
function filterOrders(v){const db=getDB(),n=normalizeCPF(v);const orders=n?db.orders.filter(o=>o.cpf.includes(n)):db.orders;document.getElementById('order-table').innerHTML=orderTable(orders);}
function setOrderStatus(id,status){
  const db=getDB(),o=db.orders.find(x=>x.id===id);if(!o)return;o.status=status;
  if(status==='Pagamento confirmado'){
    const r=db.raffles.find(x=>x.id===o.raffleId);
    if(r?.modality==='premiada'){
      const existing=new Set((db.winners||[]).filter(w=>w.raffleId===r.id).map(w=>Number(w.number)));
      const premiumNumbers=Array.isArray(r.premiumNumbers)?r.premiumNumbers:[];
      premiumNumbers.forEach(number=>{
        if(o.numbers.includes(Number(number))&&!existing.has(Number(number))){
          db.winners.push({id:uid('winner'),raffleId:r.id,raffleName:r.name,name:o.participant,cpf:o.cpf,number:Number(number),prize:r.prize,image:r.image,date:new Date().toISOString(),type:'Cota Premiada'});
          existing.add(Number(number));
        }
      });
    }
  }
  saveDB(db);toast(status==='Pedido cancelado'||status==='Pagamento recusado'?'Pedido atualizado. Os números foram liberados.':'Pagamento confirmado.');renderOrders();
}

function renderFinance(){
  const db=getDB();
  document.getElementById('admin-content').innerHTML=`<div class="panel"><div class="panel-head"><h2>Resumo financeiro</h2></div><label>Selecione a rifa<select id="finance-raffle" onchange="renderFinanceValues()">${db.raffles.map(r=>`<option value="${r.id}">${r.name}</option>`).join('')}</select></label><div id="finance-values"></div></div>`;
  renderFinanceValues();
}
function renderFinanceValues(){
  const db=getDB(),id=document.getElementById('finance-raffle').value,r=db.raffles.find(x=>x.id===id);if(!r)return;
  const productValue=Number(r.productValue||db.expenses?.[id]?.product||0);
  const confirmed=db.orders.filter(o=>o.raffleId===id&&o.status==='Pagamento confirmado');const confirmedRevenue=confirmed.reduce((n,o)=>n+o.total,0);
  document.getElementById('finance-values').innerHTML=`<div class="form-grid"><label>Valor do produto<input id="cost-product" type="number" min="0" step="0.01" value="${productValue}" onchange="calculateFinance('${id}')"></label><div><button class="btn primary" style="margin-top:21px" onclick="saveProductValue('${id}')">Salvar valor do produto</button></div></div><div id="finance-results" class="finance-grid" style="margin-top:14px"></div>`;
  calculateFinance(id,confirmedRevenue);
}
function calculateFinance(id,confirmedRevenue){
  const db=getDB(),r=db.raffles.find(x=>x.id===id),product=Math.max(0,Number(document.getElementById('cost-product').value||0));
  r.productValue=product;
  db.expenses[id]={product};
  saveDB(db);
  const confirmedOrders=db.orders.filter(o=>o.raffleId===id&&o.status==='Pagamento confirmado');
  const confirmed=confirmedRevenue??confirmedOrders.reduce((n,o)=>n+o.total,0);
  const sold=confirmedOrders.reduce((n,o)=>n+o.quantity,0);
  const remainingTickets=Math.max(0,r.totalTickets-sold);
  const remainingRevenue=Math.max(0,product-confirmed);
  const extraRevenue=Math.max(0,confirmed-product);
  document.getElementById('finance-results').innerHTML=`${metric('Valor do produto',money(product))}${metric('Já arrecadado',money(confirmed))}${metric('Falta para cobrir o produto',money(remainingRevenue))}${metric('Arrecadado além do produto',money(extraRevenue))}${metric('Cotas vendidas',sold)}${metric('Cotas restantes',remainingTickets)}<div class="cost-indicator ${confirmed>=product?'good':'danger'}" style="grid-column:1/-1"><strong>${confirmed>=product?'Produto coberto':'Falta arrecadar '+money(remainingRevenue)}</strong></div>`;
}
function saveProductValue(id){
  calculateFinance(id);
  toast('Valor do produto salvo nesta rifa.');
}

function renderPix(){
  const p=getDB().pix;
  document.getElementById('admin-content').innerHTML=`<div class="panel pix-config"><h2>Dados PIX para demonstração</h2><div class="form-grid"><label>Chave PIX<input id="pix-key" value="${p.key||''}"></label><label>Nome do titular<input id="pix-holder" value="${p.holder||''}"></label><label>Banco / instituição<input id="pix-bank" value="${p.bank||''}"></label><label>Tipo da chave<select id="pix-type"><option ${p.type==='CPF'?'selected':''}>CPF</option><option ${p.type==='CNPJ'?'selected':''}>CNPJ</option><option ${p.type==='E-mail'?'selected':''}>E-mail</option><option ${p.type==='Telefone'?'selected':''}>Telefone</option><option ${p.type==='Aleatória'?'selected':''}>Aleatória</option></select></label><div class="wide"><button class="btn primary" onclick="savePix()">Salvar configuração</button></div></div></div>`;
}
function savePix(){const db=getDB();db.pix={key:document.getElementById('pix-key').value.trim(),holder:document.getElementById('pix-holder').value.trim(),bank:document.getElementById('pix-bank').value.trim(),type:document.getElementById('pix-type').value};saveDB(db);toast('Dados PIX salvos.');}

function renderDraw(){
  const db=getDB();
  document.getElementById('admin-content').innerHTML=`<div class="panel"><div class="panel-head"><h2>Realizar sorteio</h2></div><div class="form-grid"><label>Rifa<select id="draw-raffle">${db.raffles.filter(r=>r.modality==='tradicional').map(r=>`<option value="${r.id}">${r.name}</option>`).join('')}</select></label><div><button class="btn primary" style="margin-top:20px" onclick="runDraw()">Sortear número</button></div></div><div id="draw-result" style="margin-top:16px"></div></div>`;
}
function runDraw(){
  const db=getDB(),id=document.getElementById('draw-raffle')?.value,r=db.raffles.find(x=>x.id===id);if(!r)return;
  const numbers=confirmedNumbers(db,id);if(!numbers.length){document.getElementById('draw-result').innerHTML='<p>Nenhuma cota confirmada disponível para sorteio.</p>';return;}
  const number=numbers[randomInt(numbers.length)],order=db.orders.find(o=>o.raffleId===id&&o.status==='Pagamento confirmado'&&o.numbers.includes(number));
  const winner={id:uid('sorteio'),raffleId:id,raffleName:r.name,name:order.participant,cpf:order.cpf,number,prize:r.prize,image:r.image,date:new Date().toISOString(),type:'Sorteio'};
  db.winners.push(winner);saveDB(db);document.getElementById('draw-result').innerHTML=`<div class="cost-indicator good"><strong>Número sorteado: ${number}</strong><br>Ganhador: ${winner.name}</div>`;
  toast('Sorteio registrado.');
}

function renderBackup(){
  document.getElementById('admin-content').innerHTML=`<div class="panel"><h2>Exportar dados</h2><p>O backup será baixado como arquivo JSON.</p><button class="btn primary" onclick="exportBackup()">Exportar JSON</button></div>`;
}
function exportBackup(){const blob=new Blob([JSON.stringify(getDB(),null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='tonasorte-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(a.href);toast('Backup exportado.');}
