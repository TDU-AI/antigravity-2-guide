/* ===== CÔNG TẮC "HELP IMPROVE OUR AI MODELS" =====
   Lưới 60 ô là 60 tháng (5 năm), đúng tỉ lệ: tắt thì chỉ sáng một ô (30 ngày), bật thì sáng hết 60 ô.
   Bật còn mở cổng cho cuộc chat chảy sang chỗ huấn luyện AI; tắt thì cổng khép lại. */
CN.module("luu",function(root){
"use strict";
var E=CN.el,S=CN.svg,clamp=CN.clamp,lerp=CN.lerp;

/* ---------- mục cài đặt ---------- */
var head=E("p",{"class":"lu-h"}),say=E("p",{"class":"sr","aria-live":"polite"});
var sw=E("button",{type:"button","class":"sw",role:"switch","aria-checked":"true",onclick:function(){hold();set(!on,true);}},E("span",{text:"Help Improve our AI models"}),E("i",{"aria-hidden":"true"}));
var gear=S("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},S("circle",{cx:12,cy:12,r:7.4}),S("circle",{cx:12,cy:12,r:10,"class":"te"}),S("circle",{cx:12,cy:12,r:2.6,"class":"ho"}));
var card=E("div",{"class":"set"},E("p",{"class":"path"},gear,E("span",{text:"Settings"}),S("svg",{viewBox:"0 0 10 16","class":"ch","aria-hidden":"true"},S("path",{d:"M2 2l6 6-6 6"})),E("b",{text:"Privacy"})),sw);
var lOn=E("li",{"class":"l1"},E("b",{text:"Bật"}),E("span",{text:"Cho phép dùng cuộc chat để huấn luyện và lưu tới 5 năm."})),
  lOff=E("li",{"class":"l0"},E("b",{text:"Tắt"}),E("span",{text:"Không dùng để huấn luyện, hệ thống lưu 30 ngày. Cuộc chat trong danh sách của bạn vẫn còn tới khi bạn tự xóa."}));
var side=E("div",{"class":"side"},card,E("ul",{"class":"two2"},lOn,lOff));
var svg=S("svg",{"class":"dg",role:"img"}),stage=E("div",{"class":"st"},svg);
root.append(head,E("div",{"class":"lay"},side,stage),
  E("p",{"class":"note",text:"Công tắc này dành cho gói cá nhân: Free, Pro, Max, Ultra. Gói Team, Enterprise, Education mặc định không dùng dữ liệu để huấn luyện."}),say);

/* ---------- sơ đồ, vẽ theo bề rộng thật ---------- */
var N={},G=null,on=true,fill=CN.moving?1:60,open=1;
function tube(d,c){return S("g",{"class":"tb "+c},S("path",{d:d,"class":"t1"}),S("path",{d:d,"class":"t2"}),S("path",{d:d,"class":"t3"}));}
function T(x,y,s,c,a){return S("text",{x:x,y:y,"class":c,"text-anchor":a||"start",text:s});}
function blade(o,r){ /* cùng phép tính màn trập với cổng quyền */
  var a=o*r*.995,q=Math.PI/4,A=-Math.acos(clamp(a/r,-1,1)),B,vx,vy,p;
  if(a/Math.cos(q/2)<r){B=q+A;vx=a;vy=(a-a*Math.cos(q))/Math.sin(q);}else{B=-A;vx=Math.cos(B)*r;vy=Math.sin(B)*r;}
  p="M"+vx.toFixed(2)+" "+vy.toFixed(2);for(var i=0;i<=8;i++){var u=lerp(A,B,i/8);p+=" L"+(Math.cos(u)*r).toFixed(2)+" "+(Math.sin(u)*r).toFixed(2);}return p+"Z";}
function gate(o){open=o;var d=blade(o,G.gr-6);N.bl.forEach(function(b){b.setAttribute("d",d);});N.blg.setAttribute("transform","rotate("+((1-o)*54).toFixed(1)+")");N.blg.style.display=o>.985?"none":"";}
function cells(n){fill=n;for(var i=0;i<60;i++){var v=clamp(n-i,0,1);if(N.lit[i]._v!==v){N.lit[i]._v=v;N.lit[i].style.opacity=v;}}}
function build(w){
  var nar=w<560,r=nar?33:40,lb=nar?46:58,p=(w-lb+(nar?4:6))/12,cw=p-(nar?4:6),ch=nar?22:25,py=ch+(nar?5:7),sx=lb+cw/2+(nar?14:0),cy=nar?64:46,tx=w-r-5,mx=(sx+tx)/2,gy=cy+r+(nar?42:46),H=gy+py*5;
  G={gr:nar?21:25};svg.replaceChildren();svg.setAttribute("viewBox","0 0 "+w+" "+H);svg.setAttribute("width",w);svg.setAttribute("height",H);
  var pT="M"+sx+" "+cy+"H"+tx,pS="M"+sx+" "+cy+"V"+(gy-3);
  svg.append(tube(pT,"tt"),S("path",{d:pT,"class":"fl red"}),tube(pS,"ts"),S("path",{d:pS,"class":"fl"}));
  // cổng giữa đường sang chỗ huấn luyện
  N.bl=[];N.blg=S("g");for(var i=0;i<8;i++){var b=S("path",{"class":"bl b"+(i%2)});N.bl.push(b);N.blg.append(S("g",{transform:"rotate("+i*45+")"},b));}
  svg.append(S("g",{transform:"translate("+mx+" "+cy+")"},S("circle",{r:G.gr-3,"class":"ho"}),S("path",{d:"M"+-(G.gr-4)+" 0H"+(G.gr-4),"class":"fl red"}),N.blg,S("circle",{r:G.gr-3,"class":"gn"}),S("circle",{r:G.gr-7.5,"class":"gi"})));
  // cuộc chat của bạn
  svg.append(S("g",{transform:"translate("+sx+" "+cy+") scale("+r/40+")"},S("circle",{r:40,"class":"disc"}),S("circle",{r:32,"class":"beads"}),
    S("path",{"class":"c1",d:"M-15-17H8a6 6 0 0 1 6 6v3a6 6 0 0 1-6 6H-15a6 6 0 0 1-6-6v-9z"}),S("path",{"class":"c2",d:"M-8 4H15a6 6 0 0 1 6 6v9H-8a6 6 0 0 1-6-6v-3a6 6 0 0 1 6-6z"})));
  // huấn luyện AI: ba lớp nút nối nhau
  var L=[[-17,[-10,10]],[0,[-18,0,18]],[17,[-10,10]]],g=S("g",{"class":"ai",transform:"translate("+tx+" "+cy+") scale("+r/40+")"},S("circle",{r:40,"class":"disc"}));
  [0,1].forEach(function(j){L[j][1].forEach(function(a){L[j+1][1].forEach(function(c){g.append(S("path",{d:"M"+L[j][0]+" "+a+"L"+L[j+1][0]+" "+c,"class":"wi"}));});});});
  L.forEach(function(l,j){l[1].forEach(function(a){g.append(S("circle",{cx:l[0],cy:a,r:5,"class":"no",style:{"--d":j*.28+"s"}}));});});svg.append(g);
  if(nar)svg.append(T(0,16,"Cuộc chat của bạn","lb"),T(w,16,"Huấn luyện AI","lb ai-t","end"));
  else svg.append(T(sx+r+12,cy-22,"Cuộc chat của bạn","lb"),T(tx-r-12,cy-22,"Huấn luyện AI","lb ai-t","end"));
  N.sent=T(mx+G.gr+12,cy+36,"","lb s2");if(!nar)svg.append(N.sent);
  // lưới 60 tháng
  N.big=T(sx+(nar?22:24),gy-(nar?13:15),"","big");svg.append(N.big,T(w,gy-(nar?13:15),"Mỗi ô là một tháng","sm","end"));
  N.lit=[];for(var y=0;y<5;y++){svg.append(T(0,gy+y*py+ch/2+5,"Năm "+(y+1),"sm"));
    for(var x=0;x<12;x++){var n=y*12+x,o={x:(lb+x*p).toFixed(1),y:gy+y*py,width:cw.toFixed(1),height:ch,rx:5},c=S("rect",o);c.setAttribute("class","lit");c.style.fill=n?"color-mix(in srgb,var(--sun) "+Math.round(48+52*clamp(n/11,0,1))+"%,var(--bg))":"var(--sky)";
      svg.append(S("rect",Object.assign({"class":"off"},o)),c);N.lit.push(c);}}
  cells(fill);gate(open);words();}
function words(){root.classList.toggle("isoff",!on);sw.setAttribute("aria-checked",String(on));
  head.textContent=on?"Đang bật: lưu tới 5 năm, được dùng để huấn luyện.":"Đã tắt: hệ thống lưu 30 ngày, không dùng để huấn luyện.";
  if(N.big){N.big.textContent=on?"Lưu tới 5 năm":"Lưu 30 ngày";N.sent.textContent=on?"Cổng mở":"Cổng đóng";}
  svg.setAttribute("aria-label","Sơ đồ: 60 ô là 60 tháng. "+(on?"Đang bật: cả 60 ô đều sáng, cuộc chat được lưu tới 5 năm và chảy sang chỗ huấn luyện AI.":"Đã tắt: chỉ một ô sáng, hệ thống lưu 30 ngày, đường sang chỗ huấn luyện AI đã khép."));}

/* ---------- gạt ---------- */
var stop=null;
function run(to,dur){if(stop)stop();var a=fill,o=open,z=to?1:0;stop=CN.tween({dur:dur,ease:function(t){return t;},step:function(t){cells(lerp(a,to?60:1,CN.ease.inOut(t)));gate(lerp(o,z,CN.ease.out(clamp(t*2.2,0,1))));},done:function(){stop=null;}});}
function set(v,user){on=v;words();if(user)say.textContent=head.textContent;run(v,v?1.9:1.3);}

/* ---------- mở đầu bật, rồi tự gạt sang tắt một lần nếu bạn chưa chạm ---------- */
var touched=false,live=false,vis=false,tm=0,step=0;
function hold(){touched=true;clearTimeout(tm);tm=0;}
function auto(){if(!live||!vis||touched||tm||step>1)return;
  if(step===0){step=1;run(true,1.9);}
  tm=setTimeout(function(){tm=0;if(touched||!live||!CN.moving)return;step=2;sw.classList.add("tap");setTimeout(function(){sw.classList.remove("tap");},700);set(false);},4300);}
new IntersectionObserver(function(es){var e=es[es.length-1];vis=e.isIntersecting&&e.intersectionRatio>.6;auto();},{threshold:[.4,.65,.9]}).observe(stage);
return {start:function(){live=true;root.classList.add("run");auto();},stop:function(){live=false;clearTimeout(tm);tm=0;root.classList.remove("run");},
  still:function(){if(stop){stop();stop=null;}cells(on?60:1);gate(on?1:0);},
  resize:function(w){root.classList.toggle("slim",w<900);root.classList.toggle("small",w<560);build(stage.clientWidth);}};
});
