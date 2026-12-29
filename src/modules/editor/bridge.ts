// Preview editor bridge (roadmap V8 — Visual Editor redesign).
//
// Serves ONE purpose: inside the BUNDLE-engine preview iframe (?sfedit=1,
// owner sessions only), give the editor shell real, structural element
// selections. Agent-written HTML has no stable ids, so the bridge reports the
// nearest STRUCTURAL descriptor (tag + dominant text + geometry) via
// postMessage — the parent resolves it against the spec/blueprint (refs.ts).
// The user can also drop numbered MARKER pins with a note; the note rides
// along with the ref into the task queue.
//
// The script is a static string (no eval, no untrusted interpolation — the
// only dynamic payload is the config JSON, JSON.stringify-escaped like the
// widget serve-time injection). It is injected ONLY when isOwner && sfedit=1,
// so public surfaces never serve it.

export type BridgeConfig = {
  pagePath: string;
  locale: "fa" | "en";
  /** Localized UI strings rendered by the bridge itself. */
  labels: {
    markerPlaceholder: string;
    markerSave: string;
    markerCancel: string;
    selected: string;
  };
};

export function bridgeScriptHtml(config: BridgeConfig): string {
  const cfg = JSON.stringify(config).replace(/</g, "\\u003c");
  // PURE JS ONLY — the injection point renders <script dangerouslySetInnerHTML>
  // and innerHTML must NOT contain the <script> wrapper itself (a literal
  // "<script>" inside the element body is a SyntaxError and the whole bridge
  // silently never runs — the exact bug that killed every bundle-mode
  // selection). `\u003c`-escaping keeps `</script>`-style breakouts impossible
  // even inside the JS body.
  return `(function(){"use strict";
var CONFIG=${cfg};
var MODE="select";
var hoverEl=null,selectedEl=null,overlay=null,outline=null,ring=null,pins=[],pinSeq=0;

function ensureOverlays(){
  if(overlay)return;
  overlay=document.createElement("div");
  overlay.setAttribute("data-sf-bridge","");
  overlay.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:2147483000;";
  document.documentElement.appendChild(overlay);
  outline=document.createElement("div");
  outline.style.cssText="position:fixed;pointer-events:none;z-index:2147483001;border:1.5px dashed rgba(99,102,241,.85);border-radius:4px;display:none;";
  ring=document.createElement("div");
  ring.style.cssText="position:fixed;pointer-events:none;z-index:2147483002;border:2px solid #6366f1;border-radius:4px;display:none;box-shadow:0 0 0 4px rgba(99,102,241,.18);";
  overlay.appendChild(outline);overlay.appendChild(ring);
  var style=document.createElement("style");
  style.textContent="[data-sf-bridge-pin]{position:absolute;z-index:2147483003;pointer-events:auto;min-width:22px;height:22px;border-radius:999px;background:#6366f1;color:#fff;font:600 12px/22px system-ui,sans-serif;text-align:center;padding:0 6px;box-shadow:0 2px 8px rgba(0,0,0,.35);cursor:default}";
  overlay.appendChild(style);
  window.addEventListener("scroll",draw,true);
  window.addEventListener("resize",draw);
}

function boxOf(el){var r=el.getBoundingClientRect();return{top:r.top,left:r.left,width:r.width,height:r.height};}

function draw(){
  if(outline&&hoverEl){var b=boxOf(hoverEl);outline.style.display="block";outline.style.top=b.top+"px";outline.style.left=b.left+"px";outline.style.width=b.width+"px";outline.style.height=b.height+"px";}
  else if(outline){outline.style.display="none";}
  if(ring&&selectedEl){var b2=boxOf(selectedEl);ring.style.display="block";ring.style.top=b2.top+"px";ring.style.left=b2.left+"px";ring.style.width=b2.width+"px";ring.style.height=b2.height+"px";}
  else if(ring){ring.style.display="none";}
}

function dominantText(el){
  var t=(el.innerText||el.textContent||"").replace(/\\s+/g," ").trim();
  return t.slice(0,160);
}

function descriptor(el){
  return{tag:(el.tagName||"div").toLowerCase(),textSnippet:dominantText(el)};
}

function post(msg){try{window.parent.postMessage(Object.assign({source:"sf-editor-bridge",pagePath:CONFIG.pagePath},msg),"*");}catch(e){}}

// Fine-grained picking: the user aims at WHAT THEY SEE (a button, a heading,
// a price line) — not the enclosing <section>. Priority:
//   1. nearest semantic element (button/a/heading/p/li/img/…) within 4 hops;
//   2. nearest element holding its OWN text (div-wrapped titles/CTAs in
//      agent-written HTML) within 3 hops;
//   3. nearest structural container (section/header/footer/…);
//   4. the raw element.
var SEMANTIC=/^(button|a|h1|h2|h3|h4|h5|h6|p|li|img|blockquote|label|figcaption|summary|th|td)$/i;

function directText(el){
  var kids=el.childNodes;
  for(var i=0;i<kids.length;i++){
    if(kids[i].nodeType===3&&(kids[i].textContent||"").trim().length>0)return true;
  }
  return false;
}

function pickElement(x,y){
  var el=document.elementFromPoint(x,y);
  if(!el)return null;
  if(el.hasAttribute&&el.hasAttribute("data-sf-bridge"))return null;
  var node=el,depth=0;
  while(node&&node.parentElement&&depth<4){
    if(node.tagName&&SEMANTIC.test(node.tagName))return node;
    node=node.parentElement;depth++;
  }
  node=el;depth=0;
  while(node&&depth<3){
    if(node.tagName&&node.tagName!=="SCRIPT"&&node.tagName!=="STYLE"&&directText(node))return node;
    node=node.parentElement;depth++;
  }
  node=el;depth=0;
  while(node&&node.parentElement&&depth<6){
    var tag=(node.tagName||"").toLowerCase();
    if(tag==="section"||tag==="header"||tag==="footer"||tag==="article"||tag==="nav"||tag==="main")return node;
    node=node.parentElement;depth++;
  }
  return el||node;
}

document.addEventListener("mousemove",function(e){
  if(MODE==="none"){if(outline)outline.style.display="none";return;}
  ensureOverlays();
  var el=pickElement(e.clientX,e.clientY);
  hoverEl=el;draw();
},true);

document.addEventListener("click",function(e){
  if(MODE==="none")return;
  var target=e.target;
  if(target&&target.closest&&target.closest("[data-sf-bridge]"))return;
  e.preventDefault();e.stopPropagation();
  ensureOverlays();
  if(MODE==="select"){
    var el=pickElement(e.clientX,e.clientY);
    if(!el)return;
    selectedEl=el;draw();
    post({type:"sf:select",descriptor:descriptor(el),viewport:{x:e.clientX,y:e.clientY}});
  }else if(MODE==="marker"){
    pinSeq+=1;
    var el2=pickElement(e.clientX,e.clientY);
    var pin=document.createElement("div");
    pin.setAttribute("data-sf-bridge-pin","");
    pin.textContent=String(pinSeq);
    var b=el2?boxOf(el2):{top:e.clientY,left:e.clientX,width:0,height:0};
    pin.style.top=(b.top+ (b.height>24?8:0))+"px";
    pin.style.left=(b.left+Math.max(0,(b.width-22)/2))+"px";
    pin.style.position="fixed";
    overlay.appendChild(pin);
    openPinEditor(pin,{num:pinSeq,descriptor:el2?descriptor(el2):{tag:"div",textSnippet:""},viewport:{x:e.clientX,y:e.clientY}});
  }
},true);

// Double-click (select mode): report the PRECISELY clicked element text on
// top of the structural descriptor — the parent resolves the exact prop
// (props.title, props.items[2].q, …). The selection ring moves to the
// precise text element, so the user SEES the tighter target.
document.addEventListener("dblclick",function(e){
  if(MODE!=="select")return;
  var target=e.target;
  if(target&&target.closest&&target.closest("[data-sf-bridge]"))return;
  e.preventDefault();e.stopPropagation();
  var el=pickElement(e.clientX,e.clientY);
  if(!el)return;
  var preciseEl=target,depth=0;
  while(preciseEl&&depth<3){
    if(preciseEl.tagName&&preciseEl.tagName!=="SCRIPT"&&directText(preciseEl))break;
    preciseEl=preciseEl.parentElement;depth++;
  }
  selectedEl=(preciseEl&&preciseEl.tagName)?preciseEl:el;
  draw();
  var precise=(target.innerText||target.textContent||"").replace(/\\s+/g," ").trim().slice(0,300);
  post({type:"sf:dblclick",descriptor:descriptor(el),clickText:precise,viewport:{x:e.clientX,y:e.clientY}});
},true);

function openPinEditor(pin,ctx){
  var form=document.createElement("div");
  form.setAttribute("data-sf-bridge","");
  form.style.cssText="position:fixed;z-index:2147483004;top:"+(parseInt(pin.style.top,10)+26)+"px;left:"+parseInt(pin.style.left,10)+"px;background:#111827;border:1px solid rgba(99,102,241,.5);border-radius:10px;padding:8px;width:230px;box-shadow:0 10px 30px rgba(0,0,0,.5);font:12px system-ui,sans-serif;color:#e5e7eb";
  var input=document.createElement("input");
  input.placeholder=CONFIG.labels.markerPlaceholder;
  input.style.cssText="width:100%;box-sizing:border-box;background:#0b0f19;border:1px solid #334155;border-radius:6px;color:#e5e7eb;padding:5px 7px;margin-bottom:6px";
  var row=document.createElement("div");row.style.cssText="display:flex;gap:6px;justify-content:flex-end";
  var save=document.createElement("button");save.textContent=CONFIG.labels.markerSave;save.style.cssText="background:#6366f1;border:0;border-radius:6px;color:#fff;padding:4px 10px;cursor:pointer";
  var cancel=document.createElement("button");cancel.textContent=CONFIG.labels.markerCancel;cancel.style.cssText="background:transparent;border:1px solid #334155;border-radius:6px;color:#cbd5e1;padding:4px 10px;cursor:pointer";
  row.appendChild(cancel);row.appendChild(save);
  form.appendChild(input);form.appendChild(row);
  overlay.appendChild(form);
  input.focus();
  function close(){form.remove();}
  cancel.addEventListener("click",function(){close();pin.remove();});
  save.addEventListener("click",function(){
    var note=input.value.trim();
    close();
    post({type:"sf:marker",num:ctx.num,note:note,descriptor:ctx.descriptor,viewport:ctx.viewport});
  });
  input.addEventListener("keydown",function(ev){if(ev.key==="Enter"){save.click();}if(ev.key==="Escape"){cancel.click();}});
}

window.addEventListener("message",function(ev){
  var data=ev.data;
  if(!data||data.target!=="sf-editor-bridge")return;
  if(data.type==="sf:mode"){MODE=data.mode||"select";if(MODE==="none"){if(outline)outline.style.display="none";hoverEl=null;}document.documentElement.setAttribute("data-sf-mode",MODE);}
  if(data.type==="sf:clear"){pins.forEach(function(p){p.remove();});pins=[];pinSeq=0;if(ring){ring.style.display="none";}selectedEl=null;}
});

post({type:"sf:ready"});
})();`;
}

/** Wrapper the PreviewView renders around the bridge script. Labels are
 *  embedded as a JSON string literal — `bridgeScriptHtml` escapes `<` as
 *  \u003c (script-breakout safety), so NO HTML-entity escaping here (entities
 *  would surface literally inside the script context). */
export function bridgeConfigFor(pagePath: string, locale: string, labels: BridgeConfig["labels"]): BridgeConfig {
  return {
    pagePath,
    locale: locale === "fa" ? "fa" : "en",
    labels: {
      markerPlaceholder: labels.markerPlaceholder,
      markerSave: labels.markerSave,
      markerCancel: labels.markerCancel,
      selected: labels.selected,
    },
  };
}
