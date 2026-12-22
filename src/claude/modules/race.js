/* ===== CUỘC ĐUA EFFORT =====
   Năm mức của Opus 5.6 làm cùng một việc. Mọi tia tiêu tiền với CÙNG tốc độ (đô-la mỗi giây), tới đúng chi phí của mình thì dừng.
   Cả cảnh là một hàm của thời gian T: render(T). Nhờ vậy tạm dừng, chạy tiếp, xem kết quả ngay đều chính xác. */
CN.module("race",function(root){
"use strict";
var LV=[
  {n:"Low",c:"low",use:"Hỏi nhanh, sửa nhỏ, việc đọc lại được ngay"},
  {n:"Medium",c:"medium",use:"Mức mặc định, hợp với việc hằng ngày có yêu cầu rõ"},
  {n:"High",c:"high",use:"Khi cần kiểm tra kỹ: số\u00a0liệu, văn bản quan trọng"},
  {n:"Extra",c:"extra",use:"Việc khó và dài, chấp nhận tốn khoảng gấp đôi"},
  {n:"Max",c:"max",use:"Bài rất khó, để Claude tự làm một mình. Thử Extra trước"}];
/* số liệu và câu chữ lấy nguyên từ huong-dan-claude.html */
var TESTS={
  aa:{name:"Trí tuệ tổng hợp",score:[59,59,61,62,65],cost:[1.69,1.91,2.54,3.95,12.39],dec:0,near:0,
    take:"Max hơn Medium 6 điểm, nhưng mỗi việc tốn gấp 6,5 lần.",
    src:"Bài thử: Artificial Analysis Intelligence Index v5.1."},
  fc:{name:"Lập trình",score:[56.2,56.0,55.7,57.6,56.0],cost:[1.28,1.35,1.82,3.12,12.68],dec:1,near:2,
    take:"Năm mức gần như bằng điểm nhau, nhưng Max tốn gấp 9,4 lần Medium.",
    src:"Bài thử: FrontierCode 2.0. Các mức cách nhau chưa tới 2 điểm, có thể chỉ là ngẫu nhiên."},
  ms:{name:"Khoa học vật liệu",score:[45.9,46.0,47.8,49.8,56.6],cost:[0.15,0.16,0.20,0.30,3.58],dec:1,near:.5,
    take:"Ở bài này Max hơn hẳn: thêm 10,6 điểm, nhưng tốn gấp 22 lần.",
    src:"Bài thử nội bộ của Anthropic về khoa học vật liệu tính toán."}};
var LEAD=.55, RUN=7.3, TAIL=1.7, HIT=.34;          // giây: châm lửa, tia Max chạy hết, dư âm, từ nút đích tới lúc điểm hiện
var el=CN.el, uid="race"+Math.round(performance.now()), money=function(v){return "$"+CN.vn(v,2);};
function times(k){return (k<1?"bằng ":"gấp ")+CN.vn(k,k>=10?0:1)+" Medium";}
/* lúc tia còn chạy thì làm tròn xuống, để khớp với câu "đủ cho Medium làm mấy việc" bên dưới */
function sofar(k){return times(k>=10?Math.floor(k):Math.floor(k*10)/10);}

/* ---------- dựng khung ---------- */
var key="aa",t=TESTS.aa,tabs={},lanes=[];
var seg=el("div",{"class":"seg",role:"group","aria-label":"Chọn bài thử"},Object.keys(TESTS).map(function(k){
  return tabs[k]=el("button",{type:"button","aria-pressed":String(k===key),text:TESTS[k].name,onclick:function(){byUser=true;setTest(k);play();}});}));
var ico=CN.svg("path",{fill:"currentColor"}),lab=el("span",{text:"Chạy lại"});
var btn=el("button",{type:"button","class":"btn run",onclick:function(){
  if(performance.now()-flip<350)return;byUser=true;if(state==="run")finish();else{pick(-1);play();}}},CN.svg("svg",{width:16,height:16,viewBox:"0 0 16 16","aria-hidden":"true"},ico),lab);
var cv=el("canvas",{"class":"sky","aria-hidden":"true"}),g=cv.getContext("2d");
var box=el("div",{"class":"lanes"},cv);
LV.forEach(function(l,i){
  var o={};
  o.btn=el("button",{type:"button","class":"lv lv-"+l.c,"aria-pressed":"false","aria-label":l.n+", so với Medium",text:l.n,onclick:function(){byUser=true;if(state!=="done")finish(true);pick(sel===i?-1:i);}});
  o.usd=el("b");o.mul=el("span");o.cost=el("div",{"class":"cost"},o.usd,o.mul);
  o.trk=el("div",{"class":"trk","aria-hidden":"true"},o.cost,i===4?el("p",{"class":"cut",text:"Mỗi đoạn bằng tiền một lần chạy Medium"}):null);
  o.num=el("b",{"class":"num"});o.bar=el("i");
  o.pt=el("div",{"class":"pt","aria-hidden":"true"},o.num,el("span",{"class":"rail"},o.bar));
  o.row=el("div",{"class":"lane"},o.btn,el("span",{"class":"use","aria-hidden":"true",text:l.use}),o.trk,o.pt);
  lanes.push(o);box.append(o.row);});
var take=el("p",{"class":"take"}),src=el("span"),live=el("div",{"class":"sr","aria-live":"polite"}),tb=el("tbody");
root.append(
  el("div",{"class":"head"},el("h3",{id:uid,text:"Cùng một việc, Opus\u00a05.6 ở năm mức effort"}),el("div",{"class":"ctl"},seg,btn)),
  el("div",{"class":"cols","aria-hidden":"true"},el("span",{text:"Mức và lúc nên dùng"}),el("span",{text:"Chi phí cho mỗi việc"}),el("span",{text:"Điểm"})),
  box,
  el("div",{"class":"say"},take,el("p",{"class":"hint",text:"Bấm vào một mức để so mức đó với Medium."})),
  el("p",{"class":"note"},src),
  el("div",{"class":"sr"},el("table",{"aria-labelledby":uid},
    el("thead",{},el("tr",{},["Mức","Lúc nên dùng","Chi phí cho mỗi việc","So với Medium","Điểm"].map(function(h){return el("th",{scope:"col",text:h});}))),tb)),
  live);

/* ---------- màu và mẫu ánh sáng vẽ sẵn ---------- */
function hex(v){v=v.replace("#","");if(v.length===3)v=v.replace(/./g,"$&$&");return [0,2,4].map(function(i){return parseInt(v.substr(i,2),16);});}
function css(c,a){return "rgba("+Math.round(c[0])+","+Math.round(c[1])+","+Math.round(c[2])+","+(a==null?1:a)+")";}
function mix(a,b,k){return [0,1,2].map(function(i){return a[i]+(b[i]-a[i])*k;});}
var C=null,S={};
function colors(){C={};["sky","sky-lo","sun","sun-ink","ink","line","bg"].forEach(function(k){C[k]=hex(CN.css(root,"--"+k));});
  S.sky=orb(C.sky);S.sun=orb(C.sun);S.hot=orb(C["sun-ink"]);S.white=orb([255,255,255]);S.wash=wash(C.sun);S.wash2=wash(C.sky);S.band=band(function(){return C.sky;});S.core=band(function(){return [255,255,255];});}
/* đi từ xanh qua trắng, cam nhạt rồi đỏ, như trời rạng sáng: tránh đoạn tím khi trộn thẳng xanh với đỏ */
function heat(u){var a=Math.max(.26,t.cost[3]/t.cost[4]),s=[[0,C.sky],[a,C.sky],[a+(1-a)*.26,mix(C.ink,C.sky,.12)],[a+(1-a)*.5,C["sun-ink"]],[a+(1-a)*.8,C.sun],[1,C.sun]];
  for(var i=1;i<s.length;i++)if(u<=s[i][0])return mix(s[i-1][1],s[i][1],(u-s[i-1][0])/((s[i][0]-s[i-1][0])||1));return C.sun;}
function fall(r){var k=Math.max(0,1-r);return k*k*k*.55+Math.pow(k,9)*.45;}
function px(w,h,f){var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d"),d=x.createImageData(w,h),n=0;
  for(var j=0;j<h;j++)for(var i=0;i<w;i++){var q=f(i,j);d.data[n++]=q[0];d.data[n++]=q[1];d.data[n++]=q[2];d.data[n++]=q[3]*255;}x.putImageData(d,0,0);return c;}
function orb(c){return px(128,128,function(i,j){return [c[0],c[1],c[2],fall(Math.hypot(i-63.5,j-63.5)/64)];});}
/* quầng rộng: rắc nhiễu nhẹ để không lộ vòng khi phóng to trên nền tối */
function wash(c){var n=CN.rng(7);return px(512,256,function(i,j){var a=fall(Math.hypot((i-255.5)/256,(j-127.5)/128));return [c[0],c[1],c[2],a>0?Math.max(0,a+(n()-.5)*.05):0];});}
function band(col){return px(256,64,function(i,j){var c=col(i/255);return [c[0],c[1],c[2],fall(Math.abs(j-31.5)/32)];});}

/* ---------- đo chỗ đứng của từng làn ---------- */
var W=0,H=0,BX=0,BY=34,geo=[],L=0,narrow=false,grads=[];
function measure(){
  var b=box.getBoundingClientRect();if(!b.width)return false;
  if(!C)colors();
  BX=Math.max(0,Math.min(narrow?16:34,Math.floor(b.left),Math.floor(document.documentElement.clientWidth-b.right)));W=Math.round(b.width+BX*2);H=Math.round(b.height+BY*2);
  var r=Math.min(2,devicePixelRatio||1);
  if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r);}
  cv.style.cssText="left:"+-BX+"px;top:"+-BY+"px;width:"+W+"px;height:"+H+"px";g.setTransform(r,0,0,r,0,0);
  geo=lanes.map(function(o){var k=o.trk.getBoundingClientRect(),p=o.pt.getBoundingClientRect();
    return {x:k.left-b.left+BX+(narrow?6:0),y:k.top-b.top+BY+20,r:k.right-b.left+BX,p:p.left-b.left+BX,w:k.width};});
  L=geo[0].w-150;
  paintSetup();return true;}
function paintSetup(){
  S.heat=band(heat);
  grads=geo.map(function(q,i){var len=t.cost[i]/t.cost[4]*L,h=g.createLinearGradient(q.x,0,q.x+len,0),k;
    if(i===4)for(k=0;k<=20;k++)h.addColorStop(k/20,css(k<3?mix(C["sky-lo"],heat(k/20),.4+k*.2):heat(k/20)));
    else{h.addColorStop(0,css(mix(C["sky-lo"],C.sky,.35)));h.addColorStop(1,css(mix(C.sky,C.ink,.18)));}
    return h;});}

/* ---------- vẽ ---------- */
var rnd=CN.rng(56),PH=[],DU=[],i;
for(i=0;i<30;i++)PH.push({p:rnd(),v:.42+rnd()*.3,y:(rnd()-.5)*7,l:10+rnd()*18,a:.35+rnd()*.55});
for(i=0;i<34;i++)DU.push({p:rnd(),v:1+rnd()*1.1,y:(rnd()-.5)*2,x:26+rnd()*64,s:.7+rnd()*1.3});
var dim=[1,1,1,1,1],T=0;
function at(s,x,y,rx,ry,a){if(a<=.003)return;g.globalAlpha=Math.min(1,a);g.drawImage(s,x-rx,y-ry,rx*2,ry*2);}
function smooth(a,b,v){v=CN.clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);}
function rays(x,y,r0,r1,wd,col,a){g.globalAlpha=a;g.fillStyle=col;for(var k=0;k<8;k++){if(k===4||(k===0&&r1>30))continue;   // chừa chỗ cho thân tia và nhãn tiền
  var q=k*Math.PI/4,c=Math.cos(q),s=Math.sin(q);
  g.beginPath();g.moveTo(x+c*r0-s*wd,y+s*r0+c*wd);g.lineTo(x+c*r1,y+s*r1);g.lineTo(x+c*r0+s*wd,y+s*r0-c*wd);g.fill();}}
function bar(x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y-h/2,w,h,[1,r,r,1]);else g.rect(x,y-h/2,w,h);g.fill();}

function draw(){
  var rate=t.cost[4]/RUN,m=Math.max(0,T-LEAD)*rate,base=t.cost[1],i,k,q;
  g.globalCompositeOperation="source-over";g.globalAlpha=1;g.clearRect(0,0,W,H);
  // vạch xuất phát và đường dẫn của từng làn
  var y0=geo[0].y-24,y1=geo[4].y+24,open=smooth(0,LEAD,T);
  for(i=0;i<5;i++){q=geo[i];g.globalAlpha=.6*dim[i];g.fillStyle=css(C.line);
    var lx=q.x+Math.min(t.cost[i],m)/t.cost[4]*L+gap(i)+(narrow?106:112),rx=narrow?q.r:q.p-14;if(rx>lx)g.fillRect(lx,q.y-.5,rx-lx,1);}
  g.globalCompositeOperation="lighter";
  if(!narrow){g.globalAlpha=.5+.4*open;var gl=g.createLinearGradient(0,y0,0,y1);gl.addColorStop(0,css(C.sky,0));gl.addColorStop(.12,css(C.sky));gl.addColorStop(.88,css(C.sky));gl.addColorStop(1,css(C.sky,0));
    g.fillStyle=gl;g.fillRect(geo[0].x-1.5,y0,1.5,y1-y0);}
  for(i=0;i<5;i++){
    q=geo[i];var A=dim[i],full=t.cost[i]/t.cost[4]*L,len=Math.min(full,m/t.cost[4]*L),f=LEAD+t.cost[i]/rate,age=T-f,done=age>=0,x=q.x+len,y=q.y,isMax=i===4;
    var hot=isMax?smooth(t.cost[3]/t.cost[4],.85,len/L):0,set=done?CN.ease.back(Math.min(1,age/.5)):0,live=done?Math.exp(-age*3.2):1;
    // châm lửa ở vạch xuất phát
    var ig=T-i*.07,spark=ig>0?Math.exp(-Math.pow((ig-.16)/.13,2)):0;
    at(S.sky,q.x,y,18+spark*26,18+spark*26,(.35+spark*.8)*A*(len>30&&done?.4:1));
    if(len>.5){
      // quầng sáng quanh tia
      var rad=isMax?CN.lerp(30,46,hot):30;
      g.globalAlpha=A*CN.lerp(.42,.95,live)*(isMax?1:.9);
      if(isMax)g.drawImage(S.heat,0,0,Math.max(1,256*len/L),64,q.x,y-rad,len,rad*2);else g.drawImage(S.band,0,0,256,64,q.x,y-rad,len,rad*2);
      if(narrow){g.save();g.beginPath();g.rect(q.x-rad,y-rad,rad,rad*2);g.clip();at(S.sky,q.x,y,rad,rad,A*CN.lerp(.42,.95,live)*(isMax?1:.9));g.restore();}
      g.save();g.beginPath();g.rect(x,y-rad,rad,rad*2);g.clip();var ga=A*CN.lerp(.42,.95,live)*(isMax?1:.9);
      at(S.sky,x,y,rad,rad,ga*(1-hot));at(S.sun,x,y,rad,rad,ga*hot);g.restore();
      // thân tia
      g.globalCompositeOperation="source-over";g.globalAlpha=A;g.fillStyle=grads[i];
      var hb=CN.lerp(5.5,14,set);bar(q.x,y,len,hb,4);
      g.globalCompositeOperation="lighter";g.globalAlpha=A*CN.lerp(.3,.85,live);
      g.drawImage(S.core,0,0,8,64,q.x,y-hb*.62,len,hb*1.24);
      // hạt sáng chạy trong tia: tiền đang chảy
      if(live>.03)for(k=0;k<(isMax?30:12);k++){var h=PH[k],u=((h.p+T*h.v)%1)*L;if(u<len-4){var fa=Math.min(1,(len-u)/40,u/20);
        at(S.white,q.x+u,y+h.y*.8,h.l*(isMax?1.5:1),2.1,A*h.a*fa*live);}}
      // cắt thành từng đoạn, mỗi đoạn là giá của một lần chạy Medium
      g.globalCompositeOperation="destination-out";g.globalAlpha=1;g.fillStyle="#000";
      var step=base/t.cost[4]*L,cutw=step<14?1.5:2.5;for(k=1;k*step<len-1;k++)g.fillRect(q.x+k*step-cutw/2,y-hb/2-1,cutw,hb+2);
      g.globalCompositeOperation="lighter";
      // vừa qua một đoạn: gợn sáng
      if(isMax){var last=Math.floor(m/base),ta=T-(LEAD+last*base/rate);if(last>0&&last*step<=len+.5&&ta<.55){var e=CN.ease.out(ta/.55);g.globalAlpha=(1-e)*.75;g.strokeStyle=css(heat(last*step/L));g.lineWidth=1.6;
        g.beginPath();g.ellipse(q.x+last*step,y,2+e*7,8+e*20,0,0,7);g.stroke();}}
      // đầu tia
      if(!done||live>.02){var pw=.9+.1*Math.sin(T*23+i),hs=isMax?CN.lerp(1,1.45,hot):1;
        at(S.sky,x,y,46*hs,20*hs,A*live*pw*(1-hot));at(S.sun,x,y,64*hs,34*hs,A*live*pw*hot);at(S.hot,x-6,y,34*hs,16*hs,A*live*pw*hot);
        at(S.white,x-2,y,20*hs,9*hs,A*live);at(S.white,x,y,8*hs,8*hs,A*live);
        at(S.white,x,y,2.2,30*hs*pw,A*live*.9);at(S.hot,x,y,3,40*hs*pw,A*live*hot);}
      // tàn lửa bay ngược khi đã nóng
      if(hot>.05&&live>.05){for(k=0;k<34;k++){var d=DU[k],ag=(T*d.v+d.p)%1;at(S.hot,x-ag*d.x*1.5,y+d.y*(5+ag*26),d.s*5,d.s*3,(1-ag)*(1-ag)*hot*live*A);}}
      // ánh sáng của đầu tia hắt ra xung quanh
      if(live>.02){at(S.wash2,x-40,y,250,110,A*live*.2*(1-hot)*smooth(20,160,len));if(hot>0)at(S.wash,x-60,y,430,170,A*live*.42*hot);}
    }
    if(done){
      // nút đích bừng sáng, tám tia như trên logo
      var col=isMax?C.sun:C.sky,big=isMax?1.75:1,rg=age/(isMax?1.25:.75),pop=CN.ease.back(Math.min(1,age/.42)),R=(isMax?9.5:7.5)*pop;
      at(isMax?S.sun:S.sky,x,y,(34+70*Math.exp(-age*4))*big,(34+70*Math.exp(-age*4))*big,A*(.55+.6*Math.exp(-age*3)));
      if(rg<1){var ee=CN.ease.out(rg);var fd=(1-rg)*(1-rg);g.globalAlpha=A*fd*.8;g.strokeStyle=css(isMax?C["sun-ink"]:C.sky);g.lineWidth=.5+4*fd;g.beginPath();g.arc(x,y,(8+26*ee)*big,0,7);g.stroke();
        rays(x,y,(11+22*ee)*big,(16+42*ee)*big,(.6+2.6*fd)*big,css(isMax?C["sun-ink"]:mix(C.sky,C.ink,.4)),A*Math.min(1,fd*1.6));}
      if(isMax){var gw=Math.exp(-age*1.6);at(S.wash,x-60,y,560,190,A*(.16+.5*gw));}
      g.globalCompositeOperation="source-over";
      if(isMax){var gr=smooth(.12,.7,age);rays(x,y,R+4.5,R+4.5+(narrow?6.5:9)*gr,1.5,css(mix(C.sun,C["sun-ink"],.3)),A*gr);}
      g.globalAlpha=A;g.fillStyle=css(C.bg);g.beginPath();g.arc(x,y,R+2.5,0,7);g.fill();
      g.fillStyle=css(col);g.beginPath();g.arc(x,y,R,0,7);g.fill();
      g.fillStyle=css(isMax?mix(C["sun-ink"],[255,255,255],.55):C.ink);g.beginPath();g.arc(x,y,R*.46,0,7);g.fill();
      g.globalCompositeOperation="lighter";
      // một đốm sáng mang điểm về cột bên phải
      var pu=age/hitAt(i);if(pu>0&&pu<1.25){var pe=CN.ease.inOut(Math.min(1,pu)),xe=(narrow?q.r:q.p-14),xx=CN.lerp(x+R,xe,pe),le=x+gap(i)+(narrow?100:108),pa=(pu<1?1:1-(pu-1)*4)*A*smooth(le-6,le+26,xx);
        at(isMax?S.sun:S.sky,xx,y,30,12,pa);at(S.white,xx,y,10,6,pa);g.globalAlpha=pa*.7;g.fillStyle=css(isMax?C["sun-ink"]:C.sky);var tl=Math.min(xx-le,70);if(tl>0)g.fillRect(xx-tl,y-.8,tl,1.6);}
    }
  }
  g.globalAlpha=1;g.globalCompositeOperation="source-over";
}
function gap(i){return i===4?24+9*smooth(LEAD+RUN*.75,LEAD+RUN,T):24;}
function hitAt(i){return i===4?.62:HIT;}

/* chữ chạy theo tia */
var shown=[],stage="";
function words(){
  var rate=t.cost[4]/RUN,m=Math.max(0,T-LEAD)*rate,base=t.cost[1];
  for(var i=0;i<5;i++){var o=lanes[i],c=Math.min(t.cost[i],m),fin=m>=t.cost[i],k=(fin?t.cost[i]:c)/base;
    o.cost.style.transform="translateX("+((narrow?6:0)+c/t.cost[4]*L+gap(i)).toFixed(1)+"px)";
    var a=money(c),b=fin?(i===1?"mốc so sánh":times(k)):k>=1?sofar(k):"";
    if(o.usd.textContent!==a)o.usd.textContent=a;if(o.mul.textContent!==b)o.mul.textContent=b;
    var on=T>=LEAD+t.cost[i]/rate+hitAt(i);if(on!==shown[i]){shown[i]=on;o.row.classList.toggle("on",on);}
  }
  lanes[4].row.classList.toggle("hot",m>t.cost[3]*1.5);
  var n=Math.floor(Math.min(m,t.cost[4])/base),end=T>=LEAD+RUN+hitAt(4);
  if(end)say(sel<0?t.take:compare(sel),"end"+key+sel);
  else if(m>t.cost[3]*1.12&&n>=2)say("Max vẫn đang chạy. Số tiền đó đủ cho Medium làm "+n+" việc như vậy.","max");
  else say("Cả năm mức nhận cùng một việc. Tia chạy càng dài thì càng tốn.","go");}
function say(s,st){if(take.textContent!==s)take.textContent=s;
  if(st!==stage){stage=st;take.classList.toggle("big",st.slice(0,3)==="end");if(CN.moving&&take.animate)take.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:380,easing:"cubic-bezier(.2,.75,.2,1)"});}}

/* ---------- so một mức với Medium ---------- */
var sel=-1,undim=null;
function compare(i){
  if(i===4)return t.take;if(i===1)return "Medium là mốc so sánh: "+CN.vn(t.score[1],t.dec)+"\u00a0điểm, "+money(t.cost[1])+" mỗi\u00a0việc.";
  var d=+(t.score[i]-t.score[1]).toFixed(1),ad=CN.vn(Math.abs(d),t.dec),k=t.cost[i]/t.cost[1],n=LV[i].n,a;
  if(!d)a=n+" bằng điểm Medium";else if(Math.abs(d)<t.near)a=n+" gần như bằng điểm Medium ("+(d>0?"hơn ":"kém ")+ad+")";else a=n+(d>0?" hơn Medium ":" kém Medium ")+ad+"\u00a0điểm";
  return a+(k<1?", rẻ hơn "+money(t.cost[1]-t.cost[i])+" mỗi việc.":", tốn gấp "+CN.vn(k,1)+" lần.");}
function pick(i){
  sel=i;lanes.forEach(function(o,j){o.btn.setAttribute("aria-pressed",String(j===i));o.row.classList.toggle("sel",j===i);o.row.classList.toggle("dim",i>=0&&j!==i&&j!==1);});
  var from=dim.slice(),to=from.map(function(_,j){return i<0||j===i||j===1?1:.3;});if(undim)undim();
  undim=CN.tween({dur:.28,ease:CN.ease.out,step:function(k){for(var j=0;j<5;j++)dim[j]=CN.lerp(from[j],to[j],k);if(!loop.on)paint();}});
  if(state==="done"){words();if(byUser)live.textContent=take.textContent;}}

/* ---------- chạy, dừng, xem ngay ---------- */
var state="wait",on=false,near=false,byUser=false,flip=0,END=LEAD+RUN+TAIL;
function paint(){if(geo.length)draw();}
function render(){if(!geo.length&&!measure())return;draw();words();}
var loop=CN.loop(function(dt){T+=dt;if(T>=END)finish();else render();});
function label(s){var run=s==="Chạy lại";ico.setAttribute("d",run?"M4 2.2v11.6a.8.8 0 0 0 1.2.7l9.2-5.8a.8.8 0 0 0 0-1.4L5.200 1.500A.8.8 0 0 0 4 2.200z":"M1.500 3v10a.7.7 0 0 0 1.100.6L8 9.300V13a.7.7 0 0 0 1.100.6l5.900-5a.8.8 0 0 0 0-1.200l-5.900-5A.7.7 0 0 0 8 3v3.700L2.600 2.400A.7.7 0 0 0 1.500 3z");
  if(lab.textContent!==s){lab.textContent=s;flip=performance.now();}}
function setTest(k){key=k;t=TESTS[k];pick(-1);for(var n in tabs)tabs[n].setAttribute("aria-pressed",String(n===k));
  var top=Math.max.apply(null,t.score);
  lanes.forEach(function(o,i){o.num.textContent=CN.vn(t.score[i],t.dec);o.bar.style.width=(t.score[i]/top*100).toFixed(1)+"%";});
  src.textContent=t.src+" Hình chỉ so chi phí, không so thời gian chờ.";
  tb.replaceChildren.apply(tb,LV.map(function(l,i){return el("tr",{},el("th",{scope:"row",text:l.n}),el("td",{text:l.use}),el("td",{text:money(t.cost[i])}),el("td",{text:i===1?"mốc so sánh":times(t.cost[i]/t.cost[1])}),el("td",{text:CN.vn(t.score[i],t.dec)}));}));
  if(geo.length)paintSetup();}
function play(){
  if(!CN.moving){finish();return;}
  T=0;state="run";root.classList.remove("done");label("Xem kết quả ngay");live.textContent="";render();if(on)loop.start();}
function finish(quiet){loop.stop();T=END;state="done";root.classList.add("done");label("Chạy lại");render();if(byUser&&!quiet)live.textContent="Bài thử "+t.name+". "+t.take;}
function tryAuto(){if(state==="wait"&&on&&near)play();}
/* chỉ tự chạy khi phần lớn đường đua đã hiện ra, để người xem không lỡ đoạn đầu */
new IntersectionObserver(function(es){var e=es[es.length-1];near=e.intersectionRatio>=.55||e.intersectionRect.height>=innerHeight*.6;tryAuto();},{threshold:[0,.15,.3,.45,.55,.7,.85,1]}).observe(box);
new ResizeObserver(function(){if(measure())render();}).observe(box);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(measure())render();});
addEventListener("beforeprint",function(){if(state!=="done")finish();});
setTest("aa");
return {
  start:function(){on=true;if(state==="run")loop.start();else tryAuto();},
  stop:function(){on=false;loop.stop();},
  still:function(){finish();},
  resize:function(w){narrow=w<700;root.classList.toggle("narrow",narrow);root.classList.toggle("mid",w>=700&&w<940);if(measure())render();}
};
});
