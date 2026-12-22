/* ===== BỎ THÔNG TIN RIÊNG CỦA SINH VIÊN =====
   Bấm nút: hai cột Mã sinh viên và Điện thoại tan ra rồi khép hẳn lại, tên đổi thành SV01...SV04,
   còn tên thật bay sang bảng đối chiếu cất ở máy bạn, ngoài thư mục đang mở.
   Con mắt trên tờ bảng là người của Google: nó lần lượt đọc từng dòng, trước và sau khi xóa đều đọc được, chỉ khác là đọc thấy gì. */
CN.module("anon",function(root){
"use strict";
var E=CN.el,S=CN.svg,clamp=CN.clamp,lerp=CN.lerp;
var D=[["Nguyễn Văn A","2415001","090x xxx 101","8,5"],["Trần Thị B","2415002","091x xxx 202","6,0"],["Lê Văn C","2415003","097x xxx 303","4,5"],["Phạm Thị D","2415004","098x xxx 404","9,0"]];
var G="ABCDEGHKLMNPSTVXY0123456789",R=CN.rng(77);

/* ---------- bảng gửi cho Antigravity ---------- */
function letters(s){return s.split("").map(function(c){return E("i",{text:c,style:{"--dx":(R()*26-6).toFixed(0)+"px","--dy":(-8-R()*30).toFixed(0)+"px","--dl":(R()*.32).toFixed(2)+"s"}});});}
var ths=["Họ tên","Mã sinh viên","Điện thoại","Điểm"].map(function(t,i){return E("th",{scope:"col","class":i===1||i===2?"rm":null},E("span",{text:t}));});
var rows=D.map(function(d,i){var n=E("span",{"class":"nm",text:d[0]}),cs=[1,2].map(function(k){return E("td",{"class":"rm"},E("span",null,letters(d[k])));});
  return {n:n,real:d[0],code:"SV0"+(i+1),tr:E("tr",null,E("td",null,n),cs,E("td",{text:d[3]}))};});
var table=E("table",null,E("thead",null,E("tr",null,ths)),E("tbody",null,rows.map(function(r){return r.tr;})));
var eye=E("span",{"class":"eye"},S("svg",{viewBox:"0 0 32 24","aria-hidden":"true"},S("path",{"class":"lid",d:"M2 12C6.5 5.2 11 2.6 16 2.6S25.5 5.2 30 12C25.5 18.8 21 21.4 16 21.4S6.5 18.8 2 12z"}),S("g",{"class":"pu"},S("circle",{cx:16,cy:12,r:5.4}),S("circle",{"class":"hl",cx:17.9,cy:10,r:1.6}))),E("span",{text:"Google có thể xem"}));
var brk=E("div",{"class":"brk","aria-hidden":"true"}),tip=E("p",{"class":"tip"},E("span",{text:"Hãy xóa hẳn hai cột này."})," ",E("span",{text:"Tô đen thì chữ vẫn còn trong file."}));
var sheet=E("div",{"class":"sheet"},E("div",{"class":"bar"},S("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},S("path",{d:"M5 1h10l5 5v15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z"}),S("path",{"class":"k",d:"M6.5 11h11M6.5 15h11M6.5 19h11M11 11v8"})),E("b",{text:"Bảng gửi cho Antigravity"}),eye),
  E("div",{"class":"tw"},table,brk));

/* ---------- máy của bạn: bảng đối chiếu ---------- */
var maps=rows.map(function(r){var nm=E("span",{text:r.real});r.to=nm;return E("li",null,E("b",{text:r.code}),nm);});
var lock=S("svg",{viewBox:"0 0 24 24","aria-hidden":"true"},S("path",{"class":"sh",d:"M7 11V7.5a5 5 0 0 1 10 0V11"}),S("rect",{x:4,y:10.5,width:16,height:12,rx:3}));
var pc=E("div",{"class":"pc"},E("div",{"class":"scr"},E("p",{"class":"pt"},lock,E("span",null,E("b",{text:"Giữ ở máy bạn"}),E("small",{text:"ngoài thư mục đang mở"}))),E("div",{"class":"slot"},E("p",{"class":"emp",text:"Bảng đối chiếu sẽ nằm ở đây."}),E("ul",{"aria-label":"Bảng đối chiếu"},maps))),E("div",{"class":"base","aria-hidden":"true"}));

/* ---------- lời và nút ---------- */
var head=E("p",{"class":"an-h"}),why=E("p",{"class":"why",text:"Tên, mã sinh viên và số điện thoại đều lộ. Antigravity không cần chúng để nhận xét điểm."}),
  ask=E("p",{"class":"ask",text:"“Nhận xét ngắn về điểm của từng sinh viên từ SV01 đến SV04, gợi ý cách hỗ trợ sinh viên dưới 5 điểm.”"}),
  btn=E("button",{type:"button","class":"btn go",onclick:function(){touched=true;clearTimeout(tm);set(!on);}}),say=E("p",{"class":"sr","aria-live":"polite"});
var lf=E("div",{"class":"lf"},sheet,tip);
root.append(E("div",{"class":"tk"},head,E("div",{"class":"swap"},why,ask),btn),lf,pc,
  E("p",{"class":"note",text:"Bốn sinh viên này là tên giả để minh họa. Cất file gốc và bảng đối chiếu trong USB rồi rút ra, hoặc thêm thư mục chứa chúng vào danh sách cấm (Deny). File nằm trong thư mục đang mở thì Antigravity đọc được mà không cần hỏi."}),say);

/* ---------- khép hai cột: k = 0 còn đủ, 1 = đã xóa. Hai cột co về 0, cột khác giữ nguyên nên tờ giấy ngắn lại đúng bằng phần đã xóa ---------- */
var on=false,k=0,W=0,small=false,stops=[];
function cols(){var a=small?[.34,.225,.315,.12]:[.32,.225,.285,.17],b=small?[.5,0,0,.22]:[.42,0,0,.28],w=0,x=[];
  ths.forEach(function(t,i){var v=lerp(a[i],b[i],k)*W;x.push(w);w+=v;t.style.width=v.toFixed(1)+"px";if(i===1||i===2)table.style.setProperty("--w"+i,(a[i]*W).toFixed(1)+"px");});
  table.style.width=w.toFixed(1)+"px";sheet.style.width=(w+lf.clientWidth-W).toFixed(1)+"px";
  var l=x[1],r=x[3];brk.style.left=l.toFixed(1)+"px";brk.style.width=Math.max(0,r-l).toFixed(1)+"px";
  tip.style.setProperty("--p",((l+r)/2).toFixed(1)+"px");}
function kill(){stops.forEach(function(f){f();});stops=[];root.querySelectorAll(".fly").forEach(function(n){n.remove();});}
function words(){btn.textContent=on?"Hiện lại bản gốc":"Bỏ thông tin riêng";head.textContent=on?"Bảng này gửi được.":"Đừng gửi bảng này.";root.classList.toggle("clean",on);
  why.setAttribute("aria-hidden",String(on));ask.setAttribute("aria-hidden",String(!on));}
function finish(){root.classList.toggle("shut",on);k=on?1:0;cols();rows.forEach(function(r){r.n.textContent=on?r.code:r.real;});}
function set(v,quick){kill();on=v;var from=k;words();
  if(!quick)say.textContent=on?"Đã xóa hai cột mã sinh viên và điện thoại, tên đổi thành SV01 đến SV04. Bảng đối chiếu cất ở máy bạn, ngoài thư mục đang mở.":"Đang hiện lại bảng gốc, có đủ thông tin riêng.";
  if(quick||!CN.moving){finish();return;}
  root.classList.remove("shut");
  if(on)rows.forEach(send);
  // chữ tan trước, cột khép sau; hiện lại thì cột mở trước
  stops.push(CN.tween({dur:on?1.5:.8,ease:function(t){return t;},step:function(t){var u=on?clamp((t-.42)/.58,0,1):t;k=lerp(from,on?1:0,CN.ease.inOut(u));cols();},done:finish}));
  rows.forEach(function(r,i){var a=on?r.real:r.code,z=on?r.code:r.real;
    stops.push(CN.tween({dur:.6+i*.13,ease:function(t){return t;},step:function(q){var n=Math.round(lerp(a.length,z.length,Math.min(1,q*1.35))),s="";for(var j=0;j<n;j++)s+=j<z.length*q*q?z[j]:G[(j*7+Math.floor(q*24)*(i+3))%G.length];r.n.textContent=q>=1?z:s;}}));});}
/* tên thật bay từ bảng sang máy của bạn */
function send(r,i){var b=root.getBoundingClientRect(),a=r.n.getBoundingClientRect(),z=r.to.getBoundingClientRect(),f=E("span",{"class":"fly","aria-hidden":"true",text:r.real});root.append(f);
  var x0=a.left-b.left,y0=a.top-b.top,x1=z.left-b.left,y1=z.top-b.top,d=i*.12/1.25;f.style.opacity=0;
  stops.push(CN.tween({dur:1.25,ease:function(t){return t;},step:function(t){var u=CN.ease.inOut(clamp((t-d)/(1-d),0,1)),x=lerp(x0,x1,u),y=lerp(y0,y1,u)-Math.sin(Math.PI*u)*(small?0:46);
    f.style.transform="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px)";f.style.opacity=u>=1?0:t<d?0:1;maps[i].classList.toggle("in",u>.97);},done:function(){f.remove();maps[i].classList.add("in");}}));}

/* ---------- tự làm một lần ---------- */
var touched=false,vis=false,run=false,tm=0;
function auto(){if(!run||!vis||touched||tm)return;tm=setTimeout(function(){tm=0;if(touched||!run)return;touched=true;set(true);},1700);}
new IntersectionObserver(function(es){var e=es[es.length-1];vis=e.isIntersecting&&e.intersectionRatio>.7;auto();},{threshold:[.5,.75,1]}).observe(sheet);
words();
return {start:function(){run=true;root.classList.add("run");auto();},stop:function(){run=false;root.classList.remove("run");clearTimeout(tm);tm=0;},still:function(){if(!touched){touched=true;set(true,true);}},
  /* two: tờ giấy lúc khép lại quá hẹp thì con mắt xuống dòng riêng, để thanh tiêu đề không đổi chiều cao */
  resize:function(w){small=w<520;root.classList.toggle("small",small);W=lf.clientWidth-(small?23:43);
    root.classList.toggle("two",small||W*.7+43<438);cols();}};
});
