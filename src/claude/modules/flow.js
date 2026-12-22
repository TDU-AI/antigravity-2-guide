/* Cảnh "flow": sơ đồ chọn model. Bấm một việc có sẵn, hoặc tự trả lời Có / Không ngay trên từng câu hỏi. */
CN.module("flow",function(root){
"use strict";
var el=CN.el,sv=CN.svg,clamp=CN.clamp;
var Q=[
  {l:["Hàng trăm mẩu","giống nhau,","dễ kiểm tra?"],t:"Hàng trăm mẩu giống nhau, dễ kiểm tra?"},
  {l:["Đơn giản,","tả rõ được ngay?"],t:"Đơn giản, tả rõ được ngay?"},
  {l:["Có số liệu cần","đúng tuyệt đối?"],t:"Có số liệu cần đúng tuyệt đối?"},
  {l:["Rất khó,","phân tích","nhiều giờ?"],t:"Rất khó, phân tích nhiều giờ?"}];
/* on: các mức effort được khuyên, 0 = Low ... 4 = Max */
var R=[
  {m:"Haiku 5.5",e:"Low hoặc Medium",on:[0,1],n:"Thử 20 mẫu, đúng rồi mới chạy hết."},
  {m:"Sonnet 5.6",e:"Low hoặc Medium",on:[0,1],n:"Opus ở mức Low cũng rất ổn."},
  {m:"Opus 5.6",e:"High",on:[2],n:"Yêu cầu tính bằng công thức hoặc chương trình và cho xem cách tính."},
  {m:"Opus 5.6",e:"Extra",on:[3],n:"Chỉ lên Max khi Extra không đủ."},
  {m:"Opus 5.6",e:"Medium",on:[1],n:"Lựa chọn mặc định, hợp với việc hằng ngày có yêu cầu rõ."}];
var FQ="Opus đã tăng effort mà vẫn chưa đạt, hoặc cần dẫn dắt nhiều agent nhiều ngày?";
var LV=["Low","Medium","High","Extra","Max"];
var JOBS=[
  {s:"Viết email, sửa câu chữ, tóm tắt",f:"Viết email, sửa câu chữ, tóm tắt một văn bản",r:1,n:R[1].n},
  {s:"Soạn đề cương, bài giảng, báo cáo",f:"Soạn đề cương, bài giảng, báo cáo từ nhiều tài liệu",r:4,n:"Bảo Claude lập dàn ý cho bạn duyệt trước."},
  {s:"Tổng hợp điểm, kinh phí, số liệu",f:"Tổng hợp điểm, kinh phí, số liệu",r:2,n:R[2].n},
  {s:"Làm trang web, biểu đồ, hình, 3D",f:"Làm trang web, biểu đồ, hình minh họa, 3D",r:4,n:"Chưa đẹp thì tả rõ hơn trước khi tăng mức."},
  {s:"Bài toán khó, phân tích dài",f:"Bài toán khó, phân tích dài nhiều giờ",r:3,n:R[3].n},
  {s:"Phân loại, trích thông tin hàng loạt",f:"Phân loại, trích thông tin hàng loạt",r:0,n:R[0].n}];

/* ---------- HTML ---------- */
var jobs=JOBS.map(function(j,i){return el("button",{type:"button","aria-pressed":"false",text:j.s,onclick:function(){pickJob(i);}});});
var bar=el("div",{"class":"seg fl-jobs",role:"group","aria-label":"Chọn một việc có sẵn"},jobs);
function meter(on,cls){var m=el("span",{"class":"fl-meter "+(cls||""),"aria-hidden":"true"});LV.forEach(function(_,i){m.append(el("i",{"class":on.indexOf(i)>=0?"on":"",style:{"--i":i}}));});return m;}
var svg=sv("svg",{"class":"fl-svg","aria-hidden":"true"});
var chart=el("div",{"class":"fl-chart"},svg);
var nStart=el("div",{"class":"fl-n fl-start",text:"Việc của bạn"});chart.append(nStart);
var nQ=[],nR=[],cY=[],cN=[];
function chip(txt,i,yes){return el("button",{type:"button","class":"fl-chip","aria-pressed":"false",onclick:function(){answer(i,yes);}},el("span",{text:txt}));}
Q.forEach(function(q,i){
  var t=el("p",{id:"fl-q"+i,"class":"fl-qt"});q.l.forEach(function(s,k){if(k)t.append(el("br"));t.append(s+(k<q.l.length-1?" ":""));});
  cY[i]=chip("Có",i,true);cN[i]=chip("Không",i,false);
  nQ[i]=el("div",{"class":"fl-n fl-q"},t);
  var box=el("div",{role:"group","aria-labelledby":"fl-q"+i,"class":"fl-ans"},cY[i],cN[i]);
  chart.append(nQ[i],box);
  if(i<4)chart.append(nR[i]=res(i));});
function res(i){var r=R[i];return el("div",{"class":"fl-n fl-r"+(i===4?" is-main":"")},meter(r.on),el("div",null,el("b",{text:r.m}),el("span",{text:i===4?"Medium (mặc định)":r.e})));}
chart.append(nR[4]=res(4));
var nFQ=el("div",{"class":"fl-n fl-fq"},el("p",{id:"fl-fq",text:FQ})),cF=el("button",{type:"button","class":"fl-chip is-f","aria-pressed":"false","aria-describedby":"fl-fq",onclick:function(){toFable();}},el("span",{text:"Có"}));
var nF=el("div",{"class":"fl-n fl-r is-f"},el("div",null,el("b",{text:"Fable 5.2"}),el("span",{text:"đắt gấp đôi Opus"})));
chart.append(nFQ,cF,nF);
/* phần đọc kết quả */
var oJob=el("p",{"class":"fl-job"}),oM=el("p",{"class":"fl-model"}),oScale=el("div",{"class":"fl-scale","aria-hidden":"true"},LV.map(function(n){return el("span",{text:n});})),oE=el("p",{"class":"fl-eff"}),oN=el("p",{"class":"fl-tip"});
var reset=el("button",{type:"button","class":"btn fl-reset",text:"Làm lại từ đầu",onclick:function(){job=-1;ans=[null,null,null,null];fable=false;go();live.textContent="Đã xóa câu trả lời.";cY[0].focus({preventScroll:true});}});
var out=el("div",{"class":"fl-out"},oJob,oM,oE,oScale,oN,reset),live=el("p",{"class":"sr","aria-live":"polite"});
var body=el("div",{"class":"fl-body"},out,chart);
root.append(bar,body,live);

/* ---------- SVG ---------- */
function stop(o,v,a){return sv("stop",{offset:o,style:"stop-color:"+v+";stop-opacity:"+(a==null?1:a)});}
svg.append(sv("defs",null,
  sv("linearGradient",{id:"fl-face",x1:0,y1:0,x2:0,y2:1},stop(0,"var(--fl-hi)"),stop(.5,"var(--panel-2)"),stop(.502,"var(--fl-mid)"),stop(1,"var(--panel)")),
  sv("linearGradient",{id:"fl-lit",x1:0,y1:0,x2:0,y2:1},stop(0,"var(--sky-lo)"),stop(.5,"var(--fl-l2)"),stop(.502,"var(--fl-l3)"),stop(1,"var(--panel-2)")),
  sv("linearGradient",{id:"fl-main",x1:0,y1:0,x2:0,y2:1},stop(0,"var(--sky-lo)"),stop(1,"var(--panel-2)")),
  sv("radialGradient",{id:"fl-halo"},stop(0,"var(--sky)",.42),stop(.55,"var(--sky)",.12),stop(1,"var(--sky)",0)),
  sv("radialGradient",{id:"fl-puls"},stop(0,"#fff",1),stop(.16,"#fff",.95),stop(.3,"var(--sky)",.6),stop(.6,"var(--sky)",.16),stop(1,"var(--sky)",0)),
  sv("radialGradient",{id:"fl-dawn"},stop(0,"var(--sun)",.5),stop(.35,"var(--sky)",.22),stop(1,"var(--sky)",0))));
var gBase=sv("g",{"class":"fl-base"}),gLit=sv("g",{"class":"fl-lit"}),gSun=sv("g",{"class":"fl-sun"}),gShape=sv("g"),puls=sv("circle",{r:30,fill:"url(#fl-puls)","class":"fl-puls",cx:0,cy:0}),glint=sv("circle",{r:17,fill:"url(#fl-puls)","class":"fl-puls",cx:0,cy:0});
svg.append(gSun,gBase,gLit,gShape,glint,puls);
var EDGE={},baseEl={},shape={};
["s","n0","n1","n2","n3","y0","y1","y2","y3"].forEach(function(k){gBase.append(baseEl[k]=sv("path",{"class":"fl-e"}));});
["s","n0","n1","n2","n3","y0","y1","y2","y3","f2","f3","f4","fy"].forEach(function(k){var d=k[0]==="f";gLit.append(EDGE[k]=sv("path",{"class":"fl-l"+(d?" is-f":"")}));});
var baseF=sv("path",{"class":"fl-e is-f"}),arrowF=sv("path",{"class":"fl-ar"}),gArr=sv("g",{"class":"fl-arrs"}),ARR={};gBase.append(baseF,arrowF);svg.insertBefore(gArr,gShape);
["s","n0","n1","n2","n3","y0","y1","y2","y3"].forEach(function(k){gArr.append(ARR[k]=sv("path",{"class":"fl-ar"}));});
function mk(k,cls){var g=sv("g",{"class":"fl-s "+cls},sv("ellipse",{"class":"h"}),sv("path",{"class":"u"}),sv("path",{"class":"f"}),sv("path",{"class":"t"}));gShape.append(g);return shape[k]=g;}
mk("st","is-start");for(var i=0;i<4;i++){mk("d"+i,"is-d");mk("r"+i,"is-r");}mk("r4","is-r is-main");mk("fq","is-fq");mk("fb","is-r is-f");
/* tám tia lấy đúng nét trong logo, mặt trời mọc lên từ sau viên "Opus 5.6 Medium" */
var LG=window.TDU_LOGO,sunIn=sv("g",{"class":"fl-sunin"});
function thin(p,tol){/* rút gọn điểm (Douglas-Peucker) để bỏ răng cưa do tách nét từ ảnh */
  function dp(a){if(a.length<3)return a;var A=a[0],B=a[a.length-1],L=Math.hypot(B[0]-A[0],B[1]-A[1])||1,m=0,at=0;for(var i=1;i<a.length-1;i++){var d=Math.abs((B[0]-A[0])*(A[1]-a[i][1])-(A[0]-a[i][0])*(B[1]-A[1]))/L;if(d>m){m=d;at=i;}}
    return m<=tol?[A,B]:dp(a.slice(0,at+1)).slice(0,-1).concat(dp(a.slice(at)));}
  var far=0,fd=0;p.forEach(function(a,i){var d=Math.hypot(a[0]-p[0][0],a[1]-p[0][1]);if(d>fd){fd=d;far=i;}});
  return dp(p.slice(0,far+1)).slice(0,-1).concat(dp(p.slice(far).concat([p[0]])).slice(0,-1));}
gSun.append(sv("circle",{r:175,fill:"url(#fl-dawn)","class":"fl-dawn",cy:0}),sunIn,sv("clipPath",{id:"fl-hz"},sv("rect",{x:-60,y:-90,width:120,height:87})),sv("g",{"clip-path":"url(#fl-hz)"},sv("circle",{r:40,"class":"fl-disc"})));
if(LG){LG.ray.forEach(function(r,k){sunIn.append(sv("path",{d:round(thin(r.p,2.2),6),"class":"fl-ray",style:"--k:"+Math.abs(k-3.5)}));});}

/* ---------- hình học ---------- */
function pathOf(p,r){var d="M"+p[0][0]+" "+p[0][1];for(var i=1;i<p.length;i++){var a=p[i-1],b=p[i],c=p[i+1];if(!c){d+="L"+b[0]+" "+b[1];break;}
  var l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),q=Math.min(r,l1/2,l2/2);d+="L"+(b[0]+(a[0]-b[0])/l1*q)+" "+(b[1]+(a[1]-b[1])/l1*q)+"Q"+b[0]+" "+b[1]+" "+(b[0]+(c[0]-b[0])/l2*q)+" "+(b[1]+(c[1]-b[1])/l2*q);}return d;}
function round(p,r){var n=p.length,d="";for(var i=0;i<n;i++){var a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),q=Math.min(r,l1/2,l2/2);
  d+=(i?"L":"M")+(b[0]+(a[0]-b[0])/l1*q)+" "+(b[1]+(a[1]-b[1])/l1*q)+"Q"+b[0]+" "+b[1]+" "+(b[0]+(c[0]-b[0])/l2*q)+" "+(b[1]+(c[1]-b[1])/l2*q);}return d+"Z";}
function pill(x,y,w,h){var r=h/2,a=x-w/2,b=x+w/2,t=y-r,u=y+r;return "M"+(a+r)+" "+t+"H"+(b-r)+"A"+r+" "+r+" 0 0 1 "+(b-r)+" "+u+"H"+(a+r)+"A"+r+" "+r+" 0 0 1 "+(a+r)+" "+t+"Z";}
function dia(x,y,w,h){return round([[x,y-h],[x+w,y],[x,y+h],[x-w,y]],13);}
function hex(x,y,w,h){var c=Math.min(38,h*.7);return round([[x-w,y],[x-w+c,y-h],[x+w-c,y-h],[x+w,y],[x+w-c,y+h],[x-w+c,y+h]],11);}
function shp(k,x,y,w,h,d,rim){var g=shape[k],c=g.children;c[0].setAttribute("cx",x);c[0].setAttribute("cy",y);c[0].setAttribute("rx",w*1.35);c[0].setAttribute("ry",h*1.75);
  c[1].setAttribute("d",d);c[1].setAttribute("transform","translate(0 6)");c[2].setAttribute("d",d);c[3].setAttribute("d",rim||"");}
function put(n,x,y,w,h){n.style.left=(x-w/2)+"px";n.style.top=(y-h/2)+"px";n.style.width=w+"px";n.style.height=h+"px";}
function at(n,x,y){n.style.left=x+"px";n.style.top=y+"px";}
function head(x,y,dir){var s=5.5;return dir==="d"?"M"+(x-s)+" "+(y-s-2)+"L"+x+" "+(y-2)+"L"+(x+s)+" "+(y-s-2):dir==="r"?"M"+(x-s-2)+" "+(y-s)+"L"+(x-2)+" "+y+"L"+(x-s-2)+" "+(y+s):"M"+(x+s+2)+" "+(y-s)+"L"+(x+2)+" "+y+"L"+(x+s+2)+" "+(y+s);}

var mode="",len={},UP=42;/* UP: đường mặc định dừng ở đỉnh mặt trời */
function layout(w){
  mode=w>=1060?"wide":w>=600?"mid":"slim";
  root.classList.toggle("is-wide",mode==="wide");root.classList.toggle("is-mid",mode==="mid");root.classList.toggle("is-slim",mode==="slim");
  var i,H,D=[],P=[],E={},ar={},hw,hh,rw,rh,mw,mh,st,main,fq,fb,fh,sk,bf="",cw=w;
  if(mode==="wide"){
    hw=112;hh=68;rh=74;mw=230;mh=104;var mx=w-124,x0=hw+2,dx=(mx-x0)/4,dy=87,y0=133;rw=Math.min(200,2*(dx-hw)-10);st=[x0,23,196,44];
    for(i=0;i<4;i++){D[i]=[x0+i*dx,y0+i*dy];P[i]=[D[i][0],D[i][1]+hh+36+rh/2];}
    main=[mx,y0+3*dy+184];sk=.8;var bus=main[1]+mh/2+22;
    var fr=x0+2*dx-24,fw=Math.min(150,(fr-232)/2);fb=[93,bus,182,70];fq=[232+fw,bus,fw,56];fh=bus+62;H=fh;
    E.s=[[x0,45],[x0,D[0][1]-hh]];ar.s=head(x0,D[0][1]-hh,"d");
    for(i=0;i<4;i++){E["y"+i]=[[D[i][0],D[i][1]+hh],[D[i][0],P[i][1]-rh/2]];ar["y"+i]=head(D[i][0],P[i][1]-rh/2,"d");
      var tx=i<3?D[i+1][0]:main[0],ty=i<3?D[i+1][1]-hh:main[1]-mh/2-UP;E["n"+i]=[[D[i][0]+hw,D[i][1]],[tx,D[i][1]],[tx,ty]];ar["n"+i]=head(tx,ty,"d");
      at(cY[i],D[i][0],D[i][1]+hh);at(cN[i],D[i][0]+hw,D[i][1]);}
    var rt=fq[0]+fq[2];
    E.f2=[[P[2][0],P[2][1]+rh/2],[P[2][0],bus],[rt,bus]];E.f3=[[P[3][0],P[3][1]+rh/2],[P[3][0],bus],[rt,bus]];E.f4=[[main[0],main[1]+mh/2],[main[0],bus],[rt,bus]];
    E.fy=[[fq[0]-fq[2],bus],[fb[0]+fb[2]/2,bus]];
    bf=pathOf(E.f4,14)+pathOf([E.f2[0],[P[2][0],bus]],0)+pathOf([E.f3[0],[P[3][0],bus]],0)+pathOf(E.fy,0);
    arrowF.setAttribute("d",head(rt,bus,"l")+head(fb[0]+fb[2]/2,bus,"l"));at(cF,fq[0]-fq[2],bus);
  }else if(mode==="mid"){
    hw=122;hh=70;rh=76;rw=216;mw=248;mh=104;var X=hw+6,sy=170;st=[X,25,196,46];var rx=Math.round(clamp(w-156,410,605));
    for(i=0;i<4;i++){D[i]=[X,140+i*sy];P[i]=[rx,D[i][1]];}
    main=[X,D[3][1]+hh+30+122+mh/2];sk=.85;
    fq=[rx,main[1]-8,152,60];fb=[rx,main[1]+130,200,72];H=fb[1]+44;
    E.s=[[X,48],[X,D[0][1]-hh]];ar.s=head(X,D[0][1]-hh,"d");
    for(i=0;i<4;i++){E["y"+i]=[[X+hw,D[i][1]],[rx-rw/2,D[i][1]]];ar["y"+i]=head(rx-rw/2,D[i][1],"r");var t2=i<3?D[i+1][1]-hh:main[1]-mh/2-UP;E["n"+i]=[[X,D[i][1]+hh],[X,t2]];ar["n"+i]=head(X,t2,"d");
      at(cY[i],X+hw,D[i][1]);at(cN[i],X,D[i][1]+hh);}
    var rail=rx+rw/2+34,ft=fq[1]-fq[3],fx=rx+70;
    E.f2=[[rx+rw/2,P[2][1]],[rail,P[2][1]],[rail,ft-26],[fx,ft-26],[fx,ft]];E.f3=[[rx+rw/2,P[3][1]],[rail,P[3][1]],[rail,ft-26],[fx,ft-26],[fx,ft]];E.f4=[[X+mw/2,fq[1]],[fq[0]-fq[2],fq[1]]];
    E.fy=[[rx,fq[1]+fq[3]],[rx,fb[1]-fb[3]/2]];
    bf=pathOf(E.f2,14)+pathOf([E.f3[0],[rail,P[3][1]]],0)+pathOf(E.f4,0)+pathOf(E.fy,0);
    arrowF.setAttribute("d",head(fx,ft,"d")+head(fq[0]-fq[2],fq[1],"r")+head(rx,fb[1]-fb[3]/2,"d"));at(cF,rx,fq[1]+fq[3]);
  }else{
    hw=Math.min(112,w*.325);hh=64;rh=62;mw=236;mh=92;var xs=hw+2,ss=170;st=[xs,23,176,44];rw=Math.min(190,w-xs-44);var px=w-1-rw/2;
    for(i=0;i<4;i++){D[i]=[xs,130+i*ss];P[i]=[px,D[i][1]+44+rh/2];}
    sk=.8;mw=2*xs-2;main=[xs,D[3][1]+hh+28+114+mh/2];
    fq=[w/2,main[1]+mh/2+40+54,w/2-2,54];fb=[w/2,fq[1]+54+42+34,190,66];H=fb[1]+40;
    E.s=[[xs,46],[xs,D[0][1]-hh]];ar.s=head(xs,D[0][1]-hh,"d");
    var ex=xs+hw+46,dv=w-20;
    for(i=0;i<4;i++){E["y"+i]=[[xs+hw,D[i][1]],[ex,D[i][1]],[ex,P[i][1]-rh/2]];ar["y"+i]=head(ex,P[i][1]-rh/2,"d");var t3=i<3?D[i+1][1]-hh:main[1]-mh/2-UP;E["n"+i]=[[xs,D[i][1]+hh],[xs,t3]];ar["n"+i]=head(xs,t3,"d");
      at(cY[i],xs+hw,D[i][1]);at(cN[i],xs,D[i][1]+hh);}
    var fty=fq[1]-fq[3],dv2=Math.min(dv,fq[0]+fq[2]-46);
    E.f2=[[dv2,P[2][1]+rh/2],[dv2,fty]];E.f3=[[dv2,P[3][1]+rh/2],[dv2,fty]];E.f4=[[xs,main[1]+mh/2],[xs,fty]];E.fy=[[w/2,fq[1]+54],[w/2,fb[1]-fb[3]/2]];
    bf=pathOf(E.f2,0)+pathOf(E.f4,0)+pathOf(E.fy,0);arrowF.setAttribute("d",head(dv2,fty,"d")+head(xs,fty,"d")+head(w/2,fb[1]-fb[3]/2,"d"));at(cF,w/2,fq[1]+54);
  }
  root.classList.toggle("is-tight",mode==="wide"&&rw<194);root.classList.toggle("is-tiny",mw<212);H=Math.ceil(H);svg.setAttribute("viewBox","0 0 "+cw+" "+H);svg.setAttribute("width",cw);svg.setAttribute("height",H);chart.style.height=H+"px";
  shp("st",st[0],st[1],st[2]/2,st[3]/2,pill(st[0],st[1],st[2],st[3]));put(nStart,st[0],st[1],st[2],st[3]);
  for(i=0;i<4;i++){shp("d"+i,D[i][0],D[i][1],hw,hh,dia(D[i][0],D[i][1],hw,hh),pathOf([[D[i][0]-hw+13,D[i][1]-7],[D[i][0],D[i][1]-hh+1.5],[D[i][0]+hw-13,D[i][1]-7]],13));put(nQ[i],D[i][0],D[i][1],hw*2,hh*2);
    shp("r"+i,P[i][0],P[i][1],rw/2,rh/2,pill(P[i][0],P[i][1],rw,rh));put(nR[i],P[i][0],P[i][1],rw,rh);}
  shp("r4",main[0],main[1],mw/2,mh/2,pill(main[0],main[1],mw,mh));put(nR[4],main[0],main[1],mw,mh);
  shp("fq",fq[0],fq[1],fq[2],fq[3],hex(fq[0],fq[1],fq[2],fq[3]));put(nFQ,fq[0],fq[1],fq[2]*2,fq[3]*2);
  shp("fb",fb[0],fb[1],fb[2]/2,fb[3]/2,pill(fb[0],fb[1],fb[2],fb[3]));put(nF,fb[0],fb[1],fb[2],fb[3]);
  gSun.setAttribute("transform","translate("+main[0]+" "+(main[1]-mh/2+4)+")");sunIn.setAttribute("transform","scale("+sk+")");
  for(var k in E){var d=pathOf(E[k],14);if(baseEl[k])baseEl[k].setAttribute("d",d);EDGE[k].setAttribute("d",d);len[k]=EDGE[k].getTotalLength();if(k[0]!=="f"){EDGE[k].style.strokeDasharray=len[k]+" "+(len[k]+4);}}
  baseF.setAttribute("d",bf);for(k in ar)ARR[k].setAttribute("d",ar[k]);
  if(mode==="wide"){out.style.left=(D[2][0]+92)+"px";}else out.style.left="";
  cancelRun();show(plan().length);}

/* ---------- trạng thái ---------- */
var ans=[null,null,null,null],fable=false,job=-1,seq=["st"],lit=1,run=0,stopTw=null;
function result(){for(var i=0;i<4;i++){if(ans[i]===true)return i;if(ans[i]===null)return -1;}return 4;}
function plan(){var s=["st"],r=result();
  if(ans[0]===null&&!fable)return s;s.push("s");
  for(var i=0;i<4;i++){s.push("d"+i);if(ans[i]===null)return s;if(ans[i]){s.push("y"+i,"r"+i);break;}s.push("n"+i);}
  if(r===4)s.push("r4");if(fable)s.push("f"+r,"fq","fy","fb");return s;}
function isEdge(k){return !!EDGE[k];}
function setEdge(k,v){var e=EDGE[k];if(k[0]==="f"){e.style.opacity=v;}else{e.style.opacity=v>0?1:0;e.style.strokeDashoffset=len[k]*(1-v);ARR[k].classList.toggle("lit",v>=1);}}
var NODE={st:nStart,d0:nQ[0],d1:nQ[1],d2:nQ[2],d3:nQ[3],r0:nR[0],r1:nR[1],r2:nR[2],r3:nR[3],r4:nR[4],fq:nFQ,fb:nF};
function setNode(k,on){if(shape[k])shape[k].classList.toggle("lit",on);NODE[k].classList.toggle("lit",on);if(k==="r4")gSun.classList.toggle("lit",on);}
/* hiện đúng n phần tử đầu của đường đi, tắt phần còn lại */
function show(n){seq=plan();lit=n;var on={};for(var i=0;i<n&&i<seq.length;i++)on[seq[i]]=1;
  for(var e in EDGE)setEdge(e,on[e]?1:0);for(var k in NODE)setNode(k,!!on[k]);chips(n);dim(n);route=null;}
function chips(n){var r=result();for(var i=0;i<4;i++){var idx=seq.indexOf("d"+i),got=idx>=0&&idx<n;
    cY[i].setAttribute("aria-pressed",String(got&&ans[i]===true));cN[i].setAttribute("aria-pressed",String(got&&ans[i]===false));
    var now=(got&&ans[i]===null)||(i===0&&ans[0]===null);shape["d"+i].classList.toggle("now",now);nQ[i].classList.toggle("now",now);cY[i].classList.toggle("now",now);cN[i].classList.toggle("now",now);}
  cF.setAttribute("aria-pressed",String(fable&&seq.indexOf("fq")<n&&fable));cF.classList.toggle("now",!fable&&r>=2);}
function dim(n){var full=result()>=0&&n>=seq.length;root.classList.toggle("has-path",result()>=0);root.classList.toggle("done",full);
  for(var i=0;i<4;i++){var off=ans[i]===false;[nR[i],shape["r"+i]].forEach(function(x){x.classList.toggle("off",off);});}
  var ys=ans.indexOf(true);for(i=0;i<4;i++){var o2=ys>=0&&i>ys;[nQ[i],shape["d"+i],cY[i],cN[i]].forEach(function(x){x.classList.toggle("off",o2);});if(o2)[nR[i],shape["r"+i]].forEach(function(x){x.classList.add("off");});}
  [nR[4],shape.r4,gSun].forEach(function(x){x.classList.toggle("off",ys>=0);});
  var fo=result()>=0&&result()<2;[nFQ,shape.fq,nF,shape.fb,cF].forEach(function(x){x.classList.toggle("off",fo);});}
function cancelRun(){run++;if(stopTw){stopTw();stopTw=null;}puls.style.opacity=0;root.classList.remove("running");}
/* xung sáng đi từ chỗ đang sáng tới cuối đường mới */
function go(){
  cancelRun();var old=seq.slice(0,lit),p=plan(),c=0;while(c<old.length&&c<p.length&&old[c]===p[c])c++;
  if(job>=0&&!keep)c=1;keep=false;c=Math.max(1,c);
  show(c);read();jobs.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===job));});
  if(!CN.moving){show(p.length);read();return;}
  var id=run,i=c;
  if(i<p.length){puls.style.opacity=1;root.classList.toggle("running",result()>=0);}
  (function next(){if(id!==run)return;
    if(i>=p.length){puls.style.opacity=0;root.classList.remove("running");show(p.length);read();return;}
    var k=p[i];
    if(isEdge(k)){var L=len[k],e=EDGE[k];stopTw=CN.tween({dur:.15+L/760,ease:CN.ease.inOut,step:function(v){setEdge(k,v);var q=e.getPointAtLength(L*v);puls.setAttribute("cx",q.x);puls.setAttribute("cy",q.y);},done:function(){i++;next();}});}
    else{lit=i+1;setNode(k,true);chips(i+1);var pause=k[0]==="d"?.34:.1;stopTw=CN.tween({dur:pause,step:function(){},done:function(){i++;next();}});}})();}
var keep=false;
function answer(i,yes){for(var k=0;k<4;k++)ans[k]=k<i?false:k===i?yes:null;fable=false;job=-1;go();say();}
function pickJob(i){job=i;fable=false;var r=JOBS[i].r;for(var k=0;k<4;k++)ans[k]=k<r?false:k===r?true:null;go();say();}
function toFable(){if(result()<2)ans=[false,false,false,true];fable=true;job=-1;go();say();}

/* ---------- phần đọc kết quả ---------- */
function read(){var r=result(),J=JOBS[job],show=function(n,v){n.hidden=!v;};
  root.classList.toggle("is-fable",fable);
  if(r<0){var q=ans.indexOf(null);oJob.textContent=q?"Câu "+(q+1)+" trong 4":"Chọn một việc ở trên, hoặc bấm Có, Không ngay trên từng câu hỏi.";
    oM.textContent=q?Q[q].t:"Việc của bạn hợp với model nào?";oM.classList.add("is-q");show(oE,!q);show(oScale,!q);show(oN,q);if(!q){oE.textContent="Còn phân vân thì chọn Opus\u00a05.6, mức\u00a0Medium.";scale([1]);}
    oN.textContent="Bấm Có hoặc Không ở hình thoi đang sáng.";reset.style.visibility=q?"":"hidden";return;}
  oM.classList.remove("is-q");reset.style.visibility="";show(oN,true);
  if(fable){oJob.textContent="Opus chưa đạt, hoặc dự án rất dài";oM.textContent="Fable 5.2";show(oE,true);show(oScale,false);oE.textContent="Đắt gấp đôi Opus";oN.textContent="Hiện tại thường không giỏi hơn Opus. Chỉ lên khi có lý do cụ thể.";return;}
  var o=R[r];oJob.textContent=J?J.f:"Theo câu trả lời của bạn";oM.textContent=o.m;show(oE,true);show(oScale,true);oE.textContent="Mức "+o.e;scale(o.on);
  oN.textContent=J?J.n:o.n;}
function scale(on){[].forEach.call(oScale.children,function(c,i){c.classList.toggle("on",on.indexOf(i)>=0);});}
function say(){var r=result();live.textContent=fable?"Fable 5.2, đắt gấp đôi Opus. "+oN.textContent:r>=0?(job>=0?JOBS[job].f+": ":"Kết quả: ")+R[r].m+", mức "+R[r].e+". "+(job>=0?JOBS[job].n:R[r].n):"Câu tiếp theo: "+Q[ans.indexOf(null)].t;}

/* ---------- ánh sáng chạy lại dọc đường đã chọn ---------- */
var route=null,tt=0;
function mkRoute(){var a=[],T=0;seq.slice(0,lit).forEach(function(k){if(isEdge(k)){a.push({e:EDGE[k],l:len[k],s:T});T+=len[k];}});route={a:a,T:T};tt=0;}
var lp=CN.loop(function(dt){
  if(!root.classList.contains("done")){glint.style.opacity=0;route=null;return;}
  if(!route)mkRoute();tt+=dt;var cyc=route.T/420+1.5,t=tt%cyc,d=t*420;
  if(tt<.9||d>=route.T){glint.style.opacity=0;return;}
  for(var i=route.a.length-1;i>=0;i--)if(d>=route.a[i].s){var p=route.a[i].e.getPointAtLength(d-route.a[i].s);glint.setAttribute("cx",p.x);glint.setAttribute("cy",p.y);glint.style.opacity=1;break;}});
read();
return {start:function(){root.classList.remove("rest");lp.start();},stop:function(){root.classList.add("rest");lp.stop();glint.style.opacity=0;},
  still:function(){cancelRun();glint.style.opacity=0;if(mode)show(plan().length);},resize:layout};
});
