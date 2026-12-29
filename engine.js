export const RANKS=10;
export const RANK_COUNTS=Object.freeze([1,2,3,4,5,5,7,7,9,9]);
export const POWERS=Object.freeze({
  vault:{name:'Vault',art:5,count:4,description:'Protect a number in your hand. Keep its face value even if you bust.'},
  lock:{name:'Lockout',art:6,count:3,description:'Choose an active rival and make them bank their hand.'},
  spark:{name:'Firefly',art:7,count:3,description:'Earn 5 extra points if you bank safely.'},
  compass:{name:'Wayfinder',art:8,count:3,description:'Peek at the next card. Draw it or send it to the bottom.'},
  ward:{name:'Ward',art:9,count:3,description:'Absorb your next duplicate. The drawn duplicate is discarded.'},
  lantern:{name:'Lantern',art:10,count:2,description:'Each adjacent pair earns 2 more points if you bank safely.'},
  hex:{name:'Hex',art:11,count:2,description:'Hold until a later turn this round. Play instead of drawing or banking; choose an active rival who must draw on their next turn.'}
});
export const ROUND_COUNT=5;
const opponents=[
  {name:'Fenn',style:'Cautious',portrait:2,human:false,risk:0.22},
  {name:'Moss',style:'Balanced',portrait:3,human:false,risk:0.34},
  {name:'Ember',style:'Bold',portrait:4,human:false,risk:0.48}
];
const isRank=n=>Number.isInteger(n)&&n>=1&&n<=RANKS;
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const log=(g,message)=>{g.logs.unshift(message);};
const fresh=p=>({...p,hand:[],vault:[],powers:[],status:'active',spark:0,vaultTokens:0,wards:0,hexes:0,lanterns:0,forcedDraw:0,roundPoints:0});
export const adjacentPairs=hand=>[...new Set(hand)].filter(n=>hand.includes(n+1)).length;
export const powerBonus=p=>p.spark+2*p.lanterns*adjacentPairs(p.hand);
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
export const potentialScore=p=>p.status==='active'?securedPoints(p)+scoreHand(p.hand)+powerBonus(p):p.roundPoints;
function begin(players,rng,mode){
  return {mode,round:1,players:players.map(p=>fresh({...p,total:0})),deck:makeDeck(rng),discarded:[],turn:0,phase:'playing',pending:null,revealed:null,effect:null,logs:['Round 1 begins. Draw or bank.']};
}
function cleanName(name){return String(name??'').trim().slice(0,24);}
export function createGame(count=3,rng=Math.random,name='You'){
  if(!Number.isInteger(count)||count<1||count>3)throw new RangeError('Choose 1–3 rivals.');
  return begin([{name:cleanName(name)||'You',style:'Player',portrait:0,human:true,risk:0},...opponents.slice(0,count)],rng,'solo');
}
export function createLocalGame(names,rng=Math.random){
  if(!Array.isArray(names)||names.length!==2)throw new RangeError('Enter two player names.');
  const [a,b]=names.map(cleanName);
  if(!a||!b||a.toLowerCase()===b.toLowerCase())throw new RangeError('Enter two different names.');
  return begin([a,b].map((name,portrait)=>({name,portrait,human:true,style:'Local player',risk:0})),rng,'local');
}
export function remainingCounts(g){const counts=Array(RANKS).fill(0);for(const n of g.deck)if(isRank(n))counts[n-1]++;return counts;}
export function remainingPowers(g){return Object.fromEntries(Object.keys(POWERS).map(k=>[k,g.deck.filter(n=>n===k).length]));}
export function bustProbability(g,index=g.turn){
  if(!g.deck.length)return 0;
  const p=g.players[index];if(p.wards)return 0;const active=new Set(p.hand);
  return g.deck.filter(n=>active.has(n)).length/g.deck.length;
}
function clone(g){return {...g,deck:[...g.deck],discarded:[...g.discarded],players:g.players.map(p=>({...p,hand:[...p.hand],vault:[...p.vault],powers:[...p.powers]})),logs:[...g.logs],pending:g.pending&&{...g.pending}};}
function settle(g,i,status){
  const p=g.players[i];if(p.status!=='active')return;
  p.roundPoints=securedPoints(p)+(status==='banked'?scoreHand(p.hand)+powerBonus(p):0);
  p.total+=p.roundPoints;p.status=status;p.vaultTokens=0;p.forcedDraw=0;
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
  for(let i=1;;i++){const next=(g.turn+i)%g.players.length,p=g.players[next];if(p.status!=='active')continue;g.turn=next;break;}
  return g;
}
function protect(g,p,n){p.hand.splice(p.hand.indexOf(n),1);p.vault.push(n);log(g,p.name+' vaulted '+n+' for '+n+' guaranteed points.');}
function draw(g){
  if(!g.deck.length){settle(g,g.turn,'banked');return;}
  const p=g.players[g.turn],n=g.deck.pop();g.revealed={player:g.turn,card:n};
  if(isRank(n)){
    log(g,p.name+' drew '+n+'.');
    if(p.hand.includes(n)){if(p.wards){p.wards--;g.discarded.push(n);log(g,p.name+' used a Ward to discard a duplicate '+n+'.');return;}p.hand.push(n);settle(g,g.turn,'busted');return;}
    p.hand.push(n);
    if(p.vaultTokens){p.vaultTokens--;protect(g,p,n);}
    if(p.hand.length===RANKS){log(g,p.name+' completed the whole line!');settle(g,g.turn,'banked');}
    return;
  }
  p.powers.push(n);log(g,p.name+' drew '+POWERS[n].name+'!');
  if(n==='vault'){
    if(p.hand.length)g.pending={type:'vault',player:g.turn};
    else {p.vaultTokens++;log(g,p.name+' will vault their next number.');}
  } else if(n==='lock'){
    if(g.players.some((r,i)=>i!==g.turn&&r.status==='active'))g.pending={type:'lock',player:g.turn};
    else log(g,'No active rivals remain to lock out.');
  } else if(n==='spark'){p.spark+=5;log(g,p.name+' gained 5 Firefly points if they bank safely.');}
  else if(n==='compass'&&g.deck.length){g.pending={type:'compass',player:g.turn};}
  else if(n==='ward'){p.wards++;log(g,p.name+' gained a duplicate shield.');}
  else if(n==='lantern'){p.lanterns++;log(g,p.name+' lit a Lantern: +2 per adjacent pair.');}
  else if(n==='hex'){p.hexes++;log(g,p.name+' saved a Hex for a later turn.');}
}
export function act(game,action){
  if(game.phase!=='playing'||typeof action!=='string')return game;
  const p=game.players[game.turn];if(p.status!=='active')return game;
  const g=clone(game);g.effect=null;
  if(g.pending){
    if(g.pending.type==='vault'){
      const n=Number(action.split(':')[1]);
      if(!action.startsWith('vault:')||!p.hand.includes(n))return game;
      g.pending=null;protect(g,g.players[g.turn],n);
    }else if(['lock','hex'].includes(g.pending.type)){
      const type=g.pending.type,i=Number(action.split(':')[1]);
      if(type==='hex'&&action==='cancel-hex'){g.pending=null;return g;}
      if(type==='hex'&&(!p.hexes||p.forcedDraw))return game;
      if(!action.startsWith(type+':')||!Number.isInteger(i)||i===g.turn||g.players[i]?.status!=='active')return game;
      g.pending=null;if(type==='lock'){log(g,p.name+' locked out '+g.players[i].name+'.');settle(g,i,'banked');g.effect={type:'lock',source:g.turn,target:i};}else{g.players[g.turn].hexes--;g.players[i].forcedDraw++;log(g,p.name+' hexed '+g.players[i].name+' — they must draw on their next turn.');}
    }else if(g.pending.type==='compass'){
      if(!['keep','tuck'].includes(action))return game;
      g.pending=null;
      if(action==='keep')draw(g);
      else {g.deck.unshift(g.deck.pop());log(g,p.name+' sent the revealed card to the bottom.');}
    }else return game;
  }else if(action==='play-hex'){
    if(!p.hexes||p.forcedDraw||!g.players.some((r,i)=>i!==g.turn&&r.status==='active'))return game;
    g.pending={type:'hex',player:g.turn};return g;
  }else if(action==='draw'){if(g.players[g.turn].forcedDraw>0)g.players[g.turn].forcedDraw--;draw(g);}
  else if(action==='bank'){if(p.forcedDraw>0)return game;settle(g,g.turn,'banked');}
  else return game;
  return advance(g);
}
export function nextRound(game,rng=Math.random){
  if(game.phase!=='roundEnd')return game;
  const g=clone(game);g.round++;g.deck=makeDeck(rng);g.discarded=[];g.turn=(g.round-1)%g.players.length;g.phase='playing';g.pending=null;g.revealed=null;g.effect=null;
  g.players=g.players.map(fresh);log(g,'Round '+g.round+' begins.');return g;
}
export function botDecision(g,index=g.turn){
  const p=g.players[index],counts=remainingCounts(g);
  if(g.pending){
    if(g.pending.type==='vault'){
      // Protect the rank with the largest combination of face value and duplicate risk.
      return 'vault:'+([...p.hand].sort((a,b)=>(b+counts[b-1]*2)-(a+counts[a-1]*2))[0]);
    }
    if(['lock','hex'].includes(g.pending.type)){
      const targets=g.players.map((r,i)=>({r,i})).filter(({r,i})=>i!==index&&r.status==='active');
      // Lock out the strongest currently active rival, especially someone ready to overtake us.
      targets.sort((a,b)=>g.pending.type==='hex'?(potentialScore(b.r)*bustProbability(g,b.i))-(potentialScore(a.r)*bustProbability(g,a.i)):(b.r.total+potentialScore(b.r))-(a.r.total+potentialScore(a.r)));
      return g.pending.type+':'+targets[0].i;
    }
    return p.hand.includes(g.deck.at(-1))&&!p.wards?'tuck':'keep';
  }
  if(!g.deck.length)return 'bank';
  if(p.forcedDraw)return 'draw';
  if(p.hexes&&g.players.some((r,i)=>i!==index&&r.status==='active'&&!r.wards&&r.hand.length>=2&&bustProbability(g,i)>=0.18))return 'play-hex';
  if(!p.hand.length)return 'draw';
  const risk=p.wards?0:bustProbability(g,index),current=scoreHand(p.hand)+powerBonus(p);
  const gain=g.deck.reduce((s,n)=>s+(isRank(n)?(p.hand.includes(n)?(p.wards?0:-current):scoreHand([...p.hand,n])-scoreHand(p.hand)):n==='spark'?5:n==='vault'?4:2),0)/g.deck.length;
  const rivalTarget=Math.max(...g.players.filter((_,i)=>i!==index).map(r=>r.total+(r.status==='active'?potentialScore(r):0)));
  const trailing=p.total+potentialScore(p)<rivalTarget;
  const humanDone=g.players[0].status!=='active';
  const chase=trailing&&(humanDone||g.round===ROUND_COUNT)?0.12:0;
  return risk<=p.risk+chase&&(gain>=0||p.style==='Bold'||chase>0)?'draw':'bank';
}
