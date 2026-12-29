/* Nouns tab and game, from the class handout "Basic Grammar to handle Nouns in French":
   gender, definite articles (le, la, l', les), indefinite articles (un, une, des), possessive adjectives
   (mon, ma, mes …) and demonstratives (ce, cet, cette, ces). Every answer is explained with the handout's
   elimination steps. Nouns: the handout's examples plus the nouns of the 800-word list (vocab-data.js).
   Uses the helpers from topics.js and vocab.js (loaded before this file). */
(function(){
"use strict";
var T=window.__T1,norm=T.norm,shuf=T.shuf,uniq=T.uniq,Q=T.Q,$=window.$;
function e(t){return window.esc(t)}
function sp(say,html){return window.sp(say,html==null?e(say):html)}
function ri(n,R){return Math.floor(R()*n)}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
var STYLES={gender:"Masculine or feminine?",def:"le / la / l' / les",indef:"un / une / des",poss:"Possessives (mon, ma, mes …)",dem:"ce / cet / cette / ces"};

/* ---------- the nouns: {w: noun without article, g: "m"|"f", v: starts with a vowel sound (takes l'), en, pl: plural or ""} ---------- */
var HANDOUT=[["sac","m","bag"],["cahier","m","notebook"],["stylo","m","pen"],["crayon","m","pencil"],["voiture","f","car"],["table","f","table"],["chaise","f","chair"],["porte","f","door"],
 ["voyage","m","trip"],["garage","m","garage"],["nation","f","nation"],["natation","f","swimming"],["tourisme","m","tourism"],["optimisme","m","optimism"],["décision","f","decision"],
 ["café","m","coffee"],["santé","f","health"],["beauté","f","beauty"],["amitié","f","friendship"],["miroir","m","mirror"],["ordinateur","m","computer"],["avion","m","plane"],
 ["ami","m","friend (male)"],["amie","f","friend (female)"],["anniversaire","m","birthday"],["oiseau","m","bird"],["école","f","school"],["hôtel","m","hotel"],["arbre","m","tree"],["orange","f","orange"],
 ["côté","m","side"],["livre","m","book"],["plage","f","beach"],["image","f","picture"],["page","f","page"],["musée","m","museum"]];
// mass nouns and others that are odd in the plural
var NOPLURAL={riz:1,paix:1,sang:1,santé:1,argent:1,sucre:1,sel:1,poivre:1,beurre:1,lait:1,eau:1,thé:1,environnement:1,pollution:1,nature:1,technologie:1,liberté:1,égalité:1,fraternité:1,
 chômage:1,confort:1,ménage:1,vaisselle:1,internet:1,"état civil":1,amour:1,éducation:1,natation:1,tourisme:1,optimisme:1,culture:1,musique:1,mode:1,monnaie:1,sécurité:1,violence:1,
 guerre:1,météo:1,neige:1,pluie:1,brouillard:1,vent:1,soleil:1,lune:1,ciel:1,sable:1,herbe:1,temps:1,travail:1,beauté:1,presse:1,radio:1,télévision:1,publicité:1,société:1,État:1,
 printemps:1,été:1,automne:1,hiver:1,fromage:1,pain:1,vin:1,bœuf:1,porc:1,poulet:1,viande:1,confiture:1,huile:1,riz_:1,lecture:1,danse:1,peinture:1,photographie:1,gymnastique:1,ski:1,
 tennis:1,football:1,sport:1,divorce:1,mariage:1,naissance:1,nationalité:1,génération:1,comportement:1,caractère:1,amitié:1,loyer:1,budget:1,chômage_:1,retraite:1,grève:1,avenir:1,
 réussite:1,échec:1,expérience:1,transport:1,retard:1,santé_:1,régime:1,grippe:1,fièvre:1,toux:1,douleur:1,cœur:1,peau:1,corps:1,dos:1,nez:1,ventre:1,cou:1,visage:1,taille:1,pointure:1}
function plural(w){if(NOPLURAL[w]||/[ -]/.test(w))return"";
  var irr={travail:"travaux",genou:"genoux",œil:"yeux",bijou:"bijoux",chou:"choux",pneu:"pneus",bleu:"bleus",festival:"festivals"};if(w==="CV"||w==="géographie"||w==="public")return"";if(irr[w])return irr[w];
  if(/[sxz]$/.test(w))return w;if(/(eau|eu)$/.test(w))return w+"x";if(/al$/.test(w))return w.slice(0,-2)+"aux";return w+"s"}
var NOUNS=[],seen={};
function add(w,g,v,en,src){if(!w||seen[w+g])return;seen[w+g]=1;NOUNS.push({w:w,g:g,v:v,en:en,pl:plural(w),src:src})}
function isV(w){return/^[aeiouyéèêâîôœh]/i.test(w)}
HANDOUT.forEach(function(x){add(x[0],x[1],isV(x[0]),x[2],"handout")});
(window.VOCAB800?window.VOCAB800.words:[]).forEach(function(r){if(r[2]!=="n"||/ \/ /.test(r[3]))return;var fr=r[3],g=r[4],en=r[5].split("/")[0].trim();
  var m=/^(les |le |la |l'|l’)(.+)$/.exec(fr);if(!m)return;var art=m[1].trim(),w=m[2];
  if(art==="le")add(w,"m",false,en,"vocab");else if(art==="la")add(w,"f",false,en,"vocab");
  else if(art==="les"){if(g==="m."||g==="f.")NOUNS.push({w:"",g:g.charAt(0),v:isV(w),en:en,pl:w,only:true,src:"vocab"})}
  else if(g==="m."||g==="f.")add(w,g.charAt(0),true,en,"vocab")});
var SING=NOUNS.filter(function(n){return!n.only}),PLUR=NOUNS.filter(function(n){return n.pl});
function pickNoun(R,allowPl){var plural=allowPl&&R()<.35,n=plural?PLUR[ri(PLUR.length,R)]:SING[ri(SING.length,R)];return{n:n,pl:plural||!!n.only}}
function form(x){return x.pl?x.n.pl:x.n.w}
function glossOf(x){return x.n.w?x.n.w+" = "+x.n.en:x.n.pl+" = "+x.n.en}
function G(x){return x.n.g==="f"?"feminine":"masculine"}

/* ---------- gender rules (0.1) ---------- */
var EXC_TE={côté:1,pâté:1,été:1,comité:1},EXC_AGE={page:1,plage:1,image:1,cage:1,nage:1,rage:1};
function genderRule(w){
  if(/(tion|sion)$/.test(w))return["f","-tion / -sion → feminine"];
  if(/isme$/.test(w))return["m","-isme → masculine"];
  if(/(té|tié)$/.test(w))return[EXC_TE[w]?"m!":"f","-té / -tié → feminine"+(EXC_TE[w]?" (exception: le "+w+")":"")];
  if(/age$/.test(w))return[EXC_AGE[w]?"f!":"m","-age → masculine"+(EXC_AGE[w]?" (exception: la "+w+")":"")];
  if(/é$/.test(w))return["m","-é → masculine"];
  if(/[^aeiouyéèêâîôû]e$/.test(w))return["f","consonant + e → usually feminine"];
  if(!/e$/.test(w))return["m","no -e at the end → usually masculine"];
  return[null,""]}
var GSING=SING.filter(function(n){return!/[ -]/.test(n.w)});
function qGender(R){var x={n:GSING[ri(GSING.length,R)],pl:false},w=x.n.w,r=genderRule(w),ans=x.n.g==="f"?"feminine (la / une)":"masculine (le / un)",
  follows=r[0]&&r[0].charAt(0)===x.n.g&&r[0].length===1,art=x.n.v?"l'":x.n.g==="f"?"la ":"le ";
  var why=r[1]?(follows?"Rule: "+r[1]+". ":r[0]&&r[0].length>1?"Rule: "+r[1]+". ":"Rule: "+r[1]+", but "+w+" is an exception: learn it with its article. "):"No ending rule fits: learn it with its article. ";
  return Q({prompt:w+" ("+x.n.en+")",ask:"Is this noun masculine or feminine?",hint:"",ans:ans,wrong:["masculine (le / un)","feminine (la / une)"],type:"mc",say:(x.n.v?(x.n.g==="f"?"une ":"un ")+w:art+w),
    explain:why+(x.n.v?(x.n.g==="f"?"une ":"un ")+w+" (l'"+w+")":art+w)+".",style:"gender"},R)}

/* ---------- articles and adjectives, with the elimination steps ---------- */
function def(x){return x.pl?"les":x.n.v?"l'":x.n.g==="f"?"la":"le"}
function indef(x){return x.pl?"des":x.n.g==="f"?"une":"un"}
function dem(x){return x.pl?"ces":x.n.g==="f"?"cette":x.n.v?"cet":"ce"}
var OWNERS=[["my","mon","ma","mes"],["your (tu)","ton","ta","tes"],["his / her","son","sa","ses"],["our","notre","notre","nos"],["your (vous)","votre","votre","vos"],["their","leur","leur","leurs"]];
function poss(x,o){return x.pl?o[3]:x.n.g==="m"||x.n.v?o[1]:o[2]}
function join(a,w){return/'$/.test(a)?a+w:a+" "+w}
function steps(kind,x,o){var s=["1. Singular or plural? "+(x.pl?"Plural":"Singular")+"."];
  if(kind==="def"){if(x.pl)s.push("→ les (no need to check the rest).");else if(x.n.v)s.push("2. Starts with a vowel or silent h? Yes → l' (no need to check the gender).");else s.push("2. Starts with a vowel? No.","3. Masculine or feminine? "+cap(G(x))+" → "+def(x)+".")}
  else if(kind==="indef"){if(x.pl)s.push("→ des.");else s.push("2. Masculine or feminine? "+cap(G(x))+" → "+indef(x)+".")}
  else if(kind==="dem"){if(x.pl)s.push("→ ces.");else if(x.n.g==="f")s.push("2. Masculine or feminine? Feminine → cette.");else s.push("2. Masculine or feminine? Masculine.","3. Starts with a vowel or silent h? "+(x.n.v?"Yes → cet.":"No → ce."))}
  else{if(x.pl)s.push("→ "+o[3]+".");else if(x.n.g==="m")s.push("2. Masculine or feminine? Masculine → "+o[1]+".");else if(o[1]===o[2])s.push("2. "+o[1]+" for masculine and feminine.");
    else s.push("2. Masculine or feminine? Feminine.","3. Starts with a vowel or silent h? "+(x.n.v?"Yes → "+o[1]+" (to make it easy to say: "+o[1]+" "+x.n.w+").":"No → "+o[2]+"."))}
  return s.join(" ")}
function qArt(kind,R){var x=pickNoun(R,true),w=form(x),ans,opts,o,owner="";
  if(kind==="def"){ans=def(x);opts=["le","la","l'","les"]}
  else if(kind==="indef"){ans=indef(x);opts=["un","une","des","les"]}
  else if(kind==="dem"){ans=dem(x);opts=["ce","cet","cette","ces"]}
  else{o=OWNERS[ri(6,R)];ans=poss(x,o);owner=o[0];var other=OWNERS[(OWNERS.indexOf(o)+1+ri(5,R))%6];
    opts=uniq([o[1],o[2],o[3]]).concat([poss(x,other),other[1],other[3]])}
  var phrase=join(ans,w),hint=(owner?owner+" · ":kind==="dem"?(x.pl?"these / those":"this / that")+" · ":"")+glossOf(x)+(x.pl?" (plural)":"");
  var q=Q({prompt:"…… "+w,ask:kind==="poss"?"Which possessive? ("+owner+")":kind==="dem"?"Which demonstrative?":kind==="def"?"Which article: the …?":"Which article: a / some …?",
    hint:hint,ans:ans,wrong:opts,type:"mc",say:phrase,explain:cap(phrase)+". "+steps(kind,x,o)+(kind==="poss"&&o[0]==="his / her"?" Son / sa agree with the noun, not with the owner: sa voiture = his car or her car.":""),style:kind},R);
  q.phrase=phrase;return q}
function make(style,R){if(!STYLES[style])style=Object.keys(STYLES)[ri(5,R)];return style==="gender"?qGender(R):qArt(style,R)}

/* ---------- cheat sheet ---------- */
function tbl(head,rows){return"<div class='wrap'><table class='ttable'><tr>"+head.map(function(h){return"<th>"+h+"</th>"}).join("")+"</tr>"+rows.map(function(r){return"<tr>"+r.map(function(c){return"<td>"+c+"</td>"}).join("")+"</tr>"}).join("")+"</table></div>"}
function mem(h){return"<p class='mem'>💡 "+h+"</p>"}
function ex(list){return list.map(function(x){return sp(x)}).join(", ")}
function flow(lines){return"<ol class='hint'>"+lines.map(function(l){return"<li>"+l+"</li>"}).join("")+"</ol>"}
var CHEAT={
 gender:function(){return"<h3>0.1 · Masculine or feminine?</h3>"+tbl(["Masculine","Feminine"],[
   ["No -e at the end: "+ex(["le sac","le cahier","le stylo","le crayon"]),"Consonant + e: "+ex(["la voiture","la table","la chaise","la porte"])],
   ["-age: "+ex(["le voyage","le garage","le fromage"]),"-tion: "+ex(["la nation","la natation"])],
   ["-isme: "+ex(["le tourisme","l'optimisme"]),"-sion: "+ex(["la décision"])],
   ["-é: "+ex(["le café","le musée"]),"-té / -tié: "+ex(["la santé","la beauté","l'amitié"])]])+
   "<p><b>Exceptions:</b> "+ex(["le côté","le pâté","l'été"])+" (-té but masculine) · "+ex(["la plage","la page","l'image"])+" (-age but feminine) · "+ex(["le livre","le monde","le groupe"])+" (consonant + e but masculine).</p>"+
   mem("These are tendencies, not laws, and they don't apply to people (le père, la mère). Always learn a noun <b>with its article</b>: <b>la</b> chaise, <b>le</b> livre. With l', learn it with un / une: <b>une</b> école, <b>un</b> hôtel.")},
 def:function(){return"<h3>0.2 · Definite articles: the</h3>"+tbl(["Article","When","Examples"],[["<b>le</b>","masculine singular, consonant",ex(["le sac","le café"])],["<b>la</b>","feminine singular, consonant",ex(["la table","la voiture"])],
   ["<b>l'</b>","singular, vowel or silent h (m or f)",ex(["l'amie","l'avion","l'ordinateur","l'hôtel"])],["<b>les</b>","plural (m or f)",ex(["les tables","les voitures"])]])+
   "<p><b>Elimination, from the bottom of the table up:</b></p>"+flow(["Plural? → <b>les</b>. Stop.","Singular and starts with a vowel or silent h? → <b>l'</b>. Stop.","Masculine → <b>le</b> · feminine → <b>la</b>."])+
   "<p>"+ex(["les chaises","l'ami","le miroir","la chaise"])+"</p>"},
 indef:function(){return"<h3>0.3 · Indefinite articles: a / an / some</h3>"+tbl(["Article","When","Examples"],[["<b>un</b>","masculine singular",ex(["un sac","un café","un avion"])],["<b>une</b>","feminine singular",ex(["une table","une voiture","une amie"])],["<b>des</b>","plural (m or f)",ex(["des tables","des voitures"])]])+
   flow(["Plural? → <b>des</b>. Stop.","Masculine → <b>un</b> · feminine → <b>une</b>. (No l' here: un avion, une école.)"])+"<p>"+ex(["des chaises","un miroir","une chaise"])+"</p>"},
 poss:function(){return"<h3>Possessive adjectives: my, your, his …</h3>"+tbl(["English","Masculine sing. (or vowel)","Feminine sing. (consonant)","Plural"],OWNERS.map(function(o){return[e(o[0]),"<b>"+o[1]+"</b>","<b>"+o[2]+"</b>","<b>"+o[3]+"</b>"]}))+
   flow(["Plural? → <b>mes / tes / ses / nos / vos / leurs</b>. Stop.","Masculine → <b>mon / ton / son</b>.","Feminine: starts with a vowel or silent h? → still <b>mon / ton / son</b> (easier to say). Consonant → <b>ma / ta / sa</b>."])+
   "<p>"+ex(["mes chaises","mon sac","mon anniversaire","mon amie","ma chaise"])+"</p>"+
   mem("<b>son / sa / ses</b> agree with the <b>noun</b>, not the owner: <b>sa</b> voiture = his car <i>or</i> her car; <b>son</b> sac = his bag <i>or</i> her bag.")},
 dem:function(){return"<h3>Demonstratives: this, that, these, those</h3>"+tbl(["Word","When","Examples"],[["<b>ce</b>","masculine singular, consonant",ex(["ce sac","ce livre"])],["<b>cet</b>","masculine singular, vowel or silent h",ex(["cet oiseau","cet hôtel"])],
   ["<b>cette</b>","feminine singular",ex(["cette chaise","cette amie"])],["<b>ces</b>","plural (m or f)",ex(["ces chaises","ces livres"])]])+
   flow(["Plural? → <b>ces</b>. Stop.","Feminine → <b>cette</b>. Stop.","Masculine: vowel or silent h → <b>cet</b> · consonant → <b>ce</b>."])+"<p>"+ex(["ces chaises","cette chaise","ce sac","cet oiseau"])+"</p>"},
 plural:function(){return"<h3>Making the noun plural</h3>"+tbl(["Noun ends in","Plural","Examples"],[["most nouns","+ s",ex(["la table → les tables"])],["-s, -x, -z","no change",ex(["le bras → les bras","le prix → les prix","le nez → les nez"])],
   ["-eau, -eu","+ x",ex(["l'oiseau → les oiseaux","le jeu → les jeux"])],["-al","→ -aux",ex(["le cheval → les chevaux","l'hôpital → les hôpitaux"])],["irregular","",ex(["le travail → les travaux","le genou → les genoux","l'œil → les yeux"])]])}};
function cheat(){return"<p class='hint saytip'>🔊 Tap any French to hear it.</p>"+["gender","def","indef","poss","dem","plural"].map(function(k){return CHEAT[k]()}).join("")+
  "<details class='tkey'><summary>✏️ Small fixes to the handout</summary><ul><li><b>la plage</b> is feminine: it's an exception to the -age rule (also la page, l'image, la cage).</li>"+
  "<li><b>les tables, les voitures</b>: the noun takes -s in the plural too.</li><li>Indefinite: <b>une</b> (not la) for feminine nouns; the examples are <b>un miroir, une chaise</b>.</li>"+
  "<li>Demonstratives: <b>ce sac</b> (sac starts with a consonant, so not cet).</li><li><b>l'avion</b> = the plane (le vol = the flight).</li><li>l' is also used before a silent h: l'hôtel, l'hôpital.</li></ul></details>"}

/* ---------- Practice tab ---------- */
var NS={mode:"def",cur:null,done:false,s:0,t:0,k:0,b:0,last:""};
try{var sv=localStorage.getItem("fq-noun");if(sv&&(STYLES[sv]||sv==="mix"||sv==="ref"))NS.mode=sv}catch(x){}
var MODES=["mix","gender","def","indef","poss","dem","ref"];
function upd(){$("nns").textContent=NS.s;$("nnt").textContent=NS.t;$("nnk").textContent=NS.k;$("nnb").textContent=NS.b}
function say(t){try{(window.sSay||window.SAY.say)(t)}catch(x){}}
function marks(){MODES.forEach(function(m){$("nnm-"+m).className=NS.mode===m?"on":""})}
function start(){var ref=NS.mode==="ref";marks();$("nnquiz").hidden=ref;$("nnref").hidden=!ref;if(ref){if(!$("nnref").innerHTML)$("nnref").innerHTML=cheat();return}NS.s=NS.t=NS.k=0;upd();show()}
function show(){var q,n=0;do{q=make(NS.mode,Math.random)}while(q.prompt+q.hint===NS.last&&++n<5);NS.last=q.prompt+q.hint;NS.cur=q;NS.done=false;
  $("nnfb").textContent="";$("nnfb").className="fb";$("nnshow").innerHTML="";$("nnwhy").textContent="";$("nnnext").textContent="Skip";
  $("nntag").textContent=STYLES[q.style];$("nnask").textContent=q.ask;$("nnprompt").textContent=q.prompt;$("nnhint").textContent=q.hint||"";
  var m=$("nnopts");m.innerHTML="";q.opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o;b.onclick=function(){pickIt(o,b)};m.appendChild(b)})}
function pickIt(o,b){if(NS.done)return;var q=NS.cur,ok=norm(o)===norm(q.ans),bs=$("nnopts").children;
  for(var i=0;i<bs.length;i++){bs[i].disabled=true;if(norm(bs[i].textContent)===norm(q.ans))bs[i].className="ok"}if(!ok)b.className="bad";
  NS.done=true;NS.t++;if(ok){NS.s++;NS.k++;if(NS.k>NS.b)NS.b=NS.k}else NS.k=0;upd();
  var f=$("nnfb");f.className="fb "+(ok?"ok":"bad");f.textContent=ok?"Correct!":"Not quite. The answer is:";
  $("nnshow").innerHTML=sp(q.say,e(q.phrase||q.say));$("nnwhy").textContent=q.explain;$("nnnext").textContent="Next";say(q.say)}
// keyboard: 1–4 pick a choice, Enter goes on
document.addEventListener("keydown",function(ev){if($("nouns").hidden||ev.target.tagName==="INPUT"||ev.target.tagName==="SELECT")return;
  if(/^[1-4]$/.test(ev.key)){var b=$("nnopts").children[+ev.key-1];if(b&&!NS.done)b.click()}else if(ev.key==="Enter"&&NS.done&&!$("nnquiz").hidden){ev.preventDefault();show()}});
window.openNouns=function(){marks();if(!NS.cur||NS.mode==="ref")start()};
MODES.forEach(function(m){$("nnm-"+m).onclick=function(){if(window.CAP)CAP.unlock();NS.mode=m;try{localStorage.setItem("fq-noun",m)}catch(x){}start()}});
$("nnnext").onclick=function(){if(!NS.done&&NS.cur){NS.t++;NS.k=0;upd()}show()};

/* ---------- the game: same questions for every player from the seed ---------- */
function seeded(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
window.nounGame=function(style,n,seed){var R=seeded(seed),st=STYLES[style]?[style]:Object.keys(STYLES),turns=[],out=[],seen={};
  while(turns.length<n)turns=turns.concat(shuf(st,R));
  turns.slice(0,n).forEach(function(s){var q,k=0;do{q=make(s,R)}while(seen[q.prompt+q.hint]&&++k<20);seen[q.prompt+q.hint]=1;q.tname=STYLES[s];out.push(q)});return out};
window.NOUN_STYLES=STYLES;window.__noun={NOUNS:NOUNS,SING:SING,PLUR:PLUR,make:make,genderRule:genderRule,plural:plural,def:def,indef:indef,dem:dem,poss:poss,OWNERS:OWNERS,state:NS,cheat:cheat};
})();
