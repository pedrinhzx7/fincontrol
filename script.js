(() => {
  'use strict';
  if (window.finControlStarted) return;
  window.finControlStarted = true;
  const $ = id => document.getElementById(id);
  // Dados financeiros somente na conta autenticada; backups v1/v2 continuam compatíveis.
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
  const blank = () => ({version:1,movs:[],debts:[],goals:[],budgets:{}});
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
    if(d.budgets!==undefined && (!d.budgets || typeof d.budgets!=='object' || Array.isArray(d.budgets) || Object.entries(d.budgets).some(([k,v])=>!/^\d{4}-\d{2}$/.test(k)||!validMoney(v))))return false;
    const base = x => x && stringOK(x.id,120) && stringOK(x.name) && validMoney(x.value) && dateOK(x.date);
    if(![...d.debts,...d.goals,...d.movs].every(base) || ![d.debts,d.goals,d.movs].every(unique)) return false;
    if(!d.movs.every(m=>types.includes(m.type)&&stringOK(m.cat,100)&&(!m.kind&&!m.ref || m.kind==='debt'&&m.type==='despesa'&&d.debts.some(x=>x.id===m.ref) || m.kind==='goal'&&m.type==='reserva'&&d.goals.some(x=>x.id===m.ref))))return false;
    return d.debts.every(x=>d.movs.filter(m=>m.kind==='debt'&&m.ref===x.id).reduce((s,m)=>s+m.value,0)<=x.value);
  }
  let state=blank(), savedState=blank(), revision=null, timer, operation=null, account=null, saving=false, client=null;
  function toast(text,error=false){const t=$('toast');t.textContent=text;t.className=error?'show error':'show';clearTimeout(timer);timer=setTimeout(()=>t.className='',5000);}
  function sync(text){$('sync-status').textContent=text;}
  async function commit(message,celebrate=false){
    if(!account||saving)return false;
    if(!valid(state)){state=structuredClone(savedState);render();toast('Dados inválidos; alteração não salva.',true);return false;}
    const owner=account.id, snapshot=structuredClone(state), previous=revision;
    saving=true;$('workspace').inert=true;sync('Salvando…');
    try{
      let result;
      if(previous===null)result=await client.from('finance_states').insert({user_id:owner,payload:snapshot,revision:1}).select('revision').single();
      else result=await client.from('finance_states').update({payload:snapshot,revision:previous+1}).eq('user_id',owner).eq('revision',previous).select('revision').maybeSingle();
      if(result.error||!result.data)throw Error('Falha ou conflito de atualização');
      if(account?.id!==owner)return false;
      revision=result.data.revision;savedState=structuredClone(snapshot);render();sync('Dados salvos na nuvem');toast(message);if(celebrate)celebrateGoal();return true;
    }catch(err){if(account?.id===owner){state=structuredClone(savedState);render();sync('Alteração não salva');toast('Não foi possível salvar. Recarregue os dados da conta e tente novamente.',true);}return false;}
    finally{saving=false;$('workspace').inert=false;}
  }
  function navigate(view){if(!labels[view])return;document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==view);document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});$('page-title').textContent=labels[view];window.scrollTo(0,0);}
  document.querySelectorAll('[data-view],[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.view||b.dataset.go)));
  $('mes').value=today().slice(0,7);
  $('mes').addEventListener('change',()=>{if(!$('mes').value)$('mes').value=today().slice(0,7);render();});
  const monthNames=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  function updateMonthLabel(){const [y,m]=$('mes').value.split('-');$('month-text').textContent=(monthNames[Number(m)-1]||'Mês')+' de '+y;}
  function drawMonths(){const y=Number($('month-year').value);if(!Number.isInteger(y)||y<1900||y>9999)return;$('month-grid').innerHTML=monthNames.map((m,i)=>{const value=`${y}-${String(i+1).padStart(2,'0')}`;return `<button type="button" class="month-choice${$('mes').value===value?' chosen':''}" data-month="${value}" aria-pressed="${$('mes').value===value}">${m}</button>`;}).join('');}
  $('open-month').onclick=()=>{$('month-year').value=$('mes').value.split('-')[0];drawMonths();$('month-dialog').showModal();};
  $('month-year').oninput=()=>{if(!$('month-year').checkValidity())$('month-grid').replaceChildren();else drawMonths();};
  for(const [key,delta] of [['year-prev',-1],['year-next',1]])$(key).onclick=()=>{$('month-year').value=Math.min(9999,Math.max(1900,(Number($('month-year').value)||new Date().getFullYear())+delta));drawMonths();};
  function chooseMonth(value){$('mes').value=value;$('month-dialog').close();$('mes').dispatchEvent(new Event('change'));}
  $('month-grid').onclick=e=>{const b=e.target.closest('[data-month]');if(b)chooseMonth(b.dataset.month);};$('month-now').onclick=()=>chooseMonth(today().slice(0,7));updateMonthLabel();
  function sum(list,type){return list.filter(m=>m.type===type).reduce((s,m)=>s+m.value,0);}
  function linked(kind,ref){return state.movs.filter(m=>m.kind===kind&&m.ref===ref).reduce((s,m)=>s+m.value,0);}
  function monthList(month=$('mes').value){return state.movs.filter(m=>m.date.startsWith(month+'-')).sort((a,b)=>b.date.localeCompare(a.date));}
  function row(m,actions=false){return `<tr><td title="${safe(m.name)}"><strong>${safe(m.name)}</strong><br><small>${typeLabel[m.type]}</small></td><td>${safe(m.cat)}</td><td>${dateText(m.date)}</td><td class="${colors[m.type]}">${m.type==='receita'?'+':'−'} ${money(m.value)}</td>${actions?`<td><div class="actions"><button class="btn secondary small-btn" data-edit="${safe(m.id)}">Editar</button><button class="btn danger small-btn" data-remove-mov="${safe(m.id)}">Excluir</button></div></td>`:''}</tr>`;}
  const emptyRow = n => `<tr><td colspan="${n}" class="empty">Nenhum registro encontrado.</td></tr>`;
  function chart(){const [y,m]=$('mes').value.split('-').map(Number);const months=[];for(let i=5;i>=0;i--){const date=new Date(y,m-1-i,1);const list=monthList(dateLocal(date).slice(0,7));months.push({label:date.toLocaleDateString('pt-BR',{month:'short',year:'2-digit'}),inc:sum(list,'receita'),exp:sum(list,'despesa')});}const max=Math.max(1,...months.flatMap(x=>[x.inc,x.exp]));$('grafico').innerHTML=months.map(x=>`<div class="chart-col"><div class="bars"><div class="bar" style="height:${x.inc/max*100}%" title="Receitas: ${money(x.inc)}" aria-label="Receitas: ${money(x.inc)}"></div><div class="bar expense" style="height:${x.exp/max*100}%" title="Despesas: ${money(x.exp)}" aria-label="Despesas: ${money(x.exp)}"></div></div><span class="chart-label">${safe(x.label)}</span><span class="chart-values">${money(x.inc)}<br>${money(x.exp)}</span></div>`).join('');}
  function goalCard(x,kind,actions=true){const isDebt=kind==='debt', paid=linked(kind,x.id), rest=Math.max(0,x.value-paid), percent=Math.min(100,Math.floor(paid/x.value*100)), done=rest===0, late=!done&&x.date<today();return `<article class="goal-card"><span class="pill ${done?'done':late?'overdue':''}">${done?(isDebt?'Quitada':'Concluída'):late?(isDebt?'Vencida':'Prazo vencido'):(isDebt?'Em aberto':'Em andamento')}</span><h3>${safe(x.name)}</h3><strong class="amount">${money(isDebt?rest:paid)}</strong><small>${isDebt?'Saldo devedor':'Guardado'} · ${isDebt?'Inicial':'Objetivo'}: ${money(x.value)}</small><div class="progress ${isDebt?'debt':''}" role="progressbar" aria-label="Progresso" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><div style="width:${percent}%"></div></div><div class="goal-line"><span>${percent}% ${isDebt?'pago':'atingido'}</span><span>${dateText(x.date)}</span></div>${actions?`<div class="actions">${!isDebt||!done?`<button class="btn primary small-btn" data-oper="${kind}" data-ref="${safe(x.id)}">${isDebt?'Registrar pagamento':'Guardar dinheiro'}</button>`:''}<button class="btn secondary small-btn" data-target-edit="${kind}" data-ref="${safe(x.id)}">Editar</button><button class="btn secondary small-btn" data-history="${kind}" data-ref="${safe(x.id)}">Histórico</button><button class="btn danger small-btn" data-remove="${kind}" data-ref="${safe(x.id)}">Excluir</button></div>`:''}</article>`;}
  function renderMovs(){const query=$('busca').value.trim().toLowerCase(),type=$('filtro-tipo').value;const list=monthList().filter(m=>(type==='todos'||m.type===type)&&`${m.name} ${m.cat}`.toLowerCase().includes(query));$('lista-mov').innerHTML=list.length?list.map(m=>row(m,true)).join(''):emptyRow(5);}
  function render(){updateMonthLabel();const list=monthList(), inc=sum(list,'receita'),exp=sum(list,'despesa'),sav=sum(list,'reserva');countTo('saldo',inc-exp-sav);countTo('receitas',inc);countTo('despesas',exp);countTo('reservas',sav);countTo('total-dividas',state.debts.reduce((s,x)=>s+Math.max(0,x.value-linked('debt',x.id)),0));$('resumo-dividas').innerHTML=state.debts.length?state.debts.slice(0,4).map(x=>`<div class="summary-row"><span>${safe(x.name)}</span><strong>${money(x.value-linked('debt',x.id))}</strong></div>`).join(''):'<p class="empty">Nenhuma dívida cadastrada.</p>';$('resumo-metas').innerHTML=state.goals.length?state.goals.slice(0,3).map(x=>goalCard(x,'goal',false)).join(''):'<p class="empty">Nenhuma meta cadastrada.</p>';$('recentes').innerHTML=list.length?list.slice(0,5).map(x=>row(x)).join(''):emptyRow(4);$('lista-dividas').innerHTML=state.debts.length?state.debts.map(x=>goalCard(x,'debt')).join(''):'<p class="empty">Nenhuma dívida cadastrada.</p>';$('lista-metas').innerHTML=state.goals.length?state.goals.map(x=>goalCard(x,'goal')).join(''):'<p class="empty">Nenhuma meta cadastrada.</p>';chart();renderMovs();renderBudget(exp);}
  function resetMov(){ $('form-mov').reset();$('mov-id').value='';$('mov-data').value=today();$('titulo-mov').textContent='Nova movimentação';$('cancelar-edicao').hidden=true; }
  $('cancelar-edicao').addEventListener('click',resetMov);$('busca').addEventListener('input',renderMovs);$('filtro-tipo').addEventListener('change',renderMovs);
  $('form-mov').addEventListener('submit',e=>{e.preventDefault();const key=$('mov-id').value,name=$('mov-nome').value.trim(),value=cents($('mov-valor').value),date=$('mov-data').value,type=$('mov-tipo').value,cat=$('mov-cat').value;if(!stringOK(name)||!validMoney(value)||!dateOK(date)||!types.includes(type)){toast('Confira os campos.',true);return;}const m={id:key||id(),name,value,date,type,cat};if(key){const i=state.movs.findIndex(x=>x.id===key&&!x.kind);if(i<0)return;state.movs[i]=m;}else state.movs.push(m);$('mes').value=date.slice(0,7);resetMov();commit(key?'Movimentação atualizada.':'Movimentação cadastrada.');});
  const editingTargets={debt:null,goal:null};
  const targetKey=kind=>kind==='debt'?'debts':'goals';
  const targetPrefix=kind=>kind==='debt'?'div':'meta';
  const targetForm=kind=>kind==='debt'?'form-divida':'form-meta';
  function resetTarget(kind){editingTargets[kind]=null;$(targetForm(kind)).reset();$(kind+'-title').textContent=kind==='debt'?'Cadastrar dívida':'Criar meta financeira';$(kind+'-submit').textContent=kind==='debt'?'Cadastrar dívida':'Criar meta';$(kind+'-cancel').hidden=true;}
  function editTarget(kind,ref){const item=state[targetKey(kind)].find(x=>x.id===ref);if(!item)return;const pre=targetPrefix(kind);editingTargets[kind]=ref;$(`${pre}-nome`).value=item.name;$(`${pre}-valor`).value=(item.value/100).toFixed(2);$(`${pre}-data`).value=item.date;$(kind+'-title').textContent=kind==='debt'?'Editar dívida':'Editar meta financeira';$(kind+'-submit').textContent='Salvar alterações';$(kind+'-cancel').hidden=false;navigate(kind==='debt'?'dividas':'metas');}
  function createTarget(kind){const pre=targetPrefix(kind),name=$(`${pre}-nome`).value.trim(),value=cents($(`${pre}-valor`).value),date=$(`${pre}-data`).value,ref=editingTargets[kind];if(!stringOK(name)||!validMoney(value)||!dateOK(date)){toast('Confira os campos.',true);return;}const items=state[targetKey(kind)],item=items.find(x=>x.id===ref);if(ref&&!item){resetTarget(kind);return;}if(item&&kind==='debt'&&value<linked(kind,ref)){toast('O valor da dívida não pode ser menor que o total já pago.',true);return;}const completed=kind==='goal'&&item&&linked(kind,ref)<item.value&&linked(kind,ref)>=value;if(item)Object.assign(item,{name,value,date});else items.push({id:id(),name,value,date});resetTarget(kind);commit(item?'Registro atualizado.':kind==='debt'?'Dívida cadastrada.':'Meta criada.',!!completed);}
  for(const kind of ['debt','goal']){$(targetForm(kind)).addEventListener('submit',e=>{e.preventDefault();createTarget(kind);});$(kind+'-cancel').onclick=()=>resetTarget(kind);}
  function openOp(kind,ref,editId=null){const item=state[targetKey(kind)].find(x=>x.id===ref);if(!item)return;const old=editId?state.movs.find(x=>x.id===editId&&x.kind===kind&&x.ref===ref):null;if(editId&&!old)return;operation={kind,ref,editId};$('form-operacao').reset();$('modal-titulo').textContent=old?(kind==='debt'?'Editar pagamento':'Editar aporte'):(kind==='debt'?'Registrar pagamento':'Guardar dinheiro');$('modal-desc').textContent=item.name;$('op-data').value=old?.date||today();$('op-valor').value=old?(old.value/100).toFixed(2):'';$('op-valor').max=kind==='debt'?((item.value-linked(kind,ref)+(old?.value||0))/100).toFixed(2):'99999999';$('modal').showModal();}
  $('fechar').addEventListener('click',()=>$('modal').close());
  $('form-operacao').addEventListener('submit',e=>{e.preventDefault();if(!operation)return;const {kind,ref,editId}=operation,item=state[targetKey(kind)].find(x=>x.id===ref),old=editId?state.movs.find(x=>x.id===editId):null,value=cents($('op-valor').value),date=$('op-data').value,paid=linked(kind,ref),available=item?item.value-paid+(old?.value||0):0;if(!item||editId&&!old||!validMoney(value)||!dateOK(date)||kind==='debt'&&value>available){toast('Valor ou data inválidos.',true);return;}const debt=kind==='debt',completed=!debt&&paid<item.value&&paid-(old?.value||0)+value>=item.value;const m={id:editId||id(),kind,ref,value,date,type:debt?'despesa':'reserva',name:`${debt?'Pagamento':'Aporte'}: ${item.name}`.slice(0,100),cat:debt?'Dívidas':'Metas'};if(old)Object.assign(old,m);else state.movs.push(m);$('modal').close();operation=null;commit(completed?'Parabéns! Você concluiu uma meta financeira!':old?'Movimentação atualizada.':debt?'Pagamento registrado.':'Aporte registrado.',completed);});
  let deleteTarget=null;
  function openDelete(kind,ref){const item=state[targetKey(kind)].find(x=>x.id===ref);if(!item)return;deleteTarget={kind,ref};const records=state.movs.filter(x=>x.kind===kind&&x.ref===ref);$('delete-name').textContent=item.name;$('delete-count').textContent=records.length?`${records.length} movimentação(ões), total de ${money(records.reduce((s,x)=>s+x.value,0))}. Manter preserva o histórico e o saldo; estornar remove os lançamentos e recalcula os saldos dos meses afetados.`:'Nenhuma movimentação vinculada.';$('delete-keep').textContent=records.length?'Excluir e manter movimentações':'Confirmar exclusão';$('delete-reverse').hidden=!records.length;$('delete-dialog').showModal();}
  function applyDelete(reverse){if(!deleteTarget)return;const {kind,ref}=deleteTarget;state[targetKey(kind)]=state[targetKey(kind)].filter(x=>x.id!==ref);if(reverse)state.movs=state.movs.filter(x=>!(x.kind===kind&&x.ref===ref));else for(const m of state.movs){if(m.kind===kind&&m.ref===ref){delete m.kind;delete m.ref;}}if(editingTargets[kind]===ref)resetTarget(kind);$('delete-dialog').close();deleteTarget=null;commit(reverse?'Registro excluído e lançamentos estornados.':'Registro excluído; histórico preservado.');}
  $('delete-keep').onclick=()=>applyDelete(false);$('delete-reverse').onclick=()=>applyDelete(true);
  function openHistory(kind,ref){const item=state[targetKey(kind)].find(x=>x.id===ref);if(!item)return;$('history-title').textContent=item.name+' — histórico';const records=state.movs.filter(x=>x.kind===kind&&x.ref===ref).sort((a,b)=>b.date.localeCompare(a.date));$('history-content').innerHTML=records.length?records.map(m=>`<div class="history-row"><div><strong>${money(m.value)}</strong><small>${dateText(m.date)}</small></div><div class="actions"><button class="btn secondary small-btn" data-edit="${safe(m.id)}">Editar</button><button class="btn danger small-btn" data-remove-mov="${safe(m.id)}">Estornar</button></div></div>`).join(''):'<p class="empty">Nenhum lançamento vinculado.</p>';$('history-dialog').showModal();}
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.close){$(d.close).close();return;}if(d.edit){const m=state.movs.find(x=>x.id===d.edit);if(!m)return;if($('history-dialog').open)$('history-dialog').close();if(m.kind){openOp(m.kind,m.ref,m.id);return;}navigate('movimentos');$('mov-id').value=m.id;$('mov-nome').value=m.name;$('mov-valor').value=(m.value/100).toFixed(2);$('mov-data').value=m.date;$('mov-tipo').value=m.type;if(!Array.from($('mov-cat').options).some(o=>o.value===m.cat))$('mov-cat').add(new Option(m.cat,m.cat));$('mov-cat').value=m.cat;$('titulo-mov').textContent='Editar movimentação';$('cancelar-edicao').hidden=false;}if(d.removeMov){const m=state.movs.find(x=>x.id===d.removeMov);if(!m||!confirm('Excluir esta movimentação? O saldo e os totais vinculados serão recalculados.'))return;if($('history-dialog').open)$('history-dialog').close();state.movs=state.movs.filter(x=>x.id!==m.id);if($('mov-id').value===m.id)resetMov();commit('Movimentação excluída.');}if(d.oper)openOp(d.oper,d.ref);if(d.targetEdit)editTarget(d.targetEdit,d.ref);if(d.history)openHistory(d.history,d.ref);if(d.remove)openDelete(d.remove,d.ref);});
  $('backup').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`fincontrol-backup-${today()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  $('importar').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>10*1024*1024)throw Error();const d=JSON.parse(await file.text());if(!valid(d))throw Error();if(!confirm('Substituir todos os dados atuais pelo backup?'))return;state=d;resetMov();resetTarget('debt');resetTarget('goal');commit('Backup importado.');}catch(err){toast('Arquivo de backup inválido.',true);}});
  $('demo').addEventListener('click',()=>{if(confirm('Substituir todos os dados por dados fictícios?')){state=demo();resetMov();resetTarget('debt');resetTarget('goal');commit('Demonstração restaurada.');}});$('limpar').addEventListener('click',()=>{if(confirm('Apagar todos os registros? Exporte um backup antes se necessário.')){state=blank();resetMov();resetTarget('debt');resetTarget('goal');commit('Dados apagados.');}});
  setTheme(document.documentElement.dataset.theme==='dark');
  $('theme-toggle').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme!=='dark',true));
  function renderBudget(exp){const limit=state.budgets?.[$('mes').value]||0;$('budget-value').value=limit?(limit/100).toFixed(2):'';$('budget-bar').style.width=limit?Math.min(100,exp/limit*100)+'%':'0%';$('budget-status').textContent=limit?money(limit):'Não definido';$('budget-text').textContent=limit?`${money(exp)} gastos · ${exp>limit?'Excedido em '+money(exp-limit):'Disponível '+money(limit-exp)}`:'Defina um limite para acompanhar seus gastos.';}
  $('budget-form').addEventListener('submit',e=>{e.preventDefault();const n=cents($('budget-value').value);if(n!==0&&!validMoney(n))return;state.budgets??={};if(n===0)delete state.budgets[$('mes').value];else state.budgets[$('mes').value]=n;commit('Orçamento atualizado.');});
  $('csv').addEventListener('click',()=>{const cell=x=>{let v=String(x);if(/^\s*[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};const rows=[['Data','Tipo','Descrição','Categoria','Valor (R$)'],...state.movs.map(x=>[x.date,typeLabel[x.type],x.name,x.cat,(x.value/100).toFixed(2).replace('.',',')])];const url=URL.createObjectURL(new Blob(['\uFEFF',rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='fincontrol-movimentacoes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  $('refresh-data').addEventListener('click',()=>location.reload());
  let mode='login', recovery=false, loading=false, authBusy=false, generation=0;
  const redirect=location.origin+location.pathname;
  function authMessage(text,error=false){$('auth-message').textContent=text;$('auth-message').classList.toggle('error',error);}
  function authMode(next){mode=next;const sign=next==='signup', forgot=next==='forgot', reset=next==='reset';$('auth-name-wrap').hidden=!sign;$('auth-name').required=sign;$('auth-email-wrap').hidden=reset;$('auth-email').required=!reset;$('auth-password-wrap').hidden=forgot;$('auth-password').required=!forgot;$('auth-password').autocomplete=sign||reset?'new-password':'current-password';$('auth-password').value='';$('auth-title').textContent=sign?'Crie sua conta':forgot?'Recupere sua senha':reset?'Escolha uma nova senha':'Entre na sua conta';$('auth-submit').textContent=sign?'Cadastrar':forgot?'Enviar link':reset?'Salvar nova senha':'Entrar';$('auth-links').hidden=next!=='login';$('auth-back').hidden=next==='login';authMessage('');}
  function authEnabled(enabled){$('auth-submit').disabled=!enabled;$('auth-switch').disabled=!enabled;$('auth-forgot').disabled=!enabled;$('auth-back').disabled=!enabled;}
  function lockScreen(){generation++;account=null;state=blank();savedState=blank();revision=null;$('workspace').hidden=true;$('auth-screen').hidden=false;for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();operation=null;deleteTarget=null;$('history-content').replaceChildren();$('history-title').textContent='Histórico vinculado';$('delete-name').textContent='';$('delete-count').textContent='';$('toast').textContent='';$('toast').className='';resetTarget('debt');resetTarget('goal');for(const c of counts.values())if(c.frame)cancelAnimationFrame(c.frame);counts.clear();$('confetti').replaceChildren();$('startup').hidden=true;render();resetMov();for(const form of ['form-divida','form-meta','form-operacao'])$(form).reset();$('modal-desc').textContent='';$('profile-name').textContent='Usuário';$('profile-initial').textContent='U';$('account-email').textContent='';$('welcome-name').textContent='BEM-VINDO!';}
  async function openAccount(session){if(loading||recovery||!session?.user)return;if(account?.id===session.user.id)return;lockScreen();const token=generation;loading=true;authEnabled(false);authMessage('Carregando sua conta…');try{const {data:verified,error:authError}=await client.auth.getUser();if(authError||verified.user?.id!==session.user.id)throw Error();const user=verified.user;const {data,error}=await client.from('finance_states').select('payload,revision').eq('user_id',user.id).maybeSingle();if(token!==generation)return;if(error||data&&!valid(data.payload))throw Error();state=data?data.payload:blank();savedState=structuredClone(state);revision=data?.revision??null;account=user;const name=String(user.user_metadata?.display_name||user.email?.split('@')[0]||'Usuário').slice(0,60);$('profile-name').textContent=name;$('profile-initial').textContent=name[0].toUpperCase();$('welcome-name').textContent='BEM-VINDO, '+name.toUpperCase()+'!';$('account-email').textContent=user.email||'';$('auth-form').reset();$('auth-screen').hidden=true;$('workspace').hidden=false;navigate('dashboard');$('mes').value=today().slice(0,7);$('startup').classList.remove('leaving');startIntro();resetMov();render();sync('Dados da conta carregados');}catch(err){if(token===generation){authMessage('Não foi possível carregar os dados. Confira a configuração e tente entrar novamente.',true);}}finally{loading=false;authEnabled(true);}}
  $('auth-switch').onclick=()=>authMode('signup');$('auth-forgot').onclick=()=>authMode('forgot');$('auth-back').onclick=async()=>{if(recovery){await client.auth.signOut({scope:'local'});location.replace(redirect);return;}authMode('login');};
  $('auth-form').addEventListener('submit',async e=>{e.preventDefault();if(!client||authBusy)return;authBusy=true;authEnabled(false);authMessage('Processando…');const email=$('auth-email').value.trim(),password=$('auth-password').value;try{let result;if(mode==='signup'){const name=$('auth-name').value.trim();if(!name)throw Error('Informe seu nome.');result=await client.auth.signUp({email,password,options:{data:{display_name:name},emailRedirectTo:redirect}});if(result.error)throw result.error;if(result.data.session)await openAccount(result.data.session);else{authMode('login');authMessage('Confira seu e-mail para confirmar o cadastro.');}}else if(mode==='forgot'){result=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect});if(result.error)throw result.error;authMode('login');authMessage('Se a conta existir, você receberá um link por e-mail.');}else if(mode==='reset'){result=await client.auth.updateUser({password});if(result.error)throw result.error;await client.auth.signOut({scope:'local'});location.replace(redirect);}else{result=await client.auth.signInWithPassword({email,password});if(result.error)throw result.error;await openAccount(result.data.session);}}catch(err){authMessage(mode==='login'?'Não foi possível entrar. Confira e-mail, senha e confirmação do cadastro.':'Não foi possível concluir. Confira os campos e a configuração de e-mail do serviço.',true);}finally{authBusy=false;authEnabled(true);}});
  $('signout').onclick=async()=>{if(saving)return;const {error}=await client.auth.signOut({scope:'local'});if(error){toast('Não foi possível sair. Tente novamente.',true);return;}location.replace(redirect);};
  async function initAuth(){authMode('login');authEnabled(false);const cfg=window.FINCONTROL_CONFIG;if(!cfg||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url)||!/^sb_publishable_/.test(cfg.key)||!window.supabase){authMessage('Configuração pendente. Conecte o Supabase seguindo o guia de instalação.',true);return;}try{client=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});client.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'){recovery=true;lockScreen();authMode('reset');authEnabled(true);return;}if(event==='SIGNED_OUT'){lockScreen();recovery=false;authMode('login');return;}if(event==='SIGNED_IN'&&account&&account.id!==session?.user?.id){location.reload();return;}if((event==='INITIAL_SESSION'||event==='SIGNED_IN')&&session&&!recovery)setTimeout(()=>openAccount(session),0);});const {data,error}=await client.auth.getSession();if(error)throw error;if(data.session&&!recovery)await openAccount(data.session);else authEnabled(true);}catch(e){authMessage('Não foi possível conectar ao serviço. Tente atualizar a página.',true);authEnabled(true);}}
  initAuth();
})();
