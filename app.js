import {createGame,createLocalGame,act,nextRound,scoreHand,bustProbability,botDecision,ROUND_COUNT,RANK_COUNTS,POWERS,remainingCounts,remainingPowers,potentialScore,securedPoints,powerBonus} from './engine.js?v=6';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let game=createGame(),timer=null,shownHuman=0,expanded=new Set();
const colors=['#fbd983','#ffb6bf','#a4e0b5','#a4d9f8','#d7b5f6','#ffc080','#beb7f8','#f7a5a1','#f8dc72','#99dcd2'];
const motifs=['☽','✦','❈','❧','✧','☀','♜','✺','✶','❖'];
function art(n,klass=''){return '<span class="atlas '+klass+'" style="--x:'+(n%4)*100/3+'%;--y:'+Math.floor(n/4)*50+'%" aria-hidden="true"></span>';}
function card(n,extra=''){
 if(typeof n==='string'){const p=POWERS[n];return '<div class="playing-card power-card '+n+' '+extra+'" title="'+esc(p.description)+'" aria-label="'+p.name+': '+esc(p.description)+'"><span class="power-title">'+p.name+'</span>'+art(p.art,'power-art')+'<span class="power-footer">POWER</span></div>';}
 return '<div class="playing-card '+extra+'" style="--card-color:'+colors[n-1]+'" aria-label="Card '+n+'"><span class="corner">'+n+'</span><span class="motif">'+motifs[n-1]+'</span><b>'+n+'</b><span class="corner tail">'+n+'</span></div>';
}
function cards(hand){return hand.map((n,i)=>card(n,hand.indexOf(n)!==i?'duplicate':'')).join('');}
function spread(p){return cards(p.hand)+p.powers.map(n=>card(n)).join('');}
function status(p){return p.status==='busted'?'Busted':p.status==='banked'?'Banked':p.forcedDraw?'Hexed':'In play';}
function renderChoice(p,isHuman){
 const choice=$('choice');choice.hidden=!isHuman||!game.pending||game.turn!==shownHuman;
 if(choice.hidden){choice.innerHTML='';return;}
 const type=game.pending.type,power=POWERS[type];
 const head='<div class="choice-head">'+card(type)+'<div><h3>'+power.name+'</h3><p>'+esc(power.description)+'</p></div></div>';
 if(type==='vault')choice.innerHTML=head+'<div class="choice-buttons">'+p.hand.map(n=>'<button class="secondary" data-action="vault:'+n+'">Vault '+n+'</button>').join('')+'</div>';
 if(type==='lock'||type==='hex')choice.innerHTML=head+'<div class="choice-buttons">'+game.players.map((r,i)=>i!==game.turn&&r.status==='active'?'<button class="secondary" data-action="'+type+':'+i+'">'+art(r.portrait,'choice-avatar')+esc(r.name)+'</button>':'').join('')+'</div>';
 if(type==='compass')choice.innerHTML=head+'<div class="peek">'+card(game.deck.at(-1))+'<div><button class="primary" data-action="keep">Draw it</button><button class="secondary" data-action="tuck">Send to bottom</button></div></div>';
}
function render(){
 const playing=game.phase==='playing',index=game.mode==='local'?shownHuman:0,p=game.players[index],active=game.players[game.turn],mine=playing&&game.turn===index&&p.human,canAct=mine&&!game.pending&&!$('handoff').open&&!$('draw-reveal').open;
 $('round').textContent=game.round+' / '+ROUND_COUNT;$('deck').textContent=game.deck.length+' cards';$('mode-label').textContent=game.mode==='local'?'Pass & play':'Solo';
 $('opponents').innerHTML=game.players.map((r,i)=>{
  const open=expanded.has(i),activeClass=playing&&game.turn===i?' active':'';
  return '<article class="rival'+activeClass+'"><button class="player-summary" type="button" data-player="'+i+'" aria-expanded="'+open+'">'+art(r.portrait,'portrait')+'<span class="player-name"><b>'+esc(r.name)+'</b><small>'+status(r)+'</small></span><span class="player-total"><b>'+r.total+'</b><small>TOTAL</small></span></button><div class="mini-hand">'+(spread(r)||'<span class="muted">No cards yet</span>')+'</div><div class="rival-points">'+potentialScore(r)+' round pts'+(r.vault.length?' · '+securedPoints(r)+' protected':'')+'</div>'+(open?'<div class="player-info"><b>'+esc(r.style)+'</b><div>Round points: '+potentialScore(r)+'</div><div>Vault: '+securedPoints(r)+' pts'+(r.vault.length?' ('+r.vault.join(', ')+')':'')+'</div><div>Power bonus: '+(r.status==='busted'?0:powerBonus(r))+' pts</div><div>Wards: '+r.wards+' · Lanterns: '+r.lanterns+'</div><div>Pending vaults: '+r.vaultTokens+' · Forced draws: '+r.forcedDraw+'</div>'+(r.status==='active'&&$('hint').checked?'<div>Bust chance: '+Math.round(bustProbability(game,i)*100)+'%</div>':'')+'</div>':'')+'</article>';
 }).join('');
 $('hand-label').textContent=game.mode==='local'?p.name.toUpperCase()+'’S HAND':'YOUR HAND';
 $('hand').innerHTML=spread(p)||'<div class="empty">Your cards will appear here.</div>';
 $('points').textContent=potentialScore(p);
 $('vault').hidden=!p.vault.length&&!p.vaultTokens;
 $('vault').innerHTML='<div><strong>Vault</strong><small>'+securedPoints(p)+' guaranteed pts</small>'+(p.vaultTokens?'<small>'+p.vaultTokens+' upcoming number(s) protected</small>':'')+'</div><div class="mini-hand">'+p.vault.map(n=>card(n,'protected')).join('')+'</div>';
 const remaining=remainingCounts(game),powers=remainingPowers(game);
 $('tracker-total').textContent=game.deck.length+' left';
 $('tracker').innerHTML=remaining.map((count,i)=>'<div class="tracker-rank'+(p.hand.includes(i+1)?' matching':'')+(count===0?' exhausted':'')+'"><b>'+(i+1)+'</b><span>'+count+'/'+RANK_COUNTS[i]+'</span></div>').join('');
 $('power-tracker').innerHTML=Object.entries(POWERS).map(([key,power])=>'<div>'+art(power.art,'tracker-art')+'<span>'+power.name+'</span><b>'+powers[key]+'/'+power.count+'</b></div>').join('');
 const bonus=p.status==='busted'?0:scoreHand(p.hand)-p.hand.reduce((a,b)=>a+b,0);
 $('bonus').textContent=p.status==='busted'?'Busted — vaulted points survive':(bonus?'+'+bonus+' adjacency. ':'')+(powerBonus(p)?'+'+powerBonus(p)+' power bonus. ':'')+(p.wards?p.wards+' Ward(s) ready. ':'')+(!bonus&&!powerBonus(p)&&!p.wards?'Build consecutive pairs for bonus points.':'');
 const chance=bustProbability(game,index);$('risk').hidden=!$('hint').checked||!playing||p.status!=='active'||!!game.pending;
 $('chance').textContent=Math.round(chance*100)+'%';$('meter').style.width=chance*100+'%';$('meter').style.background=chance>.35?'#e05374':chance>.2?'#efad49':'#43aa83';
 let message=mine?game.pending?'Choose your power':game.mode==='local'?p.name+'’s move':'Your move':playing?active.name+' is playing…':game.phase==='roundEnd'?'Round complete':'Game complete';
 $('turn-detail').textContent=playing&&p.status!=='active'?p.name+' '+(p.status==='banked'?'banked':'busted and kept')+' '+p.roundPoints+' points. Others are still playing.':playing&&mine?(game.pending?'Resolve your power.':p.forcedDraw?'Hexed! You must draw instead of banking.':'Draw or bank before fortune turns.'):'';
 if(game.phase==='finished'){const max=Math.max(...game.players.map(r=>r.total)),w=game.players.filter(r=>r.total===max);message=w.length>1?'Tie: '+w.map(r=>r.name).join(' & '):w[0].name+' wins!';}
 $('message').textContent=message;
 $('draw').disabled=!canAct;$('bank').disabled=!canAct||p.forcedDraw>0;$('draw').hidden=!playing;$('bank').hidden=!playing;
 $('next').hidden=playing;$('next').innerHTML=game.phase==='finished'?'Play again <span>→</span>':'Next round <span>→</span>';
 const reveal=game.revealed;
 $('last-draw').innerHTML=reveal?'<span>Last draw: <b>'+esc(game.players[reveal.player].name)+'</b></span><span class="draw-tag">'+(typeof reveal.card==='number'?reveal.card:POWERS[reveal.card].name)+'</span>':'';
 renderChoice(p,mine);
 $('scores').innerHTML=[...game.players].sort((a,b)=>b.total-a.total).map(r=>'<div class="score-row"><span>'+art(r.portrait,'score-avatar')+esc(r.name)+'</span><b>'+r.total+'</b></div>').join('');
 $('logs').innerHTML=game.logs.slice(0,9).map(s=>'<li>'+esc(s)+'</li>').join('');
}
function schedule(){
 clearTimeout(timer);
 if($('draw-reveal').open){render();return;}
 if(game.mode==='local'&&game.phase==='playing'&&game.turn!==shownHuman){
  $('handoff-art').innerHTML=art(game.players[game.turn].portrait,'handoff-portrait');
  $('handoff-title').textContent='Pass to '+game.players[game.turn].name;
  if(!$('handoff').open)$('handoff').showModal();
 }
 render();
 if(game.phase==='playing'&&!game.players[game.turn].human){timer=setTimeout(()=>{game=act(game,botDecision(game));schedule();},game.players[0].status==='active'?650:1000);}
}
// A local draw is acknowledged before any change of player or round.
function showDrawReveal(before){
 const {player,card:n}=game.revealed,p=game.players[player],prior=before.players[player];
 const busted=p.status==='busted',warded=p.wards<prior.wards,banked=p.status==='banked',vaulted=p.vault.length>prior.vault.length;
 const title=busted?'Busted!':warded?'Ward protected you!':p.name+' drew '+(typeof n==='number'?n:POWERS[n].name);
 $('reveal-title').textContent=title;
 $('reveal-card').innerHTML=card(n,busted?'duplicate':'');
 $('reveal-summary').textContent=busted?'A duplicate! You kept '+p.roundPoints+' protected points.':warded?'Your Ward absorbed the duplicate. Your hand is safe.':typeof n==='string'?POWERS[n].description:vaulted?'This card is protected in your Vault.':banked?'Your hand was banked.':'Added to your hand.';
 $('reveal-points').textContent=potentialScore(p)+' '+(p.status==='active'?'round points':'points banked');
 $('reveal-continue').textContent=game.pending?'Resolve power':game.phase!=='playing'?'Continue':game.turn!==shownHuman?'Pass to '+game.players[game.turn].name:'Continue';
 $('draw-reveal').classList.toggle('is-bust',busted);
 $('draw-reveal').showModal();
 render();
}
function human(action){
 if(game.phase!=='playing'||!game.players[game.turn].human||$('handoff').open||$('draw-reveal').open||game.turn!==shownHuman)return;
 const before=game;game=act(game,action);
 if(game.mode==='local'&&game.revealed&&game.revealed!==before.revealed){showDrawReveal(before);return;}
 schedule();
}
$('reveal-continue').addEventListener('click',()=>{$('draw-reveal').close();schedule();});
$('draw-reveal').addEventListener('cancel',e=>e.preventDefault());
$('draw').addEventListener('click',()=>human('draw'));$('bank').addEventListener('click',()=>human('bank'));
$('choice').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b)human(b.dataset.action);});
$('opponents').addEventListener('click',e=>{const b=e.target.closest('button[data-player]');if(b){const i=Number(b.dataset.player);expanded.has(i)?expanded.delete(i):expanded.add(i);render();$('opponents').querySelector('[data-player="'+i+'"]')?.focus();}});
$('next').addEventListener('click',()=>{if(game.phase==='finished')openSetup();else{game=nextRound(game);schedule();}});
function setupFields(){const local=$('game-mode').value==='local';$('name-two-field').hidden=!local;$('name-two').required=local;$('rival-field').hidden=local;}
function openSetup(){$('setup-error').textContent='';$('game-mode').value=game.mode;$('name-one').value=game.players[0].name;if(game.mode==='local')$('name-two').value=game.players[1].name;else $('rivals').value=String(game.players.length-1);setupFields();$('setup-dialog').showModal();}
$('reset').addEventListener('click',openSetup);$('game-mode').addEventListener('change',setupFields);
$('cancel-setup').addEventListener('click',()=>$('setup-dialog').close());
$('setup-form').addEventListener('submit',e=>{e.preventDefault();try{const next=$('game-mode').value==='local'?createLocalGame([$('name-one').value,$('name-two').value]):createGame(Number($('rivals').value),Math.random,$('name-one').value);clearTimeout(timer);game=next;expanded=new Set();shownHuman=0;$('setup-dialog').close();schedule();}catch(err){$('setup-error').textContent=err.message;}});
$('ready').addEventListener('click',()=>{shownHuman=game.turn;$('handoff').close();schedule();});
$('handoff').addEventListener('cancel',e=>e.preventDefault());
$('hint').addEventListener('change',render);
$('help-powers').innerHTML=Object.entries(POWERS).map(([key,p])=>'<div class="help-power">'+card(key)+'<div><strong>'+p.name+' ('+p.count+')</strong><p>'+esc(p.description)+'</p></div></div>').join('');
$('rules').addEventListener('click',()=>$('help').showModal());$('closeHelp').addEventListener('click',()=>$('help').close());
schedule();
