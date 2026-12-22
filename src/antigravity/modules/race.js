/* ===== CUỘC ĐUA BỐN MODEL =====
   Bốn model Gemini làm cùng một việc, cùng một mức suy luận. Cả bốn xuất phát một lúc và chạy theo CÙNG một đồng hồ (phút thật thu nhỏ lại):
   tia dài theo số tiền đã tiêu, mặt đồng hồ tô theo số phút đã làm. Ai xong thì dừng ở đúng tiền và đúng phút của mình.
   Hai mức dùng chung thước tiền, nên cùng độ dài, cùng màu là cùng số tiền.
   Cả cảnh là một hàm của thời gian T: render(T). Nhờ vậy tạm dừng, chạy tiếp, xem kết quả ngay đều chính xác. */
CN.module("race",function(root){
"use strict";
var LV=[
  {n:"Helium",c:"he",pay:0,use:"Nhanh, hợp với việc hằng ngày"},
  {n:"Hydrogen",c:"hy",pay:0,use:"Dự phòng cho Helium"},
  {n:"Neon",c:"ne",pay:1,use:"Một model giỏi, làm trọn cả việc"},
  {n:"Carbon",c:"ca",pay:1,use:"Việc rất khó, bước nào cũng nghĩ sâu"}],N=LV.length;
/* số liệu: Artificial Analysis, bài thử lập trình trên Antigravity, 22/12/2026. Mảng xếp theo thứ tự LV; null: không có mức đó. hot: làn tốn nhất */
var TESTS={
  high:{name:"High",score:[46.9,50.4,55.2,55.5],cost:[1.27,2.25,4.10,9.75],min:[13.8,19.0,23.3,33.6],hot:3,go:"Cả bốn model",
    take:"Carbon hơn Helium 8,6 điểm, nhưng mỗi việc tốn gấp 7,7 lần."},
  extra:{name:"Extra",score:[50.1,52.3,58.8,null],cost:[1.72,4.42,6.86,null],min:[15.7,32.0,30.5,null],hot:2,go:"Ba model",
    take:"Neon hơn Helium 8,7 điểm, nhưng mỗi việc tốn gấp 4 lần."}};
var CAP=9.75, WARM=4.10/CAP;                       // thước tiền chung; tới giá của Neon High thì tia bắt đầu nóng
var LEAD=.55, MPS=4.4, TAIL=1.7, HIT=.34;          // giây châm lửa, số phút thật trong một giây hình, dư âm, từ nút đích tới lúc điểm hiện
var el=CN.el, S_=CN.svg, money=function(v){return "$"+CN.vn(v,2);}, d1=function(v){return CN.vn(v,1);}, gon=function(v){return d1(v).replace(/,0$/,"");};
function times(k){return "gấp "+gon(k)+" lần Helium";}
/* lúc tia còn chạy thì làm tròn xuống, để khớp với câu "đủ cho Helium làm mấy việc" bên dưới */
function sofar(k){return times(Math.floor(k*10)/10);}

/* ---------- dựng khung ---------- */
var key="high",t=TESTS.high,tabs={},lanes=[];
var seg=el("div",{"class":"seg",role:"group","aria-label":"Chọn mức suy luận chung"},Object.keys(TESTS).map(function(k){
  return tabs[k]=el("button",{type:"button","aria-pressed":String(k===key),text:"Cùng mức "+TESTS[k].name,onclick:function(){byUser=true;setTest(k);play();}});}));
var ico=S_("path",{fill:"currentColor"}),lab=el("span");
var btn=el("button",{type:"button","class":"btn run",onclick:function(){
  if(performance.now()-flip<350)return;byUser=true;if(state==="run")finish();else{pick(-1);play();}}},S_("svg",{width:16,height:16,viewBox:"0 0 16 16","aria-hidden":"true"},ico),lab);
var cv=el("canvas",{"class":"sky","aria-hidden":"true"}),g=cv.getContext("2d");
var box=el("div",{"class":"lanes"},cv);
LV.forEach(function(l,i){
  var o={},k;
  o.btn=el("button",{type:"button","class":"lv lv-"+l.c,"aria-pressed":"false","aria-label":l.n+(i?", so với Helium":", mốc so sánh"),text:l.n,onclick:function(){byUser=true;if(state!=="done")finish(true);pick(sel===i?-1:i);}});
  o.usd=el("b");o.mul=el("span");o.cost=el("div",{"class":"cost"},o.usd,o.mul);
  o.trk=el("div",{"class":"trk","aria-hidden":"true"},o.cost,el("p",{"class":"cut",text:"Mỗi đoạn bằng tiền một lần chạy Helium"}),el("p",{"class":"none",text:l.n+" không có mức Extra"}));
  // mặt đồng hồ: một vòng là 60 phút
  o.pie=S_("path",{"class":"pie"});o.hand=S_("line",{"class":"hand",x1:0,y1:0,x2:0,y2:-13});var tick=S_("g",{"class":"tick"});
  for(k=0;k<12;k++)tick.append(S_("line",{x1:0,y1:-15.5,x2:0,y2:k%3?-13.8:-12.4,transform:"rotate("+k*30+")"}));
  o.mn=el("b");
  o.tm=el("div",{"class":"tm","aria-hidden":"true"},S_("svg",{viewBox:"-19 -19 38 38"},S_("circle",{"class":"face",r:17.4}),o.pie,tick,o.hand,S_("circle",{"class":"pin",r:2})),el("span",{},o.mn,"phút"));
  o.num=el("b",{"class":"num"});o.bar=el("i");
  o.pt=el("div",{"class":"pt","aria-hidden":"true"},o.num,el("span",{"class":"rail"},o.bar));
  o.row=el("div",{"class":"lane"},o.btn,el("span",{"class":"use"},el("span",{"class":"tag"+(l.pay?" pay":""),text:l.pay?"Trả phí":"Mọi gói"}),l.use),o.trk,o.tm,o.pt);
  lanes.push(o);box.append(o.row);});
var take=el("p",{"class":"take"}),live=el("div",{"class":"sr","aria-live":"polite"});
root.append(
  el("div",{"class":"head"},el("div",{"class":"ctl"},el("span",{"class":"lead",text:"Cho các model nghĩ kỹ như nhau:"}),seg),btn),
  el("div",{"class":"cols","aria-hidden":"true"},["Model","Chi phí mỗi việc (giá trả theo lượt)","Thời gian","Điểm"].map(function(h){return el("span",{text:h});})),
  box,
  el("div",{"class":"say"},take,el("p",{"class":"hint",text:"Bấm vào một model để so với Helium."})),
  el("p",{"class":"note",text:"Mỗi vòng đồng hồ là 60 phút. Hình giả định tiền tiêu đều trong lúc làm. Số liệu: Artificial Analysis, 22/12/2026."}),
  el("div",{"class":"sr"},el("table",{"aria-label":"Điểm, chi phí, thời gian mỗi việc của bốn model"},
    el("thead",{},el("tr",{},["Model","Gói","Mức suy luận","Điểm","Chi phí mỗi việc","So với Helium cùng mức","Thời gian mỗi việc"].map(function(h){return el("th",{scope:"col",text:h});}))),
    el("tbody",{},[].concat.apply([],Object.keys(TESTS).map(function(q){var s=TESTS[q];return LV.map(function(l,i){var no=s.cost[i]==null;
      return el("tr",{},el("th",{scope:"row",text:l.n}),el("td",{text:l.pay?"Trả phí":"Mọi gói"}),el("td",{text:s.name}),
        no?el("td",{colspan:4,text:"Không có mức Extra"}):[el("td",{text:d1(s.score[i])}),el("td",{text:money(s.cost[i])}),el("td",{text:i?times(s.cost[i]/s.cost[0]):"mốc so sánh"}),el("td",{text:d1(s.min[i])+" phút"})]);});}))))),
  live);

/* ---------- màu và mẫu ánh sáng vẽ sẵn ---------- */
function hex(v){v=v.replace("#","");if(v.length===3)v=v.replace(/./g,"$&$&");return [0,2,4].map(function(i){return parseInt(v.substr(i,2),16);});}
function css(c,a){return "rgba("+Math.round(c[0])+","+Math.round(c[1])+","+Math.round(c[2])+","+(a==null?1:a)+")";}
function mix(a,b,k){return [0,1,2].map(function(i){return a[i]+(b[i]-a[i])*k;});}
var C=null,S={};
function colors(){C={};["sky","sky-lo","sun","sun-ink","ink","line","bg"].forEach(function(k){C[k]=hex(CN.css(root,"--"+k));});
  S.sky=orb(C.sky);S.sun=orb(C.sun);S.hot=orb(C["sun-ink"]);S.white=orb([255,255,255]);S.wash=wash(C.sun);S.wash2=wash(C.sky);S.core=band(function(){return [255,255,255];});S.heat=band(heat);}
/* đi từ xanh qua trắng, cam nhạt rồi đỏ, như trời rạng sáng: tránh đoạn tím khi trộn thẳng xanh với đỏ. u: phần của thước tiền */
function heat(u){var a=WARM,s=[[0,C.sky],[a,C.sky],[a+(1-a)*.26,mix(C.ink,C.sky,.12)],[a+(1-a)*.5,C["sun-ink"]],[a+(1-a)*.8,C.sun],[1,C.sun]];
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
  geo=lanes.map(function(o){var k=o.trk.getBoundingClientRect();
    return {x:k.left-b.left+BX+(narrow?6:0),y:k.top-b.top+BY+20,r:k.right-b.left+BX,w:k.width};});
  L=geo[0].w-(narrow?166:172);   // chừa chỗ cho nhãn tiền sau đầu tia dài nhất
  paintSetup();return true;}
function paintSetup(){
  grads=geo.map(function(q,i){if(t.cost[i]==null)return null;var e=t.cost[i]/CAP,h=g.createLinearGradient(q.x,0,q.x+e*L,0),k,c;
    for(k=0;k<=20;k++){c=heat(k/20*e);if(k<4)c=mix(C["sky-lo"],c,.35+k*.16);if(e<=WARM)c=mix(c,C.ink,.2*k/20);h.addColorStop(k/20,css(c));}
    return h;});}

/* ---------- vẽ ---------- */
var rnd=CN.rng(56),PH=[],DU=[],i;
for(i=0;i<30;i++)PH.push({p:rnd(),v:.42+rnd()*.3,y:(rnd()-.5)*9,l:10+rnd()*18,a:.35+rnd()*.55});
for(i=0;i<34;i++)DU.push({p:rnd(),v:1+rnd()*1.1,y:(rnd()-.5)*2,x:26+rnd()*64,s:.7+rnd()*1.3});
var dim=[1,1,1,1],T=0;
function rate(i){return t.cost[i]/t.min[i]*MPS;}             // đô la mỗi giây hình
function spent(i){return Math.min(t.cost[i],Math.max(0,T-LEAD)*rate(i));}
function fin(i){return LEAD+t.min[i]/MPS;}                   // giây mà làn i xong việc
function last(){return LEAD+Math.max.apply(null,t.min)/MPS;}
function at(s,x,y,rx,ry,a){if(a<=.003)return;g.globalAlpha=Math.min(1,a);g.drawImage(s,x-rx,y-ry,rx*2,ry*2);}
function smooth(a,b,v){v=CN.clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);}
function rays(x,y,r0,r1,wd,col,a){g.globalAlpha=a;g.fillStyle=col;for(var k=0;k<8;k++){if(k===4||(k===0&&r1>30))continue;   // chừa chỗ cho thân tia và nhãn tiền
  var q=k*Math.PI/4,c=Math.cos(q),s=Math.sin(q);
  g.beginPath();g.moveTo(x+c*r0-s*wd,y+s*r0+c*wd);g.lineTo(x+c*r1,y+s*r1);g.lineTo(x+c*r0+s*wd,y+s*r0-c*wd);g.fill();}}
function bar(x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y-h/2,w,h,[1,r,r,1]);else g.rect(x,y-h/2,w,h);g.fill();}

function draw(){
  var base=t.cost[0],i,k,q;
  g.globalCompositeOperation="source-over";g.globalAlpha=1;g.clearRect(0,0,W,H);
  // vạch xuất phát và đường dẫn của từng làn
  var y0=geo[0].y-26,y1=geo[N-1].y+26,open=smooth(0,LEAD,T),LW=narrow?134:142;
  for(i=0;i<N;i++){q=geo[i];g.globalAlpha=.6*dim[i];g.fillStyle=css(C.line);
    if(t.cost[i]==null){g.globalAlpha=1;g.strokeStyle=css(C.line);g.lineWidth=1.5;g.setLineDash([3,8]);g.beginPath();g.moveTo(q.x+8,q.y);g.lineTo(q.r,q.y);g.stroke();g.setLineDash([]);continue;}
    var lx=q.x+spent(i)/CAP*L+gap(i)+LW;if(q.r>lx)g.fillRect(lx,q.y-.5,q.r-lx,1);}
  g.globalCompositeOperation="lighter";
  if(!narrow){g.globalAlpha=.5+.4*open;var gl=g.createLinearGradient(0,y0,0,y1);gl.addColorStop(0,css(C.sky,0));gl.addColorStop(.12,css(C.sky));gl.addColorStop(.88,css(C.sky));gl.addColorStop(1,css(C.sky,0));
    g.fillStyle=gl;g.fillRect(geo[0].x-1.5,y0,1.5,y1-y0);}
  for(i=0;i<N;i++){
    if(t.cost[i]==null)continue;
    q=geo[i];var A=dim[i],len=spent(i)/CAP*L,age=T-fin(i),done=age>=0,x=q.x+len,y=q.y,isMax=i===t.hot;
    var hot=smooth(WARM,.85,len/L),set=done?CN.ease.back(Math.min(1,age/.5)):0,live=done?Math.exp(-age*3.2):1;
    // châm lửa ở vạch xuất phát
    var ig=T-i*.05,spark=ig>0?Math.exp(-Math.pow((ig-.16)/.13,2)):0;
    at(S.sky,q.x,y,20+spark*28,20+spark*28,(.35+spark*.8)*A*(len>30&&done?.4:1));
    if(len>.5){
      // quầng sáng quanh tia
      var rad=CN.lerp(34,52,hot),ga=A*CN.lerp(.42,.95,live);
      g.globalAlpha=ga;g.drawImage(S.heat,0,0,Math.max(1,256*len/L),64,q.x,y-rad,len,rad*2);
      if(narrow){g.save();g.beginPath();g.rect(q.x-rad,y-rad,rad,rad*2);g.clip();at(S.sky,q.x,y,rad,rad,ga);g.restore();}
      g.save();g.beginPath();g.rect(x,y-rad,rad,rad*2);g.clip();at(S.sky,x,y,rad,rad,ga*(1-hot));at(S.sun,x,y,rad,rad,ga*hot);g.restore();
      // thân tia
      g.globalCompositeOperation="source-over";g.globalAlpha=A;g.fillStyle=grads[i];
      var hb=CN.lerp(7,18,set);bar(q.x,y,len,hb,5);
      g.globalCompositeOperation="lighter";g.globalAlpha=A*CN.lerp(.3,.85,live);
      g.drawImage(S.core,0,0,8,64,q.x,y-hb*.62,len,hb*1.24);
      // hạt sáng chạy trong tia: tiền đang chảy, model đắt chảy nhanh hơn
      if(live>.03)for(k=0;k<(isMax?30:14);k++){var h=PH[k],u=((h.p+T*h.v*(.7+rate(i)*.45))%1)*L;if(u<len-4){var fa=Math.min(1,(len-u)/40,u/20);
        at(S.white,q.x+u,y+h.y*.8,h.l*(isMax?1.5:1),2.3,A*h.a*fa*live);}}
      // cắt thành từng đoạn, mỗi đoạn là giá của một lần chạy Helium
      g.globalCompositeOperation="destination-out";g.globalAlpha=1;g.fillStyle="#000";
      var step=base/CAP*L,cutw=step<30?2:2.5;for(k=1;k*step<len-1;k++)g.fillRect(q.x+k*step-cutw/2,y-hb/2-1,cutw,hb+2);
      g.globalCompositeOperation="lighter";
      // vừa qua một đoạn: gợn sáng
      if(isMax){var ls=Math.floor(spent(i)/base+1e-6),ta=T-(LEAD+ls*base/rate(i));if(ls>0&&ls*step<=len+.5&&ta<.55){var e=CN.ease.out(ta/.55);g.globalAlpha=(1-e)*.75;g.strokeStyle=css(heat(ls*step/L));g.lineWidth=1.6;
        g.beginPath();g.ellipse(q.x+ls*step,y,2+e*8,10+e*22,0,0,7);g.stroke();}}
      // đầu tia
      if(!done||live>.02){var pw=.9+.1*Math.sin(T*23+i),hs=CN.lerp(1,1.45,hot);
        at(S.sky,x,y,50*hs,24*hs,A*live*pw*(1-hot));at(S.sun,x,y,68*hs,38*hs,A*live*pw*hot);at(S.hot,x-6,y,36*hs,18*hs,A*live*pw*hot);
        at(S.white,x-2,y,22*hs,11*hs,A*live);at(S.white,x,y,9*hs,9*hs,A*live);
        at(S.white,x,y,2.4,34*hs*pw,A*live*.9);at(S.hot,x,y,3,44*hs*pw,A*live*hot);}
      // tàn lửa bay ngược khi đã nóng
      if(hot>.05&&live>.05){for(k=0;k<34;k++){var d=DU[k],ag=(T*d.v+d.p)%1;at(S.hot,x-ag*d.x*1.5,y+d.y*(6+ag*28),d.s*5,d.s*3,(1-ag)*(1-ag)*hot*live*A);}}
      // ánh sáng của đầu tia hắt ra xung quanh
      if(live>.02){at(S.wash2,x-40,y,250,110,A*live*.2*(1-hot)*smooth(20,160,len));if(hot>0)at(S.wash,x-60,y,430,170,A*live*.42*hot);}
    }
    if(done){
      // nút đích bừng sáng, tám tia như trên logo
      var col=isMax?C.sun:C.sky,big=isMax?1.75:1,rg=age/(isMax?1.25:.75),pop=CN.ease.back(Math.min(1,age/.42)),R=(isMax?11.5:9)*pop;
      at(isMax?S.sun:S.sky,x,y,(38+74*Math.exp(-age*4))*big,(38+74*Math.exp(-age*4))*big,A*(.55+.6*Math.exp(-age*3)));
      if(rg<1){var ee=CN.ease.out(rg),fd=(1-rg)*(1-rg);g.globalAlpha=A*fd*.8;g.strokeStyle=css(isMax?C["sun-ink"]:C.sky);g.lineWidth=.5+4*fd;g.beginPath();g.arc(x,y,(9+26*ee)*big,0,7);g.stroke();
        rays(x,y,(12+22*ee)*big,(17+42*ee)*big,(.6+2.6*fd)*big,css(isMax?C["sun-ink"]:mix(C.sky,C.ink,.4)),A*Math.min(1,fd*1.6));}
      if(isMax){var gw=Math.exp(-age*1.6);at(S.wash,x-60,y,560,190,A*(.16+.5*gw)*CN.lerp(.6,1,hot));}
      g.globalCompositeOperation="source-over";
      if(isMax){var gr=smooth(.12,.7,age);rays(x,y,R+4.5,R+4.5+(narrow?7:10)*gr,1.6,css(mix(C.sun,C["sun-ink"],.3)),A*gr);}
      g.globalAlpha=A;g.fillStyle=css(C.bg);g.beginPath();g.arc(x,y,R+2.5,0,7);g.fill();
      g.fillStyle=css(col);g.beginPath();g.arc(x,y,R,0,7);g.fill();
      g.fillStyle=css(isMax?mix(C["sun-ink"],[255,255,255],.55):C.ink);g.beginPath();g.arc(x,y,R*.46,0,7);g.fill();
      g.globalCompositeOperation="lighter";
      // một đốm sáng mang kết quả về phía đồng hồ và điểm
      var pu=age/hitAt(i);if(pu>0&&pu<1.25){var pe=CN.ease.inOut(Math.min(1,pu)),xx=CN.lerp(x+R,q.r,pe),le=x+gap(i)+LW-4,pa=(pu<1?1:1-(pu-1)*4)*A*smooth(le-6,le+26,xx);
        at(isMax?S.sun:S.sky,xx,y,30,12,pa);at(S.white,xx,y,10,6,pa);g.globalAlpha=pa*.7;g.fillStyle=css(isMax?C["sun-ink"]:C.sky);var tl=Math.min(xx-le,70);if(tl>0)g.fillRect(xx-tl,y-.8,tl,1.6);}
    }
  }
  g.globalAlpha=1;g.globalCompositeOperation="source-over";
}
function gap(i){return i===t.hot?25+10*smooth(fin(i)-1.6,fin(i),T):25;}
function hitAt(i){return i===t.hot?.62:HIT;}

/* chữ và đồng hồ chạy theo tia */
var shown=[],stage="";
function words(){
  var M=Math.max(0,T-LEAD)*MPS,base=t.cost[0],hc=0;
  for(var i=0;i<N;i++){var o=lanes[i];if(t.cost[i]==null)continue;
    var c=spent(i),f=T>=fin(i),k=(f?t.cost[i]:c)/base,m=Math.min(t.min[i],M);if(i===t.hot)hc=c;
    o.cost.style.transform="translateX("+((narrow?6:0)+c/CAP*L+gap(i)).toFixed(1)+"px)";
    var a=money(c),b=f?(i?times(k):"mốc so sánh"):i&&k>=1.1?sofar(k):"";
    if(o.usd.textContent!==a)o.usd.textContent=a;if(o.mul.textContent!==b)o.mul.textContent=b;
    a=d1(m);if(o.mn.textContent!==a){o.mn.textContent=a;var w=m/60*Math.PI*2,R=17.4;
      o.pie.setAttribute("d","M0 0V"+-R+"A"+R+" "+R+" 0 "+(m>30?1:0)+" 1 "+(Math.sin(w)*R).toFixed(2)+" "+(-Math.cos(w)*R).toFixed(2)+"Z");o.hand.setAttribute("transform","rotate("+(m*6).toFixed(1)+")");}
    o.row.classList.toggle("fin",f);
    var on=T>=fin(i)+hitAt(i);if(on!==shown[i]){shown[i]=on;o.row.classList.toggle("on",on);}
    o.row.classList.toggle("hot",i===t.hot&&c/CAP>WARM);
  }
  var n=Math.floor(hc/base+1e-6),hn=LV[t.hot].n;
  if(T>=last()+.62)say(sel<0?t.take:compare(sel),"end"+key+sel);
  else if(T>=fin(0)+.25&&n>=2)say("Helium đã xong. Số tiền "+hn+" đã tiêu đủ cho Helium làm "+n+" việc như vậy.","max");
  else say(t.go+" nhận cùng một việc. Tia chạy càng dài thì càng tốn.","go");}
function say(s,st){if(take.textContent!==s)take.textContent=s;
  if(st!==stage){stage=st;take.classList.toggle("big",st.slice(0,3)==="end");if(CN.moving&&take.animate)take.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:380,easing:"cubic-bezier(.2,.75,.2,1)"});}}

/* ---------- so một model với Helium ---------- */
var sel=-1,undim=null;
function compare(i){
  if(t.cost[i]==null)return LV[i].n+" chỉ có ba mức Low, Medium, High, nên không so được ở mức Extra.";
  if(!i)return "Helium là mốc so sánh: "+d1(t.score[0])+"\u00a0điểm, "+money(t.cost[0])+" và "+d1(t.min[0])+"\u00a0phút mỗi\u00a0việc.";
  return LV[i].n+" hơn Helium "+d1(t.score[i]-t.score[0])+"\u00a0điểm, tốn gấp "+gon(t.cost[i]/t.cost[0])+"\u00a0lần, làm lâu gấp "+gon(t.min[i]/t.min[0])+"\u00a0lần.";}
function pick(i){
  sel=i;lanes.forEach(function(o,j){o.btn.setAttribute("aria-pressed",String(j===i));o.row.classList.toggle("sel",j===i);o.row.classList.toggle("dim",i>=0&&j!==i&&j!==0);});
  var from=dim.slice(),to=from.map(function(_,j){return i<0||j===i||j===0?1:.3;});if(undim)undim();
  undim=CN.tween({dur:.28,ease:CN.ease.out,step:function(k){for(var j=0;j<N;j++)dim[j]=CN.lerp(from[j],to[j],k);if(!loop.on)paint();}});
  if(state==="done"){words();if(byUser)live.textContent=take.textContent;}}

/* ---------- chạy, dừng, xem ngay ---------- */
var state="wait",on=false,near=false,byUser=false,flip=0;
function end(){return last()+TAIL;}
function paint(){if(geo.length)draw();}
function render(){if(!geo.length&&!measure())return;draw();words();}
var loop=CN.loop(function(dt){T+=dt;if(T>=end())finish();else render();});
function label(s){var run=s.indexOf("Chạy")===0;ico.setAttribute("d",run?"M4 2.2v11.6a.8.8 0 0 0 1.2.7l9.2-5.8a.8.8 0 0 0 0-1.4L5.200 1.500A.8.8 0 0 0 4 2.200z":"M1.500 3v10a.7.7 0 0 0 1.100.6L8 9.300V13a.7.7 0 0 0 1.100.6l5.900-5a.8.8 0 0 0 0-1.200l-5.900-5A.7.7 0 0 0 8 3v3.700L2.600 2.400A.7.7 0 0 0 1.500 3z");
  if(lab.textContent!==s){lab.textContent=s;flip=performance.now();}}
function setTest(k){key=k;t=TESTS[k];pick(-1);for(var n in tabs)tabs[n].setAttribute("aria-pressed",String(n===k));
  var top=Math.max.apply(null,t.score);shown=[];
  lanes.forEach(function(o,i){var no=t.cost[i]==null;o.row.classList.toggle("gone",no);o.row.classList.toggle("max",i===t.hot);o.row.classList.remove("on","fin","hot");
    if(!no){o.num.textContent=d1(t.score[i]);o.bar.style.width=(t.score[i]/top*100).toFixed(1)+"%";}});
  if(narrow&&geo.length)measure();else if(geo.length)paintSetup();}   // màn hẹp: làn tốn nhất cao hơn, đổi mức là đổi chỗ
function play(){
  if(!CN.moving){finish();return;}
  T=0;state="run";root.classList.remove("done");label("Xem kết quả ngay");live.textContent="";render();if(on)loop.start();}
function finish(quiet){loop.stop();T=end();state="done";root.classList.add("done");label("Chạy lại");render();if(byUser&&!quiet)live.textContent="Cùng mức "+t.name+". "+t.take;}
function tryAuto(){if(state==="wait"&&on&&near)play();}
/* chỉ tự chạy khi phần lớn đường đua đã hiện ra, để người xem không lỡ đoạn đầu */
new IntersectionObserver(function(es){var e=es[es.length-1];near=e.intersectionRatio>=.55||e.intersectionRect.height>=innerHeight*.6;tryAuto();},{threshold:[0,.15,.3,.45,.55,.7,.85,1]}).observe(box);
new ResizeObserver(function(){if(measure())render();}).observe(box);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(measure())render();});
setTest("high");label("Chạy");
return {
  start:function(){on=true;if(state==="run")loop.start();else tryAuto();},
  stop:function(){on=false;loop.stop();},
  still:function(){finish();},
  resize:function(w){narrow=w<880;root.classList.toggle("narrow",narrow);root.classList.toggle("slim",w<560);root.classList.toggle("mid",w>=880&&w<1000);if(measure())render();}
};
});
