/* ===== CÔNG TẮC GIAO DIỆN VÀ VÒNG LÀM VIỆC NĂM BƯỚC =====
   Một cửa sổ App vẽ lại. Gạt sang Knowledge Work thì các mảng của lập trình viên mất trọng lượng, bay lên rồi tan; gạt lại thì rơi về chỗ.
   Cùng cửa sổ đó diễn năm bước làm việc, con trỏ tự đi bấm đúng nút.
   Ba bộ máy chạy chung một vòng lặp: lò xo (bố cục), đường bay (mảng code), kịch bản (từng bước). Tắt chuyển động thì cả ba nhảy thẳng tới cuối. */
CN.module("giao-dien",function(root){
"use strict";
var E=CN.el,S=CN.svg,clamp=CN.clamp,lerp=CN.lerp,R=CN.rng(2026);
function sm(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}

/* ---------- lời ---------- */
var ASK="Đọc các file trong thư mục này, soạn đề cương học phần Kinh tế vi mô. Viết ra artifact, đừng sửa file gốc.",
  FIX="Sửa theo góp ý của tôi",CMT="Chuyển kiểm tra giữa kỳ sang tuần 8.",FOLDER="HP Kinh tế vi mô";
var STEPS=[
 {n:"Nhờ",s:"Mở thư mục chứa bản sao tài liệu, rồi nhờ bằng câu chữ bình thường.",
  c:["New Project","Add Folder, chọn thư mục","Create","Gõ yêu cầu, nhấn Enter"],
  t:["Mở thư mục chứa bản sao tài liệu rồi gõ yêu cầu","Menu dự án dưới ô chat > New Project > Add Folder > Create. Gõ yêu cầu, nhấn Enter"]},
 {n:"Xem bản nháp",s:"Bản nháp mở ở khung bên cạnh cuộc chat. File gốc của bạn vẫn nguyên.",
  c:["Khung Overview hiện ra khi đã có bản nháp. Vào mục Artifacts, bấm tên bản nháp"],
  t:["Đọc bản nháp ở khung bên cạnh cuộc chat","Overview > Artifacts > tên bản nháp"]},
 {n:"Góp ý",s:"Đánh dấu thẳng vào chỗ cần sửa. Góp ý mấy chỗ cũng được, xong hết rồi mới nhắn.",
  c:["Bôi đen","Comment","Gõ góp ý, bấm Add Comment","Nhắn “"+FIX+"”"],
  t:["Đánh dấu chỗ cần sửa, viết góp ý, rồi nhắn nó sửa","Bôi đen > Comment > gõ góp ý > Add Comment. Nhắn “"+FIX+"”"]},
 {n:"Duyệt",s:"Đọc lại bản mới, nhất là con số và ngày tháng. Chưa ưng thì quay lại bước 3.",
  c:["Xem chỗ vừa sửa có đúng ý bạn không"],
  t:["Đọc lại bản mới. Chưa ưng thì góp ý tiếp như bước 3","Khung bản nháp bên cạnh cuộc chat"]},
 {n:"Xuất",s:"Ưng rồi thì lấy file ra để in hoặc gửi đi.",
  c:["⋮ (More actions) ở góc phải bản nháp","Export as PDF","Save as PDF trong hộp in"],
  t:["Lấy file PDF ra để in hoặc gửi","⋮ (More actions) ở góc phải bản nháp > Export as PDF > Save as PDF"]}];

/* ---------- hình nhỏ ---------- */
var IC={doc:"M5 2.500h6.500L15.500 6.500v11h-10.500zM11.500 2.500v4h4M7.500 10.500h5.500M7.500 13.500h4",art:"M3 3.500h14v13h-14zM6 7.500h8M6 10.500h8M6 13.500h4.500",link:"M8.500 11.500a3.200 3.200 0 0 0 4.700.2l2.300-2.300a3.300 3.300 0 0 0-4.700-4.700l-1 1M11.500 8.500a3.200 3.200 0 0 0-4.700-.2l-2.300 2.300a3.300 3.300 0 0 0 4.700 4.700l1-1",
  up:"M10 13.500v-10M6 7l4-4 4 4M3.500 13v3.500h13V13",task:"M10 2.800a7.200 7.200 0 1 0 0 14.400 7.200 7.200 0 0 0 0-14.400zM10 6v4.300l2.800 1.700",dir:"M2.500 5v11h15V6.800H9.800L8 4.500H2.500z",git:"M6 3v14M6 12c0-4 8-2 8-6.500M6 4.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM6 18.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM14 5.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z",
  term:"M3 4h14v12H3zM6 8l2.500 2L6 12M10.500 12.500H14",diff:"M10 3v7M6.500 6.500h7M6.500 15h7",code:"M7 5.500L2.500 10 7 14.500M13 5.500l4.500 4.500-4.500 4.500",plus:"M10 4v12M4 10h12",send:"M10 16.500v-13M5 8.500l5-5 5 5",chat:"M3 4h14v10H9l-4 3.200V14H3z",plug:"M7 2.500v4M13 2.500v4M5 6.500h10v3a5 5 0 0 1-10 0zM10 14.500v3",gear:"M10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM10 2.500v2.300M10 15.200v2.300M2.500 10h2.300M15.200 10h2.300M4.700 4.700l1.600 1.600M13.700 13.700l1.600 1.600M4.700 15.300l1.600-1.600M13.700 6.300l1.600-1.600"};
function ic(n){return S("svg",{viewBox:"0 0 20 20","class":"gd-i"},S("path",{d:IC[n]}));}
function sp(t,c){return E("span",{"class":c,text:t});}

/* ---------- lò xo tới hạn: đổi đích lúc nào cũng mượt ---------- */
var springs=[];
function spring(v,w){var s={v:v,t:v,d:0,w:w||9};springs.push(s);return s;}
function relax(dt){var busy=false;springs.forEach(function(s){var x=s.v-s.t;if(Math.abs(x)<.002&&Math.abs(s.d)<.02){s.v=s.t;s.d=0;return;}
  var c=s.d+s.w*x,e=Math.exp(-s.w*dt);s.v=s.t+(x+c*dt)*e;s.d=(s.d-s.w*c*dt)*e;busy=true;});return busy;}
function snap(){springs.forEach(function(s){s.v=s.t;s.d=0;});}

/* ---------- mảng của lập trình viên: mỗi mảng nằm trong một "ổ", ổ khép lại khi mảng bay đi ---------- */
var pieces=[],slots={};
function piece(name,axis,late){var p=E("div",{"class":"gd-p gd-"+name},[].slice.call(arguments,3)),s=E("div",{"class":"gd-slot"},p);
  slots[name]={el:s,inner:p,axis:axis,k:spring(1),h:0,w:0,code:true};pieces.push({n:name,el:p,late:late,rx:(R()-.5)*2,ry:(R()-.5)*2,rz:(R()-.5)*2,sx:(R()-.5)*2,f:R()*6});return s;}
function slot(name,node){var s=E("div",{"class":"gd-slot"},node);node.classList.add("gd-in1");slots[name]={el:s,inner:node,axis:"y",k:spring(0),h:0};return s;}
function code(rows){return E("div",{"class":"gd-code"},rows.map(function(r){return E("div",{"class":r[1]||null,text:r[0]});}));}

/* ---------- thanh tiêu đề ---------- */
var ttl=sp("Soạn đề cương","gd-ttl"),bar=E("div",{"class":"gd-bar"},E("i",{"class":"gd-dot"}),sp("Antigravity","gd-app"),ttl,
  piece("ide","x",.1,ic("code"),sp("Open in IDE")));
/* ---------- thanh bên ---------- */
var sPj=E("div",{"class":"gd-row"},ic("dir"),sp(FOLDER)),sCh=E("div",{"class":"gd-row on"},ic("chat"),sp("Soạn đề cương"));
var side=E("div",{"class":"gd-pane gd-side"},E("div",{"class":"gd-row"},ic("plus"),sp("New Conversation")),E("div",{"class":"gd-row"},ic("task"),sp("Automations")),E("div",{"class":"gd-row"},ic("plug"),sp("Plugins")),
  E("div",{"class":"gd-lab",text:"Projects"}),sPj,sCh,E("div",{"class":"gd-row end"},ic("gear"),sp("Settings")));
/* ---------- cuộc chat ---------- */
var progT=sp(""),card=E("div",{"class":"gd-card"},ic("art"),sp("Đề cương học phần"));
var thread=E("div",{"class":"gd-thread"},
  slot("m1",E("div",{"class":"gd-me"},E("p",{text:ASK}))),
  piece("tool","y",.34,E("div",{"class":"gd-ph"},sp("Worked for 2m"),sp("tool call","r")),code([["read_file   Giáo trình.pdf"],["read_file   Mẫu đề cương.docx"],["write_file  de-cuong.md"]])),
  piece("diff","y",.22,E("div",{"class":"gd-ph"},sp("de-cuong.md"),sp("+18 −4","r")),code([[" 8 - tin_chi: 2","del"],[" 8 + tin_chi: 3","add"],[" 9 + so_tuan: 15","add"]])),
  slot("r1",E("div",{"class":"gd-ai"},E("p",{text:"Bản nháp đã xong. Khung lấy từ Mẫu đề cương, nội dung lấy từ Giáo trình."}))),
  slot("card",E("div",null,card)),
  slot("m2",E("div",{"class":"gd-me"},E("p",{text:FIX}))),
  slot("prog",E("div",{"class":"gd-prog"},E("i"),E("i"),E("i"),progT)),
  slot("r2",E("div",{"class":"gd-ai"},E("p",{text:"Đã chuyển kiểm tra giữa kỳ sang tuần 8 trong bản nháp."}))));
var chat=E("div",{"class":"gd-pane gd-chat"},thread);
/* chữ gõ dần: phần chưa gõ vẫn giữ chỗ nên khung không giật */
function typed(cls,ph){var a=E("span"),b=E("span",{"class":"gd-un"}),h=E("span",{"class":"gd-hint",text:ph||""}),el=E("div",{"class":cls},h,a,b),o={el:el,txt:"",set:function(t,k){o.txt=t;var n=Math.round(t.length*k);a.textContent=t.slice(0,n);b.textContent=t.slice(n);h.style.display=n?"none":"";el.classList.toggle("ty",k>0&&k<1);}};return o;}
var inp=typed("gd-text","Nhập yêu cầu"),pjT=sp("No Project"),pj=E("div",{"class":"gd-chip gd-pj"},ic("dir"),pjT),send=E("div",{"class":"gd-send"},ic("send"));
var pmNew=E("div",{"class":"gd-mi"},ic("plus"),sp("New Project")),pm=E("div",{"class":"gd-pop gd-pm"},E("div",{"class":"gd-mi"},ic("dir"),sp("No Project")),pmNew);
var comp=E("div",{"class":"gd-comp"},inp.el,E("div",{"class":"gd-crow gd-cset"},E("div",{"class":"gd-chip"},sp("Request Review")),E("div",{"class":"gd-chip"},sp("Helium, High"))),E("div",{"class":"gd-crow"},pj,piece("wt","x",.06,sp("Local")),piece("br","x",0,ic("git"),sp("main")),send),pm);
/* ---------- khung của lập trình viên ---------- */
var dev=E("div",{"class":"gd-dev"},E("div",{"class":"gd-gh g1"}),E("div",{"class":"gd-gh g2"}),
  piece("rev","",.46,E("div",{"class":"gd-ph"},ic("diff"),sp("Review"),sp("+18 −4","r")),code([["@@ -12,4 +12,6 @@","at"],["- Tuần 3: Cung và cầu","del"],["+ Tuần 3: Cung, cầu, giá","add"],["+ Tuần 4: Độ co giãn","add"],["  Tuần 5: Người tiêu dùng"],["@@ -31,2 +33,3 @@","at"],["- tai_lieu: 1","del"],["+ tai_lieu: 3","add"]])),
  piece("ter","",.62,E("div",{"class":"gd-ph"},ic("term"),sp("Terminal")),code([["$ git status","cmd"],["On branch main"],["  modified: de-cuong.md"],["$ git diff --stat","cmd"],[" de-cuong.md | 22 ++++--"],["$ git log --oneline -2","cmd"],["a41f9c2 cap nhat muc tieu"],["7be03d1 ban dau"],["$ ▌","cmd"]])));
/* ---------- Overview ---------- */
var flap=E("span",{"class":"gd-flap"},sp("Files","f0"),sp("Folders","f1")),items=[];
function sec(icon,name,item,cls){var it=E("div",{"class":"gd-it"},[].concat(item).map(function(t){return E("div",{"class":"gd-one"},ic(cls==="tree"?"doc":icon),sp(t));})),k="o"+items.length;
  items.push(k);return E("div",{"class":"gd-sec "+(cls||"")},E("div",{"class":"gd-sh"},typeof name==="string"?sp(name):name),slot(k,it));}
var ovTree=sec("dir",flap,["Giáo trình.pdf","Mẫu đề cương.docx","Đề cương 2025.docx"],"tree"),ovDoc=sec("doc","Documents","Giáo trình.pdf"),ovArt=sec("art","Artifacts","Đề cương học phần");
var ov=E("div",{"class":"gd-pane gd-ov"},E("div",{"class":"gd-oh",text:"Overview"}),
  piece("rr","y",.16,ic("diff"),sp("Review"),sp("+18 −4","r")),piece("rt","y",.28,ic("term"),sp("Terminal")),
  E("div",{"class":"gd-secs"},ovTree,ovDoc,ovArt,sec("link","Links","Trang web của khoa"),sec("up","Uploads","Ảnh lịch học.png"),sec("task","Background Tasks","Tìm sách tham khảo")));
/* ---------- bản nháp ---------- */
function bars(a){return E("div",{"class":"gd-bars"},a.map(function(w){return E("i",{style:{width:w+"%"}});}));}
var wk=E("span",{"class":"gd-wk"},sp("tuần 5","w5"),sp("tuần 8","w8")),mark=E("i",{"class":"gd-hl"}),goal=E("span",{"class":"gd-goal"},mark,E("span",{"class":"gd-gt"},"Kiểm tra giữa kỳ: ",wk));
var tick=S("svg",{viewBox:"0 0 20 20","class":"gd-tick"},S("circle",{cx:10,cy:10,r:9}),S("path",{d:"M5.800 10.400l2.900 2.900 5.500-6"}));
var lines=[E("div",{"class":"gd-t1",text:"Đề cương học phần Kinh tế vi mô"}),E("div",{"class":"gd-t2",text:"3 tín chỉ, 15 tuần"}),E("div",{"class":"gd-t3",text:"1. Mục tiêu"}),bars([94,72]),
  E("div",{"class":"gd-t3",text:"2. Đánh giá"}),E("div",{"class":"gd-li",text:"Chuyên cần, thảo luận: cả kỳ"}),E("div",{"class":"gd-li gd-tg"},goal,tick),E("div",{"class":"gd-li",text:"Thi cuối kỳ: sau tuần 15"}),
  E("div",{"class":"gd-t3",text:"3. Nội dung theo tuần"}),bars([88,96,64]),bars([82,91,48])];
var scan=E("div",{"class":"gd-scan"}),more=E("div",{"class":"gd-more"},E("i"),E("i"),E("i")),tab=E("div",{"class":"gd-tab"},ic("art"),sp("Đề cương học phần"));
var bC=E("div",{"class":"gd-pop gd-bc",text:"Comment"}),cTx=typed("gd-ct"),bA=sp("Add Comment","gd-b go"),box=E("div",{"class":"gd-pop gd-box"},cTx.el,E("div",{"class":"gd-btr"},sp("Cancel","gd-b"),bA));
var mPdf=E("div",{"class":"gd-mi"},sp("Export as PDF")),menu=E("div",{"class":"gd-pop gd-menu"},E("div",{"class":"gd-mi"},sp("Copy")),E("div",{"class":"gd-mi"},sp("Export Artifact")),mPdf);
var pSave=E("div",{"class":"gd-f"},sp("Save as PDF")),dlg=E("div",{"class":"gd-pop gd-dlg"},E("div",{"class":"gd-mini"},E("i"),E("i"),E("i"),E("i")),E("div",null,sp("Hộp in của máy","gd-dl"),pSave));
var paper=E("div",{"class":"gd-paper"},lines,scan);
var art=E("div",{"class":"gd-pane gd-art"},E("div",{"class":"gd-ah"},tab,more),paper,bC,box,menu,dlg);
/* ---------- New Project ---------- */
var bF=E("div",{"class":"gd-b wide"},ic("plus"),sp("Add Folder")),bN=sp("Create","gd-b go"),npT=E("div",{"class":"gd-nt",text:"New Project"});
var fold=S("svg",{viewBox:"0 0 210 128","class":"gd-fold"},S("path",{"class":"fb",d:"M18 34a8 8 0 0 1 8-8h52l15 14h92a8 8 0 0 1 8 8v66H18z"}),
  [[44,8,-7],[86,2,1],[128,9,8]].map(function(a,i){return S("g",{"class":"fs f"+i},S("g",{transform:"rotate("+a[2]+" "+(a[0]+22)+" 60)"},S("path",{"class":"sh",d:"M"+a[0]+" "+(a[1]+4)+"a4 4 0 0 1 4-4h28l12 12v62h-44z"}),S("path",{"class":"sl",d:"M"+(a[0]+8)+" "+(a[1]+22)+"h27M"+(a[0]+8)+" "+(a[1]+31)+"h20"})));}),
  S("path",{"class":"ff",d:"M10 58a8 8 0 0 1 8-8h174a8 8 0 0 1 8 8l-6 58a9 9 0 0 1-9 8H25a9 9 0 0 1-9-8z"}),S("text",{x:105,y:94,"text-anchor":"middle",text:FOLDER}));
var nw=E("div",{"class":"gd-pane gd-new"},npT,E("div",{"class":"gd-drop"},fold),E("div",{"class":"gd-btr"},bF,bN));
/* ---------- file PDF bay ra, con trỏ ---------- */
var pdf=E("div",{"class":"gd-pdf"},S("svg",{viewBox:"0 0 96 124"},S("path",{"class":"a",d:"M8 2h56l28 28v86a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6z"}),S("path",{"class":"b",d:"M64 2v22a6 6 0 0 0 6 6h22z"}),S("path",{"class":"c",d:"M16 42h50M16 54h64M16 66h40"}),S("rect",{"class":"d",x:12,y:80,width:72,height:30,rx:6}),S("text",{x:48,y:102,"text-anchor":"middle",text:"PDF"})));
var arrow=E("div",{"class":"gd-cur"},E("i"),S("svg",{viewBox:"0 0 24 30"},S("path",{d:"M3 2l17.500 15.500-8 .9 4.700 8.600-4.200 2.200-4.600-8.700L3 26z"}))),ring=arrow.firstChild;

/* ---------- khung ngoài ---------- */
var body=E("div",{"class":"gd-body"},side,chat,dev,ov,art,nw,comp),win=E("div",{"class":"gd-win"},bar,body,pdf,arrow),stage=E("div",{"class":"gd-stage",role:"img"},win);
var cv=CN.canvas2d(stage,"");cv.c.removeAttribute("role");cv.c.removeAttribute("aria-label");
var sw=E("button",{type:"button","class":"gd-sw",role:"switch","aria-checked":"false","aria-label":"Giao diện Knowledge Work",onclick:function(){touched=true;halt();flip(!kw);}},sp("Software Engineering","a"),E("span",{"class":"gd-trk"},E("i")),sp("Knowledge Work","b"));
var say0=E("p",null,"Đang hiện cả đồ nghề của lập trình viên: ",E("b",{text:"Review, Terminal, Git"})," và từng dòng tool call (mỗi thao tác của trợ lý)."),
  say1=E("p",null,"Đã giấu ",E("b",{text:"Review, Terminal, Git"})," và các dòng tool call. ",E("b",{text:"Files"})," đổi tên thành ",E("b",{text:"Folders"}),". Việc của bạn vẫn còn đủ.");
var live=E("p",{"class":"sr","aria-live":"polite"});
var rail=E("div",{"class":"gd-rail",role:"group","aria-label":"Vòng làm việc năm bước"}),tabs=STEPS.map(function(s,i){var b=E("button",{type:"button",onclick:function(){touched=true;halt();go(i+1);}},E("i",{"class":"gd-ln","aria-hidden":"true"}),sp(i+1,"n"),sp(s.n));rail.append(b);return b;});
var back=E("button",{type:"button","class":"btn",text:"Lùi",onclick:function(){touched=true;halt();go(step-1);}}),
  next=E("button",{type:"button","class":"btn go",text:"Bắt đầu",onclick:function(){touched=true;halt();go(step%5+1);}});
var caps=[E("div",null,E("p",{"class":"gd-s",text:"Làm việc theo một vòng năm bước. Bấm Bắt đầu để xem từng bước ngay trên cửa sổ này."}))].concat(STEPS.map(function(s){
  return E("div",null,E("p",{"class":"gd-s",text:s.s}),E("ol",null,s.c.map(function(t,i){return E("li",null,sp(i+1,"gd-n"),E("span",null,t[0]==="⋮"?[E("b",{text:"⋮"}),t.slice(1)]:t));})));}));
var cap=E("div",{"class":"gd-cap"},caps);
root.append(E("div",{"class":"gd-top"},sw,E("div",{"class":"gd-say"},say0,say1)),stage,E("div",{"class":"gd-ctl"},rail,E("div",{"class":"gd-btns"},back,next)),cap,live,
  E("table",{"class":"t inonly"},E("thead",null,E("tr",null,["Bước","Bạn làm gì","Bấm ở đâu"].map(function(h){return E("th",{scope:"col",text:h});}))),
    E("tbody",null,STEPS.map(function(s,i){return E("tr",null,E("th",{scope:"row",text:(i+1)+". "+s.n}),E("td",{text:s.t[0]}),E("td",{text:s.t[1]}));}))));

/* ---------- bố cục: ô của từng khung theo cảnh và bề rộng ---------- */
var W=0,BH=0,TB=42,mode="",view="se",kw=false,step=0,G={};
var P={};[["side",side],["chat",chat],["ov",ov],["art",art],["nw",nw],["comp",comp]].forEach(function(a){P[a[0]]={el:a[1],x:spring(0),y:spring(0),w:spring(300),h:spring(300),o:spring(0,12)};});
var ghost=spring(0,7),flapK=spring(0,8),pop={};[["pm",pm],["bc",bC],["box",box],["menu",menu],["dlg",dlg],["fold",fold],["cur",arrow],["tick",tick],["spj",sPj],["sch",sCh],["ttl",ttl]].forEach(function(a){pop[a[0]]={el:a[1],k:spring(0,14)};});
var rev=spring(0,8);
function rects(v){var g=10,B=BH-2*g,o={},dock=function(c){return {x:c.x+(c.w-G.c)/2,y:BH-g-G.ch,w:G.c,h:G.ch,o:1};};
  o.side={x:g,y:g,w:154,h:B,o:mode==="L"?1:0};
  if(mode==="P"){var tp=BH-G.chat-3*g+4,cy=BH-G.chat-g;
    o.chat={x:8,y:cy,w:W-16,h:G.chat,o:1};o.ov=v==="se"?{x:8,y:8+G.dev+8,w:W-16,h:tp-G.dev-8,o:1}:{x:8,y:8,w:W-16,h:tp,o:v==="kw"?1:0};
    o.art={x:8,y:v==="art"?8:34,w:W-16,h:tp,o:v==="art"?1:0};o.nw={x:8,y:8,w:W-16,h:BH-G.hh-26,o:0};
    o.comp=v==="home"?{x:8,y:BH-8-G.hh,w:W-16,h:G.hh,o:1}:dock(o.chat);return o;}
  var cx=mode==="L"?174:g,rx=cx+G.c+g,rw=W-g-rx,S2=mode==="S";
  o.chat={x:cx,y:g,w:v==="home"?W-g-cx:v==="kw"||v==="solo"?(S2?G.c:W-2*g-G.ov-cx):G.c,h:B,o:1};
  o.ov=S2?(v==="se"?{x:rx,y:g+G.dev+8,w:rw,h:B-G.dev-8,o:1}:{x:rx,y:g,w:rw,h:B,o:v==="kw"?1:0}):v==="se"?{x:W-g-G.os,y:g,w:G.os,h:B,o:1}:{x:W-g-G.ov+(v==="solo"?50:0),y:g,w:G.ov,h:B,o:v==="kw"?1:0};
  o.art={x:rx+(v==="art"?0:70),y:g,w:rw,h:B,o:v==="art"?1:0};
  var nwW=S2?300:340,cw=S2?W-nwW-56:500,x0=cx+((W-g-cx)-(nwW+24+cw))/2;
  o.nw={x:x0,y:(BH-330)/2,w:nwW,h:330,o:0};
  o.comp=v==="home"?{x:x0+nwW+24,y:(BH-G.hh)/2,w:cw,h:G.hh,o:1}:dock(o.chat);return o;}
function setView(v){view=v;var r=rects(v);for(var k in r){var p=P[k];["x","y","w","h","o"].forEach(function(q){if(k==="nw"&&q==="o")return;p[q].t=r[k][q];});}}
function px(v){return v.toFixed(1)+"px";}
function paint(){
  for(var k in P){var p=P[k],s=p.el.style;s.left=px(p.x.v);s.top=px(p.y.v);s.width=px(p.w.v);s.height=px(p.h.v);
    var o=clamp(p.o.v,0,1);if(o!==p.lo){p.lo=o;s.opacity=o>.995?"":o.toFixed(3);s.visibility=o<.01?"hidden":"";}}
  thread.style.left=px((P.chat.w.v-G.c)/2);
  for(k in slots){var t=slots[k],q=clamp(t.k.v,0,1);if(t.axis==="y")t.el.style.height=px(t.h*q);else if(t.axis==="x")t.el.style.width=px(t.w*q);
    if(!t.code){t.inner.style.opacity=sm(.25,1,q).toFixed(3);t.inner.style.transform=q<1?"translateY("+px((1-q)*10)+")":"";t.inner.style.visibility=q<.02?"hidden":"";}}
  for(k in pop){var u=pop[k],z=clamp(u.k.v,0,1.1);u.el.style.opacity=clamp(z,0,1).toFixed(3);u.el.style.visibility=z<.02?"hidden":"";u.el.style.setProperty("--k",z.toFixed(3));}
  dev.style.setProperty("--g",clamp(ghost.v,0,1).toFixed(3));flap.style.setProperty("--k",clamp(flapK.v,0,1).toFixed(3));wk.style.setProperty("--k",clamp(rev.v,0,1).toFixed(3));}

/* ---------- đo lại theo bề rộng ---------- */
function resize(w){W=w;mode=w>=1100?"L":w>=880?"M":w>=600?"S":"P";root.dataset.m=mode;
  BH=mode==="P"?676:mode==="S"?560:510;
  G=mode==="P"?{c:w-16,ch:118,chat:258,dev:230,hh:170,rev:112,ter:110}:mode==="S"?{c:316,ch:118,dev:290,hh:190,rev:154,ter:128}:{c:mode==="L"?392:364,ch:118,ov:mode==="L"?350:356,os:mode==="L"?240:236,hh:196,rev:234,ter:248};
  stage.style.height=BH+TB+"px";cv.fit(w,BH+TB+170);
  var se=rects("se");thread.style.width=G.c+"px";
  var dx=se.chat.x+G.c+10,dw=mode==="P"?w-16:mode==="S"?w-10-dx:se.ov.x-10-dx,dy=mode==="P"?8:10;if(mode==="P")dx=8;
  Object.assign(dev.style,{left:dx+"px",top:dy+"px",width:dw+"px",height:G.rev+8+G.ter+"px"});
  dev.style.setProperty("--h1",G.rev+"px");dev.style.setProperty("--h2",G.ter+"px");
  ["rr","rt"].forEach(function(n){slots[n].inner.style.width=se.ov.w-24+"px";});
  for(var k in slots){var s=slots[k];s.h=s.inner.offsetHeight+(GAP[k]||0);s.w=s.inner.offsetWidth;}
  aim();setView(view);snap();paint();under();cursor();if(!flying)rest();draw(0);}
var GAP={card:13,tool:9,diff:11,rr:6,rt:9}; // khoảng hở dưới mỗi mảng, khép lại cùng với ổ
/* ổ nào mở, ổ nào khép */
function aim(){var p=mode==="P",v=vis;for(var k in slots){var s=slots[k];if(s.code)s.k.t=kw?0:1;}
  slots.m1.k.t=v.m1&&!(p&&step>3)?1:0;slots.r1.k.t=v.r1&&!(p&&(!kw||step>3))?1:0;if(p&&step===2)slots.m1.k.t=v.r1?0:v.m1;slots.card.k.t=v.r1&&kw&&!(p&&step!==2)?1:0;slots.m2.k.t=v.m2;slots.r2.k.t=v.r2;slots.prog.k.t=v.prog;
  items.forEach(function(n,i){slots[n].k.t=kw||(!i&&(mode==="L"||mode==="M"))?1:0;});flapK.t=kw?1:0;}
var vis={m1:1,r1:1,m2:0,r2:0,prog:0};
function show(o){Object.assign(vis,o);aim();}

/* ---------- không trọng lượng ---------- */
var flying=false,ft=0,shake=0,shv=0,bits=[];
function pose(p,s){p.s=s;p.el.style.transform=s.o<=0?"":"perspective(1100px) translate3d("+px(s.x)+","+px(s.y)+","+px(s.z)+") rotateX("+s.rx.toFixed(2)+"deg) rotateY("+s.ry.toFixed(2)+"deg) rotateZ("+s.rz.toFixed(2)+"deg)";
  p.el.style.opacity=clamp(s.o,0,1).toFixed(3);p.el.style.visibility=s.o<=.005?"hidden":"";p.el.style.setProperty("--z",Math.round(clamp(s.z,0,100)));}
var ZERO={x:0,y:0,z:0,rx:0,ry:0,rz:0,o:1};
function rest(){pieces.forEach(function(p){p.el.classList.remove("fly");p.el.style.transform="";p.el.style.opacity=kw?0:"";p.el.style.visibility=kw?"hidden":"";p.el.style.setProperty("--z",0);p.s=Object.assign({},ZERO,{o:kw?0:1});});win.style.transform="";shake=shv=0;}
function where(el){var a=el.getBoundingClientRect(),b=win.getBoundingClientRect();return {x:a.left-b.left,y:a.top-b.top-shake,w:a.width,h:a.height};}
function launch(){flying=true;ft=0;var wide=mode==="L"||mode==="M";pieces.forEach(function(p){var a=p.s||ZERO,r=slots[p.n];p.from=Object.assign({},a);p.el.classList.add("fly");p.hit=0;p.lift=0;
    if(kw){var b=where(r.el);p.b={x:b.x,y:b.y,w:p.el.offsetWidth,h:p.el.offsetHeight};p.R=b.y+p.b.h*.7+70;p.X=clamp(((b.x+p.b.w/2)/W-.5)*(wide?190:50)+p.sx*(wide?90:30),-b.x-12,W-b.x-p.b.w+12);}
    else{var far=a.o<=.02;if(far)p.from={x:(p.X||0)*.5,y:-(p.R||380),z:60,rx:p.rx*24,ry:p.ry*26,rz:p.rz*13,o:0};p.fall=clamp(.66*Math.sqrt(Math.abs(p.from.y)/420),.24,.8);p.wait=far?.34+(.62-p.late)*.55:0;}});}
var UP=2.7;
function fly(dt){ft+=dt;var all=true;
  pieces.forEach(function(p){var t,s;
    if(kw){t=ft-p.late;if(t<0){all=false;return;}var u=clamp(t/UP,0,1);if(u<1)all=false;
      if(!p.lift&&t>.05){p.lift=1;dust(p.b,-1);}
      var h=sm(0,.24,u),w=sm(.05,.7,u),q=Math.pow(clamp((u-.24)/.76,0,1),1.75),b=Math.sin(t*2.300+p.f);
      s={x:p.X*sm(.1,1,u),y:-14*h-22*sm(.1,.45,u)-b*5*w-p.R*q,z:84*h+30*q,rx:(p.rx*26+10)*w+b*5*w,ry:p.ry*38*w+Math.cos(t*1.700+p.f)*6*w,rz:(p.rz*19)*w,o:1-sm(.62,.98,u)};
      if(t<.5&&p.from.y){var m=sm(0,.5,t);for(var k in s)s[k]=lerp(p.from[k],s[k],m);}
      if(u>=1)s.o=0;}
    else{t=ft-p.wait;if(t<0){all=false;pose(p,Object.assign({},p.from,{o:0}));return;}
      var f=clamp(t/p.fall,0,1),r=t-p.fall,B=0;if(f<1){all=false;}else if(!p.hit){p.hit=1;shv+=Math.min(90,14+p.el.offsetWidth*p.el.offsetHeight/1100);dust(where(p.el),1);}
      var c=1-f*f,a=p.from;
      if(f>=1){if(r<.24){B=-13*Math.sin(Math.PI*r/.24);all=false;}else if(r<.37){B=-3.500*Math.sin(Math.PI*(r-.24)/.13);all=false;}}
      s={x:a.x*c,y:a.y*c+B,z:a.z*c-B*1.6,rx:a.rx*c-B*.28*p.rx,ry:a.ry*c,rz:a.rz*c+B*.14*p.rz,o:Math.max(a.o,sm(0,.3,f))};}
    pose(p,s);});
  if(all&&!shake&&!shv){flying=false;rest();}}
function tremble(dt){if(!shake&&!shv)return;shv+=(-520*shake-22*shv)*dt;shake+=shv*dt;if(Math.abs(shake)<.05&&Math.abs(shv)<1)shake=shv=0;win.style.transform=shake?"translateY("+shake.toFixed(2)+"px)":"";}
/* bụi: bay ngược lên khi nhấc, tóe ngang khi rơi xuống */
function dust(b,down){var n=Math.round(clamp(b.w*b.h/2600,5,24));for(var i=0;i<n&&bits.length<240;i++){var a=Math.random();
  bits.push(down>0?{x:b.x+a*b.w,y:b.y+b.h,vx:(a-.5)*190,vy:-12-Math.random()*40,ay:70,l:.45+Math.random()*.4,t:0,r:1+Math.random()*1.7}:{x:b.x+a*b.w,y:b.y+Math.random()*b.h,vx:(Math.random()-.5)*20,vy:-10-Math.random()*26,ay:-70-Math.random()*60,l:1.2+Math.random()*1.3,t:0,r:.8+Math.random()*1.9});}}
var inked=false;
function draw(dt){var g=cv.g;if(!bits.length&&!inked)return;g.clearRect(0,0,cv.w,cv.h);inked=bits.length>0;
  for(var i=bits.length-1;i>=0;i--){var p=bits[i];p.t+=dt/p.l;if(p.t>=1){bits.splice(i,1);continue;}p.vy+=p.ay*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    g.fillStyle="rgba(190,224,250,"+(Math.sin(Math.PI*Math.min(1,p.t*1.15+.12))*.8).toFixed(3)+")";g.beginPath();g.arc(p.x,p.y+170,p.r,0,7);g.fill();}}

/* ---------- con trỏ và số thứ tự thao tác ---------- */
var cur={x:0,y:0,fx:0,fy:0,to:null,k:1,ax:.5,ay:.6};
function cursor(){if(!cur.to)return;var b=where(cur.to),x=b.x+b.w*cur.ax,y=b.y+b.h*cur.ay,k=cur.k,d=Math.hypot(x-cur.fx,y-cur.fy);
  cur.x=lerp(cur.fx,x,k)+Math.sin(Math.PI*k)*d*.06;cur.y=lerp(cur.fy,y,k)-Math.sin(Math.PI*k)*d*.09;arrow.style.transform="translate("+px(cur.x)+","+px(cur.y)+")";}
var badges=[];
function badge(el,n,c){var b=sp(n,"gd-n gd-bd "+(c||""));el.classList.add("gd-rel");el.append(b);badges.push(b);if(CN.moving)b.classList.add("in");}
function wipe(){badges.forEach(function(b){b.remove();});badges=[];}
function ripple(){if(!CN.moving||fast)return;ring.classList.remove("go");void ring.offsetWidth;ring.classList.add("go");}

/* ---------- kịch bản: mỗi đoạn {d giây, s() lúc bắt đầu, f(k)} ---------- */
var tl=[],ti=0,tt=0,fast=false;
function advance(dt){while(ti<tl.length){var s=tl[ti];if(!s.on){s.on=1;if(s.s)s.s();}tt+=dt;var k=s.d?Math.min(1,tt/s.d):1;if(s.f)s.f(k);if(k<1)return;ti++;tt=0;dt=0;}}
function finish(){fast=true;while(ti<tl.length){var s=tl[ti];if(!s.on){s.on=1;if(s.s)s.s();}if(s.f)s.f(1);ti++;}tt=0;fast=false;}
function wait(d,s){return {d:d,s:s};}
function move(el,d,ax,ay){return {d:d||.7,s:function(){cur.fx=cur.x;cur.fy=cur.y;cur.to=el;cur.ax=ax==null?.5:ax;cur.ay=ay==null?.6:ay;cur.k=0;},f:function(k){cur.k=CN.ease.inOut(k);}};}
function under(){var a=goal.getBoundingClientRect(),b=art.getBoundingClientRect();art.style.setProperty("--ct",px(a.bottom-b.top+7));} // hộp Comment nằm ngay dưới dòng được bôi đen
function click(fn){return {d:.24,s:function(){ripple();if(fn)fn();}};}
function type(o,t,d){return {d:d,f:function(k){o.set(t,k);}};}
function on(n,v){pop[n].k.t=v==null?1:v;}

function base(n){wipe();pj.classList.remove("hi");["pm","bc","box","menu","dlg","tick"].forEach(function(k){on(k,0);});P.nw.o.t=0;out(0);["spj","sch","ttl"].forEach(function(k){on(k,n===1?0:1);});comp.classList.toggle("big",n===1);
  mark.style.setProperty("--k",n===4?1:0);scan.style.opacity=0;
  rev.t=n>4?1:0;if(n<4){rev.v=0;rev.d=0;}cTx.set(CMT,0);
  inp.set(n===1?ASK:"",0);pjT.textContent=n===1?"No Project":FOLDER;pop.fold.k.t=n>1?1:0;if(n===1){pop.fold.k.v=0;pop.fold.k.d=0;}
  ink(n===2?0:1);progT.textContent=n===4?"Đang sửa bản nháp":"Đang đọc 3 file trong thư mục";
  vis={m1:n===1?0:1,r1:n===1||n===2?0:1,m2:n>3?1:0,r2:n>4?1:0,prog:n===2||n===4?1:0};
  aim();setView(!kw?"se":n===0?"kw":n===1?"home":n===2?"solo":"art");
  if(n&&!pop.cur.k.t){cur.to=null;cur.x=W*.5;cur.y=BH*.8;arrow.style.transform="translate("+px(cur.x)+","+px(cur.y)+")";}on("cur",n?1:0);}
function ink(k){lines.forEach(function(l,i){l.style.opacity=sm(0,1,clamp(k*(lines.length+2)-i,0,2)/2).toFixed(3);});}
var pd=0;function out(k){pd=k;pdfAt(0);}
function pdfAt(t){pdf.style.visibility=pd<.01?"hidden":"";if(pd<.01)return;var e=CN.ease.out(pd),b=pd>=1&&CN.moving?Math.sin(t*1.600)*5:0;
  pdf.style.opacity=clamp(pd*4,0,1).toFixed(3);pdf.style.transform="translateY("+px((1-e)*-70+b)+") scale("+lerp(.35,1,e).toFixed(3)+") rotate("+(lerp(14,-6,e)+b*.35).toFixed(2)+"deg)";}
var RUN=[null,
 function(){return [wait(.5),move(pj,.75),click(function(){on("pm");}),wait(.25),move(pmNew,.45,.4),click(function(){on("pm",0);P.nw.o.t=1;badge(npT,1,"r");}),wait(.35),
   move(bF,.7),click(function(){on("fold");badge(bF,2);}),wait(.75),move(bN,.55),click(function(){badge(bN,3);pjT.textContent=FOLDER;on("spj");if(CN.moving&&!fast)pj.classList.add("hi");}),wait(.4),
   move(inp.el,.7,.5,.7),type(inp,ASK,2.200),wait(.15),move(send,.55,.6,.72),click(function(){badge(send,4,"l");})];},
 function(){return [wait(1.300),wait(1.100,function(){progT.textContent="Đang viết bản nháp";}),wait(.6,function(){show({prog:0,r1:1});}),wait(.8,function(){setView("kw");}),
   move(ovArt.querySelector(".gd-one"),.8,.45),click(),wait(.35,function(){setView("art");badge(tab,1);cur.to=null;cur.to=tab;cur.fx=cur.x;cur.fy=cur.y;cur.ax=1.04;cur.ay=.7;}),{d:1.700,f:ink}];},
 function(){var g=goal.querySelector(".gd-gt");return [wait(.35),move(g,.8,0,.7),{d:.85,s:function(){cur.fx=cur.x;cur.fy=cur.y;cur.to=g;},f:function(k){k=CN.ease.inOut(k);cur.k=1;cur.ax=k;mark.style.setProperty("--k",k.toFixed(3));}},
   wait(.35,function(){badge(goal,1,"l");under();on("bc");}),move(bC,.5),click(function(){on("bc",0);on("box");}),wait(.3,function(){badge(box,2,"tl");}),move(cTx.el,.35,.6,.8),type(cTx,CMT,1.300),move(bA,.5),click(function(){badge(bA,3);}),wait(.35),
   move(inp.el,.85,.4,.7),type(inp,FIX,.9),wait(.1,function(){badge(send,4,"l");}),move(send,.4,.6,.72)];},
 function(){return [wait(1.400),wait(.45,function(){show({prog:0,r2:1});rev.t=1;}),move(goal,.8,1.08,.8),{d:1.700,s:function(){scan.style.opacity=1;},f:function(k){scan.style.transform="translateY("+px(CN.ease.inOut(k)*(paper.clientHeight-40))+")";scan.style.opacity=(sm(0,.12,k)*(1-sm(.86,1,k))).toFixed(3);}},
   wait(.2,function(){on("tick");badge(goal,1,"l");})];},
 function(){return [wait(.4),move(more,.8),click(function(){on("menu");badge(more,1,"l");}),wait(.3),move(mPdf,.55,.4),click(function(){badge(mPdf,2,"m");on("dlg");}),wait(.5),move(pSave,.7,.62,.7),click(function(){badge(pSave,3);}),wait(.15),{d:.9,f:function(k){pd=k;pdfAt(0);}}];}];

/* ---------- điều khiển ---------- */
var ALT=["Cửa sổ Antigravity ở giao diện Software Engineering: cuộc chat có dòng tool call và khối so sánh code, thêm khung Review, Terminal, nhánh Git, bên phải là Overview.",
  "Cửa sổ Antigravity ở giao diện Knowledge Work: chỉ còn cuộc chat và Overview với Folders, Documents, Artifacts, Links, Uploads, Background Tasks."];
function words(){root.classList.toggle("kw",kw);sw.setAttribute("aria-checked",String(kw));say0.classList.toggle("on",!kw);say1.classList.toggle("on",kw);
  tabs.forEach(function(b,i){b.classList.toggle("past",i+1<step);if(i+1===step)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");});
  caps.forEach(function(c,i){c.classList.toggle("on",i===step);});if(!step&&document.activeElement===back)next.focus();back.disabled=!step;next.textContent=!step?"Bắt đầu":step<5?"Tiếp":"Xem lại";
  stage.setAttribute("aria-label",step?"Cửa sổ Antigravity, bước "+step+", "+STEPS[step-1].n+": "+STEPS[step-1].c.join(", ")+".":ALT[+kw]);}
function flip(v){if(v===kw)return;kw=v;step=0;tl=[];ti=0;base(0);ghost.t=0;ghost.v=v?1:0;ghost.d=0;words();live.textContent=(v?say1:say0).textContent;launch();
  if(v)hold(.75);kick();}
/* khi nhấc đồ lên: các khung còn lại chờ một nhịp rồi mới lướt vào chỗ trống */
var held=0;function hold(t){held=t;}
function go(n){if(n<0||n>5)return;var lift=!kw;if(lift){kw=true;ghost.v=1;ghost.t=0;ghost.d=0;launch();}
  step=n;base(n);tl=n?RUN[n]():[];ti=0;tt=0;if(lift&&n){tl.unshift(wait(1.200));hold(.75);}words();
  live.textContent=n?"Bước "+n+", "+STEPS[n-1].n+". "+STEPS[n-1].s:say1.textContent;kick();}
function jump(){finish();pj.classList.remove("hi");badges.forEach(function(b){b.classList.remove("in");});held=0;snap();flying=false;bits=[];rest();paint();cursor();pdfAt(0);draw(0);}
var idle=0;
function kick(){idle=0;if(!CN.moving||!run){jump();return;}lp.start();}
var lp=CN.loop(function(dt,t){var busy=held>0||flying||shake||ti<tl.length||pd>0||inked;
  if(held>0)held-=dt;else if(relax(dt))busy=true;
  if(flying)fly(dt);tremble(dt);paint();advance(dt);cursor();if(pd>=1)pdfAt(t);draw(dt);
  idle=busy?0:idle+dt;if(idle>.4)lp.stop();}); // đứng yên hẳn thì nghỉ, lần bấm sau chạy tiếp

/* ---------- tự gạt một lần khi cửa sổ đã vào hẳn khung nhìn ---------- */
var run=false,touched=false,big=false,tm=0;
function halt(){clearTimeout(tm);tm=0;}
function auto(){if(!run||!big||touched||tm||kw)return;tm=setTimeout(function(){tm=0;if(!touched&&run){touched=true;flip(true);}},1500);}
new IntersectionObserver(function(es){var e=es[es.length-1];big=e.intersectionRect.height>=Math.min(e.boundingClientRect.height*.7,innerHeight*.55);if(big)auto();else halt();},{threshold:[.2,.3,.4,.5,.6,.7,.8,.9,1]}).observe(stage);

base(0);words();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(W)resize(W);});
return {start:function(){run=true;idle=0;lp.start();auto();},stop:function(){run=false;halt();lp.stop();if(flying||ti<tl.length)jump();},
  still:function(){halt();if(!touched){kw=true;touched=true;base(0);words();}jump();},resize:function(w){if(w)resize(w);}};
});
