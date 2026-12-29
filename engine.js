export const RANKS=10;
export const RANK_COUNTS=Object.freeze([1,2,3,4,5,5,7,7,9,9]);
export const POWERS=Object.freeze({
  vault:{name:'Vault',art:5,count:4,description:'Protect a number in your hand. Keep its face value even if you bust.'},
  lock:{name:'Lockout',art:6,count:2,description:'Choose an active rival. They must bank now, or draw one last card before banking.'},
  spark:{name:'Firefly',art:7,count:3,description:'Earn 5 extra points if you bank safely.'},
  compass:{name:'Wayfinder',art:8,count:3,description:'Privately peek at the next card. Draw it or send it to the bottom.'},
  ward:{name:'Ward',art:9,count:3,secret:true,description:'Hidden reserve. Automatically absorb your next duplicate, discarding it and revealing this Ward.'},
  lantern:{name:'Lantern',art:10,count:3,description:'Each adjacent pair earns 3 more points if you bank safely.'},
  hex:{name:'Hex',art:11,count:2,secret:true,description:'Hidden reserve. Play as your turn to force a rival to draw instead of banking next turn. Unused Hex earns 2 points on a safe bank.'},
  chance:{name:'Second Chance',art:12,count:2,secret:true,description:'Hidden reserve. If you would bust after using any Wards, discard the duplicate and immediately bank your surviving hand.'},
  mirror:{name:'Mirror',art:13,count:2,secret:true,description:'Hidden reserve. When attacked by Hex or Lockout, choose to reflect it back at the attacker or save your Mirror. A reflected attack cannot be reflected again.'},
  clover:{name:'Lucky Clover',art:14,count:2,secret:true,description:'Hidden reserve. Play as your turn to privately reveal the next two cards, keep one and discard the other.'}
});
export const ROUND_COUNT=5;
const opponents=[
  {name:'Fenn',style:'Cautious',portrait:2,human:false,risk:0.22},
  {name:'Moss',style:'Balanced',portrait:3,human:false,risk:0.27},
  {name:'Ember',style:'Bold',portrait:4,human:false,risk:0.32}
];
const isRank=n=>Number.isInteger(n)&&n>=1&&n<=RANKS;
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const log=(g,message)=>{g.logs.unshift(message);};
const reserveFields={ward:'wards',hex:'hexes',chance:'chances',mirror:'mirrors',clover:'clovers'};
const fresh=p=>({...p,hand:[],vault:[],powers:[],status:'active',spark:0,vaultTokens:0,wards:0,hexes:0,chances:0,mirrors:0,clovers:0,lanterns:0,forcedDraw:0,roundPoints:0});
export const adjacentPairs=hand=>[...new Set(hand)].filter(n=>hand.includes(n+1)).length;
export const milestoneBonus=hand=>new Set(hand).size>=10?20:new Set(hand).size>=7?10:new Set(hand).size>=5?5:0;
export const publicPowerBonus=p=>p.spark+3*p.lanterns*adjacentPairs(p.hand);
export const powerBonus=p=>publicPowerBonus(p)+2*p.hexes;
export const reserveCount=p=>Object.values(reserveFields).reduce((n,k)=>n+p[k],0);
export function powerState(p,i){
 const key=p.powers[i],field=reserveFields[key];if(!field)return '';
 const drawn=p.powers.filter(k=>k===key).length,ordinal=p.powers.slice(0,i+1).filter(k=>k===key).length;
 return ordinal<=drawn-p[field]?'SPENT':'HELD';
}
export const actorIndex=g=>g.pending?.player??g.turn;
export const secretPower=n=>typeof n==='string'&&!!POWERS[n]?.secret;
export const canPlay=(g,index,key)=>g.phase==='playing'&&!g.pending&&g.turn===index&&g.players[index].status==='active'&&!g.players[index].forcedDraw&&(
 key==='hex'?g.players[index].hexes>0&&g.players.some((r,i)=>i!==index&&r.status==='active'):
 key==='clover'?g.players[index].clovers>0&&g.deck.length>=2:false);
export function makeDeck(rng=Math.random){
 const deck=RANK_COUNTS.flatMap((count,i)=>Array(count).fill(i+1)).concat(Object.entries(POWERS).flatMap(([key,p])=>Array(p.count).fill(key)));
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
 return deck;
}
export function scoreHand(hand){
 const set=new Set(hand);if(set.size!==hand.length)return 0;
 return sum(hand)+adjacentPairs(hand)*3+milestoneBonus(hand);
}
export const securedPoints=p=>sum(p.vault);
export const potentialScore=p=>p.status==='active'?securedPoints(p)+scoreHand(p.hand)+powerBonus(p):p.roundPoints;
export const publicScore=p=>p.status==='active'?securedPoints(p)+scoreHand(p.hand)+publicPowerBonus(p):p.roundPoints;
function begin(players,rng,mode){
 return {mode,round:1,players:players.map(p=>fresh({...p,total:0})),deck:makeDeck(rng),discarded:[],turn:0,phase:'playing',pending:null,revealed:null,effect:null,finalBank:[],logs:['Round 1 begins. Draw or bank.']};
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
export function publicRisk(g,index=g.turn){
 if(!g.deck.length)return 0;const active=new Set(g.players[index].hand);return g.deck.filter(n=>active.has(n)).length/g.deck.length;
}
export function bustProbability(g,index=g.turn){const p=g.players[index];return p.wards||p.chances?0:publicRisk(g,index);}
function clone(g){return {...g,deck:[...g.deck],discarded:[...g.discarded],players:g.players.map(p=>({...p,hand:[...p.hand],vault:[...p.vault],powers:[...p.powers]})),logs:[...g.logs],pending:g.pending&&{...g.pending},finalBank:[...g.finalBank]};}
function settle(g,i,status){
 const p=g.players[i];if(p.status!=='active')return;
 p.roundPoints=securedPoints(p)+(status==='banked'?scoreHand(p.hand)+powerBonus(p):0);
 p.total+=p.roundPoints;p.status=status;p.vaultTokens=0;p.forcedDraw=0;
 if(status==='banked')log(g,p.name+' banked '+p.roundPoints+' points.');
 else log(g,p.name+' busted'+(p.roundPoints?' but kept '+p.roundPoints+' vaulted points.':'.'));
}
function endRound(g){
 for(let i=0;i<g.players.length;i++)settle(g,i,'banked');
 g.pending=null;g.finalBank=[];g.phase=g.round===ROUND_COUNT?'finished':'roundEnd';log(g,'Round '+g.round+' complete.');
}
function advance(g){
 if(g.pending)return g;
 for(const i of g.finalBank)settle(g,i,'banked');g.finalBank=[];
 if(!g.deck.length||g.players.every(p=>p.status!=='active')){endRound(g);return g;}
 for(let i=1;;i++){const next=(g.turn+i)%g.players.length;if(g.players[next].status!=='active')continue;g.turn=next;break;}
 return g;
}
function protect(g,p,n){p.hand.splice(p.hand.indexOf(n),1);p.vault.push(n);log(g,p.name+' vaulted '+n+' for '+n+' guaranteed points.');}
function receive(g,i,n){
 const p=g.players[i];g.revealed={player:i,card:n};
 if(isRank(n)){
  log(g,p.name+' drew '+n+'.');
  if(p.hand.includes(n)){
   if(p.wards){p.wards--;g.discarded.push(n);g.revealed.saved='ward';log(g,p.name+' used a Ward to discard a duplicate '+n+'.');return;}
   if(p.chances){p.chances--;g.discarded.push(n);g.revealed.saved='chance';log(g,p.name+' used Second Chance to stop a bust.');settle(g,i,'banked');return;}
   p.hand.push(n);settle(g,i,'busted');return;
  }
  p.hand.push(n);
  if(p.vaultTokens){p.vaultTokens--;protect(g,p,n);}
  if(p.hand.length===RANKS){log(g,p.name+' completed the whole line!');settle(g,i,'banked');}
  return;
 }
 p.powers.push(n);
 if(secretPower(n)){p[reserveFields[n]]++;log(g,p.name+' drew a hidden power.');return;}
 log(g,p.name+' drew '+POWERS[n].name+'!');
 if(n==='vault'){
  if(p.hand.length)g.pending={type:'vault',player:i};
  else {p.vaultTokens++;log(g,p.name+' will vault their next number.');}
 }else if(n==='lock'){
  if(g.players.some((r,j)=>j!==i&&r.status==='active'))g.pending={type:'lock',player:i};
  else {p.spark+=3;log(g,'No active rival to lock out; '+p.name+' gets 3 safe-bank points.');}
 }else if(n==='spark'){p.spark+=5;log(g,p.name+' gained 5 Firefly points if they bank safely.');}
 else if(n==='compass'&&g.deck.length)g.pending={type:'compass',player:i};
 else if(n==='lantern'){p.lanterns++;log(g,p.name+' lit a Lantern: +3 per adjacent pair.');}
}
function draw(g,i=g.turn){if(!g.deck.length){settle(g,i,'banked');return;}receive(g,i,g.deck.pop());}
function startAttack(g,attack,source,target,reflected=false){
 g.pending={type:'attack',attack,source,player:target,reflected};
 log(g,g.players[source].name+' played '+POWERS[attack].name+' against '+g.players[target].name+'.');
}
export function act(game,action){
 if(game.phase!=='playing'||typeof action!=='string')return game;
 const i=actorIndex(game),p=game.players[i];if(p.status!=='active')return game;
 const g=clone(game);g.effect=null;const q=g.players[i];
 if(g.pending){
  const pending=g.pending,type=pending.type;
  if(type==='vault'){
   const n=Number(action.split(':')[1]);if(!action.startsWith('vault:')||!p.hand.includes(n))return game;
   g.pending=null;protect(g,q,n);
  }else if(type==='lock'||type==='hex'){
   const target=Number(action.split(':')[1]);
   if(type==='hex'&&action==='cancel-hex'){g.pending=null;return g;}
   if(type==='hex'&&(!p.hexes||p.forcedDraw))return game;
   if(!action.startsWith(type+':')||!Number.isInteger(target)||target===i||g.players[target]?.status!=='active')return game;
   if(type==='hex')q.hexes--;startAttack(g,type,i,target);return g;
  }else if(type==='attack'){
   const {attack,source,reflected}=pending;
   if(action==='reflect'){
    if(reflected||!q.mirrors||g.players[source].status!=='active')return game;
    q.mirrors--;log(g,q.name+' reflected '+POWERS[attack].name+' with Mirror!');startAttack(g,attack,i,source,true);return g;
   }
   if(attack==='hex'){
    if(action!=='accept')return game;g.pending=null;q.forcedDraw++;log(g,q.name+' is hexed and must draw on their next turn.');
   }else{
    if(!['lock-bank','lock-draw'].includes(action))return game;
    g.pending=null;log(g,q.name+' was locked out.');
    if(action==='lock-draw'&&g.finalBank.includes(i))return game;
    if(action==='lock-draw'&&g.deck.length){if(!g.finalBank.includes(i))g.finalBank.push(i);draw(g,i);}
    else settle(g,i,'banked');
   }
  }else if(type==='compass'){
   if(!['keep','tuck'].includes(action))return game;g.pending=null;
   if(action==='keep')draw(g,i);else {g.deck.unshift(g.deck.pop());log(g,p.name+' sent the revealed card to the bottom.');}
  }else if(type==='clover'){
   if(!['clover:0','clover:1'].includes(action)||g.deck.length<2)return game;
   const a=g.deck.pop(),b=g.deck.pop(),choice=Number(action.at(-1));g.pending=null;
   g.discarded.push(choice===0?b:a);log(g,p.name+' chose one of two cards with Lucky Clover.');receive(g,i,choice===0?a:b);
  }else return game;
 }else if(action==='play-hex'){
  if(!canPlay(game,i,'hex'))return game;g.pending={type:'hex',player:i};return g;
 }else if(action==='play-clover'){
  if(!canPlay(game,i,'clover'))return game;q.clovers--;log(g,p.name+' played Lucky Clover.');g.pending={type:'clover',player:i};return g;
 }else if(action==='draw'){
  if(q.forcedDraw>0)q.forcedDraw--;draw(g,i);
 }else if(action==='bank'){
  if(p.forcedDraw>0)return game;settle(g,i,'banked');
 }else return game;
 return advance(g);
}
export function nextRound(game,rng=Math.random){
 if(game.phase!=='roundEnd')return game;
 const g=clone(game);g.round++;g.deck=makeDeck(rng);g.discarded=[];g.turn=(g.round-1)%g.players.length;g.phase='playing';g.pending=null;g.revealed=null;g.effect=null;g.finalBank=[];
 g.players=g.players.map(fresh);log(g,'Round '+g.round+' begins.');return g;
}
export function botDecision(g,index=actorIndex(g)){
 const p=g.players[index],counts=remainingCounts(g);
 if(g.pending){
  const type=g.pending.type;
  if(type==='attack'){
   if(!g.pending.reflected&&p.mirrors&&g.players[g.pending.source].status==='active')return 'reflect';
   return g.pending.attack==='hex'?'accept':(g.deck.length&&!g.finalBank.includes(index)&&bustProbability(g,index)<=Math.min(p.risk,0.22)?'lock-draw':'lock-bank');
  }
  if(type==='vault')return 'vault:'+([...p.hand].sort((a,b)=>(b+counts[b-1]*2)-(a+counts[a-1]*2))[0]);
  if(type==='lock'||type==='hex'){
   const targets=g.players.map((r,i)=>({r,i})).filter(({r,i})=>i!==index&&r.status==='active');
   targets.sort((a,b)=>type==='hex'?(publicScore(b.r)*publicRisk(g,b.i))-(publicScore(a.r)*publicRisk(g,a.i)):(b.r.total+publicScore(b.r))-(a.r.total+publicScore(a.r)));
   return type+':'+targets[0].i;
  }
  if(type==='clover'){
   const value=n=>isRank(n)?p.hand.includes(n)?(p.wards||p.chances?0:-potentialScore(p)):scoreHand([...p.hand,n])-scoreHand(p.hand):4;
   return value(g.deck.at(-1))>=value(g.deck.at(-2))?'clover:0':'clover:1';
  }
  return p.hand.includes(g.deck.at(-1))&&!p.wards&&!p.chances?'tuck':'keep';
 }
 if(!g.deck.length)return 'bank';
 if(p.forcedDraw)return 'draw';
 if(canPlay(g,index,'hex')&&g.players.some((r,i)=>i!==index&&r.status==='active'&&r.hand.length>=2&&publicRisk(g,i)>=0.18))return 'play-hex';
 if(canPlay(g,index,'clover')&&(publicRisk(g,index)>=0.15||p.hand.length>=2))return 'play-clover';
 if(!p.hand.length)return 'draw';
 const risk=bustProbability(g,index),current=scoreHand(p.hand)+powerBonus(p),numberCount=sum(counts);
 const gain=(counts.reduce((s,count,i)=>s+count*(p.hand.includes(i+1)?(p.wards||p.chances?0:-current):scoreHand([...p.hand,i+1])-scoreHand(p.hand)),0)+3*(g.deck.length-numberCount))/g.deck.length;
 const rivalTarget=Math.max(...g.players.filter((_,i)=>i!==index).map(r=>r.total+publicScore(r)));
 const trailing=p.total+potentialScore(p)<rivalTarget, humanDone=g.players[0].status!=='active';
 const chase=trailing&&(humanDone||g.round===ROUND_COUNT)?0.06:0;
 return risk<=p.risk+chase&&(gain>=0||p.style==='Bold'||chase>0)?'draw':'bank';
}
