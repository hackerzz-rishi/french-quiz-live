/* Adjectives tab and game, from adjectives-data.js. Styles:
   fem (masculine → feminine), gap (fill the gap with the right form), pos (before or after the noun?),
   mean (French → English), opp (opposites), both (position changes the meaning).
   Uses the helpers from topics.js (loaded before this file). */
(function(){
"use strict";
var T=window.__T1,norm=T.norm,bare=T.bare,shuf=T.shuf,uniq=T.uniq,Q=T.Q,$=window.$,A=window.ADJ;
function e(t){return window.esc(t)}
function sp(say,html){return window.sp(say,html==null?e(say):html)}
var STYLES={fem:"Masculine → feminine",gap:"Fill the gap",pos:"Before or after?",mean:"Meaning",opp:"Opposites",both:"Position changes the meaning"};
var VARIANT={bel:"beau",vieil:"vieux",nouvel:"nouveau",fol:"fou"},VOWELFORM={beau:"bel",vieux:"vieil",nouveau:"nouvel",fou:"fol"};
var IRREG={beau:1,nouveau:1,vieux:1,fou:1,frais:1,long:1,gros:1,bas:1,faux:1,doux:1,sec:1,gentil:1,favori:1,fier:0};

/* ---------- every adjective with its two forms and English ---------- */
var ADJS={};
function add(m,f,en){if(!m||VARIANT[m]||m==="en colère")return;if(!ADJS[m])ADJS[m]={m:m,f:f,en:en}}
A.irregular.forEach(function(r){add(r[0],r[2],r[3])});
A.gender.forEach(function(g){g[3].forEach(function(x){add(x[0],x[1],x[2])})});
A.brags.forEach(function(c){c[3].forEach(function(r){add(r[0],r[1],r[2])})});
A.topics.forEach(function(t){t[1].forEach(function(r){add(r[0],r[1],r[2])})});
var LIST=Object.keys(ADJS).map(function(k){return ADJS[k]});
// which gender rule a pair follows
function rule(m,f){
  if(IRREG[m])return"Irregular: "+m+" → "+f+". Learn it by heart.";
  if(m===f)return"Ends in -e: the feminine is the same ("+m+").";
  if(/eux$/.test(m)&&/euse$/.test(f))return"-eux → -euse ("+m+" → "+f+").";
  if(/eur$/.test(m)&&/euse$/.test(f))return"-eur → -euse ("+m+" → "+f+").";
  if(/er$/.test(m)&&/ère$/.test(f))return"-er → -ère, with a grave accent ("+m+" → "+f+").";
  if(/et$/.test(m)&&/ète$/.test(f))return"-et → -ète, with a grave accent ("+m+" → "+f+").";
  if(/f$/.test(m)&&/ve$/.test(f))return"-f → -ve ("+m+" → "+f+").";
  if(/c$/.test(m)&&/che$/.test(f))return"-c → -che ("+m+" → "+f+").";
  if(/(el|eil)$/.test(m)&&/lle$/.test(f))return"-el / -eil: double the l and add -e ("+m+" → "+f+").";
  if(/(on|ien)$/.test(m)&&/nne$/.test(f))return"-on / -ien: double the n and add -e ("+m+" → "+f+").";
  if(f===m+"e")return"Most adjectives: just add -e ("+m+" → "+f+").";
  return m+" → "+f+".";}
// believable wrong feminine forms
function wrongFem(m,f){var c=[m,m+"e",m+"le",m+"ne",m+"se",m+"sse",m+"s",m.replace(/.$/,"se"),m.replace(/.$/,"ve"),m.replace(/x$/,"xe"),m.replace(/er$/,"ere"),m.replace(/e$/,"ée"),f+"e",f.replace(/(.)\1e$/,"$1e")];
  if(m===f)c=c.filter(function(x){return x!==m});
  return uniq(c).filter(function(x){return norm(x)!==norm(f)&&x.length>=m.length-1})}

/* ---------- sentences (BRAGS and topics) ---------- */
var SENT=[];// {fr,en,form,m,f,en1,g:"m"|"f",pos,cat}
A.brags.forEach(function(c){c[3].forEach(function(r){
  SENT.push({fr:r[3],en:r[4],form:r[0],m:VARIANT[r[0]]||r[0],f:r[1],adjEn:r[2],g:"m",pos:r[7],cat:c[0],kind:"brags"});
  SENT.push({fr:r[5],en:r[6],form:r[1],m:VARIANT[r[0]]||r[0],f:r[1],adjEn:r[2],g:"f",pos:r[7],cat:c[0],kind:"brags"})})});
A.topics.forEach(function(t,ti){t[1].forEach(function(r){
  SENT.push({fr:r[3],en:r[4],form:r[0],m:r[0],f:r[1],adjEn:r[2],g:"m",kind:"topic",topic:ti});
  SENT.push({fr:r[5],en:r[6],form:r[1],m:r[0],f:r[1],adjEn:r[2],g:"f",kind:"topic",topic:ti})})});
function esc_re(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
function findForm(s){var re=new RegExp("(^|[\\s'’])("+esc_re(s.form)+")(?=[\\s.,!?]|$)");return re.exec(s.fr)}
SENT=SENT.filter(function(s){return!!findForm(s)});
function gapText(s){var m=findForm(s);return s.fr.slice(0,m.index+m[1].length)+"……"+s.fr.slice(m.index+m[1].length+s.form.length)}

/* ---------- before or after? phrases ---------- */
var BEFORE={};A.brags.forEach(function(c){c[3].forEach(function(r){if(r[7]==="b")BEFORE[VARIANT[r[0]]||r[0]]=1})});
// both orders are good French for these, so they are never asked as "before or after?"
var EITHER={haut:1,vaste:1,jeune:1,seul:1,prochain:1,long:1,léger:1,heureux:1,triste:1,sale:1,fort:1,important:1,sérieux:1,rapide:1,faible:1,calme:1,exceptionnel:1,délicieux:1,joyeux:1,agréable:1,intéressant:1,difficile:1,facile:1,populaire:1,idéal:1,sombre:1,lumineux:1,spacieux:1,étroit:1};
var LITERAL_AFTER={ancien:1,propre:1,cher:1,drôle:1,seul:1};// in a sentence like "la maison est ancienne" the literal meaning goes after
var POS=[];// {right, wrong, why, say}
A.brags.forEach(function(c){c[3].forEach(function(r){if(r[7]!=="b"||EITHER[VARIANT[r[0]]||r[0]])return;[[r[3],r[0],r[4]],[r[5],r[1],r[6]]].forEach(function(x){
  var re=new RegExp("(^|\\s)("+esc_re(x[1])+") ([a-zàâçéèêëîïôûùüÿœ-]+)");var m=re.exec(x[0]);if(!m||/^l['’]/.test(x[0].slice(m.index-2,m.index)))return;
  if(/^[aeiouhéèêâîôœ]/i.test(m[3])&&/(^|\s)(le|la|au|ma|ta|sa)\s$/.test(x[0].slice(0,m.index+m[1].length)))return;// the swapped order would need l' or mon
  var wrong=x[0].slice(0,m.index+m[1].length)+m[3]+" "+m[2]+x[0].slice(m.index+m[0].length);
  POS.push({right:x[0],wrong:wrong,say:x[0],en:x[2],why:x[1]+" is a BRAGS adjective ("+c[1].split(" (")[0]+"), so it goes before the noun."})})})});
A.topics.forEach(function(t){t[1].forEach(function(r){[[r[3],r[0],"m",r[4]],[r[5],r[1],"f",r[6]]].forEach(function(x){
  var m=/^(Le |La |L'|L’)(.+?) est (.+)\.$/.exec(x[0]);if(!m||EITHER[r[0]]||r[0]==="magnifique"||r[0]==="superbe"||r[0]==="excellent"||r[0]==="parfait")return;
  var noun=m[2],adj=m[3],art=x[2]==="f"?"une ":"un ",vowel=/^[aeiouhéèêâîôœ]/i.test(noun),before=BEFORE[r[0]]&&!LITERAL_AFTER[r[0]];
  var bAdj=(x[2]==="m"&&vowel&&VOWELFORM[r[0]])?VOWELFORM[r[0]]:adj;
  var pre=art+bAdj+" "+noun,post=art+noun+" "+adj;
  POS.push({right:before?pre:post,wrong:before?post:pre,say:before?pre:post,en:x[3],
    why:before?r[0]+" is a BRAGS adjective, so it goes before the noun"+(bAdj!==adj?" (and becomes "+bAdj+" before a vowel)":"")+".":
      LITERAL_AFTER[r[0]]?r[0]+" goes after the noun when it means “"+r[2]+"” (before the noun its meaning changes).":"Most adjectives go after the noun: "+r[0]+" is not a BRAGS adjective."})})})});

/* ---------- opposites ---------- */
var OPP={};A.opposites.forEach(function(o){(OPP[o[0]]=OPP[o[0]]||[]).push(o[2]);(OPP[o[2]]=OPP[o[2]]||[]).push(o[0])});
var OWORDS=uniq(A.opposites.map(function(o){return o[0]}).concat(A.opposites.map(function(o){return o[2]})));

/* ---------- questions ---------- */
function qFem(a,R){return Q({prompt:a.m+" ("+a.en+")",ask:"Write the feminine form:",ans:a.f,wrong:shuf(wrongFem(a.m,a.f),R),type:"type",say:a.m+", "+a.f,explain:rule(a.m,a.f),style:"fem"},R)}
function qGap(s,R){var other=s.g==="f"?s.m:s.f,w=[other].concat(VOWELFORM[s.m]&&s.form!==VOWELFORM[s.m]?[VOWELFORM[s.m]]:[],s.form===VOWELFORM[s.m]?[s.m]:[],shuf(wrongFem(s.m,s.f),R));
  return Q({prompt:gapText(s)+"  ("+s.m+")",ask:"Fill the gap with the right form of the adjective:",ans:s.form,wrong:w,type:"type",say:s.fr,
    explain:s.en+" · "+(s.form===VOWELFORM[s.m]?s.form+": the form of "+s.m+" before a masculine noun starting with a vowel or silent h.":s.g==="f"?"Feminine noun → "+rule(s.m,s.f):"Masculine noun → "+s.m+"."),style:"gap"},R)}
function qPos(p,R){var o=Q({prompt:"",ask:"Which is right? (“"+p.en+"”)",ans:p.right,wrong:[p.wrong],type:"mc",say:p.say,explain:p.why,style:"pos"},R);o.prompt="Before or after the noun?";return o}
function qMean(a,R){var w=shuf(LIST.filter(function(x){return x!==a&&x.en!==a.en}),R).map(function(x){return x.en});
  return Q({prompt:a.m===a.f?a.m:a.m+" / "+a.f,ask:"What does it mean?",ans:a.en,wrong:w,type:"mc",say:a.m===a.f?a.m:a.m+", "+a.f,explain:(a.m===a.f?a.m:a.m+" / "+a.f)+" = "+a.en+" · "+rule(a.m,a.f),style:"mean"},R)}
function qOpp(o,R){var flip=R()<.5,w=flip?o[2]:o[0],wEn=flip?o[3]:o[1],ans=flip?o[0]:o[2],ansEn=flip?o[1]:o[3],ok=OPP[w];
  var wrong=shuf(OWORDS.filter(function(x){return x!==w&&ok.indexOf(x)<0}),R);
  var q=Q({prompt:w+" ("+wEn+")",ask:"What is the opposite?",ans:ans,accept:[],wrong:wrong,type:"mc",say:w+", "+ans,explain:w+" ("+wEn+") ↔ "+ans+" ("+ansEn+")",style:"opp"},R);
  q.accept=[ans];return q}
function qBoth(b,R){var before=R()<.5,ex=before?b[2]:b[4],ans=before?b[1]:b[3],other=before?b[3]:b[1];
  return Q({prompt:ex,ask:"What does “"+b[0]+"” mean here?",ans:ans,wrong:[other],type:"mc",say:ex,
    explain:b[2]+" = "+b[1]+" (before the noun) · "+b[4]+" = "+b[3]+" (after the noun)",style:"both"},R)}
function make(style,R){
  if(style==="fem")return qFem(LIST[Math.floor(R()*LIST.length)],R);
  if(style==="gap")return qGap(SENT[Math.floor(R()*SENT.length)],R);
  if(style==="pos")return qPos(POS[Math.floor(R()*POS.length)],R);
  if(style==="mean")return qMean(LIST[Math.floor(R()*LIST.length)],R);
  if(style==="opp")return qOpp(A.opposites[Math.floor(R()*A.opposites.length)],R);
  return qBoth(A.both[Math.floor(R()*A.both.length)],R)}

/* ---------- cheat sheet ---------- */
function tbl(head,rows){return"<div class='wrap'><table class='ttable'><tr>"+head.map(function(h){return"<th>"+h+"</th>"}).join("")+"</tr>"+rows.map(function(r){return"<tr>"+r.map(function(c){return"<td>"+c+"</td>"}).join("")+"</tr>"}).join("")+"</table></div>"}
function cheat(){var h="<p class='hint saytip'>🔊 Tap any French to hear it.</p>";
  h+="<h3>Step 1 · Where does the adjective go?</h3><ul><li><b>After the noun:</b> most adjectives, especially colours, shapes and nationalities: "+sp("un ballon bleu")+".</li>"+
    "<li><b>Before the noun:</b> a small group of short, common adjectives: <b>BRAGS</b>: "+sp("un petit chat")+".</li>"+
    "<li><b>Both:</b> a few change meaning with their position: "+sp("ma propre chambre")+" (my own room) · "+sp("une chambre propre")+" (a clean room).</li></ul>"+
    "<p class='mem'>💡 <b>BRAGS</b> = <b>B</b>eauty (beau, joli) · <b>R</b>ank (premier, dernier) · <b>A</b>ge (jeune, vieux, nouveau) · <b>G</b>oodness (bon, mauvais) · <b>S</b>ize (grand, petit, gros, long).</p>";
  h+="<h3>Step 2 · Masculine → feminine</h3>"+tbl(["Masculine","Feminine","Rule","Examples"],A.gender.map(function(g){return[e(g[0]),e(g[1]),e(g[2]),g[3].map(function(x){return sp(x[0])+" → "+sp(x[1])+" <small>("+e(x[2])+")</small>"}).join("<br>")]}));
  h+="<h3>Step 3 · Irregular adjectives</h3>"+tbl(["Masculine","Before a vowel","Feminine","English","Examples"],A.irregular.map(function(r){return[sp(r[0]),r[1]?sp(r[1]):"<small>same</small>",sp(r[2]),e(r[3]),r[4].map(function(x){return sp(x)}).join("<br>")]}))+
    "<p class='mem'>💡 Before a masculine noun starting with a vowel or silent h: <b>beau → bel, nouveau → nouvel, vieux → vieil, fou → fol</b>: "+sp("un bel homme")+", "+sp("un vieil ami")+".</p>";
  h+="<h3>BRAGS: 10 examples each</h3>";
  A.brags.forEach(function(c){h+="<p class='hint tsec'><b>"+c[0]+" – "+e(c[1])+"</b>: "+e(c[2])+"</p>"+tbl(["Adjective","Masculine","Feminine"],c[3].map(function(r){
    return[e(r[0]===r[1]?r[0]:r[0]+" / "+r[1])+"<br><small>"+e(r[2])+(r[7]==="a"?" · usually after":r[7]==="x"?" · before or after":"")+"</small>",sp(r[3])+"<br><small>"+e(r[4])+"</small>",sp(r[5])+"<br><small>"+e(r[6])+"</small>"]}))});
  h+="<h3>Adjectives by topic</h3>";
  A.topics.forEach(function(t){h+="<p class='hint tsec'><b>"+e(t[0])+"</b></p>"+tbl(["Adjective","Masculine","Feminine"],t[1].map(function(r){
    return[e(r[0]===r[1]?r[0]:r[0]+" / "+r[1])+"<br><small>"+e(r[2])+"</small>",sp(r[3])+"<br><small>"+e(r[4])+"</small>",sp(r[5])+"<br><small>"+e(r[6])+"</small>"]}))});
  h+="<p class='mem'>💡 <b>en colère</b> (angry) is an expression, so it never changes: "+sp("Il est en colère")+", "+sp("Elle est en colère")+".</p>";
  h+="<h3>Position changes the meaning</h3><p class='hint'>Before the noun: figurative or emotional. After the noun: literal.</p>"+
    tbl(["Adjective","Before the noun","After the noun"],A.both.map(function(b){return["<b>"+e(b[0])+"</b>",e(b[1])+"<br>"+sp(b[2]),e(b[3])+"<br>"+sp(b[4])]}));
  h+="<h3>100 opposites</h3>"+tbl(["#","Adjective","Opposite"],A.opposites.map(function(o,i){return["<small>"+(i+1)+"</small>",sp(o[0])+" <small>("+e(o[1])+")</small>",sp(o[2])+" <small>("+e(o[3])+")</small>"]}));
  h+="<details class='tkey'><summary>✏️ Small fixes to the handout's examples</summary><ul>"+
    "<li><b>Quelle ravissante maison</b> (not ravissant: maison is feminine).</li><li><b>Descendez au prochain arrêt</b> (arrêt is masculine) and <b>la semaine prochaine</b> (next week: after the noun).</li>"+
    "<li><b>moderne, récent, actuel</b> usually go <b>after</b>: un concept moderne, une découverte récente, mon emploi actuel, la directrice actuelle.</li>"+
    "<li><b>Le plafond est bas</b> (the ceiling is low), <b>L'anecdote est drôle</b>, <b>une preuve certaine</b> (proof), <b>La nuit est agréable</b>.</li>"+
    "<li><b>peu pratique</b> for impractical (impratique is rare).</li></ul></details>";
  return h}

/* ---------- Practice tab ---------- */
var AS={mode:"fem",cur:null,done:false,s:0,t:0,k:0,b:0,last:""};
try{var sv=localStorage.getItem("fq-adj");if(sv&&(STYLES[sv]||sv==="mix"||sv==="ref"))AS.mode=sv}catch(x){}
function upd(){$("ads").textContent=AS.s;$("adt").textContent=AS.t;$("adk").textContent=AS.k;$("adb").textContent=AS.b}
function say(t){try{(window.sSay||window.SAY.say)(t)}catch(x){}}
function marks(){["mix","fem","gap","pos","mean","opp","both","ref"].forEach(function(m){$("adm-"+m).className=AS.mode===m?"on":""})}
function setMode(m){if(window.CAP)CAP.unlock();AS.mode=m;try{localStorage.setItem("fq-adj",m)}catch(x){}marks();start()}
function start(){var ref=AS.mode==="ref";$("adquiz").hidden=ref;$("adref").hidden=!ref;if(ref){if(!$("adref").innerHTML)$("adref").innerHTML=cheat();return}AS.s=AS.t=AS.k=0;upd();show()}
function show(){var st=AS.mode==="mix"?shuf(Object.keys(STYLES),Math.random)[0]:AS.mode,q,n=0;
  do{q=make(st,Math.random)}while(q.prompt+q.ans===AS.last&&++n<5);AS.last=q.prompt+q.ans;AS.cur=q;AS.done=false;
  var mc=q.type==="mc"||$("admc").checked,a=$("adin"),m=$("adopts");
  $("adfb").textContent="";$("adfb").className="fb";$("adshow").innerHTML="";$("adwhy").textContent="";$("adnext").textContent="Skip";
  $("adtag").textContent=STYLES[q.style];$("adask").textContent=q.ask;$("adprompt").textContent=q.prompt;
  a.hidden=mc;$("adcheck").hidden=mc;a.value="";a.className="";a.readOnly=false;m.innerHTML="";
  if(mc)q.opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o;b.onclick=function(){pickIt(o,b)};m.appendChild(b)});
  else if(window.matchMedia&&!matchMedia("(pointer:coarse)").matches)a.focus({preventScroll:true})}
function result(ok,msg){var q=AS.cur;if(!AS.done){AS.done=true;AS.t++;if(ok){AS.s++;AS.k++;if(AS.k>AS.b)AS.b=AS.k}else AS.k=0;upd()}
  var f=$("adfb");f.className="fb "+(ok?"ok":"bad");f.textContent=msg;
  $("adshow").innerHTML=sp(q.say,e(q.style==="gap"?q.say:q.ans));$("adwhy").textContent=q.explain;$("adnext").textContent="Next";$("adin").readOnly=true;say(q.say)}
function pickIt(o,b){if(AS.done)return;var q=AS.cur,ok=norm(o)===norm(q.ans),bs=$("adopts").children;
  for(var i=0;i<bs.length;i++){bs[i].disabled=true;if(norm(bs[i].textContent)===norm(q.ans))bs[i].className="ok"}if(!ok)b.className="bad";
  result(ok,ok?"Correct!":"Not quite. The answer is:")}
function check(){var q=AS.cur;if(!q)return;if(AS.done){show();return}var a=$("adin"),v=a.value.trim();if(!v)return;
  var ok=q.accept.some(function(x){return norm(x)===norm(v)}),close=!ok&&q.accept.some(function(x){return bare(x)===bare(v)});
  a.className=ok||close?"ok":"bad";result(ok||close,ok?"Correct!":close?"Correct — but check the accents:":"Not quite. The answer is:")}
window.openAdj=function(){marks();if(!AS.cur||AS.mode==="ref")start()};
["mix","fem","gap","pos","mean","opp","both","ref"].forEach(function(m){$("adm-"+m).onclick=function(){setMode(m)}});
$("adcheck").onclick=check;$("adnext").onclick=function(){if(!AS.done&&AS.cur){AS.t++;AS.k=0;upd()}show()};
$("admc").onchange=function(){if(AS.cur&&!AS.done){var q=AS.cur;AS.last="";show()}};
$("adin").addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();check()}});

/* ---------- the game: same questions for every player from the seed ---------- */
function seeded(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
window.adjGame=function(style,n,seed){var R=seeded(seed),st=STYLES[style]?[style]:Object.keys(STYLES),styles=[],out=[],seen={};
  while(styles.length<n)styles=styles.concat(shuf(st,R));
  styles.slice(0,n).forEach(function(s){var q,k=0;do{q=make(s,R)}while(seen[q.prompt+q.ans]&&++k<20);seen[q.prompt+q.ans]=1;q.tname=STYLES[s];out.push(q)});return out};
window.ADJ_STYLES=STYLES;window.__adj={LIST:LIST,SENT:SENT,POS:POS,OPP:OPP,make:make,rule:rule,cheat:cheat,state:AS};
})();
