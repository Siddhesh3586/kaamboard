(function(){
"use strict";
var KEY="kaamboard-v1";
var COLS=["todo","doing","done"];
var COL_LABEL={todo:"To Do",doing:"Doing",done:"Done"};
var PRIO_LABEL={high:"🔴 High",medium:"🟠 Medium",low:"🟢 Low"};
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function $(id){return document.getElementById(id);}
function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){
  return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function uid(){return "t"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function todayStr(offset){
  var d=new Date(); d.setDate(d.getDate()+(offset||0));
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}

var state=load();
function seed(){
  return {sample:true,tasks:[
    {id:uid(),title:"Portfolio me TaskBoard add karna",notes:"Live link + code link dono check karna",priority:"high",tag:"Work",due:todayStr(0),col:"doing"},
    {id:uid(),title:"Subah 30 min walk",notes:"Phone ghar par, sirf walk",priority:"medium",tag:"Health",due:todayStr(1),col:"todo"},
    {id:uid(),title:"JavaScript array methods revise",notes:"map, filter, reduce — examples ke saath",priority:"high",tag:"Study",due:todayStr(2),col:"todo"},
    {id:uid(),title:"Monthly kharcha list banana",notes:"",priority:"medium",tag:"Money",due:todayStr(4),col:"todo"},
    {id:uid(),title:"Dost ko birthday wish karna",notes:"",priority:"low",tag:"Personal",due:todayStr(0),col:"done"},
    {id:uid(),title:"Room ki safai",notes:"Desk pehle, phir almari",priority:"low",tag:"Home",due:todayStr(-1),col:"done"}
  ]};
}
function load(){
  try{
    var raw=localStorage.getItem(KEY);
    if(raw){var p=JSON.parse(raw); if(p&&Array.isArray(p.tasks)) return p;}
  }catch(e){}
  var s=seed(); save(s); return s;
}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s||state));}catch(e){}}

var editingId=null, toastTimer=null;
function toast(msg){
  var t=$("toast"); t.textContent=msg; t.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){t.hidden=true;},2600);
}

function dueBadge(task){
  if(!task.due) return "";
  var today=todayStr(0), tomorrow=todayStr(1);
  if(task.col!=="done"&&task.due<today) return '<span class="badge b-overdue">⚠ Overdue · '+fmtDate(task.due)+"</span>";
  if(task.due===today) return '<span class="badge b-today">Aaj due hai</span>';
  if(task.due===tomorrow) return '<span class="badge b-due">Kal due hai</span>';
  return '<span class="badge b-due">📅 '+fmtDate(task.due)+"</span>";
}
function fmtDate(s){
  var p=s.split("-"); if(p.length!==3) return s;
  var months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return parseInt(p[2],10)+" "+months[parseInt(p[1],10)-1];
}

function filtered(){
  var q=$("searchInput").value.trim().toLowerCase();
  var pf=$("priorityFilter").value, tf=$("tagFilter").value;
  return state.tasks.filter(function(t){
    if(pf!=="all"&&t.priority!==pf) return false;
    if(tf!=="all"&&t.tag!==tf) return false;
    if(q&&(t.title+" "+(t.notes||"")+" "+t.tag).toLowerCase().indexOf(q)===-1) return false;
    return true;
  });
}

var EMPTY={
  todo:{b:"Yahan shanti hai",p:"Karne wala kaam yahan aayega. + dabao aur pehla card lagao."},
  doing:{b:"Kuch chal nahi raha",p:"To Do se ek card uthao — ek time par ek kaam, bas."},
  done:{b:"Abhi kuch done nahi",p:"Pehla card Done me aate hi maza aayega. Chalo shuru karo!"}
};

function render(){
  var list=filtered();
  var filtering=list.length!==state.tasks.length;
  COLS.forEach(function(col){
    var box=document.querySelector('[data-cards="'+col+'"]');
    var items=list.filter(function(t){return t.col===col;});
    document.querySelector('[data-count="'+col+'"]').textContent=
      state.tasks.filter(function(t){return t.col===col;}).length;
    if(!items.length){
      box.innerHTML='<div class="empty"><b>'+(filtering?"Filter me kuch nahi mila":EMPTY[col].b)+"</b><p>"+
        (filtering?"Search ya filter badal kar dekho.":EMPTY[col].p)+"</p></div>";
      return;
    }
    box.innerHTML=items.map(function(t,i){
      var idx=COLS.indexOf(t.col);
      return '<article class="task p-'+t.priority+'" draggable="true" data-id="'+t.id+'" style="animation-delay:'+(i*60)+'ms" aria-label="'+esc(t.title)+'">'
        +'<div class="task-top"><h3>'+esc(t.title)+"</h3></div>"
        +(t.notes?'<p class="task-notes">'+esc(t.notes)+"</p>":"")
        +'<div class="badges"><span class="badge b-'+t.priority+'">'+PRIO_LABEL[t.priority]+'</span>'
        +'<span class="badge">'+esc(t.tag)+"</span>"+dueBadge(t)+"</div>"
        +'<div class="task-actions">'
        +'<button type="button" class="mini" data-move="-1" data-id="'+t.id+'" '+(idx===0?"disabled":"")+' aria-label="Move back">← '+(idx>0?COL_LABEL[COLS[idx-1]]:"")+"</button>"
        +'<button type="button" class="mini" data-move="1" data-id="'+t.id+'" '+(idx===2?"disabled":"")+' aria-label="Move forward">'+(idx<2?COL_LABEL[COLS[idx+1]]:"")+" →</button>"
        +'<button type="button" class="mini spacer-btn" data-edit="'+t.id+'">Edit</button>'
        +"</div></article>";
    }).join("");
  });
  updateStats();
  updateTagFilter();
  $("sampleNote").hidden=!state.sample;
  bindCards();
}

function animateNum(el,to){
  var from=parseInt(el.textContent,10)||0;
  if(reduced||from===to){el.textContent=to;return;}
  var start=null;
  function step(ts){
    if(!start)start=ts;
    var p=Math.min((ts-start)/550,1);
    el.textContent=Math.round(from+(to-from)*(1-Math.pow(1-p,3)));
    if(p<1)requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function updateStats(){
  var total=state.tasks.length;
  var doing=state.tasks.filter(function(t){return t.col==="doing";}).length;
  var done=state.tasks.filter(function(t){return t.col==="done";}).length;
  var today=todayStr(0);
  var overdue=state.tasks.filter(function(t){return t.col!=="done"&&t.due&&t.due<today;}).length;
  animateNum($("statTotal"),total);
  animateNum($("statDoing"),doing);
  animateNum($("statDone"),done);
  animateNum($("statOverdue"),overdue);
  var pct=total?Math.round(done/total*100):0;
  $("progressPct").textContent=pct+"%";
  $("progressFill").style.width=pct+"%";
  $("progressBarWrap").setAttribute("aria-valuenow",pct);
  $("progressLine").textContent=
    total===0?"Pehla card add karo, shuruaat yahi se hoti hai.":
    pct===100?"Sab ho gaya! Board saaf, dimaag saaf. 🎉":
    overdue>0?overdue+" kaam overdue hai — pehle wahi niptao bhai.":
    pct>=50?"Aadha kaam ho gaya, momentum bana hua hai. 🔥":
    done>0?"Shuruaat ho gayi hai — ek-ek card aage badhao.":
    "Ek card Doing me le jao, phir rukna mat.";
}

function updateTagFilter(){
  var sel=$("tagFilter"), cur=sel.value;
  var tags=[];
  state.tasks.forEach(function(t){if(tags.indexOf(t.tag)===-1)tags.push(t.tag);});
  sel.innerHTML='<option value="all">Saare tags</option>'+tags.map(function(t){
    return '<option'+(t===cur?" selected":"")+">"+esc(t)+"</option>";}).join("");
  if(cur!=="all"&&tags.indexOf(cur)===-1) sel.value="all";
}

function moveTask(id,dir){
  var t=state.tasks.filter(function(x){return x.id===id;})[0];
  if(!t)return;
  var idx=COLS.indexOf(t.col)+dir;
  if(idx<0||idx>2)return;
  t.col=COLS[idx]; save(); render();
  if(t.col==="done"){
    toast("✓ Done! \""+t.title+"\" ho gaya.");
    if(state.tasks.length&&state.tasks.every(function(x){return x.col==="done";})) confetti();
  }else{
    toast("\""+t.title+"\" → "+COL_LABEL[t.col]);
  }
}

function bindCards(){
  document.querySelectorAll("[data-move]").forEach(function(btn){
    btn.addEventListener("click",function(){moveTask(btn.getAttribute("data-id"),parseInt(btn.getAttribute("data-move"),10));});
  });
  document.querySelectorAll("[data-edit]").forEach(function(btn){
    btn.addEventListener("click",function(){openSheet(btn.getAttribute("data-edit"));});
  });
  document.querySelectorAll(".task").forEach(function(card){
    card.addEventListener("dragstart",function(e){
      card.classList.add("dragging");
      e.dataTransfer.setData("text/plain",card.getAttribute("data-id"));
      e.dataTransfer.effectAllowed="move";
    });
    card.addEventListener("dragend",function(){
      card.classList.remove("dragging");
      document.querySelectorAll(".column").forEach(function(c){c.classList.remove("drag-over");});
    });
  });
}

document.querySelectorAll(".column").forEach(function(colEl){
  colEl.addEventListener("dragover",function(e){e.preventDefault();colEl.classList.add("drag-over");});
  colEl.addEventListener("dragleave",function(){colEl.classList.remove("drag-over");});
  colEl.addEventListener("drop",function(e){
    e.preventDefault(); colEl.classList.remove("drag-over");
    var id=e.dataTransfer.getData("text/plain");
    var t=state.tasks.filter(function(x){return x.id===id;})[0];
    if(!t||t.col===colEl.getAttribute("data-col"))return;
    t.col=colEl.getAttribute("data-col"); save(); render();
    if(t.col==="done"){
      toast("✓ Done! \""+t.title+"\" ho gaya.");
      if(state.tasks.length&&state.tasks.every(function(x){return x.col==="done";})) confetti();
    }else toast("\""+t.title+"\" → "+COL_LABEL[t.col]);
  });
});

function confetti(){
  if(reduced)return;
  var box=$("confetti"), colors=["#d95d39","#e0a458","#7d8c5c","#b84a2b","#f4ecdd"];
  for(var i=0;i<70;i++){
    var p=document.createElement("i");
    p.style.left=Math.random()*100+"vw";
    p.style.background=colors[i%colors.length];
    p.style.animationDuration=(1.8+Math.random()*1.6)+"s";
    p.style.animationDelay=(Math.random()*.5)+"s";
    p.style.transform="rotate("+(Math.random()*360)+"deg)";
    box.appendChild(p);
    (function(el){setTimeout(function(){el.remove();},4200);})(p);
  }
}

/* ---- sheet (add / edit) ---- */
function openSheet(id,presetCol){
  editingId=id||null;
  var t=id?state.tasks.filter(function(x){return x.id===id;})[0]:null;
  $("sheetTitle").textContent=t?"Kaam edit karo":"Naya kaam";
  $("saveTaskBtn").textContent=t?"Save karo":"Board par lagao";
  $("deleteTaskBtn").hidden=!t;
  $("fTitle").value=t?t.title:"";
  $("fNotes").value=t?(t.notes||""):"";
  $("fPriority").value=t?t.priority:"medium";
  $("fTag").value=t?t.tag:"Personal";
  $("fDue").value=t?(t.due||""):"";
  $("fCol").value=t?t.col:(presetCol||"todo");
  $("titleError").hidden=true;
  $("overlay").hidden=false;
  document.body.style.overflow="hidden";
  setTimeout(function(){$("fTitle").focus();},60);
}
function closeSheet(){
  $("overlay").hidden=true;
  document.body.style.overflow="";
  editingId=null;
}

$("taskForm").addEventListener("submit",function(e){
  e.preventDefault();
  var title=$("fTitle").value.trim();
  if(!title){
    $("titleError").hidden=false;
    var f=$("fTitle"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake"); f.focus();
    return;
  }
  var data={title:title,notes:$("fNotes").value.trim(),priority:$("fPriority").value,
    tag:$("fTag").value,due:$("fDue").value,col:$("fCol").value};
  if(editingId){
    var t=state.tasks.filter(function(x){return x.id===editingId;})[0];
    if(t)Object.assign(t,data);
    toast("✓ Save ho gaya.");
  }else{
    data.id=uid(); state.tasks.unshift(data);
    toast("📌 \""+title+"\" "+COL_LABEL[data.col]+" me lag gaya.");
  }
  save(); closeSheet(); render();
});

$("deleteTaskBtn").addEventListener("click",function(){
  if(!editingId)return;
  var t=state.tasks.filter(function(x){return x.id===editingId;})[0];
  state.tasks=state.tasks.filter(function(x){return x.id!==editingId;});
  save(); closeSheet(); render();
  toast("🗑 \""+(t?t.title:"Card")+"\" hata diya.");
});

$("addTopBtn").addEventListener("click",function(){openSheet(null,"todo");});
$("fabBtn").addEventListener("click",function(){openSheet(null,"todo");});
$("closeSheetBtn").addEventListener("click",closeSheet);
$("cancelSheetBtn").addEventListener("click",closeSheet);
$("overlay").addEventListener("click",function(e){if(e.target===$("overlay"))closeSheet();});
document.querySelectorAll("[data-add]").forEach(function(btn){
  btn.addEventListener("click",function(){openSheet(null,btn.getAttribute("data-add"));});
});

$("searchInput").addEventListener("input",render);
$("priorityFilter").addEventListener("change",render);
$("tagFilter").addEventListener("change",render);

$("clearDoneBtn").addEventListener("click",function(){
  var n=state.tasks.filter(function(t){return t.col==="done";}).length;
  if(!n){toast("Done column pehle se saaf hai.");return;}
  state.tasks=state.tasks.filter(function(t){return t.col!=="done";});
  save(); render(); toast("🧹 "+n+" done card saaf kar diye.");
});
$("clearSampleBtn").addEventListener("click",function(){
  state={sample:false,tasks:[]}; save(); render();
  toast("Board tumhara hai ab. Pehla kaam add karo!");
  openSheet(null,"todo");
});

document.addEventListener("keydown",function(e){
  var tag=(document.activeElement&&document.activeElement.tagName)||"";
  var typing=tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT";
  if(e.key==="Escape"&&!$("overlay").hidden){closeSheet();return;}
  if(typing)return;
  if(e.key==="n"||e.key==="N"){e.preventDefault();openSheet(null,"todo");}
  if(e.key==="/"){e.preventDefault();$("searchInput").focus();}
});

/* staggered reveal */
var items=document.querySelectorAll(".reveal");
if(reduced||!("IntersectionObserver" in window)){
  items.forEach(function(el){el.classList.add("in");});
}else{
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(!en.isIntersecting)return;
      var sibs=Array.prototype.filter.call(en.target.parentElement.children,function(c){
        return c.classList&&c.classList.contains("reveal");});
      en.target.style.transitionDelay=Math.min(Math.max(0,sibs.indexOf(en.target)),5)*90+"ms";
      en.target.classList.add("in"); io.unobserve(en.target);
    });
  },{threshold:.1,rootMargin:"0px 0px -5% 0px"});
  items.forEach(function(el){io.observe(el);});
}

render();
})();
