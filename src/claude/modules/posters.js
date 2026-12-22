/* ===== Cảnh "posters": một câu lệnh ra ba poster A3, rồi sửa cả ba bằng lời =====
   Mỗi poster là một hàm vẽ canvas trên khổ 1000 x 1414 (tỉ lệ A3), nhận các thông số: tông màu, cỡ logo, ngày, chuyển động, độ "dựng xong".
   Tờ giấy là khối CSS 3D (mặt trước, mặt sau, bốn cạnh). */
(function(){
"use strict";
var W=1000,H=1414,PI=Math.PI,TAU=PI*2,clamp=CN.clamp,lerp=CN.lerp;
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}
function hex(h){var n=parseInt(h.slice(1),16);return [n>>16,n>>8&255,n&255];}
function rgb(c,a){return a==null||a>=1?"rgb("+(c[0]|0)+","+(c[1]|0)+","+(c[2]|0)+")":"rgba("+(c[0]|0)+","+(c[1]|0)+","+(c[2]|0)+","+a.toFixed(3)+")";}
function mix(a,b,t){return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];}
function font(g,weight,stretch,size){g.font=weight+" "+stretch+" "+size.toFixed(2)+"px Archivo,'Archivo N','Segoe UI', sans-serif";}

/* Chữ phải vừa bề ngang max. Có mạng thì Archivo có sẵn kiểu chữ hẹp nên không đổi gì. Mất mạng chỉ còn phông nhúng "Archivo N"
   (có đậm nhạt, không có rộng hẹp): ép ngang nhẹ trước cho giống dáng chữ hẹp, tối đa còn SQ; vẫn quá thì mới giảm cỡ chữ. */
var SQ=.78;
function fit(g,weight,stretch,size,max,list){font(g,weight,stretch,size);for(var w=1,i=0;i<list.length;i++)w=Math.max(w,g.measureText(list[i]).width);
  var k=Math.min(1,max/w),sx=Math.max(SQ,k);return {sx:sx,size:size*k/sx};}

/* ---------- logo thật, giữ nguyên màu gốc trên nền trắng ---------- */
var LP=null;
function logoPaths(){if(LP)return LP;var L=window.TDU_LOGO;
  function P(list){var p=new Path2D();list.forEach(function(s){s.p.forEach(function(q,i){if(i)p.lineTo(q[0],q[1]);else p.moveTo(q[0],q[1]);});p.closePath();});return p;}
  LP={text:P(L.text),ray:P(L.ray),sun:P(L.sun),book:P(L.book),globe:P(L.globe),star:P(L.star),c:L.colors,R:L.rOut,ri:L.rIn};return LP;}
function logo(g,x,y,r){var L=logoPaths();if(r<=0)return;g.save();g.translate(x,y);g.scale(r/L.R,r/L.R);
  g.fillStyle="#fff";g.beginPath();g.arc(0,0,L.R-1,0,TAU);g.fill();
  g.strokeStyle=L.c.navy;g.lineWidth=L.R-L.ri;g.beginPath();g.arc(0,0,(L.R+L.ri)/2,0,TAU);g.stroke();
  g.fillStyle=L.c.navy;g.fill(L.text,"evenodd");g.fill(L.book);g.fill(L.globe);
  g.fillStyle=L.c.blue;g.fill(L.ray);g.fillStyle=L.c.red;g.fill(L.sun);g.fill(L.star);g.restore();}

/* ---------- chữ ngày cuộn từng ký tự khi đổi ---------- */
function rollText(g,a,b,k,x,y,size,align){
  function lay(s){var o=[],w=g.measureText(s).width,x0=align==="center"?x-w/2:align==="right"?x-w:x;for(var i=0;i<s.length;i++)o.push(x0+g.measureText(s.slice(0,i)).width);return o;}
  var al=g.textAlign;g.textAlign="left";
  if(k>=1||a===b){g.fillText(b,align==="center"?x-g.measureText(b).width/2:align==="right"?x-g.measureText(b).width:x,y);g.textAlign=al;return;}
  var A=lay(a),B=lay(b),n=Math.max(a.length,b.length),base=g.globalAlpha,off=a.length-b.length;
  g.save();g.beginPath();g.rect(-200,y-size*.96,W+400,size*1.24);g.clip();
  for(var i=0;i<n;i++){var ca=a[i],cb=b[i],q=CN.ease.inOut(clamp(k*1.5-i*.5/Math.max(1,n-1),0,1));
    if(ca===cb){g.globalAlpha=base;g.fillText(ca,lerp(A[i],B[i],q),y);continue;}
    if(ca!=null){g.globalAlpha=base*(1-q);g.fillText(ca,A[i],y-q*size*.9);}
    if(cb!=null){g.globalAlpha=base*q;g.fillText(cb,B[i],y+(1-q)*size*.9);}}
  g.restore();g.globalAlpha=base;g.textAlign=al;}

/* ================= PHƯƠNG ÁN 1: ngày là nhân vật chính =================
   Chữ số vẽ riêng cho poster: một nét rất dày chạy theo đường gấp, lấy mẫu cùng số điểm nên số này biến được thành số kia. */
var N=150;
function digit(d,x,y,w,h,t){
  var S=[],cx=0,cy=0,L=0,l=t/2,x0=l,x1=w-l,y0=l,y1=h-l,m=h/2,ry=(m-y0)/2,rx=Math.min(ry,(x1-x0)*.62);
  function M(a,b){cx=a;cy=b;}
  function Ln(a,b){var q=Math.hypot(a-cx,b-cy);S.push({l:q,f:line(cx,cy,a,b)});L+=q;cx=a;cy=b;}
  function line(a,b,c,e){return function(u){return [lerp(a,c,u),lerp(b,e,u)];};}
  function Ar(ox,oy,rx,ry,a0,a1){var q=Math.abs(a1-a0)*(rx+ry)/2*4;S.push({l:q,f:function(u){var a=lerp(a0,a1,u);return [ox+Math.cos(a)*rx,oy+Math.sin(a)*ry];}});L+=q;cx=ox+Math.cos(a1)*rx;cy=oy+Math.sin(a1)*ry;}
  var h2=PI/2,R=Math.min((x1-x0)/2,ry*1.45);
  if(d===0){M(w/2,y0);Ln(x1-R,y0);Ar(x1-R,y0+R,R,R,-h2,0);Ln(x1,y1-R);Ar(x1-R,y1-R,R,R,0,h2);Ln(x0+R,y1);Ar(x0+R,y1-R,R,R,h2,PI);Ln(x0,y0+R);Ar(x0+R,y0+R,R,R,PI,PI+h2);Ln(w/2+8,y0);}
  else if(d===1){M(0,y0);Ln(x1,y0);Ln(x1,h);}
  else if(d===2){M(0,y0);Ln(x1-rx,y0);Ar(x1-rx,y0+ry,rx,ry,-h2,h2);Ln(x0,m);Ln(x0,y1);Ln(w,y1);}
  else if(d===3){M(0,y0);Ln(x1-rx,y0);Ar(x1-rx,y0+ry,rx,ry,-h2,h2);Ln(w*.26,m);Ln(x1-rx,m);Ar(x1-rx,m+ry,rx,ry,-h2,h2);Ln(0,y1);}
  else if(d===4){M(x0,0);Ln(x0,h*.6);Ln(x1,h*.6);Ln(x1,0);Ln(x1,h);}
  else if(d===5){M(w,y0);Ln(x0,y0);Ln(x0,m);Ln(x1-rx,m);Ar(x1-rx,m+ry,rx,ry,-h2,h2);Ln(0,y1);}
  else if(d===6){M(w,y0);Ln(x0+R,y0);Ar(x0+R,y0+R,R,R,-h2,-PI);Ln(x0,y1-ry);Ar(x0+rx,y1-ry,rx,ry,PI,h2);Ln(x1-rx,y1);Ar(x1-rx,y1-ry,rx,ry,h2,-h2);Ln(x0,m);}
  else if(d===7){M(0,y0);Ln(x1,y0);Ln(x1,y0+h*.13);Ln(w*.42-w*.12,h*1.2);}
  else if(d===8){M(w/2,m);Ln(x1-rx,m);Ar(x1-rx,y0+ry,rx,ry,h2,-h2);Ln(x0+rx,y0);Ar(x0+rx,y0+ry,rx,ry,-h2,-PI-h2);Ln(x1-rx,m);Ar(x1-rx,y1-ry,rx,ry,-h2,h2);Ln(x0+rx,y1);Ar(x0+rx,y1-ry,rx,ry,h2,PI+h2);Ln(w/2,m);}
  else {M(0,y1);Ln(x1-R,y1);Ar(x1-R,y1-R,R,R,h2,0);Ln(x1,y0+ry);Ar(x1-rx,y0+ry,rx,ry,0,-h2);Ln(x0+rx,y0);Ar(x0+rx,y0+ry,rx,ry,-h2,-PI-h2);Ln(x1,m);}
  // chia điểm theo độ dài từng đoạn, luôn giữ đúng các góc
  var left=N-1,out=new Float32Array(N*2),k=0,acc=0,rest=S.length;
  out[k++]=S[0].f(0)[0]+x;out[k++]=S[0].f(0)[1]+y;
  S.forEach(function(s,i){var n=i===S.length-1?left:Math.max(1,Math.min(left-(rest-1),Math.round((N-1)*s.l/L)));rest--;left-=n;for(var j=1;j<=n;j++){var p=s.f(j/n);out[k++]=p[0]+x;out[k++]=p[1]+y;}});
  return out;}
/* xếp một số (1 hoặc 2 chữ số) lấp đầy khung; số 1 hẹp hơn. Số một chữ số thì hai nét trùng nhau, nhờ vậy khi đổi nó tách làm đôi */
function numeral(v,x,y,w,h,t,gap){var s=String(v),a=+s[0],b=s.length>1?+s[1]:a;
  if(s.length<2)return [digit(a,x,y,w,h,t),digit(a,x,y,w,h,t)];
  var wa=a===1?.6:1,wb=b===1?.6:1,u=(w-gap)/(wa+wb);if(wa+wb<1.3){wa=wb=1;u=(w-gap)/2;}
  return [digit(a,x,y,u*wa,h,t),digit(b,x+u*wa+gap,y,u*wb,h,t)];}
var DAY={x:56,y:56,w:888,h:600,t:166,gap:30},MON={x:500,y:704,w:444,h:600,t:166,gap:22};
function digitsFor(d){var two=d.m>9,t=two?104:MON.t;return {p:numeral(d.d,DAY.x,DAY.y,DAY.w,DAY.h,DAY.t,DAY.gap).concat(numeral(d.m,MON.x,MON.y,MON.w,MON.h,t,MON.gap)),t:[DAY.t,DAY.t,t,t]};}
function drawA(g,v,c){
  g.fillStyle=rgb(c.bg);g.fillRect(0,0,W,H);
  var b=v.b,i,j,st=v.dig;g.lineJoin="miter";g.miterLimit=3;g.lineCap="butt";
  for(i=3;i>=0;i--){var p=st.cur[i],gb=smooth(.06+(i>1?.22:i*.1),.62+(i>1?.22:i*.1),b);if(gb<=0)continue;
    // "thêm chuyển động": độ đậm của nét lên xuống như hơi thở, lệch nhịp giữa các số
    var wv=.5-.5*Math.cos(v.t*1.9-(i>1?1.9:i*.95)),tt=st.t[i]*lerp(.03,1,gb)*(1-.62*wv*v.mot)*(1-.74*Math.pow(Math.sin(PI*(st.to&&!st.same[i]?st.k[i]:0)),.8));
    g.save();g.beginPath();g.rect(0,i>1?MON.y:DAY.y,W,600);g.clip();g.strokeStyle=rgb(i>1?c.mon:c.dig);g.lineWidth=tt;g.beginPath();g.moveTo(p[0],p[1]);for(j=1;j<N;j++)g.lineTo(p[j*2],p[j*2+1]);g.stroke();g.restore();}
  // dấu chấm giữa ngày và tháng là mặt trời
  var pop=CN.ease.back(clamp((b-.45)/.4,0,1)),sr=83*Math.max(0,pop),ph=v.t*.95,sx=139+v.mot*(1-Math.cos(ph))*.5*224,sy=787;
  g.fillStyle=rgb(c.sun);g.beginPath();g.arc(sx,sy,sr,0,TAU);g.fill();
  // chữ
  var q=smooth(.55,1,b),L=v.logo,lr=lerp(56,84,L);g.globalAlpha=q;g.textAlign="left";g.textBaseline="alphabetic";g.fillStyle=rgb(c.ink);
  var ty=lerp(985,948,L);font(g,800,"expanded",70);
  ["Hội thảo","khoa học","sinh viên"].forEach(function(s,i){g.fillText(s,53,ty+i*74+(1-smooth(.55+i*.08,.86+i*.07,b))*40);});
  logo(g,56+lr,1304-lr,lr*q);
  font(g,640,"normal",34);var tx=56+lr*2+19,my=1304-lr;
  g.fillText("Trường Đại học",tx,my-8);g.fillText("Thành Đông",tx,my+32);
  font(g,560,"normal",34);g.fillStyle=rgb(c.ink2);g.fillText("Mời sinh viên gửi bài và tham dự",56,1366);
  g.globalAlpha=1;}

/* ================= PHƯƠNG ÁN 2: bình minh từ quỹ đạo, vẽ hoàn toàn bằng nét mảnh ================= */
var RAYS=[-73.2,-51.8,-31,-10.4,10.4,31,51.8,73.2],SX=500,SY=742;
function shape(a){return a<.34?46-88*Math.sin(a/.34*PI/2):-42+196*Math.pow((a-.34)/.66,2);}
function ground(u,v,o){var a=Math.abs(u),e=1-v;o[0]=500+u*(560+1050*v);o[1]=772+560*Math.pow(v,1.55)+shape(Math.min(a,1.15))*(e*e*.86+.14)+v*a*a*260;return o;}
var O=[0,0];
/* bảng tính sẵn một lần cho poster 2, nhờ vậy mỗi khung chỉ còn phép sin và nét vẽ */
var RK=66,RS=11,GL=34,GP=52,BT=null;
function tableB(){if(BT)return BT;var n=RK*8*(RS+1),half=7.9*PI/180,T=BT={cs:new Float32Array(8*(RS+1)),sn:new Float32Array(8*(RS+1)),ph:new Float32Array(n),wd:new Float32Array(n),gx:new Float32Array(GL*(GP+1)),gy:new Float32Array(GL*(GP+1)),gn:new Float32Array(GL*(GP+1)),vv:[]},j,i,k;
  for(j=0;j<8;j++)for(i=0;i<=RS;i++){var u=i/RS,a=(RAYS[j]-90)*PI/180+half*(2*u-1),q=j*(RS+1)+i,e=Math.pow(Math.sin(PI*clamp(u*.94+.03,0,1)),.35);T.cs[q]=Math.cos(a);T.sn[q]=Math.sin(a);
    for(k=0;k<RK;k++){var r=182+k*9.6;T.ph[k*8*(RS+1)+q]=a*7+1.9*Math.sin(r*.0125+a*4.2)+r*.021;T.wd[k*8*(RS+1)+q]=(1-.42*k/RK)*e*.5;}}
  for(k=0;k<GL;k++){var vv=T.vv[k]=Math.pow(k/(GL-1),1.25)*.9;for(i=0;i<=GP;i++){var uu=-1.08+i*2.16/GP;ground(uu,vv,O);q=k*(GP+1)+i;T.gx[q]=O[0];T.gy[q]=O[1];T.gn[q]=4.4*Math.exp(-uu*uu*9)*(1-vv);}}
  return T;}
function drawB(g,v,c){
  var b=v.b,t=v.t,mot=v.mot,k,j,i,G;
  G=g.createLinearGradient(0,0,0,830);G.addColorStop(0,rgb(c.top));G.addColorStop(.55,rgb(c.mid));G.addColorStop(1,rgb(c.low));g.fillStyle=G;g.fillRect(0,0,W,H);
  var rise=smooth(0,.55,b),sy=SY+ (1-rise)*190 - mot*Math.sin(t*.7)*10;
  // quầng sáng
  G=g.createRadialGradient(SX,sy,60,SX,sy,560);G.addColorStop(0,rgb(c.halo,.62*rise));G.addColorStop(.22,rgb(c.halo,.26*rise));G.addColorStop(.6,rgb(c.halo2,.12*rise));G.addColorStop(1,rgb(c.halo2,0));g.fillStyle=G;g.fillRect(0,0,W,900);
  // tám tia: mỗi tia là nhiều cung đồng tâm có độ dày thay đổi như nét khắc
  var T=tableB(),open=smooth(.18,1,b)*RK,m=RS+1,X=[],Y=[],tm=t*2.6*mot;
  for(k=0;k<RK;k++){if(k>open)break;var r=182+k*9.6,f=k/RK,fade=1-smooth(.72,1.02,f);
    var warm=1-smooth(0,.2,f),col=mix(mix(c.rayFar,c.rayNear,1-smooth(.08,.85,f)),c.rayHot,warm*.9);
    g.fillStyle=rgb(col,(.34+.66*fade)*clamp(open-k,0,1));g.beginPath();
    for(j=0;j<8;j++){var o=j*m,p=k*8*m+o;
      for(i=0;i<m;i++){var n=.5+.5*Math.sin(T.ph[p+i]-tm),w=(1.1+5.9*n*n)*T.wd[p+i],cs=T.cs[o+i],sn=T.sn[o+i];X[i]=SX+cs*(r-w);Y[i]=sy+sn*(r-w);if(i)g.lineTo(SX+cs*(r+w),sy+sn*(r+w));else g.moveTo(SX+cs*(r+w),sy+sn*(r+w));}
      for(i=m-1;i>=0;i--)g.lineTo(X[i],Y[i]);g.closePath();}
    g.fill();}
  // mặt trời
  G=g.createRadialGradient(SX-26,sy-54,8,SX,sy,140);G.addColorStop(0,rgb(mix(c.sun,[255,150,110],.55)));G.addColorStop(1,rgb(c.sun));g.fillStyle=G;g.beginPath();g.arc(SX,sy,134,0,TAU);g.fill();
  // mặt đất hình trang sách mở, dần cong thành quả cầu
  g.beginPath();for(i=0;i<=80;i++){ground(-1.1+i*2.2/80,0,O);if(i)g.lineTo(O[0],O[1]);else g.moveTo(O[0],O[1]);}g.lineTo(W+60,H+20);g.lineTo(-60,H+20);g.closePath();
  G=g.createLinearGradient(0,740,0,1240);G.addColorStop(0,rgb(c.gTop));G.addColorStop(1,rgb(c.gLow));g.fillStyle=G;g.fill();
  var show=smooth(.25,.95,b);
  for(k=0;k<GL;k++){var lit=1-T.vv[k],q0=k*(GP+1),amp=.62+.38*Math.sin(k*.9-t*2.2*mot),wb=k?1.15:2.6;if(k/(GL-1)>show)break;
    g.fillStyle=rgb(mix(c.lineFar,c.lineNear,lit),.9*lit*lit+.05);g.beginPath();
    for(i=0;i<=GP;i++){w=(wb+T.gn[q0+i]*amp)*.5;if(i)g.lineTo(T.gx[q0+i],T.gy[q0+i]-w);else g.moveTo(T.gx[q0],T.gy[q0]-w);}
    for(i=GP;i>=0;i--){w=(wb+T.gn[q0+i]*amp)*.5;g.lineTo(T.gx[q0+i],T.gy[q0+i]+w);}
    g.closePath();g.fill();}
  // kinh tuyến tỏa ra từ gáy sách, trôi chậm khi có chuyển động
  var drift=(t*.16*mot)%1;g.lineWidth=1.5;
  for(k=-17;k<=17;k++){var uu=(k+drift)/17;for(j=0;j<3;j++){g.strokeStyle=rgb(mix(c.lineNear,c.lineFar,j/2.4),[.62,.34,.1][j]*show);g.beginPath();for(i=0;i<=7;i++){ground(uu*1.06,(j+i/7)/3*.78,O);if(i)g.lineTo(O[0],O[1]);else g.moveTo(O[0],O[1]);}g.stroke();}}
  // viền nắng trên mép sách
  G=g.createRadialGradient(SX,790,10,SX,790,330);G.addColorStop(0,rgb(c.rim,.95*rise));G.addColorStop(1,rgb(c.rim,0));g.strokeStyle=G;g.lineWidth=5;g.beginPath();for(i=0;i<=60;i++){ground(-.7+i*1.4/60,0,O);if(i)g.lineTo(O[0],O[1]);else g.moveTo(O[0],O[1]);}g.stroke();
  // chữ
  var L=v.logo,lr=lerp(58,98,L),q=smooth(.55,1,b),up=lerp(0,-50,L);g.textAlign="center";g.textBaseline="alphabetic";g.globalAlpha=q;
  g.fillStyle=rgb(c.ink);font(g,760,"expanded",74);g.fillText("Hội thảo khoa học",500,1054+up);g.fillText("sinh viên",500,1134+up);
  font(g,760,"expanded",58);g.fillStyle=rgb(c.date);rollText(g,v.da.d+" tháng "+v.da.m,v.db.d+" tháng "+v.db.m,v.dk,500,1222+up,58,"center");
  // hàng chân trang: logo giữa, chữ hai bên
  var cy=1318-(lr-58)*.55;logo(g,500,cy,lr*q);font(g,600,"normal",34);g.fillStyle=rgb(c.ink2);
  g.textAlign="right";g.fillText("Trường Đại học",500-lr-34,cy-8);g.fillText("Thành Đông",500-lr-34,cy+34);
  g.textAlign="left";g.fillText("Mời sinh viên",500+lr+34,cy-8);g.fillText("gửi bài và tham dự",500+lr+34,cy+34);
  g.globalAlpha=1;}

/* ================= PHƯƠNG ÁN 3: tên hội thảo thật to, quyển sách giấy gấp mở ra tám trang và một mặt trời ================= */
var AZ=-.36,EL=.52,CA=Math.cos(AZ),SA=Math.sin(AZ),CE=Math.cos(EL),SE=Math.sin(EL),BX=482,BY=1076,BK=.9;
function P3(x,y,z,o){var X=x*CA+z*SA,Z=-x*SA+z*CA;o[0]=BX+X*BK;o[1]=BY+(-y*CE+Z*SE)*BK;return o;}
function quad(g,a,b,c,d,col){g.fillStyle=col;g.strokeStyle=col;g.lineWidth=1;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();g.stroke();}
var PW=356,PD=170,NS=18,VIEW=Math.atan2(SE,-SA*CE),qa=[0,0],qb=[0,0],qc=[0,0],qd=[0,0];
function page(g,th,col,dk,len,dep){ // th: góc của trang quanh gáy (0 = nằm phải, PI = nằm trái)
  var x=0,y=26,ds=len/NS,cs=Math.cos(th),bend=.46*cs+.06,i,px,py,ph,l;
  for(i=0;i<NS;i++){ph=th+bend*(1-2*(i+.5)/NS);px=x+Math.cos(ph)*ds;py=y+Math.sin(ph)*ds;
    P3(x,y,-dep,qa);P3(px,py,-dep,qb);P3(px,py,dep,qc);P3(x,y,dep,qd);
    // sáng từ trên bên trái, chênh theo hướng mặt giấy
    l=Math.abs(Math.cos(ph-.5));quad(g,qa,qb,qc,qd,rgb(mix(col,dk,clamp(.78*(1-l)+.3*Math.pow(1-i/NS,2),0,1))));x=px;y=py;}
  if(col[1]>240)lines(g,function(u,z,o){var a=0,X=0,Y=26,m=u*NS;for(var i=0;i<m;i++){a=th+bend*(1-2*(i+.5)/NS);var f=Math.min(1,m-i);X+=Math.cos(a)*ds*f;Y+=Math.sin(a)*ds*f;}P3(X,Y+1,z,o);},dep,dk);
  // mép giấy bắt sáng
  g.strokeStyle="rgba(255,255,255,.5)";g.lineWidth=1.6;g.beginPath();P3(x,y,-dep,qa);g.moveTo(qa[0],qa[1]);P3(x,y,dep,qa);g.lineTo(qa[0],qa[1]);g.stroke();}
/* vài dòng chữ in mờ trên trang trắng */
function lines(g,at,dep,col){g.strokeStyle=rgb(mix(col,[70,110,175],.45),.62);g.lineWidth=2.6;for(var j=0;j<8;j++){var z=dep*(-.72+j*.2),e=j===7?.52:j===3?.74:.87;g.beginPath();for(var i=0;i<=9;i++){at(lerp(.24,e,i/9),z,qa);if(i)g.lineTo(qa[0],qa[1]);else g.moveTo(qa[0],qa[1]);}g.stroke();}}
function block(g,s,c){ // nửa ruột sách: s=1 phải, s=-1 trái
  var n=22,i,j,p=[],hb=40;for(i=0;i<=n;i++){var u=i/n;p.push([s*u*(PW+16),hb*(u<.16?Math.sqrt(1-Math.pow(1-u/.16,2)):1-.16*Math.pow((u-.16)/.84,2))]);}
  var D=PD+8;
  // bìa
  g.fillStyle=rgb(c.cover);g.beginPath();P3(0,-9,-D-12,qa);P3(s*(PW+34),-9,-D-12,qb);P3(s*(PW+34),-9,D+12,qc);P3(0,-9,D+12,qd);g.moveTo(qa[0],qa[1]);g.lineTo(qb[0],qb[1]);g.lineTo(qc[0],qc[1]);g.lineTo(qd[0],qd[1]);g.closePath();g.fill();
  // mặt bên ngoài
  var e=p[n];P3(e[0],0,-D,qa);P3(e[0],e[1],-D,qb);P3(e[0],e[1],D,qc);P3(e[0],0,D,qd);quad(g,qa,qb,qc,qd,rgb(mix(c.paper,c.shade,.22)));
  // mặt trên
  for(i=0;i<n;i++){P3(p[i][0],p[i][1],-D,qa);P3(p[i+1][0],p[i+1][1],-D,qb);P3(p[i+1][0],p[i+1][1],D,qc);P3(p[i][0],p[i][1],D,qd);var dk=i<5?.34*(1-i/5):0;quad(g,qa,qb,qc,qd,rgb(mix(c.paper,c.shade,dk+(s>0?.02:.1))));}
  lines(g,function(u,z,o){var i=Math.min(n-1,u*n|0),f=u*n-i;P3(lerp(p[i][0],p[i+1][0],f),lerp(p[i][1],p[i+1][1],f)+1,z,o);},PD,mix(c.paper,c.shade,.4));
  // mặt trước với các lớp giấy
  g.fillStyle=rgb(mix(c.paper,c.shade,s>0?.12:.2));g.beginPath();for(i=0;i<=n;i++){P3(p[i][0],p[i][1],D,qa);if(i)g.lineTo(qa[0],qa[1]);else g.moveTo(qa[0],qa[1]);}P3(e[0],0,D,qa);g.lineTo(qa[0],qa[1]);P3(0,0,D,qa);g.lineTo(qa[0],qa[1]);g.closePath();g.fill();
  g.strokeStyle=rgb(c.shade,.42);g.lineWidth=1.3;for(j=1;j<5;j++){g.beginPath();for(i=0;i<=n;i++){P3(p[i][0],p[i][1]*j/5,D,qa);if(i)g.lineTo(qa[0],qa[1]);else g.moveTo(qa[0],qa[1]);}g.stroke();}}
var FAN=[13,32,51,70,90,110,129,148,167],ord=[0,1,2,3,4,5,6,7,8],ths=new Float32Array(9);
function drawC(g,v,c){
  g.fillStyle=rgb(c.bg);g.fillRect(0,0,W,H);
  var b=v.b,L=v.logo,q=smooth(.5,1,b),i;BX=482-24*L;BY=1076-14*L;
  // chữ tên hội thảo
  g.textAlign="left";g.textBaseline="alphabetic";g.fillStyle=rgb(c.ink);var NAME=["Hội thảo","khoa học","sinh viên"],ft=fit(g,800,"extra-condensed",224,800,NAME);font(g,800,"extra-condensed",ft.size);
  NAME.forEach(function(s,i){var e=CN.ease.out(clamp((b-.05-i*.1)/.5,0,1));g.save();g.beginPath();g.rect(0,26+i*226,W,262);g.clip();g.globalAlpha=e;g.translate(54,218+i*226+(1-e)*200);g.scale(ft.sx,1);g.fillText(s,0,0);g.restore();});
  g.globalAlpha=1;
  // bóng quyển sách
  g.save();P3(0,-9,0,qa);g.translate(qa[0]+10,qa[1]+46);g.scale(1,.42);var G=g.createRadialGradient(0,0,60,0,0,470);G.addColorStop(0,rgb(c.shadow,.55));G.addColorStop(.6,rgb(c.shadow,.28));G.addColorStop(1,rgb(c.shadow,0));g.fillStyle=G;g.beginPath();g.arc(0,0,470,0,TAU);g.fill();g.restore();
  block(g,-1,c);block(g,1,c);
  // trang: khi có chuyển động thì lần lượt lật từ phải sang trái
  var open=CN.ease.out(clamp((b-.15)/.8,0,1));
  for(i=0;i<9;i++){var th=FAN[i];
    if(v.mot>0){var f=((i+.5)/9+v.t*.085)%1,e=f<.5?.5*Math.pow(2*f,.8):1-.5*Math.pow(2-2*f,.8);th=lerp(th,lerp(4,176,e),v.mot);}
    ths[i]=lerp(6,th,open)*PI/180;}
  ord.sort(function(a,b){return Math.abs(ths[b]-VIEW)-Math.abs(ths[a]-VIEW);});
  for(i=0;i<9;i++){var id=ord[i];page(g,ths[id],id===4?c.sun:c.pages[Math.abs(4-id)-1],id===4?c.sunLo:c.pagesLo[Math.abs(4-id)-1],PW,PD);}
  // chân trang
  var lr=lerp(66,90,L),tx=944-lr*2-24,da=v.da.d+"/"+v.da.m,db=v.db.d+"/"+v.db.m;
  // ngày chỉ được rộng tới mép trái của cột chữ bên phải, kể cả ngày dài như 28/12 và lúc logo phóng to
  font(g,540,"normal",33);var room=tx-g.measureText("gửi bài và tham dự").width-30-52,fa=fit(g,800,"extra-condensed",196,room,[da]),fb=fit(g,800,"extra-condensed",196,room,[db]),fs=lerp(fa.size,fb.size,v.dk),sx=Math.min(ft.sx,lerp(fa.sx,fb.sx,v.dk)); // ép ngang bằng tên hội thảo cho cùng một dáng chữ
  g.globalAlpha=q;g.fillStyle=rgb(c.ink);font(g,800,"extra-condensed",fs);g.save();g.translate(52,1356);g.scale(sx,1);rollText(g,da,db,v.dk,0,0,fs,"left");g.restore();
  logo(g,944-lr,1356-lr,lr*q);
  font(g,640,"normal",33);g.textAlign="right";g.fillText("Trường Đại học",tx,1244);g.fillText("Thành Đông",tx,1282);g.fillStyle=rgb(c.ink2);font(g,540,"normal",33);g.fillText("Mời sinh viên",tx,1320);g.fillText("gửi bài và tham dự",tx,1356);
  g.globalAlpha=1;g.textAlign="left";}

/* ---------- bảng màu: [tối, sáng] ---------- */
function pal(o){var r={};for(var k in o)r[k]=Array.isArray(o[k])?o[k].map(hex):hex(o[k]);return r;}
var PALS=[
 [pal({bg:"#1b2660",dig:"#f5f9fe",mon:"#5b9bda",sun:"#f0382b",ink:"#f5f9fe",ink2:"#c3d3ee"}),
  pal({bg:"#eef5fc",dig:"#243060",mon:"#4884c0",sun:"#e43024",ink:"#1b2654",ink2:"#43547f"})],
 [pal({top:"#0a1138",mid:"#152462",low:"#3566ad",halo:"#ff8d6b",halo2:"#7fc0f5",rayFar:"#3a6fb6",rayNear:"#a9d8fb",rayHot:"#ffe3d6",sun:"#f0382b",gTop:"#101c55",gLow:"#080f33",lineFar:"#2f5fa8",lineNear:"#a5d6fa",rim:"#ffd9c9",date:"#a9d8fb",ink:"#f7fbff",ink2:"#c9d9f1"}),
  pal({top:"#ffffff",mid:"#eaf4fd",low:"#c3e0f7",halo:"#ffb59c",halo2:"#ffffff",rayFar:"#8dbde8",rayNear:"#2c6db3",rayHot:"#e9604c",sun:"#e43024",gTop:"#d6eafa",gLow:"#f8fcff",lineFar:"#9cc6ec",lineNear:"#243f86",rim:"#e8604c",date:"#2a66a8",ink:"#1b2654",ink2:"#3f5080"})],
 [pal({bg:"#2a5ca6",ink:"#ffffff",ink2:"#dfebfa",cover:"#141f52",paper:"#f7fbff",shade:"#1d3478",shadow:"#122152",sun:"#f5402f",sunLo:"#b51f19",pages:["#243060","#5b9fe0","#a9d8fa","#f7fbff"],pagesLo:["#121a44","#2f6db8","#5f9fd8","#b4cdea"]}),
  pal({bg:"#e6f1fb",ink:"#1b2654",ink2:"#3f5080",cover:"#243060",paper:"#ffffff",shade:"#6c8cbd",shadow:"#5d83b8",sun:"#ec3a2a",sunLo:"#b51f19",pages:["#243060","#4884c0","#8cc3f0","#ffffff"],pagesLo:["#141d49","#2b5f9b","#5a98d0","#bed3ea"]})]];
var DRAW=[drawA,drawB,drawC],SUN=[[139,787],[500,742],[500,900]];
/* vẽ một poster vào canvas; tông sáng lan ra thành vòng tròn từ mặt trời */
function paint(cv,i,v){var g=cv.getContext("2d"),k=cv.width/W;g.setTransform(k,0,0,cv.height/H,0,0);
  if(v.tone<1)DRAW[i](g,v,PALS[i][0]);
  if(v.tone>0){g.save();if(v.tone<1){g.beginPath();g.arc(SUN[i][0],SUN[i][1],60+v.tone*1360,0,TAU);g.clip();}DRAW[i](g,v,PALS[i][1]);g.restore();}}

/* ---------- ba tờ nháp nằm sẵn lúc câu lệnh còn đang gõ: nét phác tay đúng bố cục của từng phương án ---------- */
function sketch(cv,i){var g=cv.getContext("2d"),R=CN.rng(71+i*13);g.setTransform(cv.width/W,0,0,cv.height/H,0,0);g.clearRect(0,0,W,H);g.lineCap=g.lineJoin="round";
  function j(k){return (R()-.5)*k;}
  // mỗi nét đi hai lượt lệch nhau một chút, như tay người phác
  function pen(p,shut,w,a){g.lineWidth=w||5;for(var n=0;n<2;n++){g.strokeStyle="rgba(222,236,252,"+(a||.62)*(n?.55:1)+")";g.beginPath();p.forEach(function(q,k){var x=q[0]+j(9),y=q[1]+j(9);if(k)g.lineTo(x,y);else g.moveTo(x,y);});if(shut)g.closePath();g.stroke();}}
  function box(x,y,w,h){pen([[x-8,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y-8]]);pen([[x,y],[x+w,y+h]],0,3,.3);pen([[x+w,y],[x,y+h]],0,3,.3);}
  function ring(x,y,r){var p=[],k;for(k=0;k<=30;k++)p.push([x+Math.cos(k/30*TAU-1.2)*r,y+Math.sin(k/30*TAU-1.2)*r]);for(var n=0;n<2;n++){g.lineWidth=5;g.strokeStyle="rgba(222,236,252,"+(n?.34:.62)+")";g.beginPath();var dx=j(8),dy=j(8);p.forEach(function(q,k){if(k)g.lineTo(q[0]+dx,q[1]+dy);else g.moveTo(q[0]+dx,q[1]+dy);});g.stroke();}}
  function row(x,y,w,big){var p=[],h=big||7,n=Math.round(w/(big?38:16));for(var k=0;k<=n;k++)p.push([x+w*k/n,y+(k%2?-h:h)]);g.lineWidth=big?8:5;g.strokeStyle="rgba(222,236,252,"+(big?.62:.5)+")";g.beginPath();p.forEach(function(q,k){var a=q[0]+j(5),b=q[1]+j(6);if(k)g.lineTo(a,b);else g.moveTo(a,b);});g.stroke();}
  if(i===0){box(56,56,330,600);box(420,56,524,600);box(500,704,444,600);ring(139,787,83);row(56,950,300);row(56,1024,320);row(56,1098,290);ring(112,1248,56);row(192,1232,200);row(192,1270,160);row(56,1356,470);}
  else if(i===1){ring(500,742,134);RAYS.forEach(function(d){[-7.5,7.5].forEach(function(e){var a=(d+e-90)*PI/180;pen([[500+Math.cos(a)*190,742+Math.sin(a)*190],[500+Math.cos(a)*700,742+Math.sin(a)*700]],0,4,.45);});});
    var p=[],k;for(k=0;k<=28;k++){ground(-1+k/14,0,O);p.push([O[0],O[1]]);}pen(p);row(130,1030,740);row(330,1110,340);row(290,1200,420);ring(500,1318,58);row(170,1310,230);row(200,1350,200);row(600,1310,220);row(600,1350,270);}
  else {row(60,140,610,62);row(60,366,670,62);row(60,592,650,62);
    pen([[482,1076],[120,960],[190,1130],[482,1150],[800,1190],[880,1020],[482,1076]]);pen([[482,1076],[250,800],[330,740],[482,1076],[520,720],[600,770],[482,1076],[770,850],[800,930],[482,1076]],0,5);box(56,1216,320,140);ring(878,1290,66);row(540,1244,220);row(540,1282,200);row(500,1340,260);}}

/* ================= CẢNH ================= */
var CMD="Thiết kế poster A3 cho hội thảo khoa học sinh viên ngày 15/3. Tông xanh navy, dùng logo tôi gửi kèm. Làm 3 phương án bố cục khác hẳn nhau để tôi chọn.";
var INFO=[
 {n:"Ngày nói to nhất",d:"Con số chiếm gần hết tờ giấy, dấu chấm là mặt trời trong logo. Hợp chỗ đông người qua lại, vì đứng xa vẫn đọc được ngày."},
 {n:"Hình ảnh dẫn mắt",d:"Tám tia sáng và quyển sách trong logo được vẽ lại bằng hàng trăm nét mảnh. Hợp khi bạn muốn người xem dừng lại ngắm."},
 {n:"Tên hội thảo đi trước",d:"Đọc tên trước, nhìn hình sau. Quyển sách mở ra tám trang, trang đỏ ở giữa là mặt trời. Hợp khi người xem chưa biết đây là sự kiện gì."}];

function build(root){
  var E=CN.el,S={tone:0,logo:0,d:15,m:3,mot:0},phase="wait",zoom=-1,typed=null,ly=null,rigR={x:0,y:0},ptr={x:0,y:0,on:false},hoverI=-1,fontsOk=false;
  /* --- thanh nhập --- */
  var thumb=E("canvas",{width:88,height:88,"aria-hidden":"true"});
  var ta=E("textarea",{rows:2,"aria-label":"Câu lệnh gửi cho Claude",spellcheck:"false",placeholder:"Thử gõ: đổi ngày thành 8/4 và cho logo to hơn",enterkeyhint:"send"});
  var send=E("button",{type:"submit","class":"btn go",text:"Gửi"});
  var copy=E("button",{type:"button","class":"btn",text:"Chép câu lệnh",onclick:doCopy}),copied=E("span",{"class":"sr","aria-live":"polite"});
  var bar=E("form",{"class":"bar"},E("span",{"class":"att",title:"Logo gửi kèm"},thumb),ta,E("div",{"class":"two-b"},send,copy,copied));
  /* chép đúng câu lệnh gốc, dù trong ô đang là câu khác */
  function doCopy(){function told(a,b){copy.textContent=a;copied.textContent=b;clearTimeout(doCopy.t);doCopy.t=setTimeout(function(){copy.textContent="Chép câu lệnh";copied.textContent="";},1800);}
    function ok(){told("Đã chép","Đã chép câu lệnh");}
    function old(){var a=E("textarea",{"aria-hidden":"true",style:{position:"fixed",top:"0",left:"0",opacity:"0"}}),y=false;a.value=CMD;document.body.append(a);a.select();try{y=document.execCommand("copy");}catch(e){}a.remove();copy.focus({preventScroll:true});if(y)ok();else told("Chưa chép được","Trình duyệt chưa cho chép. Bạn bôi đen câu lệnh rồi bấm Ctrl+C.");}
    if(navigator.clipboard&&isSecureContext)navigator.clipboard.writeText(CMD).then(ok,old);else old();}
  /* --- các câu sửa --- */
  var EDITS=[
   {say:function(){return S.tone?"Đổi về tông navy":"Đổi sang tông sáng";},run:function(){return {tone:S.tone?0:1};}},
   {say:function(){return S.logo?"Cho logo nhỏ lại":"Cho logo to hơn";},run:function(){return {logo:S.logo?0:1};}},
   {say:function(){return S.d===22&&S.m===3?"Đổi ngày về 15/3":"Đổi ngày thành 22/3";},run:function(){return S.d===22&&S.m===3?{d:15,m:3}:{d:22,m:3};}},
   {say:function(){return S.mot?"Bỏ chuyển động":"Thêm chuyển động";},run:function(){return {mot:S.mot?0:1};}}];
  var chips=EDITS.map(function(e){return E("button",{type:"button","class":"btn say",text:e.say(),onclick:function(){speak(e.say(),e.run());}});});
  var reset=E("button",{type:"button","class":"btn reset",text:"Đặt lại như ban đầu",onclick:function(){if(zoom>=0)focusOn(-1);speak(CMD,{tone:0,logo:0,d:15,m:3,mot:0},"Đã trả ba poster về bản đầu tiên.");}});
  var status=E("p",{"class":"status","aria-live":"polite"});
  /* --- ba tờ giấy --- */
  var rig=E("div",{"class":"rig"}),stage=E("div",{"class":"space"},E("div",{"class":"halo","aria-hidden":"true"}),rig);
  var sheets=INFO.map(function(info,i){
    var cv=E("canvas",{"aria-hidden":"true"}),back=E("canvas",{"aria-hidden":"true",width:240,height:339}),sheen=E("i",{"class":"sheen"}),dim=E("i",{"class":"dim"});
    var el=E("div",{"class":"sheet",role:"button",tabindex:"0","data-i":i+1},
      E("span",{"class":"edge t"}),E("span",{"class":"edge b"}),E("span",{"class":"edge l"}),E("span",{"class":"edge r"}),
      E("span",{"class":"face rear"},back),E("span",{"class":"face front"},cv,sheen,dim));
    var sh=E("div",{"class":"shade","aria-hidden":"true"}),cap=E("p",{"class":"cap","aria-hidden":"true"},E("b",{text:"Phương án "+(i+1)}),E("span",{text:info.n}));
    var o={i:i,el:el,cv:cv,back:back,sheen:sheen,dim:dim,sh:sh,cap:cap,dirty:true,px:0,h:0,lift:0,sweep:2,an:[],pose:null,mv:null,
      raw:E("canvas",{"class":"raw","aria-hidden":"true"}),v:{tone:0,logo:0,mot:0,t:0,b:0,dk:1,da:{d:15,m:3},db:{d:15,m:3},dig:null}};
    var D=digitsFor(o.v.db);o.v.dig={cur:D.p,t:D.t.slice(),from:null,to:null,tf:null,tt:null,k:[0,0,0,0],same:[]};
    el.addEventListener("click",function(){focusOn(zoom===i?-1:i);});
    el.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();focusOn(zoom===i?-1:i);}else if(e.key==="Escape"&&zoom>=0)focusOn(-1);});
    el.addEventListener("pointerenter",function(e){if(e.pointerType!=="touch")hoverI=i;});el.addEventListener("pointerleave",function(){if(hoverI===i)hoverI=-1;});
    rig.append(o.raw,sh,el);stage.append(cap);return o;});
  /* --- lời giải thích khi xem kỹ một tờ --- */
  var tN=E("h3"),tD=E("p"),again=E("button",{type:"button","class":"btn go",text:"Xếp lại ba tờ",onclick:function(){var z=zoom;focusOn(-1);if(z>=0)sheets[z].el.focus({preventScroll:true});}}),
    next=E("button",{type:"button","class":"btn",text:"Xem tờ kế tiếp",onclick:function(){focusOn((zoom+1)%3);}});
  var talk=E("div",{"class":"talk"},tN,tD,E("div",{"class":"acts"},again,next));
  // điện thoại: danh sách ba phương án và lời giải thích nằm dưới ba tờ giấy
  var list=E("div",{"class":"list"},INFO.map(function(f,i){return E("button",{type:"button",onclick:function(){focusOn(i);}},E("b",{text:"Phương án "+(i+1)}),E("span",{text:f.n}));}));
  var under=E("div",{"class":"under"},list),says=E("div",{"class":"says"},E("p",{"class":"lead",text:"Chưa ưng chỗ nào thì nói chỗ đó:"}),chips,reset);
  stage.append(talk);
  root.append(bar,says,status,stage,under,
    E("p",{"class":"note",text:"Ba poster này do Claude viết bằng code ngay trong trang, không phải ảnh chụp từ Claude Design. Ô nhập ở đây chỉ hiểu bốn kiểu sửa: ngày, tông màu, cỡ logo, chuyển động."}));

  (function(){var g=thumb.getContext("2d");logo(g,44,44,43);
    sheets.forEach(function(o){var g=o.back.getContext("2d");g.fillStyle="#eaf2fb";g.fillRect(0,0,240,339);g.globalAlpha=.5;logo(g,120,170,44);});})();

  /* --- bố cục theo bề rộng --- */
  function plan(w){
    if(w<560){var pw=Math.min(w-22,400),s=(w/2-7)/pw,shh=pw*s*1.414;
      return {H:Math.round(shh*2+22),pw:pw,persp:1000,cap:false,
        fan:[{x:-w*.25,y:-shh*.5-6,z:0,rx:0,ry:12,rz:-1.4,s:s},{x:w*.25,y:-shh*.5-2,z:0,rx:0,ry:-12,rz:1.2,s:s},{x:0,y:shh*.5+4,z:14,rx:3,ry:0,rz:-.6,s:s}],
        big:{x:0,y:0,z:40,rx:0,ry:0,rz:0,s:.96},side:[{x:-w*.24,y:-16,z:-190,rx:0,ry:16,rz:-5,s:.8},{x:w*.24,y:-16,z:-190,rx:0,ry:-16,rz:5,s:.8}]};}
    if(w<960){var pm=Math.min(372,w*.516),U=pm/372;return {H:Math.round(500*U)+4,pw:pm,persp:1400,cap:true,capY:402*U,
        fan:[{x:-w*.325,y:-36*U,z:0,rx:6,ry:24,rz:-1.2,s:.62},{x:0,y:-34*U,z:40,rx:6,ry:0,rz:0,s:.615},{x:w*.325,y:-36*U,z:0,rx:6,ry:-24,rz:1.2,s:.62}],
        big:{x:-w*.14,y:0,z:60,rx:0,ry:0,rz:0,s:.88},side:[{x:-w*.385,y:-124*U,z:-60,rx:4,ry:32,rz:-1.5,s:.46},{x:-w*.385,y:126*U,z:-60,rx:4,ry:32,rz:1,s:.46}]};}
    return {H:602,pw:404,persp:1700,cap:true,capY:526,
        fan:[{x:-w*.327,y:-46,z:0,rx:6,ry:24,rz:-1.2,s:.79},{x:0,y:-42,z:50,rx:6,ry:0,rz:0,s:.785},{x:w*.327,y:-46,z:0,rx:6,ry:-24,rz:1.2,s:.79}],
        big:{x:-w*.085,y:0,z:80,rx:0,ry:0,rz:0,s:.96},side:[{x:-w*.405,y:-138,z:-20,rx:4,ry:32,rz:-1.5,s:.455},{x:-w*.405,y:146,z:-20,rx:4,ry:32,rz:1,s:.455}]};}
  function poseFor(i){if(zoom<0)return ly.fan[i];if(zoom===i)return ly.big;var k=0;for(var j=0;j<i;j++)if(j!==zoom)k++;return ly.side[k];}
  /* ô nhập cao vừa đủ để đọc hết câu lệnh gốc ở mọi bề ngang */
  function tall(){var v=ta.value,a=ta.selectionStart,b=ta.selectionEnd,l=parseFloat(getComputedStyle(ta).lineHeight)||24;ta.value=CMD;ta.style.height="0px";ta.style.height=Math.max(54,Math.ceil(Math.round((ta.scrollHeight-2)/l)*l)+2)+"px";ta.value=v;if(document.activeElement===ta)ta.setSelectionRange(a,b);}
  function resize(w){ly=plan(w);var nar=w<560;if(nar!==(talk.parentNode===under)){(nar?under:stage).append(talk);(nar?under:says).append(reset);}
    root.classList.toggle("narrow",nar);root.classList.toggle("mid",w>=560&&w<960);tall();
    stage.style.height=ly.H+"px";stage.style.perspective=ly.persp+"px";var pw=ly.pw,ph=pw*1.414;
    sheets.forEach(function(o){[o.el,o.sh].forEach(function(e){e.style.width=pw+"px";e.style.height=ph+"px";e.style.marginLeft=-pw/2+"px";e.style.marginTop=-ph/2+"px";});
      o.cap.style.display=ly.cap?"":"none";if(ly.cap){o.cap.style.left=(50+ly.fan[o.i].x/w*100)+"%";o.cap.style.top=ly.capY+"px";}
      // tờ nháp nằm đúng chỗ poster sẽ đáp xuống
      var f=ly.fan[o.i],q=Math.min(2,devicePixelRatio||1);o.raw.style.cssText="width:"+pw+"px;height:"+ph+"px;margin:"+-ph/2+"px 0 0 "+-pw/2+"px;transform:"+spot(f.x,f.y,f.z-16,f.rx,f.ry,f.rz,f.s);
      if(phase!=="ready"){o.raw.width=Math.round(pw*f.s*q);o.raw.height=Math.round(ph*f.s*q);sketch(o.raw,o.i);}
      if(o.pose)o.pose=Object.assign({},poseFor(o.i));o.mv=null;if(!o.pose&&phase==="ready")o.pose=Object.assign({},poseFor(o.i));sharp(o);});
    if(!lp.on)settle();}
  /* độ nét của canvas bằng đúng cỡ đang hiển thị, để nét mảnh không bị răng cưa */
  function sharp(o){var d=devicePixelRatio||1,px=Math.round(zoom===o.i?ly.pw*Math.min(2,Math.max(1.6,d)):ly.pw*ly.fan[o.i].s*Math.min(2.4,Math.max(2,d)));if(px!==o.px){o.px=px;o.cv.width=px;o.cv.height=Math.round(px*1.414);o.dirty=true;}}

  /* --- chuyển thông số --- */
  function anim(o,key,to,dur,delay){o.an=o.an.filter(function(a){return a.key!==key;});o.an.push({key:key,from:o.v[key],to:to,t:-(delay||0),dur:dur});}
  function apply(ch){
    var dateNew=ch.d!=null&&(ch.d!==S.d||ch.m!==S.m);Object.assign(S,ch);
    sheets.forEach(function(o,i){var dl=i*.13;
      if(ch.tone!=null&&o.v.tone!==S.tone)anim(o,"tone",S.tone,1.15,dl);
      if(ch.logo!=null&&o.v.logo!==S.logo)anim(o,"logo",S.logo,.8,dl);
      if(ch.mot!=null&&o.v.mot!==S.mot)anim(o,"mot",S.mot,1,dl);
      if(dateNew){o.v.da=o.v.db;o.v.db={d:S.d,m:S.m};o.v.dk=0;var D=digitsFor(o.v.db),q=o.v.dig;q.from=q.cur.map(function(p){return p.slice();});q.cur=q.from.map(function(p){return p.slice();});q.to=D.p;q.tf=q.t.slice();q.tt=D.t;q.same=q.to.map(function(p,i){return p.every(function(x,j){return Math.abs(x-q.from[i][j])<.5;});});anim(o,"dk",1,.95,dl);}
      o.sweep=-dl*1.3;});
    label();if(!lp.on)settle();}
  function morph(o){var q=o.v.dig;if(!q.to)return;for(var i=0;i<4;i++){var k=CN.ease.inOut(clamp(o.v.dk*1.35-(i>1?.35:i*.18),0,1)),a=q.from[i],b=q.to[i],c=q.cur[i];q.k[i]=k;for(var j=0;j<c.length;j++)c[j]=a[j]+(b[j]-a[j])*k;q.t[i]=lerp(q.tf[i],q.tt[i],k);}if(o.v.dk>=1)q.to=null;}
  function label(){chips.forEach(function(b,i){var s=EDITS[i].say();if(b.textContent!==s)b.textContent=s;});reset.disabled=!(S.tone||S.logo||S.mot||S.d!==15||S.m!==3);
    sheets.forEach(function(o,i){o.el.setAttribute("aria-label","Phương án "+(i+1)+", "+INFO[i].n.toLowerCase()+". Poster Hội thảo khoa học sinh viên, ngày "+S.d+"/"+S.m+", Trường Đại học Thành Đông"+(zoom===i?". Bấm để trả về chỗ cũ":". Bấm để xem to"));o.el.setAttribute("aria-pressed",zoom===i);});}

  /* --- nói một câu --- */
  function tell(ch){var a=[],k,same=true;for(k in ch)if(ch[k]!==S[k])same=false;if(same)return "Ba poster đang đúng như câu bạn vừa gõ rồi.";
    if(ch.d!=null)a.push("ngày "+ch.d+"/"+ch.m);if(ch.tone!=null)a.push(ch.tone?"tông sáng":"tông navy");if(ch.logo!=null)a.push(ch.logo?"logo to hơn":"logo cỡ ban đầu");if(ch.mot!=null)a.push(ch.mot?"có chuyển động":"đứng yên");
    var s="Bạn nói một câu, cả ba tờ cùng đổi: "+a.join(", ")+".";
    if(ch.mot&&!CN.moving)s+=" Trang đang tắt chuyển động nên poster chỉ hiện một khung hình.";return s;}
  function speak(text,ch,msg){ready();typed=null;
    function go(){var s=msg||tell(ch);apply(ch);status.textContent=s;}
    if(!lp.on){ta.value=text;go();return;}
    typed={s:text,n:0,rate:Math.max(46,text.length/.55),done:go};ta.value="";}
  function understand(raw){var s=raw.normalize("NFC").toLowerCase(),w=s.split(/[^\p{L}\d]+/u),has=function(){for(var i=0;i<arguments.length;i++)if(w.indexOf(arguments[i])>=0)return true;return false;},ch={},m=s.match(/(\d{1,2})\s*(?:\/|-|\.|tháng)\s*(\d{1,2})/),n=0;
    if(m){var d=+m[1],mo=+m[2];if(mo<1||mo>12||d<1||d>[31,29,31,30,31,30,31,31,30,31,30,31][mo-1])return {err:"Lịch không có ngày "+d+"/"+mo+". Bạn xem lại giúp nhé."};ch.d=d;ch.m=mo;n++;}
    var off=has("bỏ","tắt","dừng","ngừng"),lg=s.indexOf("logo");
    if(has("sáng","trắng")){ch.tone=1;n++;}else if(has("tối","navy","đậm")){ch.tone=0;n++;}
    if(lg>=0){var z=s.slice(lg).split(/[^\p{L}]+/u);if(z.indexOf("to")>=0||z.indexOf("lớn")>=0||/(phóng to|to|lớn)\s+logo/.test(s)){ch.logo=1;n++;}else if(z.indexOf("nhỏ")>=0||z.indexOf("bé")>=0||/(thu nhỏ|nhỏ|bé)\s+logo/.test(s)){ch.logo=0;n++;}}
    if(s.indexOf("chuyển động")>=0||has("động")){ch.mot=off?0:1;n++;}else if(s.indexOf("đứng yên")>=0){ch.mot=0;n++;}
    return n?{ch:ch}:{err:"Ô thử này chưa hiểu câu đó. Nó chỉ biết sửa ngày, tông màu, cỡ logo và chuyển động, ví dụ: đổi ngày thành 8/4."};}
  bar.addEventListener("submit",function(e){e.preventDefault();var s=ta.value.trim();ready();typed=null;ta.value=s;if(!s){status.textContent="Bạn gõ một câu rồi bấm Gửi, ví dụ: đổi ngày thành 8/4.";return;}
    var r=understand(s),say=r.err||tell(r.ch);if(r.ch)apply(r.ch);status.textContent=say;});
  ta.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();bar.requestSubmit();}});
  ta.addEventListener("focus",function(){if(phase!=="ready"||typed)ready();setTimeout(function(){ta.select();},0);});

  /* --- chia bài và bay ra trước --- */
  function deal(quick){phase="ready";root.classList.add("dealt");
    sheets.forEach(function(o,i){if(!o.pose)o.pose={x:0,y:-ly.H*.62,z:260,rx:58,ry:-200,rz:i*9-9,s:.3};
      move(o,poseFor(i),quick?.6:1.15,quick?0:.05+i*.17,90);if(o.v.b<1)anim(o,"b",1,quick?.7:1.7,quick?0:.5+i*.17);});}
  function ready(){if(typed&&typed.first){ta.value=CMD;typed=null;}if(phase!=="ready"){if(lp.on)deal(true);else phase="ready";}else if(typed){var d=typed;typed=null;ta.value=d.s;d.done();}}
  function move(o,to,dur,delay,lift){o.mv={a:Object.assign({},o.pose),b:to,t:-(delay||0),dur:dur,lift:lift||0};}
  function focusOn(i){if(phase!=="ready")ready();var was=zoom,inList=list.contains(document.activeElement);zoom=i;root.classList.toggle("zoomed",i>=0);if(inList&&i>=0)again.focus({preventScroll:true});
    sheets.forEach(function(o){sharp(o);if(lp.on)move(o,poseFor(o.i),o.i===i||o.i===was?.95:.8,o.i===i?0:.04,o.i===i?70:0);});
    if(i>=0){tN.textContent="Phương án "+(i+1)+": "+INFO[i].n.toLowerCase();tD.textContent=INFO[i].d;}
    again.tabIndex=next.tabIndex=i>=0?0:-1;[].forEach.call(list.children,function(b){b.tabIndex=i>=0?-1:0;});talk.setAttribute("aria-hidden",i<0);label();if(!lp.on)settle();}

  stage.addEventListener("pointermove",function(e){var r=stage.getBoundingClientRect();ptr.x=clamp((e.clientX-r.left)/r.width*2-1,-1,1);ptr.y=clamp((e.clientY-r.top)/r.height*2-1,-1,1);ptr.on=true;});
  ["pointerleave","pointercancel"].forEach(function(n){stage.addEventListener(n,function(){ptr.on=false;hoverI=-1;});});
  stage.addEventListener("pointerup",function(e){if(e.pointerType==="touch")ptr.on=false;});

  /* --- vẽ --- */
  function spot(x,y,z,rx,ry,rz,s){return "translate3d("+x.toFixed(2)+"px,"+y.toFixed(2)+"px,"+z.toFixed(2)+"px) rotateX("+rx.toFixed(3)+"deg) rotateY("+ry.toFixed(3)+"deg) rotateZ("+rz.toFixed(3)+"deg) scale3d("+[s,s,s].map(function(q){return q.toFixed(4);})+")";}
  function place(o){var p=o.pose;if(!p)return;var big=zoom===o.i,hx=o.h*ptrX*7+(big?rigR.x*9:0),hy=o.h*-ptrY*6+(big?rigR.y*7:0),z=p.z+o.lift+o.h*34;
    o.el.style.transform=spot(p.x,p.y-o.h*5,z,p.rx+hy,p.ry+hx,p.rz,p.s);
    var face=Math.cos((p.ry+hx)*PI/180);
    o.sh.style.transform="translate3d("+(p.x+16+o.h*8+(z>0?z*.12:0)).toFixed(2)+"px,"+(p.y+26+o.h*14+(z>0?z*.22:0)).toFixed(2)+"px,"+(p.z-70)+"px) rotateY("+(p.ry*.9).toFixed(2)+"deg) rotateZ("+p.rz.toFixed(2)+"deg) scale("+(p.s*1.01).toFixed(4)+")";
    o.sh.style.opacity=clamp(Math.abs(face)*(p.y<-ly.H*.4?0:1),0,1)*(1-o.h*.15);
    var sw=o.sweep<1?CN.ease.inOut(clamp(o.sweep,0,1)):-1,ang=(p.ry+hx+rigR.x*6)*2.6;
    o.sheen.style.transform="translate3d("+(sw>=0?lerp(-70,70,sw):clamp(ang,-60,60)*.9-6).toFixed(2)+"%,0,0)";o.sheen.style.opacity=sw>=0?1:.45;
    o.dim.style.opacity=zoom>=0&&!big?.17:0;}
  var ptrX=0,ptrY=0;
  function tick(dt){
    if(typed){typed.n+=dt*typed.rate;var n=Math.min(typed.s.length,typed.n|0);if(ta.value.length!==n)ta.value=typed.s.slice(0,n);if(typed.n>=typed.s.length+typed.rate*(typed.first?.12:.22)){var d=typed;typed=null;ta.value=d.s;d.done();}}
    var q=1-Math.exp(-7*dt),tx=ptr.on?ptr.x:0,ty=ptr.on?ptr.y:0;rigR.x+=(tx-rigR.x)*q;rigR.y+=(-ty-rigR.y)*q;
    if(phase!=="ready")return;
    rig.style.transform="rotateX("+(rigR.y*4.5).toFixed(3)+"deg) rotateY("+(rigR.x*6.5).toFixed(3)+"deg)";
    sheets.forEach(function(o){
      if(o.mv){var m=o.mv;m.t+=dt;var k=clamp(m.t/m.dur,0,1),e=1-Math.pow(1-k,3.4),p=o.pose;for(var f in m.b)p[f]=lerp(m.a[f],m.b[f],e);o.lift=Math.sin(PI*Math.min(1,e))*m.lift;if(k>=1){o.mv=null;o.lift=0;}}
      var th=hoverI===o.i&&zoom!==o.i?1:0;o.h+=(th-o.h)*(1-Math.exp(-10*dt));if(o.h<.002)o.h=0;
      if(th){var c=ly.fan[o.i];ptrX=clamp((ptr.x-c.x/(root.clientWidth/2))*2.4,-1,1);ptrY=ptr.y;}
      if(o.sweep<1)o.sweep+=dt/.95;
      steps(o,dt);if(o.v.mot>0&&o.v.b>0){o.v.t+=dt;o.dirty=true;}
      place(o);if(o.dirty&&o.pose){o.dirty=false;paint(o.cv,o.i,o.v);}});}
  function steps(o,dt){if(!o.an.length)return;o.dirty=true;var date=false;
    o.an=o.an.filter(function(a){a.t+=dt;var k=clamp(a.t/a.dur,0,1);o.v[a.key]=lerp(a.from,a.to,a.key==="b"||a.key==="dk"?k:CN.ease.inOut(k));if(a.key==="dk")date=true;return k<1;});if(date)morph(o);}
  /* trạng thái cuối ngay lập tức: dùng khi trang tắt chuyển động */
  function settle(){if(!ly||phase!=="ready")return;root.classList.add("dealt");rigR.x=rigR.y=0;rig.style.transform="none";
    sheets.forEach(function(o){o.mv=null;o.lift=0;o.h=0;o.sweep=2;o.pose=Object.assign({},poseFor(o.i));steps(o,1e4);o.v.b=1;if(o.v.mot)o.v.t=Math.max(o.v.t,2.2);place(o);paint(o.cv,o.i,o.v);o.dirty=false;});}
  var lp=CN.loop(tick);
  function redraw(){sheets.forEach(function(o){o.dirty=true;if(!lp.on&&o.pose)paint(o.cv,o.i,o.v);});}
  // nạp phông xong thì vẽ lại; không lấy được Archivo từ mạng thì gọi phông nhúng sẵn
  if(document.fonts&&document.fonts.load){var SAY="Hội thảo khoa học sinh viên Trường Đại học Thành Đông Mời gửi bài và tham dự 0123456789/",
      load=function(l){return Promise.all(l.map(function(f){return document.fonts.load(f,SAY);}));},
      spare=function(){load(["800 60px 'Archivo N'"]).then(redraw,redraw);};
    load(["800 extra-condensed 60px Archivo","800 expanded 60px Archivo","600 60px Archivo"]).then(function(r){if(r[0].length)redraw();else spare();},spare);document.fonts.ready.then(redraw);}
  again.tabIndex=next.tabIndex=-1;talk.setAttribute("aria-hidden",true);label();
  return {
    start:function(){lp.start();if(phase==="wait"){phase="type";typed={s:CMD,n:0,rate:CMD.length/.9,first:true,done:function(){deal(false);}};ta.value="";}},
    stop:function(){lp.stop();},
    still:function(){lp.stop();if(typed){var d=typed;typed=null;ta.value=d.s;if(!d.first)d.done();}if(phase!=="ready"){phase="ready";ta.value=CMD;}if(!ly)resize(root.clientWidth||1100);settle();},
    resize:resize};}
build.paint=paint;build.digitsFor=digitsFor;
CN.module("posters",build);
})();
