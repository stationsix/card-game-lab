import {createGame,createLocalGame,act,nextRound,scoreHand,bustProbability,botDecision,ROUND_COUNT,RANK_COUNTS,POWERS,remainingCounts,potentialScore,publicScore,securedPoints,powerBonus,publicPowerBonus,adjacentPairs,milestoneBonus,actorIndex,secretPower,powerState,reserveCount,canPlay} from './engine.js?v=8';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let game=createGame(),timer=null,shownHuman=0,expanded=new Set(),handoffRecipient=null,returnTo=null,inspectedIndex=null;
const colors=['#fbd983','#ffb6bf','#a4e0b5','#a4d9f8','#d7b5f6','#ffc080','#beb7f8','#f7a5a1','#f8dc72','#99dcd2'];
const motifs=['☽','✦','❈','❧','✧','☀','♜','✺','✶','❖'];
function art(n,klass=''){
 const extra=n>=12,k=extra?n-12:n,x=extra?k%2*100:k%4*100/3,y=extra?Math.floor(k/2)*100:Math.floor(k/4)*50;
 return '<span class="atlas '+(extra?'new-atlas ':'')+klass+'" style="--x:'+x+'%;--y:'+y+'%" aria-hidden="true"></span>';
}
function card(n,extra='',state='',inspectIndex=null){
 if(typeof n==='string'){
  const p=POWERS[n],tag=inspectIndex===null?'div':'button',attrs=inspectIndex===null?'':' type="button" data-power-index="'+inspectIndex+'"';
  return '<'+tag+attrs+' class="playing-card power-card '+n+' '+extra+(state==='SPENT'?' spent':'')+'" title="'+esc(p.description)+'" aria-label="'+p.name+': '+esc(p.description)+(state?' ('+state.toLowerCase()+')':'')+'"><span class="power-title">'+p.name+'</span>'+art(p.art,'power-art')+'<span class="power-footer">'+(state||'POWER')+'</span>'+(state==='SPENT'?'<span class="spent-mark" aria-hidden="true">×</span>':'')+'</'+tag+'>';
 }
 return '<div class="playing-card '+extra+'" style="--card-color:'+colors[n-1]+'" aria-label="Card '+n+'"><span class="corner">'+n+'</span><span class="motif">'+motifs[n-1]+'</span><b>'+n+'</b><span class="corner tail">'+n+'</span></div>';
}
function cardBack(){return '<div class="playing-card secret-back" aria-label="Hidden power">'+art(15,'secret-art')+'</div>';}
function cards(hand){return hand.map((n,i)=>card(n,hand.indexOf(n)!==i?'duplicate':'')).join('');}
function spread(p,interactive=false,privateView=false){
 return cards(p.hand)+p.powers.map((n,i)=>secretPower(n)&&powerState(p,i)==='HELD'?(privateView?card(n,'','HELD',interactive?i:null):''):card(n,'',powerState(p,i),interactive?i:null)).join('')+(!privateView?Array.from({length:reserveCount(p)},cardBack).join(''):'');
}
function privateReserve(p,interactive){return p.powers.map((n,i)=>secretPower(n)&&powerState(p,i)==='HELD'?card(n,'','HELD',interactive?i:null):'').join('');}
function publicHand(p,interactive){return cards(p.hand)+p.powers.map((n,i)=>secretPower(n)&&powerState(p,i)==='HELD'?'':card(n,'',powerState(p,i),interactive?i:null)).join('');}
function modalOpen(){return ['handoff','draw-reveal','inspect-card','lockout-notice','settings','help','setup-dialog'].some(id=>$(id).open);}
function status(p){return p.status==='busted'?'Busted':p.status==='banked'?'Banked':p.forcedDraw?'Hexed':'In play';}
function currentViewer(){return game.mode==='local'?shownHuman:0;}
function isPrivate(){return !$('handoff').open;}
function displayScore(p,i){return isPrivate()&&i===currentViewer()?potentialScore(p):publicScore(p);}
function renderChoice(p,mine){
 const choice=$('choice');choice.hidden=!mine||!game.pending||game.pending.type==='attack'||$('handoff').open;
 if(choice.hidden){choice.innerHTML='';return;}
 const type=game.pending.type,power=POWERS[type];
 const head='<div class="choice-head">'+card(type)+'<div><h3>'+power.name+'</h3><p>'+esc(power.description)+'</p></div></div>';
 if(type==='vault')choice.innerHTML=head+'<div class="choice-buttons">'+p.hand.map(n=>'<button class="secondary" data-action="vault:'+n+'">Vault '+n+'</button>').join('')+'</div>';
 if(type==='lock'||type==='hex')choice.innerHTML=head+'<div class="choice-buttons">'+game.players.map((r,i)=>i!==actorIndex(game)&&r.status==='active'?'<button class="secondary" data-action="'+type+':'+i+'">'+art(r.portrait,'choice-avatar')+esc(r.name)+'</button>':'').join('')+'</div>';
 if(type==='hex')choice.innerHTML+='<button class="secondary cancel-hex" data-action="cancel-hex">Keep Hex for later</button>';
 if(type==='compass')choice.innerHTML=head+'<div class="peek">'+card(game.deck.at(-1))+'<div><button class="primary" data-action="keep">Draw it</button><button class="secondary" data-action="tuck">Send to bottom</button></div></div>';
 if(type==='clover')choice.innerHTML=head+'<div class="clover-choice">'+[game.deck.at(-1),game.deck.at(-2)].map((n,i)=>'<button type="button" class="clover-card" data-action="clover:'+i+'">'+card(n)+'<span>Keep this</span></button>').join('')+'</div>';
}
function render(){
 const playing=game.phase==='playing',index=currentViewer(),p=game.players[index],actor=actorIndex(game),active=game.players[actor],privateView=isPrivate(),mine=playing&&actor===index&&p.human&&privateView,canAct=mine&&!game.pending&&!modalOpen();
 $('round').textContent=game.round+' / '+ROUND_COUNT;$('deck').textContent=game.deck.length+' cards';$('mode-label').textContent=game.mode==='local'?'Pass & play':'Solo';
 $('opponents').innerHTML=game.players.map((r,i)=>{
  const open=expanded.has(i),activeClass=playing&&actor===i?' active':'',points=publicScore(r);
  return '<article class="rival'+activeClass+'"><button class="player-summary" type="button" data-player="'+i+'" aria-expanded="'+open+'">'+art(r.portrait,'portrait')+'<span class="player-name"><b>'+esc(r.name)+'</b><small>'+status(r)+'</small></span><span class="player-total"><b>'+r.total+'</b><small>TOTAL</small></span></button><div class="mini-hand">'+(spread(r)||'<span class="muted">No cards yet</span>')+'</div><div class="rival-points">'+points+' round pts'+(r.vault.length?' · '+securedPoints(r)+' protected':'')+(reserveCount(r)?' · '+reserveCount(r)+' hidden':'')+'</div>'+(open?'<div class="player-info"><b>'+esc(r.style)+'</b><div>Public round points: '+points+'</div><div>Vault: '+securedPoints(r)+' pts'+(r.vault.length?' ('+r.vault.join(', ')+')':'')+'</div><div>Power bonus: '+(r.status==='active'?publicPowerBonus(r):0)+' pts</div><div>Hidden powers: '+reserveCount(r)+' · Lanterns: '+r.lanterns+'</div><div>Pending vaults: '+r.vaultTokens+' · Forced draws: '+r.forcedDraw+'</div></div>':'')+'</article>';
 }).join('');
 $('hand-label').textContent=privateView?(game.mode==='local'?p.name.toUpperCase()+'’S HAND':'YOUR HAND'):'PRIVATE HAND';
 $('hand').innerHTML=privateView?(publicHand(p,mine&&!modalOpen())||'<div class="empty">Your number and public power cards will appear here.</div>'):'';
 $('reserve').hidden=!privateView||!reserveCount(p);$('reserve-cards').innerHTML=privateView?privateReserve(p,mine&&!modalOpen()):'';
 $('points').textContent=privateView?displayScore(p,index):'—';
 $('vault').hidden=!privateView||(!p.vault.length&&!p.vaultTokens);
 $('vault').innerHTML=privateView?'<div><strong>Vault</strong><small>'+securedPoints(p)+' guaranteed pts</small>'+(p.vaultTokens?'<small>'+p.vaultTokens+' upcoming number(s) protected</small>':'')+'</div><div class="mini-hand">'+p.vault.map(n=>card(n,'protected')).join('')+'</div>':'';
 const remaining=remainingCounts(game);
 $('tracker-total').textContent=game.deck.length+' left';
 $('tracker').innerHTML=remaining.map((count,i)=>'<div class="tracker-rank'+(privateView&&p.hand.includes(i+1)?' matching':'')+(count===0?' exhausted':'')+'"><b>'+(i+1)+'</b><span>'+count+'/'+RANK_COUNTS[i]+'</span></div>').join('');
 $('power-tracker').innerHTML=Object.entries(POWERS).map(([key,power])=>'<div>'+art(power.art,'tracker-art')+'<span>'+power.name+'</span><b>'+power.count+'</b></div>').join('');
 const bonus=p.status==='busted'?0:adjacentPairs(p.hand)*3, milestone=p.status==='busted'?0:milestoneBonus(p.hand);
 const info=p.status==='busted'?'Busted — vaulted points survive':(bonus?'+'+bonus+' adjacency. ':'')+(milestone?'+'+milestone+' Highline milestone. ':'')+(powerBonus(p)?'+'+powerBonus(p)+' power bonus. ':'')+(p.wards?p.wards+' Ward(s) ready. ':'')+(p.chances?p.chances+' Second Chance ready. ':'')+(!bonus&&!milestone&&!powerBonus(p)&&!p.wards&&!p.chances&&$('tips').checked?'Build consecutive pairs for bonus points.':'');
 $('bonus').textContent=privateView?info:'';
 $('bonus').hidden=!$('bonus').textContent;
 const chance=bustProbability(game,index);$('risk').hidden=!privateView||!$('hint').checked||!playing||p.status!=='active'||!!game.pending;
 $('chance').textContent=privateView?Math.round(chance*100)+'%':'';$('meter').style.width=privateView?chance*100+'%':'0%';$('meter').style.background=chance>.35?'#e05374':chance>.2?'#efad49':'#43aa83';
 let message=mine?game.pending?'Choose your power':game.mode==='local'?p.name+'’s move':'Your move':playing?active.name+' is playing…':game.phase==='roundEnd'?'Round complete':'Game complete';
 $('turn-detail').textContent=!privateView?'':playing&&p.status!=='active'?p.name+' '+(p.status==='banked'?'banked':'busted and kept')+' '+p.roundPoints+' points. Others are still playing.':playing&&mine?(game.pending?'Resolve your power.':p.forcedDraw?'Hexed! You must draw instead of banking.':$('tips').checked?'Draw or bank before fortune turns.':''):'';
 if(game.phase==='finished'){const max=Math.max(...game.players.map(r=>r.total)),w=game.players.filter(r=>r.total===max);message=w.length>1?'Tie: '+w.map(r=>r.name).join(' & '):w[0].name+' wins!';}
 $('message').textContent=message;
 $('draw').disabled=!canAct;$('bank').disabled=!canAct||p.forcedDraw>0;$('draw').hidden=!playing;$('bank').hidden=!playing;
 $('next').hidden=playing;$('next').innerHTML=game.phase==='finished'?'Play again <span>→</span>':'Next round <span>→</span>';
 const reveal=game.revealed;
 $('last-draw').innerHTML=reveal?'<span>Last draw: <b>'+esc(game.players[reveal.player].name)+'</b></span><span class="draw-tag">'+(typeof reveal.card==='number'?reveal.card:secretPower(reveal.card)&&(!privateView||reveal.player!==index)?'Hidden power':POWERS[reveal.card].name)+'</span>':'';
 renderChoice(p,mine);
 $('scores').innerHTML=[...game.players].sort((a,b)=>b.total-a.total).map(r=>'<div class="score-row"><span>'+art(r.portrait,'score-avatar')+esc(r.name)+'</span><b>'+r.total+'</b></div>').join('');
 $('logs').innerHTML=game.logs.slice(0,9).map(s=>'<li>'+esc(s)+'</li>').join('');
 $('deck-tracker').hidden=!$('tracker-option').checked;
}
function openHandoff(recipient,returning=false){
 handoffRecipient=recipient;
 $('handoff-art').innerHTML=art(game.players[recipient].portrait,'handoff-portrait');
 $('handoff-title').textContent=(returning?'Pass back to ':'Pass to ')+game.players[recipient].name;
 if(!$('handoff').open)$('handoff').showModal();
 render();
}
function showAttack(){
 const {source,player,attack,reflected}=game.pending,p=game.players[player];
 $('lockout-title').textContent=p.name+(attack==='lock'?', you’ve been locked out!':', you’ve been hexed!');
 $('lockout-card').innerHTML=card(attack);
 $('lockout-summary').textContent=game.players[source].name+(reflected?' reflected ':' played ')+POWERS[attack].name+'. '+(attack==='lock'?'Bank now or take one final draw, then bank if you survive.':'You must draw on your next turn.');
 $('attack-actions').innerHTML=(attack==='lock'?'<button class="primary" data-reaction="lock-bank">Bank now</button>'+(!game.finalBank.includes(player)&&game.deck.length?'<button class="secondary" data-reaction="lock-draw">Draw one last card</button>':'')+'':'<button class="primary" data-reaction="accept">Accept Hex</button>')+(!reflected&&p.mirrors&&game.players[source].status==='active'?'<button class="secondary mirror-action" data-reaction="reflect">'+art(13,'choice-avatar')+' Reflect with Mirror</button>':'');
 $('lockout-notice').showModal();render();
}
function schedule(){
 clearTimeout(timer);
 if(modalOpen()){render();return;}
 const actor=actorIndex(game);
 if(game.mode==='local'){
  const recipient=returnTo!==null?returnTo:game.phase==='playing'?actor:null;
  if(recipient!==null&&recipient!==shownHuman){openHandoff(recipient,returnTo!==null);return;}
  returnTo=null;
 }
 if(game.phase==='playing'&&game.pending?.type==='attack'&&game.players[actor].human){showAttack();return;}
 render();
 if(game.phase==='playing'&&!game.players[actor].human){timer=setTimeout(()=>perform(botDecision(game)),game.players[0].status==='active'?650:1000);}
}
function showDrawReveal(before){
 const {player,card:n,saved}=game.revealed,p=game.players[player],prior=before.players[player];
 const busted=p.status==='busted',banked=p.status==='banked',vaulted=p.vault.length>prior.vault.length;
 const title=saved==='ward'?'Ward protected you!':saved==='chance'?'Second Chance saved you!':busted?'Busted!':p.name+' drew '+(typeof n==='number'?n:POWERS[n].name);
 $('reveal-title').textContent=title;
 $('reveal-card').innerHTML=saved?card(saved,'','SPENT'):card(n,busted?'duplicate':'');
 $('reveal-summary').textContent=saved==='ward'?'Your Ward absorbed the duplicate '+n+' and has been spent. Your hand is safe.':saved==='chance'?'Second Chance absorbed the duplicate '+n+' and banked your surviving hand.':busted?'A duplicate! You kept '+p.roundPoints+' protected points.':typeof n==='string'?POWERS[n].description:vaulted?'This card is protected in your Vault.':banked?'Your hand was banked.':'Added to your hand.';
 $('reveal-points').textContent=potentialScore(p)+' '+(p.status==='active'?'round points':'points banked');
 const next=actorIndex(game);
 $('reveal-continue').textContent=game.pending&&next===player?'Resolve power':game.phase!=='playing'?'Continue':next!==shownHuman?'Pass to '+game.players[next].name:'Continue';
 $('draw-reveal').classList.toggle('is-bust',busted);
 $('draw-reveal').showModal();render();
}
function perform(action){
 const before=game;game=act(game,action);if(game===before){schedule();return;}
 if(game.mode==='local'&&game.phase!=='playing'&&before.pending?.type==='attack'&&before.pending.attack==='lock')returnTo=before.pending.source;
 if(game.revealed&&game.revealed!==before.revealed){
  const i=game.revealed.player;
  if(game.players[i].human&&(game.mode==='local'||game.revealed.saved)){showDrawReveal(before);return;}
 }
 schedule();
}
function human(action){
 const i=actorIndex(game);
 if(game.phase!=='playing'||!game.players[i].human||modalOpen()||i!==currentViewer())return;
 perform(action);
}
function inspectPower(i){
 if(game.phase!=='playing'||actorIndex(game)!==currentViewer()||!game.players[currentViewer()].human||modalOpen())return;
 const p=game.players[currentViewer()],n=p.powers[i];if(!POWERS[n])return;
 const state=powerState(p,i);inspectedIndex=i;
 $('inspect-title').textContent=POWERS[n].name;$('inspect-art').innerHTML=card(n,'',state);
 $('inspect-description').textContent=POWERS[n].description;
 $('inspect-status').textContent=state==='SPENT'?'Spent — already used this round.':state==='HELD'?'Private reserve — rivals cannot see this card.':'';
 $('inspect-play').hidden=!(state==='HELD'&&canPlay(game,currentViewer(),n));
 $('inspect-play').textContent='Play '+POWERS[n].name+' as my turn';
 $('inspect-card').showModal();
}
function closeInspect(){$('inspect-card').close();inspectedIndex=null;$('inspect-title').textContent='';$('inspect-description').textContent='';$('inspect-status').textContent='';$('inspect-art').innerHTML='';}
for(const id of ['hand','reserve-cards'])$(id).addEventListener('click',e=>{const b=e.target.closest('button[data-power-index]');if(b)inspectPower(Number(b.dataset.powerIndex));});
$('inspect-art').addEventListener('click',closeInspect);
$('inspect-close').addEventListener('click',closeInspect);
$('inspect-card').addEventListener('cancel',e=>{e.preventDefault();closeInspect();});
$('inspect-play').addEventListener('click',()=>{const p=game.players[currentViewer()],n=p.powers[inspectedIndex];if(inspectedIndex!==null&&powerState(p,inspectedIndex)==='HELD'&&canPlay(game,currentViewer(),n)){closeInspect();human('play-'+n);}});
$('attack-actions').addEventListener('click',e=>{const b=e.target.closest('button[data-reaction]');if(b&&game.pending?.type==='attack'&&actorIndex(game)===currentViewer()){$('lockout-notice').close();$('attack-actions').innerHTML='';$('lockout-card').innerHTML='';$('lockout-summary').textContent='';$('lockout-title').textContent='';perform(b.dataset.reaction);}});
$('lockout-notice').addEventListener('cancel',e=>e.preventDefault());
$('reveal-continue').addEventListener('click',()=>{$('draw-reveal').close();$('reveal-card').innerHTML='';$('reveal-title').textContent='';$('reveal-summary').textContent='';$('reveal-points').textContent='';schedule();});
$('draw-reveal').addEventListener('cancel',e=>e.preventDefault());
$('draw').addEventListener('click',()=>human('draw'));$('bank').addEventListener('click',()=>human('bank'));
$('choice').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b)human(b.dataset.action);});
$('opponents').addEventListener('click',e=>{const b=e.target.closest('button[data-player]');if(b){const i=Number(b.dataset.player);expanded.has(i)?expanded.delete(i):expanded.add(i);render();$('opponents').querySelector('[data-player="'+i+'"]')?.focus();}});
$('next').addEventListener('click',()=>{if(game.phase==='finished')openSetup();else{game=nextRound(game);schedule();}});
function setupFields(){const local=$('game-mode').value==='local';$('name-two-field').hidden=!local;$('name-two').required=local;$('rival-field').hidden=local;}
function openSetup(){clearTimeout(timer);$('setup-error').textContent='';$('game-mode').value=game.mode;$('name-one').value=game.players[0].name;if(game.mode==='local')$('name-two').value=game.players[1].name;else $('rivals').value=String(game.players.length-1);setupFields();$('setup-dialog').showModal();render();}
$('reset').addEventListener('click',openSetup);$('game-mode').addEventListener('change',setupFields);
$('cancel-setup').addEventListener('click',()=>{$('setup-dialog').close();schedule();});
$('setup-dialog').addEventListener('cancel',e=>{e.preventDefault();$('setup-dialog').close();schedule();});
$('setup-form').addEventListener('submit',e=>{e.preventDefault();try{const next=$('game-mode').value==='local'?createLocalGame([$('name-one').value,$('name-two').value]):createGame(Number($('rivals').value),Math.random,$('name-one').value);clearTimeout(timer);game=next;expanded=new Set();shownHuman=0;returnTo=null;handoffRecipient=null;$('setup-dialog').close();schedule();}catch(err){$('setup-error').textContent=err.message;}});
$('ready').addEventListener('click',()=>{shownHuman=handoffRecipient??actorIndex(game);handoffRecipient=null;$('handoff').close();returnTo=null;schedule();});
$('handoff').addEventListener('cancel',e=>e.preventDefault());
function loadSettings(){
 try{const saved=JSON.parse(localStorage.getItem('highline-settings')||'{}');for(const key of ['hint','tips','tracker-option'])if(typeof saved[key]==='boolean')$(key).checked=saved[key];}catch{}
}
function saveSettings(){try{localStorage.setItem('highline-settings',JSON.stringify(Object.fromEntries(['hint','tips','tracker-option'].map(k=>[k,$(k).checked]))));}catch{}render();}
for(const id of ['hint','tips','tracker-option'])$(id).addEventListener('change',saveSettings);
$('settings-button').addEventListener('click',()=>{clearTimeout(timer);$('settings').showModal();render();});
$('settings-close').addEventListener('click',()=>{$('settings').close();schedule();});
$('settings').addEventListener('cancel',e=>{e.preventDefault();$('settings').close();schedule();});
$('help-powers').innerHTML=Object.entries(POWERS).map(([key,p])=>'<div class="help-power">'+card(key)+'<div><strong>'+p.name+' ('+p.count+')</strong><p>'+esc(p.description)+'</p></div></div>').join('');
$('rules').addEventListener('click',()=>{clearTimeout(timer);$('help').showModal();render();});
$('closeHelp').addEventListener('click',()=>{$('help').close();schedule();});
$('help').addEventListener('cancel',e=>{e.preventDefault();$('help').close();schedule();});
loadSettings();schedule();
