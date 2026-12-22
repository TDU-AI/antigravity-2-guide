/* Cảnh "agents": một người làm (High, Extra, Max) hay cả nhóm (Ultracode).
   Vệt sáng dài đúng theo tỉ lệ chi phí: Medium = 3 vòng, nên High 4, Extra 6, Max 20 (tới 66). */
CN.module("agents",function(root){
"use strict";
var el=CN.el,sv=CN.svg,PI=Math.PI,TAU=PI*2,clamp=CN.clamp,lerp=CN.lerp,ease=CN.ease;
var STEP=.028,R0=.925,N=9;
var ST=["Đọc","Nghĩ","Làm","Kiểm tra"];
var OPT={
  high:{name:"High",laps:4,full:4,dur:5.4,k:.6,w:[76,82,80,122],solo:true,
    head:"Một người làm",diff:"Kiểm tra lại kỹ hơn, để ý trường hợp lạ.",cost:"khoảng 1,3 lần",bar:[1.3,1.3],
    use:"Số liệu, văn bản quan trọng, cần đúng ngay.",extra:"Việc hằng ngày có yêu cầu rõ thì cứ để Medium, mức mặc định.",end:"Xong sau 4 vòng. Medium chỉ đi 3 vòng."},
  extra:{name:"Extra",laps:6,full:6,dur:7.4,k:.55,w:[74,128,80,78],solo:true,
    head:"Một người làm",diff:"Suy luận sâu và dài hơn.",cost:"khoảng 2 lần",bar:[2,2],
    use:"Việc khó, nhiều bước, Medium và High chưa đủ.",extra:"Mẹo: thêm chữ “ultrathink” vào tin nhắn trong tab Code thì riêng lượt đó được nâng lên Extra.",end:"Xong sau 6 vòng, gấp đôi Medium."},
  max:{name:"Max",laps:20,full:8,dur:10.5,k:.2,w:[68,150,68,74],solo:true,
    head:"Một người làm",diff:"Không ngại tốn. Lợi ích giảm dần và dễ nghĩ quá đà.",cost:"6,5 đến 22 lần",bar:[6.5,22],hot:true,
    use:"Bài rất khó mà bạn đã thử Extra. Chỉ có tác dụng trong phiên đang mở.",
    extra:"Đây là nấc cao nhất của một người. Ultracode không nằm trên Max, nó là cách làm khác.",
    end:"20 vòng mới dừng, có khi tới 66 vòng."},
  ultra:{name:"Ultracode",solo:false,
    head:"Cả nhóm cùng làm",lead:"Ultracode không phải nấc cao hơn Max.",diff:"Claude làm tổ trưởng: chia việc cho nhiều agent chạy song song, rồi cho người này soát lại người kia. Mức effort giữ nguyên như đang đặt.",
    cost:"tốn hơn nhiều",sub:"Không có số chính thức.",bar:null,hot:true,
    use:"Việc rộng, chia được thành phần độc lập: rà soát hàng trăm trang, nghiên cứu nhiều mảng.",
    extra:"Ví dụ thật: phần tra cứu của cẩm nang này chạy 9 agent, khoảng 2,5 triệu token, trong 13 phút.",
    end:"Chín phần ghép thành một kết quả."}
};
var IDS=["high","extra","max","ultra"],cur="high";

/* ---------- phần HTML ---------- */
function glyph(id){
  var s=sv("svg",{viewBox:"-24 -24 48 48",width:32,height:32,"aria-hidden":"true"}),o=OPT[id];
  if(o.solo){var band=o.laps*.68;s.append(sv("circle",{r:21,"class":"g-rim"}),sv("circle",{r:21-band/2,"stroke-width":band,"class":"g-band"+(o.hot?" is-hot":"")}),sv("circle",{r:2.6,"class":"g-dot"}));}
  else{s.append(sv("circle",{r:4.4,"class":"g-dot"}));for(var i=0;i<N;i++){var a=i/N*TAU,x=Math.sin(a),y=-Math.cos(a);
    s.append(sv("line",{x1:x*7,y1:y*7,x2:x*12.4,y2:y*12.4,"class":"g-spoke"}),sv("circle",{cx:x*17.6,cy:y*17.6,r:3.7,"class":"g-ring"}));}}
  return s;}
var btns={};
function button(id){return btns[id]=el("button",{type:"button","class":"ag-b","data-id":id,"aria-pressed":String(id===cur),onclick:function(){select(id,true);}},glyph(id),el("span",{text:OPT[id].name}));}
var pick=el("div",{"class":"ag-pick"},
  el("div",{"class":"ag-g is-solo",role:"group","aria-labelledby":"ag-l1"},el("p",{id:"ag-l1",text:"Một người làm, càng sang phải càng kỹ"}),el("div",{"class":"ag-row"},button("high"),button("extra"),button("max"))),
  el("div",{"class":"ag-g is-team",role:"group","aria-labelledby":"ag-l2"},el("p",{id:"ag-l2",text:"Cả nhóm cùng làm"}),el("div",{"class":"ag-row"},button("ultra"))));

function ruler(o){
  var r=el("div",{"class":"ag-ruler"+(o.hot?" is-hot":"")+(o.bar?"":" is-open"),"aria-hidden":"true"});
  if(o.bar){r.append(el("i",{"class":"ag-far",style:{"--to":o.bar[1]/22}}),el("i",{"class":"ag-fill",style:{"--to":o.bar[0]/22}}));}
  else r.append(el("i",{"class":"ag-dash"}));
  r.append(el("i",{"class":"ag-mark"}),el("span",{"class":"ag-m1",text:"Medium"}),el("span",{"class":"ag-m22",text:o.bar?"22 lần":"chưa rõ tới đâu"}));
  return r;}
var panels={};
var info=el("div",{"class":"ag-info"},IDS.map(function(id){var o=OPT[id];
  return panels[id]=el("div",{"class":"ag-p"+(id===cur?" on":""),"data-id":id},
    el("h4",{text:o.head}),
    el("p",{"class":"ag-diff"},el("strong",{text:(o.lead||o.name+".")+" "}),o.diff),
    el("p",{"class":"ag-t",text:"Chi phí so với Medium"}),
    el("p",{"class":"ag-cost"+(o.hot?" is-hot":"")},o.cost,o.sub?el("small",{text:o.sub}):null),
    ruler(o),
    el("p",{"class":"ag-t",text:"Dùng khi"}),
    el("p",{"class":"ag-use",text:o.use}),
    o.extra?el("p",{"class":"ag-extra",text:o.extra}):null);}));
var stage=el("div",{"class":"ag-stage"}),cv=CN.canvas2d(stage,""),g=cv.g;
var cap=el("p",{"class":"ag-cap","aria-hidden":"true"}),again=el("button",{type:"button","class":"btn ag-again",text:"Chạy lại",onclick:function(){play();}});
var note=el("p",{"class":"note ag-note"});
var live=el("p",{"class":"sr","aria-live":"polite"});
root.append(pick,el("div",{"class":"ag-main"},el("div",{"class":"ag-left"},stage,el("div",{"class":"ag-foot"},cap,again),note),info),live);

/* ---------- màu ---------- */
function rgb(h){h=h.replace("#","");if(h.length===3)h=h.replace(/./g,"$&$&");var n=parseInt(h,16);return [n>>16&255,n>>8&255,n&255];}
function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function css(c,a){return "rgba("+(c[0]|0)+","+(c[1]|0)+","+(c[2]|0)+","+(a==null?1:a)+")";}
var C={};["bg","panel","panel-2","line","ink","ink-2","sky","sky-lo","sun","sun-ink","on-sky"].forEach(function(k){C[k]=rgb(CN.css(root,"--"+k)||"#88aadd");});
var WHITE=[255,255,255],DEEP=mix(C.bg,[0,0,0],.35);
/* nóng dần: xanh, trắng, cam, đỏ (đi qua trắng để không ra màu tím) */
function heatCol(h){return h<.3?mix(C.sky,C.ink,h/.3):h<.6?mix(C.ink,C["sun-ink"],(h-.3)/.3):mix(C["sun-ink"],C.sun,Math.min(1,(h-.6)/.3));}
function sprite(col,core){var c=document.createElement("canvas");c.width=c.height=128;var x=c.getContext("2d"),q=x.createRadialGradient(64,64,0,64,64,64);
  if(core){q.addColorStop(0,css(WHITE,1));q.addColorStop(.12,css(mix(col,WHITE,.75),.95));q.addColorStop(.26,css(col,.5));q.addColorStop(.55,css(col,.13));}
  else{q.addColorStop(0,css(col,.55));q.addColorStop(.4,css(col,.2));q.addColorStop(.7,css(col,.05));}
  q.addColorStop(1,css(col,0));x.fillStyle=q;x.fillRect(0,0,128,128);return c;}
var G={sky:sprite(C.sky,true),hot:sprite(C.sun,true),white:sprite(mix(C.sky,WHITE,.6),true),soft:sprite(C["sky-lo"],false),softHot:sprite(C.sun,false)};
function glow(s,x,y,r,a){if(a<=0)return;g.globalAlpha=Math.min(1,a);g.drawImage(s,x-r,y-r,r*2,r*2);g.globalAlpha=1;}

function halo(s,k,a){var rx=W/2*k,ry=Math.min(cy,H-cy)*k;g.globalAlpha=clamp(a,0,1);g.drawImage(s,cx-rx,cy-ry,rx*2,ry*2);g.globalAlpha=1;}

/* ---------- phép chiếu: mặt phẳng quỹ đạo nhìn chéo từ trên ---------- */
var LIT=C.sky,W=0,H=0,cx=0,cy=0,R=100,phi=.8,cp=1,sp=0,yaw=0,tilt=0,px=0,py=0,pz=0,D=5.2,small=false,tYaw=0,tTilt=0;
function P(r,a,y){var A=a+yaw,X=r*Math.sin(A),Z=-r*Math.cos(A),d=Z*cp+y*sp,s=D/(D-d);px=cx+X*s*R;py=cy-(y*cp-Z*sp)*s*R;pz=d;}
function cam(){var f=phi+tilt;cp=Math.cos(f);sp=Math.sin(f);}

/* ---------- vệt của một người: tính sẵn từng vòng ---------- */
var SEG=80,tr={};
IDS.forEach(function(id){var o=OPT[id];if(!o.solo)return;var a=[];
  for(var l=0;l<o.laps;l++){var h=o.hot?clamp((l+.5-4)/13,0,1):0;a.push({h:h,col:o.hot?heatCol(h):mix(C.sky,WHITE,.12)});}tr[id]=a;});
function rad(u,hot){var h=hot?clamp((u-5)/13,0,1):0;return R0-STEP*u+h*.008*Math.sin(u*TAU*2.37)+h*.004*Math.sin(u*TAU*5.1);}
var OFF=-PI/4;

/* tấm hình nan quạt, lấy dáng từ tia sáng trong logo */
function sector(a0,a1,r0,r1,y){var n=Math.max(4,Math.round((a1-a0)*9)),i;g.beginPath();
  for(i=0;i<=n;i++){P(r1,lerp(a0,a1,i/n),y);i?g.lineTo(px,py):g.moveTo(px,py);}
  for(i=n;i>=0;i--){P(r0,lerp(a0,a1,i/n),y);g.lineTo(px,py);}g.closePath();}
function slab(a0,a1,r0,r1,h,act,al,rise){
  var rd=small?3:6,ins=rd/R,i,y0=rise||0;
  var b0=a0+ins/r1*1.1,b1=a1-ins/r1*1.1,q0=r0+ins,q1=r1-ins,side=mix(DEEP,C["sky-lo"],.18+act*.5),top=mix(mix(C.panel,C["panel-2"],.75),C.sky,act);
  g.globalAlpha=al;g.lineJoin="round";g.lineWidth=rd*2;
  for(i=0;i<4;i++){sector(b0,b1,q0,q1,y0+h*i/4);g.fillStyle=g.strokeStyle=css(side);g.fill();g.stroke();}
  sector(b0,b1,q0,q1,y0+h);
  /* hạt nhân ở tâm hắt sáng lên mặt tấm: sáng ở mép trong, dịu dần ra ngoài */
  g.save();g.translate(cx,cy);g.scale(1,sp);var q=g.createRadialGradient(0,0,R*r0*.8,0,0,R*r1*1.12);
  q.addColorStop(0,css(mix(top,LIT,.36)));q.addColorStop(.42,css(mix(top,LIT,.13)));q.addColorStop(1,css(mix(top,C.bg,.36*(1-act))));g.fillStyle=g.strokeStyle=q;g.stroke();g.fill();g.restore();
  /* viền sáng ở mép ngoài */
  var n=Math.max(4,Math.round((a1-a0)*9));g.beginPath();for(i=0;i<=n;i++){P(r1-.004,lerp(b0+.01,b1-.01,i/n),y0+h);i?g.lineTo(px,py):g.moveTo(px,py);}
  g.lineWidth=1.3;g.strokeStyle=css(mix(C.sky,WHITE,.2),.34+act*.6);g.lineCap="round";g.stroke();g.globalAlpha=1;}

function ring(r,y,w,col){g.beginPath();for(var i=0;i<=72;i++){P(r,i/72*TAU,y);i?g.lineTo(px,py):g.moveTo(px,py);}g.lineWidth=w;g.strokeStyle=col;g.stroke();}
function text(s,x,y,size,wt,col){g.font=wt+" "+size+"px Archivo,'Archivo N','Segoe UI',sans-serif";g.fillStyle=col;g.textAlign="center";g.textBaseline="middle";g.fillText(s,x,y);}
function rr(x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r);}
function tick(x,y,s,k,col,w){if(k<=0)return;g.beginPath();var a=Math.min(1,k/.4),b=clamp((k-.4)/.6,0,1);g.moveTo(x-s*.5,y+s*.02);g.lineTo(x-s*.5+s*.34*a,y+s*.02+s*.36*a);if(b>0)g.lineTo(x-s*.16+s*.68*b,y+s*.38-s*.76*b);
  g.lineWidth=w;g.lineCap="round";g.lineJoin="round";g.strokeStyle=col;g.stroke();}

/* trang giấy ở tâm: việc của bạn, đầy dần thành kết quả */
function page(fill,done,cells,hot){
  var s=R/215,k=small?.8:1;s=Math.max(s,.56)*k;var w=62*s,h=80*s,x=cx-w/2,y=cy-h*.78,i;
  g.save();
  P(0,0,0);glow(hot?G.softHot:G.soft,cx,cy-h*.3,R*(.42+.1*done),.55+.45*done);
  /* bóng tiếp đất */
  g.fillStyle=css(DEEP,.55);g.beginPath();g.ellipse(cx,cy+h*.23,w*.62,w*.2,0,0,TAU);g.fill();
  var f=w*.26;g.beginPath();g.moveTo(x+6*s,y);g.lineTo(x+w-f,y);g.lineTo(x+w,y+f);g.lineTo(x+w,y+h-6*s);g.quadraticCurveTo(x+w,y+h,x+w-6*s,y+h);g.lineTo(x+6*s,y+h);g.quadraticCurveTo(x,y+h,x,y+h-6*s);g.lineTo(x,y+6*s);g.quadraticCurveTo(x,y,x+6*s,y);g.closePath();
  var q=g.createLinearGradient(x,y,x+w*.4,y+h);q.addColorStop(0,css(WHITE));q.addColorStop(1,css(mix(C.ink,C["ink-2"],.45)));g.fillStyle=q;g.fill();
  g.beginPath();g.moveTo(x+w-f,y);g.lineTo(x+w-f,y+f-3*s);g.quadraticCurveTo(x+w-f,y+f,x+w-f+3*s,y+f);g.lineTo(x+w,y+f);g.closePath();g.fillStyle=css(mix(C["ink-2"],C["sky-lo"],.35));g.fill();
  if(cells){var cs=w*.2,gp=w*.07,gx=cx-(cs*3+gp*2)/2,gy=y+h*.3;
    for(i=0;i<N;i++){var c=cells[i],xx=gx+(i%3)*(cs+gp),yy=gy+(i/3|0)*(cs+gp);
      rr(xx,yy,cs,cs,2.2*s);g.fillStyle=css(mix(C["ink-2"],C.ink,.35));g.fill();
      if(c>0){g.globalAlpha=Math.min(1,c);rr(xx,yy,cs,cs,2.2*s);g.fillStyle=css(c>1?C["sky-lo"]:mix(C["ink-2"],C.line,.6));g.fill();g.globalAlpha=1;}}}
  else{var L=[.5,.72,.72,.62,.72,.4],n=L.length;for(i=0;i<n;i++){var ly=y+h*(.3+i*.108),lw=w*L[i],lx=x+w*.14;g.lineCap="round";g.lineWidth=Math.max(1.8,3.6*s);
      g.beginPath();g.moveTo(lx,ly);g.lineTo(lx+lw,ly);g.strokeStyle=css(mix(C.ink,C["ink-2"],.75));g.stroke();
      var ff=clamp(fill*n-i,0,1);if(ff>0){g.beginPath();g.moveTo(lx,ly);g.lineTo(lx+lw*ff,ly);g.strokeStyle=css(i?C["sky-lo"]:C.bg);g.stroke();}}}
  if(done>0){var br=13*s*ease.back(Math.min(1,done)),bx=x+w-1*s,by=y+h-3*s;if(br>0){g.beginPath();g.arc(bx,by,br+2.6*s,0,TAU);g.fillStyle=css(C.bg);g.fill();g.beginPath();g.arc(bx,by,br,0,TAU);g.fillStyle=css(C.sky);g.fill();
    tick(bx,by-1*s,14*s,clamp(done*1.6-.6,0,1),css(C["on-sky"]),2.6*s);}}
  g.restore();return {top:y,bot:y+h,h:h,w:w,s:s};}

/* ---------- cảnh một người ---------- */
var wd=OPT.high.w.slice(),act=[0,0,0,0],appear=1,solo=true;
function warp(u,k){var l=Math.floor(u),f=(u-l)*360,s=0,a=0;while(s<3&&f>=a+wd[s]){a+=wd[s];s++;}var q=(f-a)/wd[s];q+=k*Math.sin(q*TAU)/TAU;return {u:l+(a+q*wd[s])/360,s:s};}
var T0=1,T2=1.05;
function endT(){var o=OPT[cur];return o.solo?T0+o.dur+T2:11.4;}
function lapsAt(o,t){var k=clamp((t-T0)/o.dur,0,1);return o.laps*(o.hot?.42*k+.58*Math.pow(k,1.9):k);}
function drawSolo(t,amb,dt){
  var o=OPT[cur],T1=T0+o.dur,u0=lapsAt(o,t),wq=u0>=o.laps?{u:o.laps,s:-1}:warp(u0,o.k),u=t<T0?0:wq.u,s=t>=T0&&t<T1?wq.s:-1,i,l,done=clamp((t-T1-.55)/.5,0,1);
  var heat=o.hot?clamp((u-5)/13,0,1):0,rest=t>=T1+T2,laps=tr[cur];
  LIT=mix(C.sky,C.bg,heat*.8);
  /* ánh sáng nền */
  halo(G.soft,1,.6*(1-heat*.6));if(heat>0)halo(G.softHot,.72,.55*heat+(rest?.05*Math.sin(amb*1.7):0));
  ring(1.36,0,1.4,css(C.line,.8));
  /* bốn chặng, vẽ từ xa tới gần */
  var a=OFF,mid=[],i0=[0,1,3,2];
  for(i=0;i<4;i++){mid[i]=[a,a+wd[i]*PI/180];a+=wd[i]*PI/180;var tgt=i===s?(o.hot?1-.82*clamp(u/9,0,1):1):0;/* quay nhanh thì bớt nháy cho đỡ chói mắt */act[i]=dt?act[i]+(tgt-act[i])*(1-Math.exp(-dt*(tgt?22:5))):tgt;if(rest||!dt)act[i]=dt?act[i]*.9:.0;}
  for(i=0;i<4;i++){var j=i0[i],ap=ease.out(clamp(appear*1.6-j*.2,0,1));slab(mid[j][0]+.018,mid[j][1]-.018,1.0,small?1.32:1.27,.055,act[j]*(o.hot&&heat>.35?.85:1),ap,(1-ap)*-.18);}
  /* vệt đã đi */
  var U=Math.min(u,o.laps),lw=small?1.05:1.75;g.lineJoin="round";g.lineCap="butt";
  for(l=0;l<o.laps&&l<U;l++){var e=Math.min(1,U-l),n=Math.max(2,Math.ceil(SEG*e)),L=laps[l],yy=R*(R0-STEP*l);
    g.beginPath();for(i=0;i<=n;i++){var v=l+e*i/n;P(rad(v,o.hot),OFF+v*TAU,.004);i?g.lineTo(px,py):g.moveTo(px,py);}
    var q=g.createLinearGradient(0,cy-yy*sp,0,cy+yy*sp);q.addColorStop(0,css(L.col,.42));q.addColorStop(1,css(L.col,.98));
    g.strokeStyle=q;g.globalCompositeOperation="lighter";g.globalAlpha=.16;g.lineWidth=lw*(4+L.h*2);g.stroke();g.globalAlpha=1;g.globalCompositeOperation="source-over";g.lineWidth=lw*(1+L.h*1.35);g.stroke();}
  /* nhãn chặng */
  for(i=0;i<4;i++){P(small?1.16:1.135,(mid[i][0]+mid[i][1])/2,.055);var tc=css(act[i]>.55?C["on-sky"]:C.ink),fs=small?14:17,ga=clamp(appear*2-1,0,1);g.globalAlpha=ga;
    if(i===3){if(small){fs=13;px+=1.5;}text("Kiểm",px,py-fs*.56,fs,700,tc);text("tra",px,py+fs*.56,fs,700,tc);}else text(ST[i],px,py,fs,700,tc);g.globalAlpha=1;}
  /* hạt nhân Claude */
  var bx,by,bz,bs=small?20:34,hs=heat>.5?G.hot:G.white;
  function bead(){glow(heat>.5?G.softHot:G.soft,bx,by,bs*2.4,.8);glow(hs,bx,by,bs*(1+.05*Math.sin(amb*7)),1);}
  function comet(){/* đuôi sao chổi */
    var len=Math.min(u,o.hot?.42:.26),m=30;g.lineCap="butt";g.globalCompositeOperation="lighter";var cc=o.hot?heatCol(heat):mix(C.sky,WHITE,.4);
    for(var z=0;z<m;z++){var k=z/m,v=u-len*(1-k);P(rad(v,o.hot),OFF+v*TAU,.012);var ax=px,ay=py;v=u-len*(1-(z+1)/m);P(rad(v,o.hot),OFF+v*TAU,.012);g.beginPath();g.moveTo(ax,ay);g.lineTo(px,py);g.lineWidth=lerp(.6,small?4:6.5,k*k);g.strokeStyle=css(cc,k*k*.85);g.stroke();}
    g.globalCompositeOperation="source-over";}
  var fill=o.hot?Math.min(1,u/o.full):u/o.laps,pg;
  if(t<T0){var k1=ease.inOut(clamp((t-.15)/(T0-.15),0,1));pg=page(0,0,null,false);P(R0*k1,OFF,.42*(1-k1)+.5*Math.sin(k1*PI)*.5);bx=px;by=py;bead();}
  else if(t<T1){P(rad(u,o.hot),OFF+u*TAU,.012);bx=px;by=py;bz=pz;if(bz<0){comet();P(rad(u,o.hot),OFF+u*TAU,.012);bx=px;by=py;bead();pg=page(fill,0,null,heat>.5);}else{pg=page(fill,0,null,heat>.5);comet();bead();}}
  else{var k2=ease.inOut(clamp((t-T1)/.7,0,1)),r1=rad(o.laps,o.hot);pg=page(1,done,null,heat>.5);P(r1*(1-k2),OFF,.52*k2+.25*Math.sin(k2*PI));bx=px;by=py-(rest?2*Math.sin(amb*1.6):0);bead();
    if(done>0&&done<1){g.globalAlpha=(1-done)*.7;ring(.2+done*.9,.01,2,css(heat>.5?C["sun-ink"]:C.sky));g.globalAlpha=1;}}
  text(t<T1+.4?"Việc của bạn":"Kết quả",cx,pg.bot+(small?13:19),small?13:15,650,css(C.ink));
  /* chữ dưới hình */
  if(t<T0)say("Claude nhận việc");
  else if(t<T1){var n1=Math.min(o.laps,Math.floor(u)+1);say(o.hot?(u>10?"Vòng "+n1+", nghĩ quá đà":u>7?"Vòng "+n1+", lợi ích giảm dần":"Vòng "+n1):"Vòng "+n1+": "+ST[Math.max(0,s)].toLowerCase());}
  else say(o.end);
  hotCap(o.hot&&u>10);}

/* ---------- cảnh cả nhóm ---------- */
var A=[];(function(){var r=CN.rng(9);for(var i=0;i<N;i++)A.push({a:i/N*TAU,go:.75+i*.12,dur:3.1+r()*1.1,ph:r()*TAU,laps:2+Math.round(r()*1.4),chk:0});})();
var FLY=.75,X0=6.6,E0=9.05,RA=.945,LR=.205,TOP=.05;
var cells=new Float32Array(N);
function block(x,y,s,lit,al){g.globalAlpha=al;rr(x-s/2,y-s/2,s,s,s*.2);g.fillStyle=css(mix(C["ink-2"],mix(C.sky,WHITE,.35),lit));g.fill();g.lineWidth=1.2;g.strokeStyle=css(WHITE,.35+.5*lit);g.stroke();g.globalAlpha=1;}
function arcPt(p,q,k,h){/* cung bay giữa hai agent, vồng lên khỏi mặt phẳng */
  if(q<p)q+=TAU;var b=4*k*(1-k);P(RA-.13*b,lerp(p,q,k),TOP+h*b);}
function drawTeam(t,amb,dt){
  var i,j,k,sz=small?9:15,rest=t>=endT(),end=clamp((t-10.75)/.6,0,1);
  LIT=mix(C.sky,WHITE,.2*end);halo(G.soft,1,.6+.25*end);
  ring(1.36,0,1.4,css(C.line,.8));
  /* tia nối tổ trưởng với từng agent */
  for(i=0;i<N;i++){var ag=A[i],o1=clamp((t-ag.go)/FLY,0,1),b1=clamp((t-E0-i*.09)/FLY,0,1);if(o1<=0)continue;
    P(.36,ag.a,0);var x0=px,y0=py;P(.36+.3*ease.out(o1),ag.a,0);g.beginPath();g.moveTo(x0,y0);g.lineTo(px,py);g.lineCap="round";g.lineWidth=(small?1.2:1.8)+b1*(small?1:1.8);g.strokeStyle=css(C.sky,.3+.45*b1);g.stroke();}
  /* chín tia, mỗi tia là phần việc của một agent; xa vẽ trước */
  var ord=[0,8,1,7,2,6,3,5,4];
  for(j=0;j<N;j++){i=ord[j];ag=A[i];var wk=clamp((t-ag.go-FLY)/ag.dur,0,1),got=t>ag.go+FLY,ap=ease.out(clamp(appear*1.7-Math.min(i,N-i)*.14,0,1));
    var lit=got?(wk<1?.20+.05*Math.sin(amb*5+ag.ph):.33):0;ag.lit=dt?(ag.lit||0)+(lit-(ag.lit||0))*(1-Math.exp(-dt*7)):lit;
    slab(ag.a-PI/N+.022,ag.a+PI/N-.022,.66,1.29,TOP,ag.lit,ap,(1-ap)*-.2);
    if(ap<.5)continue;
    /* vòng Đọc, Nghĩ, Làm, Kiểm tra thu nhỏ */
    P(RA,ag.a,TOP);var ox=px,oy=py,sc=R*D/(D-pz),ux=LR*sc,uy=LR*sc*sp;g.lineWidth=1.2;g.strokeStyle=css(C.ink,.26);g.beginPath();g.ellipse(ox,oy,ux,uy,0,0,TAU);g.stroke();
    for(k=0;k<4;k++){var qa=k*PI/2+PI/4;g.beginPath();g.arc(ox+ux*Math.cos(qa),oy+uy*Math.sin(qa),small?1.6:2.5,0,TAU);g.fillStyle=css(C.ink,.6);g.fill();}
    if(got){var tot=ag.laps*wk,le=ease.inOut;g.lineCap="round";g.lineWidth=small?1.4:2.2;g.strokeStyle=css(mix(C.sky,WHITE,.35),.95);
      for(k=0;k<ag.laps&&k<tot;k++){var fr=Math.min(1,tot-k),sh=1-k*.17;g.beginPath();g.ellipse(ox,oy,ux*sh,uy*sh,0,ag.ph,ag.ph+TAU*fr);g.stroke();}
      var ang=ag.ph+TAU*(wk<1?tot:tot+(rest?amb*.35:0)),sh2=1-Math.min(ag.laps-1,Math.floor(tot))*.17,ex=ox+ux*sh2*Math.cos(ang),ey=oy+uy*sh2*Math.sin(ang);
      glow(G.white,ex,ey,small?10:17,1);}
    /* phần việc nằm giữa vòng */
    var back=clamp((t-E0-i*.09)/FLY,0,1);
    if(got&&back<=0){block(ox,oy,sz,wk,1);}
    ag.ox=ox;ag.oy=oy;
    /* dấu đã được người khác soát */
    var ck=clamp((t-X0-(((i+N-2)%N)*.1)-.85)/.35,0,1);ag.ck=ck;
    if(ck>0){if(back>0||rest){g.globalAlpha=.9;}tick(ox,oy-1,small?10:15,ck,css(back>0?WHITE:C["on-sky"]),small?1.9:2.8);g.globalAlpha=1;
      if(ck<1){g.globalAlpha=1-ck;g.beginPath();g.ellipse(ox,oy,ux*(1+ck*.5),uy*(1+ck*.5),0,0,TAU);g.lineWidth=2;g.strokeStyle=css(WHITE);g.stroke();g.globalAlpha=1;}}}
  /* đường kiểm chéo */
  function arcs(front){for(var i=0;i<N;i++){var c=clamp((t-X0-i*.1)/.85,0,1);if(c<=0)continue;var p=A[i].a,q=A[(i+2)%N].a,m=26,e=ease.inOut(c),z,isF=-Math.cos((i+1)/N*TAU)>-.2;if(isF!==front)continue;
      var fade=lerp(1,.5,clamp((t-E0)/1,0,1));g.beginPath();for(z=0;z<=m;z++){arcPt(p,q,e*z/m,.36);z?g.lineTo(px,py):g.moveTo(px,py);}
      g.lineCap="round";g.strokeStyle=css(mix(C.sky,WHITE,.72));g.globalAlpha=.16*fade;g.lineWidth=small?4:7;g.stroke();g.globalAlpha=.9*fade;g.lineWidth=small?1.2:1.7;g.stroke();g.globalAlpha=1;
      if(c<1){arcPt(p,q,e,.36);glow(G.white,px,py,small?12:20,1);}
      else if(rest&&CN.moving){var gl=(amb*.28+i/N)%1;if(gl<.5){arcPt(p,q,gl*2,.36);glow(G.white,px,py,small?7:11,Math.sin(gl*TAU)*.9);}}}}
  arcs(false);
  for(i=0;i<N;i++){var out=t>=A[i].go,bk=clamp((t-E0-i*.09)/FLY,0,1);cells[i]=bk>=1?2:out?0:1;}
  var pg=page(0,end,cells,false),hy=pg.top-(small?13:22)-(rest?2*Math.sin(amb*1.6):0),hb=small?21:36;
  glow(G.soft,cx,hy,hb*2.6,.9);glow(G.white,cx,hy,hb*(1+.04*Math.sin(amb*4)),1);
  text(end>.3?"Một kết quả":"Tổ trưởng",cx,pg.bot+(small?13:19),small?13:15,650,css(C.ink));
  /* các phần việc bay đi rồi bay về */
  for(i=0;i<N;i++){ag=A[i];var f1=(t-ag.go)/FLY,f2=(t-E0-i*.09)/FLY,kk=-1,li=0;if(f1>0&&f1<1)kk=ease.inOut(f1);else if(f2>0&&f2<1){kk=1-ease.inOut(f2);li=1;}
    if(kk<0)continue;P(RA*kk,ag.a,TOP+.16*(1-kk)+.34*Math.sin(kk*PI));if(li)glow(G.sky,px,py,sz*1.7,.8);block(px,py,sz*lerp(.8,1,kk),li,1);}
  arcs(true);
  if(end>0&&end<1){g.globalAlpha=(1-end)*.8;ring(.25+end*1.0,.03,2,css(C.sky));g.globalAlpha=1;}
  say(t<.75?"Tổ trưởng nhận việc":t<2.5?"Tách việc thành chín phần":t<X0?"Chín agent làm cùng một lúc":t<E0?"Người này soát lại người kia":t<10.75?"Gom về một chỗ":OPT.ultra.end);hotCap(false);}

/* ---------- điều khiển ---------- */
var said="",hotOn=false,t=0,amb=0;
function say(s){if(s!==said){said=s;cap.textContent=s;}}
function hotCap(v){v=!!v;if(v!==hotOn){hotOn=v;cap.classList.toggle("is-hot",v);}}
function paint(dt){if(!W)return;cam();g.clearRect(0,0,W,H);if(solo)drawSolo(t,amb,dt);else drawTeam(t,amb,dt);}
var lp=CN.loop(function(dt){amb+=dt;t=Math.min(endT(),t+dt);if(appear<1)appear=Math.min(1,appear+dt*1.5);
  var o=OPT[cur],q=1-Math.exp(-dt*5),i;if(o.solo)for(i=0;i<4;i++)wd[i]+=(o.w[i]-wd[i])*q;
  yaw+=(tYaw-yaw)*q;tilt+=(tTilt-tilt)*q;paint(dt);});
function still(){lp.stop();t=endT();appear=1;amb=0;yaw=tilt=0;if(OPT[cur].solo)wd=OPT[cur].w.slice();paint(0);}
function play(){t=0;if(!CN.moving)still();else if(!lp.on)paint(0);}
function select(id,user){
  if(id===cur&&user){play();return;}
  cur=id;var o=OPT[id];IDS.forEach(function(k){btns[k].setAttribute("aria-pressed",String(k===id));panels[k].classList.toggle("on",k===id);});
  if(solo!==o.solo){solo=o.solo;appear=0;if(solo)wd=o.w.slice();}
  A.forEach(function(a){a.lit=0;});
  describe();if(user)live.textContent=o.name+": "+o.head.toLowerCase()+". "+(o.lead?o.lead+" ":"")+o.diff+" Chi phí so với Medium: "+o.cost+". "+(o.sub||"")+" Dùng khi: "+o.use;
  play();}
function describe(){var o=OPT[cur];
  note.textContent=o.solo?"Vệt sáng dài theo đúng tỉ lệ chi phí, lấy Medium là 3 vòng. Đây là hình minh họa, Claude không thật sự đếm vòng.":"Vẽ chín agent cho khớp với ví dụ thật ở phần chữ. Số agent thay đổi theo từng việc.";
  cv.c.setAttribute("aria-label",o.solo?"Hình minh họa: một đốm sáng là Claude đi vòng qua bốn chặng Đọc, Nghĩ, Làm, Kiểm tra. Ở mức "+o.name+" nó đi "+o.laps+" vòng"+(o.hot?", vệt chuyển dần sang đỏ vì nghĩ quá đà":"")+", trong khi Medium đi 3 vòng.":"Hình minh họa: tổ trưởng ở giữa tách việc cho chín agent xung quanh, mỗi agent tự làm vòng của mình, sau đó soát chéo cho nhau rồi gom về một kết quả.");}
stage.addEventListener("pointermove",function(e){if(e.pointerType!=="mouse")return;var b=stage.getBoundingClientRect();tYaw=((e.clientX-b.left)/b.width-.5)*.3;tTilt=((e.clientY-b.top)/b.height-.5)*.16;});
stage.addEventListener("pointerleave",function(){tYaw=tTilt=0;});
function motion(){again.style.visibility=CN.moving?"":"hidden";}
document.addEventListener("cn-motion",motion);motion();
function resize(w){
  root.classList.toggle("is-wide",w>=940);root.classList.toggle("is-narrow",w<600);
  var cw=stage.clientWidth;small=cw<520;W=cw;phi=small?1.0:.82;
  /* khít theo vòng ngoài (bán kính 1,36) sau khi chiếu phối cảnh */
  var c1=Math.cos(phi)*1.36,s1=Math.sin(phi)*1.36,up=s1*D/(D+c1),dn=s1*D/(D-c1);R=Math.min(W/2/1.42,520/(up+dn));H=Math.round(R*(up+dn)+22);
  cv.fit(W,H);cx=W/2;cy=R*up+8;paint(0);if(!lp.on&&!CN.moving)still();}
describe();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(!lp.on)paint(0);});
return {start:function(){lp.start();},stop:function(){lp.stop();},still:still,resize:resize};
});
