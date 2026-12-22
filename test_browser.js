"use strict";
const {chromium}=require("playwright");
const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");

let browser;
const file=pathToFileURL(path.join(__dirname,"index.html")).href;
before(async()=>{browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});});
after(async()=>{await browser?.close();});
async function pageFor(t,mobile=false){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1024,height:800},hasTouch:mobile});
  t.after(()=>page.close());
  const errors=[], requests=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",request=>requests.push(request.url()));
  await page.goto(file);
  t.after(()=>{assert.deepEqual(errors,[]);assert.deepEqual(requests,[file]);});
  return page;
}
const read=async(page,id)=>await page.locator("#"+id).textContent();
const key=async(page,...keys)=>{for(const k of keys)await page.keyboard.press(k);};

test("JK NEXUS offline entry loads, map renders; blocked moves cost no energy",async t=>{
  const p=await pageFor(t);
  assert.match(await p.title(),/JK NEXUS/);
  assert.equal(await p.locator(".tile").count(),25);
  assert.equal(await read(p,"energy"),"16 / 22");
  await key(p,"ArrowDown","ArrowLeft","ArrowUp");
  assert.equal(await read(p,"energy"),"16 / 22");
  assert.match(await read(p,"message"),/blocked/);
});

test("JK NEXUS keyboard route wins all three puzzles and exits",async t=>{
  const p=await pageFor(t);
  await key(p,"ArrowRight","ArrowDown","ArrowDown","ArrowRight");
  assert.equal(await read(p,"room"),"Recharge cell");
  await p.locator("#charge").click();
  assert.equal(await read(p,"energy"),"22 / 22");
  assert.equal(await p.locator("#charge").isVisible(),false);
  await key(p,"ArrowRight","ArrowUp","ArrowUp");
  await p.getByRole("button",{name:"32",exact:true}).click();
  assert.equal(await read(p,"relays"),"1 / 3");
  await key(p,"ArrowDown","ArrowDown","ArrowRight");
  await p.getByRole("button",{name:"15",exact:true}).click();
  assert.equal(await read(p,"relays"),"2 / 3");
  await key(p,"ArrowLeft","ArrowLeft","ArrowLeft","ArrowLeft","ArrowDown","ArrowDown");
  await p.getByRole("button",{name:"Cyan",exact:true}).click();
  assert.equal(await read(p,"relays"),"3 / 3");
  await key(p,"ArrowRight","ArrowRight","ArrowRight","ArrowRight");
  assert.equal(await read(p,"phase"),"Mission complete");
  assert.match(await read(p,"message"),/MISSION COMPLETE/);
  assert.equal(await p.getByRole("button",{name:"Move right"}).isDisabled(),true);
});

test("JK NEXUS wrong puzzle answers consume energy and lose; reset works",async t=>{
  const p=await pageFor(t);
  await key(p,"d","s","s","d","d","w","w");
  assert.equal(await read(p,"energy"),"9 / 22");
  for(let i=0;i<5;i++)await p.getByRole("button",{name:"24",exact:true}).click();
  assert.equal(await read(p,"energy"),"0 / 22");
  assert.equal(await read(p,"phase"),"Mission ended");
  assert.equal(await p.getByRole("button",{name:"Move down"}).isDisabled(),true);
  await p.getByRole("button",{name:"Restart mission"}).click();
  assert.equal(await read(p,"energy"),"16 / 22");
  assert.equal(await read(p,"relays"),"0 / 3");
  assert.equal(await read(p,"phase"),"Exploring");
});

test("JK NEXUS mobile viewport, touch map and directional controls work without overflow",async t=>{
  const p=await pageFor(t,true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  await p.getByRole("button",{name:"Row 1, column 2: Passage"}).tap();
  await p.getByRole("button",{name:"Move down"}).tap();
  assert.equal(await read(p,"energy"),"14 / 22");
  assert.equal(await p.getByRole("button",{name:"Row 2, column 2: Passage, your location"}).count(),1);
  assert.ok(await p.getByRole("button",{name:"Move down"}).boundingBox().then(b=>b.height>=44));
});

test("JK NEXUS extraction stays locked until relays restored",async t=>{
  const p=await pageFor(t);
  await key(p,"d","s","s","d","d","d","s","s");
  assert.equal(await read(p,"room"),"Extraction gate");
  assert.equal(await read(p,"phase"),"Exploring");
  assert.match(await read(p,"message"),/locked/);
});

test("JK NEXUS completed relay cannot be repeated and recharge is single-use",async t=>{
  const p=await pageFor(t);
  await key(p,"d","s","s","d");
  await p.locator("#charge").click();
  await key(p,"d","w","w");
  await p.getByRole("button",{name:"32",exact:true}).click();
  await key(p,"s","w"); // blocked at row 2, col 3
  await key(p,"w");
  assert.equal(await p.getByRole("button",{name:"32",exact:true}).count(),0);
  assert.equal(await read(p,"relays"),"1 / 3");
  await key(p,"s","s","a");
  assert.equal(await read(p,"room"),"Recharge cell");
  assert.equal(await p.locator("#charge").isVisible(),false);
});
