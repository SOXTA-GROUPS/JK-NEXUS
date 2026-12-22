"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const html=readFileSync(path.join(__dirname,"index.html"),"utf8");

// A tiny DOM event harness, not a browser or a layout engine.
// Run the exact inline JavaScript in index.html, with the methods the entry uses.
class Element {
  constructor(){
    this.children=[];this.listeners={};this.attributes={};this.dataset={};
    this.disabled=false;this.hidden=false;this.value=0;this.textContent="";
    this.classList={add:(name)=>this.className=(this.className||"")+" "+name};
  }
  replaceChildren(...items){this.children=items;}
  append(...items){this.children.push(...items);}
  setAttribute(name,value){this.attributes[name]=value;}
  addEventListener(name,fn){this.listeners[name]=fn;}
  click(){if(!this.disabled&&!this.hidden)this.listeners.click?.({});}
  focus(){}
}
function boot(){
  const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,new Element()]));
  const buttons=[...html.matchAll(/data-move="([^"]+)"/g)].map(([,direction])=>{
    const button=new Element();button.dataset.move=direction;return button;
  });
  const events={};
  const document={
    getElementById:id=>ids[id],
    createElement:()=>new Element(),
    querySelectorAll:()=>buttons,
    addEventListener:(name,callback)=>{events[name]=callback;}
  };
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  vm.runInNewContext(scripts[0][1],{document},{filename:"index.html:inline-script"});
  return {ids,buttons,
    key(...keys){for(const key of keys)events.keydown({key,preventDefault(){}});},
    answer(text){const choice=ids.puzzle.children.flatMap(x=>x.children).find(x=>x.textContent===text);assert.ok(choice,text);choice.click();},
    tile(r,c){ids.map.children[r*5+c].click();}
  };
}
test("JK NEXUS entry script renders 25 tiles, title, and no remote asset references",()=>{
  const p=boot();
  assert.match(html,/<title>JK NEXUS/);
  assert.equal(p.ids.map.children.length,25);
  assert.equal(p.ids.energy.textContent,"16 / 22");
  assert.doesNotMatch(html,/(?:src|href)\s*=\s*["']https?:/i);
  assert.doesNotMatch(html,/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/);
});
test("JK NEXUS blocked direction, map tile and dpad events",()=>{
  const p=boot();
  p.key("ArrowDown","ArrowUp","ArrowLeft");
  assert.equal(p.ids.energy.textContent,"16 / 22");
  p.tile(0,1);
  p.buttons.find(x=>x.dataset.move==="1,0").click();
  assert.equal(p.ids.energy.textContent,"14 / 22");
  assert.match(p.ids.map.children[6].attributes["aria-label"],/your location/);
});
test("JK NEXUS actual UI events complete all relays, recharge and win",()=>{
  const p=boot();
  p.key("d","s","s","d");
  assert.equal(p.ids.charge.hidden,false);
  p.ids.charge.click();
  assert.equal(p.ids.energy.textContent,"22 / 22");
  assert.equal(p.ids.charge.hidden,true);
  p.key("d","w","w");p.answer("32");
  p.key("s","s","d");p.answer("15");
  p.key("a","a","a","a","s","s");p.answer("Cyan");
  p.key("d","d","d","d");
  assert.equal(p.ids.relays.textContent,"3 / 3");
  assert.equal(p.ids.phase.textContent,"Mission complete");
  assert.match(p.ids.message.textContent,/MISSION COMPLETE/);
  assert.ok(p.buttons.every(x=>x.disabled));
});
test("JK NEXUS incorrect answer penalty, loss and reset events",()=>{
  const p=boot();
  p.key("d","s","s","d","d","w","w");
  assert.equal(p.ids.energy.textContent,"9 / 22");
  for(let i=0;i<5;i++)p.answer("24");
  assert.equal(p.ids.phase.textContent,"Mission ended");
  assert.equal(p.ids.energy.textContent,"0 / 22");
  assert.ok(p.buttons.every(x=>x.disabled));
  p.ids.reset.click();
  assert.equal(p.ids.energy.textContent,"16 / 22");
  assert.equal(p.ids.relays.textContent,"0 / 3");
  assert.equal(p.ids.phase.textContent,"Exploring");
});
test("JK NEXUS exit locked without relays",()=>{
  const p=boot();
  p.key("d","s","s","d","d","d","s","s");
  assert.equal(p.ids.room.textContent,"Extraction gate");
  assert.equal(p.ids.phase.textContent,"Exploring");
  assert.match(p.ids.message.textContent,/locked/);
});
test("JK NEXUS relay completion and recharge cannot repeat",()=>{
  const p=boot();
  p.key("d","s","s","d");p.ids.charge.click();
  p.key("d","w","w");p.answer("32");
  p.key("s","w");
  assert.equal(p.ids.puzzle.textContent,"Relay restored.");
  assert.equal(p.ids.puzzle.children.length,0);
  p.key("s","s","a");
  assert.equal(p.ids.room.textContent,"Recharge cell");
  assert.equal(p.ids.charge.hidden,true);
  assert.equal(p.ids.relays.textContent,"1 / 3");
});
