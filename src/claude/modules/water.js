/* ===== Cảnh "water": vòng tuần hoàn của nước, 5 bước =====
   Là kết quả sống của câu lệnh mẫu trong phần "Tạo chuyển động".
   Mọi hạt (hơi, giọt, mưa, dòng chảy) đều tính thẳng từ thời gian, nên dừng ở đâu cũng vẽ lại được y hệt. */
CN.module("water",function(root){
"use strict";
const TAU=Math.PI*2,clamp=CN.clamp,lerp=CN.lerp,el=CN.el;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const fr=x=>x-Math.floor(x);

/* ---------- lời ---------- */
const STEPS=[
 {n:"Bốc hơi",s:"Mặt trời làm nóng biển và hồ, nước hóa thành hơi rồi bay lên. Cây cũng thoát hơi nước qua lá."},
 {n:"Ngưng tụ",s:"Hơi nước lên cao gặp lạnh, tụ thành những giọt nhỏ li ti. Vô số giọt như thế làm nên đám mây."},
 {n:"Giáng thủy",s:"Giọt nước trong mây lớn dần, đủ nặng thì rơi xuống thành mưa. Trên núi cao, trời lạnh nên thành tuyết."},
 {n:"Dòng chảy mặt",s:"Nước mưa và tuyết tan chảy theo sườn dốc, gom vào suối, ra sông rồi về biển."},
 {n:"Thấm xuống đất",s:"Một phần nước không theo sông mà ngấm xuống đất thành nước ngầm, chảy rất chậm ra sông và biển. Rồi vòng lặp bắt đầu lại."}];
const DUR=[7.5,7.5,8,10,10.5];           // giây cho mỗi bước khi tự chạy
const LOOP=[0,0,.44,0,0];               // xem một bước mãi thì quay lại từ đâu
const STILL=[.62,.72,.8,.86,.62];        // vị trí giọt nước khi vẽ hình tĩnh

/* ---------- màu ---------- */
const hex=s=>{s=s.replace("#","");if(s.length===3)s=s.replace(/./g,"$&$&");return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16));};
const V={};["bg","panel","panel-2","line","ink","ink-2","sky","sky-lo","sun","sun-ink","on-sky"].forEach(k=>V[k]=hex(CN.css(root,"--"+k)||"#4884c0"));
const mix=(a,b,t)=>[0,1,2].map(i=>Math.round(a[i]+(b[i]-a[i])*t));
const css=(c,a)=>a==null?"rgb("+c+")":"rgba("+c+","+a+")";
const WHITE=[255,255,255],PEACH=mix(V["sun-ink"],WHITE,.35);
const LEAF=[mix([30,84,104],V.bg,.25),[46,116,132],[104,172,176]];                // cây cối: xanh lá ngả lam lúc rạng sáng
const SOIL={top:[74,58,66],sand:[142,114,106],sandHi:[186,154,140],rock:mix(V.bg,V["on-sky"],.35)};

/* ---------- khung trang ---------- */
const cv0=el("div",{"class":"w-stage"});
const num=el("span",{"class":"w-num"}),ttl=el("span"),say=el("p",{"class":"w-text"});
const head=el("div",{"class":"w-say"},el("p",{"class":"w-title"},num,ttl),say);
cv0.append(head);
const cv=CN.canvas2d(cv0,"Lát cắt một vùng đất có biển, đồng bằng, núi và các lớp đất, minh họa vòng tuần hoàn của nước.");
const g=cv.g;
const rail=el("div",{"class":"w-rail",role:"group","aria-label":"Chọn bước"});
const tabs=STEPS.map((s,i)=>{const fill=el("i"),b=el("button",{type:"button",onclick:()=>go(i,true)},el("span",{"class":"w-bar","aria-hidden":"true"},fill),el("span",{"class":"w-n",text:i+1}),el("span",{"class":"w-name",text:s.n}));
  b.fill=fill;b.k=-1;rail.append(b);return b;});
const back=el("button",{type:"button","class":"btn",text:"Lùi",onclick:()=>go((step+4)%5,true)});
const next=el("button",{type:"button","class":"btn go",text:"Tiếp",onclick:()=>go((step+1)%5,true)});
const play=el("button",{type:"button","class":"btn w-play",onclick:()=>setAuto(!auto)});
const live=el("p",{"class":"sr","aria-live":"polite"});
root.append(cv0,el("div",{"class":"w-ctl"},rail,el("div",{"class":"w-btns"},back,next,play)),live,
  el("p",{"class":"note w-note",text:"Chạm vào một con số trên hình để tới thẳng bước đó. Hình đã được vẽ đơn giản đi: hơi nước thật thì mắt thường không thấy, và ngoài đời nhiều giọt đi tắt, như mưa rơi thẳng xuống biển."}));

/* ---------- trạng thái ---------- */
let step=0,q=0,auto=CN.moving,T=0,hover=-1,born=false,fade=1,jump=null;
const w=[1,0,0,0,0];                    // độ "đang được nói tới" của từng bước
let grow=0,drift=0,rain=0;            // mây: độ lớn, vị trí (0 trên bờ biển, 1 trên núi), lượng mưa
const cam={x:600,y:300,z:1,vx:0,vy:0,vz:0,o:1};

/* ---------- địa hình: mọi thứ khai báo theo thước u = 0..1200 rồi mới co theo bề rộng ---------- */
const HOR=292,H=700;let W=1200,k=1,mode="",S=1;const X=u=>u*k;
function curve(p){const n=p.length,d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]);
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return x=>{if(x<=p[0][0])return p[0][1]+(x-p[0][0])*m[0];if(x>=p[n-1][0])return p[n-1][1]+(x-p[n-1][0])*m[n-1];
    let i=0;while(x>p[i+1][0])i++;const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*p[i][1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*p[i+1][1]+(t3-t2)*h*m[i+1];};}
const front=curve([[430,353],[500,360],[600,365],[700,363],[780,353],[860,335],[950,310],[1060,284],[1180,264],[1320,250]]);
const bed=curve([[-140,520],[0,508],[120,491],[220,463],[300,435],[360,403],[405,374],[430,353]]);
const top=u=>u<430?bed(u):front(u);
const table=curve([[280,440],[430,430],[600,427],[780,420],[950,402],[1180,376],[1320,364]]);          // mặt nước ngầm
const base=curve([[150,482],[300,490],[430,497],[620,503],[820,497],[1000,478],[1180,460],[1320,450]]); // đáy tầng chứa nước
const MY=.88,my=y=>332+(y-332)*MY;                                                                       // ép núi thấp bớt để mây có chỗ
const ridge=curve([[760,330],[835,262],[880,214],[940,168],[985,112],[1040,172],[1080,142],[1130,196],[1200,240],[1320,282]].map(p=>[p[0],my(p[1])]));
/* sông: x, y, nửa bề rộng */
const RIV=[[963,214,.7],[957,226,1.3],[965,238,1.7],[951,254,2.3],[955,267,2.9],[934,281,3.8],[902,291,4.8],[868,301,6],[836,310,7.4],[800,319,8.8],[764,328,10.2],[722,336,12],[664,344,17],[602,341,13],[556,327,9],[506,321,10],[462,329,15],[418,341,25]];
let riv=null;const NR=200;

/* hành trình của giọt nước được đánh dấu: [thời điểm, u, y].
   Bước 4 theo sông qua hồ ra tới biển. Bước 5 là phần nước rẽ xuống đáy hồ: giọt ở biển mờ đi rồi hiện lại ở hồ. */
const WAY=[
 [[0,250,354],[.12,256,340],[.42,300,292],[.72,372,250],[1,452,226]],
 [[0,452,226],[.3,540,200],[.55,630,184],[.8,690,176],[1,716,168]],
 [[0,716,168],[.2,800,134],[.42,928,112],[.5,934,120],[.72,939,168],[1,942,238]],
 [[0,942,238],[.036,951,254],[.067,950,270],[.126,924,285],[.24,868,301],[.283,836,310],[.332,800,319],[.38,764,328],[.436,722,336],[.513,664,344],[.594,602,341],[.656,556,327],[.722,506,321],[.78,462,329],[.84,418,341],[.916,360,349],[1,296,353]],
 [[0,668,346],[.1,664,382],[.24,652,420],[.34,626,452],[.56,500,466],[.76,352,458],[.86,268,430],[.94,250,390],[1,250,354]]
].map(p=>({x:curve(p.map(a=>[a[0],a[1]])),y:curve(p.map(a=>[a[0],a[2]]))}));
const PIN=[[300,292],[540,200],[939,178],[836,310],[470,466]];

/* máy quay [u, y, phóng], quầng sáng [u, y, rộng, cao] */
const CAM={
 d:{o:[600,288,.96],s:[[512,292,1.13],[640,268,1.16],[752,268,1.12],[690,290,1.08],[600,336,1.12]],h:560},
 t:{o:[600,318,1],s:[[430,306,1.17],[620,284,1.2],[830,280,1.2],[690,312,1.07],[570,344,1.1]],h:500},
 m:{o:[600,318,1],s:[[335,304,1.74],[640,276,1.66],[905,272,1.7],[640,306,1.44],[560,348,1.58]],h:404}};
const SPOT=[[290,300,400,210],[620,196,300,130],[950,180,300,190],[630,312,510,125],[610,440,500,120]];

/* nhãn trong hình: [u, y neo, lệch x, lệch y, canh, chữ, chỉ máy tính?] */
const TAG=[
 [[92,372,0,30,"center","Biển"],[552,262,26,-22,"left","Cây thoát hơi nước",[0,-23,"center"]],[664,350,30,40,"left","Hồ",[-4,46,"center"]]],
 [[628,252,0,0,"center","Lên tới đây thì đủ lạnh"],[742,140,46,-34,"left","Mây"]],
 [[1090,176,44,-26,"left","Tuyết"],[862,236,-40,-10,"right","Mưa"]],
 [[950,262,40,-10,"left","Suối"],[806,318,-14,-36,"right","Sông"],[270,372,0,34,"center","Biển",[0,32,"center",318,368]]],
 [[850,384,30,-30,"left","Nước thấm qua đất",[-16,0,"right",650,404]],[790,462,20,0,"left","Nước ngầm",[0,0,"center"]],[600,532,0,0,"center","Đá không thấm nước"]]];

/* ---------- hạt: chuẩn bị sẵn một lần ---------- */
const R=CN.rng(77),many=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const VAP=many(150,i=>{const a=i<104?0:i<122?1:2;                         // 0 biển, 1 hồ, 2 cây
  return {a,u:a===0?30+R()*370:a===1?622+R()*76:0,tree:Math.floor(R()*6),p:R(),d:4.2+R()*3.6,s:R()*TAU,r:a===0?3+R()*6:2.2+R()*3.4,h:a===0?96+R()*62:52+R()*48,o:R()};});
const WISP=many(13,i=>({a:i<11?0:1,u:i<11?40+i*34+R()*12:640+(i-11)*36,p:R(),d:6+R()*2.4,s:R()*TAU,h:i<11?104+R()*50:70}));
const PUFF=[];(function(){const c=CN.rng(9);[[-128,20,17],[-104,14,24],[-76,12,30],[-44,14,33],[-8,16,35],[30,15,34],[66,14,31],[98,16,25],[126,22,17],
  [-84,-10,25],[-54,-20,33],[-18,-30,38],[22,-26,36],[58,-14,30],[90,-2,22],[-32,-42,24],[2,-46,27],[34,-38,23],[0,-6,44],[-50,2,32],[52,4,32],[-84,8,24],[86,8,24],[-34,-20,31],[70,-4,28],[30,-14,34]]
  .forEach((p,i)=>PUFF.push({x:p[0],y:p[1],r:p[2],d:p[2]>=30?.3+c()*.22:c()*.42,s:c()*TAU}));})();
const DROP=many(170,i=>({f:PUFF[i%PUFF.length],u:392+R()*250,p:R(),d:3+R()*2.2,r:.9+R()*1.3,s:R()*TAU,ox:(R()-.5)*26,oy:(R()-.5)*20}));
const RAIN=many(190,()=>({u:R(),p:R(),d:.62+R()*.34,z:Math.pow(R(),.8),l:11+R()*13}));
const SNOW=many(90,()=>({u:R(),p:R(),d:2.6+R()*1.8,s:R()*TAU,r:1+R()*1.5}));
const FLOW=many(74,()=>({p:R(),v:.052+R()*.03,o:(R()-.5)*1.5,l:.012+R()*.02,b:R()}));
const ROLL=many(34,()=>({u:820+R()*300,p:R(),d:1.8+R()*1.2,to:.02+R()*.4,h:R()}));
const SEEP=many(86,()=>({u:R()<.3?628+R()*62:700+R()*470,p:R(),d:3.4+R()*2.8,s:R()*TAU,r:1.7+R()*1.5}));
const DEEPW=many(120,()=>({p:R(),v:.021+R()*.013,o:.1+R()*.8,l:9+R()*15,s:R()*TAU,b:R()}));
const WAVE=many(64,()=>({u:-120+R()*640,z:R(),s:R()*TAU,l:R()}));
const GLIT=many(40,i=>({z:(i+.5)/40,o:R()-.5,s:R()*TAU,v:1+R()*1.6}));

/* ---------- mảnh ảnh mềm ---------- */
function glow(c,mid,peak){peak=peak||1;const s=128,o=document.createElement("canvas");o.width=o.height=s;const x=o.getContext("2d"),r=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
  r.addColorStop(0,css(c,peak));r.addColorStop(mid||.4,css(c,.38*peak));r.addColorStop(1,css(c,0));x.fillStyle=r;x.fillRect(0,0,s,s);return o;}
const gSun=glow(mix(V.sun,V["sun-ink"],.45),.3),gWarm=glow(PEACH,.36),gSky=glow(V.sky,.32),gDot=glow(WHITE,.42),gMist=glow(mix(V.sky,WHITE,.8),.5,.8);

/* ---------- mặt trời và 8 tia theo tỉ lệ logo: khe hở đều, góc bo nhẹ ---------- */
const SK=.92,RAYS=many(8,i=>{const p=new Path2D(),a0=Math.PI*(1+i/8),a1=a0+Math.PI/8,r0=68*SK,r1=141*SK,gp=4.4,P=(r,a,sg)=>[r*Math.cos(a)-sg*gp*Math.sin(a),r*Math.sin(a)+sg*gp*Math.cos(a)];
  const c=[P(r0,a0,1),P(r1,a0,1),P(r1,a1,-1),P(r0,a1,-1)],am=(a0+a1)/2,o=[r1*1.045*Math.cos(am),r1*1.045*Math.sin(am)],b=(m,n,d)=>{const l=Math.hypot(n[0]-m[0],n[1]-m[1]);return [m[0]+(n[0]-m[0])*d/l,m[1]+(n[1]-m[1])*d/l];};
  const s0=b(c[0],c[1],3),e1=b(c[1],c[0],6),t1=b(c[1],o,6),t2=b(c[2],o,6),e2=b(c[2],c[3],6),s3=b(c[3],c[2],3),k3=b(c[3],c[0],3),k0=b(c[0],c[3],3);
  p.moveTo(...s0);p.lineTo(...e1);p.quadraticCurveTo(...c[1],...t1);p.quadraticCurveTo(...o,...t2);p.quadraticCurveTo(...c[2],...e2);p.lineTo(...s3);p.quadraticCurveTo(...c[3],...k3);p.lineTo(...k0);p.quadraticCurveTo(...c[0],...s0);p.closePath();return {p,a:am};});
const SUNU=212;

/* ================= VẼ SẴN CÁC LỚP ĐỨNG YÊN ================= */
let far,land,wood,sunG,shaftG,dropG,pAqua,pSea,skyG,seaG,bodyG,scrim,veil,lakeP;
const X0=-140,X1=1340;
function bake(draw,u0,u1,y0,y1){u0=u0==null?X0:u0;u1=u1||X1;y0=y0||0;y1=y1||H;const c=document.createElement("canvas"),wd=X(u1)-X(u0);c.width=Math.ceil(wd*S);c.height=Math.ceil((y1-y0)*S);const x=c.getContext("2d");x.setTransform(S,0,0,S,-X(u0)*S,-y0*S);x.lineJoin=x.lineCap="round";draw(x);return {c,x:X(u0),y:y0,w:c.width/S,h:c.height/S};}
const put=o=>g.drawImage(o.c,o.x,o.y,o.w,o.h);
function shape(x,pts,fill){x.beginPath();pts.forEach((p,i)=>x[i?"lineTo":"moveTo"](X(p[0]),p[1]));x.closePath();if(fill){x.fillStyle=fill;x.fill();}}
function strip(x,a,b,f1,f2,stp){x.beginPath();for(let u=a;u<=b;u+=stp||6)x[u===a?"moveTo":"lineTo"](X(u),f1(u));for(let u=b;u>=a;u-=stp||6)x.lineTo(X(u),f2(u));x.closePath();}
function vgrad(x,y0,y1,st){const l=x.createLinearGradient(0,y0,0,y1);st.forEach(s=>l.addColorStop(s[0],s[1]));return l;}

function drawFar(x){const r=CN.rng(5);
  // mây mỏng xa
  [[640,118,150,5],[520,140,90,3.5],[1010,60,170,5],[1130,82,110,4],[330,96,80,3]].forEach(c=>{x.fillStyle=css(mix(V.sky,PEACH,.25),.2);x.beginPath();x.ellipse(X(c[0]),c[1],c[2]*Math.max(.6,k),c[3],0,0,TAU);x.fill();});
  function range(a,b,y0,amp,rough,col,lit,seed){const q1=CN.rng(seed),pts=[];const pk=many(Math.round((b-a)/66),i=>({u:a+30+i*66+q1()*34,h:amp*(.45+q1()*.55),w:62+q1()*52}));
    const f=u=>{let m=0;pk.forEach(p=>{m=Math.max(m,p.h*(1-Math.abs(u-p.u)/p.w));});return y0-m*sm(a,a+150,u)-3*Math.sin(u*rough)*sm(a,a+90,u);};
    x.beginPath();x.moveTo(X(a),HOR+30);for(let u=a;u<=b;u+=3)x.lineTo(X(u),f(u));x.lineTo(X(b),HOR+30);x.closePath();
    x.fillStyle=vgrad(x,y0-amp,HOR+8,[[0,css(col)],[1,css(mix(col,lit,.62))]]);x.fill();
    // sườn đón nắng
    pk.forEach(p=>{if(p.h<amp*.6)return;x.save();x.clip();x.beginPath();x.moveTo(X(p.u),y0-p.h);x.lineTo(X(p.u-p.w*.9),y0+6);x.lineTo(X(p.u-p.w*.12),y0+6);x.lineTo(X(p.u-p.w*.2),y0-p.h*.42);x.closePath();x.fillStyle=css(mix(lit,PEACH,.35),.3);x.fill();x.restore();
      x.beginPath();x.moveTo(X(a),HOR+30);for(let u=a;u<=b;u+=3)x.lineTo(X(u),f(u));x.lineTo(X(b),HOR+30);x.closePath();});}
  range(452,X1,HOR,84,.09,mix(V["sky-lo"],V.panel,.25),mix(V.sky,PEACH,.35),21);
  range(520,X1,HOR+4,60,.13,mix(V["sky-lo"],V.panel,.55),mix(V.sky,V["sky-lo"],.35),40);
}

function conifer(x,px,py,h,c){const wd=h*.36;x.fillStyle=css(c[0]);x.fillRect(px-.8,py-2,1.6,3);
  for(let i=0;i<3;i++){const y=py-h*.1-i*h*.27,w2=wd*(1-i*.26),t=y-h*.4;x.fillStyle=css(c[0]);x.beginPath();x.moveTo(px,t);x.lineTo(px+w2,y);x.lineTo(px-w2,y);x.closePath();x.fill();
    x.fillStyle=css(c[1]);x.beginPath();x.moveTo(px,t);x.lineTo(px-w2,y);x.lineTo(px-w2*.12,y-h*.03);x.closePath();x.fill();}}
function broad(x,px,py,h){const s=h/100;x.strokeStyle=css(mix(SOIL.top,V.bg,.2));x.lineWidth=5*s;x.beginPath();x.moveTo(px,py+1);x.quadraticCurveTo(px-1*s,py-24*s,px+1*s,py-46*s);x.stroke();
  x.lineWidth=2.6*s;x.beginPath();x.moveTo(px,py-26*s);x.lineTo(px-15*s,py-46*s);x.moveTo(px,py-32*s);x.lineTo(px+15*s,py-50*s);x.stroke();
  const p=new Path2D();[[-25,-51,17],[-6,-47,18],[16,-51,19],[30,-62,14],[-30,-67,15],[-10,-74,22],[13,-78,19],[0,-90,14],[2,-62,20]].forEach(q=>{p.moveTo(px+(q[0]+q[2])*s,py+q[1]*s);p.arc(px+q[0]*s,py+q[1]*s,q[2]*s,0,TAU);});
  x.fillStyle=css(LEAF[0]);x.fill(p);x.save();x.clip(p);
  [[mix(LEAF[0],LEAF[1],.75),-5,-5],[mix(LEAF[1],LEAF[2],.42),-14,-13],[mix(LEAF[2],PEACH,.12),-26,-22],[mix(LEAF[2],PEACH,.5),-43,-37]].forEach(l=>{x.save();x.translate(l[1]*s,l[2]*s);x.fillStyle=css(l[0]);x.fill(p);x.restore();});x.restore();}
const TREES=[[548,356,104],[486,336,50],[512,330,40],[574,322,34],[528,346,58],[740,350,46]];

function drawLand(x){const r=CN.rng(31);
  /* --- khối núi chính --- */
  const sil=[[752,340],[786,308],[812,288],[835,262],[850,250],[862,232],[880,212],[893,226],[903,222],[918,198],[930,186],[942,164],[956,150],[968,130],[985,110],[997,126],[1008,132],[1020,152],[1040,174],[1052,164],[1064,150],[1080,140],[1094,154],[1106,164],[1126,192],[1150,214],[1190,236],[1236,262],[1340,290],[1340,380],[752,380]];
  const litTop=mix(V.sky,PEACH,.45),lit=mix(V["sky-lo"],V.sky,.42),shT=mix(V.panel,V["sky-lo"],.34),shB=mix(V["sky-lo"],V.panel,.2);
  x.save();x.transform(1,0,0,MY,0,332*(1-MY));
  shape(x,sil,vgrad(x,110,330,[[0,css(litTop)],[.35,css(mix(litTop,lit,.6))],[1,css(mix(lit,LEAF[1],.35))]]));
  x.save();x.clip();
  const shade=vgrad(x,110,330,[[0,css(shT)],[1,css(shB)]]);
  const S1=[[985,106],[991,136],[980,158],[996,186],[985,214],[1006,250],[994,290],[1012,380],[1092,380],[1070,290],[1056,236],[1046,200],[1040,174],[1020,150],[1004,126]];
  const S2=[[1080,136],[1088,166],[1077,194],[1096,226],[1086,268],[1108,380],[1340,380],[1340,280],[1236,258],[1190,232],[1150,210],[1126,188],[1106,160],[1092,146]];
  const S0=[[880,208],[886,234],[875,254],[892,284],[884,380],[930,380],[918,290],[908,250],[903,220],[892,222]];
  [S1,S2,S0].forEach(s=>shape(x,s,shade));
  // các nếp núi: mảng sáng và tối nhỏ
  const fold=(p,c)=>shape(x,p,c),hi=css(PEACH,.32),mid=css(shT,.42),lo=css(V["on-sky"],.2);
  fold([[985,112],[962,142],[950,176],[958,170],[966,196],[975,170],[982,150]],hi);
  fold([[942,166],[926,192],[914,232],[925,222],[930,262],[944,226],[940,204],[950,184]],mid);
  fold([[966,196],[952,232],[950,290],[970,300],[978,250],[972,222]],mid);
  fold([[1080,142],[1064,156],[1056,184],[1064,180],[1070,206],[1078,176]],hi);
  fold([[1056,186],[1050,216],[1064,268],[1076,300],[1084,268],[1072,226]],mid);
  fold([[880,214],[862,236],[848,268],[858,262],[862,286],[874,256]],hi);
  fold([[846,268],[826,296],[830,330],[858,330],[856,290]],mid);
  fold([[1004,150],[1022,186],[1030,240],[1016,216],[1008,190]],lo);
  fold([[1106,172],[1132,212],[1150,262],[1126,238],[1116,206]],lo);
  fold([[1160,226],[1200,250],[1230,290],[1194,276]],lo);
  x.restore();
  /* tuyết: phần đón nắng trắng, phần khuất nắng xanh */
  const cap=(p,sh)=>{x.save();shape(x,p,vgrad(x,108,190,[[0,css(mix(WHITE,PEACH,.16))],[1,css(mix(WHITE,V.sky,.16))]]));x.clip();shape(x,sh,css(mix(V.sky,WHITE,.2)));x.restore();};
  cap([[985,109],[968,129],[956,149],[942,163],[932,184],[941,180],[947,192],[955,176],[962,184],[968,205],[976,182],[984,196],[990,214],[998,190],[1007,200],[1012,180],[1020,186],[1022,160],[1020,152],[1008,132],[997,126]],S1);
  cap([[1080,139],[1064,150],[1053,164],[1050,178],[1058,174],[1064,188],[1071,174],[1079,192],[1088,178],[1096,192],[1102,174],[1112,180],[1106,164],[1094,154]],S2);
  x.restore();

  /* --- đồi rừng chân núi --- */
  const hill=curve([[690,322],[760,306],[830,298],[900,292],[980,280],[1080,262],[1180,246],[1340,226]]);
  strip(x,690,1340,hill,()=>400);x.fillStyle=vgrad(x,240,350,[[0,css(mix(LEAF[1],V["sky-lo"],.45))],[1,css(LEAF[1])]]);x.fill();
  for(let u=1330;u>742;u-=7+r()*5){if(u>842&&u<902)continue;const s=9+r()*9+sm(850,1200,u)*5;conifer(x,X(u),hill(u)+3+r()*8,s,[mix(LEAF[0],V["sky-lo"],.28),mix(LEAF[1],V.sky,.22)]);}

  /* --- mặt đất nhìn chếch: từ chân đồi ra mép lát cắt --- */
  const rear=curve([[468,299],[540,302],[640,304],[760,308],[850,310],[950,296],[1080,274],[1200,254],[1340,236]]);
  x.beginPath();x.moveTo(X(474),299);for(let u=474;u<=1340;u+=6)x.lineTo(X(u),rear(u));for(let u=1340;u>=430;u-=6)x.lineTo(X(u),front(u)+4);
  x.lineTo(X(404),bed(404));x.quadraticCurveTo(X(446),332,X(452),318);x.quadraticCurveTo(X(456),306,X(474),299);x.closePath();
  x.fillStyle=vgrad(x,292,366,[[0,css(mix(LEAF[2],PEACH,.3))],[.45,css(mix(LEAF[1],LEAF[2],.45))],[1,css(LEAF[1])]]);x.fill();
  x.save();x.clip();
  // ruộng: các dải cong theo thế đất
  for(let i=0;i<8;i++){x.beginPath();const y=303+i*i*.95+i*2;x.moveTo(X(470),y);for(let u=470;u<=860;u+=10)x.lineTo(X(u),y+7*Math.sin((u-430)*.0074)+i*.8);x.strokeStyle=css(i%2?LEAF[2]:LEAF[0],i%2?.5:.36);x.lineWidth=1+i*.34;x.stroke();}
  for(let i=0;i<9;i++){x.beginPath();const u=500+i*36;x.moveTo(X(u+26),300);x.quadraticCurveTo(X(u+4),330,X(u-26),372);x.strokeStyle=css(LEAF[0],.22);x.lineWidth=1.2;x.stroke();}
  // bãi cát
  x.beginPath();x.moveTo(X(476),296);x.quadraticCurveTo(X(470),312,X(474),326);x.quadraticCurveTo(X(474),344,X(452),360);x.lineTo(X(380),380);x.lineTo(X(380),296);x.closePath();x.fillStyle=css(mix(SOIL.sandHi,PEACH,.55));x.fill();
  // bóng đồi
  x.beginPath();for(let u=790;u<=1340;u+=10)x[u===790?"moveTo":"lineTo"](X(u),rear(u)-4);for(let u=1340;u>=790;u-=10)x.lineTo(X(u),lerp(rear(u),front(u),.72)+6*Math.sin(u*.03));x.closePath();x.fillStyle=css(LEAF[0],.42);x.fill();
  x.restore();

  /* --- sông --- */
  const rib=(ww,c)=>{x.beginPath();for(let i=0;i<=NR;i++){const a=i*5;x[i?"lineTo":"moveTo"](riv[a]+riv[a+3]*riv[a+2]*ww,riv[a+1]+riv[a+4]*riv[a+2]*ww);}for(let i=NR;i>=0;i--){const a=i*5;x.lineTo(riv[a]-riv[a+3]*riv[a+2]*ww,riv[a+1]-riv[a+4]*riv[a+2]*ww);}x.closePath();x.fillStyle=c;x.fill();};
  x.save();x.beginPath();x.moveTo(X(474),0);x.lineTo(X(474),299);x.quadraticCurveTo(X(456),306,X(452),318);x.quadraticCurveTo(X(446),332,X(404),bed(404));x.lineTo(X(404),H);x.lineTo(X(1340),H);x.lineTo(X(1340),0);x.closePath();x.clip();
  rib(1.3,css(mix(LEAF[0],V.bg,.1),.42));
  rib(1,vgrad(x,190,350,[[0,css(mix(V.sky,WHITE,.6))],[.5,css(mix(V.sky,V["sky-lo"],.25))],[1,css(mix(V["sky-lo"],V.sky,.38))]]));

  x.restore();

  /* --- mặt cắt: các lớp đất --- */
  // cát, đất thấm nước
  strip(x,X0,X1,u=>top(u)+(u<430?0:2),()=>H);x.fillStyle=vgrad(x,280,470,[[0,css(SOIL.sand)],[1,css(mix(SOIL.sand,SOIL.top,.4))]]);x.fill();
  x.save();x.clip();
  for(let i=0;i<1900;i++){const u=X0+r()*(X1-X0),d=r(),y=lerp(top(u)+12,Math.max(table(u),top(u)+6),d),s=.5+r()*1.3;x.fillStyle=r()<.5?css(SOIL.sandHi,.55):css(SOIL.top,.5);x.beginPath();x.arc(X(u),y,s,0,TAU);x.fill();}
  for(let i=0;i<120;i++){const u=300+r()*1040,y=lerp(top(u)+22,table(u)-4,r()),s=2+r()*3.4;x.fillStyle=css(mix(SOIL.sandHi,V["sky-lo"],.3),.75);x.beginPath();x.ellipse(X(u),y,s*1.4,s,r()*.8-.4,0,TAU);x.fill();}
  // lớp đất mặt sẫm
  strip(x,424,X1,u=>front(u),u=>front(u)+13+3*Math.sin(u*.05)+2*Math.sin(u*.13));x.fillStyle=css(SOIL.top);x.fill();
  x.restore();
  // tầng chứa nước: sỏi ngâm trong nước
  pAqua=new Path2D();for(let u=162;u<=X1;u+=6)pAqua[u===162?"moveTo":"lineTo"](X(u),Math.max(table(u),top(u)));for(let u=X1;u>=162;u-=6)pAqua.lineTo(X(u),Math.max(base(u),top(u)));pAqua.closePath();
  x.fillStyle=vgrad(x,370,505,[[0,css(mix(V["sky-lo"],V.sky,.28))],[1,css(mix(V["sky-lo"],V.panel,.55))]]);x.fill(pAqua);
  x.save();x.clip(pAqua);
  const st=[];for(let i=0;i<5200&&st.length<780;i++){const u=150+r()*1190,y=lerp(table(u)+4,base(u)-2,r()),s=(3.4+r()*r()*8.6),px=X(u);let ok=true;for(const o of st)if(Math.abs(o[0]-px)<30&&Math.hypot((o[0]-px)/1.22,o[1]-y)<o[2]+s+1.7){ok=false;break;}if(ok)st.push([px,y,s,r()]);}
  st.forEach(s=>{const c=mix(mix(SOIL.sand,V["sky-lo"],.42+s[3]*.3),V.panel,.12),a=(s[3]-.5)*.9;x.fillStyle=css(mix(c,V["on-sky"],.38));x.beginPath();x.ellipse(s[0],s[1],s[2]*1.22,s[2],a,0,TAU);x.fill();
    x.fillStyle=css(c);x.beginPath();x.ellipse(s[0]-s[2]*.1,s[1]-s[2]*.14,s[2]*1.06,s[2]*.8,a,0,TAU);x.fill();
    x.fillStyle=css(mix(c,WHITE,.34),.75);x.beginPath();x.ellipse(s[0]-s[2]*.36,s[1]-s[2]*.42,s[2]*.42,s[2]*.2,a-.4,0,TAU);x.fill();});
  x.restore();
  x.beginPath();for(let u=290;u<=X1;u+=6)x[u===290?"moveTo":"lineTo"](X(u),Math.max(table(u),top(u)));x.strokeStyle=css(mix(V.sky,WHITE,.3),.85);x.lineWidth=1.6;x.stroke();
  // đá gốc không thấm
  strip(x,X0,X1,u=>Math.max(u<150?482:base(u),top(u)),()=>H);x.fillStyle=vgrad(x,455,610,[[0,css(mix(SOIL.rock,V["sky-lo"],.24))],[.55,css(mix(SOIL.rock,V.bg,.4))],[1,css(V.bg)]]);x.fill();
  x.save();x.clip();
  for(let row=0;row<4;row++){let u=-140+r()*30;while(u<1340){const wd=54+r()*78,sk=(r()-.5)*26,y0=v=>base(clamp(v,150,1340))+[0,24,54,92][row],y1=v=>base(clamp(v,150,1340))+[24,54,92,140][row],m=2.4,al=[.62,.4,.22,.1][row];
    const c=mix(mix(SOIL.rock,V["sky-lo"],.16+r()*.3),V["on-sky"],r()*.35);shape(x,[[u+m,y0(u)+m],[u+wd*.5,y0(u+wd*.5)+m+r()*3],[u+wd-m,y0(u+wd)+m],[u+wd-m+sk,y1(u+wd)-r()*3],[u+wd*.45+sk,y1(u+wd*.45)-r()*4],[u+m+sk,y1(u)]],css(c,al));
    shape(x,[[u+m,y0(u)+m],[u+wd*.5,y0(u+wd*.5)+m],[u+wd-m,y0(u+wd)+m],[u+wd*.62,y0(u+wd*.5)+m+5]],css(V.sky,al*.2));u+=wd;}}
  x.restore();
  x.beginPath();for(let u=150;u<=X1;u+=6)x[u===150?"moveTo":"lineTo"](X(u),Math.max(base(u),top(u)));x.strokeStyle=css(V["on-sky"],.5);x.lineWidth=2.4;x.stroke();

  /* --- hồ bị cắt ngang --- */
  lakeP=new Path2D();lakeP.moveTo(X(612),356);lakeP.quadraticCurveTo(X(622),388,X(660),390);lakeP.quadraticCurveTo(X(698),388,X(712),355);lakeP.closePath();
  x.fillStyle=css(mix(SOIL.top,V.bg,.25));x.save();x.translate(0,3);x.fill(lakeP);x.restore();
  x.fillStyle=vgrad(x,352,392,[[0,css(mix(V["sky-lo"],V.sky,.36))],[1,css(mix(V["sky-lo"],V.panel,.65))]]);x.fill(lakeP);

  /* --- rễ, cỏ, cây --- */
  x.strokeStyle=css(mix(SOIL.sandHi,SOIL.top,.35));[[-1,-26,30],[1,24,34],[-.4,-8,46],[.5,12,42],[-1.4,-40,16],[1.4,38,17]].forEach(a=>{x.lineWidth=2;const px=X(548),py=front(548)+2;x.beginPath();x.moveTo(px+a[0]*2,py-2);x.quadraticCurveTo(px+a[1]*.35,py+a[2]*.55,px+a[1],py+a[2]);x.stroke();x.lineWidth=1;x.beginPath();x.moveTo(px+a[1]*.6,py+a[2]*.66);x.lineTo(px+a[1]*1.35,py+a[2]*.86);x.stroke();});
  [[430,612],[712,X1]].forEach(a=>{x.beginPath();for(let u=a[0];u<=a[1];u+=6)x[u===a[0]?"moveTo":"lineTo"](X(u),front(u)+1);x.strokeStyle=css(LEAF[0]);x.lineWidth=4;x.stroke();x.beginPath();for(let u=a[0];u<=a[1];u+=6)x[u===a[0]?"moveTo":"lineTo"](X(u),front(u)-1);x.strokeStyle=css(LEAF[1]);x.lineWidth=2.4;x.stroke();});
  for(let u=436;u<X1;u+=2.6/k){if(u>612&&u<712)continue;const y=front(u),h=3+r()*4.6;x.strokeStyle=css(r()<.45?LEAF[2]:LEAF[1]);x.lineWidth=1.2;x.beginPath();x.moveTo(X(u),y-.5);x.lineTo(X(u)+(r()-.4)*3,y-h-1);x.stroke();}
}
function drawWood(x){TREES.slice(1).sort((a,b)=>a[1]-b[1]).concat([TREES[0]]).forEach(t=>broad(x,X(t[0]),t[1]+(t===TREES[0]?6:0),t[2]));}

/* ================= DỰNG LẠI KHI ĐỔI BỀ RỘNG ================= */
let vw=0,vh=0,dpr=1,camS=null,small=false;
function layout(width){const m=width>=900?"d":width>=560?"t":"m",C0=CAM[m];
  vw=width;vh=C0.h;small=m==="m";cv.fit(vw,vh);dpr=cv.c.width/vw;
  const nW=m==="d"?1200:m==="t"?960:700;
  const zf=m==="d"?1:vw/nW,mz=Math.max(...C0.s.map(a=>a[2]))*zf*(m==="d"?vw/1152:1),nS=Math.min(2.2,dpr*mz);
  camS=[C0.o,...C0.s].map(a=>{const z=a[2]*(m==="d"?vw/1152:zf);return {u:a[0],y:a[1],z};});
  if(m!==mode||Math.abs(nS-S)>.08){mode=m;W=nW;k=W/1200;S=nS;build();}
  const dr=small?9:11;dropG=vgrad(g,-dr*2,dr*1.15,[[0,css(WHITE)],[.38,css(mix(V.sky,WHITE,.6))],[.72,css(V.sky)],[1,css(mix(V.sky,V["sky-lo"],.75))]]);
  scrim=g.createLinearGradient(0,0,0,230);scrim.addColorStop(0,css(V.bg,.94));scrim.addColorStop(.5,css(V.bg,.62));scrim.addColorStop(1,css(V.bg,0));
}
function build(){
  // sông: lấy mẫu đều theo chiều dài
  const L=[0];for(let i=1;i<RIV.length;i++)L[i]=L[i-1]+Math.hypot(X(RIV[i][0])-X(RIV[i-1][0]),RIV[i][1]-RIV[i-1][1]);
  const f=j=>curve(RIV.map((p,i)=>[L[i],j?p[j]:X(p[0])])),fx=f(0),fy=f(1),fw=f(2),tot=L[L.length-1];riv=new Float32Array((NR+1)*5);
  for(let i=0;i<=NR;i++){const s=tot*i/NR,dx=fx(s+2)-fx(s-2),dy=fy(s+2)-fy(s-2),l=Math.hypot(dx,dy)||1;riv.set([fx(s),fy(s),fw(s),-dy/l*1.15,dx/l*.82],i*5);}
  land=bake(drawLand);far=bake(drawFar);wood=bake(drawWood,440-60/k,740+60/k,236,412);
  const pk=mix(mix(V.sky,WHITE,.25),PEACH,.5);
  skyG=vgrad(g,20,HOR,[[0,css(V.bg)],[.42,css(mix(V.bg,V["sky-lo"],.52))],[.74,css(mix(V["sky-lo"],V.sky,.42))],[1,css(pk)]]);
  seaG=vgrad(g,HOR,358,[[0,css(mix(pk,V.sky,.45))],[.25,css(mix(V["sky-lo"],V.sky,.6))],[1,css(mix(V["sky-lo"],V.panel,.12))]]);
  bodyG=vgrad(g,350,510,[[0,css(mix(V["sky-lo"],V.sky,.3),.96)],[.3,css(mix(V["sky-lo"],V.panel,.3),.97)],[1,css(mix(V.panel,V["on-sky"],.55),.98)]]);
  veil=g.createRadialGradient(0,0,0,0,0,1);veil.addColorStop(0,css(V.bg,0));veil.addColorStop(.56,css(V.bg,0));veil.addColorStop(.86,css(V.bg,.42));veil.addColorStop(1,css(V.bg,.58));
  sunG=vgrad(g,-54,6,[[0,css(mix(V.sun,V["sun-ink"],.5))],[.55,css(V.sun)],[1,css(V.sun)]]);
  shaftG=vgrad(g,350,500,[[0,css(mix(V.sky,WHITE,.6),.26)],[1,css(V.sky,0)]]);
}

/* ================= VẼ MỖI KHUNG ================= */
const world=()=>g.setTransform(dpr*cam.z,0,0,dpr*cam.z,dpr*(vw/2-cam.x*cam.z),dpr*(vh/2-cam.y*cam.z));
const flat=()=>g.setTransform(dpr,0,0,dpr,0,0);
const px=x=>(x-cam.x)*cam.z+vw/2,py=y=>(y-cam.y)*cam.z+vh/2;
const swell=(x,t)=>354+(2.4*Math.sin(x*.021-t*1.25)+1.6*Math.sin(x*.043+t*.95)+.8*Math.sin(x*.09-t*2.1))*(1-.65*sm(X(300),X(430),x));
function river(s,o,out){s=clamp(s,0,1)*NR;const i=Math.min(NR-1,s|0),f=s-i,a=i*5,b=a+5,wd=lerp(riv[a+2],riv[b+2],f)*o;out.x=lerp(riv[a],riv[b],f)+lerp(riv[a+3],riv[b+3],f)*wd;out.y=lerp(riv[a+1],riv[b+1],f)+lerp(riv[a+4],riv[b+4],f)*wd;return out;}
const A={x:0,y:0},B={x:0,y:0};
const cloudAt=()=>{A.x=X(lerp(716,985,drift));A.y=lerp(176,104,drift);return A;};
const C_LO=many(13,i=>css(mix(mix(V["sky-lo"],V.sky,.6),mix(V.panel,V["sky-lo"],.2),i/12))),C_MI=many(13,i=>css(mix(mix(V.sky,WHITE,.6),mix(V["sky-lo"],V.sky,.12),i/12))),C_HI=many(13,i=>css(mix(WHITE,mix(V.sky,V["sky-lo"],.18),i/12)));
const cS={ink:css(V.ink),sky:css(V.sky),mist:css(mix(V.sky,WHITE,.7)),peach:css(PEACH),sun:css(V.sun),sunHi:css(mix(V.sun,V["sun-ink"],.55)),lo:css(V["sky-lo"]),deep:css(V["on-sky"]),foam:css(mix(V.sky,WHITE,.78)),drop:css(mix(V.sky,WHITE,.45)),ray:css(mix(V["sky-lo"],V.sky,.22))};

function paint(){const t=T,z=cam.z,active=w;
  g.globalAlpha=1;flat();g.clearRect(0,0,vw,vh);
  /* trời */
  world();const xl=cam.x-vw/2/z-2,xw=vw/z+4;g.fillStyle=skyG;g.fillRect(xl,cam.y-vh/2/z-2,xw,HOR+70-(cam.y-vh/2/z-2));
  /* lớp xa: trôi chậm hơn mặt đất một chút, luôn bám đường chân trời */
  const zo=camS[0].z,z2=lerp(zo,z,.72),cx2=lerp(W/2,cam.x,.8),hy=py(HOR);
  const deepT=(zz,cx)=>g.setTransform(dpr*zz,0,0,dpr*zz,dpr*(vw/2-cx*zz),dpr*(hy-HOR*zz));
  const z3=lerp(zo,z,.8),cx3=lerp(W/2,cam.x,.86);deepT(z3,cx3);
  const sx=X(SUNU);
  g.globalAlpha=.34+.2*active[0];g.drawImage(gSun,sx-230,HOR-170,460,340);
  g.globalAlpha=.6;g.drawImage(gWarm,sx-480,HOR-64,960,128);
  g.save();g.translate(sx,HOR);
  for(let i=0;i<RAYS.length;i++){const pu=.5+.5*Math.sin(t*1.7-i*.8);g.globalAlpha=.86;g.fillStyle=cS.ray;g.fill(RAYS[i].p);g.globalAlpha=(.12+.7*pu*pu)*active[0];g.fillStyle=cS.sky;g.fill(RAYS[i].p);}
  g.restore();
  g.globalAlpha=1;g.save();g.translate(sx,HOR);g.fillStyle=sunG;g.beginPath();g.arc(0,0,55*SK+3,0,TAU);g.fill();g.restore();
  const sunX=((vw/2+(sx-cx3)*z3)-vw/2)/z+cam.x;
  deepT(z2,cx2);g.globalAlpha=1;put(far);
  flat();if(!small&&vw>=900){g.fillStyle=scrim;g.fillRect(0,0,vw,230);}

  /* biển nhìn chếch */
  world();g.fillStyle=seaG;g.fillRect(xl,HOR,X(490)-xl,70);
  g.globalAlpha=.4+.35*active[0];g.drawImage(gSun,sunX-150,HOR-34,300,110);
  g.globalAlpha=1;g.lineCap="round";
  for(let c=0;c<2;c++){g.beginPath();for(let i=c;i<WAVE.length;i+=2){const o=WAVE[i],zz=o.z,y=HOR+5+zz*zz*54,l=(5+26*zz)*(.5+.5*Math.sin(t*(.5+o.l*.5)+o.s)),x=X(o.u)+Math.sin(t*.22+o.s)*14*zz;if(l>2){g.moveTo(x-l,y);g.lineTo(x+l,y);}}g.lineWidth=c?1.6:1.1;g.strokeStyle=c?cS.mist:cS.lo;g.globalAlpha=c?.42:.5;g.stroke();}
  for(let c=0;c<2;c++){g.beginPath();for(let i=c;i<GLIT.length;i+=2){const o=GLIT[i],y=HOR+3+o.z*56,s=.5+.5*Math.sin(t*o.v+o.s),l=(4+15*o.z)*s,x=sunX+o.o*(26+74*o.z);if(l>1.5){g.moveTo(x-l,y);g.lineTo(x+l,y);}}g.lineWidth=c?2.1:1.7;g.strokeStyle=c?cS.sunHi:cS.peach;g.globalAlpha=.55+.4*active[0];g.stroke();}

  /* đất liền và các lớp đất */
  g.globalAlpha=1;put(land);

  /* thân nước biển phía trước */
  const e=X(438);g.beginPath();g.moveTo(xl,swell(xl,t));for(let x=xl;x<e;x+=9)g.lineTo(x,swell(x,t));g.lineTo(e,swell(e,t));for(let u=430;u>=-140;u-=14)g.lineTo(X(u),bed(u));g.lineTo(xl,bed(-140));g.closePath();g.fillStyle=bodyG;g.fill();
  g.save();g.clip();g.fillStyle=shaftG;for(let i=0;i<5;i++){const x=sunX-130+i*66+Math.sin(t*.35+i*1.7)*12,b=18+i%3*10;g.globalAlpha=(.55+.4*Math.sin(t*.6+i*2))*(.5+.5*active[0]);g.beginPath();g.moveTo(x,348);g.lineTo(x+b,348);g.lineTo(x+b+(i-1.4)*26+16,506);g.lineTo(x+(i-1.4)*26-10,506);g.closePath();g.fill();}g.restore();
  g.globalAlpha=.95;g.strokeStyle=cS.foam;g.lineWidth=2.2;g.beginPath();for(let x=xl;x<e;x+=9)g[x===xl?"moveTo":"lineTo"](x,swell(x,t));g.stroke();
  // bọt sóng ở bờ
  g.lineWidth=2;for(let i=0;i<2;i++){const s=fr(t*.16+i*.5),o=(1-s)*14;g.globalAlpha=.75*Math.sin(s*Math.PI);g.beginPath();g.moveTo(X(472)-o*.5,300);g.quadraticCurveTo(X(457)-o*.8,306,X(453)-o,317);g.stroke();}

  /* dòng chảy trên sông */
  const rv=.42+.58*active[3];
  if(active[3]>.02){g.globalAlpha=.34*active[3];g.strokeStyle=cS.sky;g.lineWidth=14;g.lineCap="butt";g.lineJoin="round";g.beginPath();for(let i=0;i<=NR*.93;i+=3){const a=i*5;g[i?"lineTo":"moveTo"](riv[a],riv[a+1]);}g.stroke();}
  g.lineCap="round";for(let c=0;c<3;c++){g.beginPath();for(let i=c;i<FLOW.length;i+=3){const o=FLOW[i],s=fr(o.p+t*o.v),kk=.55+.45*Math.min(1,s*3);river(s,o.o*.62,A);g.moveTo(A.x,A.y);for(let j=1;j<=3;j++){river(s+o.l*kk*j/3,o.o*.62,B);g.lineTo(B.x,B.y);}}
    g.lineWidth=c===0?2:1.4;g.strokeStyle=c===2?cS.mist:cS.ink;g.globalAlpha=(c===0?.9:.6)*rv;g.stroke();}
  // hồ
  g.globalAlpha=.8;g.strokeStyle=cS.foam;g.lineWidth=1.8;g.beginPath();for(let u=614;u<=710;u+=6)g[u===614?"moveTo":"lineTo"](X(u),355.6+Math.sin(u*.12+t*1.4)*.9);g.stroke();
  // nước lăn từ sườn núi vào suối
  const rl=Math.max(active[3],rain*.8);
  if(rl>.02){g.fillStyle=cS.foam;g.globalAlpha=rl;g.beginPath();for(let i=0;i<ROLL.length;i++){const o=ROLL[i],s=fr(o.p+t/o.d),e2=s*s*(1.6-.6*s);river(o.to,0,A);const y0=lerp(ridge(o.u)+34,Math.max(ridge(o.u)+40,A.y-6),o.h*.7);if(y0>A.y)continue;const x=lerp(X(o.u),A.x,e2),y=lerp(y0,A.y,s*.35+e2*.65),r=1.9*Math.sin(Math.min(1,s*1.15)*Math.PI);if(r>.2){g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);}}g.fill();}

  g.globalAlpha=1;put(wood);

  /* thấm xuống đất và nước ngầm */
  const gw=.22+.78*active[4];
  if(active[4]>.02){g.globalAlpha=active[4]*(.2+.06*Math.sin(t*1.1));g.fillStyle=cS.sky;g.fill(pAqua);}
  for(let c=0;c<2;c++){g.beginPath();for(let i=c;i<DEEPW.length;i+=2){const o=DEEPW[i],s=fr(o.p+t*o.v),u=1300-s*1150;let y=lerp(table(u),base(u),o.o)+Math.sin(u*.035+o.s)*2.6;const x=X(u),bd=top(u);
      if(u<430&&y<bd+1){const up=clamp((292-u)/90,0,1);if(up>=1)continue;y=bd-2-up*30;const r=1.8*(1-up);if(r>.3){g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);}continue;}
      const l=o.l*.5;g.moveTo(x-l,y+Math.sin((u-l)*.035+o.s)*.6);g.quadraticCurveTo(x,y-1.4,x+l,y);}
    g.strokeStyle=c?cS.foam:cS.sky;g.lineWidth=c?1.9:2.6;g.globalAlpha=(c?.95:.75)*gw;g.stroke();}
  if(active[4]>.02||active[3]>.4){g.fillStyle=cS.foam;const al=Math.max(active[4],active[3]*.25);for(let i=0;i<SEEP.length;i++){const o=SEEP[i],s=fr(o.p+t/o.d),lk=o.u<700,y0=lk?388:front(o.u)+2,y1=table(o.u),y=lerp(y0,y1,s),x=X(o.u)+Math.sin(s*9+o.s)*3.4,a=Math.min(1,s*6)*(1-sm(.88,1,s));if(a<.03)continue;
      g.globalAlpha=al*a;tear(x,y,o.r);}
    g.strokeStyle=cS.foam;g.lineWidth=1.2;for(let i=0;i<SEEP.length;i+=3){const o=SEEP[i],s=fr(o.p+t/o.d);if(s>.24)continue;const r=s/.24;g.globalAlpha=al*(1-r)*.9;g.beginPath();g.ellipse(X(o.u)+Math.sin(9+o.s)*3.4,table(o.u),2+r*9,1+r*2.6,0,0,TAU);g.stroke();}}

  /* hơi nước */
  const vp=[.24+.76*Math.max(active[0],active[1]*.72),.2+.8*active[0],.2+.8*active[0]];
  // luồng hơi mờ bốc lên liên tục
  for(let i=0;i<WISP.length;i++){const o=WISP[i],v=vp[o.a]*(o.a?.8:1)*(.35+.65*Math.max(active[0],active[1]*.5)),y0=o.a?350:350-(i%3)*15,n=15;
    for(let j=0;j<n;j++){const f=(j+fr(o.p+t*n/o.d/1.6))/n,yy=y0-o.h*f,xx=X(o.u)+(Math.sin(f*7.4-t*1.15+o.s)*9+Math.sin(f*13-t*1.7+o.s*2.3)*4)*(.3+f)+f*f*(o.a?12:40*k),r=4+f*12;g.globalAlpha=Math.sin(Math.pow(f,.8)*Math.PI)*.3*v;g.drawImage(gMist,xx-r*1.05,yy-r*1.5,r*2.1,r*3);}}
  // hạt hơi: nhỏ, sáng, nhạt dần khi lên cao
  for(let i=0;i<VAP.length;i++){const o=VAP[i],s=fr(o.p+t/o.d),v=vp[o.a];if(o.o>.35+.65*v)continue;let x,y0;
    if(o.a===0){x=X(o.u);y0=352-o.o*46;}else if(o.a===1){x=X(o.u);y0=350;}else{const tr=TREES[o.tree];x=X(tr[0])+Math.sin(o.s)*tr[2]*.26;y0=tr[1]-tr[2]*(.6+.3*o.o);}
    const wind=o.a===0?72*k*s*s*1.4:26*s*s,xx=x+wind+Math.sin(s*5+o.s)*6,yy=y0-o.h*s*(o.a===0?1:.9),r=2.6+o.r*.34;g.globalAlpha=Math.min(1,Math.sin(s*Math.PI)*1.2)*(.3+.65*v);g.drawImage(gDot,xx-r,yy-r,r*2,r*2);}

  /* ngưng tụ: vạch lạnh, giọt li ti bay vào mây */
  const c0=cloudAt(),cx=c0.x,cy=c0.y;
  if(active[1]>.02){g.globalAlpha=.75*active[1];g.strokeStyle=cS.ink;g.lineWidth=1.3;g.setLineDash([2,7]);g.beginPath();g.moveTo(X(388),232);g.lineTo(X(1000),232);g.stroke();g.setLineDash([]);
    g.fillStyle=cS.foam;g.globalAlpha=active[1];g.beginPath();for(let i=0;i<DROP.length;i++){const o=DROP[i],s=fr(o.p+t/o.d),e2=s*s*(3-2*s),x0=X(o.u),y0=236-o.p*8,tx=cx+(o.f.x*.86+o.ox)*Math.max(.72,k),ty=cy+o.f.y*.8+o.oy,x=lerp(x0,tx,e2)+Math.sin(s*8+o.s)*5*(1-s),y=lerp(y0,ty,Math.pow(s,.75)),r=o.r*Math.min(1,s*5)*(.7+s*.9);g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);}g.fill();}

  /* mưa và tuyết (nằm sau mây) */
  const cw=Math.max(.72,k)*lerp(1,.9,drift);
  if(rain>.01){g.lineCap="round";for(let c=0;c<2;c++){g.beginPath();for(let i=c;i<RAIN.length;i+=2){const o=RAIN[i];if(o.p>rain)continue;const u=832+o.u*286,s=fr(o.p*7+t/o.d),yT=cy+16,yE=lerp(ridge(u)+20,front(u)-2,o.z);if(Math.abs(u-985)<48&&o.z<.55)continue;const y=lerp(yT,yE,s*s*.35+s*.65),x=X(u)-6+(y-yT)*.07,l=Math.min(o.l,yE-y,y-yT+3);if(l<2)continue;g.moveTo(x,y);g.lineTo(x+l*.07,y+l);}
      g.lineWidth=c?1.9:1.3;g.strokeStyle=c?cS.foam:cS.sky;g.globalAlpha=c?.92:.85;g.stroke();}
    g.strokeStyle=cS.foam;g.lineWidth=1.1;g.globalAlpha=.7*rain;g.beginPath();for(let i=0;i<RAIN.length;i+=2){const o=RAIN[i],u=832+o.u*286;if(Math.abs(u-985)<48&&o.z<.55)continue;const s=fr(o.p*7+t/o.d+.86);if(s>.3)continue;const r=1+s*13,yE=lerp(ridge(u)+20,front(u)-2,o.z),x=X(u)-6+(yE-cy-16)*.07;g.moveTo(x+r,yE);g.ellipse(x,yE,r,r*.32,0,0,TAU);}g.stroke();
    g.fillStyle=cS.ink;g.globalAlpha=rain;g.beginPath();for(let i=0;i<SNOW.length;i++){const o=SNOW[i],u=940+o.u*150,s=fr(o.p+t/o.d),yT=cy+20,yE=ridge(u)+6+o.r*16,y=lerp(yT,yE,s),x=X(u)+Math.sin(s*7+o.s)*5;g.moveTo(x+o.r,y);g.arc(x,y,o.r,0,TAU);}g.fill();}
  cloud(cx-104*cw,cy-26,.52*cw,clamp(grow*1.25-.25,0,1),Math.max(rain*.55,.3*active[3]),t+4);
  cloud(cx,cy,cw,grow,Math.max(rain,.34*active[3]),t);

  /* phần không nói tới lắng xuống */
  flat();let su=0,sy=0,sw=0,sh=0,ss=0;for(let i=0;i<5;i++){const a=w[i];su+=SPOT[i][0]*a;sy+=SPOT[i][1]*a;sw+=SPOT[i][2]*a;sh+=SPOT[i][3]*a;ss+=a;}
  if(ss>.05){su/=ss;sy/=ss;sw/=ss;sh/=ss;const vx=px(X(su)),vy=py(sy),rx=sw*Math.max(k,.7)*z*1.55,ry=sh*z*1.75;g.save();g.globalAlpha=(1-cam.o)*Math.min(1,ss);g.translate(vx,vy);g.scale(rx,ry);g.fillStyle=veil;g.fillRect(-vx/rx-1,-vy/ry-1,vw/rx+3,vh/ry+3);g.restore();}

  journey(t);labels();
}
function tear(x,y,r){g.beginPath();g.moveTo(x,y-r*2.1);g.bezierCurveTo(x+r*.5,y-r*1.1,x+r,y-r*.5,x+r,y+r*.15);g.arc(x,y+r*.15,r,0,Math.PI);g.bezierCurveTo(x-r,y-r*.5,x-r*.5,y-r*1.1,x,y-r*2.1);g.closePath();g.fill();}
function cloud(cx,cy,sc,gr,dark,t){if(gr<.02)return;const d=Math.round(clamp(dark,0,1)*12);
  for(let c=0;c<3;c++){g.beginPath();for(let i=0;i<PUFF.length;i++){const p=PUFF[i];let kk=clamp((gr*1.42-p.d)/.42,0,1);kk=kk*(2-kk);const r=p.r*sc*kk*(1+.025*Math.sin(t*.7+p.s))*(c===0?1:c===1?.9:.66);if(r<.6)continue;
      const x=cx+p.x*sc*(.7+.3*gr)+Math.sin(t*.35+p.s)*1.2-(c===2?r*.2:c===1?r*.05:0),y=cy+p.y*sc*(.75+.25*gr)-(c===0?0:c===1?p.r*sc*.13:p.r*sc*.3);g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);}
    g.globalAlpha=1;g.fillStyle=(c===0?C_LO:c===1?C_MI:C_HI)[d];g.fill();}}

/* vòng đi và giọt nước được đánh dấu */
function wayAt(p,o){p=((p%5)+5)%5;const i=Math.min(4,p|0),f=p-i;o.x=px(X(WAY[i].x(f)));o.y=py(WAY[i].y(f));return o;}
let hx=0,hy=0;
const swap=()=>step===3?1-sm(.955,1,q):step===4?sm(0,.045,q):1;
function journey(t){flat();const fd=fade*swap();
  g.setLineDash([1.5,8]);g.lineDashOffset=-t*9;g.lineWidth=2.4;g.lineCap="round";g.strokeStyle=cS.ink;g.globalAlpha=.42;g.beginPath();for(let i=0;i<=130;i++){wayAt(4+i/130*4.9999,A);g[i?"lineTo":"moveTo"](A.x,A.y);}g.stroke();g.setLineDash([]);
  const st=!CN.moving,p=step+q;
  if(st){g.strokeStyle=cS.ink;g.globalAlpha=.95;g.lineWidth=3;g.beginPath();for(let i=0;i<=40;i++){wayAt(step+i/40*.9999,A);g[i?"lineTo":"moveTo"](A.x,A.y);}g.stroke();
    [.34,.985].forEach(f=>{wayAt(step+f-.03,A);wayAt(step+f,B);const a=Math.atan2(B.y-A.y,B.x-A.x);g.fillStyle=cS.ink;g.beginPath();g.moveTo(B.x+Math.cos(a)*7,B.y+Math.sin(a)*7);g.lineTo(B.x+Math.cos(a+2.5)*9,B.y+Math.sin(a+2.5)*9);g.lineTo(B.x+Math.cos(a-2.5)*9,B.y+Math.sin(a-2.5)*9);g.closePath();g.fill();});}
  else{const lo=auto?(step===4?Math.max(4,p-.6):p-.6):Math.max(p-.6,step+(LOOP[step]&&q>=LOOP[step]?LOOP[step]:0));g.strokeStyle=cS.ink;const n=26,d=(p-lo)/n;g.lineCap="butt";if(d>.0005){wayAt(lo,A);for(let i=1;i<=n;i++){wayAt(lo+d*i,B);const f=i/n;g.globalAlpha=f*f*.95*fd;g.lineWidth=1+f*3.4;g.beginPath();g.moveTo(A.x,A.y);g.lineTo(B.x,B.y);g.stroke();A.x=B.x;A.y=B.y;}}}
  /* các số trên hình */
  g.textAlign="center";g.textBaseline="middle";
  for(let i=0;i<5;i++){const x=px(X(PIN[i][0])),y=py(PIN[i][1]);if(x<18||x>vw-18||y<18||y>vh-14)continue;const on=i===step,r=(hover===i?18:14)+(on?0:0);
    if(on)continue;g.globalAlpha=1;g.fillStyle=cS.deep;g.strokeStyle=cS.sky;g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();g.fillStyle=cS.ink;g.font="700 15px Archivo,'Archivo N','Segoe UI',sans-serif";g.fillText(i+1,x,y+1);
    if(hover===i)word(STEPS[i].n,x,y+(y>vh-60?-34:34),"center",1);}
  /* giọt nước */
  wayAt(p,A);hx=A.x;hy=A.y;const vap=step===0?sm(.06,.24,q):step===1?1-sm(.2,.5,q):0,r=small?9:11,x=A.x,y=A.y;
  const inC=step===1?sm(.55,.75,q):step===2?1-sm(.42,.5,q):0;g.globalAlpha=(.85-.7*inC)*fd;g.drawImage(gSky,x-r*4.4,y-r*4.4,r*8.8,r*8.8);
  if(vap>.02){g.globalAlpha=vap*fd;g.fillStyle=cS.ink;for(let i=0;i<7;i++){const a=i/7*TAU+t*.9,d=r*(.95+.28*Math.sin(t*2+i*2.1)),rr=2.1+.9*Math.sin(t*1.7+i);g.beginPath();g.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,rr,0,TAU);g.fill();}g.beginPath();g.arc(x,y,3,0,TAU);g.fill();}
  if(vap<.98){const kk=(1-vap)*fd;g.globalAlpha=kk;g.fillStyle=cS.deep;tear(x,y+2,r*(.62+.38*kk)+2.4);g.save();g.translate(x,y+2);const rr=r*(.62+.38*kk);g.fillStyle=dropG;tear(0,0,rr);g.fillStyle=cS.ink;g.globalAlpha=kk*.95;g.beginPath();g.ellipse(-rr*.4,rr*.02,rr*.17,rr*.38,.32,0,TAU);g.fill();g.strokeStyle=cS.ink;g.lineWidth=1.6;g.globalAlpha=kk*.6;g.beginPath();g.arc(0,rr*.15,rr*.66,.25,1.35);g.stroke();g.restore();}
  g.globalAlpha=1;}
function word(s,x,y,al,a){g.globalAlpha=a;g.font="650 "+(small?15:17)+"px Archivo,'Archivo N','Segoe UI',sans-serif";g.textAlign=al;g.textBaseline="middle";const wd=g.measureText(s).width,x0=al==="center"?x-wd/2:al==="right"?x-wd:x;const mg=vw*.055;x+=clamp(x0,mg,Math.max(mg,vw-wd-mg))-x0;
  g.lineJoin="round";g.lineWidth=5;g.strokeStyle=cS.deep;g.globalAlpha=a*.78;g.strokeText(s,x,y);g.globalAlpha=a;g.fillStyle=cS.ink;g.fillText(s,x,y);}
function labels(){for(let i=0;i<5;i++){const a0=sm(.55,.95,w[i])*(1-sm(.02,.5,cam.o));if(a0<.02)continue;TAG[i].forEach((l,j)=>{const o=small&&l[6]||l,x=px(X(o!==l&&o[3]||l[0])),y=py(o!==l&&o[4]||l[1]);if(x<4||x>vw-4||y>vh-4)return;const dx=o===l?l[2]:o[0],dy0=o===l?l[3]:o[1],al=o===l?l[4]:o[2];const a=i===1&&j===1?a0*sm(.45,.8,grow):i===2&&j===1?a0*sm(.3,.8,rain):a0,tx=x+dx,ty=y+dy0;
    if(dx||dy0){g.globalAlpha=a;g.strokeStyle=cS.ink;g.lineWidth=1.5;const dy=Math.sign(dy0)*Math.min(10,Math.abs(dy0));g.beginPath();g.moveTo(x,y);g.lineTo(al==="center"?x:tx-(al==="left"?6:-6),al==="center"?ty-dy:ty);g.stroke();g.fillStyle=cS.ink;g.beginPath();g.arc(x,y,3,0,TAU);g.fill();}
    word(l[5],tx,ty,al,a);});}g.globalAlpha=1;}

/* ================= NHỊP ================= */
function targets(){const s=step;
  return {d:s<2?0:1,g:camTo()===0?.72:s===0?0:s===1?lerp(.12,1,sm(.02,.8,q)):s===2?1:s===3?.5:0,r:s===2?sm(.34,.5,q):0};}
function camTo(){return auto&&step===4&&q>.86?0:step+1;}
function spring(p,v,to,dt){cam[v]+=((to-cam[p])*5.2-cam[v]*4.4)*dt;cam[p]+=cam[v]*dt;}
function tick(dt){T+=dt;
  if(jump){jump.k=Math.min(1,jump.k+dt/.7);if(jump.fwd){q=lerp(jump.q0,1,CN.ease.inOut(jump.k));}else fade=Math.abs(1-jump.k*2);
    if(!jump.fwd&&jump.k>=.5&&!jump.sw){jump.sw=1;step=jump.to;q=0;}
    if(jump.k>=1){if(jump.fwd){step=jump.to;q=0;}jump=null;fade=1;}}
  else{q+=dt/DUR[step];
    if(q>=1){if(auto){step=(step+1)%5;q=0;say1();}else{q=LOOP[step];}}
    if(!auto){const l=LOOP[step];fade=Math.min(sm(l,l+.05,q)+(l?0:0),1-sm(.95,1,q));if(fade<.02)fade=0;}else fade=Math.min(1,fade+dt*3);}
  const tg=targets(),e=1-Math.exp(-dt*3.2),show=jump?jump.to:step;
  for(let i=0;i<5;i++)w[i]+=((i===show?1:0)-w[i])*e;
  const wrong=Math.abs(tg.d-drift)>.02&&!(step===2&&!jump);
  if(wrong){grow+=(0-grow)*(1-Math.exp(-dt*6));if(grow<.03)drift=tg.d;}
  else{if(step===2&&drift<1)drift=Math.max(drift,CN.ease.inOut(clamp(q/.42,0,1)));grow+=(tg.g-grow)*(1-Math.exp(-dt*2.6));}
  rain+=(tg.r-rain)*(1-Math.exp(-dt*(tg.r>rain?3:2)));
  const ci=jump?jump.to+1:camTo(),c=camS[ci];spring("x","vx",X(c.u),dt);spring("y","vy",c.y,dt);spring("z","vz",c.z,dt);cam.o+=((ci===0?1:0)-cam.o)*(1-Math.exp(-dt*2));
  bars();paint();}
/* vẽ một trạng thái tĩnh có đủ thông tin */
function freeze(){jump=null;fade=1;q=STILL[step];T=11.3;for(let i=0;i<5;i++)w[i]=i===step?1:0;const t=targets();drift=t.d;grow=t.g;rain=t.r;const c=camS[step+1];cam.x=X(c.u);cam.y=c.y;cam.z=c.z;cam.vx=cam.vy=cam.vz=0;cam.o=0;bars();paint();}
function bars(){const s=jump?jump.to:step;for(let i=0;i<5;i++){const v=i<s?1:i>s?0:auto&&CN.moving?Math.round((jump?0:q)*200)/200:1;if(tabs[i].k!==v){tabs[i].k=v;tabs[i].fill.style.transform="scaleX("+v+")";}}}

let said=-1;
function say1(){const s=jump?jump.to:step;if(said===s)return;said=s;num.textContent=(s+1)+" ";ttl.textContent=STEPS[s].n;say.textContent=STEPS[s].s;
  tabs.forEach((b,i)=>{b.setAttribute("aria-pressed",String(i===s));b.classList.toggle("past",i<s);});
  if(CN.moving){head.classList.remove("in");void head.offsetWidth;head.classList.add("in");}}
function go(i,user){if(user&&auto)setAuto(false,true);
  const cur=jump?jump.to:step;
  if(!CN.moving){step=i;say1();freeze();}
  else if(jump){step=i;q=0;fade=1;jump=null;say1();}
  else{jump={k:0,to:i,q0:q,fwd:i===(cur+1)%5&&i!==cur&&cur!==3};say1();if(!lp.on){step=i;q=STILL[i];freeze();}}
  if(user)live.textContent="Bước "+(i+1)+" trên 5. "+STEPS[i].n+". "+STEPS[i].s;}
let timer=0,inView=true;
function setAuto(v,quiet){auto=v;play.textContent=v?"Dừng":"Tự chạy";clearInterval(timer);timer=0;
  if(!CN.moving&&v)timer=setInterval(()=>{if(inView&&!document.hidden)go((step+1)%5,false);},7000);
  if(!quiet)live.textContent=v?"Đang tự chạy qua cả 5 bước.":"Đã dừng ở bước "+(step+1)+".";bars();}

/* chạm vào số trên hình */
function pick(e){const b=cv.c.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let best=-1,bd=e.pointerType==="touch"?30:24;for(let i=0;i<5;i++){if(i===step)continue;const d=Math.hypot(px(X(PIN[i][0]))-x,py(PIN[i][1])-y);if(d<bd){bd=d;best=i;}}return best;}
cv.c.addEventListener("pointermove",e=>{if(e.pointerType==="touch")return;const h=pick(e);if(h!==hover){hover=h;cv.c.style.cursor=h<0?"":"pointer";if(!lp.on)paint();}});
cv.c.addEventListener("pointerleave",()=>{if(hover>=0){hover=-1;if(!lp.on)paint();}});
cv.c.addEventListener("click",e=>{const h=pick(e);if(h>=0){hover=-1;cv.c.style.cursor="";go(h,true);}});

const lp=CN.loop(dt=>tick(dt));
new IntersectionObserver(es=>{inView=es[es.length-1].isIntersecting;}).observe(root);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(!lp.on&&vw)paint();});
layout(root.clientWidth||1152);
function snap(i){const c=camS[i];cam.x=X(c.u);cam.y=c.y;cam.z=c.z;cam.vx=cam.vy=cam.vz=0;cam.o=i?0:1;}
snap(CN.moving?0:1);setAuto(auto,true);live.textContent="";say1();if(CN.moving)paint();else freeze();
return {
  start(){if(timer){clearInterval(timer);timer=0;}lp.start();},
  stop(){lp.stop();},
  still(){lp.stop();setAuto(false,true);freeze();},
  resize(wd){layout(wd);if(CN.moving){snap(born?(jump?jump.to:step)+1:0);born=true;paint();}else freeze();}
};
});
