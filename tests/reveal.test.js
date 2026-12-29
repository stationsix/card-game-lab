import test from 'node:test';
import assert from 'node:assert/strict';
import {RANK_COUNTS,POWERS} from '../engine.js';

// Minimal DOM doubles exercise the actual UI event handlers without a browser dependency.
class Element {
  constructor(){this.open=false;this.hidden=false;this.checked=true;this.disabled=false;this.value='';this.textContent='';this.innerHTML='';this.style={};this.handlers={};this.classList={toggle(){}};}
  addEventListener(name,fn){this.handlers[name]=fn;}
  showModal(){this.open=true;}
  close(){this.open=false;}
  fire(name,extra={}){this.handlers[name]?.({preventDefault(){},...extra});}
}
function fixedDraws(cards){
  const deck=RANK_COUNTS.flatMap((n,i)=>Array(n).fill(i+1)).concat(Object.entries(POWERS).flatMap(([k,p])=>Array(p.count).fill(k)));
  const values=[];
  for(let i=deck.length-1;i>0;i--){
    const desired=cards[deck.length-1-i],j=desired===undefined?i:deck.indexOf(desired);
    assert.ok(j>=0&&j<=i);
    values.push((j+.25)/(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];
  }
  let i=0;return ()=>values[i++%values.length];
}
test('local reveal holds handoff until acknowledged, including busts and powers',async()=>{
  const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  const originalRandom=Math.random;
  globalThis.document={getElementById:$};
  try{
    await import('../app.js');
    function start(cards){Math.random=fixedDraws(cards);$('game-mode').value='local';$('name-one').value='Joe';$('name-two').value='Laura';$('setup-form').fire('submit');}
    function reveal(expected){
      $('draw').fire('click');assert.equal($('draw-reveal').open,true);assert.equal($('handoff').open,false);
      assert.match($('reveal-title').textContent,expected);assert.equal($('draw').disabled,true);assert.equal($('bank').disabled,true);
    }
    function pass(next){
      $('reveal-continue').fire('click');assert.equal($('draw-reveal').open,false);
      assert.equal($('handoff').open,true);assert.match($('handoff-title').textContent,next);$('ready').fire('click');
    }
    start([8,4,8,5]);
    reveal(/Joe drew 8/);assert.equal($('reveal-points').textContent,'8 round points');
    $('draw').fire('click');assert.equal($('reveal-title').textContent,'Joe drew 8');
    pass(/Laura/);reveal(/Laura drew 4/);pass(/Joe/);reveal(/Busted/);assert.match($('reveal-summary').textContent,/duplicate/);pass(/Laura/);
    reveal(/Laura drew 5/);$('reveal-continue').fire('click');assert.equal($('handoff').open,false);assert.match($('message').textContent,/Laura/);
    const inspect=i=>$('hand').fire('click',{target:{closest:()=>({dataset:{powerIndex:String(i)}})}});
    const choose=action=>$('choice').fire('click',{target:{closest:()=>({dataset:{action}})}});
    const react=reaction=>$('attack-actions').fire('click',{target:{closest:()=>({dataset:{reaction}})}});
    function ready(name){assert.equal($('handoff').open,true);assert.match($('handoff-title').textContent,name);assert.equal($('hand').innerHTML,'');assert.equal($('reserve-cards').innerHTML,'');assert.equal($('choice').innerHTML,'');$('ready').fire('click');}
    start(['hex','mirror',8,4,5,6]);
    reveal(/Joe drew Hex/);
    assert.match($('reveal-summary').textContent,/Hidden reserve/);
    $('reveal-continue').fire('click');assert.equal($('reveal-card').innerHTML,'');ready(/Laura/);
    assert.ok(!$('opponents').innerHTML.includes('power-card hex'));assert.match($('opponents').innerHTML,/Hidden power/);
    assert.match($('last-draw').innerHTML,/Hidden power/);assert.ok(!$('logs').innerHTML.includes('Hex'));
    reveal(/Laura drew Mirror/);$('reveal-continue').fire('click');ready(/Joe/);
    assert.ok(!$('opponents').innerHTML.includes('power-card mirror'));assert.ok(!$('logs').innerHTML.includes('Mirror'));
    assert.match($('reserve-cards').innerHTML,/HELD/);
    inspect(0);assert.equal($('inspect-card').open,true);assert.equal($('inspect-play').hidden,false);$('inspect-art').fire('click');assert.equal($('inspect-card').open,false);assert.equal($('inspect-art').innerHTML,'');
    inspect(0);$('inspect-play').fire('click');assert.equal($('choice').hidden,false);choose('cancel-hex');assert.match($('reserve-cards').innerHTML,/HELD/);
    inspect(0);$('inspect-play').fire('click');choose('hex:1');ready(/Laura/);
    assert.equal($('lockout-notice').open,true);assert.match($('attack-actions').innerHTML,/Reflect with Mirror/);
    react('reflect');assert.equal($('attack-actions').innerHTML,'');ready(/Joe/);
    assert.equal($('lockout-notice').open,true);assert.ok(!$('attack-actions').innerHTML.includes('Reflect with Mirror'));react('accept');
    // Joe played the attack as his turn; Laura plays next, and Joe is forced to draw on his following turn.
    ready(/Laura/);reveal(/Laura drew 8/);pass(/Joe/);assert.equal($('bank').disabled,true);
    reveal(/Joe drew 4/);pass(/Laura/);assert.match($('opponents').innerHTML,/power-card hex/);assert.match($('opponents').innerHTML,/power-card mirror/);
    start([8,4,'ward',5,8,6]);
    reveal(/Joe drew 8/);pass(/Laura/);reveal(/Laura drew 4/);pass(/Joe/);
    reveal(/Joe drew Ward/);pass(/Laura/);assert.ok(!$('opponents').innerHTML.includes('power-card ward'));reveal(/Laura drew 5/);pass(/Joe/);assert.match($('reserve-cards').innerHTML,/HELD/);
    reveal(/Ward protected/);assert.match($('reveal-card').innerHTML,/SPENT/);assert.match($('reveal-summary').textContent,/duplicate 8/);pass(/Laura/);
    reveal(/Laura drew 6/);pass(/Joe/);assert.match($('hand').innerHTML,/SPENT/);inspect(0);assert.match($('inspect-status').textContent,/already used/);$('inspect-close').fire('click');
    start([8,4,'lock',7,9]);
    reveal(/Joe drew 8/);pass(/Laura/);reveal(/Laura drew 4/);pass(/Joe/);
    reveal(/Joe drew Lockout/);$('reveal-continue').fire('click');choose('lock:1');
    assert.equal($('lockout-notice').open,false);ready(/Laura/);assert.equal($('lockout-notice').open,true);assert.match($('lockout-title').textContent,/Laura, you’ve been locked out/);assert.match($('lockout-card').innerHTML,/power-card lock/);assert.match($('attack-actions').innerHTML,/Draw one last card/);
    react('lock-draw');assert.equal($('draw-reveal').open,true);assert.match($('reveal-title').textContent,/Laura drew 7/);assert.match($('reveal-points').textContent,/11 points banked/);$('reveal-continue').fire('click');ready(/Joe/);assert.equal($('draw').disabled,false);
    reveal(/Joe drew 9/);$('reveal-continue').fire('click');
    start(['clover',4,8,'mirror',9]);
    reveal(/Joe drew Lucky Clover/);pass(/Laura/);reveal(/Laura drew 4/);pass(/Joe/);inspect(0);$('inspect-play').fire('click');assert.match($('choice').innerHTML,/Mirror/);choose('clover:0');assert.match($('reveal-title').textContent,/Joe drew 8/);pass(/Laura/);assert.equal($('choice').innerHTML,'');assert.ok(!$('logs').innerHTML.includes('Mirror'));
    start([3,4,5]);$('tips').checked=false;$('hint').checked=false;$('tracker-option').checked=false;$('tips').fire('change');assert.equal($('bonus').hidden,true);assert.equal($('risk').hidden,true);assert.equal($('deck-tracker').hidden,true);$('settings-button').fire('click');assert.equal($('settings').open,true);$('settings-close').fire('click');assert.equal($('settings').open,false);
  }finally{Math.random=originalRandom;delete globalThis.document;}
});
