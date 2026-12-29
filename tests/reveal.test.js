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
    start(['hex',8,4]);
    reveal(/Joe drew Hex/);assert.equal($('reveal-continue').textContent,'Resolve power');$('reveal-continue').fire('click');
    assert.equal($('handoff').open,false);assert.equal($('choice').hidden,false);
    $('choice').fire('click',{target:{closest:()=>({dataset:{action:'hex:1'}})}});assert.equal($('handoff').open,true);$('ready').fire('click');assert.equal($('bank').disabled,true);
    reveal(/Laura drew 8/);pass(/Joe/);
  }finally{Math.random=originalRandom;delete globalThis.document;}
});
