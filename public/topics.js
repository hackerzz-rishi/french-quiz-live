/* Exam topics from the class worksheet: time, days, months, verbs in sentences, tenses, adjectives,
   comparisons, demonstratives and vocabulary. Every topic gives:
     cheat()   – the cheat sheet (rules, memory tricks, the worksheet's answers)
     exam()    – the worksheet's own questions, in order
     gen(R)    – a new question built from the same rules (R = random number function)
   A question is {prompt, ask, hint, ans, accept[], opts[4], type:"type"|"mc", say, explain}.
   Loaded after the practice script (uses frNum, sp, esc, VB, D) and before the game script. */
(function(){
"use strict";
function pick(a,R){return a[Math.floor(R()*a.length)]}
function shuf(a,R){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(R()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function uniq(a){return a.filter(function(x,i){return x&&a.indexOf(x)===i})}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function e(t){return window.esc(t)}
function sp(say,html){return window.sp(say,html)}
// answer comparison: no capitals, punctuation or extra spaces; ’ and ' are the same; hyphens count as spaces
function norm(s){return String(s||"").toLowerCase().replace(/[’‘`]/g,"'").replace(/[-‐‑]/g," ").replace(/[.,!?;:«»"()]/g," ").replace(/'\s+/g,"'").replace(/\s+/g," ").trim()}
// "nearly right": no accents and no apostrophes (l apres midi = l'après-midi); the answer is still shown with them
function bare(s){return norm(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/'/g," ").replace(/\s+/g," ")}
// four different options with the answer among them; R shuffles them
function options(ans,wrong,R){var w=uniq(wrong.filter(function(x){return norm(x)!==norm(ans)}));
  var seen=[norm(ans)],out=[];w.forEach(function(x){if(out.length<3&&seen.indexOf(norm(x))<0){seen.push(norm(x));out.push(x)}});
  return shuf([ans].concat(out),R)}
function Q(o,R){o.accept=uniq([o.ans].concat(o.accept||[]));o.opts=options(o.ans,o.wrong||[],R);delete o.wrong;return o}

/* ---------- numbers said as hours and minutes (une heure, vingt et une heures: feminine) ---------- */
function fem(n){return window.frNum(n).replace(/(^|[ -])un$/,"$1une")}

/* ---------- Formal time: 24-hour clock ---------- */
function formal(h,m){return"Il est "+(h===0?"zéro heure":h===1?"une heure":fem(h)+" heures")+(m?" "+fem(m):"")+"."}
function two(n){return(n<10?"0":"")+n}
function tFormal(h,m,R){var ans=formal(h,m),acc=[ans.replace(/^Il est /,"")];
  if(h===0&&!m)acc.push("Il est minuit.");if(h===12&&!m)acc.push("Il est midi.");
  var wrong=[formal(h,(m+15)%60),formal((h+12)%24,m),formal(h,m).replace(/heures/,"heure"),formal((h+1)%24,m)];
  if(m===15)wrong.unshift(formal(h,m).replace(/quinze\.$/,"et quart."));if(m===30)wrong.unshift(formal(h,m).replace(/trente\.$/,"et demie."));
  return Q({prompt:two(h)+":"+two(m),ask:"Say the time in French, formal 24-hour style:",hint:"e.g. 14:30 = Il est quatorze heures trente.",ans:ans,accept:acc,wrong:wrong,type:"type",say:ans,
    explain:"Formal time just reads the numbers: hours, then the word heures, then the minutes. No quart, demie or moins."},R)}

/* ---------- Informal time: 12-hour clock ---------- */
function hourWord(b){if(b===0)return"minuit";if(b===12)return"midi";var x=b%12;return x===1?"une heure":fem(x)+" heures"}
function partOfDay(b){return b===0||b===12?"":b<12?" du matin":b<18?" de l'après-midi":" du soir"}
function informal(h24,m){var b=m>30?(h24+1)%24:h24,w=hourWord(b),mid=b===0||b===12,mm;
  if(m===0)mm="";else if(m===15)mm=" et quart";else if(m===30)mm=mid?" et demi":" et demie";
  else if(m<30)mm=" "+fem(m);else if(m===45)mm=" moins le quart";else mm=" moins "+fem(60-m);
  return"Il est "+w+mm+partOfDay(b)+"."}
function clock12(h24,m){var h=h24%12||12;return h+":"+two(m)+" "+(h24<12?"AM":"PM")+(h24===12&&!m?" (noon)":h24===0&&!m?" (midnight)":"")}
function tInformal(h24,m,R){var ans=informal(h24,m),acc=[ans.replace(/^Il est /,"")];
  if(/ et demi(\b|\.)/.test(ans))acc.push(ans.replace(" et demi"," et demie"));
  var wrong=[informal(h24,(m+30)%60),informal((h24+12)%24,m),informal(h24,(m+15)%60),informal((h24+1)%24,m),"Il est "+(h24%12||12)+" heures"+(m?" "+fem(m):"")+".",ans.replace(/ du matin| de l'après-midi| du soir/,function(x){return x===" du soir"?" du matin":" du soir"})];
  if(m===45)wrong.unshift("Il est "+hourWord(h24)+" et quarante-cinq"+partOfDay(h24)+".");
  if(m===30&&!(h24===0||h24===12))wrong.unshift(ans.replace(" et demie"," et demi"));
  if(m>30&&m!==45)wrong.unshift("Il est "+hourWord(h24)+" "+fem(m)+partOfDay(h24)+".");
  return Q({prompt:clock12(h24,m),ask:"Say the time in French, informal 12-hour style:",hint:"use et quart, et demie, moins le quart, and du matin / de l'après-midi / du soir",ans:ans,accept:acc,wrong:wrong,type:"type",say:ans,
    explain:m>30?"After half past, say the next hour minus the minutes: "+ans:m===30||m===15?"15 = et quart, 30 = et demie (et demi after midi and minuit).":"Hour, then minutes, then the part of the day."},R)}

/* ---------- Days ---------- */
var DAYS=["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"],DAYS_EN=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
function dayOthers(d){return DAYS.filter(function(x){return x!==d})}
function qDay(kind,i,R){var d=DAYS[i];
  if(kind==="en")return Q({prompt:DAYS_EN[i],ask:"How do you say this day in French?",ans:d,wrong:shuf(dayOthers(d),R),type:"type",say:d,explain:"Days are written with a small letter in French."},R);
  if(kind==="before"){var a=DAYS[(i+6)%7];return Q({prompt:"The day before "+d+" is …",ask:"Write the day in French:",ans:a,wrong:[DAYS[(i+1)%7],DAYS[(i+5)%7]].concat(shuf(dayOthers(a),R)),type:"type",say:a,explain:a+" comes just before "+d+"."},R)}
  if(kind==="after"){var b=DAYS[(i+1)%7];return Q({prompt:"The day after "+d+" is …",ask:"Write the day in French:",ans:b,wrong:[DAYS[(i+6)%7],DAYS[(i+2)%7]].concat(shuf(dayOthers(b),R)),type:"type",say:b,explain:b+" comes just after "+d+"."},R)}
  var p=DAYS[(i+6)%7],n=DAYS[(i+1)%7];
  return Q({prompt:cap(p)+", ______, "+n+".",ask:"Fill in the missing day:",ans:d,wrong:[DAYS[(i+2)%7],DAYS[(i+5)%7]].concat(shuf(dayOthers(d),R)),type:"type",say:p+", "+d+", "+n,explain:"The week goes "+DAYS.join(", ")+"."},R)}
function multi(prompt,ask,answers,wrongSets,say,explain,R){var ans=answers.join(", ");
  return Q({prompt:prompt,ask:ask,ans:ans,accept:[answers.join(" ")],wrong:wrongSets.map(function(w){return w.join(", ")}),type:"type",say:say,explain:explain},R)}

/* ---------- Months and seasons ---------- */
var MONTHS=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"],
    MONTHS_EN=["January","February","March","April","May","June","July","August","September","October","November","December"];
var SEASONS=[["Spring","le printemps","au printemps"],["Summer","l'été","en été"],["Autumn","l'automne","en automne"],["Winter","l'hiver","en hiver"]];
// northern hemisphere, by the month most of it falls in
var MONTH_SEASON=[3,3,0,0,0,1,1,1,2,2,2,3];
function qMonth(kind,i,R){var m=MONTHS[i],others=MONTHS.filter(function(x){return x!==m});
  if(kind==="en")return Q({prompt:MONTHS_EN[i],ask:"How do you say this month in French?",ans:m,wrong:[MONTHS[(i+1)%12],MONTHS[(i+11)%12]].concat(shuf(others,R)),type:"type",say:m,explain:"Months are written with a small letter in French."},R);
  if(kind==="after"){var a=MONTHS[(i+1)%12];return Q({prompt:"The month after "+m+" is …",ask:"Write the month in French:",ans:a,wrong:[MONTHS[(i+11)%12],MONTHS[(i+2)%12]].concat(shuf(others,R)),type:"type",say:a,explain:a+" comes after "+m+"."},R)}
  if(kind==="season"){var s=SEASONS[MONTH_SEASON[i]];return Q({prompt:"In which season is "+m+"?",ask:"Pick the season (in France):",ans:s[2],wrong:SEASONS.map(function(x){return x[2]}),type:"mc",say:m+" : "+s[2],
    explain:"au printemps, but en été, en automne, en hiver (en before a vowel sound)."},R)}
  var p=MONTHS[(i+11)%12],n=MONTHS[(i+1)%12];
  return Q({prompt:cap(p)+", ______, "+n+".",ask:"Fill in the missing month:",ans:m,wrong:[MONTHS[(i+2)%12],MONTHS[(i+10)%12]].concat(shuf(others,R)),type:"type",say:p+", "+m+", "+n,explain:"The year goes "+MONTHS.join(", ")+"."},R)}
function qSeason(i,R){var s=SEASONS[i];
  return Q({prompt:s[0],ask:"Write the season in French (with le / l'):",ans:s[1],accept:[s[1].replace(/^(le |l')/,"")],wrong:SEASONS.map(function(x){return x[1]}),type:"type",say:s[1],explain:"In spring = au printemps; in summer/autumn/winter = en été, en automne, en hiver."},R)}

/* ---------- Numbers (the worksheet's Part 1) ---------- */
function qNumber(n,R){var w=window.frNum(n);
  return Q({prompt:String(n),ask:"Write this number in French words:",ans:w,wrong:[w.replace(/s$/,""),w.replace(/ et /,"-"),window.frNum(n+1),window.frNum(n>10?n-10:n+10),window.frNum(n%20+(n>=60?60:20)),window.frNum(n>0?n-1:n+2),window.frNum(n+10),window.frNum(n+2)],type:"type",say:w,
    explain:n>=70&&n<100?"70 = 60 + 10, 80 = four twenties, 90 = four twenties + 10.":/ et /.test(w)?"21, 31, 41, 51, 61 and 71 use et.":"Tens + unit, with a hyphen."},R)}

window.__T1={tFormal:tFormal,tInformal:tInformal,qDay:qDay,qMonth:qMonth,qSeason:qSeason,qNumber:qNumber,multi:multi,formal:formal,informal:informal,
  DAYS:DAYS,DAYS_EN:DAYS_EN,MONTHS:MONTHS,MONTHS_EN:MONTHS_EN,SEASONS:SEASONS,two:two,clock12:clock12,
  pick:pick,shuf:shuf,uniq:uniq,cap:cap,e:e,sp:sp,norm:norm,bare:bare,options:options,Q:Q,fem:fem};
})();

/* ======================= Part 2: verbs in sentences, the tense, infinitives ======================= */
(function(){
"use strict";
var T=window.__T1,Q=T.Q,shuf=T.shuf,pick=T.pick,cap=T.cap,uniq=T.uniq;
// the worksheet's 8 verbs, with English forms and a fitting end of sentence
var SV=[
  {fr:"Venir",en:["come","comes","came"],fo:"de l'école",eo:"from the school"},
  {fr:"Écrire",en:["write","writes","wrote"],fo:"dans mon livre",eo:"in my book"},
  {fr:"Aller",en:["go","goes","went"],fo:"au marché",eo:"to the market"},
  {fr:"Faire",en:["do","does","did"],fo:"les devoirs",eo:"the homework"},
  {fr:"Prendre",en:["take","takes","took"],fo:"le bus",eo:"the bus"},
  {fr:"Boire",en:["drink","drinks","drank"],fo:"de l'eau",eo:"water"},
  {fr:"Lire",en:["read","reads","read"],fo:"un journal",eo:"a newspaper"},
  {fr:"Voir",en:["see","sees","saw"],fo:"mon ami",eo:"my friend"}];
// who: French pronoun, person (0-5), English, which agreement form to use with être (0 m, 1 f, -1 any)
var WHO=[["je",0,"I",-1],["tu",1,"you",-1],["il",2,"he",0],["elle",2,"she",1],["nous",3,"we",-1],["vous",4,"you (formal)",-1],["ils",5,"they (masculine)",0],["elles",5,"they (feminine)",1]];
var TNAME={pres:"présent",past:"passé composé",fut:"futur simple"};
function row(tn,verb){return(window.D[tn]||[]).filter(function(d){return d[0]===verb})[0]}
function subj(p,form){return p==="je"&&/^[aeiouhéèêà]/i.test(form)?"J'":cap(p)+" "}
function frSentences(tn,v,w){var d=row(tn,v.fr),alts=d[2][w[1]].split("/"),use=w[3]<0?alts:[alts[Math.min(w[3],alts.length-1)]];
  return use.map(function(f){return subj(w[0],f)+f+" "+v.fo+"."})}
function enSentence(tn,v,w){var s=w[2],third=w[1]===2,verb=tn==="fut"?"will "+v.en[0]:tn==="past"?v.en[2]:third?v.en[1]:v.en[0];return cap(s)+" "+verb+" "+v.eo+"."}
// wrong answers: the same sentence in the other two tenses, and the classic avoir / être mix-up
function auxTrap(v,w){var d=row("past",v.fr);if(!d)return null;var aux=d[6],p=d[5];
  var A={"avoir":["ai","as","a","avons","avez","ont"],"être":["suis","es","est","sommes","êtes","sont"]},other=aux==="être"?"avoir":"être",f=A[other][w[1]]+" "+p;
  return subj(w[0],f)+f+" "+v.fo+"."}
function qSentence(tn,v,w,R,exact){var fr=exact?exact.fr:frSentences(tn,v,w),en=exact?exact.en:enSentence(tn,v,w);
  var wrong=["pres","past","fut"].filter(function(t){return t!==tn}).map(function(t){return frSentences(t,v,w)[0]});
  if(tn==="past"){var a=auxTrap(v,w);if(a)wrong.unshift(a)}
  // the same subject with another person's form (je vient), and futur proche in place of futur simple
  var d=row(tn,v.fr);[w[1]===0?2:w[1]===2?0:w[1]===3?4:w[1]===4?3:w[1]===5?2:2, w[1]===3||w[1]===4?5:4].forEach(function(k2){var f2=d[2][k2].split("/")[0];wrong.push(subj(w[0],f2)+f2+" "+v.fo+".")});
  if(tn==="fut"){var al=["vais","vas","va","allons","allez","vont"][w[1]];wrong.push(subj(w[0],al)+al+" "+v.fr.toLowerCase()+" "+v.fo+".")}
  var acc=fr.slice(1).concat(exact&&exact.alt||[]);fr.forEach(function(x){if(/ mon ami\.$/.test(x))acc.push(x.replace(/ mon ami\.$/," mon amie."))});
  return Q({prompt:en,ask:"Translate into French ("+TNAME[tn]+"):",hint:tn==="past"?"passé composé: avoir or être + past participle":"",ans:fr[0],accept:acc,wrong:wrong.concat(exact&&exact.wrong||[]),type:"type",say:fr[0],
    explain:tn==="past"?(row("past",v.fr)[6]==="être"?v.fr.toLowerCase()+" uses être, and the participle agrees with the subject.":v.fr.toLowerCase()+" uses avoir."):tn==="fut"?"futur simple: the future stem + ai, as, a, ons, ez, ont.":"présent of "+v.fr.toLowerCase()+"."},R)}
// the worksheet's exact sentences (exercises 2, 3, 4): verb index, who index, and the worksheet's own wording
var EX_SENT=[[0,0],[1,0],[2,3],[3,4,"our homework","nos devoirs"],[4,5],[5,6],[6,2],[7,0]];
function examSentences(tn){return EX_SENT.map(function(x){var v=SV[x[0]],w=WHO[x[1]];
  if(!x[2])return function(R){return qSentence(tn,v,w,R)};
  var vv={fr:v.fr,en:v.en,fo:x[3],eo:x[2]};return function(R){return qSentence(tn,vv,w,R)}})}

/* ---------- Identify the tense ---------- */
var EX_TENSE=[["Je vais à l'école chaque matin.","pres","vais = aller in the présent (it is not futur proche: no infinitive follows)."],
  ["Elle a écrit une lettre à son amie.","past","a écrit = avoir + participle → passé composé."],
  ["Nous ferons nos devoirs ce soir.","fut","ferons = future stem fer- + ons → futur simple."],
  ["Ils sont venus de Paris hier.","past","sont venus = être + participle → passé composé."],
  ["Tu prends le train pour aller au travail.","pres","prends = prendre in the présent."],
  ["Vous lirez ce livre demain.","fut","lirez = future stem lir- + ez → futur simple."],
  ["Il a bu un grand verre d'eau.","past","a bu = avoir + participle → passé composé."],
  ["Je verrai mes cousins dimanche prochain.","fut","verrai = future stem verr- + ai → futur simple."],
  ["On fait du sport le week-end.","pres","fait = faire in the présent."],
  ["Elles sont allées au cinéma samedi dernier.","past","sont allées = être + participle → passé composé."]];
var TOPT=["présent","passé composé","futur simple"];
function qTense(fr,tn,why,R){return Q({prompt:fr,ask:"Which tense is the verb in?",ans:TNAME[tn],wrong:TOPT,type:"mc",say:fr,explain:why},R)}
function genTense(R){var tn=pick(["pres","past","fut"],R),v=pick(SV,R),w=pick(WHO,R),fr=frSentences(tn,v,w)[0];
  var why=tn==="past"?"avoir/être + past participle → passé composé.":tn==="fut"?"the future ending (-ai, -as, -a, -ons, -ez, -ont) after the stem → futur simple.":"one verb in the present, no helper → présent.";
  return qTense(fr,tn,why,R)}

/* ---------- Infinitives ---------- */
var EX_INF=[["to read","lire"],["to write","écrire"],["to go","aller"],["to come","venir"],["to do / to make","faire"],["to take","prendre"],["to drink","boire"],["to see","voir"],["to want","vouloir"],["to be able to (can)","pouvoir"]];
function qInf(en,fr,R){var all=(window.VB||[]).map(function(d){return d[0].toLowerCase()}),near=EX_INF.map(function(x){return x[1]});
  return Q({prompt:en,ask:"Write the French infinitive:",ans:fr,wrong:shuf(near,R).concat(shuf(all,R)),type:"type",say:fr,explain:fr+" = "+en+"."},R)}
function genInf(R){var d=pick(window.VB,R),en=d[1].split("/")[0].replace(/\(.*?\)/g,"").trim();if(!/^to /.test(en))en="to "+en;return qInf(en,d[0].toLowerCase(),R)}

window.__T2={SV:SV,WHO:WHO,TNAME:TNAME,qSentence:qSentence,examSentences:examSentences,frSentences:frSentences,EX_TENSE:EX_TENSE,qTense:qTense,genTense:genTense,EX_INF:EX_INF,qInf:qInf,genInf:genInf};
})();

/* ======================= Part 3: adjectives (BRAGS), comparisons, demonstratives ======================= */
(function(){
"use strict";
var T=window.__T1,Q=T.Q,shuf=T.shuf,pick=T.pick,cap=T.cap;
// adjective forms: [m, f, m pl, f pl, m before a vowel (or null), BRAGS = goes before the noun, English, BRAGS letter]
var ADJ={petit:["petit","petite","petits","petites",null,1,"small","S"],grand:["grand","grande","grands","grandes",null,1,"big / tall","S"],gros:["gros","grosse","gros","grosses",null,1,"fat / big","S"],
  long:["long","longue","longs","longues",null,1,"long","S"],beau:["beau","belle","beaux","belles","bel",1,"beautiful","B"],joli:["joli","jolie","jolis","jolies",null,1,"pretty","B"],
  vieux:["vieux","vieille","vieux","vieilles","vieil",1,"old","A"],jeune:["jeune","jeune","jeunes","jeunes",null,1,"young","A"],nouveau:["nouveau","nouvelle","nouveaux","nouvelles","nouvel",1,"new","A"],
  premier:["premier","première","premiers","premières",null,1,"first","R"],dernier:["dernier","dernière","derniers","dernières",null,1,"last","R"],
  bon:["bon","bonne","bons","bonnes",null,1,"good","G"],mauvais:["mauvais","mauvaise","mauvais","mauvaises",null,1,"bad","G"],
  rouge:["rouge","rouge","rouges","rouges",null,0,"red"],bleu:["bleu","bleue","bleus","bleues",null,0,"blue"],noir:["noir","noire","noirs","noires",null,0,"black"],
  intelligent:["intelligent","intelligente","intelligents","intelligentes",null,0,"intelligent"],intéressant:["intéressant","intéressante","intéressants","intéressantes",null,0,"interesting"],
  ennuyeux:["ennuyeux","ennuyeuse","ennuyeux","ennuyeuses",null,0,"boring"],heureux:["heureux","heureuse","heureux","heureuses",null,0,"happy"],
  cher:["cher","chère","chers","chères",null,0,"expensive"],sportif:["sportif","sportive","sportifs","sportives",null,0,"sporty"],
  facile:["facile","facile","faciles","faciles",null,0,"easy"],français:["français","française","français","françaises",null,0,"French"],
  rapide:["rapide","rapide","rapides","rapides",null,0,"fast"],chaud:["chaud","chaude","chauds","chaudes",null,0,"hot"],gentil:["gentil","gentille","gentils","gentilles",null,0,"kind"],
  haut:["haut","haute","hauts","hautes",null,1,"high","S"]};
// nouns: [article, noun, gender m/f, plural?, starts with a vowel sound?, English]
var NOUNS=[["un","garçon","m",0,0,"boy"],["une","voiture","f",0,0,"car"],["une","fleur","f",0,0,"flower"],["un","film","m",0,0,"film"],["une","dame","f",0,0,"lady"],
  ["un","étudiant","m",0,1,"student"],["une","idée","f",0,1,"idea"],["le","chapitre","m",0,0,"chapter"],["une","robe","f",0,0,"dress"],["des","amis","m",1,1,"friends"],
  ["un","homme","m",0,1,"man"],["une","maison","f",0,0,"house"],["un","livre","m",0,0,"book"],["un","arbre","m",0,1,"tree"],["un","hôtel","m",0,1,"hotel"],
  ["des","filles","f",1,0,"girls"],["une","histoire","f",0,1,"story"],["un","appartement","m",0,1,"flat"],["des","voitures","f",1,0,"cars"],["un","chat","m",0,0,"cat"]];
function form(a,g,pl,vowel,before){if(g==="m"&&!pl&&vowel&&before&&a[4])return a[4];return a[(g==="f"?1:0)+(pl?2:0)]}
// the right phrase; before a plural noun, des + adjective becomes de (de nouveaux amis)
function adjPhrase(n,name){var a=ADJ[name],before=!!a[5],f=form(a,n[2],n[3],n[4],before),art=n[0];
  if(before&&art==="des")art="de";return before?art+" "+f+" "+n[1]:art+" "+n[1]+" "+f}
function qAdj(n,name,R){var a=ADJ[name],before=!!a[5],ans=adjPhrase(n,name),f=form(a,n[2],n[3],n[4],before),plain=a[(n[2]==="f"?1:0)+(n[3]?2:0)];
  var swapped=before?n[0]+" "+n[1]+" "+f:n[0]+" "+f+" "+n[1],wrongG=a[(n[2]==="f"?0:1)+(n[3]?2:0)],wrongN=a[(n[2]==="f"?1:0)+(n[3]?0:2)];
  var wrong=[swapped,before?(n[0]==="des"?"de":n[0])+" "+wrongG+" "+n[1]:n[0]+" "+n[1]+" "+wrongG,before?n[0]+" "+n[1]+" "+wrongG:n[0]+" "+wrongG+" "+n[1],
    before?(n[0]==="des"?"de":n[0])+" "+wrongN+" "+n[1]:n[0]+" "+n[1]+" "+wrongN];
  if(f!==plain)wrong.unshift((n[0])+" "+plain+" "+n[1]);                       // beau homme instead of bel homme
  if(n[3]){var sg=n[1].replace(/s$/,"");wrong.push(before?(n[0]==="des"?"de":n[0])+" "+f+" "+sg:n[0]+" "+sg+" "+f,before?n[0]+" "+sg+" "+f:n[0]+" "+f+" "+sg)}   // forgot the s on the noun
  if(!n[3])wrong.push(before?n[0]+" "+f+"s "+n[1]:n[0]+" "+n[1]+" "+f+"s",before?n[0]+" "+n[1]+" "+f+"s":n[0]+" "+f+"s "+n[1]);   // a wrong plural s
  var accept=n[0]==="des"&&before?[ans.replace(/^de /,"des ")]:[];
  var why=before?name+" is a BRAGS adjective ("+({B:"Beauty",R:"Rank",A:"Age",G:"Goodness",S:"Size"})[a[7]]+"), so it goes before the noun.":name+" is not BRAGS, so it goes after the noun.";
  if(f===a[4])why+=" Before a masculine noun starting with a vowel, "+a[0]+" becomes "+a[4]+".";
  if(n[2]==="f"||n[3])why+=" It agrees: "+f+" ("+(n[2]==="f"?"feminine":"masculine")+(n[3]?" plural":"")+").";
  if(n[0]==="des"&&before)why+=" Before a plural adjective, des becomes de (des nouveaux amis is common when speaking).";
  return Q({prompt:n[0]+" "+n[1]+" ("+name+")",ask:"Put the adjective in the right place, and make it agree:",hint:"BRAGS adjectives go before the noun",ans:ans,accept:accept,wrong:wrong,type:"type",say:ans,explain:why},R)}
var EX_ADJ=[[0,"petit"],[1,"rouge"],[2,"beau"],[3,"ennuyeux"],[4,"vieux"],[5,"intelligent"],[6,"bon"],[7,"premier"],[8,"cher"],[9,"nouveau"]];
var PEOPLE=["petit","grand","beau","jeune","vieux","nouveau","intelligent","gentil","sportif","heureux","français","bon"],
    THINGS=["petit","grand","beau","joli","vieux","nouveau","bon","mauvais","rouge","bleu","noir","cher","intéressant","ennuyeux","premier","dernier"];
var FIT={garçon:PEOPLE,dame:PEOPLE,étudiant:PEOPLE,homme:PEOPLE,filles:PEOPLE,amis:PEOPLE,chat:["petit","gros","beau","noir","vieux","jeune","gentil"],
  voiture:["petit","grand","beau","vieux","nouveau","rouge","bleu","noir","cher","rapide"],fleur:["petit","grand","beau","joli","rouge","bleu"],film:["bon","mauvais","long","nouveau","intéressant","ennuyeux","français","premier","dernier"],
  idée:["bon","mauvais","nouveau","intéressant","premier","dernier"],chapitre:["premier","dernier","long","intéressant","ennuyeux"],robe:THINGS,maison:["petit","grand","beau","joli","vieux","nouveau","cher"],
  livre:["bon","mauvais","gros","long","vieux","nouveau","intéressant","ennuyeux","cher","français"],arbre:["petit","grand","beau","vieux","haut"],hôtel:["petit","grand","beau","vieux","nouveau","cher"],
  histoire:["bon","long","beau","vieux","nouveau","intéressant","ennuyeux","français"],appartement:["petit","grand","beau","vieux","nouveau","cher"],voitures:["petit","grand","beau","vieux","nouveau","rouge","noir","cher","rapide"]};
function genAdj(R){var n=pick(NOUNS,R),name=pick(FIT[n[1]]||THINGS,R);return qAdj(n,name,R)}

/* ---------- Comparative and superlative ---------- */
// sentences: [subject, gender, plural, what it is compared with, adjective]
var CMP=[["Cette voiture","f",0,"le vélo","rapide"],["Marie","f",0,"sa sœur","intelligent"],["L'hiver","m",0,"l'été","chaud"],["Mes chaussures","f",1,"tes chaussures","cher"],
  ["Le train","m",0,"l'avion","rapide"],["Les mathématiques","f",1,"l'histoire","facile"],["Paul","m",0,"Marc","grand"],["Mon frère","m",0,"mon père","petit"],
  ["La mer","f",0,"la montagne","beau"],["Ce film","m",0,"le livre","intéressant"],["Ma sœur","f",0,"mon frère","sportif"],["Ces garçons","m",1,"leurs amis","gentil"],
  ["Cette maison","f",0,"l'appartement","grand"],["Le chocolat","m",0,"la vanille","bon"],["Cette robe","f",0,"la jupe","cher"],["Ces fleurs","f",1,"les arbres","beau"]];
// superlatives: [start, noun and the rest, gender, plural, adjective, best/biggest…]
var SUP=[["Ce gâteau est","gâteau de la pâtisserie","m",0,"bon"],["Paris est","ville de France","f",0,"grand"],["C'est","fille de la classe","f",0,"petit"],
  ["Le Nil est","fleuve du monde","m",0,"long"],["Marie est","élève de la classe","f",0,"bon"],["C'est","jour de ma vie","m",0,"beau"],["Le mont Blanc est","montagne de France","f",0,"haut"],
  ["Ce sont","fleurs du jardin","f",1,"joli"],["C'est","garçon de l'école","m",0,"grand"]];
var SIGN={"+":"plus","-":"moins","=":"aussi"},ENW={"+":"more / -er","-":"less","=":"as … as"};
function agree(name,g,pl){return ADJ[name][(g==="f"?1:0)+(pl?2:0)]}
function better(g,pl){return["meilleur","meilleure","meilleurs","meilleures"][(g==="f"?1:0)+(pl?2:0)]}
function cmpAns(s,op){var a=agree(s[4],s[1],s[2]);if(s[4]==="bon"&&op==="+")return better(s[1],s[2])+" que";return SIGN[op]+" "+a+" que"}
function qCmp(s,op,R,ex){var a=agree(s[4],s[1],s[2]),ans=ex?ex.ans:cmpAns(s,op),base=ADJ[s[4]][0];
  var wrong=["plus","moins","aussi"].map(function(w){return w+" "+a+" que"}).concat([SIGN[op]+" "+base+" que",SIGN[op]+" "+a+" comme",SIGN[op]+" "+a]);
  if(s[4]==="bon"&&op==="+")wrong.unshift("plus bon que","plus bonne que");
  var hint="("+op+" "+ADJ[s[4]][6]+")";
  return Q({prompt:s[0]+" "+(s[2]?"sont":"est")+" ______ "+s[3]+". "+hint,ask:"Complete with the comparative:",ans:ans,accept:ex&&ex.alt||[],wrong:wrong,type:"type",say:s[0]+" "+(s[2]?"sont":"est")+" "+ans+" "+s[3]+".",
    explain:s[4]==="bon"&&op==="+"?"bon → meilleur (never plus bon), and it agrees: "+ans+".":"plus … que (more), moins … que (less), aussi … que (as … as). The adjective agrees with "+s[0]+": "+a+"."},R)}
function supAns(s){var art=s[3]?"les":s[2]==="f"?"la":"le";return s[4]==="bon"?art+" "+better(s[2],s[3]):art+" plus "+agree(s[4],s[2],s[3])}
function qSup(s,R,ex){var ans=ex?ex.ans:supAns(s),a=agree(s[4],s[2],s[3]),art=s[3]?"les":s[2]==="f"?"la":"le",wa=s[3]?"le":s[2]==="f"?"le":"la";
  var wrong=[wa+" plus "+a,art+" plus "+ADJ[s[4]][0],"plus "+a,art+" moins "+a,art+" "+a];
  if(s[4]==="bon")wrong.unshift(art+" plus "+a,art+" plus bon");
  var en=s[4]==="bon"?"the best":"the "+({grand:"biggest",petit:"smallest",long:"longest",beau:"most beautiful",haut:"highest",joli:"prettiest",intelligent:"smartest"})[s[4]];
  return Q({prompt:s[0]+" ______ "+s[1]+". ("+en+")",ask:"Complete with the superlative:",ans:ans,accept:ex&&ex.alt||[],wrong:wrong,type:"type",say:s[0]+" "+ans+" "+s[1]+".",
    explain:"Superlative = le / la / les + plus + adjective (agreeing). bon → le meilleur, la meilleure."},R)}
var EX_CMP=[function(R){return qCmp(CMP[0],"+",R)},function(R){return qCmp(CMP[1],"=",R)},function(R){return qCmp(CMP[2],"-",R)},
  function(R){return qSup(SUP[0],R)},function(R){return qCmp(CMP[3],"+",R)},function(R){return qCmp(CMP[4],"-",R)},
  function(R){return qSup(["C'est","fille de la classe","f",0,"intelligent"],R,{ans:"la plus intelligente",alt:["la fille la plus intelligente"]})},
  function(R){return qCmp(["Ce film","m",0,"l'autre film","bon"],"+",R)},function(R){return qCmp(CMP[5],"=",R)},function(R){return qSup(SUP[1],R)}];
function genCmp(R){return R()<0.65?qCmp(pick(CMP,R),pick(["+","-","="],R),R):qSup(pick(SUP,R),R)}

/* ---------- Demonstratives: ce, cet, cette, ces ---------- */
function demo(g,pl,vowel){return pl?"ces":g==="f"?"cette":vowel?"cet":"ce"}
var DEMO_WHY={ce:"masculine, starts with a consonant → ce",cet:"masculine, starts with a vowel or a silent h → cet (so you can link the sounds)",cette:"feminine → cette (even before a vowel)",ces:"plural (masculine or feminine) → ces"};
var EX_DEM=[["______ maison est très grande et moderne.","f",0,0],["J'aime beaucoup ______ garçon, il est gentil.","m",0,0],["______ hôtel est près de la gare centrale.","m",0,1],
  ["Regarde ______ fleurs dans le jardin !","f",1,0],["______ arbre a plus de cent ans.","m",0,1],["Nous allons acheter ______ voiture rouge.","f",0,0],
  ["______ ordinateur ne fonctionne pas bien.","m",0,1],["Tu connais ______ étudiants à la bibliothèque ?","m",1,1],["______ homme parle trois langues.","m",0,1],["Je préfère ______ robe bleue pour la fête.","f",0,0]];
var DN=[["livre","m",0,0],["garçon","m",0,0],["film","m",0,0],["chat","m",0,0],["hôtel","m",0,1],["arbre","m",0,1],["homme","m",0,1],["ordinateur","m",0,1],["ami","m",0,1],["oiseau","m",0,1],
  ["maison","f",0,0],["voiture","f",0,0],["robe","f",0,0],["fille","f",0,0],["école","f",0,1],["idée","f",0,1],["amie","f",0,1],["histoire","f",0,1],
  ["fleurs","f",1,0],["étudiants","m",1,1],["enfants","m",1,1],["chaussures","f",1,0],["livres","m",1,0]];
var DFRAMES=["J'aime ______ {n}.","Regarde ______ {n} !","Tu connais ______ {n} ?","Je préfère ______ {n}.","______ {n} est ici."];
function qDem(text,g,pl,vowel,R){var ans=demo(g,pl,vowel),sent=text.replace("______",ans);sent=sent.charAt(0).toUpperCase()+sent.slice(1);
  if(pl)sent=sent.replace(/ est ici\./," sont ici.");
  return Q({prompt:text,ask:"Fill in ce, cet, cette or ces:",ans:ans,wrong:["ce","cet","cette","ces"],type:"mc",say:sent,explain:DEMO_WHY[ans]+"."},R)}
function genDem(R){var n=pick(DN,R),f=pick(DFRAMES,R);if(n[2]&&/est ici/.test(f))f="Regarde ______ {n} !";var t=f.replace("{n}",n[0]);return qDem(t,n[1],n[2],n[3],R)}

window.__T3={ADJ:ADJ,NOUNS:NOUNS,adjPhrase:adjPhrase,qAdj:qAdj,EX_ADJ:EX_ADJ,genAdj:genAdj,CMP:CMP,SUP:SUP,qCmp:qCmp,qSup:qSup,EX_CMP:EX_CMP,genCmp:genCmp,
  demo:demo,EX_DEM:EX_DEM,qDem:qDem,genDem:genDem,DEMO_WHY:DEMO_WHY,cmpAns:cmpAns,supAns:supAns};
})();

/* ======================= Part 4: vocabulary, cheat sheets, the topic list ======================= */
(function(){
"use strict";
var T=window.__T1,T2=window.__T2,T3=window.__T3,Q=T.Q,shuf=T.shuf,pick=T.pick,cap=T.cap,e=T.e,sp=T.sp;
/* ---------- 50 nouns: [English, French with article, gender, other accepted answers] ---------- */
var VOC=[
 ["The House (La maison)",[["the room / bedroom","la chambre","f",["la pièce"]],["the kitchen","la cuisine","f"],["the bathroom","la salle de bain","f",["la salle de bains"]],["the living room","le salon","m",["la salle de séjour","le séjour"]],
   ["the door","la porte","f"],["the window","la fenêtre","f"],["the table","la table","f"],["the bed","le lit","m"]]],
 ["Transport (Les transports)",[["the car","la voiture","f"],["the train","le train","m"],["the bus","le bus","m",["l'autobus"]],["the airplane","l'avion","m"],["the bicycle","le vélo","m",["la bicyclette"]],
   ["the train station","la gare","f"],["the airport","l'aéroport","m"]]],
 ["Shopping (Les achats)",[["the shop / store","le magasin","m",["la boutique"]],["the supermarket","le supermarché","m"],["the bakery","la boulangerie","f"],["the money","l'argent","m"],
   ["the price","le prix","m"],["the bag","le sac","m"],["the gift","le cadeau","m"]]],
 ["Vacation & Travel (Les vacances)",[["the beach","la plage","f"],["the sea","la mer","f"],["the mountain","la montagne","f"],["the hotel","l'hôtel","m"],["the suitcase","la valise","f"],
   ["the passport","le passeport","m"],["the trip / journey","le voyage","m"]]],
 ["The Family (La famille)",[["the father","le père","m"],["the mother","la mère","f"],["the brother","le frère","m"],["the sister","la sœur","f",["la soeur"]],["the son","le fils","m"],
   ["the daughter","la fille","f"],["the grandfather","le grand-père","m"]]],
 ["Professions (Les professions)",[["the teacher (m.)","le professeur","m",["le prof","l'enseignant","l'instituteur"]],["the doctor","le médecin","m",["le docteur"]],["the student (f.)","l'étudiante","f"],
   ["the baker (m.)","le boulanger","m"],["the waiter","le serveur","m"],["the nurse (f.)","l'infirmière","f"],["the engineer","l'ingénieur","m"]]],
 ["Nationalities (Les nationalités)",[["a French man","un Français","m"],["a French woman","une Française","f"],["an Indian man","un Indien","m"],["an Indian woman","une Indienne","f"],
   ["an American man","un Américain","m"],["a Canadian woman","une Canadienne","f"],["an English man","un Anglais","m"]]]];
var VFLAT=[];VOC.forEach(function(c,ci){c[1].forEach(function(w){VFLAT.push({cat:ci,en:w[0],fr:w[1],g:w[2],alt:w[3]||[]})})});
function noun(fr){return fr.replace(/^(le |la |les |l'|un |une )/,"")}
function vowel(fr){return/^[aeiouyhéèêâîôœ]/i.test(noun(fr))}
// le/la ↔ un/une for the same word, so either shows the gender
function otherArticle(fr,g){var n=noun(fr);if(/^(un|une) /.test(fr))return(vowel(fr)?"l'":g==="f"?"la ":"le ")+n;return(g==="f"?"une ":"un ")+n}
function wrongArticle(fr,g){var n=noun(fr);if(/^(un|une) /.test(fr))return(g==="f"?"un ":"une ")+n;return vowel(fr)?(g==="f"?"le ":"la ")+n:(g==="f"?"le ":"la ")+n}
function qVoc(w,R){var same=VFLAT.filter(function(x){return x.cat===w.cat&&x.fr!==w.fr}).map(function(x){return x.fr});
  var acc=[otherArticle(w.fr,w.g)].concat(w.alt).concat(w.alt.map(function(a){return otherArticle(a,w.g)}));
  return Q({prompt:w.en,ask:"Write it in French, with le / la / l' (or un / une):",ans:w.fr,accept:acc,wrong:[wrongArticle(w.fr,w.g)].concat(shuf(same,R)),type:"type",say:w.fr,
    explain:noun(w.fr)+" is "+(w.g==="f"?"feminine (la / une)":"masculine (le / un)")+(vowel(w.fr)&&!/^(un|une) /.test(w.fr)?"; before a vowel, le / la becomes l'.":".")},R)}
function qGender(w,R){var n=noun(w.fr),ans=w.g==="f"?"feminine (la / une)":"masculine (le / un)";
  return Q({prompt:n+" ("+w.en.replace(/^(the|a|an) /,"")+")",ask:"Is this word masculine or feminine?",ans:ans,wrong:["masculine (le / un)","feminine (la / une)"],type:"mc",say:w.fr,explain:w.fr+"."},R)}

/* ---------- cheat sheet helpers ---------- */
function ex(fr,html){return sp(fr,html==null?e(fr):html)}
function box(title,html){return"<h3>"+title+"</h3>"+html}
function tbl(head,rows){return"<div class='wrap'><table class='ttable'><tr>"+head.map(function(h){return"<th>"+h+"</th>"}).join("")+"</tr>"+rows.map(function(r){return"<tr>"+r.map(function(c){return"<td>"+c+"</td>"}).join("")+"</tr>"}).join("")+"</table></div>"}
function mem(html){return"<p class='mem'>💡 "+html+"</p>"}
function key(list){return"<details class='trick tkey'><summary>📝 Your worksheet: answers</summary><ol>"+list.map(function(x){return"<li>"+x+"</li>"}).join("")+"</ol></details>"}
function keyOf(items){return key(items.map(function(q){return e(q.prompt)+" → "+ex(q.say,"<b>"+e(q.ans)+"</b>")}))}
function seeded(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- the topics ---------- */
var EX_TIME24=[[8,15],[13,45],[16,20],[19,50],[22,5]],EX_TIME12=[[7,15],[14,30],[17,45],[12,0],[0,0]];
var TOPICS={
 numbers:{name:"Numbers",sec:"A",exam:function(R){return[14,27,38,45,51,63,72,80,94,100].map(function(n){return T.qNumber(n,R)})},
   gen:function(R){return T.qNumber(Math.floor(R()*101),R)},
   cheat:function(R){return"<p>The full numbers cheat sheet, listening and speaking practice are in the <b>Numbers</b> tab.</p>"+mem("70 = 60 + 10 (soixante-dix) · 80 = four twenties (quatre-vingts) · 90 = four twenties + 10 (quatre-vingt-dix) · et only in 21, 31, 41, 51, 61, 71.")}},
 time24:{name:"Formal time (24 h)",sec:"A",exam:function(R){return EX_TIME24.map(function(t){return T.tFormal(t[0],t[1],R)})},
   gen:function(R){return T.tFormal(Math.floor(R()*24),Math.floor(R()*12)*5,R)},
   cheat:function(){return box("How it works","<p><b>Il est</b> + hours + <b>heures</b> + minutes. Just read the numbers: no quart, demie or moins.</p>")+
     tbl(["Time","French"],[["08:15",ex(T.formal(8,15))],["13:45",ex(T.formal(13,45))],["14:30",ex(T.formal(14,30))],["21:01",ex(T.formal(21,1))],["00:10",ex(T.formal(0,10))]])+
     mem("<b>une heure</b>, <b>vingt et une heures</b>: heure is feminine, so 1 is <b>une</b>. 0 h = zéro heure (or minuit). Used for trains, TV, timetables.")}},
 time12:{name:"Informal time (12 h)",sec:"A",exam:function(R){return EX_TIME12.map(function(t){return T.tInformal(t[0],t[1],R)})},
   gen:function(R){return T.tInformal(Math.floor(R()*24),Math.floor(R()*12)*5,R)},
   cheat:function(){return box("The pieces",tbl(["",""],[[":15","et quart"],[":30","et demie (et demi after midi / minuit)"],[":45","next hour + moins le quart"],[":35 – :55","next hour + moins vingt-cinq … moins cinq"],
       ["12:00 PM","midi"],["12:00 AM","minuit"],["AM","du matin"],["12 – 6 PM","de l'après-midi"],["6 PM – midnight","du soir"]]))+
     tbl(["Time","French"],[["7:15 AM",ex(T.informal(7,15))],["2:30 PM",ex(T.informal(14,30))],["5:45 PM",ex(T.informal(17,45))],["8:50 PM",ex(T.informal(20,50))],["12:30 PM",ex(T.informal(12,30))]])+
     mem("After half past, <b>go to the next hour and take minutes away</b>: 5:45 = six heures <b>moins</b> le quart. Think of a clock: the big hand on the left side is \"minus\".")}},
 days:{name:"Days of the week",sec:"A",exam:function(R){return[T.multi("Lundi, ______, mercredi, ______.","Fill in the missing days:",["mardi","jeudi"],[["jeudi","mardi"],["mardi","vendredi"],["dimanche","jeudi"]],"lundi, mardi, mercredi, jeudi","Lundi, mardi, mercredi, jeudi…",R),
     T.multi("Vendredi, ______, ______.","Fill in the missing days:",["samedi","dimanche"],[["dimanche","samedi"],["samedi","lundi"],["jeudi","samedi"]],"vendredi, samedi, dimanche","…vendredi, samedi, dimanche.",R),
     T.qDay("before",3,R),T.qDay("after",5,R)]},
   gen:function(R){return T.qDay(pick(["en","before","after","missing"],R),Math.floor(R()*7),R)},
   cheat:function(){return tbl(["English","French","Named after"],T.DAYS.map(function(d,i){return[T.DAYS_EN[i],ex(d,"<b>"+d+"</b>"),["the Moon (la Lune)","Mars","Mercury","Jupiter","Venus","Saturn","the Lord's day"][i]]}))+
     mem("Days start with a <b>small letter</b>. The planets trick: lun-di = Moon day, mar-di = Mars day, mercre-di = Mercury day, jeu-di = Jupiter day, vendre-di = Venus day. Only <b>dimanche</b> breaks the -di pattern (it starts with di-).")+
     "<p>le lundi = every Monday · lundi = on (this) Monday</p>"}},
 months:{name:"Months & seasons",sec:"A",exam:function(R){return T.SEASONS.map(function(s,i){return T.qSeason(i,R)}).concat([
     T.multi("Janvier, ______, mars, ______, mai.","Fill in the missing months:",["février","avril"],[["avril","février"],["février","juin"],["mars","avril"]],"janvier, février, mars, avril, mai","",R),
     T.multi("Juin, ______, août, ______, octobre.","Fill in the missing months:",["juillet","septembre"],[["septembre","juillet"],["juillet","novembre"],["mai","septembre"]],"juin, juillet, août, septembre, octobre","",R),
     T.qMonth("after",10,R)])},
   gen:function(R){return R()<0.2?T.qSeason(Math.floor(R()*4),R):T.qMonth(pick(["en","after","missing","season"],R),Math.floor(R()*12),R)},
   cheat:function(){return tbl(["English","French","Season"],T.MONTHS.map(function(m,i){return[T.MONTHS_EN[i],ex(m,"<b>"+m+"</b>"),[3,3,0,0,0,1,1,1,2,2,2,3].map(function(s){return T.SEASONS[s][1]})[i]]}))+
     tbl(["Season","the …","in the …"],T.SEASONS.map(function(s){return[s[0],ex(s[1]),ex(s[2])]}))+
     mem("<b>au</b> printemps, but <b>en</b> été, <b>en</b> automne, <b>en</b> hiver: été, automne and hiver start with a vowel sound. <b>juin</b> (June) is the short one and comes first; <b>juillet</b> (July) is longer. <b>août</b> sounds like \"oot\". Small letters!")}},
 inf:{name:"Infinitive verbs",sec:"B",exam:function(R){return T2.EX_INF.map(function(x){return T2.qInf(x[0],x[1],R)})},gen:function(R){return T2.genInf(R)},
   cheat:function(){return tbl(["English","Infinitive"],T2.EX_INF.map(function(x){return[x[0],ex(x[1],"<b>"+x[1]+"</b>")]}))+
     mem("The infinitive is the dictionary form: it ends in <b>-er, -ir or -re</b> (and pouvoir, vouloir, voir… in <b>-oir</b>). All ten of these are irregular: learn them first, in the <b>Verb by verb</b> tab.")}},
 sentences:{name:"Sentences: présent, passé composé, futur",sec:"B",exam:function(R){var out=[];["pres","past","fut"].forEach(function(tn){T2.examSentences(tn).forEach(function(f){out.push(f(R))})});return out},
   gen:function(R){return T2.qSentence(pick(["pres","past","fut"],R),pick(T2.SV,R),pick(T2.WHO,R),R)},
   cheat:function(){var V=T2.SV,rows=V.map(function(v){var w=T2.WHO[0];return[v.en[0],ex(T2.frSentences("pres",v,w)[0]),ex(T2.frSentences("past",v,w)[0]),ex(T2.frSentences("fut",v,w)[0])]});
     return tbl(["Verb","Présent","Passé composé","Futur simple"],rows)+
       mem("Passé composé: <b>être</b> for venir and aller (DR MRS VANDERTRAMP verbs), so the participle agrees: elle est all<b>ée</b>, ils sont ven<b>us</b>. All the others here use <b>avoir</b>: j'ai écrit, nous avons fait, il a lu, j'ai vu, ils ont bu.")+
       mem("Futur simple stems: viendr-, écrir-, ir-, fer-, prendr-, boir-, lir-, verr- + ai, as, a, ons, ez, ont.")}},
 tense:{name:"Identify the tense",sec:"B",exam:function(R){return T2.EX_TENSE.map(function(x){return T2.qTense(x[0],x[1],x[2],R)})},gen:function(R){return T2.genTense(R)},
   cheat:function(){return tbl(["Tense","How to spot it","Example"],[["présent","one verb, no helper","Je "+ex("vais")+" à l'école."],["passé composé","avoir / être + past participle (-é, -i, -u, -is, -it…)","Elle "+ex("a écrit")+", ils "+ex("sont venus")],
       ["futur simple","one word ending -rai, -ras, -ra, -rons, -rez, -ront","Nous "+ex("ferons")+", je "+ex("verrai")]])+
     mem("Look for <b>two words</b> (helper + participle) → passé composé. One word with an <b>r</b> before the ending → futur. Careful: <i>je vais à l'école</i> is just the présent of aller; it is only futur proche when an infinitive follows (je vais <b>manger</b>).")}},
 adj:{name:"Adjectives: BRAGS",sec:"B",exam:function(R){return T3.EX_ADJ.map(function(x){return T3.qAdj(T3.NOUNS[x[0]],x[1],R)})},gen:function(R){return T3.genAdj(R)},
   cheat:function(){var A=T3.ADJ,ls={B:"Beauty",R:"Rank",A:"Age",G:"Goodness",S:"Size"},rows=["B","R","A","G","S"].map(function(L){return["<b>"+L+"</b>",ls[L],Object.keys(A).filter(function(k){return A[k][7]===L}).join(", ")]});
     return box("BRAGS adjectives go BEFORE the noun",tbl(["","Means","Adjectives"],rows))+"<p>All other adjectives (colours, nationalities, most others) go <b>after</b> the noun: une voiture <b>rouge</b>, un film <b>ennuyeux</b>.</p>"+
       box("Agreement",tbl(["Masculine","Feminine","Rule"],[["petit","petit<b>e</b>","add -e"],["rouge","rouge","already ends in -e"],["ennuyeux","ennuy<b>euse</b>","-eux → -euse"],["cher","ch<b>ère</b>","-er → -ère"],["sportif","sport<b>ive</b>","-if → -ive"],["bon","bo<b>nne</b>","-on → -onne"],
         ["beau (bel)","belle","bel before a vowel: un bel homme"],["vieux (vieil)","vieille","un vieil arbre"],["nouveau (nouvel)","nouvelle","un nouvel ami"]])+"<p>Plural: add <b>-s</b> (-eau → -eaux, -x stays). Before a plural adjective, <b>des</b> → <b>de</b>: de nouveaux amis.</p>")+
       mem("<b>BRAGS</b> = Beauty, Rank, Age, Goodness, Size. If the adjective answers \"is it pretty, first, old, good or big?\", put it first: "+ex("une grande maison")+", "+ex("un petit garçon")+", "+ex("une bonne idée")+".")}},
 comp:{name:"Comparisons",sec:"B",exam:function(R){return T3.EX_CMP.map(function(f){return f(R)})},gen:function(R){return T3.genCmp(R)},
   cheat:function(){return tbl(["","French","Example"],[["+ more / -er","plus … que",ex("Paul est plus grand que Marc.")],["− less","moins … que",ex("L'hiver est moins chaud que l'été.")],["= as … as","aussi … que",ex("Marie est aussi intelligente que sa sœur.")],
       ["the most","le / la / les plus …",ex("Paris est la plus grande ville de France.")],["better","meilleur(e)(s) que",ex("Ce film est meilleur que l'autre film.")],["the best","le / la meilleur(e)",ex("Ce gâteau est le meilleur gâteau de la pâtisserie.")]])+
     mem("The adjective <b>agrees with the subject</b>: mes chaussures sont plus ch<b>ères</b>. <b>bon → meilleur</b>: never say plus bon. Superlative = the comparative with <b>le / la / les</b> in front.")}},
 dem:{name:"Demonstratives: ce, cet, cette, ces",sec:"B",exam:function(R){return T3.EX_DEM.map(function(x){return T3.qDem(x[0],x[1],x[2],x[3],R)})},gen:function(R){return T3.genDem(R)},
   cheat:function(){return tbl(["","Singular","Plural"],[["Masculine","<b>ce</b> livre · <b>cet</b> homme (vowel / silent h)","<b>ces</b> livres"],["Feminine","<b>cette</b> maison · <b>cette</b> école","<b>ces</b> maisons"]])+
     mem("<b>cet</b> is just <b>ce</b> made easier to say before a vowel: ce‿arbre → <b>cet</b> arbre, like the l' in l'hôtel. Feminine is always <b>cette</b>, and the plural is always <b>ces</b>.")}},
 vocab:{name:"Vocabulary: 50 nouns",sec:"B",exam:function(R){return VFLAT.map(function(w){return qVoc(w,R)})},gen:function(R){return R()<0.25?qGender(pick(VFLAT,R),R):qVoc(pick(VFLAT,R),R)},
   cheat:function(){return VOC.map(function(c){return box(c[0],tbl(["English","French"],c[1].map(function(w){return[w[0],ex(w[1],"<b>"+e(w[1])+"</b>")+(w[3]?" <small>("+e(w[3].join(", "))+")</small>":"")+" <small>"+w[2]+".</small>"]})))}).join("")+
     mem("Learn every noun <b>with its article</b>: la chambre, le lit. With l' you can't hear the gender, so remember it with un / une: un avion, un hôtel, une étudiante.")}}};
// which topics there are, in worksheet order
var ORDER=["numbers","time24","time12","days","months","inf","sentences","tense","adj","comp","dem","vocab"];
ORDER.forEach(function(k){var t=TOPICS[k];t.id=k;var c=t.cheat;t.cheat=function(){var R=seeded(7),items=t.exam(R);return c(R)+keyOf(items)}});
// a game: the worksheet's questions first (shuffled), then new ones; "all" mixes every topic
function gameQs(topic,n,seed){var R=seeded(seed),ids=topic==="all"?ORDER:[topic],out=[],pools={};
  ids.forEach(function(id){pools[id]=shuf(TOPICS[id].exam(R),R)});
  var turns=[];while(turns.length<n)turns=turns.concat(shuf(ids.slice(),R));
  turns.slice(0,n).forEach(function(id){var p=pools[id],q=p.length?p.pop():TOPICS[id].gen(R);q.topic=id;q.tname=TOPICS[id].name;out.push(q)});return out}
window.TOPICS=TOPICS;window.TOPIC_ORDER=ORDER;window.topicGame=gameQs;window.topicNorm=T.norm;window.topicBare=T.bare;
})();

/* ======================= Part 5: the Exam topics tab ======================= */
(function(){
"use strict";
var $=window.$,TOPICS=window.TOPICS,ORDER=window.TOPIC_ORDER,norm=window.topicNorm,bare=window.topicBare;
var TP={topic:"numbers",set:"exam",list:[],i:0,cur:null,done:false,s:0,t:0,k:0,b:0};
try{var sv=JSON.parse(localStorage.getItem("fq-topic")||"null");if(sv&&TOPICS[sv.topic]){TP.topic=sv.topic;if(/^(exam|more|ref)$/.test(sv.set))TP.set=sv.set}}catch(e){}
function save(){try{localStorage.setItem("fq-topic",JSON.stringify({topic:TP.topic,set:TP.set}))}catch(e){}}
function say(t){try{(window.sSay||window.SAY.say)(t)}catch(e){}}
function upd(){$("tps").textContent=TP.s;$("tpt").textContent=TP.t;$("tpk").textContent=TP.k;$("tpb").textContent=TP.b}
function renderPicks(){var box=$("tpicks");box.innerHTML="";
  [["A","Section A: numbers, time, days, months"],["B","Section B: verbs, adjectives, comparisons, vocabulary"]].forEach(function(sec){
    var h=document.createElement("p");h.className="hint tsec";h.textContent=sec[1];box.appendChild(h);
    var row=document.createElement("div");row.className="chips";
    ORDER.filter(function(k){return TOPICS[k].sec===sec[0]}).forEach(function(k){var b=document.createElement("button");b.type="button";b.textContent=TOPICS[k].name;b.id="tp-"+k;
      b.className=k===TP.topic?"on":"";b.setAttribute("aria-pressed",k===TP.topic?"true":"false");b.onclick=function(){setTopic(k)};row.appendChild(b)});
    box.appendChild(row)})}
function setTopic(k){TP.topic=k;save();renderPicks();start()}
function setSet(s){TP.set=s;save();start()}
function start(){["exam","more","ref"].forEach(function(x){$("ts-"+x).className=x===TP.set?"on":""});
  var ref=TP.set==="ref";$("tquiz").hidden=ref;$("tref").hidden=!ref;$("ttitle").textContent=TOPICS[TP.topic].name;
  if(ref){$("tref").innerHTML=TOPICS[TP.topic].cheat();return}
  TP.list=TP.set==="exam"?TOPICS[TP.topic].exam(Math.random):[];TP.i=0;TP.s=TP.t=TP.k=0;upd();show()}
function next(){if(TP.set==="exam"){TP.i++;if(TP.i>=TP.list.length){var f=$("tfb");f.className="fb ok";
      f.textContent="Worksheet done: "+TP.s+" / "+TP.t+" correct. Starting again — or try More practice.";TP.list=TOPICS[TP.topic].exam(Math.random);TP.i=0;TP.s=TP.t=TP.k=0;upd();show(true);return}}
  show()}
function show(keepMsg){var q=TP.cur=TP.set==="exam"?TP.list[TP.i]:TOPICS[TP.topic].gen(Math.random);TP.done=false;
  var mc=q.type==="mc"||$("tmc").checked,a=$("ta"),m=$("tm");
  if(!keepMsg){$("tfb").textContent="";$("tfb").className="fb"}$("tshow").innerHTML="";$("twhy").textContent="";$("tnext").textContent="Skip";
  $("tprog").textContent=TP.set==="exam"?"Worksheet question "+(TP.i+1)+" of "+TP.list.length:"More practice: new questions using the same rules";
  $("tq").textContent=q.ask;$("tp").textContent=q.prompt;$("th").textContent=q.hint||"";
  a.hidden=mc;$("tcheck").hidden=mc;a.value="";a.className="";a.readOnly=false;m.innerHTML="";
  if(mc)q.opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o;b.onclick=function(){pickIt(o,b)};m.appendChild(b)});
  else if(window.matchMedia&&!matchMedia("(pointer:coarse)").matches)a.focus({preventScroll:true})}
function result(ok,msg){var q=TP.cur;if(!TP.done){TP.done=true;TP.t++;if(ok){TP.s++;TP.k++;if(TP.k>TP.b)TP.b=TP.k}else TP.k=0;upd()}
  var f=$("tfb");f.className="fb "+(ok?"ok":"bad");f.textContent=msg;
  $("tshow").innerHTML=window.sp(q.say,window.esc(q.ans));$("twhy").textContent=q.explain||"";$("tnext").textContent="Next";$("ta").readOnly=true;say(q.say)}
function pickIt(o,b){if(TP.done)return;var q=TP.cur,ok=norm(o)===norm(q.ans),bs=$("tm").children;
  for(var i=0;i<bs.length;i++){bs[i].disabled=true;if(norm(bs[i].textContent)===norm(q.ans))bs[i].className="ok"}if(!ok)b.className="bad";
  result(ok,ok?"Correct!":"Not quite. The answer is:")}
function check(){var q=TP.cur;if(!q)return;if(TP.done){next();return}var a=$("ta"),v=a.value.trim();if(!v)return;
  var ok=q.accept.some(function(x){return norm(x)===norm(v)}),close=!ok&&q.accept.some(function(x){return bare(x)===bare(v)});
  a.className=ok||close?"ok":"bad";result(ok||close,ok?"Correct!":close?"Correct — but check the accents and apostrophes:":"Not quite. The answer is:")}
function skip(){if(!TP.cur)return;if(!TP.done){TP.t++;TP.k=0;upd()}next()}
window.openTopics=function(){renderPicks();if(!TP.cur||TP.set==="ref")start()};
window.__tp=TP;
$("ts-exam").onclick=function(){setSet("exam")};$("ts-more").onclick=function(){setSet("more")};$("ts-ref").onclick=function(){setSet("ref")};
$("tcheck").onclick=check;$("tnext").onclick=skip;$("tmc").onchange=function(){if(TP.cur&&!TP.done)show(true)};
$("ta").addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();check()}});
})();
