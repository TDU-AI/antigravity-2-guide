/* ===== HOÀN TÁC CÓ GIỚI HẠN: máy tua thời gian =====
   Năm khoang kính nằm theo đúng thứ tự việc đã xảy ra, cũ bên trái, mới bên phải. Bấm Confirm trong hộp Confirm Undo (hoặc kéo tay) thì vạch sáng đi từ "Bây giờ" về "Trước tin nhắn đó":
   cuộc chat chạy ngược; file chạy ngược nếu ô "Revert file changes" còn dấu; khoang thứ ba thành dấu hỏi vì tài liệu không ghi rõ; hai khoang cuối thử rồi thôi, viền chuyển đỏ.
   Mọi hình đều tính từ vị trí thanh kéo (100 = bây giờ, 0 = trước tin nhắn) và từ ô đánh dấu, nên kéo tới kéo lui đều đúng.
   Nguồn: docs của Antigravity, trang CLI conversations (hộp Confirm Undo) và trang fork; đọc 23/12/2026. */
CN.module("rewind",function(root){
"use strict";
var E=CN.el,S=CN.svg,clamp=CN.clamp,lerp=CN.lerp;

/* ---------- năm khoang ---------- */
function bar(x,y,w,c,h,k){return '<rect'+(k?' class="'+k+'"':"")+' x="'+x+'" y="'+y+'" width="'+w+'" height="'+(h||7)+'" rx="'+Math.min(w,h||7)/2+'" fill="'+c+'"/>';}
function bub(y,me,w){var x=me?190-w:10;
  return '<g class="b"><path d="'+(me?"M"+(x+14)+" "+y+"H176a14 14 0 0 1 14 14v18H"+(x+14)+"a14 14 0 0 1-14-14v-4a14 14 0 0 1 14-14z":"M10 "+y+"h"+(w-14)+"a14 14 0 0 1 14 14v4a14 14 0 0 1-14 14H24a14 14 0 0 1-14-14z")+'" fill="'+(me?"#6fb4ec":"#fff")+'"/>'+
    bar(x+15,y+9,w-34,me?"#13225c":"#8fabd6",5)+bar(x+15,y+19,(w-34)*.62,me?"#13225c":"#8fabd6",5)+'</g>';}
function sheet(x,y,w,h,c){var f=Math.round(w*.27);return "M"+(x+6)+" "+y+"H"+(x+w-f)+"L"+(x+w)+" "+(y+f)+"V"+(y+h-6)+"a6 6 0 0 1-6 6H"+(x+6)+"a6 6 0 0 1-6-6V"+(y+6)+"a6 6 0 0 1 6-6z";}
var ENV='<rect x="-54" y="-37" width="108" height="74" rx="10" fill="#fff"/><path d="M-48-28 0 9l48-37" fill="none" stroke="#2c74b8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
var items=[
  {k:"ok",n:"Cuộc chat",d:"Từ tin nhắn bạn chọn trở đi",now:"Đang ở tin mới nhất",past:"Quay lại được",
   svg:bub(6,1,112)+bub(45,0,132)+bub(84,1,136).replace("</g>",'<g class="ud"><circle cx="27" cy="100" r="17"/><path d="M34.500 106.500a8.500 8.500 0 0 0-8.500-8.500H20M24.500 92.500 19 98l5.500 5.500"/></g></g>')+bub(123,0,150)+bub(162,1,92)},
  {k:"ok",n:"File nó đã sửa trong thư mục",d:"Kế hoạch, bảng điểm, đề cương",now:"Đã sửa 3 dòng",past:"Trở về bản cũ",keep:"Giữ bản đã sửa",
   svg:'<path d="'+sheet(36,6,128,188)+'" fill="#fff"/><path d="M129 6v29a6 6 0 0 0 6 6h29z" fill="#9ccbf0"/>'+bar(52,28,52,"#243060",9)+bar(52,52,72,"#b9cfe8")+
     [76,100,124].map(function(y,i){return '<g class="e">'+bar(43,y-3,4,"#2c74b8",13,"g")+bar(52,y,[70,58,78][i],"#b9cfe8",7,"o")+bar(52,y-2,[92,74,86][i],"#2c74b8",11,"v")+'<rect class="c" y="'+(y-5)+'" width="3" height="17" fill="#243060"/></g>';}).join("")+
     bar(52,148,88,"#b9cfe8")+bar(52,169,54,"#b9cfe8")},
  {k:"unk",n:"File đổi do lệnh, hoặc do bạn tự sửa",d:"Lệnh đổi tên hàng loạt, sửa tay",now:"Đã đổi tên 1 file",past:"Tài liệu không ghi rõ",
   svg:'<rect x="10" y="10" width="136" height="88" rx="11" fill="#0a1236" stroke="#6fb4ec" stroke-width="3"/><circle cx="25" cy="25" r="3.500" fill="#6fb4ec"/><circle cx="37" cy="25" r="3.500" fill="#6fb4ec"/><path d="M26 45l10 9-10 9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'+bar(44,59,56,"#fff",6)+bar(26,77,74,"#6fb4ec",5)+
     '<g class="fc"><path d="'+sheet(64,66,122,126)+'" fill="#fff"/><path d="M153 66v27a6 6 0 0 0 6 6h27z" fill="#9ccbf0"/>'+bar(80,88,42,"#b9cfe8")+bar(80,150,88,"#b9cfe8")+bar(80,168,54,"#b9cfe8")+
     '<g class="n0"><text x="125" y="132">Bài lớp A</text></g><g class="n1"><rect x="74" y="110" width="102" height="30" rx="8" fill="#9ccbf0"/><text x="125" y="132">bai_01</text></g></g>'+
     '<g class="hd"><circle cx="38" cy="150" r="24"/><path d="M27 161l2.600-10.200 14.200-14.200 7.600 7.600-14.200 14.200z"/></g>'+
     '<g class="qm"><circle cx="125" cy="126" r="37"/><path d="M113 116c0-17 26-16 25 0-.6 9-12.500 9-12.500 19"/><circle class="qd" cx="125.500" cy="147" r="4"/></g>'},
  {k:"bad",n:"Google Docs, Sheets đã sửa thẳng",d:"File nằm trên mạng, không trong thư mục",now:"Đã sửa 2 đoạn",past:"Dùng Version history",
   svg:'<path d="M46 60a30 30 0 0 1 57-15 24 24 0 0 1 34-6 26 26 0 0 1 22 41" fill="none" stroke="#6fb4ec" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 10"/>'+
     '<path d="'+sheet(26,36,118,152)+'" fill="#fff"/><path d="M112 36v26a6 6 0 0 0 6 6h26z" fill="#9ccbf0"/>'+bar(42,54,46,"#243060",9)+bar(42,80,84,"#b9cfe8")+
     '<g class="gh">'+bar(42,101,70,"#b9cfe8")+bar(42,143,54,"#b9cfe8")+'</g><g class="hv">'+bar(42,98,84,"#2c74b8",12,"mk")+bar(42,140,66,"#2c74b8",12,"mk")+'</g>'+bar(42,122,72,"#b9cfe8")+bar(42,165,78,"#b9cfe8")+
     '<g class="cu"><path d="M130 94v20"/><path class="cf" d="M130 96h32a5 5 0 0 0 5-5V80a5 5 0 0 0-5-5h-27a5 5 0 0 0-5 5z"/><circle cx="148.500" cy="81.500" r="3.600"/><path class="cp" d="M141.500 92a7 6 0 0 1 14 0z"/></g>'+
     '<g class="hs"><circle class="hr" cx="152" cy="158" r="35"/><circle cx="152" cy="158" r="28"/><path d="M139 149.500a16 16 0 1 1-2.500 10M138 139.500v10.500h10.500M152 149v9.500l7 4.500"/></g>'},
  {k:"bad",n:"Email đã gửi",d:"Thư đã nằm ở hộp thư người khác",now:"Đã gửi 1 email",past:"Không lấy lại được",
   svg:'<path class="tr" d="M118 96C132 60 156 34 196 14"/><path class="ah" d="M178 11l20 1.5-9 18"/><g transform="translate(92 138)"><rect class="ds" x="-66" y="-48" width="132" height="96" rx="15"/><path class="ds in" d="M-48-28 0 9l48-37"/><g class="gh">'+ENV+'</g></g><g class="fl">'+ENV+'</g>'}];
/* dấu kết quả: tích, dấu bằng (giữ nguyên), dấu hỏi (không rõ), dấu nhân */
function mark(k){var s=S("svg",{viewBox:"0 0 24 24","class":"mk2","aria-hidden":"true"},S("circle",{cx:12,cy:12,r:5,"class":"m0"}));
  if(k==="ok")s.append(S("g",{"class":"m1 y"},S("circle",{cx:12,cy:12,r:11}),S("path",{d:"M7 12.4 10.6 16 17 8.8"})),S("g",{"class":"m1 e"},S("circle",{cx:12,cy:12,r:10}),S("path",{d:"M7.500 9.700h9M7.500 14.300h9"})));
  else if(k==="unk")s.append(S("g",{"class":"m1 u"},S("circle",{cx:12,cy:12,r:10}),S("path",{d:"M9 9.600c0-4.200 6.300-4 6.100 0-.1 2.200-3 2.300-3 4.400"}),S("circle",{"class":"qd",cx:12.1,cy:17.300,r:1.4})));
  else s.append(S("g",{"class":"m1"},S("path",{d:"M7.6 1h8.8L23 7.6v8.8L16.4 23H7.6L1 16.4V7.6z","class":"f"}),S("path",{d:"M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6"})));
  return s;}

var ul=E("ul"),cells=items.map(function(it){var st=E("span",{text:it.now}),art=E("div",{"class":"pn",html:'<svg viewBox="0 0 200 200" aria-hidden="true"><g class="all">'+it.svg+"</g></svg>"}),
    li=E("li",{"class":it.k},art,E("div",{"class":"tx"},E("b",{text:it.n}),E("span",{"class":"d",text:it.d}),E("span",{"class":"st"},mark(it.k),st)));
  ul.append(li);function q(s){return [].slice.call(art.querySelectorAll(s));}
  return {it:it,li:li,st:st,all:q(".all")[0],b:q(".b"),e:q(".e").map(function(g){var v=g.querySelector(".v"),o=g.querySelector(".o");return {v:v,o:o,g:g.querySelector(".g"),c:g.querySelector(".c"),wv:+v.getAttribute("width"),wo:+o.getAttribute("width")};}),gh:q(".gh")[0],n0:q(".n0")[0],n1:q(".n1")[0],qm:q(".qm")[0],hv:q(".hv")[0],hs:q(".hs")[0],fl:q(".fl")[0],p:-1,past:null,kp:null};});

/* ---------- khung máy ---------- */
var head=E("p",{"class":"rw-h"}),say=E("p",{"class":"sr","aria-live":"polite"});
var rg=CN.range({min:0,max:100,step:1,value:100,label:"Tua thời gian, sang trái là về trước tin nhắn đã chọn",text:function(v){return v<8?"Trước tin nhắn đó":v>92?"Bây giờ":"Đang tua ngược";},input:function(v){hold();set(v);}});
var bg=E("div",{"class":"rw-bg","aria-hidden":"true"}),beam=E("div",{"class":"rw-beam","aria-hidden":"true"},E("i"),E("b"));
var cv=CN.canvas2d(bg,"");cv.c.removeAttribute("role");cv.c.removeAttribute("aria-label");
var box=E("div",{"class":"rw-ch"},bg,ul),axis=E("div",{"class":"rw-ax"},E("div",{"class":"rw-lb"},E("span",{text:"Trước tin nhắn đó"}),E("span",{text:"Bây giờ"})),rg),
  mach=E("div",{"class":"rw-m"},axis,box,beam);
/* hộp Confirm Undo: bản vẽ lại hộp thoại của App, chữ tiếng Anh giữ như trong App */
var rev=true,rf=1,rvTw=null;
var chk=E("input",{type:"checkbox",onchange:function(){revert(chk.checked);}});chk.checked=true;
var bNo=E("button",{type:"button","class":"btn",text:"Cancel",onclick:function(){hold();cancelled=true;go(100);}}),
  bYes=E("button",{type:"button","class":"btn go",text:"Confirm",onclick:function(){hold();cancelled=false;go(0,bBack);}}),
  bBack=E("button",{type:"button","class":"btn",text:"Tua lại về bây giờ",onclick:function(){hold();cancelled=false;go(100,bYes);}});
var dlg=E("div",{"class":"rw-dl",role:"group","aria-label":"Hộp Confirm Undo"},E("p",{"class":"rw-t",text:"Confirm Undo"}),
  E("label",{"class":"rw-ck"},chk,E("span",null,E("b",{text:"Revert file changes"}),E("span",{text:"Đưa cả file về bản cũ"}))),
  E("div",{"class":"rw-bt"},E("div",{"class":"rw-b1"},bNo,bYes),E("div",{"class":"rw-b2"},bBack)));
var sub=E("p",{"class":"rw-s"});
root.append(E("div",{"class":"rw-top"},E("div",{"class":"rw-hd"},head,sub),dlg),mach,E("p",{"class":"rw-end",text:"Cách chắc nhất: sao chép thư mục trước khi giao việc quan trọng. Nếu bạn đã tự sửa file sau tin nhắn đó, chép bản của mình ra chỗ khác rồi hãy bấm Confirm."}),say);

/* ---------- trạng thái ---------- */
var TH=46,val=100,W=0,H=0,CW=0,GAP=12,PAD=14,slim=false,hst="",cancelled=false,vel=0,lastV=100,sent=0;
function bx(v){return TH/2+(W-TH)*v/100;}
function local(i){var k=1-val/100;if(slim)return clamp(k*1.6-(4-i)*.15,0,1);
  var r=PAD+i*(CW+GAP)+CW-12;return clamp((r-bx(val))/(CW-24),0,1);}
function tf(e,s){e.setAttribute("transform",s);}
function cell(c,i){var p=local(i),kp=i===1&&!rev;if(p===c.p&&(i!==1||c.r===rf)&&c.kp===kp)return;c.p=p;
  var past=p>.5;if(past!==c.past||kp!==c.kp){c.past=past;c.kp=kp;c.li.classList.toggle("past",past);c.li.classList.toggle("keep",kp);c.st.textContent=past?(kp?c.it.keep:c.it.past):c.it.now;}
  if(i===0)c.b.forEach(function(e,j){if(j<2)return;var q=clamp(p*1.7-(4-j)*.32,0,1),cx=j%2?85:122,cy=22+39*j;e.style.opacity=1-q;tf(e,"translate("+(q*34).toFixed(1)+" 0) translate("+cx+" "+cy+") scale("+(1-.35*q).toFixed(3)+") translate("+-cx+" "+-cy+")");});
  else if(i===1){c.r=rf;var pr=p*rf;c.e.forEach(function(l,j){var q=clamp(pr*1.7-(2-j)*.32,0,1),a=clamp(q*2,0,1),b=clamp(q*2-1,0,1),wv=l.wv*(1-a),wo=l.wo*b;
    l.v.setAttribute("width",wv.toFixed(1));l.o.setAttribute("width",wo.toFixed(1));l.v.style.opacity=wv<1?0:1;l.g.style.opacity=1-b;l.c.setAttribute("x",(54+(b>0?wo:wv)).toFixed(1));l.c.style.opacity=q>0&&q<1?1:0;});}
  else{var s=Math.sin(Math.PI*p),shake=CN.moving?Math.sin(p*34)*3.2*s:0;tf(c.all,"translate("+shake.toFixed(2)+" 0)");
    if(i===2){ /* tên cũ, tên mới chớp qua lại rồi thành dấu hỏi */
      var old=s>.12&&Math.sin(p*46)>0,qm=clamp((p-.55)*3.4,0,1),b=CN.ease.back(qm);c.n0.style.opacity=old?1:0;c.n1.style.opacity=old?0:1-qm;c.qm.style.opacity=qm;tf(c.qm,"translate(125 126) scale("+(.4+.6*b).toFixed(3)+") translate(-125 -126)");}
    else{ /* thử quay lại rồi không được: bóng mờ chập chờn hiện lên, khoang rung nhẹ, hết vạch sáng thì vẫn như cũ */
      var g=s*s*(Math.sin(p*52)>-.35?.5:.12);if(c.gh)c.gh.style.opacity=(i===3?s*s*(Math.sin(p*52)>-.35?1:.2):g).toFixed(3);if(c.hv)c.hv.style.opacity=(1-1.7*g).toFixed(3);
      if(c.hs){var z=clamp((p-.6)*3.2,0,1);tf(c.hs,"translate(152 158) scale("+(.74+.26*CN.ease.back(z)).toFixed(3)+") translate(-152 -158)");}}}}
function fly(f){sent=f;var e=cells[4].fl,u=f*f*(3-2*f),x=lerp(lerp(92,120,u),lerp(120,236,u),u),y=lerp(lerp(138,70,u),lerp(70,-20,u),u);
  tf(e,"translate("+x.toFixed(1)+" "+y.toFixed(1)+") rotate("+(-u*24).toFixed(1)+") scale("+(1-.7*u).toFixed(3)+")");e.style.opacity=f>=1?0:1;}
function set(v){val=v;cells.forEach(cell);
  var n=cells.filter(function(c){return c.past;}).length,h=v<=2||n===5?2:n?1:0,key=h+"/"+rev+"/"+cancelled;
  if(key!==hst){hst=key;dlg.classList.toggle("fin",h===2);
    head.textContent=h===0?(cancelled?"Bấm Cancel thì không có gì thay đổi.":"Nó làm xong năm việc. Bạn bấm Undo một tin cũ."):h===1?"Đang quay về trước tin đó, thử từng thứ một.":rev?"Hai thứ quay lại, hai thứ không, một thứ chưa rõ.":"Chỉ cuộc chat quay lại. File vẫn là bản đã sửa.";
    sub.textContent=h===2?(rev?"Bỏ dấu ở Revert file changes để xem khác gì.":"Đánh dấu lại Revert file changes để xem khác gì."):"App hỏi lại bằng hộp này. Bấm Confirm, hoặc kéo vạch sáng.";
    if(h!==1)say.textContent=h?head.textContent+" Email đã gửi và Google Docs đã sửa thẳng thì Undo không lấy lại. File đổi do lệnh hoặc do bạn tự sửa thì tài liệu không ghi rõ.":head.textContent;}
  beam.style.transform="translateX("+bx(v).toFixed(1)+"px)";if(!lp.on)draw(0);}
/* đi tới một mốc theo nút bấm; nút vừa bấm sẽ ẩn đi nên chuyển con trỏ bàn phím sang nút thay nó */
function go(to,next){halt();var a=val;if(a===to){set(to);return;}stopTw=CN.tween({dur:.5+Math.abs(a-to)/100*(to?1.3:3),step:function(k){var v=lerp(a,to,k);rg.set(v);set(v);},done:function(){stopTw=null;if(next&&(document.activeElement===document.body||dlg.contains(document.activeElement)&&document.activeElement!==chk))next.focus({preventScroll:true});}});}
/* đổi ô đánh dấu: khoang file chạy theo ngay, ở bất kỳ mốc nào */
function revert(on_){hold();rev=on_;if(rvTw)rvTw();var a=rf,b=on_?1:0;rvTw=null;set(val);var w=CN.tween({dur:local(1)>.02?.9:0,step:function(k){rf=lerp(a,b,k);cell(cells[1],1);},done:function(){rvTw=null;}});if(rf!==b)rvTw=w;}

/* ---------- nền: bầu trời đi từ đêm (trước) tới rạng sáng (bây giờ), sao kéo vệt khi đang tua ---------- */
var R=CN.rng(2026),stars=[],sparks=[],clock=0;for(var i=0;i<150;i++)stars.push({x:R(),y:R(),z:.25+R()*.75,f:R()*6.3});
function draw(dt){var g=cv.g,w=cv.w,h=cv.h,x=bx(val),k=1-val/100;if(!w)return;
  var sky=g.createLinearGradient(0,0,w,h*.25);sky.addColorStop(0,"#0a1236");sky.addColorStop(.42,"#13225c");sky.addColorStop(.75,"#1b3a86");sky.addColorStop(1,"#3a72bd");g.fillStyle=sky;g.fillRect(0,0,w,h);
  // rạng sáng ở phía "bây giờ"
  var gl=g.createRadialGradient(w*1.02,h*1.1,0,w*1.02,h*1.1,Math.max(w*.4,h*.5));gl.addColorStop(0,"rgba(235,244,252,.5)");gl.addColorStop(.4,"rgba(132,193,242,.22)");gl.addColorStop(1,"rgba(132,193,242,0)");g.fillStyle=gl;g.fillRect(0,0,w,h);
  // sao: tua ngược thì trôi sang phải, càng nhanh vệt càng dài
  g.lineCap="round";var len=clamp(vel*1.1,-150,150);
  stars.forEach(function(s){var sx=((s.x+k*.9*s.z)%1)*(w+40)-20,sy=s.y*h,a=(.35+.65*s.z)*(.72+.28*Math.sin(clock*1.7+s.f));g.strokeStyle="rgba(214,232,248,"+(a*.8).toFixed(3)+")";g.lineWidth=.8+s.z*1.3;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+.1-len*s.z,sy);g.stroke();});
  // phần đã tua qua: vệt sáng kéo dài sau vạch
  var t=g.createLinearGradient(x,0,x+190,0);t.addColorStop(0,"rgba(165,214,250,.42)");t.addColorStop(.25,"rgba(132,193,242,.16)");t.addColorStop(1,"rgba(132,193,242,0)");g.fillStyle=t;g.fillRect(x,0,190,h);
  // hạt sáng bị vạch hút về
  for(var n=sparks.length-1;n>=0;n--){var q=sparks[n];q.t+=dt/q.l;if(q.t>=1){sparks.splice(n,1);continue;}var u=CN.ease.inOut(q.t);g.fillStyle="rgba(235,244,252,"+(1-q.t).toFixed(3)+")";g.beginPath();g.arc(lerp(q.x,x,u),q.y+Math.sin(q.t*5+q.f)*5,q.r*(1-.5*q.t),0,7);g.fill();}}
var lp=CN.loop(function(dt){clock+=dt;var v=dt?(lastV-val)/100*W/dt*.06:0;lastV=val;vel=lerp(vel,v,.22);if(Math.abs(vel)<.05)vel=0;
  if(vel>1.5&&sparks.length<70)for(var i=0;i<(rev?2:1);i++){var p=cells[i].p;if(p>.04&&p<.96)for(var j=0;j<2;j++){var a=cellBox(i);sparks.push({x:a.x+Math.random()*a.w,y:a.y+Math.random()*a.h,l:.5+Math.random()*.5,t:0,r:1.2+Math.random()*2,f:Math.random()*6});}}
  draw(dt);});
function cellBox(i){return slim?{x:W-130,y:cells[i].li.offsetTop+10,w:110,h:90}:{x:PAD+i*(CW+GAP)+16,y:PAD+16,w:CW-32,h:H-PAD*2-32};}

/* ---------- tự tua một lần; người xem chạm vào là dừng ngay ---------- */
var touched=false,done=false,on=false,big=false,tm=0,stopTw=null;
function halt(){clearTimeout(tm);tm=0;if(stopTw){stopTw();stopTw=null;}}
function hold(){touched=true;halt();cancelled=false;if(sent<1)fly(1);}
function auto(){if(!on||!big||touched||done||tm||stopTw)return;
  tm=setTimeout(function(){tm=0;stopTw=CN.tween({dur:1.1,ease:function(t){return t;},step:fly,done:function(){stopTw=null;if(touched||!CN.moving)return;
    tm=setTimeout(function(){tm=0;bYes.classList.add("press");setTimeout(function(){bYes.classList.remove("press");},420);stopTw=CN.tween({dur:4.6,ease:function(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;},step:function(k){rg.set(100-k*100);set(100-k*100);},done:function(){stopTw=null;done=true;}});},1100);}});},350);}
new IntersectionObserver(function(es){var e=es[es.length-1];big=e.isIntersecting&&e.intersectionRect.height>=Math.min(e.boundingClientRect.height*.6,innerHeight*.45);auto();},{threshold:[.1,.2,.3,.4,.5,.6,.7,.8,.9,1]}).observe(bg);
["pointerdown","keydown"].forEach(function(n){rg.addEventListener(n,function(e){if(n==="pointerdown"||/Arrow|Page|Home|End/.test(e.key))hold();});});
/* kéo thẳng trên các khoang cũng được */
var dr=null;
function at(e){var b=box.getBoundingClientRect(),v=clamp((e.clientX-b.left-TH/2)/(b.width-TH),0,1)*100;rg.set(v);set(v);}
box.addEventListener("pointerdown",function(e){if(e.button)return;var in_=e.clientY<bg.getBoundingClientRect().bottom;if(!in_)return;dr={x:e.clientX,go:e.pointerType!=="touch"};if(dr.go){e.preventDefault();hold();try{box.setPointerCapture(e.pointerId);}catch(_){}at(e);}});
box.addEventListener("pointermove",function(e){if(!dr)return;if(!dr.go){if(Math.abs(e.clientX-dr.x)<9)return;dr.go=true;hold();try{box.setPointerCapture(e.pointerId);}catch(_){}}at(e);});
["pointerup","pointercancel"].forEach(function(n){box.addEventListener(n,function(){dr=null;});});

function resize(w){W=w;slim=w<900;root.classList.toggle("slim",slim);CW=(W-PAD*2-GAP*4)/5;H=bg.clientHeight;cv.fit(W,H);
  beam.style.top=(axis.offsetHeight-6)+"px";beam.style.height=(H+6)+"px";cells.forEach(function(c){c.p=-1;});set(val);draw(0);}
if(!CN.moving)fly(1);else fly(0);
new ResizeObserver(function(){if(W&&bg.clientHeight&&Math.abs(bg.clientHeight-H)>1)resize(W);}).observe(bg); // chữ xuống dòng làm khoang cao thêm
return {start:function(){on=true;lastV=val;lp.start();auto();},stop:function(){on=false;halt();if(sent>0&&sent<1)fly(1);lp.stop();vel=0;sparks=[];draw(0);},
  still:function(){fly(1);if(!touched){done=true;rg.set(0);set(0);}draw(0);},resize:resize};
});
