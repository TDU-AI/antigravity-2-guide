/* Cảnh "flow": gặp việc nào thì chọn model và lệnh gì. Chọn gói, bấm một việc có sẵn, hoặc tự trả lời Có / Không ngay trên từng câu hỏi.
   Kết quả hiện thành một ô chat đã điền sẵn, đúng như thứ người đọc sẽ gõ. */
CN.module("flow",function(root){
"use strict";
var el=CN.el,sv=CN.svg,clamp=CN.clamp;
var Q=[
  {l:["Yêu cầu","còn mơ hồ?"],t:"Yêu cầu còn mơ hồ?"},
  {l:["Việc rộng, chia","được thành nhiều","phần riêng?"],t:"Việc rộng, chia được thành nhiều phần riêng?"},
  {l:["Việc hẹp mà rất","khó, đã thử","vẫn sai?"],t:"Việc hẹp mà rất khó, đã thử vẫn sai?"},
  {l:["Việc dài, muốn","nó tự làm","tới cùng?"],t:"Việc dài, muốn nó tự làm tới cùng?"}];
var FQ="Dự án lớn, kéo dài nhiều ngày?";
var LV=["Low","Medium","High","Extra"];
/* nhãn gói: all = mọi gói, paid = trả phí, open = tài liệu của lệnh không nêu gói nào bị loại trừ */
var TAG={all:"Mọi gói",paid:"Trả phí",open:"Không ghi rõ gói"};
/* Mỗi kết quả, theo gói: t, s = hai dòng chữ trên viên; g = nhãn gói; i = hình; c = lệnh để gõ; m, e, lv = model, mức, vạch mức; n = lời dặn.
   0..3: trả lời Có ở câu 1..4, 4: không câu nào, 5: dự án nhiều ngày */
var ASK={t:"/plan /grill-me",s:"giữ model đang dùng",g:"all",i:"plan",c:"/plan /grill-me",m:"Model đang dùng",e:"giữ nguyên",lv:-1,n:"Nó hỏi bạn từng câu rồi mới lập kế hoạch. Bạn bấm Proceed thì nó mới bắt tay làm."};
var SWARM={t:"/swarm",s:"Helium, mức High",g:"all",i:"swarm",c:"/swarm",m:"Gemini Helium",e:"mức High",lv:2,n:"Các agent dùng cùng model với cuộc chat, nên chọn Helium cho đỡ tốn hạn mức. Càng nhiều agent thì hạn mức càng nhanh hết."};
var GOALN="Nó làm tới khi tự thấy đủ yêu cầu, nên bạn vẫn phải xem lại. Google không ghi giới hạn gói cho lệnh này.";
var PLAN={
  free:[ASK,SWARM,
    {t:"Helium",s:"mức Extra, thay /boost",g:"all",i:"l3",c:"",m:"Gemini Helium",e:"mức Extra",lv:3,n:"/boost cần gói trả phí, riêng gói Plus thì Google chưa nói rõ. Thay bằng Helium ở mức Extra để nó nghĩ kỹ hơn."},
    {t:"/goal",s:"Helium, mức High",g:"open",i:"goal",c:"/goal",m:"Gemini Helium",e:"mức High",lv:2,n:GOALN},
    {t:"Helium",s:"High, không cần lệnh",g:"all",i:"l2",c:"",m:"Gemini Helium",e:"mức High",lv:2,n:"Đây là model và mức mặc định của gói Free và Plus. Cứ để nguyên."},
    {t:"Chia nhỏ",s:"mỗi phần một /goal",g:"open",i:"goal",c:"/goal",m:"Gemini Helium",e:"mức High",lv:2,n:"/teamwork cần gói trả phí, riêng gói Plus thì Google chưa nói rõ. Bạn chia dự án ra, mỗi phần chạy một /goal."}],
  pro:[ASK,SWARM,
    {t:"/boost",s:"Neon High hoặc Carbon",g:"paid",i:"boost",c:"/boost",m:"Gemini Neon",e:"mức High, hoặc Carbon",lv:2,n:"Google thiết kế lệnh này cho việc kỹ thuật khó. Nhớ đưa kèm cách kiểm tra kết quả."},
    {t:"/goal",s:"Orchestrator",g:"open",i:"goal",c:"/goal",m:"Orchestrator",e:"Neon và Helium",lv:-1,n:GOALN},
    {t:"Orchestrator",s:"không cần lệnh",g:"paid",i:"orch",c:"",m:"Orchestrator",e:"Neon và Helium",lv:-1,n:"Một model lập kế hoạch, một model làm nhanh. Hợp với phần lớn việc nhiều bước."},
    {t:"/teamwork",s:"Neon High, Carbon High",g:"paid",i:"team",c:"/teamwork",m:"Gemini Neon",e:"mức High, hoặc Carbon High",lv:2,n:"Nó hỏi kỹ lúc đầu, bạn duyệt một lần, rồi cả đội tự đi qua từng cột mốc."}]};
/* p: câu mẫu gõ vào ô chat; n: lời dặn riêng, theo gói, nếu khác lời dặn chung */
var JOBS=[
  {s:"Sửa câu chữ, tóm tắt",r:4,p:"Viết lại email này cho gọn và lịch sự hơn.",n:{free:"Việc nhỏ thì Helium là đủ.",pro:"Việc nhỏ thế này thì bấm tên model, đổi sang Helium cho gọn và đỡ tốn hạn mức. Orchestrator để dành cho việc nhiều bước."}},
  {s:"Soạn đề cương mới",r:0,p:"Soạn đề cương một học phần mới cho sinh viên năm nhất."},
  {s:"Soát từng chương giáo trình",r:1,p:"Soát 6 chương giáo trình, chia cho 3 agent, ghi lỗi vào một bảng."},
  {s:"Bài toán rất khó",r:2,p:"Tìm chỗ sai trong lời giải này, thử lại từng bước bằng số cụ thể."},
  {s:"Tổng hợp 30 phiếu khảo sát",r:3,p:"Tóm tắt đủ 30 phiếu khảo sát, mỗi con số ghi rõ lấy từ file nào."},
  {s:"Bộ học liệu làm nhiều ngày",r:5,p:"Dựng bộ học liệu cho cả môn học: bài giảng, bài tập, đáp án."}];
var SAMPLE=[1,2,3,4,0,5].map(function(j){return JOBS[j].p;}),FIRSTPART="Soạn bài giảng chương 1 của bộ học liệu. Xong khi đủ mục trong đề cương.";
var tier="free";

/* ---------- hình nhỏ cho từng cách làm ---------- */
function meter(lv){return el("span",{"class":"fl-meter","aria-hidden":"true"},LV.map(function(_,i){return el("i",{"class":i<=lv?"on":"",style:{"--i":i}});}));}
var ICO={plan:"M9 5.500H7.500a2 2 0 0 0-2 2V24a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2V7.500a2 2 0 0 0-2-2H21M10.500 3.500h9v4.500h-9zM12.200 14a2.900 2.900 0 1 1 4.200 2.500c-1 .500-1.400 1-1.400 2M15 21.800v.100",
  swarm:"M15 2.800l5 2.900v5.700l-5 2.900-5-2.900V5.700zM9.500 14.300l5 2.900v5.700l-5 2.900-5-2.900v-5.700zM20.500 14.300l5 2.900v5.700l-5 2.900-5-2.900v-5.700z",
  boost:"M11 2.800h8v5h-8zM9.500 7.800h11L15 27.500zM11 13l8.300-2.300M12.500 18.200l5.200-1.600M13.900 22.800l2.300-.700",
  goal:"M9 27.200V3.500M9 4.500h14.500l-3.800 5 3.800 5H9M4.500 27.200h9",
  team:"M7.500 26H20a5 5 0 0 0 0-10h-2.500M12.500 16H10a5 5 0 0 1 0-10h9M5 23.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM15 13.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM20 10V1.800l6.500 2.700L20 7.200",
  orch:"M10.500 4.500a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11zM21 18a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM18 6.500c3.800.300 5.500 2.700 5.300 6.500M14.500 24.500c-3.200-.200-5-2-5.200-4.500M21.300 11.200l2 2 2-2M7.400 21.800l1.900-2 2 2"};
function ico(k){if(k[0]==="l")return meter(+k[1]);return sv("svg",{"class":"fl-ico k-"+k,viewBox:"0 0 30 30","aria-hidden":"true"},sv("path",{d:ICO[k]}));}

/* ---------- HTML ---------- */
var bF=el("button",{type:"button","aria-pressed":"true",text:"Free, Plus",onclick:function(){setTier("free");}}),bP=el("button",{type:"button","aria-pressed":"false",text:"Pro trả phí, Ultra",onclick:function(){setTier("pro");}});
var sw=el("div",{"class":"fl-plan",role:"group","aria-label":"Gói của bạn"},el("span",{"class":"fl-pl","aria-hidden":"true",text:"Gói của bạn"}),el("div",{"class":"fl-sw"},bF,bP));
var jobs=JOBS.map(function(j,i){return el("button",{type:"button","aria-pressed":"false",text:j.s,onclick:function(){pickJob(i);}});});
var bar=el("div",{"class":"seg fl-jobs",role:"group","aria-label":"Chọn một việc có sẵn"},jobs);
var svg=sv("svg",{"class":"fl-svg","aria-hidden":"true"});
var chart=el("div",{"class":"fl-chart"},svg);
var nStart=el("div",{"class":"fl-n fl-start",text:"Việc của bạn"});chart.append(nStart);
var reset=el("button",{type:"button","class":"fl-reset",text:"Làm lại",onclick:function(){job=-1;ans=[null,null,null,null];far=false;go();live.textContent="Đã xóa câu trả lời.";cY[0].focus({preventScroll:true});}});chart.append(reset);
var nQ=[],nR=[],cY=[],cN=[];
function chip(txt,i,yes){return el("button",{type:"button","class":"fl-chip","aria-pressed":"false",onclick:function(){answer(i,yes);}},el("span",{text:txt}));}
function res(i){return el("div",{"class":"fl-n fl-r k"+i+(i===4?" is-main":i===5?" is-f":"")});}
Q.forEach(function(q,i){
  var t=el("p",{id:"fl-q"+i,"class":"fl-qt"});q.l.forEach(function(s,k){if(k)t.append(el("br"));t.append(s+(k<q.l.length-1?" ":""));});
  cY[i]=chip("Có",i,true);cN[i]=chip("Không",i,false);
  nQ[i]=el("div",{"class":"fl-n fl-q"},t);
  chart.append(nQ[i],el("div",{role:"group","aria-labelledby":"fl-q"+i,"class":"fl-ans"},cY[i],cN[i]),nR[i]=res(i));});
chart.append(nR[4]=res(4));
var nFQ=el("div",{"class":"fl-n fl-fq"},el("p",{id:"fl-fq",text:FQ})),cF=el("button",{type:"button","class":"fl-chip is-f","aria-pressed":"false","aria-describedby":"fl-fq",onclick:function(){toFar();}},el("span",{text:"Có"}));
nR[5]=res(5);chart.append(nFQ,cF,nR[5]);
/* ô chat đã điền sẵn */
var oJob=el("p",{"class":"fl-job"}),oAsk=el("p",{"class":"fl-ask"}),
  oCmd=el("b",{"class":"fl-cmd"}),oOn=el("span"),oOff=el("span",{"class":"fl-gh"}),caret=el("i",{"class":"fl-caret","aria-hidden":"true"}),oTxt=el("span",{"class":"fl-txt"},oOn,caret,oOff),
  oM=el("b"),oE=el("span"),oMt=el("span",{"class":"fl-mt","aria-hidden":"true"}),
  oBox=el("div",{"class":"fl-box"},el("div",{"class":"fl-type"},oCmd,oTxt),el("div",{"class":"fl-mod"},oMt,el("span",{"class":"fl-mn"},oM," ",oE),el("span",{"class":"fl-send","aria-hidden":"true"},sv("svg",{viewBox:"0 0 20 20"},sv("path",{d:"M10 16V4.500M5 9.500l5-5 5 5"}))))),
  oWait=el("div",{"class":"fl-wait",text:"Trả lời xong thì câu để gõ hiện ở đây."}),
  oTag=el("span",{"class":"fl-tag"}),oN=el("span"),oTip=el("p",{"class":"fl-tip"},oTag,oN);
var out=el("div",{"class":"fl-col"},el("div",{"class":"fl-out"},oJob,oAsk,oWait,oBox,oTip)),live=el("p",{"class":"sr","aria-live":"polite"});
/* bảng để in: đủ cả hai loại gói */
var ROW=[[Q[0].t,0],[Q[1].t,1],[Q[2].t,2],[Q[3].t,3],["Không rơi vào câu nào ở trên",4],[FQ,5]];
function tagOf(o){return o===SWARM?"Mọi gói, bản xem trước":TAG[o.g];}
function cell(o){var k=o===ASK?"giữ model đang dùng":o.m+(o.e?" ("+o.e+")":"");return el("td",{text:(o.c||"Không cần lệnh")+". "+(o===ASK?"G"+k.slice(1):k)+". "+(o.t==="Chia nhỏ"?"Chia dự án ra, mỗi phần một /goal. ":"")+(o.g==="open"?"Google không ghi giới hạn gói":tagOf(o))+"."});}
var tb=el("table",{"class":"t inonly"},el("thead",{},el("tr",{},["Câu hỏi, trả lời Có","Gói Free, Plus","Gói Pro trả phí, Ultra"].map(function(s){return el("th",{scope:"col",text:s});}))),
  el("tbody",{},ROW.map(function(r){return el("tr",{},el("th",{scope:"row",text:r[0]}),cell(PLAN.free[r[1]]),cell(PLAN.pro[r[1]]));})));
root.append(sw,bar,el("div",{"class":"fl-body"},out,chart),live,tb);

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
var EDGE={},baseEl={},shape={},KE=["s","n0","n1","n2","n3","y0","y1","y2","y3"];
KE.forEach(function(k){gBase.append(baseEl[k]=sv("path",{"class":"fl-e"}));});
KE.concat("f3","fy").forEach(function(k){gLit.append(EDGE[k]=sv("path",{"class":"fl-l"+(k[0]==="f"?" is-f":"")}));});
var baseF=sv("path",{"class":"fl-e is-f"}),arrowF=sv("path",{"class":"fl-ar is-f"}),gArr=sv("g",{"class":"fl-arrs"}),ARR={};gBase.append(baseF);gArr.append(arrowF);svg.insertBefore(gArr,gShape);
KE.forEach(function(k){gArr.append(ARR[k]=sv("path",{"class":"fl-ar"}));});
function mk(k,cls){var g=sv("g",{"class":"fl-s "+cls},sv("ellipse",{"class":"h"}),sv("path",{"class":"u"}),sv("path",{"class":"f"}),sv("path",{"class":"t"}));gShape.append(g);return shape[k]=g;}
mk("st","is-start");for(var i=0;i<4;i++){mk("d"+i,"is-d");mk("r"+i,"is-r k"+i);}mk("r4","is-r is-main");mk("fq","is-fq");mk("r5","is-r is-f");
/* tám tia lấy đúng nét trong logo, mặt trời mọc lên từ sau lựa chọn mặc định */
var LG=window.TDU_LOGO,sunIn=sv("g",{"class":"fl-sunin"});
function thin(p,tol){/* rút gọn điểm (Douglas-Peucker) để bỏ răng cưa do tách nét từ ảnh */
  function dp(a){if(a.length<3)return a;var A=a[0],B=a[a.length-1],L=Math.hypot(B[0]-A[0],B[1]-A[1])||1,m=0,at=0;for(var i=1;i<a.length-1;i++){var d=Math.abs((B[0]-A[0])*(A[1]-a[i][1])-(A[0]-a[i][0])*(B[1]-A[1]))/L;if(d>m){m=d;at=i;}}
    return m<=tol?[A,B]:dp(a.slice(0,at+1)).slice(0,-1).concat(dp(a.slice(at)));}
  var fr=0,fd=0;p.forEach(function(a,i){var d=Math.hypot(a[0]-p[0][0],a[1]-p[0][1]);if(d>fd){fd=d;fr=i;}});
  return dp(p.slice(0,fr+1)).slice(0,-1).concat(dp(p.slice(fr).concat([p[0]])).slice(0,-1));}
gSun.append(sv("circle",{r:175,fill:"url(#fl-dawn)","class":"fl-dawn",cy:0}),sunIn,sv("clipPath",{id:"fl-hz"},sv("rect",{x:-60,y:-90,width:120,height:87})),sv("g",{"clip-path":"url(#fl-hz)"},sv("circle",{r:40,"class":"fl-disc"})));
if(LG){LG.ray.forEach(function(r,k){sunIn.append(sv("path",{d:round(thin(r.p,2.2),6),"class":"fl-ray",style:"--k:"+Math.abs(k-3.5)}));});}

/* ---------- chữ trên các viên, đổi theo gói ---------- */
function pillText(anim){for(var i=0;i<6;i++){var o=PLAN[tier][i],n=nR[i],sig=o.t+o.s;if(n.dataset.s===sig)continue;n.dataset.s=sig;
  n.replaceChildren(ico(o.i),el("div",{"class":"fl-rt"},el("b",{text:o.t}),el("span",{text:o.s})),el("em",{"class":"fl-tag g-"+o.g,text:TAG[o.g]}));
  if(anim&&CN.moving){[].forEach.call(n.children,function(c,j){c.animate([{opacity:0,translate:"0 10px"},{opacity:1,translate:"0 0"}],{duration:420,delay:i*45+j*30,easing:"cubic-bezier(.2,.75,.2,1)",fill:"backwards"});});
    shape["r"+i].children[0].animate([{opacity:1},{opacity:0}],{duration:900,delay:i*45});}}}
function setTier(v){if(v===tier)return;tier=v;root.classList.toggle("is-pro",v==="pro");bF.setAttribute("aria-pressed",String(v==="free"));bP.setAttribute("aria-pressed",String(v==="pro"));pillText(true);read();type();say("Gói "+(v==="free"?"Free, Plus":"Pro trả phí, Ultra")+". ");}

/* ---------- hình học ---------- */
function pathOf(p,r){var d="M"+p[0][0]+" "+p[0][1];for(var i=1;i<p.length;i++){var a=p[i-1],b=p[i],c=p[i+1];if(!c){d+="L"+b[0]+" "+b[1];break;}
  var l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),q=Math.min(r,l1/2,l2/2);d+="L"+(b[0]+(a[0]-b[0])/l1*q)+" "+(b[1]+(a[1]-b[1])/l1*q)+"Q"+b[0]+" "+b[1]+" "+(b[0]+(c[0]-b[0])/l2*q)+" "+(b[1]+(c[1]-b[1])/l2*q);}return d;}
function round(p,r){var n=p.length,d="";for(var i=0;i<n;i++){var a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),q=Math.min(r,l1/2,l2/2);
  d+=(i?"L":"M")+(b[0]+(a[0]-b[0])/l1*q)+" "+(b[1]+(a[1]-b[1])/l1*q)+"Q"+b[0]+" "+b[1]+" "+(b[0]+(c[0]-b[0])/l2*q)+" "+(b[1]+(c[1]-b[1])/l2*q);}return d+"Z";}
function pill(x,y,w,h){var r=h/2,a=x-w/2,b=x+w/2,t=y-r,u=y+r;return "M"+(a+r)+" "+t+"H"+(b-r)+"A"+r+" "+r+" 0 0 1 "+(b-r)+" "+u+"H"+(a+r)+"A"+r+" "+r+" 0 0 1 "+(a+r)+" "+t+"Z";}
function dia(x,y,w,h){return round([[x,y-h],[x+w,y],[x,y+h],[x-w,y]],13);}
function hex(x,y,w,h){var c=Math.min(38,h*.7);return round([[x-w,y],[x-w+c,y-h],[x+w-c,y-h],[x+w,y],[x+w-c,y+h],[x-w+c,y+h]],11);}
function shp(k,x,y,w,h,d,rim){var c=shape[k].children;c[0].setAttribute("cx",x);c[0].setAttribute("cy",y);c[0].setAttribute("rx",w*1.35);c[0].setAttribute("ry",h*1.75);
  c[1].setAttribute("d",d);c[1].setAttribute("transform","translate(0 6)");c[2].setAttribute("d",d);c[3].setAttribute("d",rim||"");}
function put(n,x,y,w,h){n.style.left=(x-w/2)+"px";n.style.top=(y-h/2)+"px";n.style.width=w+"px";n.style.height=h+"px";}
function at(n,x,y){n.style.left=x+"px";n.style.top=y+"px";}
function head(x,y,dir){var s=5.5;return dir==="d"?"M"+(x-s)+" "+(y-s-2)+"L"+x+" "+(y-2)+"L"+(x+s)+" "+(y-s-2):dir==="r"?"M"+(x-s-2)+" "+(y-s)+"L"+(x-2)+" "+y+"L"+(x-s-2)+" "+(y+s):"M"+(x+s+2)+" "+(y-s)+"L"+(x+2)+" "+y+"L"+(x+s+2)+" "+(y+s);}

var mode="",len={},UP=42,TG=15;/* UP: đường mặc định dừng ở đỉnh mặt trời. TG: chừa chỗ cho nhãn gói dưới viên */
function layout(w){
  mode=w>=1060?"wide":w>=900?"side":w>=600?"mid":"slim";
  ["wide","side","mid","slim"].forEach(function(m){root.classList.toggle("is-"+m,mode===m);});
  var i,H,D=[],P=[],E={},ar={},hw,hh,rw,rh,mw,mh,st,main,fq,fb,sk;out.style.left="";
  if(mode==="wide"){
    hw=112;hh=68;rh=80;rw=226;mw=242;mh=106;var mx=w-126,x0=hw+2,dx=(mx-x0)/4,dy=87,y0=133;st=[x0,23,196,44];
    for(i=0;i<4;i++){D[i]=[x0+i*dx,y0+i*dy];P[i]=[D[i][0],D[i][1]+hh+34+rh/2];}
    main=[mx,D[3][1]+208+Math.max(0,228-dx)*1.3];sk=.8;
    var bus=D[3][1]+246;fq=[D[3][0]-58-126,bus,126,42];fb=[fq[0]-fq[2]-74-129,bus,258,rh];H=Math.max(main[1]+mh/2,bus+rh/2)+TG+4;
    E.s=[[x0,45],[x0,D[0][1]-hh]];ar.s=head(x0,D[0][1]-hh,"d");
    for(i=0;i<4;i++){E["y"+i]=[[D[i][0],D[i][1]+hh],[D[i][0],P[i][1]-rh/2]];ar["y"+i]=head(D[i][0],P[i][1]-rh/2,"d");
      var tx=i<3?D[i+1][0]:main[0],ty=i<3?D[i+1][1]-hh:main[1]-mh/2-UP;E["n"+i]=[[D[i][0]+hw,D[i][1]],[tx,D[i][1]],[tx,ty]];ar["n"+i]=head(tx,ty,"d");
      at(cY[i],D[i][0],D[i][1]+hh);at(cN[i],D[i][0]+hw,D[i][1]);}
    E.f3=[[P[3][0],P[3][1]+rh/2+TG],[P[3][0],bus],[fq[0]+fq[2],bus]];E.fy=[[fq[0]-fq[2],bus],[fb[0]+fb[2]/2,bus]];
    arrowF.setAttribute("d",head(fq[0]+fq[2],bus,"l")+head(fb[0]+fb[2]/2,bus,"l"));at(cF,fq[0]-fq[2],bus);out.style.left=(D[2][0]+100)+"px";
  }else if(mode!=="slim"){
    hw=122;hh=70;rh=80;rw=232;mw=250;mh=106;var X=hw+6,sy=170,rx=mode==="side"?X+hw+46+rw/2:Math.round(clamp(w-150,412,590));st=[X,25,196,46];
    for(i=0;i<4;i++){D[i]=[X,140+i*sy];P[i]=[rx,D[i][1]];}
    main=[X,D[3][1]+hh+30+122+mh/2];sk=.85;fq=[rx,D[3][1]+158,120,42];fb=[rx,fq[1]+42+38+rh/2,252,rh];H=Math.max(fb[1]+rh/2,main[1]+mh/2)+TG+4;
    E.s=[[X,48],[X,D[0][1]-hh]];ar.s=head(X,D[0][1]-hh,"d");
    for(i=0;i<4;i++){E["y"+i]=[[X+hw,D[i][1]],[rx-rw/2,D[i][1]]];ar["y"+i]=head(rx-rw/2,D[i][1],"r");var t2=i<3?D[i+1][1]-hh:main[1]-mh/2-UP;E["n"+i]=[[X,D[i][1]+hh],[X,t2]];ar["n"+i]=head(X,t2,"d");
      at(cY[i],X+hw,D[i][1]);at(cN[i],X,D[i][1]+hh);}
    E.f3=[[rx,P[3][1]+rh/2+TG],[rx,fq[1]-fq[3]]];E.fy=[[rx,fq[1]+fq[3]],[rx,fb[1]-rh/2]];
    arrowF.setAttribute("d",head(rx,fq[1]-fq[3],"d")+head(rx,fb[1]-rh/2,"d"));at(cF,rx,fq[1]+fq[3]);if(mode==="side")out.style.left=(rx+rw/2+44)+"px";
  }else{
    hw=Math.min(112,w*.325);hh=64;rh=66;mh=94;var xs=hw+2,ss=176;st=[xs,23,176,44];rw=Math.min(196,w-xs-42);var px=w-1-rw/2;
    for(i=0;i<4;i++){D[i]=[xs,130+i*ss];P[i]=[px,D[i][1]+42+rh/2];}
    sk=.8;mw=2*xs-2;main=[xs,D[3][1]+hh+28+114+mh/2];
    fq=[w/2,main[1]+mh/2+TG+36+40,Math.min(150,w/2-2),40];fb=[w/2,fq[1]+40+38+rh/2,Math.min(250,w-8),rh];H=fb[1]+rh/2+TG+4;
    E.s=[[xs,46],[xs,D[0][1]-hh]];ar.s=head(xs,D[0][1]-hh,"d");var ex=xs+hw+46;
    for(i=0;i<4;i++){E["y"+i]=[[xs+hw,D[i][1]],[ex,D[i][1]],[ex,P[i][1]-rh/2]];ar["y"+i]=head(ex,P[i][1]-rh/2,"d");var t3=i<3?D[i+1][1]-hh:main[1]-mh/2-UP;E["n"+i]=[[xs,D[i][1]+hh],[xs,t3]];ar["n"+i]=head(xs,t3,"d");
      at(cY[i],xs+hw,D[i][1]);at(cN[i],xs,D[i][1]+hh);}
    var dv=Math.min(px,fq[0]+fq[2]-40);E.f3=[[dv,P[3][1]+rh/2+TG],[dv,fq[1]-fq[3]]];E.fy=[[w/2,fq[1]+40],[w/2,fb[1]-rh/2]];
    arrowF.setAttribute("d",head(dv,fq[1]-fq[3],"d")+head(w/2,fb[1]-rh/2,"d"));at(cF,w/2,fq[1]+40);
  }
  H=Math.ceil(H);svg.setAttribute("viewBox","0 0 "+w+" "+H);svg.setAttribute("width",w);svg.setAttribute("height",H);chart.style.height=H+"px";
  shp("st",st[0],st[1],st[2]/2,st[3]/2,pill(st[0],st[1],st[2],st[3]));put(nStart,st[0],st[1],st[2],st[3]);at(reset,st[0]+st[2]/2+14,st[1]);
  for(i=0;i<4;i++){shp("d"+i,D[i][0],D[i][1],hw,hh,dia(D[i][0],D[i][1],hw,hh),pathOf([[D[i][0]-hw+13,D[i][1]-7],[D[i][0],D[i][1]-hh+1.5],[D[i][0]+hw-13,D[i][1]-7]],13));put(nQ[i],D[i][0],D[i][1],hw*2,hh*2);
    shp("r"+i,P[i][0],P[i][1],rw/2,rh/2,pill(P[i][0],P[i][1],rw,rh));put(nR[i],P[i][0],P[i][1],rw,rh);}
  shp("r4",main[0],main[1],mw/2,mh/2,pill(main[0],main[1],mw,mh));put(nR[4],main[0],main[1],mw,mh);
  shp("fq",fq[0],fq[1],fq[2],fq[3],hex(fq[0],fq[1],fq[2],fq[3]));put(nFQ,fq[0],fq[1],fq[2]*2,fq[3]*2);
  shp("r5",fb[0],fb[1],fb[2]/2,fb[3]/2,pill(fb[0],fb[1],fb[2],fb[3]));put(nR[5],fb[0],fb[1],fb[2],fb[3]);
  gSun.setAttribute("transform","translate("+main[0]+" "+(main[1]-mh/2+4)+")");sunIn.setAttribute("transform","scale("+sk+")");
  for(var k in E){var d=pathOf(E[k],14);if(baseEl[k])baseEl[k].setAttribute("d",d);EDGE[k].setAttribute("d",d);len[k]=EDGE[k].getTotalLength();if(k[0]!=="f"){EDGE[k].style.strokeDasharray=len[k]+" "+(len[k]+4);}}
  baseF.setAttribute("d",pathOf(E.f3,14)+pathOf(E.fy,0));for(k in ar)ARR[k].setAttribute("d",ar[k]);
  cancelRun();show(plan().length);}

/* ---------- trạng thái ---------- */
var ans=[null,null,null,null],far=false,job=-1,seq=["st"],lit=1,run=0,stopTw=null;
function result(){for(var i=0;i<4;i++){if(ans[i]===true)return i;if(ans[i]===null)return -1;}return 4;}
function pick(){var r=result();return far?5:r<0?4:r;} // viên đang được khuyên; chưa trả lời thì là lựa chọn mặc định
function plan(){var s=["st"],r=result();
  if(ans[0]===null)return s;s.push("s");
  for(var i=0;i<4;i++){s.push("d"+i);if(ans[i]===null)return s;if(ans[i]){s.push("y"+i,"r"+i);break;}s.push("n"+i);}
  if(r===4)s.push("r4");if(far)s.push("f3","fq","fy","r5");return s;}
function isEdge(k){return !!EDGE[k];}
function setEdge(k,v){var e=EDGE[k];if(k[0]==="f"){e.style.opacity=v;}else{e.style.opacity=v>0?1:0;e.style.strokeDashoffset=len[k]*(1-v);ARR[k].classList.toggle("lit",v>=1);}}
var NODE={st:nStart,fq:nFQ};for(i=0;i<4;i++)NODE["d"+i]=nQ[i];for(i=0;i<6;i++)NODE["r"+i]=nR[i];
function setNode(k,on){shape[k].classList.toggle("lit",on);NODE[k].classList.toggle("lit",on);if(k==="r4")gSun.classList.toggle("lit",on);}
/* hiện đúng n phần tử đầu của đường đi, tắt phần còn lại */
function show(n){seq=plan();lit=n;var on={};for(var i=0;i<n&&i<seq.length;i++)on[seq[i]]=1;
  for(var e in EDGE)setEdge(e,on[e]?1:0);for(var k in NODE)setNode(k,!!on[k]);chips(n);dim(n);route=null;}
function chips(n){var r=result();for(var i=0;i<4;i++){var idx=seq.indexOf("d"+i),got=idx>=0&&idx<n;
    cY[i].setAttribute("aria-pressed",String(got&&ans[i]===true));cN[i].setAttribute("aria-pressed",String(got&&ans[i]===false));
    var now=(got&&ans[i]===null)||(i===0&&ans[0]===null);[shape["d"+i],nQ[i],cY[i],cN[i]].forEach(function(x){x.classList.toggle("now",now);});}
  cF.setAttribute("aria-pressed",String(far&&seq.indexOf("fq")<n));cF.classList.toggle("now",!far&&r===3);}
function dim(n){var full=result()>=0&&n>=seq.length;root.classList.toggle("has-path",result()>=0);root.classList.toggle("done",full);setFar(far&&seq.indexOf("fq")<n);
  for(var i=0;i<4;i++){var off=ans[i]===false;[nR[i],shape["r"+i]].forEach(function(x){x.classList.toggle("off",off);});}
  var ys=ans.indexOf(true);for(i=0;i<4;i++){var o2=ys>=0&&i>ys;[nQ[i],shape["d"+i],cY[i],cN[i]].forEach(function(x){x.classList.toggle("off",o2);});if(o2)[nR[i],shape["r"+i]].forEach(function(x){x.classList.add("off");});}
  [nR[4],shape.r4,gSun].forEach(function(x){x.classList.toggle("off",ys>=0);});
  var fo=result()>=0&&result()!==3;[nFQ,shape.fq,nR[5],shape.r5,cF].forEach(function(x){x.classList.toggle("off",fo);});}
function setFar(v){root.classList.toggle("is-far",v);arrowF.classList.toggle("lit",v);}
function cancelRun(){run++;if(stopTw){stopTw();stopTw=null;}puls.style.opacity=0;root.classList.remove("running");}
/* xung sáng đi từ chỗ đang sáng tới cuối đường mới */
function go(){
  cancelRun();var old=seq.slice(0,lit),p=plan(),c=0;while(c<old.length&&c<p.length&&old[c]===p[c])c++;
  if(job>=0)c=1;c=Math.max(1,c);
  show(c);read();jobs.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===job));});
  if(!CN.moving){show(p.length);type();return;}
  var id=run,i=c;
  if(i<p.length){puls.style.opacity=1;root.classList.toggle("running",result()>=0);}
  (function next(){if(id!==run)return;
    if(i>=p.length){puls.style.opacity=0;root.classList.remove("running");show(p.length);type();return;}
    var k=p[i];
    if(isEdge(k)){var L=len[k],e=EDGE[k];stopTw=CN.tween({dur:.15+L/760,ease:CN.ease.inOut,step:function(v){setEdge(k,v);var q=e.getPointAtLength(L*v);puls.setAttribute("cx",q.x);puls.setAttribute("cy",q.y);},done:function(){i++;next();}});}
    else{lit=i+1;setNode(k,true);chips(i+1);if(k==="fq")setFar(true);stopTw=CN.tween({dur:k[0]==="d"?.34:k==="r3"&&far?.3:.1,step:function(){},done:function(){i++;next();}});}})();}
function answer(i,yes){for(var k=0;k<4;k++)ans[k]=k<i?false:k===i?yes:null;far=false;job=-1;go();say("");}
function setPath(r){for(var k=0;k<4;k++)ans[k]=r===5?k===3:k<r?false:k===r?true:null;far=r===5;}
function pickJob(i){job=i;setPath(JOBS[i].r);go();say("");}
function toFar(){setPath(5);job=-1;go();say("");}

/* ---------- ô chat ---------- */
var full="",stopType=null;
function read(){var r=result(),k=pick(),o=PLAN[tier][k],J=JOBS[job],mid=r<0&&ans[0]!==null;
  if(stopType){stopType();stopType=null;}
  reset.style.visibility=r<0&&!mid?"hidden":"";oAsk.hidden=oWait.hidden=!mid;oBox.hidden=mid;oTag.hidden=mid;root.classList.toggle("is-ask",mid);
  if(mid){var q=ans.indexOf(null);oJob.textContent="Câu "+(q+1)+" trong 4";oAsk.textContent=Q[q].t;oN.textContent="Bấm Có hoặc Không ở hình thoi đang sáng.";return;}
  oJob.textContent=J?J.s+" thì gõ thế này:":r<0?"Bấm một việc ở trên, hoặc bấm Có, Không trên từng câu hỏi. Còn phân vân thì để thế này:":far?"Dự án lớn, nhiều ngày thì gõ thế này:":r===4?"Không câu nào đúng thì cứ gõ thẳng:":"Theo câu trả lời của bạn thì gõ thế này:";
  oCmd.textContent=o.c||"Không cần lệnh";oCmd.classList.toggle("no",!o.c);oTxt.classList.toggle("ph",r<0);
  full=r<0?"Gõ thẳng yêu cầu của bạn vào đây.":o.t==="Chia nhỏ"?FIRSTPART:J?J.p:SAMPLE[k];ink(1);
  oMt.replaceChildren(ico(o.lv>=0?"l"+o.lv:o.m==="Orchestrator"?"orch":"plan"));oMt.hidden=o===ASK;oM.textContent=o.m;oE.textContent=o.e;
  oTag.className="fl-tag g-"+o.g;oTag.textContent=tagOf(o);oN.textContent=J&&J.n?J.n[tier]:o.n;}
function ink(v){var n=Math.round(full.length*v);oOn.textContent=full.slice(0,n);oOff.textContent=full.slice(n);}
/* gõ dần câu mẫu; phần chưa gõ vẫn giữ chỗ nên ô không đổi cỡ */
function type(){if(oBox.hidden)return;if(stopType)stopType();stopType=CN.tween({dur:.25+full.length*.012,ease:function(t){return t;},step:ink,done:function(){stopType=null;}});}
function say(pre){var r=result(),o=PLAN[tier][pick()];live.textContent=pre+(r<0&&ans[0]!==null?"Câu tiếp theo: "+Q[ans.indexOf(null)].t:(job>=0?JOBS[job].s+": ":"Nên chọn: ")+(o.c||"không cần lệnh")+", "+o.m+", "+o.e+". "+oTag.textContent+". "+oN.textContent);}

/* ---------- ánh sáng chạy lại dọc đường đã chọn ---------- */
var route=null,tt=0;
function mkRoute(){var a=[],T=0;seq.slice(0,lit).forEach(function(k){if(isEdge(k)){a.push({e:EDGE[k],l:len[k],s:T});T+=len[k];}});route={a:a,T:T};tt=0;}
var lp=CN.loop(function(dt){
  if(!root.classList.contains("done")){glint.style.opacity=0;route=null;return;}
  if(!route)mkRoute();tt+=dt;var cyc=route.T/420+1.5,t=tt%cyc,d=t*420;
  if(tt<.9||d>=route.T){glint.style.opacity=0;return;}
  for(var i=route.a.length-1;i>=0;i--)if(d>=route.a[i].s){var p=route.a[i].e.getPointAtLength(d-route.a[i].s);glint.setAttribute("cx",p.x);glint.setAttribute("cy",p.y);glint.style.opacity=1;break;}});
pillText(false);read();root.classList.add("rest");
return {start:function(){root.classList.remove("rest");lp.start();},stop:function(){root.classList.add("rest");lp.stop();glint.style.opacity=0;},
  still:function(){cancelRun();glint.style.opacity=0;if(mode)show(plan().length);if(stopType){stopType();stopType=null;}ink(1);},resize:layout};
});
