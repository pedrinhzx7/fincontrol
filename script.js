(() => {
  'use strict';
  if (window.finControlStarted) return;
  window.finControlStarted = true;
  const $ = id => document.getElementById(id);
  const KEY = 'fincontrol-v1';
  // A mesma chave e o mesmo formato de backup preservam os registros da versão 1.
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const themeKey = 'fincontrol-theme';
  function setTheme(dark, persist=false) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('theme-toggle').setAttribute('aria-pressed', String(dark));
    $('theme-toggle').setAttribute('aria-label', dark ? 'Ativar modo claro' : 'Ativar modo escuro');
    $('theme-label').textContent = dark ? 'Modo claro' : 'Modo escuro';
    if(persist) try { localStorage.setItem(themeKey, dark?'dark':'light'); } catch(e) { toast('Tema aplicado, mas não foi possível salvar a preferência.',true); }
  }
  const counts = new Map();
  function countTo(key,target) {
    const el=$(key), previous=counts.get(key);
    if(previous?.target===target && !previous.frame) return;
    if(previous?.frame) cancelAnimationFrame(previous.frame);
    const entry={value:previous?.value??0,target,frame:0}; counts.set(key,entry);
    if(motion.matches || $('dashboard').hidden || entry.value===target) {entry.value=target;el.textContent=money(target);return;}
    const start=entry.value, startTime=performance.now()+($('startup').hidden?0:850);
    const tick=now=>{
      const t=Math.min(1,Math.max(0,(now-startTime)/720));
      entry.value=t===1?target:Math.round(start+(target-start)*(1-Math.pow(1-t,3)));
      el.textContent=money(entry.value);
      entry.frame=t<1&&!motion.matches?requestAnimationFrame(tick):0;
      if(!entry.frame){entry.value=target;el.textContent=money(target);}
    };
    el.textContent=money(start);entry.frame=requestAnimationFrame(tick);
  }
  function celebrateGoal() {
    if(motion.matches)return;
    const layer=$('confetti');layer.replaceChildren();
    const palette=['#818cf8','#22c55e','#facc15','#f472b6','#38bdf8','#a78bfa'];
    for(let i=0;i<64;i++){
      const piece=document.createElement('i');
      piece.style.setProperty('--x',`${Math.random()*100}vw`);
      piece.style.setProperty('--drift',`${(Math.random()-.5)*240}px`);
      piece.style.setProperty('--turn',`${(Math.random()-.5)*1100}deg`);
      piece.style.setProperty('--delay',`${Math.random()*.35}s`);
      piece.style.setProperty('--duration',`${1.1+Math.random()*.9}s`);
      piece.style.background=palette[i%palette.length];layer.appendChild(piece);
    }
    clearTimeout(confettiTimer);confettiTimer=setTimeout(()=>layer.replaceChildren(),2600);
  }
  let confettiTimer;
  function startIntro(){
    if(motion.matches)return;
    const el=$('startup');el.hidden=false;
    setTimeout(()=>{el.classList.add('leaving');setTimeout(()=>{el.hidden=true;},240);},650);
  }

  const money = cents => (cents / 100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const cents = value => Math.round(Number(value) * 100);
  const validMoney = n => Number.isSafeInteger(n) && n > 0 && n <= 9999999900;
  const id = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const dateLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const today = () => dateLocal(new Date());
  const dateText = d => d.split('-').reverse().join('/');
  const safe = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const types = ['receita','despesa','reserva'];
  const labels = {dashboard:'Visão geral',movimentos:'Movimentações',dividas:'Minhas dívidas',metas:'Minhas metas',dados:'Configurações'};
  const typeLabel = {receita:'Receita',despesa:'Despesa',reserva:'Reserva'};
  const colors = {receita:'income',despesa:'expense-text',reserva:'saving'};
  const blank = () => ({version:1,movs:[],debts:[],goals:[]});
  function demo() {
    const d = blank(), now = new Date(), month = now.getMonth(), year = now.getFullYear();
    for(let i=5;i>=0;i--){
      const date = dateLocal(new Date(year,month-i,1));
      d.movs.push({id:id(),type:'receita',name:'Salário (demo)',cat:'Salário',value:(2600+(5-i)*40)*100,date});
      d.movs.push({id:id(),type:'despesa',name:'Despesas do mês (demo)',cat:'Outros',value:(1450+(i%3)*100)*100,date});
    }
    d.debts.push({id:'demo-debt',name:'Cartão de crédito (demo)',value:90000,date:dateLocal(new Date(year,month+1,15))});
    d.goals.push({id:'demo-goal',name:'Mudança para Fortaleza (demo)',value:1000000,date:'2028-12-31'},{id:'demo-trip',name:'Viagem (demo)',value:150000,date:dateLocal(new Date(year,month+7,1))});
    d.movs.push({id:id(),type:'despesa',name:'Pagamento: cartão (demo)',cat:'Dívidas',value:15000,date:today(),ref:'demo-debt',kind:'debt'},{id:id(),type:'reserva',name:'Aporte: mudança (demo)',cat:'Metas',value:25000,date:today(),ref:'demo-goal',kind:'goal'},{id:id(),type:'reserva',name:'Aporte: viagem (demo)',cat:'Metas',value:10000,date:today(),ref:'demo-trip',kind:'goal'});
    return d;
  }
  const dateOK = v => typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  const stringOK = (v,max=100) => typeof v==='string' && v.trim().length>0 && v.length<=max;
  const unique = arr => new Set(arr.map(x=>x.id)).size===arr.length;
  function valid(d){
    if(!d || d.version!==1 || !['movs','debts','goals'].every(k=>Array.isArray(d[k]) && d[k].length<=10000)) return false;
    const base = x => x && stringOK(x.id,120) && stringOK(x.name) && validMoney(x.value) && dateOK(x.date);
    if(![...d.debts,...d.goals,...d.movs].every(base) || ![d.debts,d.goals,d.movs].every(unique)) return false;
    if(!d.movs.every(m=>types.includes(m.type)&&stringOK(m.cat,100)&&(!m.kind&&!m.ref || m.kind==='debt'&&m.type==='despesa'&&d.debts.some(x=>x.id===m.ref) || m.kind==='goal'&&m.type==='reserva'&&d.goals.some(x=>x.id===m.ref))))return false;
    return d.debts.every(x=>d.movs.filter(m=>m.kind==='debt'&&m.ref===x.id).reduce((s,m)=>s+m.value,0)<=x.value);
  }
  let loadWarning=false;
  function load(){try{const raw=localStorage.getItem(KEY); if(raw){const d=JSON.parse(raw);if(valid(d))return d;loadWarning=true;}}catch(e){loadWarning=true;}return demo();}
  let state=load(), timer, operation=null;
  function toast(text,error=false){const t=$('toast');t.textContent=text;t.className=error?'show error':'show';clearTimeout(timer);timer=setTimeout(()=>t.className='',3600);}
  function commit(message){let saved=true;try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){saved=false;}render();toast(saved?message:'Alterado, mas não salvo no navegador. Exporte um backup.',!saved);}
  function navigate(view){if(!labels[view])return;document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==view);document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('page-title').textContent=labels[view];window.scrollTo(0,0);}
  document.querySelectorAll('[data-view],[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.view||b.dataset.go)));
  $('mes').value=today().slice(0,7);
  $('mes').addEventListener('change',()=>{if(!$('mes').value)$('mes').value=today().slice(0,7);render();});
  function sum(list,type){return list.filter(m=>m.type===type).reduce((s,m)=>s+m.value,0);}
  function linked(kind,ref){return state.movs.filter(m=>m.kind===kind&&m.ref===ref).reduce((s,m)=>s+m.value,0);}
  function monthList(month=$('mes').value){return state.movs.filter(m=>m.date.startsWith(month+'-')).sort((a,b)=>b.date.localeCompare(a.date));}
  function row(m,actions=false){return `<tr><td title="${safe(m.name)}"><strong>${safe(m.name)}</strong><br><small>${typeLabel[m.type]}</small></td><td>${safe(m.cat)}</td><td>${dateText(m.date)}</td><td class="${colors[m.type]}">${m.type==='receita'?'+':'−'} ${money(m.value)}</td>${actions?`<td><div class="actions">${m.kind?'':`<button class="btn secondary small-btn" data-edit="${safe(m.id)}">Editar</button>`}<button class="btn danger small-btn" data-remove-mov="${safe(m.id)}">Excluir</button></div></td>`:''}</tr>`;}
  const emptyRow = n => `<tr><td colspan="${n}" class="empty">Nenhum registro encontrado.</td></tr>`;
  function chart(){const [y,m]=$('mes').value.split('-').map(Number);const months=[];for(let i=5;i>=0;i--){const date=new Date(y,m-1-i,1);const list=monthList(dateLocal(date).slice(0,7));months.push({label:date.toLocaleDateString('pt-BR',{month:'short',year:'2-digit'}),inc:sum(list,'receita'),exp:sum(list,'despesa')});}const max=Math.max(1,...months.flatMap(x=>[x.inc,x.exp]));$('grafico').innerHTML=months.map(x=>`<div class="chart-col"><div class="bars"><div class="bar" style="height:${x.inc/max*100}%" title="Receitas: ${money(x.inc)}" aria-label="Receitas: ${money(x.inc)}"></div><div class="bar expense" style="height:${x.exp/max*100}%" title="Despesas: ${money(x.exp)}" aria-label="Despesas: ${money(x.exp)}"></div></div><span class="chart-label">${safe(x.label)}</span><span class="chart-values">${money(x.inc)}<br>${money(x.exp)}</span></div>`).join('');}
  function goalCard(x,kind,actions=true){const isDebt=kind==='debt', paid=linked(kind,x.id), rest=Math.max(0,x.value-paid), percent=Math.min(100,Math.floor(paid/x.value*100)), done=rest===0, late=!done&&x.date<today();return `<article class="goal-card"><span class="pill ${done?'done':late?'overdue':''}">${done?(isDebt?'Quitada':'Concluída'):late?(isDebt?'Vencida':'Prazo vencido'):(isDebt?'Em aberto':'Em andamento')}</span><h3>${safe(x.name)}</h3><strong class="amount">${money(isDebt?rest:paid)}</strong><small>${isDebt?'Saldo devedor':'Guardado'} · ${isDebt?'Inicial':'Objetivo'}: ${money(x.value)}</small><div class="progress ${isDebt?'debt':''}" role="progressbar" aria-label="Progresso" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><div style="width:${percent}%"></div></div><div class="goal-line"><span>${percent}% ${isDebt?'pago':'atingido'}</span><span>${dateText(x.date)}</span></div>${actions?`<div class="actions">${!isDebt||!done?`<button class="btn primary small-btn" data-oper="${kind}" data-ref="${safe(x.id)}">${isDebt?'Registrar pagamento':'Guardar dinheiro'}</button>`:''}<button class="btn danger small-btn" data-remove="${kind}" data-ref="${safe(x.id)}">Excluir</button></div>`:''}</article>`;}
  function renderMovs(){const query=$('busca').value.trim().toLowerCase(),type=$('filtro-tipo').value;const list=monthList().filter(m=>(type==='todos'||m.type===type)&&`${m.name} ${m.cat}`.toLowerCase().includes(query));$('lista-mov').innerHTML=list.length?list.map(m=>row(m,true)).join(''):emptyRow(5);}
  function render(){const list=monthList(), inc=sum(list,'receita'),exp=sum(list,'despesa'),sav=sum(list,'reserva');countTo('saldo',inc-exp-sav);countTo('receitas',inc);countTo('despesas',exp);countTo('reservas',sav);countTo('total-dividas',state.debts.reduce((s,x)=>s+Math.max(0,x.value-linked('debt',x.id)),0));$('resumo-dividas').innerHTML=state.debts.length?state.debts.slice(0,4).map(x=>`<div class="summary-row"><span>${safe(x.name)}</span><strong>${money(x.value-linked('debt',x.id))}</strong></div>`).join(''):'<p class="empty">Nenhuma dívida cadastrada.</p>';$('resumo-metas').innerHTML=state.goals.length?state.goals.slice(0,3).map(x=>goalCard(x,'goal',false)).join(''):'<p class="empty">Nenhuma meta cadastrada.</p>';$('recentes').innerHTML=list.length?list.slice(0,5).map(x=>row(x)).join(''):emptyRow(4);$('lista-dividas').innerHTML=state.debts.length?state.debts.map(x=>goalCard(x,'debt')).join(''):'<p class="empty">Nenhuma dívida cadastrada.</p>';$('lista-metas').innerHTML=state.goals.length?state.goals.map(x=>goalCard(x,'goal')).join(''):'<p class="empty">Nenhuma meta cadastrada.</p>';chart();renderMovs();}
  function resetMov(){ $('form-mov').reset();$('mov-id').value='';$('mov-data').value=today();$('titulo-mov').textContent='Nova movimentação';$('cancelar-edicao').hidden=true; }
  $('cancelar-edicao').addEventListener('click',resetMov);$('busca').addEventListener('input',renderMovs);$('filtro-tipo').addEventListener('change',renderMovs);
  $('form-mov').addEventListener('submit',e=>{e.preventDefault();const key=$('mov-id').value,name=$('mov-nome').value.trim(),value=cents($('mov-valor').value),date=$('mov-data').value,type=$('mov-tipo').value,cat=$('mov-cat').value;if(!stringOK(name)||!validMoney(value)||!dateOK(date)||!types.includes(type)){toast('Confira os campos.',true);return;}const m={id:key||id(),name,value,date,type,cat};if(key){const i=state.movs.findIndex(x=>x.id===key&&!x.kind);if(i<0)return;state.movs[i]=m;}else state.movs.push(m);$('mes').value=date.slice(0,7);resetMov();commit(key?'Movimentação atualizada.':'Movimentação cadastrada.');});
  function createTarget(kind){const pre=kind==='debt'?'div':'meta',name=$(`${pre}-nome`).value.trim(),value=cents($(`${pre}-valor`).value),date=$(`${pre}-data`).value;if(!stringOK(name)||!validMoney(value)||!dateOK(date)){toast('Confira os campos.',true);return;}state[kind==='debt'?'debts':'goals'].push({id:id(),name,value,date});$(kind==='debt'?'form-divida':'form-meta').reset();commit(kind==='debt'?'Dívida cadastrada.':'Meta criada.');}
  $('form-divida').addEventListener('submit',e=>{e.preventDefault();createTarget('debt');});$('form-meta').addEventListener('submit',e=>{e.preventDefault();createTarget('goal');});
  function openOp(kind,ref){const item=state[kind==='debt'?'debts':'goals'].find(x=>x.id===ref);if(!item)return;operation={kind,ref};$('form-operacao').reset();$('modal-titulo').textContent=kind==='debt'?'Registrar pagamento':'Guardar dinheiro';$('modal-desc').textContent=item.name;$('op-data').value=today();$('op-valor').max=kind==='debt'?((item.value-linked(kind,ref))/100).toFixed(2):'99999999';$('modal').showModal();}
  $('fechar').addEventListener('click',()=>$('modal').close());
  $('form-operacao').addEventListener('submit',e=>{e.preventDefault();if(!operation)return;const {kind,ref}=operation,item=state[kind==='debt'?'debts':'goals'].find(x=>x.id===ref),value=cents($('op-valor').value),date=$('op-data').value;if(!item||!validMoney(value)||!dateOK(date)||kind==='debt'&&value>item.value-linked(kind,ref)){toast('Valor ou data inválidos.',true);return;}const debt=kind==='debt', completed=!debt&&linked(kind,ref)<item.value&&linked(kind,ref)+value>=item.value;state.movs.push({id:id(),kind,ref,value,date,type:debt?'despesa':'reserva',name:`${debt?'Pagamento':'Aporte'}: ${item.name}`.slice(0,100),cat:debt?'Dívidas':'Metas'});$('modal').close();operation=null;commit(debt?'Pagamento registrado.':completed?'Parabéns! Você concluiu uma meta financeira!':'Aporte registrado.');if(completed)celebrateGoal();});
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.edit){const m=state.movs.find(x=>x.id===d.edit&&!x.kind);if(!m)return;$('mov-id').value=m.id;$('mov-nome').value=m.name;$('mov-valor').value=(m.value/100).toFixed(2);$('mov-data').value=m.date;$('mov-tipo').value=m.type;$('mov-cat').value=m.cat;$('titulo-mov').textContent='Editar movimentação';$('cancelar-edicao').hidden=false;window.scrollTo(0,0);}if(d.removeMov){const m=state.movs.find(x=>x.id===d.removeMov);if(!m||!confirm('Excluir esta movimentação? Pagamentos ou aportes vinculados também serão revertidos.'))return;state.movs=state.movs.filter(x=>x.id!==m.id);if($('mov-id').value===m.id)resetMov();commit('Movimentação excluída.');}if(d.oper)openOp(d.oper,d.ref);if(d.remove){if(state.movs.some(m=>m.kind===d.remove&&m.ref===d.ref)){toast('Exclua primeiro os pagamentos ou aportes vinculados no histórico.',true);return;}if(!confirm('Excluir este registro?'))return;const key=d.remove==='debt'?'debts':'goals';state[key]=state[key].filter(x=>x.id!==d.ref);commit('Registro excluído.');}});
  $('backup').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`fincontrol-backup-${today()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  $('importar').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>10*1024*1024)throw Error();const d=JSON.parse(await file.text());if(!valid(d))throw Error();if(!confirm('Substituir todos os dados atuais pelo backup?'))return;state=d;resetMov();commit('Backup importado.');}catch(err){toast('Arquivo de backup inválido.',true);}});
  $('demo').addEventListener('click',()=>{if(confirm('Substituir todos os dados por dados fictícios?')){state=demo();resetMov();commit('Demonstração restaurada.');}});$('limpar').addEventListener('click',()=>{if(confirm('Apagar todos os registros? Exporte um backup antes se necessário.')){state=blank();resetMov();commit('Dados apagados.');}});
  setTheme(document.documentElement.dataset.theme==='dark');
  $('theme-toggle').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme!=='dark',true));
  startIntro();resetMov();render();if(loadWarning)toast('Não foi possível carregar os dados anteriores. Demonstração exibida.',true);
})();
