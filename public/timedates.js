/* Time & dates tab and game: telling the time (formal 24 h and informal 12 h), days of the week, months, dates and
   seasons. Builds on the question makers in topics.js (window.__T1), loaded before this file. */
(function(){
"use strict";
var T=window.__T1,norm=T.norm,bare=T.bare,shuf=T.shuf,uniq=T.uniq,Q=T.Q,$=window.$;
var DAYS=T.DAYS,DAYS_EN=T.DAYS_EN,MONTHS=T.MONTHS,MONTHS_EN=T.MONTHS_EN,SEASONS=T.SEASONS,MS=[3,3,0,0,0,1,1,1,2,2,2,3];
function e(t){return window.esc(t)}
function sp(say,html){return window.sp(say,html==null?e(say):html)}
function ri(n,R){return Math.floor(R()*n)}
function two(n){return(n<10?"0":"")+n}
var TOP={time:"Telling the time",days:"Days of the week",months:"Months",dates:"Dates",seasons:"Seasons"};

/* ---------- time ---------- */
function rtime(R){return[ri(24,R),ri(12,R)*5]}
function d24(h,m){return two(h)+":"+two(m)}
function d12(h,m){return T.clock12(h,m)}
// French → which time? (shown or heard)
function qTimeRead(R,listen){var t=rtime(R),h=t[0],m=t[1],inf=R()<.5,fr=inf?T.informal(h,m):T.formal(h,m),show=inf?d12:d24;
  var wrong=[show(h,(m+15)%60),show((h+12)%24,m),show((h+1)%24,m),show((h+23)%24,m),show(h,(m+30)%60)];
  if(inf&&m>30)wrong.unshift(show(h,(m+30)%60),show((h+1)%24,60-m));
  var q=Q({prompt:listen?"🎧 Listen":fr,ask:listen?"What time did you hear?":"What time is it?",ans:show(h,m),wrong:wrong,type:"mc",say:fr,
    explain:fr+" = "+show(h,m)+(inf?(m>30?" · after half past: the next hour, minus the minutes.":""):" · formal time just reads the numbers."),style:listen?"tlisten":"tread"},R);
  if(listen)q.listen=true;return q}
function qTime(R){var r=R(),t=rtime(R);if(r<.3)return tag(T.tFormal(t[0],t[1],R),"tformal");if(r<.6)return tag(T.tInformal(t[0],t[1],R),"tinformal");return qTimeRead(R,r<.8)}
function tag(q,s){q.style=s;return q}

/* ---------- days ---------- */
function qDayFr(i,R,listen){var w=shuf(DAYS_EN.filter(function(x,j){return j!==i}),R);
  var q=Q({prompt:listen?"🎧 Listen":DAYS[i],ask:listen?"Which day did you hear?":"What does it mean?",ans:DAYS_EN[i],wrong:w,type:"mc",say:DAYS[i],explain:DAYS[i]+" = "+DAYS_EN[i]},R);if(listen)q.listen=true;return q}
function qLeDay(i,R){var d=DAYS[i],every=R()<.5,ans=every?"every "+DAYS_EN[i]+" (as a habit)":"this "+DAYS_EN[i]+" (one day)";
  return Q({prompt:(every?"Le "+d:cap(d))+", je vais au cinéma.",ask:"What does "+(every?"“le "+d+"”":"“"+d+"” (no le)")+" mean here?",ans:ans,wrong:[every?"this "+DAYS_EN[i]+" (one day)":"every "+DAYS_EN[i]+" (as a habit)"],type:"mc",
    say:(every?"Le "+d:cap(d))+", je vais au cinéma.",explain:"le "+d+" = every "+DAYS_EN[i]+" · "+d+" = this (one) "+DAYS_EN[i]+"."},R)}
function qDays(R){var i=ri(7,R),r=R();if(r<.5)return tag(T.qDay(["en","before","after","missing"][ri(4,R)],i,R),"day");if(r<.7)return tag(qDayFr(i,R,false),"day");if(r<.88)return tag(qDayFr(i,R,true),"dlisten");return tag(qLeDay(i,R),"day")}

/* ---------- months ---------- */
function qMonthFr(i,R,listen){var w=[MONTHS_EN[(i+1)%12],MONTHS_EN[(i+11)%12]].concat(shuf(MONTHS_EN.filter(function(x,j){return j!==i}),R));
  var q=Q({prompt:listen?"🎧 Listen":MONTHS[i],ask:listen?"Which month did you hear?":"What does it mean?",ans:MONTHS_EN[i],wrong:w,type:"mc",say:MONTHS[i],explain:MONTHS[i]+" = "+MONTHS_EN[i]},R);if(listen)q.listen=true;return q}
function qMonths(R){var i=ri(12,R),r=R();if(r<.55)return tag(T.qMonth(["en","after","missing"][ri(3,R)],i,R),"month");if(r<.78)return tag(qMonthFr(i,R,false),"month");return tag(qMonthFr(i,R,true),"mlisten")}

/* ---------- dates ---------- */
var LEN=[31,28,31,30,31,30,31,31,30,31,30,31];
function dayWord(d){return d===1?"premier":window.frNum(d)}
function dateFr(d,m){return"le "+dayWord(d)+" "+MONTHS[m]}
function qDate(R){var m=ri(12,R),d=R()<.2?1:1+ri(LEN[m],R),ans=dateFr(d,m),dig=d+"/"+(m+1);
  if(R()<.35){var listen=R()<.5,show=function(dd,mm){return dd+" "+MONTHS_EN[mm]};
    var q=Q({prompt:listen?"🎧 Listen":cap(ans),ask:listen?"Which date did you hear?":"Which date is it?",ans:show(d,m),
      wrong:[show(d,(m+1)%12),show(d,(m+11)%12),show(d===1?2:d-1,m),show(Math.min(d+10,28),m),show(d,(m+6)%12)],type:"mc",say:ans,explain:ans+" = "+show(d,m),style:listen?"dalisten":"date"},R);
    if(listen)q.listen=true;return q}
  var acc=[ans.replace(/^le /,""),"le "+d+" "+MONTHS[m],d+" "+MONTHS[m]];
  var wrong=[d===1?"le un "+MONTHS[m]:"le "+window.frNum(d)+" "+MONTHS[(m+1)%12],"le "+dayWord(d)+" "+MONTHS[(m+11)%12],d===1?"le première "+MONTHS[m]:"le "+dayWord(d===31?30:d+1)+" "+MONTHS[m],"la "+dayWord(d)+" "+MONTHS[m]];
  return Q({prompt:dig+"  ("+d+" "+MONTHS_EN[m]+")",ask:"Write the date in French:",ans:ans,accept:acc,wrong:wrong,type:"type",say:ans,
    explain:"le + number + month, with a small letter: "+ans+(d===1?". The 1st is le premier; every other day is a plain number (le deux, le trois…).":"."),style:"date"},R)}

/* ---------- seasons ---------- */
var SEASON_MONTHS=[[2,3,4],[5,6,7],[8,9,10],[11,0,1]];
function monthsOf(s){return SEASON_MONTHS[s].map(function(i){return MONTHS[i]}).join(", ")}
function qInSeason(s,R){var x=SEASONS[s],ans=x[2],w=s===0?["en printemps","dans le printemps","à printemps"]:["au "+x[2].slice(3),"dans l'"+x[2].slice(3),"à l'"+x[2].slice(3)];
  return Q({prompt:"in "+x[0].toLowerCase(),ask:"How do you say it in French?",ans:ans,wrong:w,type:"mc",say:ans,explain:"au printemps, but en été, en automne, en hiver (en before a vowel sound)."},R)}
function qSeasonMonths(s,R){return Q({prompt:SEASONS[s][1]+" ("+SEASONS[s][0].toLowerCase()+")",ask:"Which months are in this season (in France)?",ans:monthsOf(s),wrong:[0,1,2,3].filter(function(x){return x!==s}).map(monthsOf),type:"mc",
  say:SEASONS[s][1]+" : "+monthsOf(s),explain:SEASONS[s][1]+": "+monthsOf(s)+" (roughly; each season starts around the 21st)."},R)}
function qSeasonFr(s,R){return Q({prompt:SEASONS[s][1],ask:"What does it mean?",ans:SEASONS[s][0],wrong:SEASONS.map(function(x){return x[0]}),type:"mc",say:SEASONS[s][1],explain:SEASONS[s][1]+" = "+SEASONS[s][0].toLowerCase()},R)}
function qSeasons(R){var s=ri(4,R),r=R();if(r<.25)return tag(T.qSeason(s,R),"season");if(r<.45)return tag(qInSeason(s,R),"season");if(r<.65)return tag(T.qMonth("season",ri(12,R),R),"season");if(r<.82)return tag(qSeasonMonths(s,R),"season");return tag(qSeasonFr(s,R),"season")}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}

var MAKE={time:qTime,days:qDays,months:qMonths,dates:qDate,seasons:qSeasons};
function make(topic,R){if(!MAKE[topic])topic=Object.keys(MAKE)[ri(5,R)];var q=MAKE[topic](R);q.topic=topic;q.tname=TOP[topic];return q}

/* ---------- cheat sheet ---------- */
function tbl(head,rows){return"<div class='wrap'><table class='ttable'><tr>"+head.map(function(h){return"<th>"+h+"</th>"}).join("")+"</tr>"+rows.map(function(r){return"<tr>"+r.map(function(c){return"<td>"+c+"</td>"}).join("")+"</tr>"}).join("")+"</table></div>"}
function mem(h){return"<p class='mem'>💡 "+h+"</p>"}
var CHEAT={
 time:function(){return"<h3>Asking the time</h3><p>"+sp("Quelle heure est-il ?")+" (What time is it?) → "+sp("Il est trois heures.")+"</p>"+
   "<h3>Formal (24 h): trains, TV, timetables</h3><p><b>Il est</b> + hours + <b>heures</b> + minutes. Just read the numbers.</p>"+
   tbl(["Time","French"],[[8,15],[13,45],[16,20],[19,50],[22,5],[21,1],[0,10]].map(function(t){return[d24(t[0],t[1]),sp(T.formal(t[0],t[1]))]}))+
   "<h3>Informal (12 h): everyday speech</h3>"+tbl(["",""],[[":15","et quart"],[":30","et demie (et demi after midi / minuit)"],[":45","next hour + moins le quart"],[":35 – :55","next hour + moins vingt-cinq … moins cinq"],["12:00 PM","midi"],["12:00 AM","minuit"],["AM","du matin"],["12 – 6 PM","de l'après-midi"],["6 PM – midnight","du soir"]])+
   tbl(["Time","French"],[[7,15],[14,30],[17,45],[20,50],[12,30],[0,0],[9,40]].map(function(t){return[d12(t[0],t[1]),sp(T.informal(t[0],t[1]))]}))+
   mem("<b>une heure</b>, <b>vingt et une heures</b>: heure is feminine, so 1 is <b>une</b>. After half past, <b>go to the next hour and take minutes away</b>: 5:45 = six heures <b>moins le quart</b>.")+
   "<p>"+sp("à huit heures")+" = at eight o'clock · "+sp("vers midi")+" = around noon · "+sp("de neuf heures à cinq heures")+" = from nine to five</p>"},
 days:function(){return tbl(["English","French","Named after"],DAYS.map(function(d,i){return[DAYS_EN[i],sp(d,"<b>"+d+"</b>"),["the Moon (la Lune)","Mars","Mercury","Jupiter","Venus","Saturn","the Lord's day"][i]]}))+
   mem("Days start with a <b>small letter</b> and are masculine. Planets trick: lun-di = Moon day, mar-di = Mars, mercre-di = Mercury, jeu-di = Jupiter, vendre-di = Venus. <b>dimanche</b> starts with di- instead.")+
   tbl(["French","Meaning"],[[sp("lundi"),"(this) Monday, one day"],[sp("le lundi"),"every Monday"],[sp("aujourd'hui"),"today"],[sp("demain"),"tomorrow"],[sp("hier"),"yesterday"],[sp("le week-end"),"the weekend"],[sp("Quel jour sommes-nous ?"),"What day is it?"],[sp("Nous sommes lundi."),"It's Monday."]])},
 months:function(){return tbl(["English","French"],MONTHS.map(function(m,i){return[MONTHS_EN[i],sp(m,"<b>"+m+"</b>")]}))+
   mem("Months start with a <b>small letter</b> and are masculine. <b>juin</b> (June) is the short one and comes first; <b>juillet</b> (July) is longer. <b>août</b> sounds like “oot”.")+
   "<p><b>en</b> + month = in: "+sp("en mai")+", "+sp("en décembre")+" (or "+sp("au mois de mai")+").</p>"},
 dates:function(){return"<p><b>le</b> + number + month (small letter). The 1st is <b>le premier</b>; every other day is a plain number.</p>"+
   tbl(["Date","French"],[[1,4],[2,0],[14,6],[21,2],[25,11],[31,9]].map(function(x){return[x[0]+" "+MONTHS_EN[x[1]],sp(dateFr(x[0],x[1]))]}))+
   mem("No <b>de</b> and no <b>th</b>: 14 July = <b>le quatorze juillet</b>. With a day: <b>lundi 3 mars</b> or <b>le lundi 3 mars</b>.")+
   "<p>"+sp("Quelle est la date d'aujourd'hui ?")+" → "+sp("C'est le vingt-neuf décembre.")+" · "+sp("Mon anniversaire, c'est le premier mai.")+"</p>"},
 seasons:function(){return tbl(["Season","the …","in the …","Months (in France)"],SEASONS.map(function(s,i){return[s[0],sp(s[1]),sp(s[2]),e(monthsOf(i))]}))+
   mem("<b>au</b> printemps, but <b>en</b> été, <b>en</b> automne, <b>en</b> hiver: été, automne and hiver start with a vowel sound. All four seasons are masculine.")}};
function cheat(topic){var ts=CHEAT[topic]?[topic]:Object.keys(CHEAT);return"<p class='hint saytip'>🔊 Tap any French to hear it.</p>"+ts.map(function(t){return(ts.length>1?"<h3 class='tsec'>"+TOP[t]+"</h3>":"")+CHEAT[t]()}).join("")}

/* ---------- Practice tab ---------- */
var TS={topic:"time",ref:false,cur:null,done:false,s:0,t:0,k:0,b:0,last:""};
try{var sv=JSON.parse(localStorage.getItem("fq-time")||"null");if(sv){if(TOP[sv.topic]||sv.topic==="mix")TS.topic=sv.topic;TS.ref=!!sv.ref}}catch(x){}
function save(){try{localStorage.setItem("fq-time",JSON.stringify({topic:TS.topic,ref:TS.ref}))}catch(x){}}
function upd(){$("tds").textContent=TS.s;$("tdt").textContent=TS.t;$("tdk").textContent=TS.k;$("tdb").textContent=TS.b}
function say(t){try{(window.sSay||window.SAY.say)(t)}catch(x){}}
function marks(){["time","days","months","dates","seasons","mix"].forEach(function(t){$("tdt-"+t).className=TS.topic===t?"on":""});$("tdm-q").className=TS.ref?"":"on";$("tdm-ref").className=TS.ref?"on":""}
function start(){$("tdquiz").hidden=TS.ref;$("tdref").hidden=!TS.ref;marks();if(TS.ref){$("tdref").innerHTML=cheat(TS.topic);return}TS.s=TS.t=TS.k=0;upd();show()}
function show(){var q,n=0;do{q=make(TS.topic,Math.random)}while(q.prompt+q.ans===TS.last&&++n<5);TS.last=q.prompt+q.ans;TS.cur=q;TS.done=false;
  var mc=q.type==="mc"||$("tdmc").checked,a=$("tdin"),m=$("tdopts");
  $("tdfb").textContent="";$("tdfb").className="fb";$("tdshow").innerHTML="";$("tdwhy").textContent="";$("tdnext").textContent="Skip";
  $("tdtag").textContent=q.tname;$("tdask").textContent=q.ask;$("tdprompt").textContent=q.prompt;$("tdhint").textContent=q.hint||"";$("tdplay").hidden=!q.listen;
  a.hidden=mc;$("tdcheck").hidden=mc;a.value="";a.className="";a.readOnly=false;m.innerHTML="";
  if(mc)q.opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o;b.onclick=function(){pickIt(o,b)};m.appendChild(b)});
  if(q.listen)setTimeout(function(){if(TS.cur===q)say(q.say)},250);
  else if(!mc&&window.matchMedia&&!matchMedia("(pointer:coarse)").matches)a.focus({preventScroll:true})}
function result(ok,msg){var q=TS.cur;if(!TS.done){TS.done=true;TS.t++;if(ok){TS.s++;TS.k++;if(TS.k>TS.b)TS.b=TS.k}else TS.k=0;upd()}
  var f=$("tdfb");f.className="fb "+(ok?"ok":"bad");f.textContent=msg;
  $("tdshow").innerHTML=sp(q.say,e(norm(q.say).indexOf(norm(q.ans))>=0?q.say:q.say+" = "+q.ans));$("tdwhy").textContent=q.explain||"";$("tdnext").textContent="Next";$("tdin").readOnly=true;say(q.say)}
function pickIt(o,b){if(TS.done)return;var q=TS.cur,ok=norm(o)===norm(q.ans),bs=$("tdopts").children;
  for(var i=0;i<bs.length;i++){bs[i].disabled=true;if(norm(bs[i].textContent)===norm(q.ans))bs[i].className="ok"}if(!ok)b.className="bad";
  result(ok,ok?"Correct!":"Not quite. The answer is:")}
function check(){var q=TS.cur;if(!q)return;if(TS.done){show();return}var a=$("tdin"),v=a.value.trim();if(!v)return;
  var ok=q.accept.some(function(x){return norm(x)===norm(v)}),close=!ok&&q.accept.some(function(x){return bare(x)===bare(v)});
  a.className=ok||close?"ok":"bad";result(ok||close,ok?"Correct!":close?"Correct — but check the accents and apostrophes:":"Not quite. The answer is:")}
window.openTime=function(){marks();if(!TS.cur||TS.ref)start()};
["time","days","months","dates","seasons","mix"].forEach(function(t){$("tdt-"+t).onclick=function(){if(window.CAP)CAP.unlock();TS.topic=t;save();start()}});
$("tdm-q").onclick=function(){TS.ref=false;save();start()};$("tdm-ref").onclick=function(){TS.ref=true;save();start()};
$("tdcheck").onclick=check;$("tdnext").onclick=function(){if(!TS.done&&TS.cur){TS.t++;TS.k=0;upd()}show()};
$("tdmc").onchange=function(){if(TS.cur&&!TS.done){TS.last="";show()}};$("tdhear").onclick=function(){if(TS.cur)say(TS.cur.say)};
$("tdin").addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();check()}});

/* ---------- the game: same questions for every player from the seed ---------- */
function seeded(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
window.timeGame=function(topic,n,seed){var R=seeded(seed),ts=TOP[topic]?[topic]:Object.keys(TOP),turns=[],out=[],seen={};
  while(turns.length<n)turns=turns.concat(shuf(ts,R));
  turns.slice(0,n).forEach(function(t){var q,k=0;do{q=make(t,R)}while(seen[q.prompt+q.ans]&&++k<20);seen[q.prompt+q.ans]=1;out.push(q)});return out};
window.TIME_TOPICS=TOP;window.__time={make:make,cheat:cheat,state:TS,dateFr:dateFr};
})();
