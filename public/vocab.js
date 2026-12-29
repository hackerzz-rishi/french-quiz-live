/* Vocabulary tab and game: the 800 DELF words in vocab-data.js.
   Styles: fr2en (French → pick the English), en2fr (English → type or pick the French), gender (le or la?),
   listen (hear it → pick the English). Uses the helpers from topics.js (loaded before this file). */
(function(){
"use strict";
var T=window.__T1,norm=T.norm,bare=T.bare,shuf=T.shuf,Q=T.Q,uniq=T.uniq,$=window.$;
var DATA=window.VOCAB800,TOPICS=DATA.topics;
var KIND={n:"noun",v:"verb",a:"adjective"};
var W=DATA.words.map(function(r){return{n:r[0],t:r[1],k:r[2],fr:r[3],g:r[4],en:r[5]}});
function alts(fr){return fr.split(" / ").map(function(x){return x.trim()})}
function nounOf(x){return x.replace(/^(le |la |les |l'|l’)/,"")}
function startsVowel(x){return/^[aeiouyhéèêâîôœ]/i.test(x)}
// gender of one noun form: le → m, la → f, l' and les → the note in brackets
function genderOf(x,g){if(/^le /.test(x))return"m";if(/^la /.test(x))return"f";if(g==="m."||g==="f.")return g.charAt(0);return null}
function indef(x,g){var gg=genderOf(x,g);if(!gg||/^les /.test(x))return null;return(gg==="f"?"une ":"un ")+nounOf(x)}
// every answer that counts for "English → French"
function accepted(w){var a=alts(w.fr),out=a.slice();
  if(w.k==="n")a.forEach(function(x){var i=indef(x,w.g);if(i)out.push(i)});
  if(w.k==="a"&&a.length===2)out.push(a.join("/"),a.join(" / "));
  if(w.k==="v")a.forEach(function(x){out.push(x.replace(/^se /,"s'"))});
  return uniq(out)}
function swapArticle(x,g){if(/^le /.test(x))return"la "+x.slice(3);if(/^la /.test(x))return"le "+x.slice(3);
  if(/^(l'|l’)/.test(x)){var n=nounOf(x),gg=genderOf(x,g);return(gg==="f"?"le ":"la ")+n}return null}
function genderable(w){var a=alts(w.fr);return w.k==="n"&&a.length===1&&!/^les /.test(a[0])&&!!genderOf(a[0],w.g)}
function info(w){var a=alts(w.fr)[0],gg=w.k==="n"?genderOf(a,w.g):null;
  return w.fr+" = "+w.en+(gg?" ("+(gg==="f"?"feminine":"masculine")+")":w.g==="m./f."?" (masculine or feminine)":"")+" · "+KIND[w.k]}
function sameGroup(w,pool){return pool.filter(function(x){return x!==w&&x.k===w.k&&x.en!==w.en})}
function qOf(w,style,R,pool){pool=pool||W;var near=sameGroup(w,pool.filter(function(x){return x.t===w.t})),far=sameGroup(w,pool),a0=alts(w.fr)[0];
  var others=shuf(near,R).concat(shuf(far,R));
  if(style==="en2fr"){var trap=w.k==="n"?swapArticle(a0,w.g):null;
    return Q({prompt:w.en+" ("+KIND[w.k]+")",ask:"Write it in French"+(w.k==="n"?", with le / la / l':":":"),ans:a0,accept:accepted(w),wrong:(trap?[trap]:[]).concat(others.map(function(x){return alts(x.fr)[0]})),type:"type",say:a0,explain:info(w),word:w.n},R)}
  if(style==="gender"){var gg=genderOf(a0,w.g),ans=gg==="f"?"feminine (la / une)":"masculine (le / un)";
    return Q({prompt:nounOf(a0)+" ("+w.en+")",ask:"Is it le or la? Masculine or feminine?",ans:ans,wrong:["masculine (le / un)","feminine (la / une)"],type:"mc",say:a0,explain:a0+(startsVowel(nounOf(a0))?" (un"+(gg==="f"?"e":"")+" "+nounOf(a0)+")":"")+" = "+w.en,word:w.n},R)}
  var q=Q({prompt:style==="listen"?"🎧 Listen":w.fr,ask:style==="listen"?"What did you hear? Pick the meaning:":"What does it mean?",ans:w.en,wrong:others.map(function(x){return x.en}),type:"mc",say:a0,explain:info(w),word:w.n},R);
  if(style==="listen")q.listen=true;return q}

/* ---------- Practice tab ---------- */
var VS={topic:0,kind:"all",mode:"fr2en",deck:[],cur:null,w:null,done:false,s:0,t:0,k:0,b:0};
try{var sv=JSON.parse(localStorage.getItem("fq-vocab")||"null");if(sv){if(sv.topic>=0&&sv.topic<=10)VS.topic=sv.topic;if(/^(all|n|v|a)$/.test(sv.kind))VS.kind=sv.kind;if(/^(fr2en|en2fr|gender|listen|ref)$/.test(sv.mode))VS.mode=sv.mode}}catch(e){}
function save(){try{localStorage.setItem("fq-vocab",JSON.stringify({topic:VS.topic,kind:VS.kind,mode:VS.mode}))}catch(e){}}
function pool(){return W.filter(function(w){return(!VS.topic||w.t===VS.topic)&&(VS.kind==="all"||w.k===VS.kind)&&(VS.mode!=="gender"||genderable(w))})}
function upd(){$("vcs").textContent=VS.s;$("vct").textContent=VS.t;$("vck").textContent=VS.k;$("vcb").textContent=VS.b}
function say(t){try{(window.sSay||window.SAY.say)(t)}catch(e){}}
function chips(){var tb=$("vctopics");tb.innerHTML="";[[0,"All 10 topics"]].concat(TOPICS.map(function(t,i){return[i+1,(i+1)+". "+t[1]]})).forEach(function(x){
    var b=document.createElement("button");b.type="button";b.textContent=x[1];b.id="vct-"+x[0];b.className=VS.topic===x[0]?"on":"";b.setAttribute("aria-pressed",VS.topic===x[0]?"true":"false");
    b.onclick=function(){VS.topic=x[0];save();chips();start()};tb.appendChild(b)});
  ["all","n","v","a"].forEach(function(k){$("vck-"+k).className=VS.kind===k?"on":""});
  ["fr2en","en2fr","gender","listen","ref"].forEach(function(m){$("vcm-"+m).className=VS.mode===m?"on":""});
  var n=pool().length;$("vccount").textContent=n+" word"+(n===1?"":"s")+(VS.topic?" in “"+TOPICS[VS.topic-1][0]+"”":" in all 10 topics")+(VS.mode==="gender"?" (nouns whose gender you can see from le / la)":"")}
function start(){var ref=VS.mode==="ref";$("vcquiz").hidden=ref;$("vcref").hidden=!ref;$("vcgen").hidden=VS.mode==="gender";
  if(VS.mode==="gender"&&VS.kind!=="n"&&VS.kind!=="all"){VS.kind="n";save();chips()}
  if(ref){renderRef();return}VS.deck=[];VS.s=VS.t=VS.k=0;upd();show()}
function show(){var p=pool(),q;$("vcfb").textContent="";$("vcfb").className="fb";$("vcshow").innerHTML="";$("vcwhy").textContent="";$("vcnext").textContent="Skip";
  if(!p.length){VS.cur=null;$("vcprompt").textContent="";$("vcask").textContent="No words here: pick another topic or word type.";$("vcin").hidden=true;$("vcopts").innerHTML="";$("vccheck").hidden=true;return}
  if(!VS.deck.length){VS.deck=shuf(p,Math.random);if(VS.w&&VS.deck.length>1&&VS.deck[VS.deck.length-1]===VS.w)VS.deck.unshift(VS.deck.pop())}
  var w=VS.w=VS.deck.pop();q=VS.cur=qOf(w,VS.mode,Math.random,p.length>=4?p:W);VS.done=false;
  var mc=q.type==="mc"||$("vcmc").checked,a=$("vcin"),m=$("vcopts");
  $("vcprompt").textContent=q.prompt;$("vcask").textContent=q.ask;$("vcplay").hidden=VS.mode!=="listen";
  a.hidden=mc;$("vccheck").hidden=mc;a.value="";a.className="";a.readOnly=false;m.innerHTML="";
  if(mc)q.opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o;b.onclick=function(){pickIt(o,b)};m.appendChild(b)});
  if(VS.mode==="listen")setTimeout(function(){if(VS.cur===q)say(q.say)},250);
  else if(!mc&&window.matchMedia&&!matchMedia("(pointer:coarse)").matches)a.focus({preventScroll:true})}
function result(ok,msg){var q=VS.cur;if(!VS.done){VS.done=true;VS.t++;if(ok){VS.s++;VS.k++;if(VS.k>VS.b)VS.b=VS.k}else VS.k=0;upd()}
  var f=$("vcfb");f.className="fb "+(ok?"ok":"bad");f.textContent=msg+(VS.deck.length?"":" Round complete: every word in this set has been asked.");
  $("vcshow").innerHTML=window.sp(q.say,window.esc(q.ans));$("vcwhy").textContent=q.explain;$("vcnext").textContent="Next";$("vcin").readOnly=true;say(q.say)}
function pickIt(o,b){if(VS.done)return;var q=VS.cur,ok=norm(o)===norm(q.ans),bs=$("vcopts").children;
  for(var i=0;i<bs.length;i++){bs[i].disabled=true;if(norm(bs[i].textContent)===norm(q.ans))bs[i].className="ok"}if(!ok)b.className="bad";
  result(ok,ok?"Correct!":"Not quite. The answer is:")}
function check(){var q=VS.cur;if(!q)return;if(VS.done){show();return}var a=$("vcin"),v=a.value.trim();if(!v)return;
  var ok=q.accept.some(function(x){return norm(x)===norm(v)}),close=!ok&&q.accept.some(function(x){return bare(x)===bare(v)}),
      noArt=!ok&&!close&&VS.mode==="en2fr"&&VS.w.k==="n"&&alts(VS.w.fr).some(function(x){return bare(nounOf(x))===bare(v)});
  a.className=ok||close?"ok":"bad";result(ok||close,ok?"Correct!":close?"Correct — but check the accents and apostrophes:":noArt?"Right word, but say it with its article (le / la / l'):":"Not quite. The answer is:")}
function skip(){if(!VS.cur){show();return}if(!VS.done){VS.t++;VS.k=0;upd()}show()}
function renderRef(){var ts=VS.topic?[VS.topic]:TOPICS.map(function(x,i){return i+1}),h="<p class='hint saytip'>🔊 Tap any word to hear it in French.</p>";
  ts.forEach(function(t){h+="<h3>"+t+". "+window.esc(TOPICS[t-1][0])+" <small>("+window.esc(TOPICS[t-1][1])+")</small></h3>";
    ["n","v","a"].filter(function(k){return VS.kind==="all"||VS.kind===k}).forEach(function(k){var ws=W.filter(function(w){return w.t===t&&w.k===k});
      h+="<p class='hint tsec'><b>"+({n:"Nouns",v:"Verbs",a:"Adjectives"})[k]+"</b> ("+ws.length+")</p><div class='wrap'><table class='ttable vtab'>"+ws.map(function(w){var a0=alts(w.fr)[0];
        return"<tr><td class='vnum'>"+w.n+"</td><td>"+window.sp(a0,"<b>"+window.esc(w.fr)+"</b>")+(w.g?" <small>("+window.esc(w.g)+")</small>":"")+"</td><td>"+window.esc(w.en)+"</td></tr>"}).join("")+"</table></div>"})});
  h+="<p class='mem'>💡 Learn every noun <b>with its article</b>, and say it out loud: la chambre, le lit, l'armoire (f.). With l' you can't hear the gender, so remember it with un / une: une armoire, un hôtel.</p>";
  $("vcref").innerHTML=h}
window.openVocab=function(){chips();if(!VS.cur||VS.mode==="ref")start()};
window.__vc=VS;
$("vck-all").onclick=function(){VS.kind="all";save();chips();start()};$("vck-n").onclick=function(){VS.kind="n";save();chips();start()};
$("vck-v").onclick=function(){VS.kind="v";save();chips();start()};$("vck-a").onclick=function(){VS.kind="a";save();chips();start()};
["fr2en","en2fr","gender","listen","ref"].forEach(function(m){$("vcm-"+m).onclick=function(){if(window.CAP)CAP.unlock();VS.mode=m;save();chips();start()}});
$("vccheck").onclick=check;$("vcnext").onclick=skip;$("vcmc").onchange=function(){if(VS.cur&&!VS.done){var w=VS.w;VS.deck.push(w);show()}};
$("vchear").onclick=function(){if(VS.cur)say(VS.cur.say)};$("vcin").addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();check()}});

/* ---------- the game: same questions for every player from the seed ---------- */
function seeded(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
window.vocabGame=function(topic,style,n,seed){var R=seeded(seed),p=W.filter(function(w){return!topic||w.t===topic}),order=[],styles=[],out=[];
  var st=/^(fr2en|en2fr|gender|listen)$/.test(style)?[style]:["fr2en","en2fr","listen","gender"];
  while(styles.length<n)styles=styles.concat(shuf(st,R));
  var deck=shuf(p,R);
  styles.slice(0,n).forEach(function(s){if(!deck.length)deck=shuf(p,R);var w=deck.pop();
    if(s==="gender"&&!genderable(w)){var i=deck.length-1;while(i>=0&&!genderable(deck[i]))i--;if(i>=0)w=deck.splice(i,1)[0];else s="fr2en"}
    var q=qOf(w,s,R,p);q.tname=topic?TOPICS[topic-1][1]:"Vocabulary";out.push(q)});
  return out};
window.VOCAB_TOPICS=TOPICS;window.__vocab={W:W,qOf:qOf,accepted:accepted,genderable:genderable,alts:alts};
})();
