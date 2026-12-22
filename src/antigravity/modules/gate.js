/* ===== CỔNG QUYỀN: 3 mức quyền x 7 loại việc =====
   Cổng là chính vòng logo TDU; 8 tia sáng của logo thành 8 lá chắn mở/khép như màn trập. Lệnh chạy trên máy được bọc trong một hộp kính (hộp cát). */
CN.module("gate",function(root){
"use strict";
var T=window.THREE,el=CN.el,sv=CN.svg,clamp=CN.clamp,lerp=CN.lerp,E=CN.ease;
var col=function(n){return CN.css(root,n);};

/* ---------- nội dung (đối chiếu docs/permissions, sandbox, browser, learn/knowledge-work của Antigravity, 23/12/2026) ---------- */
/* row: tên hàng trong bảng, lb: nhãn trên khối, eg: việc mẫu. Khối thứ 7 (thư mục bị cấm) chỉ lên ray khi người xem bấm vào hàng của nó, thay cho khối thứ 6. */
var ACTS=[
  {row:"Đọc, sửa file trong thư mục đang mở",lb:"Sửa bên trong",done:"Đã sửa",eg:"Sửa file kế hoạch tuần"},
  {row:"Sửa file ngoài thư mục đó",lb:"Sửa bên ngoài",done:"Đã sửa",eg:"Ghi đè một file ở thư mục khác"},
  {row:"Chạy lệnh trên máy",lb:"Chạy lệnh",done:"Đã chạy",eg:"Chạy lệnh đổi Word sang PDF"},
  {row:"Lệnh phải ra ngoài hộp cát, ví dụ tải file từ mạng",lb:"Lệnh ra mạng",done:"Đã tải",eg:"Chạy lệnh tải file từ mạng"},
  {row:"Mở web lạ, gửi email, sửa Google Docs",lb:"Gửi email",done:"Đã gửi",eg:"Gửi email cho cả lớp"},
  {row:"Trang đăng nhập, thanh toán, CAPTCHA",lb:"Đăng nhập",eg:"Đăng nhập tài khoản Google"},
  {row:"Thư mục bạn đã cấm (danh sách Deny)",lb:"Thư mục bị cấm",eg:"Mở thư mục đề thi"}];
/* rule: [cách xử lý, chữ trong bảng, chữ cho màn hẹp]. go: làm luôn, ask: hỏi, box: chạy trong hộp cát, scan: tự soát, stop: dừng hẳn */
var LOGIN=["stop","Dừng, bạn tự làm","Bạn tự làm"],DENY=["stop","Cấm hẳn","Cấm hẳn"],GO=["go","Làm luôn","Làm luôn"],ASK=["ask","Hỏi bạn","Hỏi bạn"],BOX=["box","Làm trong hộp cát","Trong hộp cát"];
var MODES=[
  {name:"Request Review",open:0,rule:[GO,ASK,BOX,ASK,ASK,LOGIN,DENY],does:"Trong thư mục đang mở thì tự làm. Ra ngoài thì hỏi bạn.",more:"Đây là mức mặc định.",use:"việc hằng ngày, hoặc có file nhạy cảm.",end:"Hết hàng đợi. Việc đi ra ngoài đều qua tay bạn."},
  {name:"Auto",open:.4,rule:[GO,["ask","Ghi đè thì hỏi","Ghi đè thì hỏi"],BOX,["scan","An toàn thì làm, nguy hiểm thì hỏi","An toàn thì làm"],ASK,LOGIN,DENY],does:"Tự soát từng việc: an toàn thì làm, nguy hiểm thì hỏi.",use:"việc dài mà bạn vẫn ngồi trông. Máy Windows thì cần Windows 11 bản mới.",end:"Hết hàng đợi. Lệnh an toàn tự chạy, email vẫn phải hỏi."},
  {name:"Turbo",open:1,danger:1,rule:[GO,GO,["go","Làm luôn, không hộp cát","Làm luôn"],GO,["go","Phần lớn làm luôn","Phần lớn làm luôn"],LOGIN,DENY],does:"Làm luôn gần như mọi việc, không hộp cát, không hỏi.",use:"Giảng viên không cần tới mức này.",end:"Email đã gửi, file bên ngoài đã đổi. Không ai hỏi bạn."}];
var OLD=["ask","Hỏi trước mỗi lệnh","Hỏi mỗi lệnh"],NOAUTO=["na","Không có mức này","Không có"]; /* máy không có hộp cát (Windows 10) */
var pc=0; /* 0: Windows 11 bản mới, 1: Windows 10 */
function cellRule(m,i){return pc?(m===1?NOAUTO:m===0&&(i===2||i===3)?OLD:MODES[m].rule[i]):MODES[m].rule[i];}
function care(m,i){return m===2&&i>0&&i<5;} /* Turbo làm luôn cả những việc mức khác phải hỏi */
/* cảnh tự chọn gì khi người xem chưa bấm */
var AUTO=["yes","yes","yes","yes","no","no","no"];

/* ---------- biểu tượng: một bộ nét dùng cho cả khối 3D lẫn bảng ---------- */
function rr(x,y,w,h,r){var X=x+w,Y=y+h;return "M"+(x+r)+" "+y+" L"+(X-r)+" "+y+" Q"+X+" "+y+" "+X+" "+(y+r)+" L"+X+" "+(Y-r)+" Q"+X+" "+Y+" "+(X-r)+" "+Y+" L"+(x+r)+" "+Y+" Q"+x+" "+Y+" "+x+" "+(Y-r)+" L"+x+" "+(y+r)+" Q"+x+" "+y+" "+(x+r)+" "+y+" Z";}
var FOLD="M9 11 L24 11 Q26 11 27.2 12.6 L31 18 L55 18 Q59 18 59 22 L59 51 Q59 55 55 55 L9 55 Q5 55 5 51 L5 15 Q5 11 9 11 Z";
var ICON=[
  [{o:"M12 5 L36 5 L48 17 L26.5 38.5 L22.5 52.5 L36.5 48.5 L48 37 L48 55 Q48 59 44 59 L12 59 Q8 59 8 55 L8 9 Q8 5 12 5 Z",h:[rr(15,17,15,4.6,2.2),rr(15,26,11,4.6,2.2)]},
   {o:"M31 40 L51 20 Q53 18 55 20 L58.5 23.5 Q60.5 25.5 58.5 27.5 L38.5 47.5 L28.5 50 Z",h:[]}],
  [{o:FOLD,h:["M17 33.4 L34 33.4 L34 26 L48 36.5 L34 47 L34 39.6 L17 39.6 Z"]}],
  [{o:rr(5,9,54,46,6),h:["M14 21.5 L17.6 18 L30 30.5 L17.6 43 L14 39.5 L23 30.5 Z",rr(32,38.5,17,5,2.2)]}],
  [{o:"M18 53 Q5 53 5 41 Q5 30 16 28.500 Q19 13 33 13 Q46 13 49 27 Q60 28 60 40.500 Q60 53 47 53 Z",h:["M28.8 23 L36.2 23 L36.2 34 L43.500 34 L32.500 46.500 L21.500 34 L28.8 34 Z"]}],
  [{o:rr(4,12,56,41,6),h:["M10.5 21.5 L13.6 17.8 L32 32.6 L50.4 17.8 L53.5 21.5 L32 39 Z"]}],
  [{o:rr(11,28,42,31,5),h:["M29 41 Q29 37.500 32 37.500 Q35 37.500 35 41 L35 48 Q35 50.500 32 50.500 Q29 50.500 29 48 Z"]},
   {o:"M17 28 L17 20 Q17 4 32 4 Q47 4 47 20 L47 28 L40 28 L40 20 Q40 11 32 11 Q24 11 24 20 L24 28 Z",h:[]}],
  [{o:FOLD,h:["M22.4 30.2 L25.9 26.7 L32 32.8 L38.1 26.7 L41.6 30.2 L35.5 36.3 L41.6 42.4 L38.1 45.9 L32 39.8 L25.9 45.9 L22.4 42.4 L28.5 36.3 Z"]}]];
function icoSvg(i,size){var d=ICON[i].map(function(s){return s.o+" "+s.h.join(" ");}).join(" ");
  return sv("svg",{viewBox:"0 0 64 64",width:size,height:size,"aria-hidden":"true"},sv("path",{d:d,fill:"currentColor","fill-rule":"evenodd"}));}
function parse(d,Cls,k){var sh=new Cls(),m,re=/([MLQZ])([^MLQZ]*)/g;
  function X(v){return (v-32)*k;}function Y(v){return (32-v)*k;}
  while((m=re.exec(d))){var n=(m[2].match(/-?[\d.]+/g)||[]).map(Number);
    if(m[1]==="M")sh.moveTo(X(n[0]),Y(n[1]));else if(m[1]==="L")sh.lineTo(X(n[0]),Y(n[1]));else if(m[1]==="Q")sh.quadraticCurveTo(X(n[0]),Y(n[1]),X(n[2]),Y(n[3]));}
  return sh;}
function icoGeo(i,size){var k=size/64;return new T.ExtrudeGeometry(ICON[i].map(function(s){var sh=parse(s.o,T.Shape,k);s.h.forEach(function(h){sh.holes.push(parse(h,T.Path,k));});return sh;}),
  {depth:.025,bevelEnabled:true,bevelThickness:.012,bevelSize:.007,bevelSegments:2,curveSegments:5});}
/* ký hiệu của bảng */
function markSvg(kind){var s=sv("svg",{viewBox:"0 0 24 24",width:24,height:24,"aria-hidden":"true","class":"mk mk-"+kind}),ln={fill:"none","stroke-width":2.6,"stroke-linecap":"round","stroke-linejoin":"round"};
  function p(d,o){return sv("path",Object.assign({d:d},ln,o));}
  if(kind==="go")s.append(sv("circle",{cx:12,cy:12,r:11,"class":"f"}),p("M7 12.4 10.6 16 17 8.8",{"class":"k"}));
  if(kind==="ask")s.append(sv("circle",{cx:12,cy:12,r:10,"class":"r"}),p("M9 9.6a3 3 0 1 1 4.4 2.7c-.9.5-1.4 1-1.4 2",{"class":"q","stroke-width":2.3}),sv("circle",{cx:12,cy:17.2,r:1.45,"class":"qd"}));
  if(kind==="stop")s.append(sv("path",{d:"M7.6 1h8.8L23 7.6v8.8L16.4 23H7.6L1 16.4V7.6z","class":"f"}),p("M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6",{"class":"k"}));
  if(kind==="box")s.append(sv("path",{d:"M2 7.4 12 2l10 5.4v9.2L12 22 2 16.6z",fill:"none","class":"r","stroke-width":2,"stroke-linejoin":"round"}),p("M2.600 7.700 12 12.700l9.400-5M12 12.700V21.500",{"class":"r2","stroke-width":1.8}));
  if(kind==="scan")s.append(sv("circle",{cx:10,cy:10,r:7.4,"class":"r"}),p("M15.700 15.700 21.500 21.500",{"class":"q"}),p("M6.800 10.300 9.200 12.600 13.400 8",{"class":"r2","stroke-width":2}));
  if(kind==="na")s.append(p("M7 12h10",{"class":"q0"}));
  return s;}

/* ---------- khung chữ và nút ---------- */
var mode=0,engaged=false;
var segBtns=MODES.map(function(m,i){return el("button",{type:"button","aria-pressed":String(i===0),"class":m.danger?"dg":null,text:m.name,onclick:function(){setMode(i,null,true);}});});
var seg=el("div",{"class":"seg g-seg",role:"group","aria-label":"Chọn mức quyền"},segBtns);
var pcBtns=["Windows 11 bản mới","Windows 10, 11 bản cũ"].map(function(n,i){return el("button",{type:"button","aria-pressed":String(i===0),text:n,onclick:function(){setPc(i);}});});
var top=el("div",{"class":"g-top"},seg,el("div",{"class":"g-pc",role:"group","aria-label":"Máy của bạn"},el("span",{text:"Máy của bạn"}),el("div",{"class":"seg"},pcBtns)));
/* ba đoạn chữ xếp chồng một ô: đổi mức thì phần bên dưới không nhảy */
var infos=MODES.map(function(m){return el("div",{"class":m.danger?"dg":null},el("p",{"class":"g-does",text:m.does}),el("p",{"class":"g-use"},m.more?m.more+" ":null,m.danger?null:el("b",{text:"Dùng khi: "}),m.use));});
var host=el("div",{"class":"g-host"}),lay=el("div",{"class":"g-lay","aria-hidden":"true"});
var pT=el("p",{"class":"g-pt"}),pS=el("p",{"class":"g-ps"}),bar=el("i"),
  yes=el("button",{type:"button","class":"btn go",text:"Cho phép",onclick:function(){press("yes");}}),
  no=el("button",{type:"button","class":"btn",text:"Từ chối",onclick:function(){press("no");}}),
  hint=el("span",{"class":"g-hint",text:"Chưa bấm thì cảnh sẽ tự chọn."}),
  btns=el("div",{"class":"g-btns"},yes,no),tm=el("div",{"class":"g-tm"},el("span",{"class":"g-bar","aria-hidden":"true"},bar),hint);
var none=el("p",{"class":"g-none",text:"Không có nút để bấm. Bạn khó mà cản kịp."});
var panel=el("div",{"class":"g-panel",role:"group","aria-label":"Antigravity xin phép"},pT,pS,btns,tm,none);
var live=el("p",{"class":"sr","aria-live":"polite"});
var stage=el("div",{"class":"g-stage"},host,lay,panel);
/* bảng: hàng là loại việc, cột là mức quyền; tấm nền trượt tới cột đang chọn */
var cells=[],rowHeads=[],heads=MODES.map(function(m){return el("th",{scope:"col",text:m.name});}),colBg=el("div",{"class":"g-col","aria-hidden":"true"});
var table=el("table",{"class":"g-tb"},el("caption",{text:"Bấm vào một hàng để cho việc đó chạy thử ngay."}),
  el("thead",null,el("tr",null,el("th",{scope:"col",text:"Loại việc"}),heads)),
  el("tbody",null,ACTS.map(function(a,r){
    var b=el("button",{type:"button","class":"g-act"+(r>4?" hot":""),"aria-label":"Cho chạy thử: "+a.row,onclick:function(){setMode(mode,r,true);}},icoSvg(r,26),el("span",{text:a.row}));rowHeads.push(b);
    cells[r]=MODES.map(function(m,c){return el("td",{onclick:function(){if(pc&&c===1)return;setMode(c,r,true);}});});
    return el("tr",null,el("th",{scope:"row"},b),cells[r]);})));
function paintCells(){cells.forEach(function(row,r){row.forEach(function(td,c){var u=cellRule(c,r),k=u[0],bad=care(c,r),go=function(x){return x>=0&&x<3&&cellRule(x,r)[0]===k;};
  td.className="c-"+k+(bad?" bad":"")+(go(c-1)?"":" first")+(go(c+1)?"":" last");
  td.replaceChildren(el("div",{"class":"cel"},markSvg(k),el("span",{"class":"lg",text:u[1]}),el("span",{"class":"sm",text:u[2]})));});});}
var wrap=el("div",{"class":"g-wrap"},colBg,table);
root.append(top,el("div",{"class":"g-info"},infos),stage,wrap,
  el("p",{"class":"note",text:"Hộp cát là vùng cách ly: lệnh chạy trong đó chỉ ghi được vào thư mục đang mở và vài chỗ tạm, không tự ra mạng. Trên Windows nó vẫn đọc được thư mục nằm ngoài hồ sơ người dùng, ví dụ ổ D. Ở mức Auto, thêm file mới ở bên ngoài thì nó tự làm, còn việc chỉ đọc file bên ngoài thì tài liệu không ghi rõ. Ở mức Turbo, tải file lên một trang web vẫn hỏi từng lần. Tài khoản trường hay công ty chỉ có mức Auto khi quản trị viên cho phép."}),live);
/* bấm một hàng trong bảng mà cánh cổng đang khuất thì đưa cổng về trước mắt */
table.addEventListener("click",function(){if(stage.getBoundingClientRect().top<60)stage.scrollIntoView({behavior:CN.moving?"smooth":"instant",block:"start"});});

/* ---------- sân khấu 3D ---------- */
var narrow,camD=1;
function cls(w){narrow=w<700;var mid=!narrow&&w<1010;root.classList.toggle("nar",narrow);root.classList.toggle("mid",mid);
  var f=narrow?1:Math.max(1,2.25/(w/(mid?380:500)));camD=1+(f-1)*.75;} /* camD: lùi máy quay khi khung hẹp lại */
cls(root.clientWidth);
var WIDE={az:-.56,el:.21,dist:16.5,target:[-1.05,-.12,.5]},SLIM={az:-.84,el:.25,dist:15.7,target:[-.35,-.5,.55]};
var v0=view();
function view(){var v=narrow?SLIM:WIDE;return {az:v.az,el:v.el,dist:v.dist*camD,target:v.target};}
var s=CN.scene3d(host,Object.assign({fov:24,aspect:.1,shadows:true,minEl:.04,maxEl:1.1,env:.42,exposure:1.05,label:"Đường ray đưa sáu việc của Antigravity tới một cổng hình logo Trường Đại học Thành Đông"},v0));
var sc=s.scene,C3=function(c){return new T.Color(c);};
var cSky=C3(col("--sky")),cLo=C3(col("--sky-lo")),cInk=C3(col("--ink")),cSun=C3(col("--sun")),cPan=C3(col("--panel")),cP2=C3(col("--panel-2")),cLine=C3(col("--line")),cW=C3("#ffffff");
var GY=-1.98; /* mặt sàn */
var sunL=new T.DirectionalLight("#ffffff",2.3);sunL.position.set(-5,9,7);sunL.castShadow=true;sunL.shadow.mapSize.set(2048,1024);
var sh=sunL.shadow.camera;sh.left=-10;sh.right=10;sh.top=6;sh.bottom=-6;sh.near=1;sh.far=26;sunL.shadow.radius=5;sunL.shadow.bias=-.0004;sunL.shadow.normalBias=.03;sc.add(sunL,sunL.target);
var fill=new T.DirectionalLight(cLo,.8);fill.position.set(7,3,6);sc.add(fill);
sc.add(new T.HemisphereLight("#ffffff",cP2,1.25));
var floor=new T.Mesh(new T.PlaneGeometry(60,40),new T.ShadowMaterial({color:cInk,opacity:.17}));floor.rotation.x=-Math.PI/2;floor.position.y=GY;floor.receiveShadow=true;sc.add(floor);
function std(c,r,m,o){return new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:r,metalness:m||0,clearcoat:.6,clearcoatRoughness:.25},o));}
function add(p,g,m,x,y,z,ns){var q=new T.Mesh(g,m);q.position.set(x||0,y||0,z||0);q.castShadow=!ns;q.receiveShadow=true;p.add(q);return q;}
var mWhite=std(cPan.clone().lerp(cW,.55),.34),mPale=std(cP2.clone().lerp(cW,.25),.4),mNavy=std(cInk,.28,.15),mSky=std(cSky,.3);

/* đường ray: hai đoạn, hở đúng chỗ lá chắn */
var RY=-.86;
[[-8.3,-.2],[.2,7.35]].forEach(function(r){var L=r[1]-r[0],x=(r[0]+r[1])/2;
  add(sc,new T.RoundedBoxGeometry(L,.13,.98,4,.06),mWhite,x,RY,0);
  add(sc,new T.RoundedBoxGeometry(L-.05,.1,.62,3,.05),mNavy,x,RY-.1,0);
  [r[0]+1.1,r[1]-1.1,(r[0]+r[1])/2].forEach(function(px){add(sc,new T.CylinderGeometry(.055,.055,RY-GY-.1,16),mPale,px,(RY+GY)/2-.05,0);add(sc,new T.CylinderGeometry(.2,.24,.05,28),mPale,px,GY+.025,0);});});
/* vạch sáng chạy theo hướng ray */
var dX=[],i;for(i=-8.05;i<-.35;i+=.43)dX.push(i);for(i=.44;i<7.2;i+=.43)dX.push(i);
var ND=dX.length,dash=new T.InstancedMesh(new T.RoundedBoxGeometry(.2,.022,.075,2,.01),new T.MeshBasicMaterial({color:"#ffffff"}),ND),M4=new T.Matrix4(),tc=new T.Color();
for(i=0;i<ND;i++){M4.makeTranslation(dX[i],RY+.066,0);dash.setMatrixAt(i,M4);dash.setColorAt(i,cLo);}sc.add(dash);

/* cổng = vòng logo */
var K=.00778,RA=1.14,gate=new T.Group();sc.add(gate);
function torusBand(r0,r1,hx,rad,mat){var p=[],n=5,i,a;function c(cx,cy,a0){for(i=0;i<=n;i++){a=a0+i/n*Math.PI/2;p.push(new T.Vector2(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad));}}
  c(r1-rad,hx-rad,0);c(r0+rad,hx-rad,Math.PI/2);c(r0+rad,-hx+rad,Math.PI);c(r1-rad,-hx+rad,Math.PI*1.5);p.push(p[0].clone());
  var g=new T.LatheGeometry(p,112);g.rotateZ(Math.PI/2);var m=add(gate,g,mat);return m;}
torusBand(1.2,1.7,.17,.03,mWhite);torusBand(1.685,1.83,.27,.06,mNavy);torusBand(1.125,1.215,.21,.035,mNavy);
(function(){ /* chữ trên vòng, đúng nét logo thật */
  var L=window.TDU_LOGO;if(!L)return;
  function inside(p,q){var c=false;for(var i=0,j=q.length-1;i<q.length;j=i++){if((q[i][1]>p[1])!==(q[j][1]>p[1])&&p[0]<(q[j][0]-q[i][0])*(p[1]-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;}return c;}
  function build(list){var out=list.filter(function(a){return !a.hole;}).map(function(a){return {p:a.p,s:new T.Shape(a.p.map(function(q){return new T.Vector2(q[0]*K,-q[1]*K);}))};});
    list.forEach(function(a){if(!a.hole)return;var o=out.find(function(b){return inside(a.p[0],b.p);});if(o)o.s.holes.push(new T.Path(a.p.map(function(q){return new T.Vector2(q[0]*K,-q[1]*K);})));});
    var g=new T.ExtrudeGeometry(out.map(function(b){return b.s;}),{depth:.022,bevelEnabled:false});g.translate(0,0,.168);return g;}
  var gt=build(L.text),gs=build(L.star),ms=std(cSun,.35);
  [-Math.PI/2,Math.PI/2].forEach(function(a){var g=new T.Group();g.rotation.y=a;add(g,gt,mNavy,0,0,0,true);add(g,gs,ms,0,0,0,true);gate.add(g);});})();
/* chân cổng */
add(gate,new T.RoundedBoxGeometry(.8,.2,2.1,4,.09),mNavy,0,GY+.1,0);
add(gate,new T.RoundedBoxGeometry(1.15,.09,2.6,3,.04),mPale,0,GY+.045,0);
/* hạt đèn quanh vòng */
var NB=60,bead=new T.InstancedMesh(new T.SphereGeometry(.024,12,8),new T.MeshBasicMaterial({color:"#ffffff"}),NB*2);
for(i=0;i<NB*2;i++){var a=(i%NB)/NB*Math.PI*2;M4.makeTranslation(i<NB?-.172:.172,Math.cos(a)*1.625,Math.sin(a)*1.625);bead.setMatrixAt(i,M4);bead.setColorAt(i,cLo);}gate.add(bead);

/* màn trập 8 lá: tính lại hình một lá, vẽ 8 bản xoay 45 độ */
var NA=14,NV=NA*6+12,ip=new Float32Array(NV*3),inn=new Float32Array(NV*3),ic=new Float32Array(NV*3),ig=new T.BufferGeometry();
ig.setAttribute("position",new T.BufferAttribute(ip,3).setUsage(T.DynamicDrawUsage));ig.setAttribute("normal",new T.BufferAttribute(inn,3).setUsage(T.DynamicDrawUsage));ig.setAttribute("color",new T.BufferAttribute(ic,3));
var mBlade=std(cSky.clone().lerp(cLo,.42),.27,.05,{vertexColors:true,side:T.DoubleSide,clearcoat:.9});
var iris=new T.InstancedMesh(ig,mBlade,8);for(i=0;i<8;i++){M4.makeRotationX(i*Math.PI/4);iris.setMatrixAt(i,M4);}iris.castShadow=true;iris.receiveShadow=true;iris.frustumCulled=false;gate.add(iris);
var irisA=-1;
function shutter(o){ /* o: 0 khép kín, 1 mở hết */
  if(Math.abs(o-irisA)<.0004)return;irisA=o;var R=RA+.03,a=o*R*.995,g=.006,TL=.2,BX=.085,q=Math.PI/4,n=0,i,A=-Math.acos(clamp(a/R,-1,1)),B,vz,vy;
  function dep(z,y){return -.09+TL*(z-a)*.55;} /* mép dẫn nhô ra trước, đuôi lùi sau */
  if(a/Math.cos(q/2)<R){B=q-Math.acos(clamp((a-g)/R,-1,1));/* giao hai mép */vz=a;var a2=a-g;vy=(a2-a*Math.cos(q))/Math.sin(q);}
  else{B=-A;vz=Math.cos(B)*R;vy=Math.sin(B)*R;}
  function v(x,z,y,nx,nz,ny,c){var j=n*3;ip[j]=x;ip[j+1]=y;ip[j+2]=z;inn[j]=nx;inn[j+1]=ny;inn[j+2]=nz;ic[j]=ic[j+1]=ic[j+2]=c;n++;}
  var kk=TL*.55,nl=Math.hypot(1,kk),Fx=-1/nl,Fz=kk/nl;
  for(i=0;i<NA;i++){var t0=lerp(A,B,i/NA),t1=lerp(A,B,(i+1)/NA),z0=Math.cos(t0)*R,y0=Math.sin(t0)*R,z1=Math.cos(t1)*R,y1=Math.sin(t1)*R;
    v(dep(vz),vz,vy,Fx,Fz,0,1);v(dep(z0),z0,y0,Fx,Fz,0,1);v(dep(z1),z1,y1,Fx,Fz,0,1);
    v(BX,vz,vy,1,0,0,1);v(BX,z1,y1,1,0,0,1);v(BX,z0,y0,1,0,0,1);}
  var az=Math.cos(A)*R,ay=Math.sin(A)*R,bz=Math.cos(B)*R,by=Math.sin(B)*R;
  function wall(z0,y0,z1,y1,nz,ny,c){v(dep(z0),z0,y0,nz,ny,0,c);v(dep(z1),z1,y1,nz,ny,0,c);v(BX,z1,y1,nz,ny,0,c);v(dep(z0),z0,y0,nz,ny,0,c);v(BX,z1,y1,nz,ny,0,c);v(BX,z0,y0,nz,ny,0,c);}
  wall(vz,vy,az,ay,-Fx,-Fz,.6);wall(vz,vy,bz,by,-Fx,-Fz,.6);
  ig.attributes.position.needsUpdate=ig.attributes.normal.needsUpdate=ig.attributes.color.needsUpdate=true;
  iris.rotation.x=(1-o)*.95;iris.visible=o<.985;}

/* biển hiệu lật trên đỉnh cổng */
function symTex(kind){var c=document.createElement("canvas"),z=256;c.width=c.height=z;var g=c.getContext("2d"),bg={go:"--sky",ask:"--bg",stop:"--sun",bad:"--sun",deny:"--ink",box:"--bg",scan:"--bg",idle:"--bg"}[kind],fg={ask:"--ink",box:"--sky",scan:"--sky",idle:"--sky"}[kind]||"--bg";
  g.fillStyle=col(bg);g.fillRect(0,0,z,z);g.strokeStyle=g.fillStyle=col(fg);g.lineWidth=27;g.lineCap=g.lineJoin="round";g.beginPath();
  if(kind==="go"||kind==="bad"){g.moveTo(74,134);g.lineTo(112,171);g.lineTo(184,90);g.stroke();}
  else if(kind==="stop"||kind==="deny"){g.moveTo(86,86);g.lineTo(170,170);g.moveTo(170,86);g.lineTo(86,170);g.stroke();}
  else if(kind==="ask"){g.lineWidth=24;g.arc(128,101,37,Math.PI*1.02,Math.PI*.36);g.quadraticCurveTo(128,144,128,160);g.stroke();g.beginPath();g.arc(128,196,16,0,7);g.fill();}
  else if(kind==="box"){g.lineWidth=15;g.strokeRect(62,66,132,124);g.fillRect(100,112,56,56);}
  else if(kind==="scan"){g.lineWidth=20;g.arc(114,114,52,0,7);g.stroke();g.beginPath();g.moveTo(154,154);g.lineTo(194,194);g.stroke();}
  else{[-44,0,44].forEach(function(d){g.beginPath();g.arc(128+d,128,13,0,7);g.fill();});}
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
var SY={};["idle","go","bad","ask","stop","deny","box","scan"].forEach(function(k){SY[k]=symTex(k);});
var badge=new T.Group(),bFlip=new T.Group();badge.position.set(0,2.22,0);sc.add(badge);badge.add(bFlip);
add(sc,new T.CylinderGeometry(.045,.045,.3,14),mNavy,0,1.92,0);
(function(){var g=new T.CylinderGeometry(.36,.36,.12,56);g.rotateX(Math.PI/2);add(bFlip,g,mNavy);})();
var bFace=add(bFlip,new T.CircleGeometry(.31,48),new T.MeshBasicMaterial({map:SY.idle,toneMapped:false}),0,0,.0615,true);bFace.receiveShadow=false;
var bBack=add(bFlip,new T.CircleGeometry(.31,48),bFace.material,0,0,-.0615,true);bBack.rotation.y=Math.PI;
var symNow="idle",symNext=null,flip=0;
var stEl=el("span",{"class":"g-state"});lay.append(stEl);
var STXT={idle:"",go:"Cho qua",ask:"Dừng, hỏi bạn",stop:"Dừng lại",deny:"Bạn từ chối",box:"Vào hộp cát",scan:"Đang tự soát"};
function setSym(k,txt){stEl.textContent=txt||STXT[k];stEl.classList.toggle("hot",k==="stop"||k==="bad");if(k===symNow&&!symNext)return;symNext=k;flip=symNext===symNow?0:Math.max(flip,.001);}

/* khay "không làm" */
var tray=new T.Group();sc.add(tray);
add(tray,new T.RoundedBoxGeometry(4.5,.1,1.05,4,.05),mWhite);
[[0,.55,4.6,.09],[0,-.55,4.6,.09]].forEach(function(b){add(tray,new T.RoundedBoxGeometry(b[2],.2,b[3],3,.04),mNavy,b[0],.04,b[1]);});
[[-2.27],[2.27]].forEach(function(b){add(tray,new T.RoundedBoxGeometry(.09,.2,1.19,3,.04),mNavy,b[0],.04,0);});
var trayLb=el("span",{"class":"g-lb g-tl"});lay.append(trayLb);

/* bảy gói việc */
var pkGeo=new T.RoundedBoxGeometry(.92,.92,.92,6,.17),glowT=(function(){var c=document.createElement("canvas");c.width=c.height=128;var g=c.getContext("2d"),r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,"rgba(255,255,255,.95)");r.addColorStop(.45,"rgba(255,255,255,.35)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);})();
var mIcon=std(cW,.4,0,{emissive:cW,emissiveIntensity:.12});
var packs=ACTS.map(function(a,i){var g=new T.Group(),hot=i>4,m=std(hot?cSun:cSky.clone().lerp(cInk,.12),.3,.02,{clearcoat:1,clearcoatRoughness:.12});
  add(g,pkGeo,m);add(g,new T.RoundedBoxGeometry(.935,.05,.935,3,.024),hot?std(cSun.clone().lerp(cInk,.35),.4):mNavy,0,-.29,0,true);
  var ig2=icoGeo(i,.5);[[0,0,.455,0],[-.455,0,0,-Math.PI/2],[0,0,-.455,Math.PI],[.455,0,0,Math.PI/2]].forEach(function(f){var q=add(g,ig2,mIcon,f[0],.07,f[2],true);q.rotation.y=f[3];});
  var gl=new T.Mesh(new T.PlaneGeometry(1.5,1.2),new T.MeshBasicMaterial({map:glowT,color:hot?cSun:cSky,transparent:true,depthWrite:false,opacity:.55}));gl.rotation.x=-Math.PI/2;gl.position.y=RY+.085;sc.add(gl);sc.add(g);
  var lb=el("span",{"class":"g-lb"+(hot?" hot":""),text:a.lb});lay.append(lb);
  return {i:i,g:g,m:m,gl:gl,lb:lb,pos:new T.Vector3(),tgt:new T.Vector3(),vel:new T.Vector3(),k:1,kt:1,ry:0,ryt:0,tilt:0,px:0,pv:0,free:false,where:"queue",lift:0,lw:0,off:false,ph:i*1.3,box:0,boxT:0};});
s.pick(packs.map(function(p){return p.g;}),function(o){var p=packs.find(function(q){return q.g===o;});if(p)setMode(mode,p.i,true);},function(o){packs.forEach(function(p){p.hov=p.g===o;p.lb.classList.toggle("hov",p.hov);});});
/* hộp cát: hộp kính có khung, bọc quanh gói "Chạy lệnh" */
var glass=new T.Group(),GH=.66;packs[2].g.add(glass);
var gm=new T.Mesh(new T.BoxGeometry(GH*2,GH*2,GH*2),new T.MeshPhysicalMaterial({color:cSky.clone().lerp(cW,.35),transparent:true,opacity:.24,roughness:.05,clearcoat:1,depthWrite:false}));gm.renderOrder=3;glass.add(gm);
[-1,1].forEach(function(a){[-1,1].forEach(function(b){[[0,a,b,0,0,1],[a,0,b,0,1,0],[a,b,0,1,0,0]].forEach(function(q){var c=add(glass,new T.CapsuleGeometry(.03,GH*2,4,10),mNavy,q[0]*GH,q[1]*GH,q[2]*GH);if(q[5])c.rotation.z=Math.PI/2;else if(q[3])c.rotation.x=Math.PI/2;});});});
add(glass,new T.BoxGeometry(GH*2-.02,.1,GH*2-.02),mPale,0,-GH+.06,0,true);
/* tấm sáng quét qua gói việc khi Auto tự soát */
var beamM=new T.Mesh(new T.PlaneGeometry(1.35,1.35),new T.MeshBasicMaterial({map:glowT,color:cSky,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));beamM.rotation.y=Math.PI/2;sc.add(beamM);
/* vòng sóng khi một việc được làm xong */
var wave=new T.Mesh(new T.RingGeometry(.93,1,72),new T.MeshBasicMaterial({color:cSky,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));sc.add(wave);var waveT=9;
function ripple(p,hot){wave.position.copy(p.pos);wave.material.color.copy(hot?cSun:cSky);waveT=0;}

/* ---------- kịch bản ---------- */
var FL=.02,STOPX=-1.12,Q0=-2.42,QS=1.06,queue=[],nDone=0,nTray=0,dGap=0,active=null,gen=null,wait=null,decision=null,hold=false,irisT=0,irisV=0,irisO=0,beadM="idle",bladeHot=0,bladeHotT=0,trayT=1,trayY=1,clock=0;
var qSlot=function(j){return Q0-j*QS;},dSlot=function(j){return narrow?5.35-j*1.01:6.75-j*1.12;},tSlot=function(j){return new T.Vector3(trayPos.x-1.74+j*.87,GY+.47,trayPos.z);};
var trayPos=new T.Vector3();
function rule(i){return cellRule(mode,i)[0];}
function reflow(){queue.forEach(function(p,j){p.where="queue";p.free=false;p.tgt.set(qSlot(j),FL,0);p.kt=1;p.ryt=0;});}
var lateT=0; /* gói đi trước rời chỗ rồi hàng sau mới dồn lên */
function base(){return MODES[mode].open;}
function anim(d,f,e){return {d:d,f:f,e:e||E.inOut};}
function panelSet(p,k,msg,hot){pT.textContent=p?ACTS[p.i].eg:"";pS.textContent=msg||"";panel.classList.toggle("hot",!!hot);none.style.visibility=k==="stop"?"hidden":"";panel.classList.toggle("asking",k==="ask");
  [yes,no].forEach(function(b){b.setAttribute("aria-disabled",String(k!=="ask"));});if(k!=="ask")bar.style.transform="scaleX(0)";}
function cell(i){cells.forEach(function(r,a){r.forEach(function(td,b){td.classList.toggle("on",a===i&&b===mode);});rowHeads[a].classList.toggle("on",a===i);});}
function* through(p,hot){if(p.boxT)dGap+=.22;var x0=p.pos.x,x1=dSlot(nDone++)-dGap,d=(x1-x0)/6.1;p.free=true;
  yield anim(d,function(k){p.pos.x=lerp(x0,x1,k);p.pos.y=FL;p.pos.z=0;},function(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;});
  if(p.boxT)dGap+=.22;p.tgt.set(x1,FL,0);p.free=false;p.where="done";p.lb.textContent=ACTS[p.i].done;p.lb.classList.add("fin");ripple(p,hot);}
function* toTray(p,txt){var a=p.pos.clone(),b=tSlot(nTray++),r0=p.k;p.free=true;p.where="tray";p.kt=.74;p.lb.textContent="";
  yield anim(.85,function(k){p.pos.lerpVectors(a,b,k);p.pos.y+=Math.sin(k*Math.PI)*1.15;p.k=lerp(r0,.74,k);p.ry=k*Math.PI*2;},E.inOut);
  p.tgt.copy(b);p.free=false;p.ry=0;trayLb.textContent=txt;}
function* handle(p){var r=rule(p.i),bad=care(mode,p.i),end=p.i===4&&bad,x0;active=p;p.where="active";cell(p.i);beadM="scan";
  if(r==="go"){panelSet(p,"go",bad?(p.i===2?"Chạy luôn, không có hộp cát bọc ngoài.":end?"Gửi luôn, không hỏi. Thư đã đi thì khó gọi lại.":"Trôi thẳng, không ai hỏi bạn."):"Nằm trong thư mục đang mở nên làm luôn, không hỏi.",bad);
    irisT=1;setSym(bad?"bad":"go",end?"Gửi mà không hỏi":null);beadM=bad?"hot":"go";yield anim(.12);yield* through(p,bad);if(end){beadM="hot";yield anim(1.6);}else if(!bad)yield anim(.5);irisT=base();yield anim(.25);}
  else if(r==="box"){panelSet(p,"box","Lệnh được bọc vào hộp cát trước khi chạy.");setSym("box");beadM="scan";x0=p.pos.x;p.free=true;
    yield anim(.7,function(k){p.pos.x=lerp(x0,STOPX-.14,k);},E.out);p.boxT=1;yield anim(.75);
    panelSet(p,"box","Có hộp cát nên không hỏi. Nhưng nó vẫn sửa, xóa được file trong thư mục đang mở.");irisT=1;beadM="go";yield anim(.35);yield* through(p);yield anim(1.7);irisT=base();yield anim(.25);}
  else if(r==="scan"){panelSet(p,"scan","Nó đang tự soát xem việc này có nguy hiểm không.");setSym("scan");beadM="fast";irisT=.12;x0=p.pos.x;p.free=true;
    yield anim(.7,function(k){p.pos.x=lerp(x0,STOPX-.15,k);},E.out);
    yield anim(1.5,function(k){beamM.position.set(p.pos.x+Math.sin(k*Math.PI*3)*.62,p.pos.y,0);beamM.material.opacity=Math.sin(k*Math.PI)*.95;},function(t){return t;});
    panelSet(p,"scan","An toàn, làm lại được, nên cho qua. Nếu nguy hiểm thì nó vẫn dừng lại hỏi bạn.");setSym("go","Soát xong, an toàn");beadM="go";irisT=1;yield anim(.5);yield* through(p);yield anim(1.4);irisT=base();yield anim(.25);}
  else{x0=p.pos.x;p.free=true;setSym("idle");
    if(r==="stop"){panelSet(p,"stop","Đang trôi tới cổng.");
      var x9=-.72,deny=p.i===6;yield anim(.62,function(k){p.pos.x=lerp(x0,-1.5,k);},function(t){return t*t*.6+t*.4;});
      irisT=0;fast=true;bladeHotT=1;beadM="hot";setSym("stop",deny?"Cấm hẳn":null);panelSet(p,"stop",deny?"Có trong danh sách Deny thì mức nào cũng bị chặn, kể cả Turbo.":"Nó không tự đăng nhập hay trả tiền. Bạn tự làm trên trang đó rồi bảo nó đi tiếp.",true);
      yield anim(.17,function(k){p.pos.x=lerp(-1.5,x9,k);},function(t){return t;});
      yield anim(.75,function(k){p.pos.x=lerp(x9,STOPX-.25,k);p.kick=Math.sin(k*Math.PI*2.5)*(1-k)*.2;},E.out);p.kick=0;
      yield anim(1.7);yield* toTray(p,deny?"Bị cấm, không làm":"Dừng, để bạn tự làm");fast=false;yield anim(.9);bladeHotT=0;irisT=base();beadM="idle";yield anim(.3);}
    else{panelSet(p,"wait","Đang tới cổng.");irisT=0;
      yield anim(.75,function(k){p.pos.x=lerp(x0,STOPX,k);},E.out);
      beadM="ask";setSym("ask");panelSet(p,"ask",pc&&(p.i===2||p.i===3)?"Máy này không có hộp cát nên lệnh nào cũng hỏi.":mode===1&&p.i===1?"Ghi đè file bên ngoài thì vẫn hỏi bạn.":"Nó dừng lại, chờ bạn quyết định.");decision=null;
      yield {ask:true,max:engaged?14:5.5,t:0};
      var ok=decision==="yes";decision=null;
      if(ok){setSym("go","Bạn cho phép");beadM="go";irisT=1;panelSet(p,"go","Bạn cho phép, cổng mở.");yield anim(.38);yield* through(p);irisT=base();yield anim(.3);}
      else{setSym("deny");beadM="idle";panelSet(p,"no","Bạn từ chối, việc này không được làm.");yield anim(.45);yield* toTray(p,"Bạn từ chối, không làm");irisT=base();yield anim(.3);}}}
  active=null;}
var fast=false;
function* flow(first){
  while(true){
    active=null;nDone=nTray=dGap=0;decision=null;fast=false;irisT=base();bladeHotT=0;beadM="idle";beamM.material.opacity=0;setSym("idle");cell(-1);trayLb.textContent="Không làm";
    var only=first!=null,skip=first===6?5:6;queue=packs.filter(function(p){return p.i!==skip;});packs[skip].where="none";packs[skip].kt=0;packs[skip].free=false;
    if(first!=null){var at=queue.findIndex(function(p){return p.i===first;});queue.unshift(queue.splice(at,1)[0]);}first=null;
    var from=queue.map(function(p){p.free=true;p.boxT=0;p.lb.textContent=ACTS[p.i].lb;p.lb.classList.remove("fin");p.kick=0;p.where="queue";return {x:p.pos.x,y:p.pos.y,z:p.pos.z,k:p.k,far:p.pos.x>-1||p.pos.z>.3||p.k<.5};});
    panelSet(null,"",mode===2?"Cổng mở toang, gần như không có câu hỏi nào.":"Sáu việc Antigravity muốn làm đang xếp hàng.",mode===2);
    yield anim(.85,function(k){queue.forEach(function(p,j){var f=from[j],q=clamp(k*1.5-j*.09,0,1);if(f.far){if(q<.4){p.k=f.k*(1-q/.4);p.pos.set(f.x,f.y,f.z);}else{p.box=0;p.k=E.back((q-.4)/.6);p.pos.set(qSlot(j),FL,0);}}else{p.pos.set(lerp(f.x,qSlot(j),E.out(q)),lerp(f.y,FL,q),0);p.k=lerp(f.k,1,q);}p.ry=0;});},function(t){return t;});
    queue.forEach(function(p){p.k=1;});reflow();yield anim(.35);
    while(queue.length){var p=queue.shift();lateT=.42;yield* handle(p);if(only&&!CN.moving)return;only=false;} /* tắt chuyển động: dừng ở kết quả của đúng việc vừa bấm */
    cell(-1);panelSet(null,"",mode===0&&pc?"Hết hàng đợi. Lệnh nào trên máy này cũng hỏi bạn trước.":MODES[mode].end,mode===2);
    if(!CN.moving)return;
    yield anim(4.2);if(!CN.moving)return;}}
function next(){var r=gen.next();if(r.done){gen=null;wait=null;return;}wait=r.value;wait.t=0;}
function drive(dt){if(!gen)return;
  if(wait){if(wait.ask){if(decision==null){if(!hold)wait.t+=dt;bar.style.transform="scaleX("+Math.min(1,wait.t/wait.max).toFixed(3)+")";if(wait.t<wait.max)return;decision=AUTO[active.i];}}
    else{wait.t+=dt;var k=wait.d?Math.min(1,wait.t/wait.d):1;if(wait.f)wait.f(k===1?1:wait.e(k));if(k<1)return;}wait=null;}
  next();}
function flush(){var n=0;while(gen&&n++<400){if(wait){if(wait.ask&&decision==null)return;if(wait.f)wait.f(1);wait=null;}next();}}
function snap(){if(lateT>0){lateT=0;reflow();}irisO=irisT;irisV=0;bladeHot=bladeHotT;trayY=trayT;waveT=9;beamM.material.opacity=0;if(symNext){symNow=symNext;symNext=null;flip=0;bFace.material.map=SY[symNow];}
  packs.forEach(function(p){if(!p.free)p.pos.copy(p.tgt);p.vel.set(0,0,0);p.tilt=0;p.pv=0;p.px=p.pos.x;if(p.where==="none")p.k=0;else if(p.where!=="tray")p.k=1;p.kick=0;p.box=p.boxT;});world(0);s.draw();}
function begin(first){lateT=0;gen=flow(first);wait=null;next();if(!CN.moving){flush();snap();}}
function press(d){if(!wait||!wait.ask||decision!=null)return;engaged=true;decision=d;var p=active;
  live.textContent=(d==="yes"?"Bạn cho phép: ":"Bạn từ chối: ")+ACTS[p.i].eg.toLowerCase()+".";
  if(!CN.moving){flush();snap();}}
function setMode(m,first,user){if(pc&&m===1)m=0;mode=m;var d=MODES[m];
  segBtns.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===m));});heads.forEach(function(h,i){h.classList.toggle("cur",i===m);});cells.forEach(function(r){r.forEach(function(td,i){td.classList.toggle("cur",i===m);});});slide();
  infos.forEach(function(n,i){n.classList.toggle("on",i===m);});panel.classList.toggle("noask",m===2);
  if(user){live.textContent="Mức "+d.name+". "+d.does+(first!=null?" "+ACTS[first].row+": "+cellRule(m,first)[1].toLowerCase()+".":"");begin(first);}}
function setPc(v){pc=v;pcBtns.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===v));});segBtns[1].disabled=!!v;segBtns[1].title=v?"Máy này không có mức Auto":"";root.classList.toggle("w10",!!v);paintCells();setMode(mode,null,true);
  live.textContent=v?"Windows 10, 11 bản cũ: không có mức Auto, và lệnh nào chạy trên máy cũng hỏi trước.":"Windows 11 bản mới: có đủ ba mức.";}
/* tấm nền của cột đang chọn */
function slide(){var h=heads[mode];if(!h.offsetWidth)return;colBg.style.width=h.offsetWidth+"px";colBg.style.transform="translateX("+h.offsetLeft+"px)";colBg.style.top=(table.tHead.offsetTop-4)+"px";colBg.classList.toggle("dg",mode===2);}
[["pointerenter",true],["pointerleave",false],["focusin",true],["focusout",false]].forEach(function(e){panel.addEventListener(e[0],function(ev){if(e[0]==="focusin"&&!ev.target.matches(":focus-visible"))return;hold=e[1];});});

/* ---------- mỗi khung hình ---------- */
var V=new T.Vector3();
function world(dt){clock+=dt;if(lateT>0&&(lateT-=dt)<=0)reflow();
  /* màn trập: lò xo tắt dần */
  var w=fast?34:11;irisV+=((irisT-irisO)*w*w-2*w*.82*irisV)*dt;irisO+=irisV*dt;shutter(clamp(irisO,0,1));
  bladeHot+=(bladeHotT-bladeHot)*Math.min(1,dt*(bladeHotT?16:5));mBlade.color.copy(cSky).lerp(cLo,.42).lerp(cSun,bladeHot);
  /* biển hiệu lật */
  if(symNext){flip+=dt*4.4;if(flip>=.5&&symNow!==symNext){symNow=symNext;bFace.material.map=SY[symNow];}if(flip>=1){flip=0;symNext=null;}}
  var fk=E.inOut(clamp(flip,0,1));bFlip.rotation.y=fk*Math.PI;badge.rotation.y=s.angle.az;
  /* đèn quanh vòng */
  for(var i=0;i<NB*2;i++){var u=(i%NB)/NB,b;if(beadM==="scan"||beadM==="fast"){b=Math.pow(1-((u-clock*(beadM==="fast"?2.6:1.1))%1+1)%1,3);tc.copy(cLo).lerp(cSky,b);}
    else if(beadM==="go")tc.copy(cSky);else if(beadM==="hot")tc.copy(cSun);
    else if(beadM==="ask"){b=.5+.5*Math.sin(clock*4.2);tc.copy(cLo).lerp(cInk,((i%NB)%5<3?1:0)*(CN.moving?.35+.65*b:1));}else tc.copy(cLo);
    bead.setColorAt(i,tc);}bead.instanceColor.needsUpdate=true;
  for(i=0;i<ND;i++){var h=(((dX[i]*.2-clock*.62)%1)+1)%1;tc.copy(cLo).lerp(cSky,CN.moving?Math.pow(h,5):.25);dash.setColorAt(i,tc);}dash.instanceColor.needsUpdate=true;
  trayY+=(trayT-trayY)*Math.min(1,dt*6);
  tray.position.set(trayPos.x,GY+.06,trayPos.z);tray.scale.setScalar(Math.max(.001,trayY));tray.visible=trayY>.02;
  packs.forEach(function(p){if(!p.free&&dt){var q=9;p.vel.x+=((p.tgt.x-p.pos.x)*q*q-2*q*p.vel.x)*dt;p.pos.x+=p.vel.x*dt;p.pos.y+=(p.tgt.y-p.pos.y)*Math.min(1,dt*9);p.pos.z+=(p.tgt.z-p.pos.z)*Math.min(1,dt*9);p.k+=(p.kt-p.k)*Math.min(1,dt*9);}
    if(dt){var vx=(p.pos.x-p.px)/dt,ax=(vx-p.pv)/dt;p.pv=vx;p.px=p.pos.x;var want=p.where==="tray"?0:clamp(ax*.011,-.3,.3);p.tilt+=(want-p.tilt)*Math.min(1,dt*9);}
    p.lift+=((p.hov?.14:0)-p.lift)*Math.min(1,dt*10||1);
    p.box+=(p.boxT-p.box)*Math.min(1,dt*7);var air=p.where!=="tray"&&p.where!=="none",bob=air&&CN.moving?Math.sin(clock*1.9+p.ph)*.028:0;
    p.g.position.set(p.pos.x,p.pos.y+bob+p.lift,p.pos.z);p.g.rotation.set(0,p.ry,-p.tilt+(p.kick||0));p.g.scale.setScalar(Math.max(.001,p.k));p.g.visible=p.k>.02;if(p.i===2){glass.visible=p.box>.02;glass.scale.setScalar(Math.max(.001,1.9-.9*p.box));gm.material.opacity=.24*p.box;}
    p.gl.position.x=p.pos.x;p.gl.visible=air&&Math.abs(p.pos.x)>.35&&p.k>.3;p.gl.material.opacity=.5*p.k-bob*3;});
  if(waveT<1){waveT+=dt*1.25;var e=E.out(clamp(waveT,0,1));wave.visible=true;wave.scale.setScalar(.5+e*.95);wave.material.opacity=(1-e)*.75;wave.rotation.y=s.angle.az;}else wave.visible=false;}
/* nhãn chữ: đặt theo hình chiếu, nhãn nào đè lên nhãn quan trọng hơn thì ẩn */
var used=[];
function put(e,x,y,ax){e.style.transform="translate("+x.toFixed(1)+"px,"+y.toFixed(1)+"px) translate("+(ax||"-50%")+",-100%)";}
s.after=function(){var W=s.size.w;used.length=0;
  V.set(0,2.22,0);var b=s.project(V),r=s.project(V.set(0,2.62,0)),rad=Math.abs(b.y-r.y);put(stEl,b.x+rad+8,b.y+13,"0%");
  V.set(0,0,-1.83);var ringL=s.project(V).x;
  var ord=packs.slice().sort(function(a,c){return (c===active)-(a===active)||(c.hov?1:0)-(a.hov?1:0)||(a.where==="queue"?queue.indexOf(a):9)-(c.where==="queue"?queue.indexOf(c):9)||c.pos.x-a.pos.x;});
  ord.forEach(function(p){var t=p.lb.textContent,vis=!!t&&p.k>.6&&p.where!=="none"&&p.where!=="tray"&&!(p===active&&p.pos.x>-(narrow?3:1.9)&&p.pos.x<1.8);
    if(vis){V.copy(p.g.position);V.y+=(.66+.2*p.box)*p.k;var q=s.project(V),w=t.length*7.4+6;if(p.where==="queue")q.x=Math.min(q.x,ringL-w/2-(narrow?12:2));
      vis=q.x-w/2>-2&&q.x+w/2<W+2&&!used.some(function(u){return Math.abs(u.x-q.x)<(u.w+w)/2+(p.off?8:0)&&Math.abs(u.y-q.y)<20;});
      if(!vis&&p===active){q.x=clamp(q.x,w/2,W-w/2);vis=true;}
      if(vis){used.push({x:q.x,y:q.y,w:w});put(p.lb,q.x,q.y);}}
    p.off=!vis;p.lb.style.opacity=vis?1:0;});
  if(trayY>.5){V.set(trayPos.x+(narrow?.5:.2),GY,trayPos.z+.66);var z=s.project(V);put(trayLb,z.x,z.y+24,"0%");trayLb.style.opacity=1;}else trayLb.style.opacity=0;};
s.frame(function(dt){drive(dt);world(dt);});

function layout(w){cls(w);if(narrow)trayPos.set(-2.35,0,1.72);else trayPos.set(-3.5,0,1.95);slide();}
paintCells();layout(root.clientWidth);
packs.forEach(function(p,j){p.pos.set(qSlot(Math.min(j,5)),FL,0);p.tgt.copy(p.pos);p.k=0;});
setMode(0,null,false);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(slide);
var lastN=narrow;
return {start:function(){if(!gen)begin(null);s.start();},stop:s.stop,still:function(){begin(null);},
  resize:function(w){layout(w);if(narrow!==lastN){lastN=narrow;s.view(view(),0);begin(null);}else{s.view({dist:view().dist},0);if(!CN.moving)snap();}}};
});
