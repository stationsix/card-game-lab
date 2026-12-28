export const RANKS = 8;
// Original Highline distribution: rare low ranks and increasingly common high ranks.
export const RANK_COUNTS = Object.freeze([1,2,4,4,6,6,8,9]);
export const ROUND_COUNT = 5;
const opponents = [
  {name:'Ellis',style:'Cautious',risk:0.19},
  {name:'Rowan',style:'Balanced',risk:0.31},
  {name:'Jules',style:'Bold',risk:0.44}
];
export function makeDeck(rng = Math.random) {
  const deck = RANK_COUNTS.flatMap((count,index)=>Array(count).fill(index+1));
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  return deck;
}
export function scoreHand(hand) {
  const set = new Set(hand);
  if(set.size!==hand.length) return 0;
  return hand.reduce((a,b)=>a+b,0)+[...set].filter(n=>set.has(n+1)).length*3;
}
export function createGame(count=3,rng=Math.random) {
  if(!Number.isInteger(count)||count<1||count>3) throw new RangeError('Choose 1–3 rivals.');
  return {round:1,players:[{name:'You',style:'Player',risk:0},...opponents.slice(0,count)].map(p=>({...p,total:0,hand:[],status:'active'})),deck:makeDeck(rng),turn:0,phase:'playing',logs:['Round 1 begins. Draw or bank.']};
}
export function remainingCounts(game) {
  const counts=Array(RANKS).fill(0);
  for(const n of game.deck)counts[n-1]++;
  return counts;
}
export function bustProbability(game,index=game.turn) {
  if(!game.deck.length)return 0;
  const hand=new Set(game.players[index].hand);
  // Every drawn card is public, so remaining rank counts can be inferred.
  return game.deck.filter(n=>hand.has(n)).length/game.deck.length;
}
export function botDecision(game,index=game.turn) {
  const p=game.players[index];
  if(!p.hand.length)return 'draw';
  if(!game.deck.length)return 'bank';
  const risk=bustProbability(game,index);
  const current=scoreHand(p.hand);
  const gain=game.deck.reduce((sum,n)=>sum+(p.hand.includes(n)?-current:scoreHand([...p.hand,n])-current),0)/game.deck.length;
  const leader=Math.max(...game.players.map(r=>r.total));
  const catchup=game.round===ROUND_COUNT&&p.total+current<leader ? 0.10:0;
  return risk<=p.risk+catchup && (gain>=0||p.style==='Bold') ? 'draw':'bank';
}
function clone(game){return {...game,deck:[...game.deck],players:game.players.map(p=>({...p,hand:[...p.hand]})),logs:[...game.logs]};}
function endRound(g) {
  for(const p of g.players){if(p.status==='active')p.status='banked'; if(p.status==='banked')p.total+=scoreHand(p.hand);}
  g.phase=g.round===ROUND_COUNT?'finished':'roundEnd';
  g.logs.unshift('Round '+g.round+' complete.');
}
export function act(game,action) {
  if(game.phase!=='playing'||!['draw','bank'].includes(action))return game;
  const g=clone(game);const p=g.players[g.turn];
  if(p.status!=='active')return game;
  if(action==='draw'&&g.deck.length){
    const n=g.deck.pop();const duplicate=p.hand.includes(n);p.hand.push(n);
    if(duplicate){p.status='busted';g.logs.unshift(p.name+' drew '+n+' twice and busted.');}
    else {g.logs.unshift(p.name+' drew '+n+'.');if(p.hand.length===RANKS){p.status='banked';g.logs.unshift(p.name+' completed the whole line!');}}
  } else {p.status='banked';g.logs.unshift(p.name+' banked '+scoreHand(p.hand)+' points.');}
  if(!g.deck.length||g.players.every(p=>p.status!=='active')){endRound(g);return g;}
  for(let i=1;i<=g.players.length;i++){const next=(g.turn+i)%g.players.length;if(g.players[next].status==='active'){g.turn=next;break;}}
  return g;
}
export function nextRound(game,rng=Math.random) {
  if(game.phase!=='roundEnd')return game;
  const g=clone(game);g.round++;g.deck=makeDeck(rng);g.turn=(g.round-1)%g.players.length;g.phase='playing';
  g.players=g.players.map(p=>({...p,hand:[],status:'active'}));g.logs.unshift('Round '+g.round+' begins.');
  return g;
}
