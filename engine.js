export const RANKS=10;
export const RANK_COUNTS=Object.freeze([1,2,3,4,5,5,7,7,9,9]);
export const POWERS=Object.freeze({
  vault:{name:'Vault',icon:'🔐',count:3,description:'Protect a number in your hand. Keep its face value even if you bust.'},
  lock:{name:'Lockout',icon:'🧊',count:2,description:'Choose an active rival and make them bank their hand.'},
  spark:{name:'Firefly',icon:'✨',count:3,description:'Earn 5 extra points if you bank safely.'},
  compass:{name:'Wayfinder',icon:'🧭',count:2,description:'Peek at the next card. Draw it or send it to the bottom.'}
});
export const ROUND_COUNT=5;
const opponents=[
  {name:'Fenn',style:'Cautious',icon:'🦊',risk:0.22},
  {name:'Moss',style:'Balanced',icon:'🐸',risk:0.34},
  {name:'Ember',style:'Bold',icon:'🐉',risk:0.48}
];
const isRank=n=>Number.isInteger(n)&&n>=1&&n<=RANKS;
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const log=(g,message)=>{g.logs.unshift(message);};
const fresh=p=>({...p,hand:[],vault:[],status:'active',spark:0,vaultTokens:0,roundPoints:0});
export function makeDeck(rng=Math.random){
  const deck=RANK_COUNTS.flatMap((count,i)=>Array(count).fill(i+1)).concat(Object.entries(POWERS).flatMap(([key,p])=>Array(p.count).fill(key)));
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  return deck;
}
export function scoreHand(hand){
  const set=new Set(hand);
  if(set.size!==hand.length)return 0;
  return sum(hand)+[...set].filter(n=>set.has(n+1)).length*3;
}
export const securedPoints=p=>sum(p.vault);
export const potentialScore=p=>p.status==='active'?securedPoints(p)+scoreHand(p.hand)+p.spark:p.roundPoints;
export function createGame(count=3,rng=Math.random){
  if(!Number.isInteger(count)||count<1||count>3)throw new RangeError('Choose 1–3 rivals.');
  return {round:1,players:[{name:'You',style:'Player',icon:'🍀',risk:0},...opponents.slice(0,count)].map(p=>fresh({...p,total:0})),deck:makeDeck(rng),turn:0,phase:'playing',pending:null,revealed:null,logs:['Round 1 begins. Draw or bank.']};
}
export function remainingCounts(g){const counts=Array(RANKS).fill(0);for(const n of g.deck)if(isRank(n))counts[n-1]++;return counts;}
export function remainingPowers(g){return Object.fromEntries(Object.keys(POWERS).map(k=>[k,g.deck.filter(n=>n===k).length]));}
export function bustProbability(g,index=g.turn){
  if(!g.deck.length)return 0;
  const p=g.players[index],active=new Set(p.hand);
  return g.deck.filter(n=>active.has(n)).length/g.deck.length;
}
function clone(g){return {...g,deck:[...g.deck],players:g.players.map(p=>({...p,hand:[...p.hand],vault:[...p.vault]})),logs:[...g.logs],pending:g.pending&&{...g.pending}};}
function settle(g,i,status){
  const p=g.players[i];if(p.status!=='active')return;
  p.roundPoints=securedPoints(p)+(status==='banked'?scoreHand(p.hand)+p.spark:0);
  p.total+=p.roundPoints;p.status=status;p.vaultTokens=0;
  if(status==='banked')log(g,p.name+' banked '+p.roundPoints+' points.');
  else log(g,p.name+' busted'+(p.roundPoints?' but kept '+p.roundPoints+' vaulted points.':'.'));
}
function endRound(g){
  for(let i=0;i<g.players.length;i++)settle(g,i,'banked');
  g.pending=null;g.phase=g.round===ROUND_COUNT?'finished':'roundEnd';log(g,'Round '+g.round+' complete.');
}
function advance(g){
  if(g.pending)return g;
  if(!g.deck.length||g.players.every(p=>p.status!=='active')){endRound(g);return g;}
  for(let i=1;i<=g.players.length;i++){const next=(g.turn+i)%g.players.length;if(g.players[next].status==='active'){g.turn=next;break;}}
  return g;
}
function protect(g,p,n){p.hand.splice(p.hand.indexOf(n),1);p.vault.push(n);log(g,p.name+' vaulted '+n+' for '+n+' guaranteed points.');}
function draw(g){
  if(!g.deck.length){settle(g,g.turn,'banked');return;}
  const p=g.players[g.turn],n=g.deck.pop();g.revealed={player:g.turn,card:n};
  if(isRank(n)){
    log(g,p.name+' drew '+n+'.');
    if(p.hand.includes(n)){p.hand.push(n);settle(g,g.turn,'busted');return;}
    p.hand.push(n);
    if(p.vaultTokens){p.vaultTokens--;protect(g,p,n);}
    if(p.hand.length===RANKS){log(g,p.name+' completed the whole line!');settle(g,g.turn,'banked');}
    return;
  }
  log(g,p.name+' drew '+POWERS[n].name+'!');
  if(n==='vault'){
    if(p.hand.length)g.pending={type:'vault',player:g.turn};
    else {p.vaultTokens++;log(g,p.name+' will vault their next number.');}
  } else if(n==='lock'){
    if(g.players.some((r,i)=>i!==g.turn&&r.status==='active'))g.pending={type:'lock',player:g.turn};
    else log(g,'No active rivals remain to lock out.');
  } else if(n==='spark'){p.spark+=5;log(g,p.name+' gained 5 Firefly points if they bank safely.');}
  else if(n==='compass'&&g.deck.length){g.pending={type:'compass',player:g.turn};}
}
export function act(game,action){
  if(game.phase!=='playing'||typeof action!=='string')return game;
  const p=game.players[game.turn];if(p.status!=='active')return game;
  const g=clone(game);
  if(g.pending){
    if(g.pending.type==='vault'){
      const n=Number(action.split(':')[1]);
      if(!action.startsWith('vault:')||!p.hand.includes(n))return game;
      g.pending=null;protect(g,g.players[g.turn],n);
    }else if(g.pending.type==='lock'){
      const i=Number(action.split(':')[1]);
      if(!action.startsWith('lock:')||!Number.isInteger(i)||i===g.turn||g.players[i]?.status!=='active')return game;
      g.pending=null;log(g,p.name+' locked out '+g.players[i].name+'.');settle(g,i,'banked');
    }else if(g.pending.type==='compass'){
      if(!['keep','tuck'].includes(action))return game;
      g.pending=null;
      if(action==='keep')draw(g);
      else {g.deck.unshift(g.deck.pop());log(g,p.name+' sent the revealed card to the bottom.');}
    }else return game;
  }else if(action==='draw'){draw(g);}
  else if(action==='bank'){settle(g,g.turn,'banked');}
  else return game;
  return advance(g);
}
export function nextRound(game,rng=Math.random){
  if(game.phase!=='roundEnd')return game;
  const g=clone(game);g.round++;g.deck=makeDeck(rng);g.turn=(g.round-1)%g.players.length;g.phase='playing';g.pending=null;g.revealed=null;
  g.players=g.players.map(fresh);log(g,'Round '+g.round+' begins.');return g;
}
export function botDecision(g,index=g.turn){
  const p=g.players[index],counts=remainingCounts(g);
  if(g.pending){
    if(g.pending.type==='vault'){
      // Protect the rank with the largest combination of face value and duplicate risk.
      return 'vault:'+([...p.hand].sort((a,b)=>(b+counts[b-1]*2)-(a+counts[a-1]*2))[0]);
    }
    if(g.pending.type==='lock'){
      const targets=g.players.map((r,i)=>({r,i})).filter(({r,i})=>i!==index&&r.status==='active');
      // Lock out the strongest currently active rival, especially someone ready to overtake us.
      targets.sort((a,b)=>(b.r.total+potentialScore(b.r))-(a.r.total+potentialScore(a.r)));
      return 'lock:'+targets[0].i;
    }
    return p.hand.includes(g.deck.at(-1))?'tuck':'keep';
  }
  if(!g.deck.length)return 'bank';
  if(!p.hand.length)return 'draw';
  const risk=bustProbability(g,index),current=scoreHand(p.hand)+p.spark;
  const gain=g.deck.reduce((s,n)=>s+(isRank(n)?(p.hand.includes(n)?-current:scoreHand([...p.hand,n])-scoreHand(p.hand)):n==='spark'?5:n==='vault'?4:2),0)/g.deck.length;
  const rivalTarget=Math.max(...g.players.filter((_,i)=>i!==index).map(r=>r.total+(r.status==='active'?potentialScore(r):0)));
  const trailing=p.total+potentialScore(p)<rivalTarget;
  const humanDone=g.players[0].status!=='active';
  const chase=trailing&&(humanDone||g.round===ROUND_COUNT)?0.12:0;
  return risk<=p.risk+chase&&(gain>=0||p.style==='Bold'||chase>0)?'draw':'bank';
}
