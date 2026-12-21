const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = name => fs.readFileSync(path.join(__dirname,name),"utf8");
const html = read("index.html");
class Element {
  constructor(tag="div") {
    this.tagName=tag; this.children=[]; this.value=""; this.textContent="";
    this.hidden=false; this.listeners={}; this.attrs={}; this.classes=new Set();
    this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};
  }
  addEventListener(name,fn){this.listeners[name]=fn;}
  appendChild(child){this.children.push(child);return child;}
  replaceChildren(){this.children=[];}
  setAttribute(k,v){this.attrs[k]=v;}
  focus(){this.focused=true;}
  select(){this.selected=true;}
  setSelectionRange(start,end){this.range=[start,end];}
  click(){return this.listeners.click?.({target:this});}
  input(value){this.value=value;return this.listeners.input?.({target:this});}
}
const ids=Object.fromEntries(["productGrid","searchInput","inquiryPanel","inquiryTitle","inquiryDraft","copyStatus","copyDraftBtn","selectDraftBtn","closeDraftBtn"].map(id=>[id,new Element()]));
ids.inquiryPanel.hidden=true;
const filters=Array.from({length:5},()=>new Element("button"));
const clipboard={writes:[],writeText:async text=>clipboard.writes.push(text)};
const navigator={clipboard};
const ctx=vm.createContext({navigator,document:{getElementById:id=>{assert.ok(ids[id],id);return ids[id]},querySelectorAll:s=>{assert.equal(s,".filter-btn");return filters;},createElement:t=>new Element(t)}});
vm.runInContext(read("products.js")+"\n"+read("app.js"),ctx);
const grid=ids.productGrid, draft=ids.inquiryDraft, status=ids.copyStatus, panel=ids.inquiryPanel;
const cardButtons=()=>grid.children.map(c=>c.children[1].children.at(-1));
const categories=["all","full","open","offroad","retro"];
const category=i=>ctx.setCategory(categories[i],filters[i]);
let n=0;
async function check(label,fn){await fn();console.log("PASS",label);n++}
(async()=>{
  await check("baseline two cards, distinct button names",()=>{
    assert.equal(grid.children.length,2);
    assert.equal(cardButtons()[0].attrs["aria-label"],"建立 LS2 FF800 詢價草稿");
    assert.equal(cardButtons()[1].attrs["aria-label"],"建立 Biltwell Bonanza 詢價草稿");
    assert.equal(panel.hidden,true);
  });
  await check("LS2 click produces exact model and editable field",()=>{
    cardButtons()[0].click();
    assert.equal(panel.hidden,false);
    assert.match(draft.value,/LS2 FF800/);assert.doesNotMatch(draft.value,/Biltwell/);
    assert.equal(ids.inquiryTitle.textContent,"詢價草稿：LS2 FF800");
    draft.input(draft.value+" 尺寸 M");assert.match(draft.value,/尺寸 M/);
  });
  await check("Biltwell after LS2 resets all previous details",()=>{
    cardButtons()[1].click();
    assert.match(draft.value,/Biltwell Bonanza/);
    assert.doesNotMatch(draft.value,/LS2|尺寸 M/);
    assert.equal(status.textContent,"");
  });
  await check("copy uses edited draft rather than template",async()=>{
    draft.input("測試草稿：Biltwell Bonanza，詢問尺寸 L。");
    await ids.copyDraftBtn.click();
    assert.equal(clipboard.writes.at(-1),draft.value);
    assert.match(status.textContent,/已複製.*尚未發送/);
  });
  await check("clipboard permission denial preserves selectable draft",async()=>{
    navigator.clipboard={writeText:async()=>{throw new Error("denied")}};
    const before=draft.value;
    await ids.copyDraftBtn.click();
    assert.equal(draft.value,before);assert.deepEqual(draft.range,[0,before.length]);
    assert.match(status.textContent,/無法自動複製.*手動複製/);
  });
  await check("missing clipboard API supports alternate selection",async()=>{
    delete navigator.clipboard;
    await ids.copyDraftBtn.click();
    assert.match(status.textContent,/手動複製/);assert.equal(draft.selected,true);
  });
  await check("manual selection button selects current text",()=>{
    draft.input("新草稿");ids.selectDraftBtn.click();
    assert.deepEqual(draft.range,[0,3]);assert.match(status.textContent,/選取全文/);
  });
  await check("empty draft does not copy",async()=>{
    navigator.clipboard=clipboard;const old=clipboard.writes.length;
    draft.input("   ");await ids.copyDraftBtn.click();
    assert.equal(clipboard.writes.length,old);assert.match(status.textContent,/空白/);
  });
  await check("delayed old copy feedback cannot overwrite next product",async()=>{
    let fulfill; navigator.clipboard={writeText:()=>new Promise(r=>fulfill=r)};
    cardButtons()[0].click();let p=ids.copyDraftBtn.click();
    cardButtons()[1].click();fulfill();await p;
    assert.match(draft.value,/Biltwell/);assert.equal(status.textContent,"");
  });
  await check("close clears text and returns focus to selected card",()=>{
    const button=cardButtons()[1];ids.closeDraftBtn.click();
    assert.equal(panel.hidden,true);assert.equal(draft.value,"");assert.equal(button.focused,true);
  });
  await check("full category shows one existing model",()=>{
    category(1);assert.equal(grid.children.length,1);assert.match(cardButtons()[0].attrs["aria-label"],/LS2/);
    assert.equal(filters[1].attrs["aria-pressed"],"true");
  });
  await check("empty category clears draft and restores all via reset",()=>{
    cardButtons()[0].click();category(3);assert.equal(panel.hidden,true);
    assert.equal(draft.value,"");assert.equal(grid.children[0].className,"empty-products");
    grid.children[0].children[1].click();assert.equal(grid.children.length,2);
    assert.equal(filters[0].attrs["aria-pressed"],"true");
  });
  await check("search matches and empty result clears both filters",()=>{
    ids.searchInput.input("bILtWeLL");assert.equal(grid.children.length,1);
    assert.match(cardButtons()[0].attrs["aria-label"],/Biltwell/);
    category(1);assert.equal(grid.children[0].className,"empty-products");
    grid.children[0].children[1].click();assert.equal(ids.searchInput.value,"");
    assert.equal(grid.children.length,2);
  });
  await check("sample source unchanged, status-qualified and no external send",()=>{
    assert.match(grid.children[0].children[1].children[3].textContent,/示例 NT\$ 3800/);
    assert.match(grid.children[0].children[1].children[4].textContent,/未核實/);
    assert.doesNotMatch(html,/https?:\/\/|<form|type="submit"/i);
    assert.doesNotMatch(read("app.js"),/https?:\/\/|fetch\(|window\.open|localStorage|sessionStorage|XMLHttpRequest/);
    assert.match(html,/<textarea id="inquiryDraft" rows="5"/);
    assert.doesNotMatch(html,/<textarea[^>]*(?:readonly|disabled)/i);
  });
  console.log(n+"/"+n+" regression cases passed (simulated DOM, not device)");
})().catch(e=>{console.error(e);process.exitCode=1});
