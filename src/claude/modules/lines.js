/* ===== EFFORT KÉO ĐIỂM LÊN BAO NHIÊU? =====
   Ba model, năm mức effort. Kéo nút effort: vùng tô phía trên mức Low lớn dần đúng bằng số điểm vừa tăng thêm. */
CN.module("lines",function(root){
"use strict";
var el=CN.el,sv=CN.svg,vn=function(v){return CN.vn(v,1);};
var LV=[["Low","low"],["Medium","medium"],["High","high"],["Extra","extra"],["Max","max"]];
/* điểm FrontierCode 2.0, lấy nguyên từ bảng trong huong-dan-claude.html */
var M=[{n:"Opus 5.6",k:"a",d:[56.2,56.0,55.7,57.6,56.0]},{n:"Sonnet 5.6",k:"b",d:[42.1,46.6,49.5,52.1,52.0]},{n:"Opus 5.5",k:"c",d:[14.8,31.4,36.3,44.7,47.3]}];
var HERO=2,GMAX=32.5,uid="ln"+Math.round(performance.now());
function gain(m,i){return +(m.d[i]-m.d[0]).toFixed(1);}
function gtext(m,i){var d=gain(m,i),a=vn(Math.abs(d));if(!i)return "điểm xuất phát";
  if(Math.abs(d)<2)return "gần như không đổi ("+(d<0?"kém ":"thêm ")+a+")";return "thêm "+a+" điểm so với Low";}

/* ---------- khung ---------- */
var svg=sv("svg",{"class":"ch","aria-hidden":"true"}),plot=el("div",{"class":"plot"},svg),names=[];
var rg=CN.range({min:0,max:4,step:1,value:4,label:"Mức effort",text:function(i){i=Math.round(i);return LV[i][0]+". "+M.map(function(m){return m.n+": "+vn(m.d[i])+" điểm";}).join(", ");},input:function(i){i=Math.round(i);user();rg.set(i);go(i);}});
plot.append(rg);
LV.forEach(function(l,i){var s=el("span",{"class":"ax lv-"+l[1],"aria-hidden":"true",text:l[0],onclick:function(){user();rg.set(i);go(i);}});names.push(s);plot.append(s);});
var lvl=el("b",{"class":"lvl"}),rows=M.map(function(m){
  var o={v:el("b",{"class":"v"}),g:el("span",{"class":"g"}),b:el("i")};
  o.row=el("div",{"class":"row k-"+m.k},el("span",{"class":"nm"},el("span",{"class":"key"}),m.n),o.v,o.g,el("span",{"class":"rail"},o.b));return o;});
var read=el("div",{"class":"read","aria-hidden":"true"},el("p",{"class":"at"},"Ở mức ",lvl),rows.map(function(o){return o.row;}));
root.append(
  el("h4",{"class":"ti",id:uid,text:"Model còn chỗ tiến bộ thì effort mới kéo điểm lên"}),
  el("p",{"class":"sub",text:"Kéo nút effort từ Low lên Max. Vùng tô là số điểm tăng thêm so với Low."}),
  el("div",{"class":"in"},plot,read),
  el("p",{"class":"note"},"Điểm lập trình, bài thử FrontierCode 2.0. Điểm do ",el("a",{href:"https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6",text:"Anthropic công bố ngày 21/12/2026"}),", không kèm sai số."),
  el("div",{"class":"sr"},el("table",{},el("caption",{text:"Điểm lập trình (FrontierCode 2.0) theo mức effort"}),
    el("thead",{},el("tr",{},el("th",{scope:"col",text:"Model"}),LV.map(function(l){return el("th",{scope:"col",text:l[0]});}))),
    el("tbody",{},M.map(function(m){return el("tr",{},el("th",{scope:"row",text:m.n}),m.d.map(function(v){return el("td",{text:vn(v)});}));})))));

/* ---------- vẽ biểu đồ theo bề ngang thật ---------- */
var W=0,H=0,X=[],X0=0,ST=0,Y0=0,PH=0,ref={},narrow=false;
function y(v){return Y0-v/60*PH;}
function val(m,p){var i=Math.min(3,Math.floor(p)),f=p-i;return m.d[i]+(m.d[i+1]-m.d[i])*f;}
function build(w){
  narrow=w<620;W=w;var mr=narrow?86:132,ml=narrow?26:34;PH=narrow?290:372;Y0=PH+(narrow?26:30);H=Y0+58;
  X0=ml+(narrow?14:26);ST=(W-mr-X0)/4;X=[0,1,2,3,4].map(function(i){return X0+i*ST;});
  svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.setAttribute("width",W);svg.setAttribute("height",H);svg.replaceChildren();
  var df=sv("defs",{});svg.append(df);
  M.forEach(function(m){df.append(sv("linearGradient",{id:uid+m.k,x1:0,x2:0,y1:0,y2:1},sv("stop",{offset:0,"class":"st-"+m.k,"stop-opacity":m.k==="c"?.42:.34}),sv("stop",{offset:1,"class":"st-"+m.k,"stop-opacity":m.k==="c"?.07:.1})));});
  df.append(sv("linearGradient",{id:uid+"x",gradientUnits:"userSpaceOnUse",x1:0,x2:0,y1:y(60),y2:Y0+22},sv("stop",{offset:0,"class":"st-a","stop-opacity":0}),sv("stop",{offset:.12,"class":"st-a","stop-opacity":.55}),sv("stop",{offset:1,"class":"st-a","stop-opacity":.95})));
  ref.cr=sv("rect",{x:0,y:0,width:0,height:H});ref.ca=sv("rect",{x:X0,y:0,width:0,height:H});
  df.append(sv("clipPath",{id:uid+"-rev"},ref.cr),sv("clipPath",{id:uid+"-up"},ref.ca));
  [0,20,40,60].forEach(function(v){svg.append(sv("line",{"class":v?"gr":"gr z",x1:ml,x2:W-mr+(narrow?6:14),y1:y(v),y2:y(v)}),sv("text",{"class":"tk",x:ml-8,y:y(v)+4.5,"text-anchor":"end",text:v}));});
  // vùng tăng được: từ mức Low của chính model đó lên tới đường điểm
  var ga=sv("g",{"clip-path":"url(#"+uid+"-up)"});
  M.forEach(function(m){var b=y(m.d[0]);ga.append(sv("path",{d:"M"+X[0]+" "+b+m.d.map(function(v,i){return "L"+X[i]+" "+y(v);}).join("")+"L"+X[4]+" "+b+"Z",fill:"url(#"+uid+m.k+")"}));});
  svg.append(ga);
  ref.base=sv("line",{"class":"base",x1:X0,x2:X0,y1:y(M[HERO].d[0]),y2:y(M[HERO].d[0])});
  ref.cross=sv("rect",{"class":"cross",y:y(60)-8,width:1.5,height:Y0+22-y(60)+8,fill:"url(#"+uid+"x)"});
  ref.br=sv("line",{"class":"br"});svg.append(ref.base,ref.cross,ref.br);
  var gl=sv("g",{"clip-path":"url(#"+uid+"-rev)"});ref.dots=[];
  M.forEach(function(m){var d="M"+m.d.map(function(v,i){return X[i]+" "+y(v);}).join("L");gl.append(sv("path",{"class":"gw w2 s-"+m.k,d:d}),sv("path",{"class":"gw s-"+m.k,d:d}),sv("path",{"class":"ln s-"+m.k,d:d}));});
  svg.append(gl);
  M.forEach(function(m){ref.dots.push(m.d.map(function(v,i){var c=sv("circle",{"class":"dt f-"+m.k,cx:X[i],cy:y(v),r:narrow?4:4.5});svg.append(c);return c;}));});
  ref.cur=M.map(function(m){var o={h:sv("circle",{"class":"halo f-"+m.k,r:narrow?12:15}),c:sv("circle",{"class":"cur f-"+m.k,r:narrow?6.5:7.5})};svg.append(o.h,o.c);return o;});
  // tên ngay cuối đường
  ref.end=M.map(function(m){var g=sv("text",{"class":"en",x:X[4]+(narrow?13:18),y:y(m.d[4])+5},sv("tspan",{"class":"en-n",text:m.n}));if(!narrow)g.append(sv("tspan",{"class":"en-v",dx:8,text:vn(m.d[4])}));svg.append(g);return g;});
  ref.flat=sv("text",{"class":"an",x:X0+(narrow?12:ST/2),"text-anchor":narrow?"start":"middle",y:y(55.7)+(narrow?18:22),text:"gần như đi ngang"});
  ref.big=sv("text",{"class":"big"});ref.unit=sv("text",{"class":"an",text:"điểm"});
  svg.append(ref.flat,ref.big,ref.unit);
  // nút kéo nằm đúng dưới trục: tâm nút trùng với năm mức
  rg.style.left=(X0-12)+"px";rg.style.width=(ST*4+24)+"px";rg.style.top=(Y0+0)+"px";
  names.forEach(function(s,i){s.style.left=X[i]+"px";s.style.top=(Y0+40)+"px";});
  plot.style.height=(Y0+76)+"px";
  place();}

/* ---------- trạng thái: p = vị trí nút effort (0..4), rev = đường đã vẽ tới đâu ---------- */
var p=4,rev=0,lev=-1,state="wait",cancel=null;
function place(){
  if(!W)return;var x=X0+p*ST,xr=X0+rev*ST,i;
  ref.cr.setAttribute("width",rev>=4?W:Math.max(0,xr));ref.ca.setAttribute("width",Math.max(0,x-X0));
  ref.cross.setAttribute("x",x-.75);
  M.forEach(function(m,j){var yy=y(val(m,p));ref.cur[j].h.setAttribute("cx",x);ref.cur[j].h.setAttribute("cy",yy);ref.cur[j].c.setAttribute("cx",x);ref.cur[j].c.setAttribute("cy",yy);
    for(i=0;i<5;i++)ref.dots[j][i].style.opacity=i<=rev+.02?1:0;ref.end[j].style.opacity=rev>=3.98?1:0;});
  var h=M[HERO],yb=y(h.d[0]),yt=y(val(h,p)),near=Math.round(p),g=gain(h,near);
  ref.base.setAttribute("x2",x);
  ref.br.setAttribute("x1",x);ref.br.setAttribute("x2",x);ref.br.setAttribute("y1",yb);ref.br.setAttribute("y2",Math.min(yb,yt+(narrow?7:8)));
  var show=near>0&&Math.abs(p-near)<.3&&state!=="wait",my=(yb+yt)/2;
  ref.big.textContent="+"+vn(g);ref.big.setAttribute("x",x+(narrow?9:14));ref.big.setAttribute("y",my+(narrow?6:8));
  ref.unit.setAttribute("x",x+(narrow?10:16));ref.unit.setAttribute("y",my+(narrow?23:29));
  ref.big.style.opacity=ref.unit.style.opacity=show?1:0;
  ref.flat.style.opacity=rev>1.6?1:0;}
function panel(i){if(i===lev)return;lev=i;lvl.textContent=LV[i][0];lvl.className="lvl lv-"+LV[i][1];
  names.forEach(function(s,j){s.classList.toggle("is",j===i);});
  M.forEach(function(m,j){var o=rows[j];o.v.textContent=vn(m.d[i]);o.g.textContent=gtext(m,i);o.b.style.transform="scaleX("+Math.max(0,gain(m,i)/GMAX).toFixed(3)+")";});}
function go(i){
  if(cancel)cancel();var a=p,far=Math.abs(i-a);panel(i);
  if(far<.001){p=i;place();return;}
  cancel=CN.tween({dur:.22+far*.09,ease:CN.ease.out,step:function(k){p=a+(i-a)*k;place();}});}
function user(){if(state==="run"||state==="wait")settle();}

/* ---------- màn mở đầu: nút effort tự đi từ Low lên Max, đường vẽ theo, dừng nhẹ ở từng mức ---------- */
var T=0,on=false,near=false,SEG=.62,HOLD=.16;
var loop=CN.loop(function(dt){T+=dt;var u=Math.max(0,T-.5)/(SEG+HOLD),i=Math.floor(u),f=(u-i)*(SEG+HOLD)/SEG;
  if(i>=4){settle();return;}
  p=rev=i+CN.ease.inOut(Math.min(1,f));rg.set(p);panel(Math.floor(p+.04));place();});
function settle(){loop.stop();state="done";root.classList.add("done");p=rev=4;rg.step=1;rg.set(4);panel(4);place();}
function reset(){p=rev=0;rg.step="any";rg.set(0);panel(0);place();}
function tryAuto(){if(state==="wait"&&on&&near){state="run";T=0;loop.start();}}
new IntersectionObserver(function(es){var e=es[es.length-1];near=e.intersectionRatio>=.55||e.intersectionRect.height>=innerHeight*.6;tryAuto();},{threshold:[0,.2,.4,.55,.7,.9]}).observe(plot);

/* rê hoặc chạm trên biểu đồ: nhảy tới mức gần nhất */
function hit(e){var b=svg.getBoundingClientRect(),i=CN.clamp(Math.round((e.clientX-b.left-X0)/ST),0,4);if(+rg.value!==i||state!=="done"){user();rg.set(i);go(i);}}
svg.addEventListener("pointermove",function(e){if(e.pointerType==="mouse"&&state!=="done")return;hit(e);});
svg.addEventListener("pointerdown",hit);
addEventListener("beforeprint",function(){if(state!=="done")settle();});
if(CN.moving)reset();else settle();
return {
  start:function(){on=true;if(state==="run")loop.start();else tryAuto();},
  stop:function(){on=false;loop.stop();},
  still:function(){if(state!=="done")settle();},
  resize:function(w){root.classList.toggle("wide",w>=880);root.classList.toggle("mid",w>=560&&w<880);var pw=plot.clientWidth;if(pw&&pw!==W)build(pw);}
};
});
