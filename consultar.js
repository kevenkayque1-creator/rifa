document.addEventListener('DOMContentLoaded',()=>{
  const form=document.getElementById('consult-form');
  const cpfInput=document.getElementById('consult-cpf');
  cpfInput.addEventListener('input',()=>cpfInput.value=formatCPF(cpfInput.value));
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const cpf=normalizeCPF(cpfInput.value);
    if(!validCPF(cpf)){toast('Informe um CPF válido.');return;}
    const db=getDB(),orders=db.orders.filter(o=>o.cpf===cpf);
    const result=document.getElementById('consult-result');
    if(!orders.length){result.innerHTML='<div class="consult-card"><p>Nenhuma participação encontrada para este CPF neste navegador.</p></div>';return;}
    const first=orders[0];
    result.innerHTML=`<div class="consult-card"><h3>${first.participant}</h3><div class="table-wrap"><table><thead><tr><th>Rifa</th><th>Números</th><th>Cotas</th><th>Valor pago</th><th>Status</th><th>Data</th><th>Resultado</th></tr></thead><tbody>${orders.map(o=>{
      const r=db.raffles.find(x=>x.id===o.raffleId);
      const w=db.winners.find(x=>x.raffleId===o.raffleId&&(!x.cpf||x.cpf===o.cpf));
      const status=o.status==='Pagamento confirmado'?'confirmado':o.status==='Aguardando pagamento'?'pendente':o.status==='Pagamento recusado'?'recusado':'cancelado';
      return `<tr><td>${r?.name||'-'}</td><td>${o.numbers.join(', ')}</td><td>${o.quantity}</td><td>${money(o.status==='Pagamento confirmado'?o.total:0)}</td><td><span class="status ${status}">${o.status}</span></td><td>${new Date(o.createdAt).toLocaleDateString('pt-BR')}</td><td>${w?'Ganhador':'Ainda sem resultado'}</td></tr>`;
    }).join('')}</tbody></table></div></div>`;
  });
});
