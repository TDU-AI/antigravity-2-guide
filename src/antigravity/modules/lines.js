/* ===== HELIUM Ở BỐN MỨC SUY LUẬN =====
   Một vách đá: chiều cao là điểm, chiều ngang là tiền. Hạ từ High xuống Low chỉ nhích sang trái một chút mà rơi rất sâu.
   Các chấm bên phải là model khác, để thấy trả thêm bao nhiêu tiền thì cao hơn bao nhiêu. */
CN.module("lines",function(root){
"use strict";
var el=CN.el,sv=CN.svg,vn=CN.vn,clamp=CN.clamp;
/* Artificial Analysis, đo trên Antigravity, 22/12/2026. s: điểm, c: đô la mỗi việc, m: phút mỗi việc */
var L=[{n:"Low",k:"low",s:13.8,c:.22,m:3.9,t:"Bớt được khoảng một đô la, mất hơn hai phần ba số điểm.",b:"mất hơn hai phần ba số điểm"},
  {n:"Medium",k:"medium",s:33.8,c:.63,m:8.3,t:"Rẻ bằng nửa High, mất hơn một phần tư số điểm.",b:"mất hơn một phần tư số điểm"},
  {n:"High",k:"high",s:46.9,c:1.27,m:13.8,t:"Mức mặc định của Helium. Để nguyên là được."},
  {n:"Extra",k:"extra",s:50.1,c:1.72,m:15.7,t:"Chỉ thêm 3,2 điểm. Đáng thử khi High làm chưa đạt.",b:"điểm"}],HI=2;
/* điểm mốc: hai mức của cùng một model nối với nhau */
var REF=[{n:"Hydrogen",p:[[2.25,50.4,"High"],[4.42,52.3,"Extra"]]},{n:"Neon",p:[[4.10,55.2,"High"],[6.86,58.8,"Extra"]]},{n:"Carbon",p:[[9.75,55.5,"High"]]}];
var ROWS=[{n:"Điểm",f:"s",d:1,u:"",x:50.1,less:"thấp hơn High ",more:"cao hơn High "},{n:"Tiền mỗi việc",f:"c",d:2,u:" đô la",x:1.72,less:"rẻ hơn High ",more:"đắt hơn High "},{n:"Thời gian mỗi việc",f:"m",d:1,u:" phút",x:15.7,less:"nhanh hơn High ",more:"lâu hơn High "}];
var YM=64,XM=10.4;
function diff(r,i){var d=+(L[i][r.f]-L[HI][r.f]).toFixed(2);return d===0?"mốc để so":(d<0?r.less:r.more)+vn(Math.abs(d),r.d)+(r.u||" điểm");}

/* ---------- khung ---------- */
var svg=sv("svg",{"class":"ch",role:"img","aria-label":"Biểu đồ điểm và chi phí mỗi việc của Helium ở bốn mức, so với Hydrogen, Neon và Carbon. Số liệu có trong phần đọc bên cạnh."}),plot=el("div",{"class":"plot"},svg);
var rg=CN.range({min:0,max:3,step:1,value:HI,label:"Mức suy luận của Helium",text:function(i){var o=L[Math.round(i)];return o.n+": "+vn(o.s,1)+" điểm, "+vn(o.c,2)+" đô la và "+vn(o.m,1)+" phút mỗi việc. "+o.t;},input:function(i){choose(Math.round(i));}});
plot.append(rg);
var names=L.map(function(o,i){var s=el("span",{"class":"ax lv-"+o.k,"aria-hidden":"true",text:o.n,onclick:function(){rg.set(i);choose(i);}});plot.append(s);return s;});
var lvl=el("b",{"class":"lvl"}),say=el("p",{"class":"say"}),rows=ROWS.map(function(r){
  var o={v:el("b",{"class":"v"}),g:el("span",{"class":"g"}),b:el("i"),t:el("u",{style:{left:L[HI][r.f]/r.x*100+"%"}})};
  o.row=el("div",{"class":"row"},el("span",{"class":"nm",text:r.n}),o.v,o.g,el("span",{"class":"rail"},o.b,o.t));return o;});
var read=el("div",{"class":"read"},el("p",{"class":"at"},"Helium mức ",lvl),say,el("div",{"class":"rows"},rows.map(function(o){return o.row;})));
root.append(
  el("p",{"class":"sub",text:"Kéo nút hoặc bấm tên mức để người leo núi lên xuống. Lên cao là thêm điểm, sang phải là thêm tiền."}),
  el("div",{"class":"in"},plot,read),
  el("p",{"class":"note",text:"Số đo của Artificial Analysis trên bài thử lập trình, 22/12/2026. Vòng tròn rỗng là model khác, đường nối đi từ mức High lên mức Extra. Carbon không có mức Extra."}),
  el("table",{"class":"t inonly"},el("thead",{},el("tr",{},["Mức của Helium","Điểm","Đô la mỗi việc","Phút mỗi việc","So với High"].map(function(h){return el("th",{scope:"col",text:h});}))),
    el("tbody",{},L.map(function(o,i){return el("tr",{},el("th",{scope:"row",text:o.n+(i===HI?" (mặc định)":"")}),el("td",{text:vn(o.s,1)}),el("td",{text:vn(o.c,2)}),el("td",{text:vn(o.m,1)}),el("td",{text:o.t}));}))));

/* ---------- vẽ theo bề ngang thật ---------- */
var W=0,X0=0,Y0=0,PH=0,KX=1,BX=0,nar=false,R={};
function x(c){return X0+c*KX;} function y(s){return Y0-s/YM*PH;}
function at(p){var i=Math.min(2,Math.floor(p)),f=p-i,a=L[i],b=L[i+1];return {s:a.s+(b.s-a.s)*f,c:a.c+(b.c-a.c)*f};}
/* mép vách ở độ cao s (px) */
function edge(s){if(s<=L[0].s)return x(L[0].c)-(1-s/L[0].s)*(nar?5:12);for(var i=0;i<3;i++)if(s<=L[i+1].s){var f=(s-L[i].s)/(L[i+1].s-L[i].s);return x(L[i].c+(L[i+1].c-L[i].c)*f);}return x(L[3].c);}
/* vách đá ghép từ các mảng tam giác, sáng ở mép trái rồi tan vào đêm */
function rock(){var g=sv("g",{"class":"rock"}),rnd=CN.rng(41),S=[0,7,L[0].s,20,27,L[1].s,40.5,L[2].s,L[3].s],V=nar?[0,.09,.22,.4,.66,1]:[0,.05,.12,.21,.33,.48,.7,1],P=S.map(function(s,r){var a=edge(s),b=W-6;
    return V.map(function(v,c){var j=c&&c<V.length-1?1:0,top=r===S.length-1||!r;return [a+(b-a)*v+(j?(rnd()-.5)*(b-a)*.06:0),y(s)+(j&&!top?(rnd()-.5)*PH*.07:0),v];});});
  function tri(a,b,c){var v=(a[2]+b[2]+c[2])/3,o=Math.pow(1-v,1.5)*.95,k=clamp(Math.round(v*3.2+rnd()*2.4-.5),0,4);g.append(sv("path",{"class":"k"+k,"fill-opacity":o.toFixed(3),d:"M"+[a,b,c].map(function(q){return q[0].toFixed(1)+" "+q[1].toFixed(1);}).join("L")+"Z"}));}
  for(var r=0;r<S.length-1;r++)for(var c=0;c<V.length-1;c++){var a=P[r][c],b=P[r][c+1],d=P[r+1][c],e=P[r+1][c+1];if((r+c)%2){tri(a,b,d);tri(b,e,d);}else{tri(a,b,e);tri(a,e,d);}}
  return g;}
function T(cls,xx,yy,txt,an){return sv("text",{"class":cls,x:xx,y:yy,"text-anchor":an||"start",text:txt});}
function build(w){
  W=w;nar=w<560;X0=nar?56:98;PH=nar?330:430;Y0=PH+(nar?18:14);KX=(W-X0-(nar?10:22))/XM;BX=x(2.25)+(nar?18:34);var H=Y0+34,i;
  svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.setAttribute("width",W);svg.setAttribute("height",H);svg.replaceChildren();root.classList.toggle("nar",nar);
  [20,40,60].forEach(function(v){svg.append(sv("line",{"class":"gr",x1:34,x2:W-6,y1:y(v),y2:y(v)}),T("tk",25,y(v)+4.5,v,"end"));});
  svg.append(rock(),sv("line",{"class":"gr z",x1:34,x2:W-6,y1:Y0,y2:Y0}),T("tk",25,Y0+4.5,0,"end"),T("tk",0,y(60)-14,"điểm"));
  (nar?[0,2,4,6,8]:[0,1,2,3,4,5,6,7,8,9,10]).forEach(function(v){svg.append(sv("line",{"class":"gr z",x1:x(v),x2:x(v),y1:Y0,y2:Y0+5}),T("tk",x(v),Y0+21,v,"middle"));});
  svg.append(T("tk",W-6,Y0-10,"đô la mỗi việc","end"));
  // mức High giữ nguyên để so, và mức đang chọn
  R.hl=sv("line",{"class":"lv0",x1:x(L[HI].c),x2:W-6,y1:y(L[HI].s),y2:y(L[HI].s)});R.ht=T("an",W-6,y(L[HI].s)+18,"Helium High "+vn(L[HI].s,1),"end");
  R.cl=sv("line",{"class":"lv1"});R.ct=T("an on",W-6,0,"","end");svg.append(R.hl,R.ht,R.cl,R.ct);
  // model khác
  REF.forEach(function(m){var g=sv("g",{"class":"ref"}),P=m.p.map(function(q){return [x(q[0]),y(q[1])];});if(P[1])g.append(sv("path",{d:"M"+P[0]+"L"+P[1]}));
    P.forEach(function(q,j){g.append(sv("circle",{cx:q[0],cy:q[1],r:nar?4:5}));
      if(nar){if(j===P.length-1)g.append(T("",m.n==="Carbon"?W-6:q[0]+(m.n==="Neon"?0:10),q[1]+(m.n==="Hydrogen"?5:-11),m.n,m.n==="Carbon"?"end":m.n==="Neon"?"middle":"start"));return;}
      var side=j===1;g.append(T("",side?q[0]+12:q[0]-(m.n==="Hydrogen"?10:0),side?q[1]+5:q[1]-13,m.n+" "+m.p[j][2]+" ",side||m.n==="Hydrogen"?"start":"middle"));if(W>=740)g.lastChild.append(sv("tspan",{text:vn(m.p[j][1],1)}));}); // chật thì bỏ con số, số có ở cảnh cuộc đua
    svg.append(g);});
  // đường leo của Helium
  var d="M"+L.map(function(o){return x(o.c)+" "+y(o.s);}).join("L");R.path=sv("path",{"class":"ln",d:d});svg.append(sv("path",{"class":"gw w2",d:d}),sv("path",{"class":"gw",d:d}),R.path);
  R.dots=L.map(function(o,i){var g=sv("g",{"class":"dt"},sv("circle",{cx:x(o.c),cy:y(o.s),r:nar?4.5:5.5}),T("",x(o.c)-(nar?9:13),y(o.s)+(i===3?-3:5),o.n,"end"));svg.append(g);return g;});
  // thước đo phần mất, phần thêm
  R.dn=sv("path",{"class":"dn"});R.dh=sv("path",{"class":"dn hd"});R.up=sv("path",{"class":"up"});R.big=T("big",0,0,"");R.bs=T("an on",0,0,"");R.u1=sv("tspan",{"class":"big sm"});R.us=sv("tspan",{"class":"an on",dx:7});R.ut=sv("text",{},R.u1,R.us);svg.append(R.dn,R.dh,R.up,R.big,R.bs,R.ut);
  // người leo núi
  R.halo=sv("circle",{"class":"halo",r:nar?11:15});R.arm=sv("path",{});R.pole=sv("path",{"class":"pole",d:"M9.500 -22L10.500 0"});R.man=sv("g",{"class":"man"},sv("rect",{"class":"bag",x:-9,y:-22,width:7.5,height:11.5,rx:2.6}),R.leg=sv("path",{}),sv("path",{d:"M0 -10.500V-19.500"}),R.pole,R.arm,sv("circle",{cx:.6,cy:-26.4,r:4.6}),sv("path",{"class":"hat",d:"M-5.600 -27a6 6 0 0 1 12 0l2 .600h-14z"}));svg.append(R.halo,R.man);
  var a=nar?30:40,s=(W-a*2)/3;rg.style.left=(a-12)+"px";rg.style.width=(W-a*2+24)+"px";rg.style.top=(H-2)+"px";
  names.forEach(function(n,i){n.style.left=(a+i*s)+"px";n.style.top=(H+34)+"px";});plot.style.height=(H+78)+"px";
  place();}

/* ---------- trạng thái: p = vị trí trên vách (0..3) ---------- */
var p=HI,lev=-1,moving=0,state="wait",cancel=null,near=false,on=false;
function tick(a,b){return "M"+(BX-6)+" "+a+"h12M"+BX+" "+a+"V"+b+(Math.abs(b-a)>26?"":"M"+(BX-6)+" "+b+"h12");}
function arrow(b,a){return b-a>26?"M"+(BX-7)+" "+(b-9)+"L"+BX+" "+b+"L"+(BX+7)+" "+(b-9):"";}
function place(){
  if(!W)return;var q=at(p),xx=x(q.c),yy=y(q.s),yh=y(L[HI].s),i=Math.round(p),still=!moving&&Math.abs(p-i)<.02,d=q.s-L[HI].s,tx=BX+(nar?12:18);
  R.halo.setAttribute("cx",xx);R.halo.setAttribute("cy",yy);R.man.setAttribute("transform","translate("+xx+" "+(yy-(nar?4:5))+")"+"scale("+(nar?1:1.36)+")");
  /* dáng người: rơi thì vung tay chân, leo thì với tay và bước, tới đỉnh thì giơ hai tay */
  var w=moving>0?Math.sin(p*9)*2.6:0;R.leg.setAttribute("d",moving<0?"M0 -10.500L-6.500 -3L-3.500 1M0 -10.500L6.500 -5L8 0":"M0 -10.500L"+(-3.6-w)+" 0M0 -10.500L"+(4.2+w)+" "+(moving>0?-3-w:0));
  R.arm.setAttribute("d",moving<0||(still&&i===3)?"M0 -18.500L-7.500 -26M0 -18.500L8.500 -26":moving>0?"M0 -18.500L5 -14L8.500 "+(-20-w)+"M0 -18.500L7.500 "+(-24+w):"M0 -18.500L5 -13L9.500 -15.500");R.pole.style.opacity=still&&i<3?1:0;
  R.cl.setAttribute("x1",xx);R.cl.setAttribute("x2",W-6);R.cl.setAttribute("y1",yy);R.cl.setAttribute("y2",yy);
  var off=Math.abs(d)>.4;R.cl.style.opacity=off?1:0;R.ct.style.opacity=still&&i!==HI&&!nar?1:0;R.ct.setAttribute("y",yy-8);if(still)R.ct.textContent="Helium "+L[i].n+" "+vn(L[i].s,1);R.hl.classList.toggle("is",!off);R.ht.style.opacity=still&&i===3?0:1;
  // thước: đang ở High thì hiện mờ cả hai phía, ở mức khác thì chỉ hiện phía đang đứng
  var gh=still&&i===HI,yl=y(L[0].s),ye=y(L[3].s);
  R.dn.setAttribute("d",gh?tick(yh,yl):d<-.4?tick(yh,yy):"");R.dn.classList.toggle("gh",gh);R.dh.setAttribute("d",gh?arrow(yl,yh):d<-.4?arrow(yy,yh):"");R.dh.classList.toggle("gh",gh);R.up.setAttribute("d",gh?tick(yh,ye):d>.4?tick(yh,yy):"");R.up.classList.toggle("gh",gh);
  function put(t,s,yb,ys,xs){t.setAttribute("x",tx);t.setAttribute("y",yb);s.setAttribute("x",xs);s.setAttribute("y",ys);}
  var lo=gh||d<-.4,my=lo?(yh+(gh?yl:yy))/2:0;
  R.big.textContent=gh?"\u2212"+vn(L[HI].s-L[0].s,1):"\u2212"+vn(Math.max(0,-d),1);R.big.classList.toggle("gh",gh);put(R.big,R.bs,my+(nar?4:6),my+(nar?24:32),tx+1);
  R.bs.textContent=gh?"điểm, nếu hạ xuống Low":still&&L[i].b&&i<HI?L[i].b:"điểm";R.big.style.opacity=R.bs.style.opacity=gh?1:clamp((-d-4)/7,0,1); /* gần sát mức High thì thước quá ngắn, giấu số */
  var hi=gh||d>.4,mu=(yh+ye)/2+(nar?5:7);R.u1.textContent="+"+vn(gh?L[3].s-L[HI].s:Math.max(0,d),1);R.ut.setAttribute("x",tx);R.ut.setAttribute("y",mu);R.us.textContent=gh?"nếu lên Extra":"điểm";R.ut.style.opacity=hi?1:0;
  R.dots.forEach(function(g,j){g.classList.toggle("is",j===i&&still);g.lastChild.style.opacity=j===3&&p>1.6&&p<2.98?0:1; /* người đứng ở High che chữ Extra */});}
function panel(i){if(i===lev)return;lev=i;var o=L[i];lvl.textContent=o.n;lvl.className="lvl lv-"+o.k;root.classList.toggle("low",i<HI);say.textContent=o.t;
  names.forEach(function(s,j){s.classList.toggle("is",j===i);});
  ROWS.forEach(function(r,j){var q=rows[j];q.v.replaceChildren(vn(o[r.f],r.d));if(r.u)q.v.append(el("small",{text:r.u}));q.g.textContent=diff(r,i);q.b.style.transform="scaleX("+(o[r.f]/r.x).toFixed(3)+")";});}
/* lên thì leo từ từ, xuống thì rơi nhanh dần rồi nảy nhẹ */
function fall(t){return t<.8?t*t/.64:1-Math.sin((t-.8)/.2*Math.PI)*.035;}
function go(i,after){if(cancel)cancel();cancel=null;var a=p,gap=i-a;panel(i);
  function end(){moving=0;p=i;cancel=null;place();if(after)after();}
  if(Math.abs(gap)<.001){end();return;}
  moving=gap;cancel=CN.tween({dur:gap<0?.42+.2*-gap:.35+.42*gap,ease:gap<0?fall:CN.ease.inOut,step:function(k){p=clamp(a+gap*k,0,3);if(k===1)moving=0;place();},done:end});}
function choose(i){if(state!=="done"){lp.stop();state="done";rg.step=1;rg.set(i);}go(i);}

/* ---------- màn mở đầu: leo từ Low lên Extra, ngắm một chút rồi về đứng ở High ---------- */
var tt=0,SEG=.8,HOLD=.38;
var lp=CN.loop(function(dt){tt+=dt;var u=Math.max(0,tt-.9)/(SEG+HOLD),i=Math.floor(u);
  if(i>=3){if(u<3.5){p=3;moving=0;panel(3);place();return;}lp.stop();state="done";rg.step=1;rg.set(HI);go(HI);return;}
  var f=Math.min(1,(u-i)*(SEG+HOLD)/SEG);p=i+CN.ease.inOut(f);moving=tt>.9&&f<1?1:0;if(moving||tt>.9)panel(f<1?i:Math.min(3,i+1));rg.set(p);place();});
function settle(){lp.stop();if(cancel)cancel();cancel=null;state="done";moving=0;p=HI;rg.step=1;rg.set(HI);panel(HI);place();}
function tryAuto(){if(state==="wait"&&on&&near){state="run";tt=0;lp.start();}}
new IntersectionObserver(function(es){var e=es[es.length-1];near=e.intersectionRatio>=.55||e.intersectionRect.height>=innerHeight*.6;tryAuto();},{threshold:[0,.2,.4,.55,.7,.9]}).observe(plot);
/* bấm vào một chặng trên vách cũng được */
svg.addEventListener("click",function(e){var b=svg.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,bi=-1,bd=44;L.forEach(function(o,i){var d=Math.hypot(mx-x(o.c),my-y(o.s));if(d<bd){bd=d;bi=i;}});if(bi>=0){rg.set(bi);choose(bi);}});
if(CN.moving){p=0;rg.step="any";rg.set(0);panel(0);}else settle();
return {
  start:function(){on=true;root.classList.remove("rest");if(state==="run")lp.start();else tryAuto();},
  stop:function(){on=false;root.classList.add("rest");lp.stop();},
  still:function(){if(state!=="done")settle();},
  resize:function(w){root.classList.toggle("wide",w>=900);root.classList.toggle("mid",w>=560&&w<900);var pw=plot.clientWidth;if(pw&&pw!==W)build(pw);}
};
});
