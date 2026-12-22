/* Cảnh "Kết nối công cụ khác": trạm Claude tròn, 7 đầu cắm có dây cáp vật lý.
   Giữa trạm là lõi thủy tinh navy có quỹ đạo và chấm dữ liệu, cắm thêm nhóm nào thì sáng thêm. Hình trung tính, không dùng logo.
   Vẽ bằng canvas 2D (hai lớp: dây và trạm ở dưới chữ, đầu cắm ở trên chữ). Không cần THREE. */
CN.module("mcp",function(root){
"use strict";
var el=CN.el,TAU=Math.PI*2,HP=Math.PI/2,clamp=CN.clamp,lerp=CN.lerp,E=CN.ease;

/* ---------- nội dung (dịch vụ và "cần biết" lấy nguyên từ bảng trong trang) ---------- */
var G=[
 {id:"doc",name:"Tài liệu và bảng tính",sv:"Google Drive, Docs, Sheets, Slides, Microsoft 365, Notion",
  need:"Muốn sửa Google Docs, Sheets, Slides phải thêm từng kết nối riêng, Drive chỉ đổi được file do Claude tạo. Tài khoản Microsoft của trường cần bộ phận CNTT duyệt.",
  cmd:"Liệt kê 5 file tôi sửa gần nhất trong Google Drive, tóm tắt mỗi file một câu. Chỉ đọc, đừng sửa gì.",
  ic:"M6 3h8.2L18 6.8V21H6z M14 3v4h4 M9 11.5h6 M9 14.5h6 M9 17.5h6"},
 {id:"mail",name:"Email và lịch",sv:"Gmail, Google Calendar, Outlook (qua Microsoft 365)",
  need:"Để chế độ Manual nếu muốn duyệt từng email trước khi gửi.",
  cmd:"Đọc email chưa đọc trong tuần này, liệt kê việc tôi phải trả lời trước thứ Sáu. Soạn sẵn thư nháp, đừng gửi.",
  ic:"M3.5 6h17v12.5h-17z M4 6.8l8 6.4 8-6.4"},
 {id:"paper",name:"Tìm bài báo khoa học",sv:"OpenAlex, Consensus, Scite, Elicit, PubMed",
  need:"PubMed không cần đăng nhập. Chưa thấy Zotero trong danh mục chính thức.",
  cmd:"Tìm 10 bài báo từ năm 2022 về học tập kết hợp ở đại học. Lập bảng gồm tác giả, năm, kết quả chính và đường dẫn.",
  ic:"M10.5 4a6.5 6.5 0 1 0 .01 0z M15.4 15.4l5.1 5.1 M7.8 9.2h5.4 M7.8 12h3.6"},
 {id:"class",name:"Hoạt động trên lớp",sv:"Kahoot!, Quizlet, Padlet, Wolfram",
  need:"Wolfram không cần đăng nhập.",
  cmd:"Dùng Wolfram tính đạo hàm của x² sin x, trình bày từng bước, rồi soạn 5 bài tương tự cho sinh viên luyện.",
  ic:"M3.5 4.5h17v11.2h-17z M12 15.7v2.6 M8 20.8l4-2.5 4 2.5 M8.6 10l2.4 2.4 4.4-4.6"},
 {id:"design",name:"Thiết kế",sv:"Canva, Figma, Adobe, Gamma",
  need:"Cần tài khoản của từng dịch vụ.",
  cmd:"Làm poster A3 trong Canva cho hội thảo khoa học sinh viên ngày 15/3. Tông xanh navy, cho tôi 3 phương án.",
  ic:"M12 3.4l4.2 6.8H7.8z M4.2 13.4h6.8v6.8H4.2z M17 13.2a3.6 3.6 0 1 0 .01 0z"},
 {id:"media",name:"Ảnh và video AI",sv:"Krea, Adobe, Higgsfield",
  need:"Tính tiền riêng. Mục Higgsfield trong danh mục chỉ xem được, muốn tạo ảnh phải thêm bản đầy đủ từ trang của họ.",
  cmd:"Kiểm xem kết nối Krea có tạo ảnh được không. Nếu được, báo chi phí trước rồi tạo ảnh bìa ngày hội tuyển sinh: sân trường lúc bình minh.",
  ic:"M3.5 5.2h17v13.6h-17z M10 8.9v6.2l5.2-3.1z"},
 {id:"d3",name:"3D",sv:"Blender, Autodesk Fusion, SketchUp, Meshy",
  need:"Blender (bản 5.1 trở lên) và Fusion phải đang mở trên cùng máy.",
  cmd:"Trong Blender đang mở, dựng phòng học 40 chỗ và đặt ánh sáng buổi sáng. Làm trên bản sao của file.",
  ic:"M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4z M4.2 7.5L12 12l7.8-4.5 M12 12v9"}];
var IX={};G.forEach(function(o,i){IX[o.id]=i;o.path=new Path2D(o.ic);});
/* ví dụ phối hợp: mỗi đoạn chữ gắn với nhóm đang làm việc, để chữ sáng đúng lúc dữ liệu chạy qua dây đó */
var CB=[
 [["mail","Đọc email chốt chương trình hội thảo"],", ",["doc","lập bảng phân công trong Google Sheets"]," rồi ",["design","làm poster trong Canva."]],
 [["paper","Tìm 5 bài báo về chủ đề tuần 4"],", ",["doc","tóm tắt vào một file Google Docs mới"]," rồi ",["class","soạn 5 câu hỏi ôn tập. Kiểm xem đưa lên Kahoot! được không."]],
 [["mail","Đọc email mời họp tuần này"]," rồi ",["doc","tạo bảng lịch họp trong Google Sheets."]],
 [["paper","Tìm 10 bài báo về học tập kết hợp"]," rồi ",["doc","ghi tác giả, năm, kết quả chính vào một bảng Google Sheets mới."]],
 [["doc","Đọc bài giảng tuần 3 trong Google Drive"]," rồi ",["class","soạn 10 câu trắc nghiệm. Kết nối Kahoot! tạo được trò chơi thì đưa lên, không thì gửi tôi danh sách."]],
 [["doc","Lấy thời gian, địa điểm trong file “Kế hoạch hội thảo”"]," rồi ",["design","làm poster A3 trong Canva."]],
 [["media","Kiểm xem Krea có tạo ảnh được không, được thì tạo ảnh sân trường lúc bình minh"]," rồi ",["design","làm poster tuyển sinh trong Canva với ảnh đó."]],
 [["mail","Đọc email chốt nội dung của ban tổ chức"]," rồi ",["design","làm thư mời hội thảo trong Canva."]],
 [["paper","Tìm 5 bài báo mới về AI trong giáo dục"]," rồi ",["mail","soạn email nháp giới thiệu cho bộ môn, đừng gửi."]],
 [["paper","Tìm 3 bài báo về giấc ngủ của sinh viên"]," rồi ",["class","soạn 5 câu hỏi thảo luận. Kiểm xem đăng lên Padlet được không, được thì cho tôi duyệt trước."]],
 [["paper","Tìm số liệu về chuyển đổi số ở đại học"]," rồi ",["design","làm infographic trong Canva, ghi nguồn từng con số."]],
 [["doc","Đọc kích thước phòng học trong Google Sheets"]," rồi ",["d3","dựng mô hình phòng đó trong Blender đang mở."]],
 [["mail","Đọc email báo kích thước phòng học mới"]," rồi ",["d3","dựng mô hình phòng đó trong Blender đang mở."]],
 [["doc","Đọc kịch bản trong Google Docs"]," rồi ",["media","kiểm xem Krea có tạo ảnh cho từng cảnh được không. Được thì báo chi phí trước."]],
 [["media","Kiểm xem Krea có tạo ảnh được không, được thì tạo ảnh một chú robot"]," rồi ",["d3","kiểm xem Meshy có dựng ảnh đó thành mô hình 3D được không."]],
 [["class","Kiểm xem có đọc được ý kiến sinh viên trên Padlet không, được thì tóm tắt"]," rồi ",["design","làm áp phích tổng kết trong Canva."]],
 [["mail","Xem lịch dạy tuần tới trên Google Calendar"]," rồi ",["class","soạn cho mỗi buổi 5 câu hỏi khởi động. Kiểm xem đưa lên Kahoot! được không."]]
].map(function(s){return {seg:s,g:s.filter(Array.isArray).map(function(a){return IX[a[0]];}),
  text:s.map(function(a){return Array.isArray(a)?a[1]:a;}).join("")};});

/* ---------- DOM ---------- */
var low=CN.canvas2d(root,"Trạm Claude hình tròn, giữa là lõi sáng có chữ Claude, tám cổng cắm xếp quanh nửa trên. Bảy dây cáp nối tới bảy nhóm dịch vụ.");
low.c.className="low";
var docks=el("div",{"class":"docks",role:"group","aria-label":"Bảy nhóm dịch vụ có thể cắm vào Claude"});
var btn=G.map(function(o,i){var b=el("button",{type:"button","class":"dock"},el("span",{"class":"n",text:o.name}),el("span",{"class":"a",text:"Cắm vào"}));
  b.addEventListener("click",function(){touch();press(i);});
  b.addEventListener("pointerenter",function(e){if(e.pointerType!=="touch")peek(i);});b.addEventListener("pointerleave",function(){peek(-1);});
  b.addEventListener("focus",function(){if(b.matches(":focus-visible"))peek(i);});b.addEventListener("blur",function(){peek(-1);});
  b._a=b.lastChild;docks.append(b);return b;});
function icon(o){var s=CN.svg("svg",{viewBox:"0 0 24 24",width:26,height:26,"aria-hidden":"true"},CN.svg("path",{d:o.ic}));return s;}
var infoS=el("div",{"class":"stack"}),cmdS=el("div",{"class":"stack say"});
var infoV=G.map(function(o){var v=el("div",{"class":"v"},el("h3",{},icon(o),el("span",{text:o.name})),el("p",{"class":"sv",text:o.sv}),el("p",{"class":"need"},el("strong",{text:"Cần biết: "}),o.need),el("p",{"class":"need",text:"Mỗi kết nối làm được những việc khác nhau. Chưa chắc thì nhờ Claude kiểm trước khi làm."}));infoS.append(v);return v;});
var info0=el("div",{"class":"v"},el("h3",{text:"Chưa cắm gì"}),el("p",{"class":"sv",text:"Claude chưa vào được Drive, email hay Canva của bạn."}),
  el("p",{"class":"need",text:"Kéo một đầu cắm vào cổng bất kỳ, hoặc bấm tên nhóm ở hàng dây. Cổng nào cũng vừa, vì mọi đầu cắm dùng chung một chuẩn."}));infoS.append(info0);
var cmdV=G.map(function(o){var v=el("p",{"class":"v",text:o.cmd});cmdS.append(v);return v;});
var cmd0=el("p",{"class":"v dim",text:"Câu lệnh mẫu hiện ở đây sau khi bạn cắm một nhóm."});cmdS.append(cmd0);
CB.forEach(function(c){c.sp=[];c.el=el("p",{"class":"v"});c.seg.forEach(function(a){if(Array.isArray(a)){var s=el("span",{"class":"sg",text:a[1]});c.sp.push(s);c.el.append(s);}else c.el.append(a);});cmdS.append(c.el);});
var bOne=el("button",{type:"button",text:"Một nhóm",onclick:function(){touch();mode="one";refresh();speak();}}),
    bTwo=el("button",{type:"button",text:"Phối hợp",onclick:function(){touch();mode="two";refresh();speak();}});
var bCopy=el("button",{type:"button","class":"btn",text:"Chép câu lệnh",onclick:copy}),
    bNext=el("button",{type:"button","class":"btn",text:"Ví dụ khác",onclick:function(){touch();var a=avail();combo=a[(a.indexOf(combo)+1)%a.length];refresh();speak();}});
var hint=el("p",{"class":"note hint"});
var info=el("div",{"class":"info"},infoS),
    cmd=el("div",{"class":"cmd"},el("div",{"class":"seg",role:"group","aria-label":"Loại câu lệnh mẫu"},bOne,bTwo),cmdS,el("div",{"class":"row"},bCopy,bNext),hint);
var bAll=el("button",{type:"button","class":"btn all",text:"Rút hết",onclick:function(){touch();pullAll();}});
var foot=el("div",{"class":"foot"},el("p",{"class":"key"},el("span",{},el("i",{"class":"q"}),"Lời nhờ"),el("span",{},el("i",{"class":"d"}),"Dữ liệu")),bAll);
var live=el("div",{"class":"sr","aria-live":"polite"});
root.append(docks,info,cmd,foot,live);
var top=CN.canvas2d(root,"");top.c.className="top";top.c.removeAttribute("role");top.c.removeAttribute("aria-label");top.c.setAttribute("aria-hidden","true");

/* ---------- màu ---------- */
function rgb(s){var m=/^#?([0-9a-f]{3,8})$/i.exec(s);if(m){var h=m[1];if(h.length<6)h=h.replace(/./g,"$&$&");return [0,2,4].map(function(i){return parseInt(h.substr(i,2),16);});}
  m=s.match(/[\d.]+/g)||[0,0,0];return m.slice(0,3).map(Number);}
function mx(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function st(c,a){return "rgba("+(c[0]|0)+","+(c[1]|0)+","+(c[2]|0)+","+(a==null?1:a)+")";}
function ramp(stops){var out=[];for(var i=0;i<33;i++){var t=i/32*(stops.length-1),j=Math.min(stops.length-2,t|0);out.push(st(mx(rgb(stops[j]),rgb(stops[j+1]),t-j)));}return out;}
var PORC=ramp(["#8ea6c8","#c6d6ea","#eef4fb","#ffffff"]),STEEL=ramp(["#5d7198","#9fb2d0","#dfe8f4","#ffffff"]),NAVY=ramp(["#101839","#243060","#3b4f92","#6d86c9"]);
var C={};
function colors(){["sky","sky-lo","line","ink","ink-2","bg"].forEach(function(n){C[n]=rgb(CN.css(root,"--"+n));});
  var dark=C.bg[0]+C.bg[1]+C.bg[2]<380;
  C.off=dark?mx(C["sky-lo"],C["ink-2"],.25):mx(C["ink-2"],C.line,.5);C.on=C.sky;
  C.edge=dark?[6,10,34]:mx(C.ink,C.sky,.3);C.data=dark?[255,255,255]:rgb("#17234f");C.ask=dark?rgb("#12235c"):[255,255,255];
  C.sOff=st(C.off);C.sOn=st(C.on);C.sEdge=st(C.edge);C.sData=st(C.data);C.sAsk=st(C.ask);C.dark=dark;
  root.style.setProperty("--ask",C.sAsk);root.style.setProperty("--data",C.sData);}
/* ---------- lõi Claude: số đo theo đơn vị riêng, bán kính trong của trạm là RI ---------- */
var RO=164,RI=150,SR=69,tone=0; /* tone: độ sáng của lõi, 0 khi chưa cắm gì, 1 khi cắm đủ bảy nhóm */
function charge(n){return n?Math.pow(n/7,.55):0;}
var PA=[-2.9388,-2.5895,-2.1045,-1.7646,-1.333,-.9769,-.5401,-.2076]; /* góc của tám cổng */
/* kênh sáng: từ cổng cuốn theo hình xoáy vào mép lõi. u: 0 ở lõi, 1 ở cổng */
function chan(a,u){var r=lerp(SR+5,RI,u),t=a+1.12*Math.pow(1-u,1.3);return [Math.cos(t)*r,Math.sin(t)*r];}
function channel(a){var o=new Path2D(),L=0,q=chan(a,1),i;o.moveTo(q[0],q[1]);for(i=1;i<=26;i++){var n=chan(a,1-i/26);o.lineTo(n[0],n[1]);L+=Math.hypot(n[0]-q[0],n[1]-q[1]);q=n;}return {p:o,L:L};}
var CHN=PA.map(channel),IDLE=(function(){var o=[];for(var i=0;i<8;i++)o.push(channel(.19+i*.394));return o;})(); /* nửa dưới không có cổng: kênh mờ cho tròn hình */
/* chấm trên quả cầu, rải đều */
var DOT=(function(){var o=[],n=230,i;for(i=0;i<n;i++){var y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),t=i*2.399963;o.push([Math.cos(t)*r,y,Math.sin(t)*r]);}return o;})();
/* quỹ đạo: bán kính, độ dẹt, độ nghiêng, tốc độ */
var ORB=[[90,.40,-.28,.62],[108,.43,-.18,-.44],[125,.45,-.25,.31]];

/* ---------- bố cục ---------- */
var W=0,H=0,lay="",cx=0,cy=0,k=1,ps=1,LEN=75,railY=70,cw=7,dpr=1,ringSp=null,ringO=0,coreA=null,coreB=null,ballA=null,ballB=null,halo=null,spark=null,word=null,shSp=null,hubSh=null,hubShO=0;
var N=18,HOME=[0,1,2,3,5,6,7];
var pl=G.map(function(o,i){return {i:i,st:"free",port:-1,x:new Float32Array(N+1),y:new Float32Array(N+1),px:new Float32Array(N+1),py:new Float32Array(N+1),
  sx:new Float32Array(N),sy:new Float32Array(N),ax:0,ay:0,len:60,hang:60,hx:0,hy:0,a:HP,lit:0,t:0,dur:1,f:null,seen:false};});
var port=PA.map(function(a){return {a:a,cos:Math.cos(a),sin:Math.sin(a),by:-1,lit:0,hot:0,flash:0};});

function layout(w){
  W=w;lay=w>=1000?"wide":w>=620?"mid":"phone";root.classList.remove("wide","mid","phone");root.classList.add(lay);
  (lay==="phone"?docks:foot).append(bAll);colors();
  var ph=lay==="phone";ps=ph?.78:lay==="mid"?.9:1;LEN=75*ps;cw=ph?5:7;
  HOME=ph?[0,7,1,6,2,5,3]:[0,1,2,3,5,6,7];
  if(ph){k=98/RO;cx=w/2;cy=194;H=cy+98+26;}
  else{railY=docks.offsetTop+docks.offsetHeight+7;var R=lay==="wide"?166:132;k=R/RO;cx=w/2;cy=railY+R+16+LEN+(lay==="wide"?66:58);H=cy+R+22;}
  root.style.setProperty("--hub",H+"px");root.style.setProperty("--mid",(cy+(lay==="wide"?46:0))+"px");
  var full=Math.max(H,root.clientHeight);if(ph)full=Math.max(H,docks.offsetTop+docks.offsetHeight+8);
  low.fit(w,full);top.fit(w,full);H=full;dpr=Math.min(2,devicePixelRatio||1);
  var rr=root.getBoundingClientRect();
  pl.forEach(function(p,i){var b=btn[i].getBoundingClientRect();
    if(ph){p.ax=b.left-rr.left+25;p.ay=b.top-rr.top+b.height/2;p.rest={x:p.ax,y:p.ay-LEN/2+3};}
    else{p.ax=b.left-rr.left+b.width/2;p.ay=railY+6;
      var dx=Math.abs(p.ax-cx),Rc=RO*k+18*ps,yT=dx<Rc?cy-Math.sqrt(Rc*Rc-dx*dx):cy+60;
      p.hang=clamp(yT-p.ay-LEN-20,22,(lay==="wide"?[156,122,84,40,78,128,148]:[146,90,76,30,76,96,138])[i]);p.rest=null;}
    place(p);});
  pl.forEach(function(p){if(p.st==="in"&&!isOn(p.i))arrived(p);});
  sprites();settle();if(!lp.on)draw();}
function portPose(q,off){var r=RO*k+2+off;return {x:cx+q.cos*r,y:cy+q.sin*r,a:q.a+Math.PI};}
/* đặt dây về trạng thái hợp lý ngay lập tức (đổi cỡ màn hình, chế độ tĩnh) */
function place(p){
  p.over=false;
  if(p.st==="fly"||p.st==="pull"||p.st==="drag"){if(p.port>=0)p.st="in";else p.st="free";}
  if(p.st==="in"){var o=portPose(port[p.port],0);p.hx=o.x;p.hy=o.y;p.a=o.a;p.len=need(p)*slack()+4;string(p);}
  else if(p.rest){p.st="rest";p.hx=p.rest.x;p.hy=p.rest.y;p.a=-HP;p.len=10;string(p);}
  else{p.st="free";p.len=p.hang;for(var j=0;j<N;j++){p.x[j]=p.px[j]=p.ax;p.y[j]=p.py[j]=p.ay+p.hang*j/(N-1);}p.x[N]=p.px[N]=p.ax;p.y[N]=p.py[N]=p.ay+p.hang+LEN;p.hx=p.ax;p.hy=p.y[N];p.a=HP;}}
function slack(){return lay==="phone"?1.012:lay==="mid"?1.008:1.028;}
function tail(p,o){o.x=p.hx-Math.cos(p.a)*LEN;o.y=p.hy-Math.sin(p.a)*LEN;return o;}
var tmp={x:0,y:0};
/* chiều dài dây cần có: đường thẳng, hoặc đường vòng qua thân trạm nếu trạm chắn giữa */
function wrap(x0,y0,x1,y1){var r=RO*k+12,ax=x0-cx,ay=y0-cy,bx=x1-cx,by=y1-cy,dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1,t=clamp(-(ax*dx+ay*dy)/(L*L),0,1),d=Math.hypot(ax+dx*t,ay+dy*t);
  var A=Math.hypot(ax,ay),B=Math.hypot(bx,by);if(d>=r||A<=r||B<=r)return L;
  var th=Math.acos(clamp((ax*bx+ay*by)/(A*B),-1,1)),arc=th-Math.acos(r/A)-Math.acos(r/B);return Math.sqrt(A*A-r*r)+Math.sqrt(B*B-r*r)+Math.max(0,arc)*r;}
function need(p){tail(p,tmp);var ex=lay==="phone"?9:lay==="mid"?16:26*ps;return wrap(p.ax,p.ay,tmp.x-Math.cos(p.a)*ex,tmp.y-Math.sin(p.a)*ex)+ex;}
/* xếp các mắt dây theo đường vòng quanh trạm */
function string(p,soft){tail(p,tmp);var tx=tmp.x,ty=tmp.y,ta=Math.atan2(ty-cy,tx-cx),tr=Math.hypot(tx-cx,ty-cy),aa=Math.atan2(p.ay-cy,p.ax-cx),ar=Math.hypot(p.ax-cx,p.ay-cy),da=aa-ta;
  if(lay==="phone"){var left=p.ax<cx;while(da>0)da-=TAU;while(da<=-TAU)da+=TAU;if(!left)da+=TAU;if(Math.abs(da)<.001)da=0;}else{while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;}
  if(soft){for(var i=1;i<N-1;i++){var v=1-i/(N-1),q=lerp(tr,ar,v),b=ta+da*v;p.x[i]+=(clamp(cx+Math.cos(b)*q,5,W-5)-p.x[i])*soft;p.y[i]+=(Math.max(5,cy+Math.sin(b)*q)-p.y[i])*soft;}return;}
  for(var j=0;j<N;j++){var t=1-j/(N-1),r=lerp(tr,ar,t),a=ta+da*t;p.x[j]=p.px[j]=clamp(cx+Math.cos(a)*r,5,W-5);p.y[j]=p.py[j]=Math.max(5,cy+Math.sin(a)*r);}
  p.x[0]=p.px[0]=p.ax;p.y[0]=p.py[0]=p.ay;p.x[N]=p.px[N]=p.hx;p.y[N]=p.py[N]=p.hy;}

/* ---------- vật lý dây (verlet) ---------- */
var STEP=1/120,wind=0;
function solve(p){
  if(p.st==="rest")return;
  var x=p.x,y=p.y,px=p.px,py=p.py,ph=lay==="phone",free=p.st==="free",j,it,g=1500*STEP*STEP,damp=free?(p.len>p.hang*1.12?.978:.9945):.982,n1=N-1,seg=p.len/n1,Rc=RO*k+11,cs=0,sn=0,up=ph&&p.port>=0?clamp(-port[p.port].sin*1.15-.18,0,1):0,over=false;
  if(!free){tail(p,tmp);x[n1]=tmp.x;y[n1]=tmp.y;x[N]=p.hx;y[N]=p.hy;px[n1]=tmp.x;py[n1]=tmp.y;px[N]=p.hx;py[N]=p.hy;cs=Math.cos(p.a);sn=Math.sin(p.a);}
  for(j=1;j<=(free?N:N-2);j++){var vx=(x[j]-px[j])*damp,vy=(y[j]-py[j])*damp;if(free){var sp=vx*vx+vy*vy;if(sp>100){sp=10/Math.sqrt(sp);vx*=sp;vy*=sp;}}px[j]=x[j];py[j]=y[j];x[j]+=vx+(free?wind*Math.sin(p.i*1.7+simT*1.1)*g*.012:0);y[j]+=vy+g;}
  if(lay==="phone"&&p.st==="fly"&&p.t>p.dur*.45)string(p,.09);
  for(it=0;it<14;it++){
    for(j=0;j<n1;j++){var dx=x[j+1]-x[j],dy=y[j+1]-y[j],d=Math.sqrt(dx*dx+dy*dy)||1e-4;if(d<seg*.96&&free)continue;
      var wa=j===0?0:1,wb=j+1===n1?(free?.16:0):1,s=wa+wb;if(!s)continue;var f=(d-seg)/d/s;x[j]+=dx*f*wa;y[j]+=dy*f*wa;x[j+1]-=dx*f*wb;y[j+1]-=dy*f*wb;}
    /* độ cứng của vỏ dây: không cho gập khúc */
    for(j=0;j<n1-1;j++){var ex=x[j+2]-x[j],ey=y[j+2]-y[j],e=Math.sqrt(ex*ex+ey*ey)||1e-4,m=seg*1.95;if(e<m){var h=(m-e)/e*.32,w0=j===0?0:1,w2=j+2===n1?0:1;x[j]-=ex*h*w0;y[j]-=ey*h*w0;x[j+2]+=ex*h*w2;y[j+2]+=ey*h*w2;}}
    for(j=0;j<n1-3;j++){ex=x[j+4]-x[j];ey=y[j+4]-y[j];e=Math.sqrt(ex*ex+ey*ey)||1e-4;m=seg*3.5;if(e<m){h=(m-e)/e*.10;w0=j===0?0:1;w2=j+4===n1?0:1;x[j]-=ex*h*w0;y[j]-=ey*h*w0;x[j+4]+=ex*h*w2;y[j+4]+=ey*h*w2;}}
    if(free){var hx=x[N]-x[n1],hy=y[N]-y[n1],hd=Math.sqrt(hx*hx+hy*hy)||1e-4,hf=(hd-LEN)/hd*.5;x[n1]+=hx*hf;y[n1]+=hy*hf;x[N]-=hx*hf;y[N]-=hy*hf;}
    else{for(j=1;j<=3;j++){var q=n1-j,wt=ph?(.40-j*.11)*up:.42-j*.12;x[q]+=(x[n1]-cs*seg*j-x[q])*wt;y[q]+=(y[n1]-sn*seg*j-y[q])*wt;}}
    for(j=1;j<=(free?N:N-2);j++){if(p.over){if(it)continue;/* dây đang ở phía trước trạm: trượt ra từ từ */
        var qx=x[j]-cx,qy=y[j]-cy,qd=Math.sqrt(qx*qx+qy*qy)||1,qr=j>=n1?Rc+16*ps:Rc;if(qd<qr){over=true;if(free){var mv=Math.min(qr-qd,2.2)/qd;x[j]+=qx*mv;y[j]+=qy*mv;px[j]+=qx*mv;py[j]+=qy*mv;}}}
      else{var ox=x[j]-cx,oy=y[j]-cy,o2=ox*ox+oy*oy,rr=j>=n1?Rc+16*ps:Rc;if(o2<rr*rr){var o=Math.sqrt(o2)||1,u=rr/o;x[j]=cx+ox*u;y[j]=cy+oy*u;}}
      if(j<n1){if(x[j]<5)x[j]=5;else if(x[j]>W-5)x[j]=W-5;if(y[j]<5)y[j]=5;}
      if(free&&!ph&&y[j]<railY+12)y[j]=railY+12;}
  }
  if(p.over&&p.st!=="drag"&&!over)p.over=false;
  if(free){p.hx=x[N];p.hy=y[N];p.a=Math.atan2(y[N]-y[n1],x[N]-x[n1]);}
}
function reel(p,dt){ /* dây nhả ra và cuộn lại như cuộn dây trong hộp */
  if(p.st==="free"){var gap=p.hang-p.len;p.len+=clamp(gap*(1-Math.exp(-5*dt)),-620*dt,900*dt);return;}
  if(p.st==="rest")return;var L=need(p)*slack()+4;p.len+=(L-p.len)*(1-Math.exp(-(L>p.len?40:7)*dt));if(p.len<L*.985)p.len=L*.985;}
function wa(a){while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;}

/* ---------- chuyển động của đầu cắm ---------- */
var hub={x:0,y:0,vx:0,vy:0,think:0},drag=null,hotP=-1,peekI=-1,simT=0,orbT=0,acc=0,auto=0,nudge=0,touched=false,ptr={x:-999,y:-999,vx:0,vy:0,on:0,t:0};
function touch(){touched=true;}
function flyTo(p,q){var o=portPose(q,34*ps),d=Math.hypot(o.x-p.hx,o.y-p.hy);p.st="fly";p.t=0;p.dur=clamp(d/760,.12,.78);
  p.f={x:p.hx,y:p.hy,a:p.a,bx:o.x+q.cos*d*.42,by:o.y+q.sin*d*.42,ex:o.x,ey:o.y,ea:wa(o.a-p.a)};}
function moveP(p,dt){var q=p.port>=0?port[p.port]:null,o,t,e;
  if(p.st==="fly"){p.t+=dt;var f=p.f;
    if(p.t<p.dur){t=E.inOut(p.t/p.dur);var u=1-t;p.hx=u*u*f.x+2*u*t*f.bx+t*t*f.ex;p.hy=u*u*f.y+2*u*t*f.by+t*t*f.ey;p.a=f.a+f.ea*E.out(Math.min(1,p.t/p.dur*1.15));}
    else{t=(p.t-p.dur-.07)/.11;e=t<=0?0:Math.min(1,t*t*t);o=portPose(q,34*ps*(1-e)+(t<0?Math.sin((t+.64)/.64*Math.PI)*5*ps:0));p.hx=o.x;p.hy=o.y;p.a=o.a;if(t>=1){p.st="in";click(p);}}}
  else if(p.st==="in"){o=portPose(q,0);p.hx=o.x+hub.x;p.hy=o.y+hub.y;p.a=o.a;}
  else if(p.st==="pull"){p.t+=dt;t=p.t/.2;e=t<.45?.1*t/.45:.1+.9*E.out((t-.45)/.55);var r=p.f;o=portPose(r.q,Math.min(1,e)*40*ps);p.hx=o.x;p.hy=o.y;p.a=o.a;if(t>=1)drop(p,r.q.cos*170,r.q.sin*170);}
  else if(p.st==="home"){p.t+=dt;t=E.inOut(Math.min(1,p.t/p.dur));p.hx=lerp(p.f.x,p.rest.x,t);p.hy=lerp(p.f.y,p.rest.y,t);p.a=p.f.a+wa(-HP-p.f.a)*t;if(p.t>=p.dur)p.st="rest";}
  else if(p.st==="drag"){var kf=1-Math.exp(-26*dt),hx=drag.x+Math.cos(p.a)*39*ps,hy=drag.y+Math.sin(p.a)*39*ps;p.hx+=(hx-p.hx)*kf;p.hy+=(hy-p.hy)*kf;
    var n=nearest(p.hx,p.hy,p.i),at=Math.atan2(cy-p.hy,cx-p.hx),base=Math.atan2(p.hy-p.ay,p.hx-p.ax),wgt=0;
    if(n>=0){var m=portPose(port[n],20*ps),dd=Math.hypot(m.x-p.hx,m.y-p.hy);wgt=clamp(1-(dd-30)/190,0,1);hotP=dd<86*ps+10?n:-1;at=port[n].a+Math.PI;
      if(hotP>=0){var pull=clamp(1-dd/(90*ps),0,1)*.35;p.hx=lerp(p.hx,m.x,pull);p.hy=lerp(p.hy,m.y,pull);}}
    var want=base+wa(at-base)*wgt;p.a+=wa(want-p.a)*(1-Math.exp(-13*dt));}}
function nearest(x,y){var b=-1,bd=1e9;port.forEach(function(q,i){if(q.by>=0)return;var o=portPose(q,0),d=Math.hypot(o.x-x,o.y-y);if(d<bd){bd=d;b=i;}});return b;}
function drop(p,vx,vy){if(p.rest){p.st="home";p.t=0;p.f={x:p.hx,y:p.hy,a:p.a};p.dur=clamp(Math.hypot(p.hx-p.rest.x,p.hy-p.rest.y)/700,.3,.6);return;}
  p.st="free";tail(p,tmp);var s=STEP;p.x[N-1]=tmp.x;p.y[N-1]=tmp.y;p.x[N]=p.hx;p.y[N]=p.hy;p.px[N-1]=tmp.x-vx*s;p.py[N-1]=tmp.y-vy*s;p.px[N]=p.hx-vx*s;p.py[N]=p.hy-vy*s;}
/* khoảnh khắc "cạch": trạm giật nhẹ, dây rung, tia sáng chạy từ cổng vào tâm */
function click(p){var q=port[p.port];hub.vx-=q.cos*150;hub.vy-=q.sin*150;q.flash=1;
  for(var j=N-7;j<N-1;j++){var a=(j-(N-8))*1.1;p.px[j]-=-q.sin*a;p.py[j]-=q.cos*a;}
  arrived(p);}

/* ---------- trạng thái ---------- */
var order=[],focus=-1,mode="one",combo=null,act=[],T0=0,stepNow=-2;
function isOn(i){return order.indexOf(i)>=0;}
function avail(){return CB.filter(function(c){return c.g.every(isOn);});}
function press(i){var p=pl[i];if(p.st==="fly"||p.st==="pull"||p.st==="home")return;
  if(p.port<0)plug(i);else if(focus===i)unplug(i);else{focus=i;mode="one";refresh();speak();}}
function plug(i,to){var p=pl[i];if(to==null){to=HOME[i];if(port[to].by>=0){var b=-1;port.forEach(function(q,j){if(q.by<0&&(b<0||Math.abs(j-HOME[i])<Math.abs(b-HOME[i])))b=j;});to=b;}}
  if(to<0)return;p.port=to;port[to].by=i;peekI=-1;
  if(!lp.on){p.st="in";place(p);p.lit=1;port[to].lit=1;arrived(p);settle();draw();return;}
  if(p.st==="rest"){p.len=12;for(var j=0;j<N;j++){p.x[j]=p.px[j]=p.ax+(cx<p.ax?1:-1)*j*.5;p.y[j]=p.py[j]=p.ay-j*.6;}}
  flyTo(p,port[to]);docksUI();}
function arrived(p){var i=p.i,prev=focus;order=order.filter(function(j){return j!==i;});order.push(i);focus=i;
  var a=avail().filter(function(c){return c.g.indexOf(i)>=0;});
  if(a.length){combo=a.filter(function(c){return c.g.length>2;})[0]||a.filter(function(c){return c.g.indexOf(prev)>=0;})[0]||a[0];mode="two";}else mode="one";
  refresh();if(touched)speak();}
function release(i){var p=pl[i];if(p.port>=0)port[p.port].by=-1;p.port=-1;order=order.filter(function(j){return j!==i;});if(focus===i)focus=order.length?order[order.length-1]:-1;
  if(combo&&!combo.g.every(isOn)){var a=avail();combo=a[a.length-1]||null;if(!combo)mode="one";}
  refresh();}
function unplug(i,quiet){var p=pl[i],q=port[p.port];if(p.port<0||p.st!=="in")return;
  release(i);if(!lp.on){p.st="free";place(p);settle();draw();}else{p.st="pull";p.t=0;p.f={q:q};}
  if(!quiet)live.textContent="Đã rút "+G[i].name+". "+count();}
function pullAll(){var l=order.slice();if(!l.length)return;pl.forEach(function(p){if(p.st==="fly"){release(p.i);drop(p,0,0);}});l.forEach(function(i,n){if(lp.on)setTimeout(function(){unplug(i,true);},n*90);else unplug(i,true);});live.textContent="Đã rút hết. Claude không còn vào được ứng dụng nào.";}
function count(){return order.length?"Đang cắm "+order.length+" nhóm.":"Chưa cắm nhóm nào.";}
function speak(){if(focus<0)return;live.textContent=(mode==="two"&&combo?"Đang cắm "+order.map(function(i){return G[i].name;}).join(", ")+". Ví dụ phối hợp: "+combo.text:"Đã cắm "+G[focus].name+": "+G[focus].sv+". Câu lệnh mẫu: "+G[focus].cmd);}
function docksUI(){btn.forEach(function(b,i){var on=pl[i].port>=0,s=!on?"Cắm vào":!isOn(i)?"Đang cắm":focus===i?"Rút ra":"Xem lại";if(b._a.textContent!==s)b._a.textContent=s;b.classList.toggle("on",on);b.classList.toggle("cur",focus===i);});}
function show(list,v){list.forEach(function(n){n.classList.toggle("on",n===v);});}
var allInfo=infoV.concat(info0),allCmd=cmdV.concat(cmd0,CB.map(function(c){return c.el;}));
function refresh(){var a=avail(),n=order.length;if(mode==="two"&&!a.length)mode="one";if(mode==="two"&&a.indexOf(combo)<0)combo=a[0];
  docksUI();show(allInfo,focus<0?info0:infoV[focus]);show(allCmd,focus<0?cmd0:mode==="two"?combo.el:cmdV[focus]);
  bOne.setAttribute("aria-pressed",mode==="one");bTwo.setAttribute("aria-pressed",mode==="two");bTwo.disabled=!a.length;bOne.disabled=focus<0;bCopy.disabled=focus<0;bNext.disabled=mode!=="two"||a.length<2;bAll.disabled=!n;
  bCopy.textContent="Chép câu lệnh";
  tip();
  act=focus<0?[]:mode==="two"?combo.g:[focus];T0=simT;setStep(-1);if(!lp.on)draw();}
function tip(){var a=avail(),n=order.length,h=n<1?"Đang trống cả tám cổng.":n<2?(lay==="phone"?"Bấm thêm một nhóm nữa để xem hai bên phối hợp.":"Kéo thêm một đầu cắm vào cổng, hoặc bấm tên nhóm, để xem hai bên phối hợp."):n>3?"Cắm nhiều thì Claude dễ chọn nhầm. Hãy rút nhóm không dùng.":!a.length?"Hai nhóm này chưa có ví dụ chung. Thử cắm thêm "+(isOn(0)?"Email và lịch":"Tài liệu và bảng tính")+".":a.length>1?"Có "+a.length+" ví dụ phối hợp với các nhóm đang cắm.":CN.moving?"Chữ sáng lên khi Claude làm tới phần đó.":"Đây là ví dụ cho các nhóm đang cắm.";
  hint.textContent=h;}
function setStep(s){if(s===stepNow)return;stepNow=s;CB.forEach(function(c){if(c===combo&&mode==="two")c.sp.forEach(function(e,j){e.classList.toggle("on",j===s);});});
  btn.forEach(function(b,i){b.classList.toggle("busy",s>=0&&act[s]===i);});}
function copy(){touch();var t=mode==="two"?combo.text:G[focus].cmd;function ok(){bCopy.textContent="Đã chép";live.textContent="Đã chép câu lệnh.";clearTimeout(copy.t);copy.t=setTimeout(function(){bCopy.textContent="Chép câu lệnh";},1800);}
  function old(){var a=el("textarea",{style:{position:"fixed",opacity:0}});a.value=t;root.append(a);a.select();try{document.execCommand("copy");ok();}catch(e){}a.remove();bCopy.focus();}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,old);else old();}
function peek(i){peekI=i>=0&&pl[i].port<0?i:-1;if(peekI>=0&&pl[i].st==="free"){pl[i].px[N]-=(cx-pl[i].ax>0?1:-1)*(Math.abs(cx-pl[i].ax)<5?0:1.5);pl[i].py[N]+=1.2;}if(!lp.on)draw();}

/* ---------- vẽ: các mảnh dựng sẵn ---------- */
function off(w,h,fn){var c=document.createElement("canvas"),r=dpr;c.width=Math.ceil(w*r);c.height=Math.ceil(h*r);var g=c.getContext("2d");g.scale(r,r);fn(g);c._w=w;c._h=h;return c;}
function rr(g,x,y,w,h,a,b){g.beginPath();g.roundRect(x,y,w,h,b==null?a:[b,b,a,a]);}
function cross(g,R,half,lx){var gr=g.createLinearGradient(-half,0,half,0),h=.5+.3*lx;for(var i=0;i<=6;i++){var s=i/6,d=Math.abs(s-h)/(Math.max(h,1-h));gr.addColorStop(s,R[Math.round(32*(1-Math.pow(d,1.7)))]);}return gr;}
/* lõi: mỗi mảnh vẽ một lần rồi dùng lại, _o là nửa cạnh theo đơn vị của trạm */
function unit(o,fn){var c=off(o*2*k,o*2*k,function(g){g.scale(k,k);g.translate(o,o);fn(g);});c._o=o;return c;}
function radial(g,x,y,r,l){var a=g.createRadialGradient(x,y,0,0,0,r);l.forEach(function(q){a.addColorStop(q[0],q[1]);});return a;}
function disc(g,r,f){g.fillStyle=f;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();}
function coreSprites(){
  coreA=unit(RI+2,function(g){var i,j;disc(g,RI+2,radial(g,0,-12,RI+2,[[0,"#24357a"],[.45,"#141f52"],[1,"#070c28"]]));
    /* lưới chấm mịn theo vòng tròn đồng tâm */
    g.fillStyle="rgba(150,196,245,.20)";for(i=0;i<7;i++){var r=74+i*8.4,n=Math.round(r*.62);for(j=0;j<n;j++){var a=(j+(i%2)*.5)/n*TAU;g.fillRect(Math.cos(a)*r-.55,Math.sin(a)*r-.55,1.1,1.1);}}
    for(i=0;i<120;i++){a=i/120*TAU;g.strokeStyle="rgba(160,204,248,"+(i%10?.26:.55)+")";g.lineWidth=i%10?.9:1.4;g.beginPath();g.moveTo(Math.cos(a)*(i%10?140:136.5),Math.sin(a)*(i%10?140:136.5));g.lineTo(Math.cos(a)*145,Math.sin(a)*145);g.stroke();}
    g.strokeStyle="rgba(160,204,248,.20)";g.lineWidth=1;g.beginPath();g.arc(0,0,131,0,TAU);g.stroke();});
  coreB=unit(RI+2,function(g){disc(g,RI+2,radial(g,0,-6,RI+2,[[0,"rgba(96,176,244,.95)"],[.40,"rgba(44,112,200,.80)"],[.72,"rgba(28,66,156,.62)"],[1,"rgba(18,38,108,.35)"]]));});
  halo=unit(132,function(g){disc(g,132,radial(g,0,0,132,[[0,"rgba(214,238,255,.95)"],[.42,"rgba(150,210,255,.75)"],[.52,"rgba(104,180,246,.42)"],[.74,"rgba(80,156,232,.13)"],[1,"rgba(72,132,192,0)"]]));});
  spark=unit(22,function(g){disc(g,22,radial(g,0,0,22,[[0,"rgba(220,240,255,.95)"],[.18,"rgba(170,218,255,.55)"],[.45,"rgba(120,190,248,.20)"],[1,"rgba(90,164,236,0)"]]));});
  ballA=unit(SR+2,function(g){disc(g,SR,radial(g,-6,-10,SR,[[0,"#1a2968"],[.62,"#13205a"],[.86,"#1f3b88"],[.97,"#5f97d6"],[1,"#a9cdf0"]]));shine(g,.30);});
  ballB=unit(SR+2,function(g){disc(g,SR,radial(g,-4,-6,SR,[[0,"#17388f"],[.52,"#1a489f"],[.80,"#3488d6"],[.94,"#a4d9ff"],[1,"#f1faff"]]));shine(g,.5);});
  word=unit(96,function(g){g.font="730 32px Archivo,'Archivo N','Segoe UI',sans-serif";g.textAlign="center";g.textBaseline="middle";g.shadowColor="rgba(6,14,52,.85)";g.shadowBlur=9*k*dpr;g.fillStyle="#fff";g.fillText("Claude",0,2);g.shadowColor="rgba(150,214,255,.55)";g.shadowBlur=14*k*dpr;g.fillText("Claude",0,2);});}
function shine(g,a){var q=g.createLinearGradient(0,-SR,0,-SR*.30);q.addColorStop(0,"rgba(255,255,255,"+a+")");q.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=q;g.beginPath();g.ellipse(0,-SR*.60,SR*.66,SR*.32,0,0,TAU);g.fill();}
function litX(ang){return -.55*Math.sin(ang)+.83*Math.cos(ang);} /* đèn ở phía trên bên trái */
function sprites(){coreSprites();
  var R=RO*k,m=30*ps,S=2*(R+m);ringO=R+m;
  ringSp=off(S,S,function(g){g.translate(ringO,ringO);
    /* vành sứ liền khối mang tám cổng */
    var ro=R+18*ps,mid=R+8*ps,A0=-Math.PI-.07,A1=.07,bg=g.createLinearGradient(-ro*.8,-ro,ro*.8,0);bg.addColorStop(0,"#ffffff");bg.addColorStop(.45,"#eaf1fa");bg.addColorStop(1,"#b4c6df");
    g.lineCap="round";g.lineWidth=20*ps+1.6;g.strokeStyle="#7f95ba";g.beginPath();g.arc(0,0,mid,A0,A1);g.stroke();
    g.lineWidth=20*ps;g.strokeStyle=bg;g.beginPath();g.arc(0,0,mid,A0,A1);g.stroke();
    g.lineWidth=1.4;g.strokeStyle="rgba(255,255,255,.95)";g.beginPath();g.arc(0,0,ro-1.8,A0+.02,A1-.9);g.stroke();
    g.lineWidth=5*ps;g.strokeStyle="rgba(40,62,116,.20)";g.beginPath();g.arc(0,0,R+1.5,A0,A1);g.stroke();
    port.forEach(function(q){g.save();g.rotate(q.a-HP);var y1=ro+.8,n=11.8*ps,d=17*ps;
      var sg=g.createLinearGradient(0,y1-d,0,y1);sg.addColorStop(0,"#070c26");sg.addColorStop(.6,"#141e4c");sg.addColorStop(1,"#33467f");
      g.beginPath();g.moveTo(-n-2.6*ps,y1);g.lineTo(-n-2.6*ps,y1-d+2*ps);g.quadraticCurveTo(-n-2.6*ps,y1-d-2.6*ps,-n+2*ps,y1-d-2.6*ps);g.lineTo(n-2*ps,y1-d-2.6*ps);g.quadraticCurveTo(n+2.6*ps,y1-d-2.6*ps,n+2.6*ps,y1-d+2*ps);g.lineTo(n+2.6*ps,y1);g.closePath();g.fillStyle="#9fb3d2";g.fill();
      g.beginPath();g.moveTo(-n,y1);g.lineTo(-n,y1-d+3*ps);g.quadraticCurveTo(-n,y1-d,-n+3*ps,y1-d);g.lineTo(n-3*ps,y1-d);g.quadraticCurveTo(n,y1-d,n,y1-d+3*ps);g.lineTo(n,y1);g.closePath();g.fillStyle=sg;g.fill();
      g.fillStyle="#5870aa";g.fillRect(-n+3.4*ps,y1-d+2.4*ps,2*n-6.8*ps,3*ps);g.restore();});
    var gr=g.createLinearGradient(-R*.7,-R*.7,R*.7,R*.7);gr.addColorStop(0,"#5a73b6");gr.addColorStop(.35,"#2d3d78");gr.addColorStop(.7,"#1c2650");gr.addColorStop(1,"#2b3a74");
    g.lineWidth=(RO-RI)*k;g.strokeStyle=gr;g.beginPath();g.arc(0,0,(RO+RI)/2*k,0,TAU);g.stroke();
    g.lineWidth=1.1;g.strokeStyle="rgba(196,218,255,.75)";g.beginPath();g.arc(0,0,R-1.6,-2.9,-.9);g.stroke();
    g.strokeStyle="rgba(196,218,255,.28)";g.beginPath();g.arc(0,0,RI*k+1,.2,2.5);g.stroke();
    g.strokeStyle="rgba(5,9,30,.55)";g.beginPath();g.arc(0,0,RI*k+.4,-2.9,-.4);g.stroke();
  });
  var bl=26*ps;hubShO=R+bl*3;hubSh=off(2*hubShO,2*hubShO,function(g){g.shadowColor=C.dark?"rgba(0,4,24,.6)":"rgba(23,45,100,.34)";g.shadowBlur=bl*2*dpr/1.6;g.shadowOffsetY=4000*dpr;g.fillStyle="#000";g.beginPath();g.arc(hubShO,hubShO-4000,R-4,0,TAU);g.fill();});
  shSp=off(90*ps,130*ps,function(g){g.shadowColor=C.dark?"rgba(0,4,24,.55)":"rgba(23,45,100,.36)";g.shadowBlur=13*dpr;g.shadowOffsetY=4000*dpr;g.fillStyle="#000";g.beginPath();g.roundRect(28*ps,28*ps-4000,34*ps,62*ps,10*ps);g.fill();});
}

/* ---------- vẽ: dây ---------- */
function sleek(p){var x=p.sx,y=p.sy,i,k,n=N-1;for(i=0;i<N;i++){x[i]=p.x[i];y[i]=p.y[i];}
  for(k=0;k<5;k++){var lx=x[0],ly=y[0];for(i=1;i<n;i++){var ox=x[i],oy=y[i];x[i]=(lx+2*ox+x[i+1])/4;y[i]=(ly+2*oy+y[i+1])/4;lx=ox;ly=oy;}}}
function trace(g,p,dx,dy){var x=p.sx,y=p.sy,n=N-1;g.beginPath();g.moveTo(x[0]+dx,y[0]+dy);for(var j=1;j<n-1;j++)g.quadraticCurveTo(x[j]+dx,y[j]+dy,(x[j]+x[j+1])/2+dx,(y[j]+y[j+1])/2+dy);g.quadraticCurveTo(x[n-1]+dx,y[n-1]+dy,x[n]+dx,y[n]+dy);}
function cable(g,p){var on=p.lit,c=on<=0?C.sOff:on>=1?C.sOn:st(mx(C.off,C.on,on));g.lineCap="butt";g.lineJoin="round";
  trace(g,p,0,0);g.strokeStyle=C.sEdge;g.lineWidth=cw+1.6;g.stroke();g.strokeStyle=c;g.lineWidth=cw;g.stroke();
  trace(g,p,cw*.2,cw*.2);g.strokeStyle="rgba(8,16,54,.22)";g.lineWidth=cw*.45;g.stroke();
  trace(g,p,-cw*.2,-cw*.2);g.strokeStyle="rgba(255,255,255,.42)";g.lineWidth=cw*.2;g.stroke();}
function shade(g,p){trace(g,p,3,11);g.lineCap="round";g.strokeStyle=C.dark?"rgba(0,4,24,.16)":"rgba(23,45,100,.055)";g.lineWidth=cw+8;g.stroke();g.lineWidth=cw+2;g.stroke();}

/* ---------- vẽ: hạt dữ liệu ---------- */
var pt={x:0,y:0,a:0};
function along(p,s){ /* s: 0 ở mép lõi, .2 ở cổng, .3 ở đuôi đầu cắm, 1 ở hộp dây */
  if(s<.2){var q=port[p.port],u=s/.2,c0=chan(q.a,u),c1=chan(q.a,u+.03);pt.x=cx+hub.x+c0[0]*k;pt.y=cy+hub.y+c0[1]*k;pt.a=Math.atan2(c1[1]-c0[1],c1[0]-c0[0]);return pt;}
  if(s<.3)return null;var f=(1-(s-.3)/.7)*(N-1),j=Math.min(N-2,f|0),t=f-j;pt.x=lerp(p.sx[j],p.sx[j+1],t);pt.y=lerp(p.sy[j],p.sy[j+1],t);pt.a=Math.atan2(p.sy[j+1]-p.sy[j],p.sx[j+1]-p.sx[j]);return pt;}
function bead(g,p,s,data){if(p.port<0||p.st!=="in"||s<=0||s>=1)return;var o=along(p,s);if(!o)return;var inside=s<.2,z=(inside?.72:1)*(lay==="phone"?.8:1)*Math.min(1,s*14,(1-s)*14);
  g.save();g.translate(o.x,o.y);g.rotate(o.a);g.scale(z,z);
  g.beginPath();if(data)g.roundRect(-8,-6,16,12,3.4);else g.roundRect(-6.5,-6.5,13,13,6.5);
  var fg=inside?"#ffffff":C.sData,bg=inside?"#12235c":C.sAsk; /* trong trạm nền tối nên đảo màu */
  g.fillStyle=data?fg:bg;g.fill();g.lineWidth=data?1.6:2.6;g.strokeStyle=data?bg:fg;g.stroke();g.restore();}
/* kịch bản: hỏi A, A trả dữ liệu, Claude nghĩ, rồi ghi sang B (và C) */
var Tq=1.15,Td=1.35;
function traffic(g,front){
  if(!act.length)return;var p0=pl[act[0]],b;
  if(!lp.on){if(front)return;bead(g,p0,.46,false);bead(g,p0,.66,true);bead(g,p0,.86,true);for(b=1;b<act.length;b++){bead(g,pl[act[b]],.48,true);bead(g,pl[act[b]],.74,true);}return;}
  if(p0.st!=="in")return;var L=Tq+.5+Td+.45+.75+(act.length-1)*(Td+.45+.55)+.5,t=(simT-T0-.35);if(t<0)return;t%=L;
  var step=-1;
  function run(p,t0,n,gap,data,back,dur){for(var i=0;i<n;i++){var s=(t-t0-i*gap)/dur;if(s>0&&s<1){bead(g,p,back?1-s:s,data);}}}
  if(t<Tq+.5+Td+.6)step=0;run(p0,0,2,.16,false,false,Tq);run(p0,Tq+.3,4,.15,true,true,Td);
  var t1=Tq+.3+Td+.45;hub.think=clamp((t-t1+.25)*3,0,1)*clamp((t1+.75-t)*3,0,1);
  for(b=1;b<act.length;b++){var s0=t1+.6+(b-1)*(Td+1);if(t>=s0&&t<s0+Td+.7)step=b;run(pl[act[b]],s0,4,.15,true,false,Td);}
  if(act.length<2)step=-1;setStep(step);}

/* ---------- vẽ: trạm ---------- */
function put(g,sp,a){if(a<=.004)return;g.globalAlpha=Math.min(1,a);g.drawImage(sp,-sp._o,-sp._o,sp._o*2,sp._o*2);g.globalAlpha=1;}
/* một vòng quỹ đạo: nửa sau vẽ trước quả cầu, nửa trước vẽ sau. Chấm sáng có đuôi chạy trên vòng */
function orbit(g,i,front){var o=ORB[i],R=o[0],b=R*(o[1]+.03*Math.sin(simT*.23+i*2)),roll=o[2]+.06*Math.sin(simT*.17+i*1.7),a0=front?0:Math.PI,m,j;
  g.lineWidth=front?1.5:1.1;g.strokeStyle=st([150,205,250],(front?.30:.16)+tone*(front?.42:.20)+hub.think*.15);g.beginPath();g.ellipse(0,0,R,b,roll,a0,a0+Math.PI);g.stroke();
  var n=1+(order.length>i+1?1:0)+(order.length>i+4?1:0),dir=o[3]>0?1:-1,cr=Math.cos(roll),sr=Math.sin(roll);
  function clear(t){var X=Math.cos(t)*R*cr-Math.sin(t)*b*sr,Y=Math.cos(t)*R*sr+Math.sin(t)*b*cr;return front?clamp(Math.max((Math.abs(Y)-17)/8,(Math.abs(X)-SR-14)/9),0,1):1;} /* mờ đi khi lướt ngang chữ */
  for(m=0;m<n;m++){var th=orbT*o[3]+m*TAU/n+i*2.1+1,seg=.062,len=9+tone*7;g.lineCap="butt";
    for(j=0;j<len;j++){var t0=th-dir*seg*j,f=1-j/len,mid=t0-dir*seg*.5;if((Math.sin(mid)>0)!==front)continue;
      g.strokeStyle=st([190,228,255],f*f*(.35+.55*tone)*(front?1:.5)*clear(mid));g.lineWidth=(front?3.4:2.4)*(.35+.65*f);g.beginPath();g.ellipse(0,0,R,b,roll,Math.min(t0,t0-dir*seg*1.08),Math.max(t0,t0-dir*seg*1.08));g.stroke();}
    if((Math.sin(th)>0)===front){var ex=Math.cos(th)*R,ey=Math.sin(th)*b,X=ex*cr-ey*sr,Y=ex*sr+ey*cr,z=front?1:.66,vis=clear(th);if(vis<=0)continue;
      g.save();g.translate(X,Y);g.scale(z,z);put(g,spark,(.6+.4*tone)*(front?1:.6)*vis);g.restore();g.fillStyle=front?"rgba(255,255,255,"+vis+")":"#a9d3f7";g.beginPath();g.arc(X,Y,3.5*z,0,TAU);g.fill();}}}
function drawCore(g){var i,j,q,c,pw=tone,th=hub.think,br=1+.05*Math.sin(simT*1.4);
  put(g,coreA,1);put(g,coreB,pw*.92+th*.2);
  /* kênh sáng từ các cổng */
  g.lineCap="round";g.lineJoin="round";
  for(i=0;i<8;i++){g.strokeStyle=st([140,184,238],.07+.05*pw);g.lineWidth=5.5;g.stroke(IDLE[i].p);g.strokeStyle=st([150,196,245],.13+.13*pw);g.lineWidth=1;g.stroke(IDLE[i].p);}
  for(i=0;i<8;i++){q=port[i];c=CHN[i];g.strokeStyle="rgba(140,184,238,.13)";g.lineWidth=7;g.stroke(c.p);g.strokeStyle="rgba(160,204,248,.34)";g.lineWidth=1.2;g.stroke(c.p);
    if(q.lit>.01){g.setLineDash([c.L*q.lit,c.L*2]);g.strokeStyle="rgba(90,170,240,.34)";g.lineWidth=11;g.stroke(c.p);g.strokeStyle="rgba(120,196,252,.62)";g.lineWidth=6;g.stroke(c.p);g.strokeStyle="#dcf0ff";g.lineWidth=1.8;g.stroke(c.p);
      if(q.lit>=1){g.setLineDash([.5,16]);g.lineDashOffset=-simT*46;g.strokeStyle="#ffffff";g.lineWidth=4.2;g.stroke(c.p);g.lineDashOffset=0;}g.setLineDash([]);}
    if(q.hot>.02){g.strokeStyle=st([150,210,255],q.hot*.5);g.lineWidth=2.4;g.stroke(c.p);}
    if(q.flash>0){var at=(1-q.flash)*c.L*1.25;g.setLineDash([0,Math.max(0,at-34),34,c.L*2]);g.strokeStyle="rgba(255,255,255,"+Math.min(1,q.flash*1.6)+")";g.lineWidth=8;g.stroke(c.p);g.setLineDash([]);}}
  /* vạch chia quanh mép: sáng lên ở cổng đang cắm, và một vệt quét chậm */
  for(i=0;i<8;i++)if(port[i].lit>.01){g.strokeStyle=st([190,228,255],port[i].lit*.95);g.lineWidth=1.7;g.beginPath();for(j=-4;j<=4;j++){var a=PA[i]+j*TAU/120,r1=145,r0=j%2?139.5:137;g.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);}g.stroke();}
  g.lineCap="butt";for(j=0;j<14;j++){var s0=simT*.28+2.2-j*.055;g.strokeStyle=st([150,208,255],(1-j/14)*(.10+.32*pw));g.lineWidth=2.2;g.beginPath();g.arc(0,0,131,s0-.058,s0);g.stroke();}
  /* Claude đang nghĩ: sóng lan ra */
  if(th>.01)for(j=0;j<2;j++){var wv=(simT*.95+j*.5)%1;g.strokeStyle=st([200,232,255],th*(1-wv)*.6);g.lineWidth=2.6*(1-wv)+.6;g.beginPath();g.arc(0,0,SR+wv*82,0,TAU);g.stroke();}
  put(g,halo,(.16+.72*pw+th*.3)*br);
  for(i=2;i>=0;i--)orbit(g,i,false);
  /* quả cầu thủy tinh, bên trong là các chấm quay */
  put(g,ballA,1);put(g,ballB,(pw*.95+th*.25)*br);
  var ca=Math.cos(orbT*.3),sa=Math.sin(orbT*.3),ti=.36,ct=Math.cos(ti),sn=Math.sin(ti),bk=[[],[],[],[]];
  for(i=0;i<DOT.length;i++){var d=DOT[i],X=d[0]*ca+d[2]*sa,Z=-d[0]*sa+d[2]*ca,Y=d[1]*ct-Z*sn,z=d[1]*sn+Z*ct;if(z<-.15)continue;
    var mask=Math.min(1,Math.pow(X/.86,4)+Math.pow(Y/.36,4)),v=(.2+.8*clamp((z+.15)/1.15,0,1))*(.12+.88*mask);bk[Math.min(3,v*4|0)].push(X*SR*.95,Y*SR*.95,.7+z*.75);}
  for(j=0;j<4;j++){var B=bk[j];if(!B.length)continue;g.fillStyle=st([198,230,255],(j+1)/4*(.42+.55*pw));g.beginPath();for(i=0;i<B.length;i+=3){g.moveTo(B[i]+B[i+2],B[i+1]);g.arc(B[i],B[i+1],B[i+2],0,TAU);}g.fill();}
  for(i=0;i<3;i++)orbit(g,i,true);
  put(g,word,.80+.20*Math.min(1,pw*1.8));}
function drawHub(g){
  var x=cx+hub.x,y=cy+hub.y,i,q,gr;g.drawImage(hubSh,cx-hubShO,cy-hubShO+16*ps,hubShO*2,hubShO*2);
  g.save();g.translate(x,y);g.scale(k,k);g.save();g.beginPath();g.arc(0,0,RI+1,0,TAU);g.clip();
  drawCore(g);
  /* mặt kính */
  g.strokeStyle="rgba(4,8,30,.38)";g.lineWidth=7;g.beginPath();g.arc(0,3,RI,0,TAU);g.stroke();
  gr=g.createLinearGradient(-100,-130,-20,-10);gr.addColorStop(0,"rgba(214,234,255,.17)");gr.addColorStop(1,"rgba(214,234,255,0)");g.fillStyle=gr;g.beginPath();g.arc(0,0,146,Math.PI*.94,Math.PI*1.62);g.quadraticCurveTo(-60,-70,-144,24);g.fill();
  g.restore();g.restore();
  g.drawImage(ringSp,x-ringO,y-ringO,ringO*2,ringO*2);
  /* đèn cổng, ánh sáng dẫn đường */
  var R=RO*k;
  for(i=0;i<8;i++){q=port[i];
    if(q.lit>.02){g.lineCap="round";g.lineWidth=5*k;g.strokeStyle=st([134,198,250],q.lit);g.beginPath();g.arc(x,y,(RO+RI)/2*k,q.a-.075,q.a+.075);g.stroke();}
    g.save();g.translate(x,y);g.rotate(q.a-HP);var y1=R+18*ps;
    if(q.hot>.01){gr=g.createLinearGradient(0,y1-10*ps,0,y1+58*ps);gr.addColorStop(0,st(C.sky,.55*q.hot));gr.addColorStop(1,st(C.sky,0));g.fillStyle=gr;g.beginPath();g.moveTo(-11*ps,y1-12*ps);g.lineTo(11*ps,y1-12*ps);g.lineTo(22*ps,y1+58*ps);g.lineTo(-22*ps,y1+58*ps);g.closePath();g.fill();}
    var l=Math.max(q.lit,q.hot);g.fillStyle=l>.02?st(mx([120,140,176],mx(C.sky,[120,200,255],.35),l)):"rgb(120,140,176)";
    g.beginPath();g.arc(-19*ps,y1-9*ps,2.2*ps,0,TAU);g.arc(19*ps,y1-9*ps,2.2*ps,0,TAU);g.fill();g.restore();
    if(q.flash>0){var f=q.flash,e2=1-f;g.strokeStyle="rgba(255,255,255,"+f*.9+")";g.lineWidth=(RO-RI)*k*.5;g.lineCap="round";g.beginPath();g.arc(x,y,(RO+RI)/2*k,q.a+.1+e2*.75,q.a+.16+e2*1.05);g.stroke();g.beginPath();g.arc(x,y,(RO+RI)/2*k,q.a-.16-e2*1.05,q.a-.1-e2*.75);g.stroke();}}
  /* bảy đèn ở mép dưới, mỗi nhóm một đèn, thứ tự như hàng dây */
  g.lineCap="round";for(i=0;i<7;i++){var an=HP+(3-i)*.135,lt=pl[i].lit;g.strokeStyle="rgba(5,9,30,.55)";g.lineWidth=6.4*k;g.beginPath();g.arc(x,y,(RO+RI)/2*k,an-.036,an+.036);g.stroke();
    g.strokeStyle=st(mx([92,116,178],[176,224,255],lt));g.lineWidth=(3.4+lt)*k;g.stroke();}
}
function rail(g){if(lay==="phone")return;var x0=6,x1=W-6,h=9;g.save();var gr=g.createLinearGradient(0,railY-h/2,0,railY+h/2);gr.addColorStop(0,"#5a73b6");gr.addColorStop(.3,"#2d3d78");gr.addColorStop(1,"#182148");
  g.fillStyle=C.dark?"rgba(0,4,24,.2)":"rgba(23,45,100,.07)";rr(g,x0+2,railY-h/2+7,x1-x0-4,h,5);g.fill();g.fillStyle=gr;rr(g,x0,railY-h/2,x1-x0,h,h/2);g.fill();g.restore();}
function grommet(g,p){var on=p.lit;g.save();g.translate(p.ax,railY+7);g.fillStyle=cross(g,PORC,11*ps,-.55);rr(g,-11*ps,-7,22*ps,14,5,2);g.fill();g.strokeStyle="rgba(23,35,79,.42)";g.lineWidth=1;g.stroke();
  g.fillStyle=on>.02?st(mx([120,140,176],mx(C.sky,[120,200,255],.35),on)):"rgb(120,140,176)";rr(g,-5*ps,-2.4,10*ps,3.4,1.7);g.fill();g.restore();}

/* ---------- vẽ: đầu cắm ---------- */
function plugShadow(g,p){var rs=p.st==="rest";g.save();if(rs)g.globalAlpha=.5;g.translate(p.hx+(rs?1:4),p.hy+(rs?2:p.st==="in"?9:13));g.rotate(p.a-HP);g.drawImage(shSp,-45*ps,-104*ps,90*ps,130*ps);g.restore();}
function drawPlug(g,p){var s=ps*(p.st==="drag"?1.05:1),lx=litX(p.a);
  g.save();g.translate(p.hx,p.hy);g.rotate(p.a-HP);g.scale(s,s);
  /* cổ dây */
  g.fillStyle=cross(g,NAVY,7,lx);g.beginPath();g.moveTo(-7.5,-60);g.lineTo(-5.4,-75);g.quadraticCurveTo(0,-78,5.4,-75);g.lineTo(7.5,-60);g.closePath();g.fill();
  g.strokeStyle="rgba(6,10,34,.5)";g.lineWidth=1.3;for(var i=0;i<3;i++){g.beginPath();g.moveTo(-6.4+i*.4,-65-i*3.6);g.lineTo(6.4-i*.4,-65-i*3.6);g.stroke();}
  /* đầu kim loại */
  g.fillStyle=cross(g,STEEL,10,lx);g.beginPath();g.roundRect(-10,-18,20,18,[0,0,2,2]);g.fill();g.strokeStyle="rgba(23,35,79,.55)";g.lineWidth=.9;g.stroke();
  g.fillStyle="#17234f";g.fillRect(-6.8,-10.5,4.6,4.6);g.fillRect(2.2,-10.5,4.6,4.6);g.fillStyle="rgba(255,255,255,.65)";g.fillRect(-9,-2.4,18,1);
  /* thân sứ trắng */
  g.beginPath();g.roundRect(-17,-62,34,46,[11,11,6,6]);g.fillStyle=cross(g,PORC,17,lx);g.fill();g.strokeStyle="rgba(23,35,79,.38)";g.lineWidth=1;g.stroke();
  g.fillStyle=p.lit>.02?st(mx([140,160,196],C.sky,p.lit)):"rgb(140,160,196)";g.fillRect(-16.4,-22.6,32.8,2.6);
  /* mặt kính có biểu tượng, luôn đứng thẳng */
  g.translate(0,-42);g.fillStyle="rgba(23,35,79,.25)";g.beginPath();g.arc(0,0,14.2,0,TAU);g.fill();
  var c=p.lit>0?st(mx([36,48,96],mx(C.dark?rgb("#2f62ab"):C.sky,[36,48,96],.12),p.lit)):"#243060";g.fillStyle=c;g.beginPath();g.arc(0,0,13.2,0,TAU);g.fill();
  g.rotate(HP-p.a);g.strokeStyle="rgba(255,255,255,.28)";g.lineWidth=1.2;g.beginPath();g.arc(0,0,12.2,-2.7,-.9);g.stroke();
  g.scale(.74,.74);g.translate(-12,-12);g.strokeStyle="#fff";g.lineWidth=2.15;g.lineCap="round";g.lineJoin="round";g.stroke(G[p.i].path);
  g.restore();}

function draw(){if(!ringSp)return;var g=low.g,h=top.g,i,p;g.clearRect(0,0,W,H);h.clearRect(0,0,W,H);
  for(i=0;i<7;i++)if(pl[i].st!=="rest"){sleek(pl[i]);shade(g,pl[i]);}
  for(i=0;i<7;i++){p=pl[i];if(p.st!=="rest"){cable(p.over?h:g,p);if(p.over)grommet(h,p);}}
  rail(g);if(lay!=="phone")for(i=0;i<7;i++)grommet(g,pl[i]);
  drawHub(g);traffic(g);
  for(i=0;i<7;i++){p=pl[i];plugShadow(p.st==="rest"?h:g,p);}
  for(i=0;i<7;i++)if(!drag||drag.i!==i)drawPlug(h,pl[i]);if(drag)drawPlug(h,pl[drag.i]);}

/* ---------- vòng lặp ---------- */
function levels(dt){var i,p,q,n=order.length,want=charge(n);tone+=clamp(want-tone,-dt*.9,dt*.9);orbT+=dt*(.55+.75*tone+hub.think*2.2);
  for(i=0;i<7;i++){p=pl[i];var on=p.st==="in"?1:0;p.lit+=clamp(on-p.lit,-dt*5,dt*4);}
  for(i=0;i<8;i++){q=port[i];var w=q.by>=0&&pl[q.by].st==="in"?1:0;q.lit+=clamp(w-q.lit,-dt*4,dt*2.4);
    var hw=drag&&drag.live?(i===hotP?1:q.by<0?.32+.12*Math.sin(simT*5):0):peekI>=0&&pl[peekI].port<0&&i===HOME[peekI]&&q.by<0?.7:q.by>=0&&pl[q.by].st==="fly"?.8:0;q.hot+=(hw-q.hot)*(1-Math.exp(-12*dt));q.flash=Math.max(0,q.flash-dt*2.3);}}
var lp=CN.loop(function(dt){var i,p;simT+=dt;wind=1;
  if(!touched){if(auto<1){var vb=root.getBoundingClientRect();if(vb.top+cy<innerHeight-30&&vb.top+cy>0)auto+=dt;}if(auto>.9&&auto<30&&!order.length){auto=100;plug(0);}
    if(order.length){nudge+=dt;if(nudge>3.6){nudge=0;p=pl[1];if(p.st==="free"){p.px[N]-=2.6;p.px[N-1]-=1.2;}}}}
  for(i=0;i<7;i++){moveP(pl[i],dt);reel(pl[i],dt);}
  /* chuột lướt qua thì dây đung đưa theo tay */
  if(ptr.on>0&&!drag){ptr.on-=dt;for(i=0;i<7;i++){p=pl[i];if(p.st!=="free"&&p.st!=="in")continue;for(var j=2;j<(p.st==="free"?N+1:N-3);j++){var dx=p.x[j]-ptr.x,dy=p.y[j]-ptr.y,d2=dx*dx+dy*dy;if(d2<1300){var w=(1-d2/1300)*(j>N-2?.03:.10);p.px[j]-=ptr.vx*dt*w;p.py[j]-=ptr.vy*dt*w*.5;}}}ptr.vx*=.8;ptr.vy*=.8;}
  acc=Math.min(acc+dt,.05);while(acc>=STEP){acc-=STEP;for(i=0;i<7;i++)solve(pl[i]);hub.vx+=(-900*hub.x-34*hub.vx)*STEP;hub.vy+=(-900*hub.y-34*hub.vy)*STEP;hub.x+=hub.vx*STEP;hub.y+=hub.vy*STEP;}
  levels(dt);if(!act.length)hub.think=0;draw();});
function settle(){if(!W)return;var w=wind,i,n;wind=0;hub.x=hub.y=hub.vx=hub.vy=0;for(n=0;n<260;n++)for(i=0;i<7;i++){solve(pl[i]);}
  for(i=0;i<7;i++){for(var j=0;j<=N;j++){pl[i].px[j]=pl[i].x[j];pl[i].py[j]=pl[i].y[j];}}wind=w;if(!lp.on)freeze();}
function freeze(){tone=charge(order.length);hub.think=0;for(var i=0;i<7;i++)pl[i].lit=pl[i].st==="in"?1:0;port.forEach(function(q,j){q.lit=q.by>=0&&pl[q.by].st==="in"?1:0;q.flash=0;q.hot=drag&&drag.live?(j===hotP?1:q.by<0?.35:0):peekI>=0&&j===HOME[peekI]&&q.by<0?.7:0;});}

/* ---------- kéo bằng tay ---------- */
function at(e){var b=root.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};}
function hit(x,y){for(var i=0;i<7;i++){var p=pl[i];if(p.st!=="free"&&p.st!=="in")continue;var a=x-(p.hx-Math.cos(p.a)*38*ps),b=y-(p.hy-Math.sin(p.a)*38*ps),u=a*Math.cos(p.a)+b*Math.sin(p.a),v=-a*Math.sin(p.a)+b*Math.cos(p.a);if(Math.abs(u)<44*ps&&Math.abs(v)<25*ps)return i;}return -1;}
root.addEventListener("pointerdown",function(e){if(e.button||drag||e.target.closest("button"))return;var m=at(e),i=hit(m.x,m.y);if(i<0)return;e.preventDefault();touch();
  drag={i:i,sx:m.x,sy:m.y,x:m.x,y:m.y,live:false,id:e.pointerId,vx:0,vy:0,t:e.timeStamp};try{root.setPointerCapture(e.pointerId);}catch(_){}root.style.cursor="grabbing";});
root.addEventListener("pointermove",function(e){var m=at(e),dt=Math.max(.004,(e.timeStamp-ptr.t)/1000);
  if(!drag){if(e.pointerType==="mouse"){if(ptr.x>-900){ptr.vx=clamp((m.x-ptr.x)/dt,-1600,1600);ptr.vy=clamp((m.y-ptr.y)/dt,-1600,1600);ptr.on=.12;}ptr.x=m.x;ptr.y=m.y;ptr.t=e.timeStamp;root.style.cursor=!e.target.closest("button")&&hit(m.x,m.y)>=0?"grab":"";}return;}
  if(e.pointerId!==drag.id)return;var p=pl[drag.i],d=Math.hypot(m.x-drag.sx,m.y-drag.sy);
  drag.vx=lerp(drag.vx,(m.x-drag.x)/dt,.4);drag.vy=lerp(drag.vy,(m.y-drag.y)/dt,.4);drag.x=m.x;drag.y=m.y;ptr.t=e.timeStamp;ptr.x=m.x;ptr.y=m.y;
  if(!drag.live&&d>(p.st==="in"?16:6)){drag.live=true;if(p.port>=0){var nm=G[drag.i].name;release(drag.i);live.textContent="Đã rút "+nm+". "+count();}p.st="drag";p.over=!p.rest;}
  if(drag.live&&!lp.on){for(var n=0;n<10;n++){moveP(p,1/60);reel(p,1/60);solve(p);solve(p);}freeze();draw();}});
function up(e){if(!drag||e.pointerId!==drag.id)return;var o=drag,p=pl[o.i];drag=null;root.style.cursor="";
  if(!o.live){if(e.type==="pointerup"){if(p.port>=0)unplug(o.i);else plug(o.i);}return;}
  var h=hotP;hotP=-1;if(h>=0&&e.type==="pointerup"&&port[h].by<0){plug(o.i,h);return;}
  if(lp.on){var kv=e.timeStamp-ptr.t>80?0:1;drop(p,clamp(o.vx*kv,-900,900),clamp(o.vy*kv,-900,900));}else{p.st="free";place(p);settle();draw();}}
root.addEventListener("pointerup",up);root.addEventListener("pointercancel",up);
root.addEventListener("pointerleave",function(){ptr.x=-999;ptr.on=0;});
root.addEventListener("touchstart",function(e){if(e.target.closest("button")||!e.touches[0])return;var m=at(e.touches[0]);if(hit(m.x,m.y)>=0)e.preventDefault();},{passive:false});

/* ---------- khởi động ---------- */
refresh();layout(root.clientWidth||1152);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(W)layout(W);});
return {
  start:function(){acc=0;tip();lp.start();},
  stop:function(){lp.stop();},
  still:function(){lp.stop();drag=null;pl.forEach(function(p){if(p.st!=="in"&&p.st!=="free"&&p.st!=="rest"){var was=p.port>=0;place(p);if(was&&!isOn(p.i))arrived(p);}});
    if(!order.length&&!touched)plug(0);tip();setStep(-1);settle();draw();},
  resize:function(w){layout(w);},
  /* cho trang thử: đọc trạng thái */
  state:function(){return {order:order.slice(),focus:focus,mode:mode,combo:combo&&combo.text,st:pl.map(function(p){return p.st;})};}
};
});
