import {createGame,act,nextRound,scoreHand,bustProbability,botDecision,ROUND_COUNT,RANK_COUNTS,remainingCounts} from './engine.js?v=2';
const $=id=>document.getElementById(id);
let game=createGame(),timer=null;
const colors=['#e2b769','#d9cfc0','#86b7a6','#e2a18a','#b6a7d3','#e6d49b','#80b8d0','#e8b3b3'];
function card(n,duplicate=false){return '<div class="playing-card'+(duplicate?' duplicate':'')+'" style="--card-color:'+colors[n-1]+'" aria-label="Card '+n+'"><span>'+n+'</span><b>'+n+'</b><span>'+n+'</span></div>';}
function cards(hand){return hand.map((n,i)=>card(n,hand.indexOf(n)!==i)).join('');}
function status(p){return p.status==='busted'?'Busted':p.status==='banked'?'Banked':'In play';}
function render(){
 const me=game.players[0],playing=game.phase==='playing',mine=playing&&game.turn===0;
 $('round').textContent=game.round+' / '+ROUND_COUNT;$('deck').textContent=game.deck.length+' cards';
 $('opponents').innerHTML=game.players.slice(1).map((p,i)=>'<article class="rival '+(playing&&game.turn===i+1?'active':'')+'"><div class="rival-head"><div><h3>'+p.name+'</h3><small>'+p.style+' · '+status(p)+'</small></div><strong>'+p.total+' <small>PTS</small></strong></div><div class="mini-hand">'+(p.hand.length?cards(p.hand):'<span class="muted">No cards yet</span>')+'</div><div class="rival-points">'+scoreHand(p.hand)+' hand pts</div></article>').join('');
 $('hand').innerHTML=me.hand.length?cards(me.hand):'<div class="empty">Your cards will appear here.</div>';
 $('points').textContent=scoreHand(me.hand);
 const remaining=remainingCounts(game);
 $('tracker-total').textContent=game.deck.length+' left';
 $('tracker').innerHTML=remaining.map((count,index)=>'<div class="tracker-rank'+(me.hand.includes(index+1)?' matching':'')+(count===0?' exhausted':'')+'"><b>'+ (index+1)+'</b><span>'+count+'/'+RANK_COUNTS[index]+'</span></div>').join('');
 const bonus=me.status==='busted'?0:scoreHand(me.hand)-me.hand.reduce((a,b)=>a+b,0);
 $('bonus').textContent=bonus>0?'+'+bonus+' adjacency bonus':me.status==='busted'?'Duplicate number — hand lost':'Build consecutive pairs for bonus points.';
 const chance=bustProbability(game,0);$('risk').hidden=!$('hint').checked||!playing||me.status!=='active';
 $('chance').textContent=Math.round(chance*100)+'%';$('meter').style.width=chance*100+'%';$('meter').style.background=chance>.35?'#ed8c79':chance>.2?'#e8bb6d':'#8fc7ae';
 let message=mine?'Your move':playing?game.players[game.turn].name+' is thinking…':game.phase==='roundEnd'?'Round complete':'Game complete';
 if(game.phase==='finished'){const max=Math.max(...game.players.map(p=>p.total));const winners=game.players.filter(p=>p.total===max);message=winners.length>1?'Tie: '+winners.map(p=>p.name).join(' & '):winners[0]===me?'You win!':winners[0].name+' wins!';}
 $('message').textContent=message;
 $('draw').disabled=!mine;$('bank').disabled=!mine;$('draw').hidden=!playing;$('bank').hidden=!playing;
 $('next').hidden=playing;$('next').innerHTML=game.phase==='finished'?'Play again <span>→</span>':'Next round <span>→</span>';
 $('scores').innerHTML=[...game.players].sort((a,b)=>b.total-a.total).map(p=>'<div class="score-row"><span>'+p.name+'</span><b>'+p.total+'</b></div>').join('');
 $('logs').innerHTML=game.logs.slice(0,6).map(s=>'<li>'+s+'</li>').join('');
}
function schedule(){clearTimeout(timer);render();if(game.phase==='playing'&&game.turn!==0){timer=setTimeout(()=>{game=act(game,botDecision(game));schedule();},450);}}
function reset(){clearTimeout(timer);game=createGame(Number($('rivals').value));schedule();}
$('draw').addEventListener('click',()=>{if(game.turn===0){game=act(game,'draw');schedule();}});
$('bank').addEventListener('click',()=>{if(game.turn===0){game=act(game,'bank');schedule();}});
$('next').addEventListener('click',()=>{if(game.phase==='finished')reset();else {game=nextRound(game);schedule();}});
$('reset').addEventListener('click',()=>{if(game.phase==='finished'||confirm('Start a new game? Current progress will be lost.'))reset();});
$('hint').addEventListener('change',render);
$('rules').addEventListener('click',()=>$('help').showModal());$('closeHelp').addEventListener('click',()=>$('help').close());
schedule();
