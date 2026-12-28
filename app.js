import {createGame,act,nextRound,scoreHand,bustProbability,botDecision,ROUND_COUNT,RANK_COUNTS,POWERS,remainingCounts,remainingPowers,potentialScore,securedPoints} from './engine.js?v=3';
const $=id=>document.getElementById(id);
let game=createGame(),timer=null;
const colors=['#edcc89','#f0d7b6','#a2d7b0','#c5dcf0','#e6b9d7','#f5bb8b','#b9b9ef','#e9ab9e','#dfd087','#a6d1cf'];
const motifs=['☽','✦','❈','❧','✧','☀','♜','✺','✶','❖'];
function card(n,extra=''){
 if(typeof n==='string'){const p=POWERS[n];return '<div class="playing-card power-card '+n+' '+extra+'" aria-label="'+p.name+'"><span class="corner">✦</span><b>'+p.icon+'</b><strong>'+p.name+'</strong></div>';}
 return '<div class="playing-card '+extra+'" style="--card-color:'+colors[n-1]+'" aria-label="Card '+n+'"><span class="corner">'+n+'</span><span class="motif">'+motifs[n-1]+'</span><b>'+n+'</b><span class="corner tail">'+n+'</span></div>';
}
function cards(hand){return hand.map((n,i)=>card(n,hand.indexOf(n)!==i?'duplicate':'')).join('');}
function status(p){return p.status==='busted'?'Busted':p.status==='banked'?'Banked':'In play';}
function renderChoice(){
 const choice=$('choice');choice.hidden=game.turn!==0||!game.pending;
 if(choice.hidden){choice.innerHTML='';return;}
 const p=game.players[0],type=game.pending.type;
 if(type==='vault')choice.innerHTML='<h3>🔐 Choose a card to vault</h3><p>Keep its face value even if you bust.</p><div class="choice-buttons">'+p.hand.map(n=>'<button class="secondary" data-action="vault:'+n+'">Vault '+n+'</button>').join('')+'</div>';
 if(type==='lock')choice.innerHTML='<h3>🧊 Choose a rival to lock out</h3><p>They bank now and cannot draw again.</p><div class="choice-buttons">'+game.players.map((r,i)=>i&&r.status==='active'?'<button class="secondary" data-action="lock:'+i+'">'+r.icon+' '+r.name+'</button>':'').join('')+'</div>';
 if(type==='compass')choice.innerHTML='<h3>🧭 Wayfinder reveals…</h3><div class="peek">'+card(game.deck.at(-1))+'<div><button class="primary" data-action="keep">Draw it</button><button class="secondary" data-action="tuck">Send to bottom</button></div></div>';
}
function render(){
 const me=game.players[0],playing=game.phase==='playing',mine=playing&&game.turn===0,canAct=mine&&!game.pending;
 $('round').textContent=game.round+' / '+ROUND_COUNT;$('deck').textContent=game.deck.length+' cards';
 $('opponents').innerHTML=game.players.slice(1).map((p,i)=>'<article class="rival '+(playing&&game.turn===i+1?'active':'')+'"><div class="rival-head"><div class="rival-name"><span class="avatar">'+p.icon+'</span><div><h3>'+p.name+'</h3><small>'+p.style+' · '+status(p)+'</small></div></div><strong>'+p.total+' <small>PTS</small></strong></div><div class="mini-hand">'+(p.hand.length?cards(p.hand):'<span class="muted">No cards yet</span>')+'</div><div class="rival-points">'+potentialScore(p)+' round pts'+(p.vault.length?' · 🔐 '+securedPoints(p):'')+(p.spark&&p.status==='active'?' · ✨ +'+p.spark:'')+'</div></article>').join('');
 $('hand').innerHTML=me.hand.length?cards(me.hand):'<div class="empty">Your cards will appear here.</div>';
 $('points').textContent=potentialScore(me);
 $('vault').hidden=!me.vault.length&&!me.vaultTokens;
 $('vault').innerHTML='<div><strong>🔐 Vault</strong><small>'+securedPoints(me)+' guaranteed pts</small>'+(me.vaultTokens?'<small>Next number protected</small>':'')+'</div><div class="mini-hand">'+me.vault.map(n=>card(n,'protected')).join('')+'</div>';
 const remaining=remainingCounts(game),powers=remainingPowers(game);
 $('tracker-total').textContent=game.deck.length+' left';
 $('tracker').innerHTML=remaining.map((count,i)=>'<div class="tracker-rank'+(me.hand.includes(i+1)?' matching':'')+(count===0?' exhausted':'')+'"><b>'+(i+1)+'</b><span>'+count+'/'+RANK_COUNTS[i]+'</span></div>').join('');
 $('power-tracker').innerHTML=Object.entries(POWERS).map(([key,p])=>'<div><span>'+p.icon+' '+p.name+'</span><b>'+powers[key]+'/'+p.count+'</b></div>').join('');
 const bonus=me.status==='busted'?0:scoreHand(me.hand)-me.hand.reduce((a,b)=>a+b,0);
 $('bonus').textContent=me.status==='busted'?'Busted — vaulted points survive':(bonus?'+'+bonus+' adjacency bonus. ':'')+(me.spark?'✨ +'+me.spark+' safe-bank bonus. ':'')+(!bonus&&!me.spark?'Build consecutive pairs for bonus points.':'');
 const chance=bustProbability(game,0);$('risk').hidden=!$('hint').checked||!playing||me.status!=='active'||!!game.pending;
 $('chance').textContent=Math.round(chance*100)+'%';$('meter').style.width=chance*100+'%';$('meter').style.background=chance>.35?'#f48e88':chance>.2?'#f7cc74':'#a9e6ab';
 let message=mine?game.pending?'Choose your power':'Your move':playing?game.players[game.turn].name+' is playing…':game.phase==='roundEnd'?'Round complete':'Game complete';
 $('turn-detail').textContent=playing&&me.status!=='active'?'You '+(me.status==='banked'?'banked':'busted and kept')+' '+me.roundPoints+' points. Rivals are still pressing their luck.':playing&&mine?'Draw or bank before fortune turns.':'';
 if(game.phase==='finished'){const max=Math.max(...game.players.map(p=>p.total));const winners=game.players.filter(p=>p.total===max);message=winners.length>1?'Tie: '+winners.map(p=>p.name).join(' & '):winners[0]===me?'You win!':winners[0].name+' wins!';}
 $('message').textContent=message;
 $('draw').disabled=!canAct;$('bank').disabled=!canAct;$('draw').hidden=!playing;$('bank').hidden=!playing;
 $('next').hidden=playing;$('next').innerHTML=game.phase==='finished'?'Play again <span>→</span>':'Next round <span>→</span>';
 const reveal=game.revealed;
 $('last-draw').innerHTML=reveal?'<span>Last draw: <b>'+game.players[reveal.player].name+'</b></span><span class="draw-tag">'+(typeof reveal.card==='number'?reveal.card:POWERS[reveal.card].icon+' '+POWERS[reveal.card].name)+'</span>':'';
 renderChoice();
 $('scores').innerHTML=[...game.players].sort((a,b)=>b.total-a.total).map(p=>'<div class="score-row"><span>'+p.icon+' '+p.name+'</span><b>'+p.total+'</b></div>').join('');
 $('logs').innerHTML=game.logs.slice(0,9).map(s=>'<li>'+s+'</li>').join('');
}
function schedule(){
 clearTimeout(timer);render();
 if(game.phase==='playing'&&game.turn!==0){timer=setTimeout(()=>{game=act(game,botDecision(game));schedule();},game.players[0].status==='active'?650:1000);}
}
function reset(){clearTimeout(timer);game=createGame(Number($('rivals').value));schedule();}
function human(action){if(game.phase==='playing'&&game.turn===0){game=act(game,action);schedule();}}
$('draw').addEventListener('click',()=>human('draw'));$('bank').addEventListener('click',()=>human('bank'));
$('choice').addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b)human(b.dataset.action);});
$('next').addEventListener('click',()=>{if(game.phase==='finished')reset();else{game=nextRound(game);schedule();}});
$('reset').addEventListener('click',()=>{if(game.phase==='finished'||confirm('Start a new game? Current progress will be lost.'))reset();});
$('hint').addEventListener('change',render);
$('rules').addEventListener('click',()=>$('help').showModal());$('closeHelp').addEventListener('click',()=>$('help').close());
schedule();
