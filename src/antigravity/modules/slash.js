/* ===== Cảnh "slash": bàn phím lệnh và hai bình hạn mức =====
   Trái: 15 phím lệnh, bốn hàng. Phải: cỗ máy nước 3D (three.js). Đồng hồ mở vòi rót đầy hai bình Gemini và Claude;
   mỗi lệnh đặt vài cái ly dưới bình, nước từ bình chảy ra ly. Mỗi ly là một agent.
   Lượng nước chỉ để vẽ (ít, vừa, nhiều), không phải số đo: Google không công bố con số hạn mức. */
(function(){
"use strict";
var HJ=3.2,PH=1.06,Y0=PH+.09,U=(HJ-.12)/100,JX=1.74,A=1,B=.9,R=.56,WALL=.075,YP=PH+HJ+1.0;   // bình: cao, chân đế, đáy trong, đơn vị nước, vị trí, ruột bình, thành bình, ống trên cao
var LINE=62,CEIL=90;                       // vạch làm mới và chỗ đứng đầu tuần của trần tuần, theo thang 0..100 của bình
var NZ=7,STEP=.33,RC=2.02,HC=.52,YN=.9;   // vòi quanh chân đế: số vòi, góc giữa hai vòi, bán kính đặt ly, chiều cao ly, độ cao vòi

/* ---------- chữ: lấy từ bảng lệnh của cẩm nang (bang-lenh.html) ---------- */
var ROWS=[
  {t:"Chuẩn bị",s:"nói cho rõ trước khi làm",k:["grill-me","plan"]},
  {t:"Tự chạy",s:"một trợ lý làm lâu hoặc làm theo giờ",k:["goal","schedule","automation","browser"]},
  {t:"Cả đội",s:"tốn hạn mức nhanh",k:["swarm","boost","teamwork","run-workflow"]},
  {t:"Tiện ích",k:["btw","compact","learn","generative_ui","antigravity-guide"]}];
var AT=[["a","App"],["w","Web"],["c","Dòng lệnh"],["e","Trình soạn code"]];
var NOLIM="Google không ghi giới hạn",PAID="Trả phí. Riêng Plus thì Google chưa nói rõ";
/* d: để làm gì, g: gói, at: gõ được ở đâu, m: câu mẫu, r: vì sao tốn chừng đó.
   v: 1 ít, 2 vừa, 3 nhiều. a: lượng nước, s: số giây chảy. f: các lượt chảy [vòi, bắt đầu, kết thúc, cỡ dòng, phần ly được rót] */
/* chú giải cho hình: ly, vạch 5 giờ, trần tuần */
var LEG=[["u",["M7 13L27 13L25 26L9 26Z","M5 4L29 4L25.500 27L8.500 27Z"],"Mỗi ly là một agent. ","Gọi cả đội thì nhiều ly cùng uống một bình."],
  ["l",["M5 14L29 14L29 28L5 28Z","M5 2L5 28L29 28L29 2","M1 14L33 14"],"Vạch làm mới. ","Tới kỳ thì nước được rót đầy lại tới đây."],
  ["r",["M5 18L29 18L29 28L5 28Z","M5 2L5 28L29 28L29 2","M5 10L29 10"],"Trần tuần của Pro, Ultra. ","Dùng tới đâu hạ tới đó, sang tuần mới lên lại."]];
var one=function(r,add){return [[3,0,1,r,add]];};
var CMD={
  "grill-me":{d:"Đọc file trước, rồi hỏi bạn từng câu một, mỗi câu kèm đáp án gợi ý.",g:"Mọi gói",at:"ace",m:"Tôi muốn mở câu lạc bộ đọc sách cho sinh viên năm nhất",v:1,a:4,s:1.5,f:one(.036,.6),r:"Nó đọc file rồi hỏi bạn, chưa làm gì nhiều nên uống ít."},
  plan:{d:"Chỉ đọc, viết bản kế hoạch rồi chờ bạn bấm Proceed mới bắt tay làm.",g:"Mọi gói",at:"ace",m:"Xếp lại thư mục giáo trình theo từng học kỳ",v:1,a:5,s:1.7,f:one(.042,.8),r:"Nó chỉ đọc rồi viết kế hoạch, chưa bắt tay làm nên uống ít."},
  goal:{d:"Làm tiếp không dừng giữa chừng, tới khi chính nó thấy đã đủ yêu cầu.",g:NOLIM,at:"ace",m:"Đổi tên đủ 40 file bài nộp theo mẫu: mã lớp, số thứ tự",v:2,a:13,s:3.6,f:one(.06,1),again:3,r:"Uống cạn ly lại rót tiếp, tới khi nó thấy đã xong. Việc càng dài càng tốn."},
  schedule:{d:"Hẹn giờ gọi nó dậy ngay trong cuộc chat đang mở, một lần hoặc nhiều lần.",g:NOLIM,at:"ace",m:"30 phút nữa kiểm tra thư mục biên bản họp, báo tôi còn thiếu tuần nào",v:2,a:8,s:3.2,f:[[3,0,.24,.042,.33],[3,.38,.62,.042,.33],[3,.76,1,.042,.34]],r:"Mỗi lần thức dậy làm là một lần uống."},
  automation:{d:"Việc lặp lại chạy ngầm, quản lý ở tab Automations. Lịch mới tạo đang tạm dừng, phải tự bật.",g:"Chạy trên máy: Google không ghi giới hạn. Chạy trên máy chủ Google: Pro, Ultra",at:"aw",m:"Chiều thứ Sáu, gom biên bản họp trong tuần thành bảng việc phải làm",v:2,a:10,s:3.8,f:[[3,0,.18,.046,.25],[3,.27,.45,.046,.25],[3,.54,.72,.046,.25],[3,.81,1,.046,.25]],r:"Cứ tới lịch là nó chạy, mỗi lần chạy là một lần uống."},
  browser:{d:"Giao cho một agent phụ mở trang web, bấm, điền, chụp màn hình. Trên App tài khoản cá nhân thì nói bằng lời cũng được.",g:"Mọi gói",at:"ace",m:"Mở trang tuyển sinh của trường, chụp lại những chỗ hiển thị lỗi",v:2,a:10,s:2.4,f:[[2,0,.7,.036,.5],[4,.2,1,.054,.9]],r:"Có thêm một agent phụ đi mở trang web, nên thành hai ly."},
  swarm:{d:"Chia việc rộng cho nhiều agent làm cùng lúc, có agent chuyên soát.",g:"Mọi gói, bản xem trước",at:"acw",m:"Soát 4 chương bài giảng, mỗi agent một chương, thêm một agent dò lại số liệu",v:3,a:24,s:2.7,f:[1,2,3,4,5].map(function(i){return [i,Math.abs(i-3)*.03,.9+Math.abs(i-3)*.05,.058,1];}),r:"Cả tổ uống cùng lúc từ một bình, nên vơi nhanh hơn hẳn một trợ lý."},
  boost:{d:"Đào sâu một bài khó, agent sau tìm lỗi của agent trước.",g:PAID,at:"ace",paid:1,m:"Tìm chỗ sai trong lời giải bài toán tối ưu ở file de-kho",v:3,a:21,s:3.6,f:[[1,0,.36,.07,1],[3,.32,.68,.07,1],[5,.64,1,.07,1]],r:"Người trước xong tới người sau, mỗi người một ly đầy."},
  teamwork:{d:"Dự án nhiều giờ tới nhiều ngày, đi theo cột mốc và có bốn chốt kiểm tra.",g:PAID,at:"ace",paid:1,m:"Dựng bộ học liệu cho cả học phần: bài giảng, bài tập, câu hỏi ôn tập",v:3,a:32,s:4.6,f:[0,1,2,3,4,5,6].map(function(i){return [i,i*.105,i*.105+.37,.062,1];}),r:"Đội đông, làm từ vài giờ tới vài ngày, nên bình vơi rất nhiều."},
  "run-workflow":{d:"Viết và chạy một kịch bản cố định cho nhiều mục giống nhau. Bạn chỉ cần tả các bước bằng lời, thường nó đưa kịch bản cho bạn duyệt trước khi chạy.",g:"Mọi gói",at:"ac",m:"Với mỗi đề cương trong thư mục, kiểm đủ 8 mục rồi ghi vào một bảng",v:3,a:24,s:3.4,f:[[0,0,.46,.056,1],[1,.03,.49,.056,1],[2,.06,.52,.056,1],[4,.48,.94,.056,1],[5,.51,.97,.056,1],[6,.54,1,.056,1]],r:"Hết đợt này tới đợt khác. Càng nhiều mục, càng nhiều ly."},
  btw:{d:"Hỏi ngang một câu trong lúc nó đang làm, không chen vào cuộc chat chính.",g:NOLIM,at:"ace",m:"Tuần 5 đang lấy tài liệu từ file nào?",v:1,a:3,s:1.3,f:[[5,0,1,.03,.6]],r:"Một ly nhỏ đặt riêng ra một góc. Cuộc chat chính không dài thêm."},
  compact:{d:"Tóm tắt cuộc chat dài để làm tiếp cho nhẹ. Không đụng tới file.",g:NOLIM,at:"ac",m:"Giữ lại danh sách chương tôi đã duyệt",v:1,a:4,s:1.6,f:one(.04,.65),r:"Uống một ngụm để tóm tắt, đổi lại các tin sau nhẹ hơn."},
  learn:{d:"Biến lời dặn, chỗ bạn vừa sửa thành quy tắc lâu dài, chờ bạn duyệt mới lưu.",g:NOLIM,at:"ace",m:"Từ nay điểm trung bình luôn làm tròn một chữ số",v:1,a:4,s:1.5,f:one(.038,.6),r:"Nó chỉ viết lại lời dặn thành quy tắc, việc ngắn nên uống ít."},
  generative_ui:{d:"Làm sơ đồ, biểu đồ, bài giải thích bấm được.",g:NOLIM,at:"a",m:"Vẽ các bước xét tốt nghiệp, bấm từng bước để xem giấy tờ cần nộp",v:2,a:9,s:2.3,f:one(.06,1),r:"Phải dựng cả một bài bấm được, nên uống nhiều hơn một câu hỏi thường."},
  "antigravity-guide":{d:"Hỏi cách dùng Antigravity, trả lời theo tài liệu chính thức.",g:NOLIM,at:"ac",m:"Làm sao đổi giao diện sang Knowledge Work?",v:1,a:4,s:1.5,f:one(.038,.6),r:"Tra tài liệu rồi trả lời, việc ngắn nên uống ít."}};
var NAMES=["Gemini","Claude"],LV=["","ít","vừa","nhiều"];

CN.module("slash",function(root){
  var T=window.THREE,el=CN.el,svg=CN.svg,css=function(n){return CN.css(root,n);};
  var clamp=CN.clamp,lerp=CN.lerp,E=CN.ease,lin=function(t){return t;};
  var P=1,cur=0,mode="";            // P: 1 là Pro trả phí, Ultra; 0 là Free, Plus. cur: bình đang dùng (0 Gemini, 1 Claude)

  /* =============== khung trang =============== */
  function seg(list,label,pick){var bs=list.map(function(t,i){return el("button",{type:"button",text:t,onclick:function(){pick(i);}});});
    return {e:el("div",{"class":"seg",role:"group","aria-label":label},bs),set:function(i){bs.forEach(function(b,j){b.setAttribute("aria-pressed",String(i===j));});}};}
  var planS=seg(["Free, Plus","Pro trả phí, Ultra"],"Gói của bạn",function(i){setPlan(i);});
  var bar=el("div",{"class":"sl-bar"},el("span",{"class":"sl-lb",text:"Gói của bạn"}),planS.e);

  var keys={},lcdT=el("span",{text:"/"}),lcd=el("div",{"class":"sl-lcd","aria-hidden":"true"},lcdT,el("i"));
  var kb=el("div",{"class":"sl-kb",role:"group","aria-label":"Bàn phím các lệnh gạch chéo"},
    ROWS.map(function(g,i){
      var row=el("div",{"class":"sl-keys"});
      g.k.forEach(function(n,j){
        if(i===3&&j===3)row.append(el("i",{"class":"sl-brk"}));
        var b=el("button",{type:"button","class":"sl-k",id:"sl-key-"+n,"aria-label":"/"+n},
          el("span",{"class":"sl-cap","aria-hidden":"true"},el("span",{"class":"sl-top"},el("span",{"class":"sl-leg"},el("i",{text:"/"}),n))));
        b.addEventListener("click",function(){press(n);});keys[n]=b;row.append(b);});
      var box=el("div",{"class":"sl-row g"+i},el("p",{"class":"sl-rt"},el("b",{text:g.t}),g.s?el("span",{text:g.s}):null),row);
      if(!i)box.append(lcd);return box;}));

  /* sân khấu và nhãn */
  var host=el("div",{"class":"sl-host"}),lines=svg("svg",{"class":"sl-lines"});
  function lead(){var p=svg("path",{"class":"ln"}),d=svg("circle",{r:3,"class":"dt"});lines.append(p,d);return {p:p,d:d,on:function(v){p.classList.toggle("on",v);d.classList.toggle("on",v);},
    to:function(x0,y0,x1,y1){p.setAttribute("d","M"+x0.toFixed(1)+" "+y0.toFixed(1)+"L"+x1.toFixed(1)+" "+y1.toFixed(1));d.setAttribute("cx",x0.toFixed(1));d.setAttribute("cy",y0.toFixed(1));}};}
  var mark=[0,1].map(function(i){return {l:lead(),e:el("div",{"class":"sl-tag mk"+i})};});
  var cupL=lead(),roof={a:lead(),b:lead(),e:el("div",{"class":"sl-tag roof",html:"trần<br>tuần"})};
  var ghost=el("div",{"class":"sl-tag ghost",text:"không có trong gói này"}),cupT=el("div",{"class":"sl-tag cup"}),ckT=el("div",{"class":"sl-tag ck"});
  /* mặt đồng hồ: vòng 12 giờ hoặc vòng 7 ngày */
  var arcs=[],ck=svg("svg",{"class":"sl-ck",viewBox:"-50 -50 100 100"}),ckH=svg("g",{"class":"h"}),ckW=svg("g",{"class":"w"}),sweep=svg("path",{"class":"sw"}),hand=svg("path",{"class":"hd",d:"M0 7L0 -31"});
  function pol(r,a){return (r*Math.sin(a)).toFixed(2)+" "+(-r*Math.cos(a)).toFixed(2);}
  (function(){var i,a;ck.append(svg("circle",{r:46,"class":"f"}),ckH,ckW);ckH.append(sweep);
    for(i=0;i<12;i++){a=i*Math.PI/6;ckH.append(svg("path",{"class":i%3?"tk":"tk b",d:"M"+pol(i%3?39:36,a)+"L"+pol(43,a)}));}ckH.append(hand,svg("circle",{r:4,"class":"pin"}));
    for(i=0;i<7;i++){a=i*Math.PI*2/7;var p=svg("path",{d:"M"+pol(35,a+.09)+"A35 35 0 0 1 "+pol(35,a+Math.PI*2/7-.09)});arcs.push(p);ckW.append(p);}
    ckW.append(svg("text",{y:2,text:"7"}),svg("text",{y:17,"class":"s",text:"ngày"}));})();
  var ov=el("div",{"class":"sl-ov","aria-hidden":"true"},lines,ck,ckT,mark[0].e,mark[1].e,roof.e,ghost,cupT);
  var caps=NAMES.map(function(n,i){return el("button",{type:"button","class":"sl-cp",onclick:function(){pickJar(i);}},el("b",{text:n}),el("em",{text:"đang dùng"}),el("span"));});
  var stage=el("div",{"class":"sl-stage"},host,ov,el("div",{"class":"sl-caps",role:"group","aria-label":"Cuộc chat đang dùng model của bên nào"},caps));

  /* lệnh này rút chừng nào, và hai nút tua */
  var drops=[0,1,2].map(function(){return svg("svg",{viewBox:"0 0 24 30"},svg("path",{d:"M12 1.5C16 8 22 13.500 22 19A10 9.800 0 0 1 2 19C2 13.500 8 8 12 1.500Z"}));});
  var lvT=el("b"),lvE=el("p",{"class":"sl-lv"},el("span",{"class":"sl-lb",text:"Lệnh này rút"}),el("span",{"class":"sl-dr","aria-hidden":"true"},drops),lvT);
  var res=el("p",{"class":"sl-res","aria-live":"polite"});
  var b5=el("button",{type:"button","class":"btn go",id:"sl-5h",text:"Tua 5 giờ",onclick:function(){rewind(0);}}),bw=el("button",{type:"button","class":"btn",id:"sl-week",text:"Tua một tuần",onclick:function(){rewind(1);}});
  var act=el("div",{"class":"sl-act"},el("div",{"class":"sl-ctl"},lvE,el("div",{"class":"sl-btns"},b5,bw)),res,el("p",{"class":"note",text:"Hình minh họa, Google không công bố số."}));

  /* khung thông tin: mọi bản chữ nằm chồng cùng một ô nên chiều cao không đổi khi bấm */
  var panes={},paneBox=el("div",{"class":"sl-panes"});
  function pane(id,kids){var p=el("div",{"class":"sl-pane"},kids);panes[id]=p;paneBox.append(p);}
  pane("_intro",[el("p",{"class":"sl-h",text:"Trợ lý làm nhiều thì bình vơi nhiều"}),el("p",{"class":"use",text:"Google trừ hạn mức theo khối lượng việc trợ lý làm, không đếm số lần bạn bấm lệnh. Bấm thử một phím ở mỗi hàng rồi nhìn dòng nước."}),
    el("ul",{"class":"sl-key3"},LEG.map(function(l){return el("li",{},svg("svg",{viewBox:"0 0 34 30","aria-hidden":"true"},l[1].map(function(d,i){return svg("path",{d:d,"class":l[0]+i});})),el("span",{},el("b",{text:l[2]}),l[3]));}))]);
  ROWS.forEach(function(g,i){g.k.forEach(function(n){var c=CMD[n];
    pane(n,[el("p",{"class":"sl-h",text:"/"+n}),el("p",{"class":"use",text:c.d}),
      el("dl",{"class":"sl-dl"},el("dt",{text:"Gói"}),el("dd",{"class":c.paid?"pay":"",text:c.g}),el("dt",{text:"Gõ được ở"}),
        el("dd",{"class":"sl-at"},AT.map(function(a){var ok=c.at.indexOf(a[0])>=0;return el("span",{"class":ok?"ok":"no"},a[1],ok?null:el("span",{"class":"sr",text:" (không gõ được)"}));}))),
      el("p",{"class":"sl-say"},el("span",{"class":"sr",text:"Câu mẫu: "}),el("code",{text:"/"+n})," "+c.m)]);});});
  var info=el("div",{"class":"sl-info"},paneBox);
  var cable=svg("svg",{"class":"sl-cable","aria-hidden":"true"}),cb=[0,1,2].map(function(i){return svg("path",{"class":"c"+i,pathLength:i===2?100:null});});cable.append.apply(cable,cb);
  root.append(cable,bar,kb,stage,act,info);

  var curPane=null,curKey=null,offT=null;
  function show(id){if(curPane){curPane.classList.remove("on");}curPane=panes[id];curPane.classList.add("on");}
  function say(t){res.textContent=t;}
  function gauge(v,lock){lvE.className="sl-lv v"+v;drops.forEach(function(d,i){d.classList.toggle("on",i<v);});lvT.textContent=lock?"không chảy":LV[v]||"chưa rút";}
  function latch(n){if(curKey){curKey.classList.remove("cur");curKey.removeAttribute("aria-current");}curKey=keys[n];curKey.classList.add("cur");curKey.setAttribute("aria-current","true");
    var s="/"+n;if(offT)offT();offT=CN.tween({dur:.1+n.length*.018,ease:lin,step:function(k){lcdT.textContent=s.slice(0,Math.max(1,Math.round(s.length*k)));}});}

  /* =============== sân khấu 3D =============== */
  var AZ=-.07,EL=.17,s=CN.scene3d(host,{fov:26,az:AZ,el:EL,dist:15.6,target:[0,2.5,0],minEl:.03,maxEl:.7,aspect:1.14,fit:1,env:.9,label:"Hai bình nước tượng trưng cho hạn mức Gemini và hạn mức Claude"});
  var scene=s.scene,cam=s.camera,GL={blending:5,blendSrc:201,blendDst:201,blendEquation:100,blendSrcAlpha:200,blendDstAlpha:201}; // cộng ánh sáng, giữ nguyên độ trong của nền
  function col(n){return new T.Color(css(n));}
  function mix(a,b,t){return a.clone().lerp(b,t);}
  var cSky=col("--sky"),cLo=col("--sky-lo"),cSun=col("--sun"),cInk=col("--ink"),cIn2=col("--ink-2"),cPan=col("--panel"),cBg=col("--bg");
  /* nước: sáng ở mặt, sâu dần xuống đáy. Gemini xanh, Claude trắng bạc */
  var WC=[{hi:mix(cSky,cInk,.18),mid:mix(cSky,cLo,.74),lo:mix(cLo,cBg,.68)},{hi:mix(cIn2,cInk,.55),mid:mix(cIn2,cPan,.4),lo:mix(cIn2,cBg,.8)}];
  var kl=new T.DirectionalLight("#ffffff",1.8);kl.position.set(-3,8,7);scene.add(kl);
  var fl=new T.DirectionalLight(cSky,.9);fl.position.set(6,2,4);scene.add(fl);

  /* vật thể tiện theo chu vi chữ nhật bo góc. prof: [thụt vào, y, pháp tuyến ra ngoài, pháp tuyến y] */
  function per(a,b,r,n){var o=[],i,j;for(i=0;i<4;i++)for(j=0;j<=n;j++){var th=(i+j/n)*Math.PI/2,c=Math.cos(th),q=Math.sin(th);
      o.push([(i===0||i===3?1:-1)*(a-r)+c*r,(i<2?1:-1)*(b-r)+q*r,c,q]);}return o;}
  function geo(po,no,uv,ix,ex){var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(po,3));g.setAttribute("normal",new T.Float32BufferAttribute(no,3));if(uv)g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    for(var k in ex||{})g.setAttribute(k,new T.Float32BufferAttribute(ex[k][0],ex[k][1]));g.setIndex(ix);return g;}
  function loft(a,b,r,n,prof,capB,capT){var Q=per(a,b,r,n),m=Q.length,po=[],no=[],uv=[],ix=[],i,k;
    prof.forEach(function(f,k){for(i=0;i<=m;i++){var p=Q[i%m];po.push(p[0]-p[2]*f[0],f[1],p[1]-p[3]*f[0]);no.push(p[2]*f[2],f[3],p[3]*f[2]);uv.push(i/m,k/(prof.length-1));}});
    for(k=0;k<prof.length-1;k++)for(i=0;i<m;i++){var x=k*(m+1)+i,y=x+m+1;ix.push(x,y,x+1,x+1,y,y+1);}
    function cap(f,up){var o=po.length/3;po.push(0,f[1],0);no.push(0,up,0);uv.push(.5,.5);
      for(i=0;i<=m;i++){var p=Q[i%m];po.push(p[0]-p[2]*f[0],f[1],p[1]-p[3]*f[0]);no.push(0,up,0);uv.push(0,0);}
      for(i=1;i<=m;i++)up>0?ix.push(o,o+i+1,o+i):ix.push(o,o+i,o+i+1);}
    if(capB)cap(prof[0],-1);if(capT)cap(prof[prof.length-1],1);return geo(po,no,uv,ix);}
  function add(g,m,to,ro){var o=new T.Mesh(g,m);if(ro)o.renderOrder=ro;(to||scene).add(o);return o;}
  var CS="\n#include <colorspace_fragment>\n}";

  /* --- thủy tinh --- */
  function glass(k,st){return new T.ShaderMaterial(Object.assign({uniforms:{uEdge:{value:cSky},uInk:{value:cInk},uK:{value:k},uSt:{value:st==null?1:st}},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:"varying vec3 n,w;void main(){vec4 p=vec4(position,1.);vec3 q=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;q=mat3(instanceMatrix)*q;\n#endif\np=modelMatrix*p;n=normalize(mat3(modelMatrix)*q);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:"varying vec3 n,w;uniform vec3 uEdge,uInk;uniform float uK,uSt;float sb(float a,float c,float d){return smoothstep(d,d*.45,abs(a-c));}void main(){vec3 e=normalize(cameraPosition-w),m=normalize(n);if(dot(m,e)<0.)m=-m;float fr=1.-clamp(dot(m,e),0.,1.);vec3 r=reflect(-e,m);float an=atan(r.x,r.z);"+
      "vec3 c=uEdge*(.004+pow(fr,4.2)*uK);float lit=gl_FrontFacing?1.:.35;c+=uInk*uSt*lit*(sb(an,-1.02,.17)*.12+sb(an,-.60,.05)*.08+sb(an,1.45,.09)*.10)*smoothstep(-.9,.1,r.y+.35);gl_FragColor=vec4(c,1.);"+CS},GL));}
  function wall(h,rim){var p=[[-WALL+.05,-.02,.7,-.7],[-WALL,.04,1,0]];for(var i=1;i<=5;i++)p.push([-WALL,.04+(h-.02)*i/5,1,0]);
    return p.concat([[-WALL-rim*.8,h+.06,.9,.2],[-WALL-rim,h+.1,.7,.7],[-WALL*.5,h+.13,0,1],[.01,h+.1,-.7,.7],[0,h+.05,-1,0],[0,.02,-1,0]]);}
  var jarG=loft(A,B,R,16,wall(HJ,.045));

  /* --- kim loại: đế chung, chân bình, ống trên cao --- */
  var metal=new T.MeshPhysicalMaterial({color:mix(cPan,cLo,.3),roughness:.3,metalness:.7,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:1.15});
  var bright=new T.MeshPhysicalMaterial({color:mix(cInk,cSky,.4),roughness:.24,metalness:.85,clearcoat:.8,envMapIntensity:1.2});
  var plate=add(loft(3.76,1.86,.95,18,[[.06,-.3,.7,-.7],[0,-.24,1,0],[0,-.1,1,0],[.03,-.05,.7,.7],[.1,-.02,.3,.95],[.16,0,.1,1]],true,true),metal);plate.position.z=.72;
  var ledM=new T.MeshBasicMaterial({color:cSky.clone(),toneMapped:false}),led=add(loft(3.765,1.865,.955,18,[[0,-.19,1,0],[0,-.155,1,0]]),ledM);led.position.z=.72;
  /* quầng sáng dưới đế */
  var fu={uC:{value:cSky},uX:{value:-JX},uG:{value:0}};
  var flo=add(new T.PlaneGeometry(15,11),new T.ShaderMaterial(Object.assign({uniforms:fu,transparent:true,depthWrite:false,vertexShader:"varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 p;uniform vec3 uC;uniform float uX,uG;void main(){vec2 q=vec2(max(0.,abs(p.x)-2.7),max(0.,abs(p.y)-1.));float d=length(q),f=smoothstep(4.2,.6,length(p*vec2(.62,.9)));float a=.24*exp(-max(0.,d-.8)*1.7)*f+uG*.12*exp(-length(vec2(p.x-uX,p.y))*.6)*f;gl_FragColor=vec4(uC*a,1.);"+CS},GL)),null,1);
  flo.rotation.x=-Math.PI/2;flo.position.set(0,-.32,.72);

  /* --- nước trong bình: thành bên và mặt nước cùng gợn một nhịp sóng --- */
  var tm={value:0},WAVE="float wv(vec2 p){return sin(p.x*2.7+uT*1.6)*.5+sin(p.y*3.1-uT*1.25+p.x*1.3)*.34+sin((p.x-p.y)*5.4+uT*2.5)*.16;}float hw(vec2 p){float r=length(p);return wv(p)*uA+sin(r*13.-uT*11.)*exp(-r*2.1)*uP*.035;}\n";
  var watG=(function(){var Q=per(A-.035,B-.035,R-.03,12),m=Q.length,po=[],no=[],tp=[],ix=[],i,j,N=9;
    for(j=0;j<2;j++)for(i=0;i<=m;i++){var p=Q[i%m];po.push(p[0],j,p[1]);no.push(p[2],0,p[3]);tp.push(0);}
    for(i=0;i<m;i++)ix.push(i,i+m+1,i+1,i+1,i+m+1,i+m+2);
    var o=po.length/3;for(j=0;j<=N;j++)for(i=0;i<=m;i++){var q=Q[i%m],f=j/N;po.push(q[0]*f,1,q[1]*f);no.push(0,1,0);tp.push(1);}
    for(j=0;j<N;j++)for(i=0;i<m;i++){var a=o+j*(m+1)+i,b=a+m+1;ix.push(a,a+1,b,b,a+1,b+1);}
    return geo(po,no,null,ix,{aTop:[tp,1]});})();
  function water(c){return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uT:tm,uL:{value:1},uA:{value:.02},uP:{value:0},uF:{value:0},uHi:{value:c.hi},uMid:{value:c.mid},uLo:{value:c.lo},uInk:{value:cInk}},
    vertexShader:"attribute float aTop;uniform float uT,uL,uA,uP;varying vec3 n,w,l;varying float tp;\n"+WAVE+"void main(){vec3 q=position;float a=position.y*min(1.,uL*5.);q.y=position.y*uL+a*hw(q.xz);n=normal;if(aTop>.5){float d=.03,h=hw(q.xz);n=normalize(vec3(h-hw(q.xz+vec2(d,0.)),d,h-hw(q.xz+vec2(0.,d))));}l=q;tp=aTop;vec4 p=modelMatrix*vec4(q,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:"uniform float uT,uL,uF;uniform vec3 uHi,uMid,uLo,uInk;varying vec3 n,w,l;varying float tp;float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n"+
      "void main(){vec3 e=normalize(cameraPosition-w),m=normalize(n);if(dot(m,e)<0.)m=-m;float nv=clamp(dot(m,e),0.,1.);vec3 c;\n"+
      "if(tp>.5){float fr=pow(1.-nv,2.2);c=mix(uMid,uHi,.55+fr*.45);vec3 r=reflect(-e,m);c+=uInk*(smoothstep(.52,.75,dot(r,normalize(vec3(-.45,.75,-.4))))*.45+fr*.12);if(!gl_FrontFacing)c=mix(c,uMid,.5);}\n"+
      "else{float d=max(0.,uL-l.y);c=mix(uHi,uMid,smoothstep(0.,.6,d));c=mix(c,uLo,smoothstep(.35,2.,d));c*=mix(.58,1.1,smoothstep(.02,.72,nv));c+=uHi*pow(1.-nv,6.)*.55;\n"+
      "float u=abs(m.x)>abs(m.z)?l.z+3.:l.x;float a=sin(u*5.+sin(l.y*2.6+uT*.7)*1.5+uT*.4),b=sin(u*3.4-l.y*4.2+sin(u*2.7-uT*.5)*1.7),g=sin(l.y*3.1+u*2.1-uT*.9);\n"+
      "float web=smoothstep(.17,.0,abs(a+b+g)/3.);c+=uHi*web*.20*exp(-d*.75);\n"+
      "vec2 cp=vec2(u*7.,l.y*4.5-uT*(1.3+uF*1.5)),id=floor(cp);cp.y+=h1(vec2(id.x,3.))*1.;id=floor(cp);vec2 q=fract(cp)-vec2(.3+.4*h1(id),.5);float br=.07+.10*h1(id+7.);float bub=step(.86-uF*.3,h1(id+1.7))*smoothstep(br+.05,br,length(q*vec2(1.,1.55)))*smoothstep(.0,.25,d);\n"+
      "c+=uInk*bub*(.10+.22*uF);c+=uInk*smoothstep(.045,.0,abs(d-.02))*.55;}gl_FragColor=vec4(c,1.);"+CS});}

  /* --- dòng nước: ống cong, chỉ hiện đoạn giữa đuôi và đầu --- */
  function tube(fn,seg,ra){var po=[],no=[],t=[],ix=[],i,j;for(i=0;i<=seg;i++){var k=i/seg,c=fn(k),c2=fn(k+.01),dy=c2[1]-c[1],dz=c2[2]-c[2],L=Math.hypot(dy,dz)||1,nx=[1,0,0],nn=[0,-dz/L,dy/L];
      for(j=0;j<=ra;j++){var a=j/ra*Math.PI*2,x=Math.cos(a),y=Math.sin(a);po.push(c[0],c[1],c[2]);no.push(nx[0]*x+nn[0]*y,nx[1]*x+nn[1]*y,nx[2]*x+nn[2]*y);t.push(k);}}
    for(i=0;i<seg;i++)for(j=0;j<ra;j++){var q=i*(ra+1)+j,r=q+ra+1;ix.push(q,r,q+1,q+1,r,r+1);}return geo(po,no,null,ix,{aT:[t,1]});}
  function jet(inst){return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uT:tm,uHi:{value:WC[0].hi},uMid:{value:WC[0].mid},uInk:{value:cInk},uS:{value:new T.Vector4(0,0,.1,0)},uY:{value:-9}},
    vertexShader:"attribute float aT;"+(inst?"attribute vec4 iS;":"uniform vec4 uS;")+"uniform float uT;varying vec3 n,w;varying float x;varying vec4 S;void main(){S="+(inst?"iS":"uS")+";x=aT;float r=S.z*(1.12-.3*aT+.07*sin(aT*17.-uT*21.+S.w*5.)+.35*smoothstep(.06,.0,S.x-aT)*step(S.x,.99));vec4 p=vec4(position+normal*r,1.);vec3 q=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;q=mat3(instanceMatrix)*q;\n#endif\np=modelMatrix*p;n=normalize(mat3(modelMatrix)*q);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:"uniform float uT,uY;uniform vec3 uHi,uMid,uInk;varying vec3 n,w;varying float x;varying vec4 S;void main(){if(x>S.x||x<S.y||w.y<uY)discard;vec3 e=normalize(cameraPosition-w),m=normalize(n);float nv=abs(dot(m,e));vec3 c=mix(uHi,uMid,smoothstep(.2,.95,nv)*.75);c+=uInk*(pow(1.-nv,3.)*.3+smoothstep(.6,1.,sin(x*17.-uT*21.+S.w*5.))*.2*nv);gl_FragColor=vec4(c,1.);"+CS});}

  /* --- hai bình --- */
  function radAt(Q,a){var b=null,d=9;Q.forEach(function(p){var q=Math.abs(Math.atan2(p[0],p[1])-a);if(q<d){d=q;b=p;}});return Math.hypot(b[0],b[1]);}
  var FA=1.24,FB=1.12,FR=.86,footG=loft(FA,FB,FR,18,[[-.1,0,.8,.6],[-.1,.05,1,0],[-.03,.13,.6,.8],[0,.2,1,0],[0,PH-.22,1,0],[.04,PH-.14,.7,.7],[.14,PH-.08,.6,.8],[.16,PH-.03,.6,.8],[.2,PH,.2,1]],true,true),footQ=per(FA,FB,FR,18);
  var nozG=new T.CylinderGeometry(.055,.07,.2,18),capG=new T.TorusGeometry(.066,.02,10,24),bandG=loft(A+WALL+.012,B+WALL+.012,R+WALL,16,[[0,-.017,1,0],[0,.017,1,0]]);
  var rimG=loft(A-.03,B-.03,R-.03,16,[[0,0,1,0],[0,.085,1,0]]),lidG=loft(A-.04,B-.04,R-.03,16,[[0,.04,0,1],[0,.05,0,1]],false,true),taps=[];
  var jars=NAMES.map(function(nm,i){var g=new T.Group(),j={x:i?JX:-JX,w:LINE,c:CEIL,gh:0,cv:1,ph:0,pt:0,g:g};g.position.x=j.x;scene.add(g);
    j.met=metal.clone();j.met.transparent=true;add(footG,j.met,g);
    j.led=new T.MeshBasicMaterial({color:cSky.clone(),toneMapped:false,transparent:true});add(loft(FA+.004,FB+.004,FR+.004,18,[[0,.29,1,0],[0,.325,1,0]]),j.led,g);
    j.noz=bright.clone();j.noz.transparent=true;
    for(var k=0;k<NZ;k++){var a=(k-3)*STEP,r=radAt(footQ,a),n=add(nozG,j.noz,g);n.position.set(Math.sin(a)*(r+.05),YN,Math.cos(a)*(r+.05));n.rotation.order="YXZ";n.rotation.set(1.42,a,0);
      var t=add(capG,j.noz,g);t.position.set(Math.sin(a)*(r+.145),YN-.015,Math.cos(a)*(r+.145));t.rotation.order="YXZ";t.rotation.set(-.15,a,0);}
    j.wm=water(WC[i]);j.wat=add(watG,j.wm,g);j.wat.position.y=Y0;j.wat.frustumCulled=false;
    j.gm=glass(.42);var gl=add(jarG,j.gm,g,6);gl.position.y=PH+.02;
    j.bm=new T.ShaderMaterial(Object.assign({uniforms:{uC:{value:cInk},uO:{value:1}},transparent:true,depthWrite:false,vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 v;uniform vec3 uC;uniform float uO;void main(){gl_FragColor=vec4(uC*uO*.9*smoothstep(.36,.30,abs(fract(v.x*52.)-.5)),1.);"+CS},GL));
    add(bandG,j.bm,g,7).position.y=Y0+LINE*U;
    j.roof=new T.Group();g.add(j.roof);j.rm=new T.MeshBasicMaterial({color:cSun.clone().lerp(cInk,.06),toneMapped:false,side:T.DoubleSide,transparent:true});add(rimG,j.rm,j.roof,3);
    j.lm=new T.MeshBasicMaterial(Object.assign({color:cSun.clone(),toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide},GL));add(lidG,j.lm,j.roof,4);
    /* vòi rót từ trên xuống */
    j.pipe=bright.clone();j.pipe.transparent=true;var sg=i?1:-1,V=function(x,y){return new T.Vector3(x,y,0);};
    add(new T.TubeGeometry(new T.CatmullRomCurve3([V(sg*.4,YP),V(sg*(JX-.5),YP),V(sg*(JX-.26),YP),V(sg*(JX-.06),YP-.07),V(sg*JX,YP-.28),V(sg*JX,YP-.44)],false,"catmullrom",.35),50,.068,14),j.pipe);
    var hd=add(new T.CylinderGeometry(.115,.095,.15,28),j.pipe);hd.position.set(sg*JX,YP-.47,0);var fg=add(new T.CylinderGeometry(.1,.1,.09,28),j.pipe);fg.rotation.z=Math.PI/2;fg.position.set(sg*.98,YP,0);
    j.pm=jet(false);j.pm.uniforms.uHi.value=WC[i].hi;j.pm.uniforms.uMid.value=WC[i].mid;var y1=YP-.53;j.fall=add(tube(function(k){return [0,lerp(y1,Y0,k),0];},26,14),j.pm,g);j.fall.frustumCulled=false;j.fall.visible=false;return j;});
  var bez=add(new T.TorusGeometry(.56,.055,18,64),bright);bez.position.set(0,YP,.12);

  /* --- ly và dòng chảy: dời theo bình đang dùng --- */
  var rig=new T.Group();scene.add(rig);
  var cupG=loft(.275,.275,.275,9,[[.03,0,.5,-.8],[0,.03,1,0],[-.01,HC*.5,1,0],[-.035,HC,1,0],[-.03,HC+.025,0,1],[-.01,HC,-1,0],[.02,.05,-1,0]]);
  var cups=new T.InstancedMesh(cupG,glass(.95,1.3),NZ),cwG=new T.CylinderGeometry(.268,.236,1,30);cwG.translate(0,.5,0);
  var cwm=new T.ShaderMaterial({uniforms:{uHi:{value:WC[0].hi},uMid:{value:WC[0].mid},uInk:{value:cInk}},vertexShader:"varying vec3 n,w;varying float y;void main(){y=position.y;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);n=normal;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:"uniform vec3 uHi,uMid,uInk;varying vec3 n,w;varying float y;void main(){vec3 e=normalize(cameraPosition-w),m=normalize(n);float nv=abs(dot(m,e));vec3 c=m.y>.5?mix(uHi,uInk,.25):mix(uMid,uHi,.25+.5*y)*mix(.7,1.1,nv)+uInk*smoothstep(.9,1.,y)*.4;gl_FragColor=vec4(c,1.);"+CS});
  var cupW=new T.InstancedMesh(cwG,cwm,NZ),jm=jet(true),r0=radAt(footQ,0)+.15;
  var jetG=tube(function(k){return [0,YN-.02+k*.05-k*k*(YN-.09),lerp(r0,RC,k)];},26,10),aS=new T.InstancedBufferAttribute(new Float32Array(NZ*4),4);aS.setUsage(T.DynamicDrawUsage);jetG.setAttribute("iS",aS);
  var jets=new T.InstancedMesh(jetG,jm,NZ);cups.renderOrder=6;[cups,cupW,jets].forEach(function(m){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);rig.add(m);});
  var pop=[],fil=[],hd=[],tl=[],rd=[],csz=1;for(var q0=0;q0<NZ;q0++){pop[q0]=fil[q0]=hd[q0]=tl[q0]=0;rd[q0]=.05;}

  /* =============== trạng thái và các bước diễn =============== */
  var Q=[],clk={wk:0,p:0},used=[];
  function begin(q){if(!q.on){q.on=1;q.t=0;if(q.init)q.init();}}
  function tick(dt){var guard=0;while(Q.length&&guard++<40){var q=Q[0];begin(q);q.t+=dt;var k=q.dur?Math.min(1,q.t/q.dur):1;if(q.step)q.step((q.ease||E.inOut)(k));if(k<1)return;dt=q.t-(q.dur||0);if(Q[0]===q)Q.shift();if(q.done)q.done();}}
  function flush(){while(Q.length){var q=Q[0];begin(q);if(q.step)q.step(1);Q.shift();if(q.done)q.done();}}
  function play(st){Q=st;if(!CN.moving)freeze();redraw();}
  /* tắt chuyển động: nhảy tới kết quả, để dòng nước đứng yên cho thấy nước đi từ đâu tới đâu */
  function freeze(){flush();used.forEach(function(i){hd[i]=1;tl[i]=0;});}
  function call(f){return {dur:0,init:f};}
  function stopJets(){for(var i=0;i<NZ;i++)hd[i]=tl[i]=0;used=[];}
  function clearCups(){var p0;return {dur:pop.some(function(v){return v>.01;})?.26:0,ease:E.inOut,init:function(){p0=pop.slice();stopJets();},step:function(k){for(var i=0;i<NZ;i++)pop[i]=p0[i]*(1-k);},done:function(){for(var i=0;i<NZ;i++)pop[i]=fil[i]=0;}};}
  function setCups(ids,sz){return [call(function(){csz=sz;rig.position.x=jars[cur].x;[cwm,jm].forEach(function(m){m.uniforms.uHi.value=WC[cur].hi;m.uniforms.uMid.value=WC[cur].mid;});}),
    {dur:.3+ids.length*.05,ease:lin,step:function(k){ids.forEach(function(n,i){pop[n]=Math.max(0,E.back(clamp(k*(1+ids.length*.16)-i*.16,0,1)));});}}];}

  /* chữ trên mặt đế: ids là các ly để kẻ đường chỉ sang; null thì chữ đứng trước chính bình đang dùng */
  var tipIds=null;function tip(t,ids){cupT.textContent=t;tipIds=ids||null;}
  function low(j){return P&&j.c<.5;}
  /* bình cạn thì nói rõ phải chờ gì */
  function dryMsg(j,mid){var n=NAMES[cur],o=jars[1-cur];return (mid?"Đang làm dở thì bình "+n+" cạn. ":"Bình "+n+" đã cạn. ")+(low(j)?"Trần tuần cũng chạm đáy, phải chờ sang tuần mới.":P?"Bấm “Tua 5 giờ” để rót lại.":"Bấm “Tua một tuần” để rót lại.")+(P&&o.w>5?" Bình "+NAMES[1-cur]+" vẫn còn, vì hai bình tách riêng.":"");}

  function press(n){var c=CMD[n],j=jars[cur],lock=c.paid&&!P;flush();latch(n);show(n);
    var b=keys[n];b.classList.add("dn");setTimeout(function(){b.classList.remove("dn");},130);gauge(lock?0:c.v,lock);
    if(lock){tip("cần gói\ntrả phí");say("Lệnh này cần gói trả phí nên nước không chảy. Riêng gói Plus thì Google chưa nói rõ.");return play([clearCups()]);}
    pulse(n);var ids=[];c.f.forEach(function(f){if(ids.indexOf(f[0])<0)ids.push(f[0]);});
    tip(ids.length>1?"mỗi ly là\nmột agent":n==="btw"?"một ly\nđể riêng":"một trợ lý,\nmột ly",ids);
    var w0=j.w,c0=j.c,tot=0,h=.24/c.s,end=1,i;c.f.forEach(function(f){tot+=f[4];});
    function part(f,t){return clamp((t-f[1]-h*.8)/(f[2]-f[1]-h*.8),0,1);}
    function K(t){var v=0;c.f.forEach(function(f){v+=f[4]*part(f,t);});return v/tot;}
    if(c.a>w0){var lo=0,hi=1;for(i=0;i<24;i++){end=(lo+hi)/2;if(c.a*K(end)<w0)lo=end;else hi=end;}}   // lúc nước cạn giữa chừng
    say(w0<.5?dryMsg(j):c.a>w0?dryMsg({c:c0-w0},1):c.r);
    var st=[clearCups()].concat(setCups(ids,c.v===1?.86:1));
    if(w0>=.5)st.push({dur:c.s,ease:lin,init:function(){used=ids;c.f.forEach(function(f){rd[f[0]]=f[3];});},step:function(k){
      var t=Math.min(k,end),u=Math.min(w0,c.a*K(t)),i;j.w=w0-u;if(P)j.c=Math.max(0,c0-u);if(k>=1&&c.a>w0)j.w=0;
      ids.forEach(function(n){fil[n]=hd[n]=tl[n]=0;});
      c.f.forEach(function(f){var n=f[0];if(k>=f[1]){hd[n]=clamp((k-f[1])/h,0,1);tl[n]=Math.max(clamp((k-f[2]+h)/h,0,1),end<1?clamp((k-end)/h,0,1):0);}fil[n]+=f[4]*part(f,t);});
      if(c.again)ids.forEach(function(n){var v=fil[n]*c.again,m=v%1;fil[n]=v>=c.again-.001?1:m<.72||v<.72?m/.72:1-(m-.72)/.28;});   // uống cạn rồi rót tiếp
    },done:function(){for(i=0;i<NZ;i++)hd[i]=tl[i]=0;}});
    play(st);}

  function rewind(week){if(!P)week=1;flush();tip("");
    var live=jars.filter(function(j,i){return !i||P;}),w0,tg,c0,full=live.every(function(j){return j.w>=LINE-.01&&(!week||!P||j.c>=CEIL-.01);});
    var g=jars[cur];
    say(full?"Bình đang đầy sẵn, chưa cần tua.":week?(P?"Sang tuần mới: trần tuần lên lại chỗ cũ, nước đầy tới vạch 5 giờ.":"Sang tuần mới, bình đầy lại. Gói này không có mốc 5 giờ, cạn là chờ hết tuần."):
      low(g)?"Trần tuần đã chạm đáy nên tua 5 giờ cũng không có thêm nước. Phải chờ sang tuần mới.":g.c<LINE-.01?"Nước chỉ lên được tới trần tuần. Trong tuần càng dùng nhiều, trần càng hạ.":"Nước đầy lại tới vạch 5 giờ. Trần tuần vẫn nằm thấp, tới tuần mới mới lên lại.");
    var st=[clearCups(),{dur:week?1.5:1.2,ease:E.inOut,init:function(){clk.wk=week;clk.p=0;},step:function(k){clk.p=k;}}];
    if(week&&P)st.push({dur:.7,init:function(){c0=live.map(function(j){return j.c;});},step:function(k){live.forEach(function(j,i){j.c=lerp(c0[i],CEIL,k);});}});
    if(!full)st.push({dur:1.6,ease:lin,init:function(){w0=live.map(function(j){return j.w;});tg=live.map(function(j){return P?Math.min(LINE,j.c):LINE;});},step:function(k){live.forEach(function(j,i){if(tg[i]-w0[i]<.3)return;
        j.ph=clamp(k/.14,0,1);j.pt=clamp((k-.86)/.14,0,1);j.w=lerp(w0[i],tg[i],E.inOut(clamp((k-.1)/.86,0,1)));if(k>=1)j.ph=j.pt=0;});}});
    st.push({dur:.7,ease:E.inOut,init:function(){if(P)clk.wk=0;clk.p=P?0:1;},step:function(k){if(!P)clk.p=1-k;}});
    play(st);}

  function labels(){planS.set(P);mark[0].e.textContent=mark[1].e.textContent=P?"vạch 5 giờ":"vạch tuần";ckT.textContent=P?"làm mới mỗi 5 giờ":"làm mới mỗi tuần";
    root.classList.toggle("free",!P);b5.hidden=!P;bw.classList.toggle("go",!P);
    caps[0].lastChild.textContent=(P?"bốn model Gemini":"Helium, Hydrogen")+" dùng chung";caps[1].lastChild.textContent=P?"hạn mức riêng":"chỉ Pro trả phí và Ultra mới có";
    caps.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===cur));});
    for(var n in CMD)if(CMD[n].paid){keys[n].classList.toggle("lock",!P);keys[n].setAttribute("aria-label","/"+n+(P?"":", cần gói trả phí"));}}
  function setPlan(p){if(p===P)return;flush();P=p;if(!p)cur=0;labels();tip("");
    if(curKey)gauge(CMD[curKey.id.slice(7)].paid&&!P?0:CMD[curKey.id.slice(7)].v,CMD[curKey.id.slice(7)].paid&&!P);
    say(P?"Hai bình tách riêng. Mỗi bình đầy lại sau 5 giờ, nhưng không vượt được trần tuần.":"Chỉ còn một bình Gemini, mỗi tuần mới đầy lại. Phím nào mờ là cần gói trả phí.");
    var a=jars[0],b=jars[1],s0;clk.wk=P?0:1;clk.p=0;
    play([clearCups(),{dur:.9,init:function(){s0=[a.w,a.c,b.w,b.gh,a.cv,b.c];},step:function(k){a.w=lerp(s0[0],LINE,k);a.c=lerp(s0[1],CEIL,k);b.w=lerp(s0[2],P?LINE:0,k);b.c=lerp(s0[5],CEIL,k);b.gh=lerp(s0[3],P?0:1,k);a.cv=lerp(s0[4],P?1:0,k);}}]);}
  function pickJar(i){if(i&&!P){say("Free và Plus không có Claude. Bình này chỉ có ở gói Pro trả phí và Ultra.");return;}
    if(i===cur){say("Cuộc chat đang dùng "+NAMES[i]+", nên nước rút từ bình này.");return;}
    flush();cur=i;labels();tip("");say(i?"Cuộc chat chọn Claude thì nước rút từ bình Claude, bình Gemini đứng yên.":"Neon, Carbon, Helium, Hydrogen đều uống chung bình Gemini.");play([clearCups()]);}

  /* =============== vẽ mỗi khung =============== */
  var M=new T.Matrix4(),q1=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),UP=new T.Vector3(0,1,0),glowX=-JX;
  function sync(dt){dt=dt||0;tm.value+=dt;var i,q=dt?1-Math.exp(-6*dt):1;
    jars.forEach(function(j,i){var u=j.wm.uniforms,L=Math.max(0,j.w*U),on=i===cur?1:0,g=1-j.gh,fl=j.ph>j.pt?1:0,out=0;if(on)for(var k=0;k<NZ;k++)out=Math.max(out,hd[k]>tl[k]?1:0);
      j.on=j.on==null?on:lerp(j.on,on,q);j.fp=lerp(j.fp||0,fl,q);j.fo=lerp(j.fo||0,Math.max(out,fl),q);
      u.uL.value=L;j.wat.visible=L>.004;u.uP.value=CN.moving?j.fp:0;u.uF.value=j.fo;u.uA.value=.012+.016*j.fo;
      j.gm.uniforms.uK.value=lerp(.1,.36+.14*j.on,g);j.gm.uniforms.uSt.value=lerp(.16,1,g);j.met.opacity=j.noz.opacity=j.pipe.opacity=lerp(.3,1,g);j.bm.uniforms.uO.value=lerp(.0,1,g);
      j.led.color.copy(cSky).multiplyScalar(.28+.95*j.on);j.led.opacity=lerp(.2,1,g);
      var v=j.cv*g;j.roof.visible=v>.01;j.rm.opacity=v;j.lm.color.copy(cSun).multiplyScalar(.3*v);j.roof.position.y=Y0+j.c*U;
      j.fall.visible=j.ph>j.pt;j.pm.uniforms.uS.value.set(j.ph,j.pt,.085,i);j.pm.uniforms.uY.value=Y0+L-.05;});
    glowX=lerp(glowX,jars[cur].x,q);fu.uX.value=glowX;fu.uG.value=1;
    for(i=0;i<NZ;i++){var a=(i-3)*STEP,p=Math.max(.0001,pop[i]);q1.setFromAxisAngle(UP,a);
      ps.set(Math.sin(a)*RC,.005,Math.cos(a)*RC);sc.setScalar(p*csz);M.compose(ps,q1,sc);cups.setMatrixAt(i,M);
      sc.set(p*csz,Math.max(.0001,fil[i]*HC*.86*csz*p),p*csz);ps.y=.035;if(fil[i]<.01)sc.setScalar(.0001);M.compose(ps,q1,sc);cupW.setMatrixAt(i,M);
      ps.set(0,0,0);sc.setScalar(1);M.compose(ps,q1,sc);jets.setMatrixAt(i,M);aS.setXYZW(i,hd[i],tl[i],rd[i],i);}
    cups.instanceMatrix.needsUpdate=cupW.instanceMatrix.needsUpdate=jets.instanceMatrix.needsUpdate=aS.needsUpdate=true;}
  s.frame(function(dt,t){s.spin=.03*Math.cos(t*.45);tick(dt);sync(dt);});
  function redraw(){if(!s.on){sync(0);s.draw();}}

  /* nhãn HTML bám theo hình */
  var v3=new T.Vector3(),ckS="";
  function px(x,y,z){v3.set(x,y,z);return s.project(v3);}
  function at(e,x,y,ax,ay){e.style.transform="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) translate("+ax+"%,"+ay+"%)";}
  s.after=function(){var w=s.size.w;if(!w)return;cam.updateMatrixWorld();bez.quaternion.copy(cam.quaternion);
    var g0=s.angle,sm=mode==="s",c=px(0,YP,.12),e,r;ps.set(.5,0,0).applyQuaternion(cam.quaternion);e=px(ps.x,YP+ps.y,.12+ps.z);r=Math.hypot(e.x-c.x,e.y-c.y);
    ov.classList.toggle("turn",Math.abs(g0.az-AZ)>.38||g0.el>.42);   // đang bị xoay đi thì giấu nhãn, khỏi đè lên hình
    ck.style.width=ck.style.height=(r*2).toFixed(1)+"px";at(ck,c.x,c.y,-50,-50);at(ckT,c.x,c.y-r*1.22,-50,-100);
    jars.forEach(function(j,i){var sg=i?1:-1,p=px(j.x+sg*(A+WALL),Y0+LINE*U,0),x=p.x+sg*(sm?12:20),on=!i||P;mark[i].l.on(!!on);mark[i].e.classList.toggle("on",!!on);mark[i].l.to(p.x,p.y,x,p.y);at(mark[i].e,x+sg*6,p.y,i?0:-100,-50);});
    var a=px(-JX+A,Y0+jars[0].c*U+.04,0),b=px(JX-A,Y0+jars[1].c*U+.04,0),my=(a.y+b.y)/2,m=(a.x+b.x)/2,hw=roof.e.offsetWidth/2+4;roof.e.classList.toggle("on",!!P);roof.a.on(!!P);roof.b.on(!!P);at(roof.e,m,my,-50,-50);roof.a.to(a.x,a.y,m-hw,my);roof.b.to(b.x,b.y,m+hw,my);
    ghost.classList.toggle("on",!P);var g=px(JX,Y0+HJ*.5,.9);at(ghost,g.x,g.y,-50,-50);
    cupT.classList.toggle("on",!!cupT.textContent);cupL.on(!!tipIds);var f=px(tipIds?-jars[cur].x:jars[cur].x,.1,2.05);at(cupT,f.x,f.y,-50,-50);
    if(tipIds){var ed=cur?Math.min.apply(0,tipIds):Math.max.apply(0,tipIds),an0=(ed-3)*STEP,sd=cur?-1:1,cp=px(jars[cur].x+Math.sin(an0)*RC+sd*.3,.22,Math.cos(an0)*RC);cupL.to(cp.x+sd*3,cp.y,f.x-sd*(cupT.offsetWidth/2+3),f.y);}
    var z=clk.wk+"|"+clk.p.toFixed(3);if(z!==ckS){ckS=z;ck.classList.toggle("wk",!!clk.wk);var an=clk.p*Math.PI*2*5/12;hand.setAttribute("transform","rotate("+(clk.p*150).toFixed(1)+")");
      sweep.setAttribute("d",an<.01?"":"M0 0L"+pol(33,0)+"A33 33 0 0 1 "+pol(33,an)+"Z");arcs.forEach(function(p,i){p.classList.toggle("on",clk.p*7>i+.5);});}};

  /* xoay xong thì cỗ máy tự quay về mặt trước, để nhãn và hai nút bên dưới luôn khớp với bình */
  var home=0;function settle(){clearTimeout(home);home=setTimeout(function(){s.view({az:AZ,el:EL},1);},1100);}
  ["pointerup","pointercancel","keydown"].forEach(function(n){s.canvas.addEventListener(n,settle);});s.canvas.addEventListener("pointerdown",function(){clearTimeout(home);});
  s.pick(jars.map(function(j){return j.g;}),function(o){if(o)pickJar(o===jars[1].g?1:0);});

  /* dây nối từ bàn phím tới đế máy: bấm phím thì tín hiệu chạy sang */
  function wire(){if(mode!=="l"){cable.style.display="none";return;}cable.style.display="";var r=root.getBoundingClientRect(),k=kb.getBoundingClientRect(),g=host.getBoundingClientRect(),p=px(-3.72,-.17,.8);
    var x0=k.right-r.left-2,y0=k.bottom-r.top-64,x1=g.left-r.left+p.x+4,y1=g.top-r.top+p.y,d="M"+x0+" "+y0+"C"+(x0+40)+" "+y0+" "+(x1-44)+" "+y1+" "+x1+" "+y1;cb.forEach(function(p){p.setAttribute("d",d);});}
  function pulse(n){var g=ROWS.findIndex(function(a){return a.k.indexOf(n)>=0;});cb[2].style.stroke=g===2?"var(--sun)":g?"var(--sky)":"var(--ink)";cb[2].classList.remove("run");if(CN.moving){void cb[2].getBoundingClientRect();cb[2].classList.add("run");}}
  function fitKeys(){for(var n in keys)keys[n].style.setProperty("--n",Math.ceil(keys[n].querySelector(".sl-leg").offsetWidth+(mode==="s"?14:22)));}
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitKeys);
  function resize(w){var m=w>=1090?"l":w>=600?"m":"s";if(m!==mode){mode=m;root.classList.remove("w-l","w-m","w-s");root.classList.add("w-"+m);s.view(m==="m"?{dist:16.9,target:[0,2.62,0]}:{dist:15.6,target:[0,2.5,0]},0);}root.classList.toggle("two",m==="m"&&w>=860);fitKeys();requestAnimationFrame(function(){redraw();requestAnimationFrame(wire);});}

  labels();show("_intro");gauge(0);say("Mỗi bình đầy lại sau 5 giờ, nhưng không vượt được trần tuần.");resize(root.clientWidth||1100);setPlan(0);flush();stopJets();sync(0);
  /* lần đầu hiện ra: một làn sóng chạy qua các phím, báo rằng phím này bấm được */
  var waved=false;
  function wave(){if(waved)return;waved=true;ROWS.forEach(function(g,r){g.k.forEach(function(n,c){setTimeout(function(){if(curKey)return;keys[n].classList.add("dn");setTimeout(function(){keys[n].classList.remove("dn");},150);},600+c*60+r*130);});});}
  return {start:function(){s.on=true;if(!Q.length)stopJets();s.start();wave();},stop:function(){s.on=false;s.stop();},still:function(){s.on=false;freeze();sync(0);s.draw();},resize:resize};});
})();
