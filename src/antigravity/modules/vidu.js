/* Cảnh "vidu": cùng một việc, năm cách làm, kể bằng ba thế giới (xây nhà, nấu ăn, chơi nhạc).
   Ba thế giới dùng chung chỗ đứng và chung đồng hồ, nên đổi ví dụ thì người vẫn đứng đó mà thay mũ, thay đồ nghề.
   Mỗi cảnh con là hàm thuần của thời gian: draw(t, amb, u). t: nhịp kể chuyện, amb: nhịp thở nền, u: số giây từ lúc bấm Proceed (null = chưa bấm).
   Nhờ vậy bản tĩnh chỉ là vẽ ở một t chọn sẵn. */
CN.module("vidu",function(root){
"use strict";
var el=CN.el,sv=CN.svg,PI=Math.PI,TAU=PI*2,clamp=CN.clamp,lerp=CN.lerp,ease=CN.ease;

/* ---------- lời ---------- */
var WORLD=["Đội kỹ sư","Nhà bếp","Dàn nhạc"];
var PAIR=[
  {id:"solo",g:0,term:"Model đơn",sub:"Helium, Neon",
    ex:["Kỹ sư làm một mình","Đầu bếp nấu trọn món","Nghệ sĩ độc tấu"],
    story:["Một kỹ sư tự xây từng viên, tự lợp mái.","Một đầu bếp tự nấu, tự bày ra đĩa.","Một nghệ sĩ chơi trọn bản nhạc."],
    ag:"Bạn chọn thẳng một model, ví dụ Helium hoặc Neon. Nó làm trọn việc từ đầu tới cuối."},
  {id:"orch",g:0,term:"Orchestrator",
    ex:["Kiến trúc\u00a0sư\u00a0vẽ, thợ\u00a0xây\u00a0làm","Bếp\u00a0trưởng\u00a0chốt\u00a0món, phụ\u00a0bếp\u00a0nấu","Nhạc trưởng và nghệ sĩ thay phiên"],
    story:["Kiến trúc sư vẽ, thợ xây theo. Vướng thì thợ trả bản vẽ về hỏi.","Phụ bếp nấu, bếp trưởng nêm lại rồi mới chốt món.","Nhạc trưởng ra hiệu, nghệ sĩ chính chơi, rồi lại nhìn nhạc trưởng."],
    ag:"Một model giỏi lập kế hoạch, một model nhanh làm theo. Hai model thay phiên, nhưng vẫn là một trợ lý trong một cuộc chat."},
  {id:"plan",g:1,term:"/plan",code:1,
    ex:["Bản vẽ chờ chủ nhà ký","Thực đơn chờ khách chọn","Bản nhạc chờ duyệt"],
    story:["Bản vẽ xong rồi. Chủ nhà chưa ký thì thợ chưa xây.","Thực đơn đưa ra rồi. Khách chưa chọn thì bếp chưa nổi lửa.","Bản nhạc soạn xong rồi. Chưa duyệt thì chưa ai chơi."],
    ag:"Nó đọc file, viết bản kế hoạch rồi dừng lại. Bạn bấm Proceed (làm tiếp đi) thì nó mới bắt tay làm."},
  {id:"goal",g:1,term:"/goal",code:1,
    ex:["Làm tới khi nhà xong","Nấu tới khi đủ mâm","Chơi tới hết bản nhạc"],
    story:["Hết ngày lại đêm, thợ vẫn xây tới khi ngôi nhà đủ mái, đủ cửa.","Hết ngày lại đêm, bếp vẫn nấu tới khi mâm đủ sáu món.","Hết ngày lại đêm, nghệ sĩ vẫn chơi tới nốt cuối cùng."],
    ag:"Nó không dừng giữa chừng để chờ bạn nói “làm tiếp đi”. Nó làm tới khi tự thấy đã đủ những gì bạn yêu cầu."},
  {id:"swarm",g:1,term:"/swarm",code:1,
    ex:["Mỗi tổ thợ một phòng","Nhiều bếp cùng nấu","Cả dàn nhạc cùng chơi"],
    story:["Bốn tổ thợ làm bốn phòng cùng lúc. Có người đi nghiệm thu từng phòng.","Bốn bếp nấu bốn món cùng lúc. Có người đi nếm từng món.","Bốn nhạc cụ chơi cùng lúc. Có người đi nghe và chỉnh từng chỗ."],
    ag:"Nhiều agent chạy cùng lúc. Mỗi agent là một người làm, nhận một phần việc. Thường có thêm một agent chuyên soát lỗi."}];
var GROUP=["Ai làm?","Làm theo kiểu nào?"];

/* ---------- tiện ích vẽ ---------- */
function k01(t,a,b){return clamp((t-a)/(b-a),0,1);}
function io(t,a,b){return ease.inOut(k01(t,a,b));}
function pop(t,a,d){var k=k01(t,a,a+(d||.4));return k<=0?0:Math.max(0,ease.back(k));}
function win(t,a,b,f){return Math.min(k01(t,a,a+f),1-k01(t,b-f,b));}
function col(c){return !c?"none":/^(url|none)/.test(c)?c:"var(--"+c+")";}
function P(d,f,st,w,o){var a={d:d,fill:col(f),opacity:o};if(st){a.stroke=col(st);a["stroke-width"]=w||2;a["stroke-linecap"]="round";a["stroke-linejoin"]="round";}return sv("path",a);}
function E(x,y,rx,ry,f,o){return sv("ellipse",{cx:x,cy:y,rx:rx,ry:ry==null?rx:ry,fill:col(f),opacity:o});}
function B(x,y,w,h,r,f,o){return sv("rect",{x:x,y:y,width:w,height:h,rx:r||0,fill:col(f),opacity:o});}
function G(){var g=sv("g");[].slice.call(arguments).flat().forEach(function(k){if(k)g.append(k);});return g;}
function tf(n,x,y,r,s,sy){n.setAttribute("transform","translate("+x.toFixed(1)+" "+y.toFixed(1)+")"+(r?"rotate("+r.toFixed(1)+")":"")+(s!=null?"scale("+s.toFixed(3)+(sy!=null?" "+sy.toFixed(3):"")+")":""));}
function op(n,v){v=Math.round(clamp(v,0,1)*50)/50;if(n._o===v)return;n._o=v;n.setAttribute("opacity",v);n.style.display=v?"":"none";}
function dash(n,k){if(!n._l){n._l=n.getTotalLength()||1;n.setAttribute("stroke-dasharray",n._l+" "+(n._l+9));}n.setAttribute("stroke-dashoffset",(n._l*(1-k)).toFixed(1));n.style.visibility=k>0?"":"hidden";}
function arc(a,b,k,h){return [lerp(a[0],b[0],k),lerp(a[1],b[1],k)-h*4*k*(1-k)];}
/* hai khúc xương: tìm khuỷu (hoặc gối) để bàn tay tới đúng chỗ */
function ik(x0,y0,x1,y1,a,b,dir){var dx=x1-x0,dy=y1-y0,q=Math.hypot(dx,dy)||1,d=clamp(q,Math.abs(a-b)+4,a+b-.5);dx/=q;dy/=q;
  var m=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-m*m))*dir;return [x0+dx*m-dy*h,y0+dy*m+dx*h,x0+dx*d,y0+dy*d];}

/* ---------- mũ, tóc: gốc tọa độ là tâm đầu ---------- */
function hard(c,c2){return [P("M-24-5A24.5 24.5 0 0 1 25-5Z",c),P("M-4-29Q1-33 7-29L9-6H-5Z",c2),P("M-25-5H33","",c,6.5)];}
function toque(){return [P("M-19-7L-21-29Q-37-35-30-49Q-23-62-9-55Q1-69 15-56Q31-60 33-45Q35-33 22-29L21-7Z","ink"),P("M-20-7L-21-19H22L21-7Z","ink-2"),P("M-10-28Q-13-38-10-46M6-28Q8-40 6-48","","ink-2",2.5)];}
var HAIR="M-20 6Q-29-24 3-26Q28-26 23-6Q13-17 1-13Q-10-11-12 4Z";

/* ---------- áo quần từng vai: gốc tọa độ là gót chân, cao khoảng 180 ---------- */
var TORSO="M-25-112Q-25-131-8-132H10Q27-131 27-112L24-57Q1-52-22-57Z";
var ROLE={
  tho:function(){return {top:"sky-lo",sl:"sky-lo",leg:"line",over:[P("M-25-112Q-25-131-8-132L4-108L12-132Q27-131 27-112L24-57Q1-52-22-57Z","sky"),P("M-24-88Q1-82 25.5-88M-23-73Q1-67 25-73","","ink",5)],hat:hard("sky","ink")};},
  kts:function(){return {top:"ink",sl:"ink",leg:"sky-lo",over:[P("M1-131H8L10-125L5-120L0-125ZM3-119H7L10-86L5-78L0-86Z","sun")],hat:hard("ink","ink-2"),face:[P("M-1-1a6 6 0 1 0 12 0a6 6 0 1 0-12 0M11-1h2M13-1a5 6 0 1 0 10 0","","vd-hair",2)]};},
  bep:function(){return {top:"ink",sl:"ink",leg:"line",over:[E(-3,-104,2.4,2.4,"sky-lo"),E(-3,-90,2.4,2.4,"sky-lo"),E(12,-104,2.4,2.4,"sky-lo"),E(12,-90,2.4,2.4,"sky-lo"),P("M-22-78L-24-30Q2-24 28-30L25-78Z","ink"),P("M-23-78Q1-72 25-78","","ink-2",3),P("M-11-134Q4-122 18-134L15-125Q4-114-8-125Z","sun"),P("M5-122L0-111L10-111Z","sun")],hat:toque()};},
  phu:function(){return {top:"sky",sl:"sky",leg:"line",over:[P("M-11-118H18V-86H25L28-34Q2-28-24-34L-22-86H-11Z","ink"),P("M-9-118L-13-131M16-118L17-131","","ink",4),P("M-4-66H16V-52Q6-48-4-52Z","ink-2")],hat:[P("M-23-4Q-28-27 2-28Q30-27 25-4Q0-12-23-4Z","sky-lo"),P("M-23-5Q0-13 25-5","","sky",5)]};},
  truong:function(){return {top:"line",sl:"line",leg:"line",back:[P("M-22-64L-34-18L-20-14L-4-58Z","line"),P("M8-60L10-20L20-22L24-62Z","line")],over:[P("M-3-132L6-78L16-132Z","ink"),P("M-3-132L6-78L-10-104ZM16-132L6-78L21-104Z","sky-lo"),P("M5-126L-4-131V-121ZM5-126L14-131V-121Z","sun")],hair:[P("M-19 8Q-36 10-33-8Q-40-24-22-28Q-10-40 6-31Q24-34 22-14Q10-22-1-17Q-12-12-12 4Z","ink")]};},
  sy2:function(){return {top:"ink-2",sl:"ink-2",leg:"line",over:[P("M-4-132L5-84L15-132Z","ink"),P("M5-126L-3-130V-122ZM5-126L13-130V-122Z","sky-lo")],hair:[P(HAIR,"vd-hair")]};},
  sy:function(){return {top:"sky",sl:"sky",leg:"vd-skin",lap:"sky",over:[P("M-22-64L-30-16Q2-8 32-16L25-64Z","sky"),P("M-6-60L-12-14M10-60L14-13","","sky-lo",2.5,.7),P("M-6-132Q3-120 13-132Z","vd-skin")],hair:[E(-21,-20,11,11,"vd-hair"),P(HAIR,"vd-hair")]};},
  ban:function(){return {top:"sun",sl:"sun",leg:"sky-lo",over:[P("M-8-132Q2-122 12-132Q14-126 10-122Q2-116-6-122Q-10-126-8-132Z","ink"),P("M-22-62Q1-57 24-62","","ink",4,.9)],hair:[P(HAIR,"vd-hair")]};},
  soat0:function(){return {top:"ink-2",sl:"ink-2",leg:"sky-lo",over:[P("M1-131H8L10-125L5-120L0-125ZM3-119H7L10-86L5-78L0-86Z","sky-lo")],hat:hard("sun","sun-ink")};},
  soat1:function(){var b=ROLE.bep();b.top=b.sl="ink-2";b.over[4]=P("M-22-78L-24-30Q2-24 28-30L25-78Z","sun");b.over[5]=null;return b;},
  soat2:function(){return {top:"ink-2",sl:"ink-2",leg:"sky-lo",over:[P("M-8-132Q2-122 12-132Q14-126 10-122Q2-116-6-122Q-10-126-8-132Z","sky-lo")],hair:[P(HAIR,"vd-hair"),P("M-13 2C-24-40 28-40 21-9","","sun",6),E(-13,5,8,11,"sun"),E(-12,5,3.5,6,"sun-ink")]};}};
var SHOE="M-9 0V-5Q-9-11-1-11Q6-9 14-6Q17-4 17 0Z";

var drop=0; // mũ mới rơi xuống đầu khi vừa đổi ví dụ
/* người giấy: luôn vẽ quay mặt sang phải, d=-1 thì lật. n: tay gần, f: tay xa. Tay nhận tọa độ riêng [x,y] hoặc tọa độ sân khấu (nw, fw) */
function person(role,s){
  var R=ROLE[role](),q={s:s||1},g=G(),up=G(),hd=G(),hat=R.hat?G(R.hat):null;
  var lf=P("","","vd-legb",15),ln=P("","",R.leg,16),sf=P(SHOE,"vd-shoe"),sn=P(SHOE,"vd-shoe");
  function arm(c,dk){var a={p:P("","",c,14),h:G()},h=E(0,0,8,8,dk?"vd-skin2":"vd-skin");a.t=G();a.h.append(a.t,h);if(dk)a.p.style.stroke="color-mix(in srgb,var(--"+c+") 78%,var(--bg))";return a;}
  var A={n:arm(R.sl),f:arm(R.sl,1)},lap=R.lap?P("M-21-52L30-60Q46-60 47-46L44-32L-20-18Z",R.lap):null;
  hd.append(P("M-9 12L-9 26Q0 30 9 26L9 14Z","vd-skin2"),E(0,0,22,22.5,"vd-skin"),P("M-20-9A22 22.5 0 0 0 6 21.7Q-14 14-13-8Z","vd-skin2",null,0,.65),E(-13,4,5,5.5,"vd-skin2"));
  var eyes=G(E(4,-1,2.5,3.2,"vd-eye"),E(15,-1,2.4,3.2,"vd-eye")),mo=P("M6 9.5Q10.5 13.5 15 9.5","","vd-eye",2.2);
  hd.append(eyes,mo);(R.hair||[]).forEach(function(n){hd.append(n);});(R.face||[]).forEach(function(n){hd.append(n);});if(hat)hd.append(hat);
  up.append(G(R.back||[]),A.f.p,A.f.h,P(TORSO,R.top),G(R.over),P("M-25-112Q-25-131-8-132H-4Q-15-112-11-55L-22-57Z","bg",null,0,.2),hd,A.n.p,A.n.h);
  g.append(E(2,1,34,6.5,"vd-shadow"),lf,sf,ln,sn);if(lap)g.append(lap);g.append(up);
  q.g=g;q.hold=function(w,n){A[w].t.append(n);return q;};q.tool=function(w,v){op(A[w].t,v);};
  q.set=function(o){
    var x=q.x=o.x,y=q.y=o.y-(o.hop||0),d=q.d=(o.d==null?1:Math.abs(o.d)<.06?.06:o.d),sc=q.s,b=(o.bob||0)+(o.sit?17:0),L=o.lean||0,r=L*PI/180,cs=Math.cos(r),sn2=Math.sin(r);
    g.setAttribute("transform","translate("+x.toFixed(1)+" "+y.toFixed(1)+")scale("+(d*sc).toFixed(3)+" "+sc+")");
    up.setAttribute("transform","translate(0 "+b.toFixed(1)+")rotate("+L.toFixed(1)+" 0 -60)");
    if(lap){op(lap,o.sit?1:0);op(R.over[0],o.sit?0:1);op(R.over[1],o.sit?0:1);}
    if(o.sit){ln.setAttribute("d","M-6-46L34-50L32-9");lf.setAttribute("d","M2-48L42-52L42-9");tf(sn,32,0);tf(sf,42,-1);}
    else{var ph=o.walk,a=o.wa==null?1:o.wa,wk=ph!=null,x1=-12+(wk?Math.sin(ph)*17*a:0),y1=wk?-Math.max(0,Math.cos(ph))*9*a:0,x2=12-(wk?Math.sin(ph)*17*a:0),y2=wk?-Math.max(0,-Math.cos(ph))*9*a:0;if(o.tap)y2=-o.tap;
      var K=ik(-9,-62+b,x1,y1-6,29,29,-1),J=ik(9,-62+b,x2,y2-6,29,29,-1);
      ln.setAttribute("d","M-9 "+(-62+b).toFixed(1)+"L"+K[0].toFixed(1)+" "+K[1].toFixed(1)+"L"+x1.toFixed(1)+" "+(y1-7).toFixed(1));lf.setAttribute("d","M9 "+(-62+b).toFixed(1)+"L"+J[0].toFixed(1)+" "+J[1].toFixed(1)+"L"+x2.toFixed(1)+" "+(y2-7).toFixed(1));tf(sn,x1,y1);tf(sf,x2,y2);}
    function hand(w,sx,sy,loc,wd,ang){var hx,hy;if(wd){hx=(wd[0]-x)/(d*sc);hy=(wd[1]-y)/sc-b+60;var tx=hx*cs+hy*sn2,ty=-hx*sn2+hy*cs;hx=tx;hy=ty-60;}else{hx=loc[0];hy=loc[1];}
      var K=ik(sx,sy,hx,hy,36,35,hx<sx&&hy<sy?-1:1),a=A[w];a.p.setAttribute("d","M"+sx+" "+sy+"L"+K[0].toFixed(1)+" "+K[1].toFixed(1)+"L"+K[2].toFixed(1)+" "+K[3].toFixed(1));tf(a.h,K[2],K[3],ang||0);
      var gx=K[2],gy=K[3]+60,rx=gx*cs-gy*sn2,ry=gx*sn2+gy*cs-60+b;q["h"+w]=[x+rx*d*sc,y+ry*sc];}
    hand("n",-15,-118,o.n||[-24,-54],o.nw,o.na);hand("f",18,-118,o.f||[28,-56],o.fw,o.fa);
    var lk=o.look||[0,0];tf(hd,3+lk[0]*2,-157+lk[1]*2,o.tilt||0);tf(eyes,lk[0]*3,lk[1]*3,0,1,(q.bl||1));
    mo.setAttribute("d",o.sad?"M6 12.5Q10.5 8.5 15 12.5":o.joy?"M5 8Q10.5 17 16 8Z":"M6 9.5Q10.5 13.5 15 9.5");
    if(hat)tf(hat,0,-(o.hat||0)-drop,(o.hat||0)*.5+drop*.35);
    return q;};
  // mắt chớp theo nhịp riêng của từng người
  q.blink=function(amb,k){var z=(amb+k*1.7)%3.9;q.bl=z<.13?.12:1;return q;};
  return q;}

/* ---------- đồ nghề dùng chung ---------- */
var tool={
  pencil:function(){return G(P("M-6 0L22 0","","sun-ink",6),P("M22 0L31 0","","ink",4));},
  hammer:function(){return G(P("M-6 0L30 0","","ink-2",5.5),B(24,-13,13,26,3,"ink"));},
  trowel:function(){return G(P("M0 0L14 0","","sun-ink",6),P("M14-10L40 0L14 10Z","ink-2"));},
  roller:function(){return G(P("M0 0H22V-11H30","","ink-2",4.5),B(26,-26,13,32,5,"ink"));},
  spat:function(){return G(P("M0 0H26","","ink-2",5),B(24,-7,20,14,5,"ink"));},
  spoon:function(){return G(P("M0 0H26","","ink-2",5),E(33,0,10,7,"ink"));},
  baton:function(){return G(P("M0 0L46 0","","ink",3.5),E(-2,0,5,4,"sun"));},
  bow:function(){return G(P("M-4 0L74 0","","ink",2.6),P("M0 4L72 3","","ink-2",1.3));},
  board:function(){return G(B(-4,-26,36,46,4,"sky-lo"),B(0,-20,28,37,2,"ink"),P("M5-11H22M5-3H22M5 5H16","","ink-2",2.6),B(8,-29,12,7,2,"ink-2"));},
  mallet:function(){return G(P("M0 0H30","","ink-2",5),E(34,0,8,8,"sun-ink"));},
  salt:function(){return G(B(-6,2,14,20,4,"ink"),B(-6,18,14,6,2,"sky-lo"));}};
function note(c,two){return two?G(E(-9,1,6.5,4.8,c),E(12,-2,6.5,4.8,c),P("M-4-1V-27L17-31V-4","",c,3),P("M-4-27L17-31","",c,6.5)):G(E(0,0,7,5,c),P("M6-2V-29Q8-20 16-17","",c,3));}
function stream(n,seed){var r=CN.rng(seed),l=[],g=G();for(var i=0;i<n;i++){var q=note(["ink","sky","ink","sun-ink"][i%4],i%3===1);g.append(q);l.push({q:q,s:.75+r()*.45,w:r()*6});}
  return {g:g,draw:function(amb,a,b,h,on,sc,fan){l.forEach(function(e,i){var k=(amb*.3+i/n)%1,p=arc(a,[b[0]+(e.w-3)*(fan||0),b[1]],k,h);tf(e.q,p[0],p[1]+Math.sin(k*9+e.w)*7,Math.sin(k*8+e.w)*14,e.s*(sc||1));op(e.q,on*Math.min(1,Math.sin(k*PI)*2));});}};}
function flame(){var a=P("M-15 0Q-19-13-7-22Q-6-14-1-14Q1-26 9-33Q9-20 15-13Q19-5 14 0Z","sun"),b=P("M-7 0Q-9-7-1-14Q0-8 4-8Q9-4 6 0Z","sun-ink"),g=G(a,b);
  return {g:g,draw:function(amb,on,x,y,s){var f=1+.12*Math.sin(amb*13+x)+.07*Math.sin(amb*21);tf(g,x,y,0,s*on*(1+.05*Math.sin(amb*17)),s*on*f);op(g,on*3);}};}
function pan(){return G(P("M-30-4L-84-13","","line",8),P("M-34-7H34L28 9Q26 13 20 13H-20Q-26 13-28 9Z","sky-lo"),P("M-34-7H34","","sky",4));}
function pot(){return G(P("M-32-28H32V6Q32 13 24 13H-24Q-32 13-32 6Z","sky-lo"),P("M-34-28H34","","sky",5),P("M-32-14H-40M32-14H40","","sky",5));}
function steam(){var l=[0,1,2].map(function(i){return P("M0 0Q-7-9 0-18Q7-27 0-36","","ink",3.4);}),g=G(l);
  return {g:g,draw:function(amb,x,y,on,s){tf(g,x,y,0,s||1);l.forEach(function(n,i){var k=(amb*.5+i/3)%1;tf(n,(i-1)*13,-k*14);op(n,on*.6*Math.sin(k*PI));});}};}
function badge(c){return G(E(0,0,17,17,c||"sky"),c==="sun"?G(P("M0-8V2","","ink",5),E(0,8,2.8,2.8,"ink")):P("M-8 0L-2 6L8-6","",c?"ink":"on-sky",4.5));}
function sparks(n){var l=[];for(var i=0;i<n;i++)l.push(P("M0-7L2-2L7 0L2 2L0 7L-2 2L-7 0L-2-2Z",i%3===2?"sun-ink":"ink"));var g=G(l);
  return {g:g,draw:function(k,x,y,r){l.forEach(function(q,i){var a=i/n*TAU+.4,e=ease.out(k);tf(q,x+Math.cos(a)*r*e,y+Math.sin(a)*r*e*.8,k*90,1.3*(1-k*.5));op(q,k>0&&k<1?(1-k)*1.6:0);});}};}

/* ngôi nhà: mười khối gạch và một mái, dùng cho cả ba cách làm */
var BW=56,BH=30,SLOT=[[0,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2],[0,3],[1,3],[2,3]];
function house(X,Y,s,ghost){
  var g=G(),lamp=E(84,-50,120,95,"url(#vd-lamp)"),door=G(P("M61 0V-54Q61-60 67-60H101Q107-60 107-54V0Z","sky-lo"),E(99,-28,2.8,2.8,"ink"));
  var gh=ghost?P(SLOT.map(function(c){return "M"+(c[0]*BW+2)+" "+(-c[1]*BH-2)+"h52v-26h-52z";}).join("")+"M-17-122L84-198L185-122Z","",'sky',1.6,.75):null;if(gh)gh.setAttribute("stroke-dasharray","5 6");
  var bl=SLOT.map(function(c,i){var w=c[1]===2&&c[0]!==1,n=G(B(-27,-14,54,28,4,"ink"),B(-27,5,54,9,4,"ink-2",.75),w?B(-15,-10,30,19,2.5,"sky-lo"):null);if(w){n._w=B(-15,-10,30,19,2.5,"vd-lit");n.append(n._w,P("M0-10V9","","ink",2.5));}return n;});
  var roof=G(P("M-17 0L84-76L185 0Z","sun"),P("M84-76L185 0H150Z","bg",null,0,.16),P("M10-21H158M36-41H132M60-59H108","","sun-ink",2.6,.7),P("M-17 0H185","","sun-ink",6));
  if(gh)g.append(gh);g.append(lamp,door);bl.forEach(function(n){g.append(n);});g.append(roof);tf(g,X,Y,0,s);
  var h={g:g,slot:function(i){var c=SLOT[i];return [X+s*(c[0]*BW+28),Y-s*(c[1]*BH+15)];},top:[X+s*84,Y-s*160],
    put:function(i,w,r,z){var c=SLOT[i];if(w)tf(bl[i],(w[0]-X)/s,(w[1]-Y)/s,r||0,z||1);else tf(bl[i],c[0]*BW+28,-c[1]*BH-15,r||0,z||1);op(bl[i],z===0?0:1);},
    /* n: số khối đã nằm đúng chỗ; rf: mái (0 tới 1); lit: đèn */
    set:function(n,rf,lit,skip){for(var i=0;i<10;i++)if(i!==skip)h.put(i,null,0,i<n?1:0);tf(roof,0,-121-(1-rf)*90/s,(1-rf)*-7,1);op(roof,rf*2);if(gh)op(gh,1-k01(rf,.8,1));op(door,k01(n,3,4.5));op(lamp,lit*.9);bl.forEach(function(b){if(b._w)op(b._w,lit);});}};
  return h;}
/* đàn vĩ cầm: gắn theo người, dây nằm ở (36,-131) */
function violin(p){var v=G(P("M0 0C0-13 11-13 15-9C18-6 20-6 23-9C27-13 40-12 40 0C40 12 27 13 23 9C20 6 18 6 15 9C11 13 0 13 0 0Z","sun"),P("M36 0L68 0","","vd-hair",5.5),P("M12 0L66 0","","ink",1.4),E(70,0,4,4,"sun-ink"));
  tf(v,14,-133,-7);p.g.lastChild.insertBefore(v,p.g.lastChild.lastChild.previousSibling);p.hold("n",tool.bow());
  // k: vị trí vĩ từ -1 tới 1; on=0 thì hạ vĩ xuống
  return function(o,k,on){var r=26+16*k,x=38-.52*r,y=-134+.85*r;o.n=[lerp(-20,x,on),lerp(-60,y,on)];o.na=lerp(-100,-58,on);o.f=[lerp(60,66,on),lerp(-126,-137,on)];o.tilt=5;return o;};}

/* ---------- phông sau của từng thế giới ---------- */
function backdrop(w){
  if(w===0){var z="M634 418V64M662 418V64",i;for(i=0;i<8;i++)z+="M634 "+(418-i*44)+"L662 "+(374-i*44);
    return G(P("M40 420V330H96V286H150V420ZM196 420V306H262V420ZM560 420V316H612V420ZM676 420V286H724V420Z","panel"),P("M56 346h10M76 346h10M56 368h10M76 368h10M112 304h10M130 304h10M112 326h10M130 326h10M212 324h12M236 324h12M212 348h12M236 348h12M690 304h10M690 326h10","","panel-2",7),
      P(z,"","panel-2",4),P("M250 60H722M250 60L648 28L722 60M648 28V64M300 60L330 47L360 60L400 42L440 60L490 36L540 60L590 32L620 60","","panel-2",4),B(696,58,30,26,3,"panel-2"),P("M318 62V118","","panel-2",3),P("M310 118H326V126Q326 136 317 136","","panel-2",4));}
  if(w===1)return G(P("M96 44H664","","panel-2",7),P("M150 48V92M150 92a18 14 0 1 0 1 0M222 48V84M212 84H232V128H212ZM300 48V66M300 66a30 30 0 1 0 1 0M392 48V88M380 88Q376 122 392 130Q408 122 404 88M392 88V128M474 48V74M448 74H500V108Q500 116 490 116H458Q448 116 448 108ZM556 48V96M556 96a14 18 0 1 0 1 0M622 48V80M608 80H636L632 122H612Z","","panel-2",5),
      P("M60 420V350H120V420M640 420V350H700V420","panel"));
  return G(P("M20 0H740V52Q704 86 668 52Q632 86 596 52Q560 86 524 52Q488 86 452 52Q416 86 380 52Q344 86 308 52Q272 86 236 52Q200 86 164 52Q128 86 92 52Q56 86 20 52Z","panel"),P("M20 40Q64 220 26 418H86Q100 200 92 52ZM740 40Q696 220 734 418H674Q660 200 668 52Z","panel"),
      P("M44 72Q70 230 48 414M68 74Q86 230 68 414M716 72Q690 230 712 414M692 74Q674 230 692 414M56 14V60M128 14V60M200 14V60M272 14V60M344 14V60M416 14V60M488 14V60M560 14V60M632 14V60M704 14V60","","panel-2",3));}

/* ================= NĂM CẢNH CON ================= */
var FY=418; // mặt sàn
function idle(amb,k){return {bob:Math.sin(amb*2+k)*1.3};}
function mix(a,b){for(var k in b)a[k]=b[k];return a;}
var SC={};

/* 1. một người làm trọn */
var ST=.78;
SC.solo=function(w){
  var g=G(),p=person(["tho","bep","sy"][w]),sp=sparks(9),X=300,done=9.2,o={g:g,dur:13.2,still:11.4,lights:function(){return [.55,430,0,0,1.35];}};
  o.say=[["Một kỹ sư, một ngôi nhà","Một đầu bếp, một món","Một nghệ sĩ, một cây đàn"][w],0,["Tự xây từng viên","Tự xào, tự nêm","Tự chơi từng nốt"][w],1,["Tự lợp mái","Tự bày ra đĩa","Tới nốt cuối cùng"][w],7.8,["Xong nhà, vẫn một người","Xong món, vẫn một người","Hết bản nhạc, vẫn một người"][w],done];
  if(w===0){
    var h=house(434,FY-4,1),pile=G([[0,0],[50,0],[25,-26]].map(function(c){return G(B(168+c[0],FY-32+c[1],47,24,4,"ink"),B(168+c[0],FY-16+c[1],47,8,3,"ink-2",.75));}));g.append(pile,h.g,p.g,sp.g);
    o.draw=function(t,amb){var i=Math.floor(t/ST),f=t/ST-i,on=i<10,d=on?lerp(-1,1,io(f,.28,.42))*(1-2*io(f,.92,1)*(i<9?1:0)):1,rf=io(t,7.9,8.7),fin=k01(t,done,done+.5);if(!on)d=1;
      var a=idle(amb,0),s=[X-52,FY-58],u=[X+58,FY-134];a.x=X;a.y=FY;a.d=d;p.blink(amb,1);
      if(on){var r=io(f,.12,.45),b=arc(s,u,r,10);a.nw=a.fw=null;a.lean=lerp(16,-4,r)*(f<.9?1:0);a.nw=[b[0]-8*d,b[1]+6];a.fw=[b[0]+12*d,b[1]+8];a.hop=Math.sin(k01(f,.42,.7)*PI)*12;a.look=[1,-r];
        h.set(i,0,0,i);h.put(i,f<.5?b:arc(u,h.slot(i),ease.inOut(k01(f,.5,.92)),46),f<.5?0:360*k01(f,.5,.92)*(i%2?1:0),f<.04?.01:lerp(.8,1,k01(f,0,.2)));
        if(f>.5){a.nw=[X+34,FY-150+f*30];a.fw=[X+62,FY-140+f*30];}}
      else{h.set(10,rf,fin);a.f=[46,-196+rf*22];a.n=[20,-186+rf*22];a.look=[1,-1.2];a.lean=-5;if(fin>0){a.joy=1;a.hop=Math.abs(Math.sin(k01(t,done,done+1)*TAU))*16;a.f=[44,-184];a.n=[-44,-184];}}
      p.set(a);sp.draw(k01(t,done,done+1),518,FY-120,150);};}
  else if(w===1){
    var fl=flame(),pn=pan(),st=steam(),food=[0,1,2,3,4,5].map(function(i){return [E(0,0,7,7,"sun"),B(-7,-5,14,10,3,"ink"),P("M-8 5L0-8L8 5Z","sky")][i%3];});
    var dish=G(E(0,0,52,11,"ink"),E(0,-3,38,6.5,"ink-2"));tf(dish,628,340);
    g.append(P("M584 350H672V418H584Z","sky-lo"),P("M576 350H680","","sky",7),dish,B(416,330,150,88,8,"sky-lo"),B(416,330,150,12,5,"sky"),B(436,356,110,46,6,"panel"),E(452,349,4,4,"ink"),E(470,349,4,4,"ink"),B(462,316,58,14,3,"line"),fl.g,p.g,pn);food.forEach(function(n){g.append(n);});g.append(st.g,sp.g);p.hold("f",tool.spat());
    o.draw=function(t,amb){var f=(t/1.3)%1,on=t<7.8,T=on?Math.sin(k01(f,.1,.5)*PI):0,a=idle(amb,0),px=490,py=304-T*16,tl=-T*13,sv2=io(t,7.9,8.8),fin=k01(t,done,done+.5);p.blink(amb,1);
      fl.draw(amb,on?1:1-k01(t,8.6,9),490,318,1.15);
      a.x=X+24;a.y=FY;a.look=[1,T?-1:.4];a.lean=5-T*7;var pr=-sv2*32*(1-fin);tf(pn,px+sv2*34*(1-fin),py-sv2*46*(1-fin),tl+pr*-1);
      a.nw=[px-74+sv2*34*(1-fin),py-10-sv2*46*(1-fin)-T*-10];a.fw=on?[px-66+Math.sin(amb*6)*10,py-58+Math.cos(amb*6)*6]:null;a.f=[40,-150];a.fa=on?40:-60;
      if(fin>0){a.joy=1;a.f=[46,-182];a.hop=Math.abs(Math.sin(k01(t,done,done+1)*TAU))*10;a.nw=[px-74,py-10+a.hop*.2];}
      p.set(a);
      food.forEach(function(n,i){var e=i-2.5,h=T*(74+(i*37%5)*9),bx=px+e*9,by=py-10-h,r=T*220*(i%2?1:-1);if(sv2>0){var q=arc([px+e*9,py-10],[628+e*11,330-(i%2)*6],ease.inOut(k01(t,8+i*.07,8.6+i*.07)),70);bx=q[0];by=q[1];}tf(n,bx,by,r);});
      st.draw(amb,fin>0?628:490,fin>0?322:286,fin>0?1:.5*(on?1:0));sp.draw(k01(t,done,done+1),628,316,92);};}
  else{
    var no=stream(9,4),keys=[];for(var i=0;i<8;i++)keys.push(P("M"+(372+i*8)+" 309v7","","line",2));
    g.append(P("M250 372H318M262 372V416M306 372V416","","line",8),
      P("M452 300L486 158Q596 132 672 214Q694 250 670 300Z","sky-lo"),P("M474 292L500 176Q590 156 650 222Q668 252 654 292Z","line"),P("M640 300L598 196","","ink-2",4),
      P("M440 350V416M560 356V416M648 350V416","","line",9),P("M356 300H674Q692 326 666 350H400Q392 326 356 326Z","sky"),P("M400 350Q392 326 356 326H686Q684 340 666 350Z","sky-lo"),B(364,305,72,12,2,"ink"),keys,P("M436 300V282L462 268V300Z","line"),no.g,p.g,sp.g);
    o.draw=function(t,amb){var fin=k01(t,done,done+.5),on=1-k01(t,8.9,done),a=idle(amb,0);p.blink(amb,1);a.x=X-16;a.y=FY;a.sit=1;a.lean=8+Math.sin(amb*1.7)*4*on;a.tilt=Math.sin(amb*1.7)*6*on;a.look=[.6,.8*on];
      a.nw=[378+Math.sin(amb*3.1)*10,302-Math.abs(Math.sin(amb*7))*11*on];a.fw=[408+Math.cos(amb*2.3)*14,300-Math.abs(Math.cos(amb*7))*11*on];if(fin>0){a.joy=1;a.lean=-6;a.nw=null;a.n=[-34,-172];a.fw=null;a.f=[42,-176];}
      p.set(a);no.draw(amb,[556,236],[520,70],20,Math.max(on,.6*fin),1.25,62);sp.draw(k01(t,done,done+1),560,190,150);};}
  return o;};

/* 2. hai người thay phiên, một vật chuyền qua chuyền lại */
SC.orch=function(w){
  var g=G(),A=person(["kts","bep","truong"][w]),D=person(["tho","phu","sy"][w]),sp=sparks(9),bad=badge("sun"),ok=badge(),done=w===1?8.4:10.4,o={g:g,dur:13.6,still:5.95};
  o.lights=function(t){if(!CN.moving)return [.75,170,.75,560];var a=Math.max(win(t,-1,3,.5),win(t,6,8.4,.5)),b=Math.max(win(t,2.7,6.2,.5),win(t,8,10.6,.5));if(t>done)a=b=.8;return [a,170,b,560];};
  o.say=[["Kiến trúc sư vẽ","Bếp trưởng viết công thức","Nhạc trưởng ra hiệu"][w],0,["Thợ xây làm theo","Phụ bếp nấu","Nghệ sĩ chính chơi"][w],2.3,["Vướng rồi, trả bản vẽ về","Bưng về cho bếp trưởng nếm","Nhìn lại nhạc trưởng"][w],5.3,["Kiến trúc sư sửa bản vẽ","Bếp trưởng nêm lại","Nhạc trưởng chỉnh nhịp"][w],6.5,["Thợ xây làm tiếp","Bếp trưởng chốt món","Nghệ sĩ chơi tiếp"][w],w===1?8.2:8.6,["Xong nhà","Bếp trưởng chốt món","Xong bản nhạc"][w],done];
    function where(t){/* vật chuyền: 0 ở bên trái, 1 ở bên phải */return io(t,2.2,3)-io(t,5.6,6.4)+(w===1?0:io(t,7.8,8.6));}
  var way=P(w===1?"M262 282Q354 190 446 282":w===0?"M286 262Q384 60 482 262":"M246 222Q360 96 478 236","","sky",2.4);way.setAttribute("stroke-dasharray","2 10");g.append(way);
  o.way=function(k){op(way,.4+.5*(k>.01&&k<.99?1:0));};
  if(w===0){
    var h=house(552,FY-4,.88),pl=G(B(-58,-37,116,74,4,"sky-lo")),dr=P("M-34 24V-4L-10-22L14-4V24ZM-16 24V6H-4V24M24-20H44M24-8H44M24 4H38","","ink",3),fix=P("M22 18L44 18","","sun-ink",5),roll=G(B(-32,-8,64,16,8,"sky-lo"),E(-32,0,4.5,8,"sky"),B(-7,-9,12,18,2,"ink"));pl.append(dr,fix);
    var bd=G(B(-74,-48,148,98,6,"sky-lo"),B(-74,-48,148,98,6,"bg",.35),B(-78,46,156,9,4,"sky"));tf(bd,274,302,-18);
    g.append(P("M250 330L222 416M300 320L336 416M238 372H318","","line",8),bd,h.g,A.g,pl,D.g,roll,bad,sp.g);A.hold("f",tool.pencil());
    o.draw=function(t,amb){var k=where(t),mv=k>0&&k<1;o.way(k);var dk=io(t,.3,2.1),fk=io(t,6.6,7.7),fin=k01(t,done,done+.5),a=idle(amb,0),b=idle(amb,2);A.blink(amb,1);D.blink(amb,2);
      tf(pl,274,300,-18);dash(dr,dk);dash(fix,fk);op(pl,k>.02?0:1);
      var work=(t<2.2||(t>6.4&&t<7.8));a.x=156;a.y=FY;a.look=[1,work?.7:-.1];a.lean=work?8:0;a.fw=work?[266+Math.sin(amb*5)*24,296-Math.sin(amb*5)*8]:null;a.fa=70;a.f=[44,-96];if(work)a.nw=[226,322];
      if(mv){var q=arc([274,292],[494,300],k,130);tf(roll,q[0],q[1],k*360*(t>5.6&&t<6.5?-1:1));}else if(k>=1)tf(roll,D.hf?D.hf[0]:494,D.hf?D.hf[1]-4:300,-62);op(roll,k>.02&&t<done?1:0);
      if(fin){a.joy=1;a.f=[44,-184];a.fa=-40;}
      A.set(a);
      // thợ: đợt một 5 khối, khối thứ sáu bị lệch; đợt hai đặt nốt rồi lợp mái
      var n=t<8.5?clamp((t-3)/.42,0,6):5+clamp((t-8.5)/.28,0,5),i=Math.min(9,Math.floor(n)),f=n-i,rf=io(t,9.9,10.4),busy=(t>3&&t<5.5)||(t>=8.5&&t<9.9);
      b.x=500;b.y=FY;b.look=[1,busy?.2:-.3];b.f=[30,-104];if(busy){b.nw=[548+f*10,FY-70-SLOT[i][1]*18];b.lean=6;}else if(t<3)b.n=[-22,-60];
      h.set(n>=10?10:i,rf,fin,-1);var bent=t>=5.3&&t<8.5;if(n<10&&f>0&&!bent)h.put(i,arc([540,FY-120],h.slot(i),ease.inOut(f),24),0,1);if(bent||(i===5&&t<5.6&&t>5.05)){var s5=h.slot(5);h.put(5,[s5[0]+6,s5[1]-5],-15,1);}
      var e=win(t,5.2,6.4,.2);tf(bad,626,FY-168,Math.sin(amb*14)*7*e,Math.max(.01,pop(t,5.2)*(1-k01(t,6.3,6.6))*1.15));op(bad,e*4);if(e>0){b.sad=1;b.n=[-26,-150];b.look=[.4,-1];}
      if(fin){b.joy=1;b.hop=Math.abs(Math.sin(k01(t,done,done+1)*TAU))*14;b.f=[44,-184];b.n=[-44,-184];}D.set(b);sp.draw(k01(t,done,done+1),626,FY-110,130);};}
  else if(w===1){
    var fl=flame(),pn=pan(),st=steam(),card=G(B(-18,-24,36,48,4,"ink"),P("M-10-13H10M-10-4H10M-10 5H4","","sky-lo",3.4)),bowl=G(P("M-32-12H32Q30 14 10 16H-10Q-30 14-32-12Z","ink"),P("M-32-12Q0-22 32-12Q0-3-32-12Z","sun-ink"),E(-9,-13,4,2.6,"sun"),E(9,-14,4,2.6,"ink"),P("M-26-2Q-20 9-10 12","","ink-2",3)),salt=[0,1,2,3,4,5].map(function(){return E(0,0,2.4,2.4,"ink");}),food=[E(0,0,6.5,6.5,"sun"),B(-6,-5,12,10,3,"ink"),P("M-7 5L0-7L7 5Z","sky"),E(0,0,6,6,"ink")];
    g.append(A.g,D.g,fl.g,pn);food.forEach(function(n){g.append(n);});
    g.append(P("M96 336H664V418H96Z","sky-lo"),P("M96 336H664V418H96Z","bg",null,0,.18),P("M196 350V408M330 350V408M464 350V408M598 350V408","","line",3),P("M84 332H676","","sky",11),B(552,318,72,12,3,"line"),card,bowl,st.g);salt.forEach(function(n){g.append(n);});g.append(ok,sp.g);A.hold("f",tool.salt());
    o.draw=function(t,amb){var k=where(t);o.way(k);var fin=k01(t,done,done+.4),a=idle(amb,0),b=idle(amb,2),wr=t<2.2,cook=win(t,3,5.5,.3),T=cook*Math.max(0,Math.sin(((t-3)%1.15)/1.15*PI*1.6)),se=win(t,6.9,8.2,.25);A.blink(amb,1);D.blink(amb,2);
      a.x=190;a.y=FY-20;a.look=[1,.5];a.lean=wr?5:0;A.tool("f",se);
      var cp=t<3.1?arc([252,300],[446,298],io(t,2.2,3),90):[446,298];tf(card,cp[0],cp[1],t>2.2&&t<3?io(t,2.2,3)*360:-4);op(card,t<5.6?1:0);
      if(wr)a.fw=[250+Math.sin(amb*7)*9,298+Math.sin(amb*3)*8];if(se>0){a.fw=[262+Math.sin(amb*15)*5,258];a.fa=Math.sin(amb*15)*16;a.look=[1,.8];}
      if(t>6.3&&t<6.95){a.nw=[238,300];a.look=[1,.6];}
      salt.forEach(function(n,i){var z=(amb*2.2+i/6)%1;tf(n,262+(i%3-1)*7,284+z*34);op(n,se*(1-z*.4));});
      if(fin){a.joy=1;a.f=[46,-184];a.n=[-10,-66];}A.set(a);
      var bk=io(t,5.5,6.4),bx=lerp(566,262,bk),bs=pop(t,5.2);tf(bowl,bx,316-Math.sin(bk*PI)*6,Math.sin(bk*PI)*-6,Math.max(.01,bs));op(bowl,bs*3);st.draw(amb,bx,298,bs*.9*(bk<1&&bk>0?.4:1));
      fl.draw(amb,Math.max(cook,win(t,2.6,5.6,.3)),588,322,1.05);tf(pn,588,298-T*18,-T*14);b.x=474;b.y=FY-20;b.look=[1,T?-.8:.3];b.nw=[516,288-T*4];b.lean=4;if(t>5.6){b.look=[-.9,0];b.lean=0;}
      food.forEach(function(n,i){var e=i-1.5;tf(n,588+e*13,287-T*(66+i%2*22)-T*18,T*200);op(n,win(t,2.9,5.3,.2));});
      if(fin){b.joy=1;b.f=[44,-172];b.hop=Math.abs(Math.sin(k01(t,done,done+1)*TAU))*8;}D.set(b);
      tf(ok,262,238,0,Math.max(.01,pop(t,done)*1.25));op(ok,fin*4);sp.draw(k01(t,done,done+1),262,290,100);};}
  else{
    var s1=stream(8,7),beam=[0,1,2].map(function(){return P("","","ink",3.5);}),orb=G(E(0,0,24,24,"url(#vd-orb)"),note("ink",1)),play=violin(D);
    g.append(P("M104 400H236V418H104Z","sky-lo"),P("M98 398H242","","sky",7));beam.forEach(function(n){g.append(n);});g.append(A.g,D.g,s1.g,orb,sp.g);A.hold("f",tool.baton());
    o.draw=function(t,amb){var k=where(t);o.way(k);var fin=k01(t,done,done+.4),a=idle(amb,0),b=idle(amb,2),c=Math.max(1-k01(t,2.6,3),win(t,6.2,8.4,.3)),pl2=Math.max(win(t,2.9,5.7,.3),win(t,8.5,10.4,.3)),W=amb*3.4;A.blink(amb,1);D.blink(amb,2);
      a.x=170;a.y=396;a.look=[1,0];a.f=[lerp(42,54+Math.cos(W)*12,c),lerp(-104,-152+Math.sin(W*2)*17,c)];a.fa=lerp(20,-34+Math.sin(W*2)*26,c);a.n=[lerp(-26,-34+Math.cos(W+1)*8,c),lerp(-60,-140+Math.sin(W*2+1)*14,c)];
      if(fin){a.joy=1;a.f=[30,-70];a.fa=60;a.n=[-34,-90];a.lean=22*Math.sin(k01(t,done,done+1.6)*PI);}A.set(a);
      beam.forEach(function(n,i){var z=(amb*.9+i/3)%1,x=250+z*150;n.setAttribute("d","M"+x.toFixed(1)+" "+(262-34*z-14).toFixed(1)+"Q"+(x+16+z*14).toFixed(1)+" 262 "+x.toFixed(1)+" "+(262+34*z+14).toFixed(1));op(n,c*Math.sin(z*PI)*.7);});
      b.x=560;b.y=FY;b.d=-1;b.look=[1,-.2];b=play(b,Math.sin(amb*4.2),Math.max(pl2,.15));b.bob+=Math.sin(amb*4.2)*1.5*pl2;if(fin){b.joy=1;b.lean=18*Math.sin(k01(t,done+.2,done+1.8)*PI);}D.set(b);
      s1.draw(amb,[520,262],[380,90],50,pl2,1.1);
      var q=arc([236,232],[486,250],k,70);tf(orb,q[0],q[1],Math.sin(amb*3)*8,1.15);op(orb,k>.01&&k<.99?1:0);sp.draw(k01(t,done,done+1),370,190,180);};}
  return o;};

/* 3. tờ giấy lớn chờ người có quyền gật đầu */
SC.plan=function(w){
  var g=G(),me=person("ban"),D=person(["tho","bep","truong"][w]),sh=G(),sp=sparks(9),ok=badge(),paper=w===0?"sky-lo":"ink",ik2=w===0?"ink":"line",lines=[],o={g:g,wait:2.7,dur:1e9,still:3.2,hold:1};
  o.lights=function(t,u){return [.7,380,u==null?0:k01(u,1.4,1.9)*.7,586,1.15];};
  o.say=[["Kiến trúc sư đang vẽ","Bếp đang viết thực đơn","Đang chép bản nhạc"][w],0,["Chờ chủ nhà ký. Bạn thử bấm Proceed","Chờ khách chọn. Bạn thử bấm Proceed","Chờ người duyệt. Bạn thử bấm Proceed"][w],2.7];
  o.said=["Đã ký, thợ bắt đầu xây","Đã chọn, bếp nổi lửa","Đã duyệt, nhạc trưởng bắt nhịp"][w];
  var R0=[250,86,262,268];sh.append(P("M300 350L262 418M462 350L500 418M380 350V410","","line",8),B(R0[0]+7,R0[1]+8,R0[2],R0[3],8,"vd-shadow"),B(R0[0],R0[1],R0[2],R0[3],7,paper),B(340,76,82,18,6,w===0?"ink":"sky-lo"));
  function ln(d,wd,c){var n=P(d,"",c||ik2,wd||3.4);lines.push(n);sh.append(n);}
  if(w===0){var gr="",i;for(i=1;i<9;i++)gr+="M250 "+(86+i*29.8)+"H512";for(i=1;i<9;i++)gr+="M"+(250+i*29.1)+" 86V354";sh.append(P(gr,"","sky",1,.35));
    ln("M296 268V184L372 128L448 184V268Z",4.5);ln("M282 194L372 128L462 194",4.5);ln("M354 268V222H390V268",4);ln("M312 200H338V224H312ZM406 200H432V224H406Z",4);ln("M296 284H448M296 278V290M448 278V290",2.6);ln("M476 184V268M470 184H482M470 268H482",2.6);}
  else if(w===1){[0,1,2].forEach(function(i){var y=138+i*46;ln("M282 "+y+"H330Q328 "+(y+17)+" 306 "+(y+17)+"Q284 "+(y+17)+" 282 "+y,4);ln(["M294 "+(y-7)+"q-4-6 0-12M306 "+(y-7)+"q-4-6 0-12M318 "+(y-7)+"q-4-6 0-12","M290 "+(y-4)+"Q306 "+(y-20)+" 322 "+(y-4),"M292 "+(y-5)+"l7-9 7 9 7-9 7 9"][i],3.4,i===1?"sun":"sky-lo");ln("M350 "+(y-4)+"H"+(462-i*16)+"M350 "+(y+10)+"H"+(420+i*8),4,"ink-2");});}
  else{[0,1,2].forEach(function(r){var y=126+r*52,d="";for(var i=0;i<4;i++)d+="M274 "+(y+i*8)+"H488";ln(d,1.6,"ink-2");ln("M284 "+(y+26)+"q10-14 0-22q-8 8 0 14q10-2 6-12",2.6);var m="";[0,1,2,3,4].forEach(function(j){var x=314+j*36+r*4,yy=y+[14,6,18,2,10][(j+r*2)%5];m+="M"+x+" "+yy+"h1M"+(x+5)+" "+yy+"v-20";});ln(m,5.5);});}
  var slot=sv("rect",{x:352,y:304,width:138,height:38,rx:6,fill:"none",stroke:"var(--sun)","stroke-width":4,"stroke-dasharray":"9 7"}),sg=P("M366 328q8-18 13-6t8 2t9-4t8 4t10-8t9 8t12-6t20-2","",w===0?"ink":"sky-lo",4.5);
  if(w===0)slot.setAttribute("stroke","var(--sun-ink)");sh.append(slot,sg);var dots=[0,1,2].map(function(i){return E(610+i*17,186,5.5,5.5,"ink");}),bub=G(B(588,166,78,40,20,"line"),E(606,214,6,6,"line"),dots);tf(bub,w===1?14:0,[-8,-46,-10][w]);
  var fx=w===0?G(B(690,FY-28,44,22,4,"ink"),B(666,FY-28,22,22,4,"ink-2"),B(676,FY-52,44,22,4,"ink")):null,fl=w===1?flame():null,no=w===2?stream(7,3):null,pn=w===1?pan():null;
  g.append(sh,fx||G(),w===1?G(B(668,330,72,88,6,"sky-lo"),B(668,330,72,10,4,"sky"),B(680,318,48,12,3,"line")):G());if(fl)g.append(fl.g);if(pn)g.append(pn);g.append(D.g,bub,me.g,ok);if(no)g.append(no.g);g.append(sp.g);
  me.hold("f",tool.pencil());if(w===0)D.hold("f",tool.trowel());if(w===2)D.hold("f",tool.baton());
  o.draw=function(t,amb,u){var U=u==null?-1:u,dk=k01(t,.1,2.5),go=k01(U,1.4,1.8),a=idle(amb,0),b=idle(amb,2),n=lines.length;me.blink(amb,1);D.blink(amb,2.4);
    lines.forEach(function(l,i){dash(l,ease.inOut(clamp(dk*n*1.15-i*.95,0,1)));});
    slot.style.opacity=U<0?(t>2.6?.55+.45*Math.sin(amb*4.5):.35):1-k01(U,1,1.4);dash(sg,k01(U,.55,1.25));
    // bạn: đang ngẫm nghĩ, bấm duyệt thì bước tới ký
    var st=io(U,0,.5)*(1-io(U,1.4,1.9)),sx=lerp(372,470,k01(U,.55,1.25));a.x=150+st*146;a.y=FY;a.walk=(U>0&&U<.5)||(U>1.4&&U<1.9)?U*14:null;a.look=[1,-.5];
    if(U>.35&&U<1.45){a.fw=[sx-26,312];a.fa=22;a.look=[1,-.1];}else{a.n=[17,-134];a.f=[24,-92];a.fa=-50;a.tilt=Math.sin(amb*.9)*4;}if(go){a.joy=1;a.n=[-22,-58];a.f=[38,-150];a.fa=-70;}me.set(a);
    tf(ok,494,322,0,Math.max(.01,pop(U,1.25)*1.4));op(ok,k01(U,1.2,1.35));
    // người chờ việc: nhịp chân, ngó đồng hồ; được duyệt thì bật dậy làm
    b.x=626;b.y=FY;b.d=go?1:-1;b.hop=Math.sin(k01(U,1.45,1.95)*PI)*26;b.hat=Math.sin(k01(U,1.5,2.1)*PI)*18;
    if(!go){b.tap=t>2.6?Math.max(0,Math.sin(amb*7))*7:0;b.look=[1,-.4];b.n=[-32,-66];b.f=w===2?[38,-92]:[30,-62];b.fa=w===2?-52:70;}
    else{b.joy=U<2.8?1:0;b.look=[1,0];if(w===0){var z=Math.sin(amb*6);b.fw=[678+z*10,FY-92+z*8];b.fa=30+z*20;}else if(w===1){b.nw=[660,302];b.n=null;}else{b.d=-1;b.f=[54+Math.cos(amb*3.4)*12,-152+Math.sin(amb*6.8)*17];b.fa=-34+Math.sin(amb*6.8)*26;b.n=[-34,-140];}}
    D.set(b);op(bub,U<0?k01(t,2.7,3):1-k01(U,.9,1.2));dots.forEach(function(d,i){d.style.opacity=.35+.65*Math.max(0,Math.sin(amb*4-i*.9));});
    if(fl)fl.draw(amb,go,704,320,1);if(pn){var T=go*Math.max(0,Math.sin(amb*4.6));tf(pn,704,302-T*10,-T*9,.72);}
    if(no)no.draw(amb,[430,190],[590,40],50,go,1);sp.draw(k01(U,1.3,2.2),494,322,90);};
  return o;};

/* 4. làm tới khi đủ, mặt trời mặt trăng thay nhau đi qua */
SC.goal=function(w){
  var g=G(),p=person(["tho","bep","sy"][w]),sp=sparks(12),end=9.4,X=156,o={g:g,dur:14,still:12};
  var sun=G(E(0,0,40,40,"url(#vd-warm)"),E(0,0,17,17,"sun"),P([0,1,2,3,4,5,6,7].map(function(i){var a=i*PI/4;return "M"+(Math.cos(a)*24).toFixed(1)+" "+(Math.sin(a)*24).toFixed(1)+"L"+(Math.cos(a)*32).toFixed(1)+" "+(Math.sin(a)*32).toFixed(1);}).join(""),"","sun",5)),moon=G(E(0,0,40,40,"url(#vd-orb)"),P("M6-20A21 21 0 1 0 19 12A17 17 0 1 1 6-20Z","ink")),orbit=P("M101 240A345 356 0 0 1 699 240","","line",2);orbit.setAttribute("stroke-dasharray","2 11");
  g.append(orbit,sun,moon);
  o.lights=function(){return [.45,470,0,0,1.75];};
  o.say=[["Chưa xong thì chưa nghỉ","Chưa đủ mâm thì chưa nghỉ","Chưa hết bài thì chưa nghỉ"][w],0,["Trời tối vẫn xây tiếp","Trời tối vẫn nấu tiếp","Trời tối vẫn chơi tiếp"][w],2.7,["Còn thiếu thì làm tiếp","Còn món thì nấu tiếp","Còn nốt thì chơi tiếp"][w],5.6,["Đủ mái, đủ cửa, giờ mới dừng","Đủ sáu món, giờ mới dừng","Hết bản nhạc, giờ mới dừng"][w],end];
  function sky(t){var q=Math.min(t,end+1.1)/2.55;[[sun,0],[moon,1]].forEach(function(e){var k=((q+e[1]+.35)%2),a=PI*(1-k);if(k>1){op(e[0],0);return;}tf(e[0],400-Math.cos(a)*-345,418-Math.sin(a)*356,k*80*(e[1]?.3:1));op(e[0],(Math.sin(a)-.5)*5);});}
  var N=[11,6,16][w],Q=end-.6;
  if(w===0){
    var h=house(352,FY-4,1.5,1);g.append(h.g,p.g,sp.g);
    o.draw=function(t,amb){sky(t);var n=clamp(t-.3,0,Q)/Q*N,i=Math.floor(n),f=n-i,fin=k01(t,end,end+.5),a=idle(amb,0);p.blink(amb,1);a.x=X+44;a.y=FY;a.look=[1,-.7];var u=[X+62,FY-206];
      if(n<11){h.set(Math.min(10,i),i===10?ease.out(k01(f,.2,1)):0,0,i<10?i:-1);var r=io(f,0,.34),b=arc([X+84,FY-70],u,r,0);if(i<10)h.put(i,f<.36?b:arc(u,h.slot(i),ease.inOut(k01(f,.36,.95)),30),0,f<.36?lerp(.4,.75,r):lerp(.75,1,k01(f,.36,.9)));
        a.hop=Math.sin(k01(f,.3,.6)*PI)*16;a.nw=f<.4?[b[0]-16,b[1]+14]:[X+54,FY-170+f*60];a.fw=f<.4?[b[0]+16,b[1]+14]:[X+92,FY-168+f*60];a.lean=f<.4?-3:5;}
      else{h.set(10,1,fin);a.joy=1;a.hop=Math.abs(Math.sin(k01(t,end,end+1.2)*TAU))*16;a.f=[44,-184];a.n=[-44,-184];}
      p.set(a);sp.draw(k01(t,end,end+1.2),478,FY-150,230);};}
  else if(w===1){
    var fl=flame(),pn=pan(),st=steam(),C=[[-104,-14],[0,-42],[104,-14],[104,34],[0,56],[-104,34]],tray=G(P("M322 372L308 418M640 372L654 418","","line",9),E(482,338,202,82,"line"),E(482,330,202,82,"sky-lo"),E(482,328,186,72,"panel-2"));
    var gh=C.map(function(c){var n=sv("ellipse",{cx:482+c[0],cy:326+c[1],rx:42,ry:17,fill:"none",stroke:"var(--sky)","stroke-width":2,"stroke-dasharray":"5 6"});return n;});
    var top=[function(){return P("M-24-7Q-8-24 12-9L26-17V3L12-5Q-8 6-24-7Z","sun-ink");},function(){return P("M-22-4Q-20-30 0-30Q20-30 22-4Z","ink");},function(){return G(E(-11,-9,9,8,"sky"),E(8,-10,10,9,"sky"),E(-1,-16,9,8,"vd-leaf"));},function(){return G(E(-12,-7,10,6,"sun"),E(10,-7,10,6,"sun"),E(0,-13,10,6,"sun-ink"));},function(){return G(E(0,-6,28,9,"sun-ink"),E(-8,-8,5,3,"sun"),E(9,-7,5,3,"ink"));},function(){return G(B(-22,-14,12,12,3,"sun-ink"),B(-6,-16,12,14,3,"ink-2"),B(10,-14,12,12,3,"sun-ink"));}];
    var ds=C.map(function(c,i){return G(E(0,3,44,17,"bg",.35),E(0,0,43,16.5,"ink"),E(0,-2,32,10.5,"ink-2"),top[i]());});
    g.append(tray);gh.forEach(function(n){g.append(n);});[1,0,2,5,3,4].forEach(function(i){g.append(ds[i]);});g.append(B(206,334,84,84,7,"sky-lo"),B(206,334,84,11,4,"sky"),B(222,322,52,12,3,"line"),fl.g,p.g,pn,st.g,sp.g);
    o.draw=function(t,amb){sky(t);var n=clamp(t-.3,0,Q)/Q*N,i=Math.floor(n),f=n-i,fin=k01(t,end,end+.5),a=idle(amb,0),T=n<N?Math.sin(k01(f,.42,.62)*PI)+.35*Math.max(0,Math.sin(f*PI*6))*(f<.36?1:0):0;p.blink(amb,1);
      fl.draw(amb,1-k01(t,end,end+.3),248,324,1.05);tf(pn,250,304-T*20,-T*16,.84);a.x=130;a.y=FY;a.look=[1,T>.5?-.8:.2];a.nw=[182,295-T*8];a.lean=4-T*5;a.f=[44,-128-T*20];
      ds.forEach(function(d,j){var c=[482+C[j][0],326+C[j][1]],k=j<i?1:j===i?k01(f,.5,.94):0,q=arc([250,286],c,ease.inOut(k),110);tf(d,q[0],q[1],(1-k)*-20*Math.sin(k*PI),k<=0?.01:lerp(.45,1,k)*(1+.08*Math.sin(k01(n,j+.94,j+1.2)*PI)));op(d,k>0?1:0);op(gh[j],k>=1?0:.8);});
      if(fin){a.joy=1;a.f=[44,-184];a.hop=Math.abs(Math.sin(k01(t,end,end+1.2)*TAU))*10;a.nw=null;a.n=[-40,-182];}p.set(a);st.draw(amb,482,254,fin,1.5);sp.draw(k01(t,end,end+1.2),482,310,215);};}
  else{
    var play=violin(p),L=[],nt=[],F=function(x){return 262+Math.sin((x-250)/74)*30-(x-250)*.03;},X0=262,X1=694;
    function line(a,b,off){var d="";for(var x=a;x<=b+.1;x+=8)d+=(d?"L":"M")+x.toFixed(0)+" "+(F(x)+off).toFixed(1);return d;}
    for(var j=0;j<5;j++){g.append(P(line(X0,X1,(j-2)*14),"","line",2.4));L[j]=P(line(X0,X1,(j-2)*14),"","sky",3);g.append(L[j]);}
    var bar=G(P("M0-28V28","","ink",3),P("M10-28V28","","ink",8));tf(bar,X1-6,F(X1));g.append(bar);
    for(j=0;j<N;j++){var x=X0+24+j*(X1-X0-52)/(N-1),z=[1,0,2,-1,0,1,-2,0][j%8]*7,a0=note("vd-dim",j%5===2),b0=note(j%4===3?"sun-ink":"ink",j%5===2);tf(a0,x,F(x)+z,0,1.12);g.append(a0,b0);nt.push([a0,b0,x,F(x)+z]);}
    var hd=E(0,0,34,34,"url(#vd-orb)");g.append(hd,p.g,sp.g);
    o.draw=function(t,amb){sky(t);var k=clamp(t-.3,0,Q+.2)/(Q+.2),xx=lerp(X0,X1,k),fin=k01(t,end,end+.5),a=idle(amb,0);p.blink(amb,1);L.forEach(function(l){dash(l,k);});
      nt.forEach(function(q){var b=clamp((xx-q[2])/16,0,1),wv=b*(1-fin)*Math.sin(amb*5-q[2]*.04)*3;op(q[0],b<1?1:0);op(q[1],b);tf(q[1],q[2],q[3]+wv-Math.sin(b*PI)*12,0,1.12+Math.sin(b*PI)*.5+fin*.14);});
      tf(hd,xx,F(xx));op(hd,1-fin);op(bar,.45+.55*fin);a.x=X;a.y=FY;a.look=[1,-.2];a=play(a,Math.sin(amb*4.2),1);a.bob+=Math.sin(amb*4.2)*1.6*(1-fin);if(fin){a.joy=1;a=play(a,1,.1);a.lean=16*Math.sin(k01(t,end+.2,end+1.8)*PI);a.joy=1;}
      p.set(a);sp.draw(k01(t,end,end+1.2),X1-10,F(X1),110);};}
  return o;};

/* 5. bốn người làm cùng lúc, một người đi soát. Mỗi ô có hệ tọa độ riêng: gốc ở chỗ đứng, phóng 1,2 lần */
SC.swarm=function(w){
  var g=G(),V=person("soat"+w,.84),CX=w===2?[120,274,428,582]:[134,290,446,602],GY=386,VX=w===2?90:66,S=.65,K=1.2,cell=[],sp=sparks(12),AR=[3.8,5.1,6.4,9.2],TK=[4.4,5.7,8.7,9.8],end=10.6,o={g:g,dur:15,still:12.4};
  o.lights=function(){return [.42,216,.42,544,1.2];};
  o.say=[["Bốn tổ thợ, bốn phòng","Bốn bếp, bốn món","Bốn nhạc cụ, một bản nhạc"][w],0,["Làm cùng một lúc","Nấu cùng một lúc","Chơi cùng một lúc"][w],1.2,["Có người đi nghiệm thu","Có người đi nếm","Có người đi nghe"][w],3.6,["Phòng này chưa đạt, sửa lại","Món này nhạt, nêm lại","Chỗ này lạc nhịp, chỉnh lại"][w],6.9,["Sửa xong mới cho qua","Nêm xong mới cho qua","Chỉnh xong mới cho qua"][w],8.7,["Cả bốn phòng đều đạt","Cả bốn món đều đạt","Cả dàn nhạc đã khớp"][w],end];
  var back=G();g.append(back);
  if(w===0){back.append(P("M46 392H690L702 420H34Z","line"),P("M49 186H687V390H49Z","sky-lo"),P("M18 188L78 116H658L718 188Z","sun"),P("M658 116L718 188H628Z","bg",null,0,.16),P("M37 165H699M57 141H679","","sun-ink",2.6,.6),P("M16 188H720","","sun-ink",8),P("M42 391H694","","ink",9));
    CX.forEach(function(x){back.append(B(x-73,198,146,188,4,"panel"),B(x-73,372,146,14,2,"line"));});}
  else if(w===1)back.append(P("M54 392H706L716 420H44Z","sky-lo"),P("M48 390H712","","sky",8));
  else back.append(P("M30 420V400Q380 366 730 400V420Z","sky-lo"),P("M30 400Q380 366 730 400","","sky",7));
  CX.forEach(function(x,i){
    var gy=w===2?[395,386,386,395][i]:GY,c={x:x,y:gy,p:person(w===2?(i%2?"sy2":"sy"):["tho","phu"][w],S),g:G(),lamp:E(0,-62,70,84,"url(#vd-lamp)"),ok:badge(),no:badge("sun")},f=G();tf(c.g,x,gy,0,K);c.g.append(c.lamp);
    if(w===0){
      c.g.append(i===0?G([0,1,2,3,4,5].map(function(k){var a=16+(k%2)*22,b=-22-(k>>1)*19;return G(B(a,b,20,17,3,"ink"),B(a,b+12,20,5,2,"ink-2"));})):i===1?B(20,-128,36,117,3,"sky"):i===2?G(P("M36-156V-124","","ink-2",3),P("M16-104Q18-124 36-124Q54-124 56-104Z","ink"),E(36,-100,8,6,"vd-lit")):G(B(18,-122,40,58,3,"ink"),B(23,-117,30,48,2,"sky-lo"),P("M38-117V-69M23-93H53","","ink",3)));
      c.p.hold("f",[tool.trowel,tool.roller,tool.pencil,tool.hammer][i]());c.g.append(c.p.g);}
    else if(w===1){c.fl=flame();c.v=(i%2?pot:pan)();c.st=steam();c.f=[E(0,0,6,6,"sun"),B(-6,-4,12,9,3,"ink"),P("M-7 5L0-7L7 5Z","sky")];
      f.append(B(-6,-46,72,46,5,"sky-lo"),B(-6,-46,72,8,3,"sky"),B(4,-32,52,24,4,"panel"),B(10,-56,40,10,3,"line"),c.fl.g,c.v);if(!(i%2))c.f.forEach(function(n){f.append(n);});f.append(c.st.g);if(i%2)c.p.hold("f",tool.spoon());c.g.append(c.p.g);}
    else{c.s=stream(4,11+i);
      if(i===0)c.play=violin(c.p);
      else if(i===1){c.h=G(P("M4 0Q-6-70 14-118Q34-140 52-112Q62-96 44-88Q24-78 34 0Z","","sun-ink",9),P("M14-8V-108M21-6V-114M28-6V-88","","ink",2));tf(c.h,12,0,0,.92);}
      else if(i===2)c.p.hold("f",(function(){var h=G(P("M0 0H44L62-15V15L44 5H0Z","sun-ink"),P("M12 5V14H34V5M16-2V-10M23-2V-10M30-2V-10","","sun-ink",4));tf(h,-26,-8);return G(h);})());
      else{c.h=G(P("M-32-34H32Q32 0 0 2Q-32 0-32-34Z","sun"),E(0,-34,33,9,"ink"),P("M-20-2L-28 18M20-2L28 18","","ink-2",4));tf(c.h,46,-18,0,.86);c.p.hold("n",tool.mallet()).hold("f",tool.mallet());}
      c.g.append(c.p.g);if(c.h)c.g.append(c.h);f.append(c.s.g);}
    c.g.append(f);cell.push(c);g.append(c.g);});
  cell.forEach(function(c){g.append(c.no,c.ok);});g.append(V.g,sp.g);
  V.hold("f",w===0?tool.pencil():w===1?tool.spoon():G());if(w===0)V.hold("n",tool.board());
  o.draw=function(t,amb){var fin=k01(t,end,end+.5),a=idle(amb,0),i,mv=0,x=30,turn=1;
    for(i=0;i<4;i++)if(t>=AR[i]-.9){var k=io(t,AR[i]-.9,AR[i]);x=lerp(i?CX[i-1]+VX:40,CX[i]+VX,k);turn=((i?2*k01(t,AR[i]-.9,AR[i]-.78):2)-1)*(1-2*k01(t,AR[i]-.12,AR[i]));mv=k>0&&k<1;}
    cell.forEach(function(c,i){var en=pop(t,i*.12,.5),bad=i===2?win(t,6.9,8.7,.15):0,okk=pop(t,TK[i]),b={x:w===0?-24:w===1?-30:-20,y:0},z=amb*(bad?1.7:1)+i*1.3,s1=Math.sin(z*6);c.p.blink(amb,i*1.3);b.bob=Math.sin(z*3)*1.5;b.look=[1,0];
      op(c.lamp,.3+.5*k01(t,TK[i],TK[i]+.4)+.2*fin);
      if(w===0){if(i===0){b.fw=[14+s1*6,-66-Math.floor((amb*1.1)%3)*6+s1*4];b.fa=20+s1*18;b.nw=[12,-34];}
        else if(i===1){b.fw=[6,-84+Math.sin(z*3)*28];b.look=[1,Math.sin(z*3)];}
        else if(i===2){b.fw=[18+s1*3,-108];b.fa=-40+s1*14;b.nw=[14,-98];b.look=[1,-1.2];}
        else{b.fw=[-2+s1*5,-86-Math.abs(s1)*8];b.fa=-20-Math.abs(s1)*50;b.nw=[10,-62];}}
      else if(w===1){var T=i%2?0:Math.max(0,Math.sin(z*3.4)),vx=30;c.fl.draw(amb+i,1,vx,-54,.8);tf(c.v,vx,i%2?-68:-68-T*11,-T*10,.62);c.st.draw(amb+i*.4,vx,i%2?-92:-86,.7,.7);
        if(i%2){b.fw=[vx+Math.cos(z*4)*9,-112];b.fa=82+Math.cos(z*4)*14;b.nw=[vx-24,-76];}else{b.nw=[vx-46,-74-T*6];b.f=[36,-128-T*14];c.f.forEach(function(n,j){tf(n,vx+(j-1)*11,-74-T*(40+j*9),T*180,.8);});}
        b.look=[1,T?-.7:.4];}
      else{if(i===0)b=c.play(b,Math.sin(z*4.2),1);
        else if(i===1){b.fw=[26,-62+s1*12];b.nw=[16,-54-s1*12];}
        else if(i===2){b.f=[50,-138+Math.sin(z*2)*3];b.n=[34,-132];b.fa=-8+Math.sin(z*2)*4;b.lean=-4;}
        else{b.nw=[16,-66-Math.max(0,s1)*20];b.na=44-Math.max(0,s1)*50;b.fw=[32,-66-Math.max(0,-s1)*20];b.fa=44-Math.max(0,-s1)*50;}
        c.s.draw(amb+i*.7,[22,-104],[24+(i-1.5)*8,-250],10,(bad?.35:1)*(t>.6?1:0),.78,5);}
      if(bad)b.sad=1;if(fin)b.joy=1;b.hop=Math.sin(k01(t,TK[i],TK[i]+.4)*PI)*8;c.p.s=S*Math.max(.02,en);c.p.set(b);
      var by=w===0?218:w===1?186:c.y-190,bx=c.x-(w===0?54:w===1?64:66);tf(c.no,bx,by,Math.sin(amb*14)*6,Math.max(.01,pop(t,6.9)*1.1));op(c.no,i===2?bad*4:0);tf(c.ok,bx,by,0,Math.max(.01,okk*1.1));op(c.ok,okk*4);});
    a.x=x;a.y=444;a.d=turn;a.walk=mv?t*11:null;a.look=[.6,-1.1];a.tilt=-6;if(w===0){a.n=[34,-94];a.na=-8;a.f=mv?[30,-70]:[46,-104+Math.sin(amb*8)*3];a.fa=mv?60:30;}else if(w===1){a.f=mv?[34,-90]:[42,-146+Math.sin(amb*4)*4];a.fa=mv?-20:-150;}else{a.f=mv?[30,-64]:[44,-168+Math.sin(amb*5)*6];a.n=mv?null:[-30,-146];}
    if(fin){a.joy=1;a.f=[44,-184];a.fa=-60;}op(V.g,k01(t,2.7,3));V.set(a);sp.draw(k01(t,end,end+1.2),380,220,300);};
  return o;};

/* ================= KHUNG HTML ================= */
var cur=0,wd=0;
function stop(o,c,a){return sv("stop",{offset:o,style:"stop-color:var(--"+c+");stop-opacity:"+a});}
function rg(id,l){return sv("radialGradient",{id:id},l);}
var svg=sv("svg",{viewBox:"0 0 760 470","class":"vd-svg",role:"img"}),layB=G(),layL=G(),layS=G(),floor=G();
svg.append(sv("defs",null,sv("linearGradient",{id:"vd-cone",x1:0,y1:0,x2:0,y2:1},stop(0,"ink",.34),stop(.55,"sky",.13),stop(1,"sky",.05)),
  rg("vd-floor",[stop(0,"sky-lo",1),stop(.62,"panel-2",1),stop(1,"panel",1)]),rg("vd-lamp",[stop(0,"sky",.5),stop(1,"sky",0)]),rg("vd-orb",[stop(0,"ink",.75),stop(.35,"sky",.4),stop(1,"sky",0)]),rg("vd-warm",[stop(0,"sun-ink",.6),stop(1,"sun",0)])));
floor.append(P("M24 420V428A356 40 0 0 0 736 428V420Z","panel"),E(380,420,356,40,"url(#vd-floor)"),P("M24 420A356 40 0 0 0 736 420","","sky",2.5,.55));
var cone=[0,1].map(function(){var n=P("M-13-14H13L148 420Q0 450-148 420Z","url(#vd-cone)");layL.append(n);return n;}),pool=[0,1].map(function(){var n=E(0,421,128,18,"sky",.2);layL.append(n);return n;});
svg.append(layB,floor,layL,layS);
var cap=el("p",{"class":"vd-cap","aria-hidden":"true"}),btn=el("button",{type:"button","class":"btn vd-go",onclick:function(){act();}}),live=el("p",{"class":"sr","aria-live":"polite"});
var segs=WORLD.map(function(n,i){return el("button",{type:"button","aria-pressed":String(i===wd),text:n,onclick:function(){setWorld(i);}});});
/* chữ của mọi trạng thái xếp chồng cùng một ô: ô luôn cao bằng phần dài nhất nên trang không nhảy */
var tell=[];
var info=el("div",{"class":"vd-info"},PAIR.flatMap(function(p){return WORLD.map(function(n,w){var d=el("div",{"class":"vd-p"},el("p",{"class":"vd-story",text:p.story[w]}),el("p",{"class":"vd-in"},"Trong Antigravity: ",p.code?el("code",{text:p.term}):el("b",{text:p.term})),el("p",{"class":"vd-ag",text:p.ag}));tell.push(d);return d;});}));
/* mỗi cặp là hai mảnh khớp vào nhau: mảnh trên đổi theo ví dụ, mảnh dưới đứng yên */
var sign=[
  function(){return G(E(0,0,7.5,7.5,"c"),P("M12 0A12 12 0 1 1 0-12A12 12 0 0 1 12 0Z","","c",2,.55));},
  function(){return G(E(-10,0,6,6,"c"),E(10,0,6,6,"c"),P("M-8-9Q0-16 8-9M8 9Q0 16-8 9","","c",2.4));},
  function(){return G(P("M-9-13H9V13H-9Z","","c",2.4),P("M-4-6H4M-4 0H4","","c",2.4),P("M-3 8L0 10L6 4","","c",2.6));},
  function(){return G(P("M12 0A12 12 0 1 1 6-10.4","","c",3),P("M-5 0L-1 4L6-4","","c",3));},
  function(){return G(E(-13.5,-5,3.6,3.6,"c"),E(-4.5,-5,3.6,3.6,"c"),E(4.5,-5,3.6,3.6,"c"),E(13.5,-5,3.6,3.6,"c"),P("M-5 8L-1 12L7 4","","c",3));}];
var tops=[],pb=PAIR.map(function(p,i){var t=p.ex.map(function(s){return el("span",{text:s});});tops.push(t);
  return el("button",{type:"button","class":"vd-b","aria-pressed":"false",onclick:function(){setPair(i);}},el("span",{"class":"vd-ex"},t),el("span",{"class":"vd-term"},sv("svg",{viewBox:"-18 -18 36 36",width:32,height:32,"aria-hidden":"true"},sign[i]()),el("span",null,el(p.code?"code":"b",{text:p.term}),p.sub?el("small",{text:p.sub}):null)));});
var pairs=el("div",{"class":"vd-pairs"},GROUP.map(function(n,k){return el("div",{"class":"vd-g",role:"group","aria-label":n},el("p",{text:n}),el("div",{"class":"vd-row"},pb.filter(function(_,i){return PAIR[i].g===k;})));}));
var table=el("table",{"class":"t inonly"},el("thead",null,el("tr",null,el("th",{scope:"col",text:"Trong Antigravity"}),WORLD.map(function(n){return el("th",{scope:"col",text:n});}))),
  el("tbody",null,PAIR.map(function(p){return el("tr",null,el("th",{scope:"row",text:p.term+(p.sub?" ("+p.sub+")":"")}),p.ex.map(function(s){return el("td",{text:s});}));})));
root.append(el("div",{"class":"seg vd-seg",role:"group","aria-label":"Chọn ví dụ"},segs),el("div",{"class":"vd-main"},el("div",{"class":"vd-left"},el("div",{"class":"vd-stage"},svg),el("div",{"class":"vd-foot"},cap,btn)),info,pairs),live,table);

/* ---------- điều khiển ---------- */
var t=0,amb=1.2,u=null,sc=null,old=null,mixk=1,hatk=1,bgs=[],said="";
function scene(){if(old)old.g.remove();old=sc;sc=SC[PAIR[cur].id](wd);layS.append(sc.g);mixk=old?0:1;hatk=old?0:1;
  if(!bgs[wd]){bgs[wd]=backdrop(wd);layB.append(bgs[wd]);}bgs.forEach(function(b,i){if(b)b.style.opacity=i===wd?1:0;});}
function say(s){if(s!==said){said=s;cap.textContent=s;}}
function wait(){return !!sc.hold&&u==null;}
function paint(){
  sc.draw(t,amb,u);
  var e=ease.out(mixk);sc.g.style.opacity=(e*(sc.hold?1:Math.min(k01(t,-.01,.25),1-k01(t,sc.dur-.25,sc.dur)))).toFixed(2);
  if(old){old.g.style.opacity=(1-Math.min(1,mixk*1.8)).toFixed(2);if(mixk>=1){old.g.remove();old=null;}}
  var l=sc.lights(t,u);[0,1].forEach(function(i){var a=l[i*2],x=l[i*2+1]||0;if(a==null)a=0;tf(cone[i],x,0,0,l[4]||1,1);tf(pool[i],x,0,0,l[4]||1,1);op(cone[i],a);op(pool[i],a*.45);});
  var s="",i;for(i=0;i<sc.say.length;i+=2)if(t>=sc.say[i+1])s=sc.say[i];if(u!=null&&u>1.3)s=sc.said;say(s);}
var lp=CN.loop(function(dt){dt=Math.max(0,dt);amb+=dt;t+=dt;if(sc.hold)t=Math.min(t,60);else if(t>=sc.dur)t=0;if(u!=null)u=Math.min(60,u+dt);if(mixk<1)mixk=Math.min(1,mixk+dt*2.6);if(hatk<1)hatk=Math.min(1,hatk+dt*1.7);drop=(1-ease.back(hatk))*46;paint();});
/* tắt chuyển động: vẽ thẳng trạng thái đủ thông tin nhất */
function still(){lp.stop();amb=1.75;t=sc.still;if(u!=null)u=2.4;mixk=hatk=1;drop=0;paint();}
function button(){var w=wait();btn.textContent=w?"Proceed":"Xem lại";btn.classList.toggle("go",w);btn.setAttribute("aria-label",w?"Proceed: duyệt để bắt đầu làm":"Xem lại cảnh này từ đầu");btn.style.visibility=!CN.moving&&!sc.hold?"hidden":"";}
function mark(){segs.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===wd));});pb.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===cur));});
  tops.forEach(function(l){l.forEach(function(s,i){s.className=i===wd?"on":"";s.toggleAttribute("aria-hidden",i!==wd);});});
  tell.forEach(function(d,i){var on=i===cur*3+wd;d.classList.toggle("on",on);d.toggleAttribute("aria-hidden",!on);});
  var p=PAIR[cur];svg.setAttribute("aria-label","Hình minh họa: "+p.ex[wd]+". "+p.story[wd]);button();}
function tellLive(){var p=PAIR[cur];live.textContent=WORLD[wd]+": "+p.story[wd]+" Trong Antigravity: "+p.term+". "+p.ag;}
function show(){scene();mark();if(!CN.moving)still();else if(!lp.on)paint();}
function setPair(i){if(i===cur){t=0;u=null;}else{cur=i;t=0;u=null;}show();tellLive();}
function setWorld(i){if(i===wd)return;wd=i;show();tellLive();}
function act(){if(wait()){t=Math.max(t,sc.wait);u=0;live.textContent=sc.said;}else{t=0;u=null;live.textContent="";}button();if(!CN.moving)still();else if(!lp.on)paint();}
document.addEventListener("cn-motion",button);
show();
return {start:function(){lp.start();},stop:function(){lp.stop();},still:still,resize:function(w){root.classList.toggle("is-wide",w>=900);root.classList.toggle("is-narrow",w<640);}};
});
