/* ===== Cảnh "agents": ba kiểu làm việc cả đội, ba mô hình 3D =====
   /boost = mũi khoan qua các tầng đá, /swarm = tổ ong, /teamwork = con đường cột mốc.
   Mỗi mô hình là một hàm pose(t): cho giây thứ mấy thì vẽ đúng cảnh đó, nên bấm bước nào cũng nhảy tới được.
   Nội dung theo antigravity.google/docs: boost, swarm, teamwork, learn/choosing-an-agent-pattern. */
CN.module("agents",function(root){
"use strict";
var T=window.THREE,el=CN.el,sv=CN.svg,clamp=CN.clamp,lerp=CN.lerp,E=CN.ease,PI=Math.PI,TAU=PI*2;
var IDS=["boost","swarm","teamwork"];
/* st: [tên bước, lời giải thích, giây bắt đầu, giây tiêu biểu để vẽ hình tĩnh] ; span: khoảng thời gian trên thước giây(0) phút(1) giờ(2) ngày(3) */
var D={
  boost:{sub:"hẹp mà rất khó",head:"Khoan thật sâu một điểm",
    lead:"Hẹp mà rất khó.",diff:"Nhiều agent nối tiếp nhau trên cùng một bài. Người sau cố tìm chỗ hở của người trước, sửa lại rồi mới đi tiếp.",
    span:[0,2],time:"Vài giây tới vài giờ",plan:"Trả phí: Pro, Ultra",sub2:"Gói Plus: Google chưa nói rõ.",
    ex:"File xếp lịch thi vẫn trùng phòng dù đã sửa hai lần. Tìm đúng nguyên nhân, sửa, rồi thử lại với cả danh sách.",
    extra:"Google làm lệnh này cho bài kỹ thuật khó, có cách thử đúng sai. Viết lách hằng ngày thì bỏ qua.",
    end:19.4,st:[
      ["Khoan lượt đầu","Agent thứ nhất làm thử một lời giải. Nhìn thì ổn, nhưng còn một chỗ hở.",0,3.7],
      ["Tìm lỗi","Agent thứ hai đọc lại yêu cầu từ đầu và cố làm cho lời giải trước đổ vỡ.",4.2,6.5],
      ["Sửa, khoan tiếp","Vá xong chỗ hở mới xuống tầng sâu hơn. Agent thứ ba lại soát người thứ hai.",7,14.75],
      ["Kiểm độc lập","Người điều phối tự dò lại từ miệng hố tới đáy. Còn sót thì mở thêm một vòng nữa.",15.2,19.4]]},
  swarm:{sub:"rộng, chia được",head:"Chia ô, làm cùng một lúc",
    lead:"Rộng, chia được từng phần.",diff:"Cuộc chat của bạn thành người điều phối. Mỗi agent giữ một phần riêng, cả đội nói chuyện trên một bảng tin chung.",
    span:[1,2],time:"Vài phút tới vài giờ",plan:"Mọi gói",sub2:"Đang là bản xem trước.",
    ex:"Soát 3 đề cương học phần, mỗi agent một đề cương, một agent soát lại. Ghi lỗi vào một bảng, không sửa file gốc.",
    extra:"Thường có một @verifier cho hai đến bốn thợ. Agent đang chờ thì không tốn, nhưng cả đội vẫn hết hạn mức nhanh hơn hẳn một cuộc chat thường.",
    end:19.6,st:[
      ["Chia ô","Người điều phối chia việc thành phần không đụng nhau, dán lời giao việc lên bảng tin.",0,3.3],
      ["Làm cùng lúc","Mỗi agent một vùng. Ai xong thì báo lên bảng rồi ngủ chờ, lúc ngủ không tốn hạn mức.",3.6,8.6],
      ["Soát lại","@verifier đi soát từng vùng. Thấy lỗi thì dán lên bảng, đúng người làm phần đó dậy sửa.",10,13.7],
      ["Gom kết quả","Người điều phối xem lại các phần rồi báo một kết quả cho bạn.",16.2,19.6]]},
  teamwork:{sub:"lớn, nhiều ngày",head:"Đi qua từng cột mốc",
    lead:"Dự án lớn, kéo dài.",diff:"Nó hỏi thật kỹ lúc đầu, bạn duyệt một lần, rồi cả đội tự đi. Cột mốc nào cũng có cổng kiểm tra, chưa đạt thì quay lại sửa.",
    span:[2,3],time:"Vài giờ tới vài ngày",plan:"Trả phí: Pro, Ultra",sub2:"Gói Plus: Google chưa nói rõ.",
    ex:"Dựng trọn bộ học liệu cho một học phần: đề cương, slide, câu hỏi ôn tập.",
    extra:"Critic đọc soát. Challenger cố làm cho hỏng. Auditor đối chiếu bằng chứng. Success Auditor kiểm trọn lần cuối. Kết quả mặc định nằm trong thư mục teamwork_projects ở thư mục người dùng của bạn, không nằm trong thư mục đang mở.",
    end:22.4,st:[
      ["Hỏi thật kỹ","Làm gì, cho ai, cần những gì, thế nào là xong. Hỏi hết ngay từ vạch xuất phát.",0,3.9],
      ["Bạn duyệt một lần","Bạn đọc bản tóm tắt yêu cầu, sửa nếu cần, rồi duyệt. Từ đây cả đội tự đi.",4.5,5.9],
      ["Qua từng cột mốc","Ở mỗi mốc, ba cổng Critic, Challenger, Auditor lần lượt soát. Trượt cổng nào thì lùi lại sửa.",6.4,11.9],
      ["Kiểm trọn ở đích","Success Auditor đi lại cả chặng đường từ đầu tới cuối, đạt mới giao cho bạn.",17.6,22.4]]}};
var cur="boost",step=-1;

/* =============== khung trang =============== */
var GL={
  boost:'<path class="f" d="M13 5h14v7H13z"/><path class="s" d="M12 15.5h16M13.4 20.5h13.2M15 25.5h10"/><path class="f" d="M16.4 29h7.2L20 37z"/>',
  swarm:'<path class="f" d="M20 13.4l5.8 3.3v6.6L20 26.6l-5.8-3.3v-6.6z"/><path class="s" d="M12.6 2.6l5.4 3.1v6.2l-5.4 3.1-5.4-3.1V5.7zM27.4 2.6l5.4 3.1v6.2l-5.4 3.1-5.4-3.1V5.7zM12.6 25l5.4 3.1v6.2l-5.4 3.1-5.4-3.1v-6.2zM27.4 25l5.4 3.1v6.2l-5.4 3.1-5.4-3.1v-6.2z"/>',
  teamwork:'<path class="s" d="M6 36h17c9 0 10-9 1-10H15c-8-1-8-9 1-9.500h9"/><path class="s" d="M27 18V4"/><path class="f" d="M27 4l9 3.600-9 3.900z"/>'};
var tabs={},pick=el("div",{"class":"ag-pick",role:"group","aria-label":"Chọn kiểu làm việc cả đội"},IDS.map(function(id){
  return tabs[id]=el("button",{type:"button","class":"ag-b","aria-pressed":String(id===cur),onclick:function(){select(id,true);}},
    sv("svg",{viewBox:"0 0 40 40",width:38,height:38,"aria-hidden":"true",html:GL[id]}),
    el("span",{"class":"ag-bt"},el("b",{text:"/"+id}),el("span",{text:D[id].sub})));}));
var host=el("div",{"class":"ag-host"}),ov=el("div",{"class":"ag-ov","aria-hidden":"true"}),stage=el("div",{"class":"ag-stage"},host,ov);
var stepB=[0,1,2,3].map(function(i){return el("button",{type:"button",onclick:function(){jump(i);}},el("i",{"class":"ag-n",text:i+1}),el("span"),el("i",{"class":"ag-bar"}));});
var says={},sayBox=el("div",{"class":"ag-say"},IDS.map(function(id){says[id]=D[id].st.map(function(s){return el("p",{text:s[1]});});return says[id];}).flat());
var again=el("button",{type:"button","class":"btn ag-again",text:"Chạy lại",onclick:function(){replay();}});
/* thước thời gian chung cho cả ba, để thấy ai nhanh ai lâu */
function ruler(d){return el("div",{"class":"ag-ruler","aria-hidden":"true"},el("i",{style:{left:(d.span[0]+.5)/4*100+"%",width:(d.span[1]-d.span[0])/4*100+"%"}}),
  ["giây","phút","giờ","ngày"].map(function(n,k){return el("span",{"class":k>=d.span[0]&&k<=d.span[1]?"on":"",text:n});}));}
var panels={},info=el("div",{"class":"ag-info"},IDS.map(function(id){var d=D[id];
  return panels[id]=el("div",{"class":"ag-p"+(id===cur?" on":"")},
    el("div",{"class":"ag-pa"},el("h4",{text:d.head}),el("p",{"class":"ag-diff"},el("strong",{text:d.lead+" "}),d.diff),
      el("p",{"class":"ag-t",text:"Ví dụ việc của trường"}),el("p",{"class":"ag-ex"},el("code",{text:"/"+id})," "+d.ex)),
    el("div",{"class":"ag-pb"},el("p",{"class":"ag-t",text:"Kéo dài"}),el("p",{"class":"ag-big",text:d.time}),ruler(d),
      el("p",{"class":"ag-t",text:"Gói dùng được"}),el("p",{"class":"ag-big"},d.plan,el("small",{text:d.sub2})),
      el("p",{"class":"ag-extra",text:d.extra})));}));
var live=el("p",{"class":"sr","aria-live":"polite"});
/* bảng để in: khi in thì lớp CSS bị gỡ hết nên bề rộng cột ghi thẳng vào style */
var table=el("table",{"class":"t inonly"},
  el("thead",{},el("tr",{},[["Lệnh","11%"],["Hình dung như","25%"],["Bốn bước","34%"],["Ví dụ việc của trường","17%"],["Kéo dài, gói","13%"]].map(function(h){return el("th",{scope:"col",style:{width:h[1]},text:h[0]});}))),
  el("tbody",{},IDS.map(function(id){var d=D[id];return el("tr",{},el("th",{scope:"row",style:{whiteSpace:"nowrap"},text:"/"+id}),
    el("td",{},el("strong",{text:{boost:"Mũi khoan. ",swarm:"Tổ ong. ",teamwork:"Con đường cột mốc. "}[id]}),d.lead+" "+d.extra),
    el("td",{},d.st.map(function(q,i){return [i?el("br"):null,el("strong",{text:(i+1)+". "+q[0]+": "}),q[1]];}).flat()),
    el("td",{text:"/"+id+" "+d.ex}),el("td",{text:d.time+". "+d.plan+". "+d.sub2}));})));
root.append(pick,el("div",{"class":"ag-main"},
  el("div",{"class":"ag-left"},stage,el("div",{"class":"ag-steps",role:"group","aria-label":"Các bước, bấm để xem lại"},stepB),
    el("div",{"class":"ag-foot"},sayBox,again),
    el("p",{"class":"note ag-note",text:"Hình minh họa, số agent và số vòng thay đổi theo từng việc. Kéo ngang trên hình để xoay."})),info),live,table);

/* =============== đồ nghề 3D =============== */
var s=CN.scene3d(host,{fov:26,az:0,el:.3,dist:20,target:[0,0,0],minEl:.04,maxEl:1.2,shadows:true,aspect:1.38,fit:.96,env:.62,exposure:1.06,label:"Mô hình 3D"});
var scene=s.scene;s.renderer.localClippingEnabled=true;
function col(n){return new T.Color(CN.css(root,"--"+n)||"#88aadd");}
function mx(a,b,t){return a.clone().lerp(b,t);}
var cBg=col("bg"),cPan=col("panel"),cP2=col("panel-2"),cLine=col("line"),cInk=col("ink"),cInk2=col("ink-2"),cSky=col("sky"),cLo=col("sky-lo"),cSun=col("sun"),cSunI=col("sun-ink"),cDeep=mx(cBg,new T.Color("#000"),.45),cOn=col("on-sky");
var sunL=new T.DirectionalLight("#fff",2.3);sunL.position.set(-5,9,8);sunL.castShadow=true;sunL.shadow.mapSize.set(1536,1536);sunL.shadow.bias=-.0006;sunL.shadow.normalBias=.03;
(function(c){c.left=-8;c.right=8;c.top=8;c.bottom=-8;c.near=1;c.far=32;})(sunL.shadow.camera);
var fill=new T.DirectionalLight(cSky,.8);fill.position.set(7,3,5);
var spot=new T.PointLight(cSky,0,7,1.6);
scene.add(sunL,fill,spot);
function M(c,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:.04},o));}
function B(c,o){return new T.MeshBasicMaterial(Object.assign({color:c},o));}
function put(p,g,m,x,y,z){var o=new T.Mesh(g,m);o.position.set(x||0,y||0,z||0);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
function flat(o){o.castShadow=o.receiveShadow=false;return o;}
function V(x,y,z){return new T.Vector3(x,y,z);}
/* đi qua các mốc [giây, giá trị], êm ở hai đầu mỗi đoạn */
function key(t,k,e){var n=k.length;if(t<=k[0][0])return k[0][1];for(var i=1;i<n;i++)if(t<k[i][0]){var a=k[i-1],b=k[i];return lerp(a[1],b[1],(e||E.inOut)((t-a[0])/(b[0]-a[0])));}return k[n-1][1];}
function K(t,a,b){return clamp((t-a)/(b-a),0,1);}
function lin(x){return x;}
function tex(w,h,draw){var c=document.createElement("canvas");c.width=w;c.height=h;var g=c.getContext("2d"),x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=4;x.redraw=function(a){g.clearRect(0,0,w,h);draw(g,a);x.needsUpdate=true;};x.redraw();return x;}
function hexs(c){return "#"+c.getHexString();}
var FONT="Archivo,'Archivo N','Segoe UI',sans-serif",reText=[];
/* quầng sáng mềm, cộng ánh sáng nhưng giữ nguyên độ trong của nền */
var glowT=tex(128,128,function(g){var q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,"rgba(255,255,255,1)");q.addColorStop(.2,"rgba(255,255,255,.55)");q.addColorStop(.5,"rgba(255,255,255,.14)");q.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=q;g.fillRect(0,0,128,128);});
function glow(p,c,r){var o=new T.Sprite(new T.SpriteMaterial({map:glowT,color:c,transparent:true,depthWrite:false,opacity:0,blending:5,blendSrc:204,blendDst:201,blendEquation:100,blendSrcAlpha:200,blendDstAlpha:201}));o.scale.setScalar(r*2);p.add(o);return o;}
var mInk=M(cInk,{roughness:.42}),mSky=M(cSky,{roughness:.45}),mLo=M(cLo),mNavy=M(mx(cBg,cPan,.4),{roughness:.5}),mSteel=M(mx(cInk,cInk2,.12),{metalness:.38,roughness:.24,side:T.DoubleSide}),mSun=M(cSun,{roughness:.45}),mDark=M(cDeep,{roughness:.7});

/* người gỗ: thân tròn, đầu tròn, đội mũ bảo hộ */
var pegG=new T.LatheGeometry([[0,0],[.25,0],[.3,.05],[.285,.3],[.2,.58],[.12,.7],[0,.72]].map(function(p){return new T.Vector2(p[0],p[1]);}),28);
var sph=new T.SphereGeometry(1,28,18),dome=new T.SphereGeometry(1,28,12,0,TAU,0,PI/2),disc=new T.CylinderGeometry(1,1,1,28);
function peg(p,body,hat,k){var g=new T.Group(),h;put(g,pegG,body);h=put(g,sph,mInk,0,.86,0);h.scale.setScalar(.215);
  if(hat){h=put(g,dome,hat,0,.92,0);h.scale.set(.245,.22,.245);h=put(g,disc,hat,0,.925,.03);h.scale.set(.3,.035,.31);}
  [-.075,.075].forEach(function(x){h=flat(put(g,sph,mNavy,x,.855,.2));h.scale.setScalar(.028);});
  g.scale.setScalar(k||1);p.add(g);return g;}
/* kính lúp: người soát lỗi ở cả ba cảnh đều cầm nó */
function lens(p,r){var g=new T.Group();put(g,new T.TorusGeometry(r,r*.15,12,36),mInk);
  var gl=flat(put(g,new T.CircleGeometry(r,32),new T.MeshStandardMaterial({color:cSky,transparent:true,opacity:.32,emissive:cSky,emissiveIntensity:.5,roughness:.1,side:T.DoubleSide,depthWrite:false})));g.glass=gl.material;
  var h=put(g,new T.CylinderGeometry(r*.13,r*.17,r*1.15,12),mInk,r*1.12,-r*1.12,0);h.rotation.z=PI/4;p.add(g);return g;}
/* cánh xoắn quanh trục: r0, r1 là bán kính theo chiều dài (0 ở dưới, 1 ở trên) */
function helix(r0,r1,len,turns,n){var p=[],ix=[],i;for(i=0;i<=n;i++){var k=i/n,a=k*turns*TAU,c=Math.cos(a),q=Math.sin(a),y=k*len;p.push(c*r0(k),y,q*r0(k),c*r1(k),y+.03,q*r1(k));if(i<n){var j=i*2;ix.push(j,j+1,j+2,j+2,j+1,j+3);}}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;}

/* nhãn chữ HTML bám theo một điểm 3D; side: -1 nằm bên trái điểm, 1 bên phải; under: nằm dưới điểm */
var labs=[];
function lab(g,cls,txt){var e=el("div",{"class":"ag-l "+(cls||""),text:txt||""}),o={e:e,g:g,v:V(0,0,0),on:false,txt:txt,
  at:function(on,x,y,z,tx,mod){on=!!on;if(on!==o.on){o.on=on;e.classList.toggle("on",on);}if(!on)return;o.v.set(x,y,z);if(tx!=null&&tx!==o.txt){o.txt=tx;e.textContent=tx;o.w=0;}if(mod!==o.mod){if(o.mod)e.classList.remove(o.mod);if(mod)e.classList.add(mod);o.mod=mod;}}};
  ov.append(e);labs.push(o);return o;}
var pv=V(0,0,0);
s.after=function(){s.camera.updateMatrixWorld();var W=host.clientWidth,H=host.clientHeight;
  labs.forEach(function(o){if(!o.on||!o.g.visible)return;pv.copy(o.v);o.g.localToWorld(pv);var p=s.project(pv);if(!o.w){o.w=o.e.offsetWidth;o.h=o.e.offsetHeight;}
    var x=clamp(p.x+(o.side||0)*o.w/2,o.w/2+2,W-o.w/2-2),y=clamp(p.y+(o.under?o.h+3:o.side?o.h/2:0),o.h+2,H-2);o.e.style.transform="translate("+(x-o.w/2).toFixed(1)+"px,"+(y-o.h).toFixed(1)+"px)";});};

/* =============== 1. MŨI KHOAN =============== */
function Boost(){
  var g=new T.Group(),W=5.7,Z=1.45,R=.58,rnd=CN.rng(5),i;
  var base=[-.3,-1.5,-2.85,-4.02,-5.3],amp=[0,.13,.16,.12,.2];
  function by(k,x){return base[k]+amp[k]*(Math.sin(x*1.15+k*1.9)+.5*Math.sin(x*2.7+k*3.1));}
  /* vân đá: mỗi tầng một kiểu, càng xuống sâu càng rắn */
  function rock(k,c1,c2){var t=tex(256,256,function(q){var r=CN.rng(40+k),j,x,y;q.fillStyle=hexs(c1);q.fillRect(0,0,256,256);q.strokeStyle=q.fillStyle=hexs(c2);q.lineCap="round";
      if(k===0)for(j=0;j<70;j++){q.globalAlpha=.25+r()*.5;q.beginPath();q.arc(r()*256,r()*256,1.5+r()*4,0,TAU);q.fill();}
      if(k===1)for(j=0;j<46;j++){q.globalAlpha=.25+r()*.45;x=r()*256;y=(j*5.6)%256;q.lineWidth=2+r()*1.6;q.beginPath();q.moveTo(x,y);q.lineTo(x+16+r()*44,y+r()*3);q.stroke();}
      if(k===2)for(j=0;j<30;j++){q.globalAlpha=.3+r()*.4;x=r()*256;y=r()*256;q.lineWidth=2.4;q.beginPath();q.moveTo(x,y);for(var z=0;z<3;z++){x+=(r()-.5)*60;y+=(r()-.5)*60;q.lineTo(x,y);}q.stroke();}
      if(k===3)for(j=0;j<40;j++){q.globalAlpha=.2+r()*.4;x=r()*256;y=r()*256;var w=4+r()*9;q.beginPath();q.moveTo(x,y-w);q.lineTo(x+w*.6,y);q.lineTo(x,y+w);q.lineTo(x-w*.6,y);q.fill();}
      q.globalAlpha=1;});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.32,.32);return t;}
  var tone=[[mx(cLo,cSky,.12),mx(cLo,cBg,.35)],[mx(cP2,cLo,.25),mx(cLo,cSky,.35)],[mx(cInk2,cLo,.42),mx(cLo,cP2,.6)],[mx(cBg,cP2,.35),mx(cP2,cLo,.5)]];
  var pA=new T.Plane(),pB=new T.Plane(),SL=1.35;
  function slab(k,x0,x1,n,dep,m,z){var sh=new T.Shape(),j,x;for(j=0;j<=n;j++){x=lerp(x0,x1,j/n);j?sh.lineTo(x,by(k,x)):sh.moveTo(x,by(k,x));}for(j=n;j>=0;j--){x=lerp(x0,x1,j/n);sh.lineTo(x,by(k+1,x));}
    return put(g,new T.ExtrudeGeometry(sh,{depth:dep,bevelEnabled:false}),m,0,0,z==null?Z-dep:z);}
  for(i=0;i<4;i++){var tx=rock(i,tone[i][0],tone[i][1]),m=M("#fff",{map:tx,roughness:.88});slab(i,-W,-R,14,Z*2,m);slab(i,R,W,14,Z*2,m);slab(i,-R,R,4,Z*2-R-.04,m,-Z);
    slab(i,-R,R,4,R,M("#fff",{map:tx,roughness:.88,clippingPlanes:[pA,pB],clipIntersection:true,side:T.DoubleSide}));}
  /* mặt đất có sẵn miệng hố */
  var top=new T.Shape();top.moveTo(-W,Z);top.lineTo(W,Z);top.lineTo(W,-Z);top.lineTo(R,-Z);top.absarc(0,-Z,R,0,PI,false);top.lineTo(-W,-Z);top.closePath();
  var tg=new T.ExtrudeGeometry(top,{depth:.3,bevelEnabled:false,curveSegments:16});tg.rotateX(-PI/2);put(g,tg,M(cSky,{roughness:.8}),0,-.3,0);
  /* lòng hố */
  var wall=put(g,new T.CylinderGeometry(R-.02,R-.02,4.2,28,1,true,PI/2,PI),M(mx(cDeep,cBg,.5),{side:T.BackSide,roughness:.95}),0,-2.1,Z);wall.castShadow=wall.receiveShadow=false;
  /* hốc tinh thể ở đáy: đáp án */
  var geo=new T.Group();geo.position.set(0,-4.55,Z+.012);g.add(geo);
  flat(put(geo,new T.CircleGeometry(.72,40),B(cDeep)));var rim=flat(put(geo,new T.RingGeometry(.68,.79,40),B(cLo)));rim.position.z=.004;
  var gemM=new T.MeshPhysicalMaterial({color:mx(cSky,cInk,.3),emissive:cSky,emissiveIntensity:.25,roughness:.12,metalness:.05,clearcoat:1,flatShading:true}),gem=new T.Group();geo.add(gem);
  [[0,0,.3,.62],[-.27,-.12,.16,.4],[.28,-.1,.17,.44],[-.13,-.3,.13,.26],[.17,-.32,.12,.24]].forEach(function(q){var c=put(gem,new T.IcosahedronGeometry(1,0),gemM,q[0],q[1],.06);c.scale.set(q[2],q[3],q[2]);c.rotation.z=-q[0]*.9;});
  var gGlow=glow(geo,cSky,2.1);gGlow.position.z=.5;
  /* vết nứt: agent trước để lại, đỏ khi bị phát hiện, xanh khi đã vá */
  function crack(dir,y){var P=[[.56,.03],[.95,.2],[1.3,-.06],[1.75,.17],[2.3,.02]],q=new T.Shape(),j;P.forEach(function(a,n){var w=.11*(1-n/4.4);n?q.lineTo(a[0]*dir,a[1]+w):q.moveTo(a[0]*dir,a[1]+w);});for(j=4;j>=0;j--)q.lineTo(P[j][0]*dir,P[j][1]-.11*(1-j/4.4));
    var o=flat(put(g,new T.ShapeGeometry(q),B(cSun,{transparent:true}),0,y,Z+.012));
    var b=new T.Shape();b.moveTo(1.2*dir,-.02);b.lineTo(1.5*dir,-.46);b.lineTo(1.42*dir,.04);var o2=flat(put(o,new T.ShapeGeometry(b),o.material,0,0,0));o2.material.side=T.DoubleSide;
    var gl=glow(g,cSun,1.35);gl.position.set(dir*1.25,y,Z+.4);
    var c=new T.Group();c.position.set(0,y,Z);g.add(c);var hs=put(c,new T.CylinderGeometry(R-.04,R-.04,.62,24,1,true,PI/2,PI),M(cInk2,{side:T.BackSide,metalness:.4,roughness:.35}));hs.castShadow=false;
    [-1,1].forEach(function(k){put(c,new T.BoxGeometry(.12,.66,.12),mInk,k*(R+.01),0,.02);});
    return {o:o,gl:gl,c:c,dir:dir,y:y};}
  var cr=[crack(1,-1.02),crack(-1,-2.35)];
  /* giàn khoan */
  var rig=new T.Group();g.add(rig);[-.78,.78].forEach(function(x){put(rig,new T.BoxGeometry(.17,3.6,.17),mInk,x,1.8,.42);put(rig,new T.BoxGeometry(.3,.14,1.7),mNavy,x,.07,.42);});
  for(i=0;i<4;i++){[1,-1].forEach(function(q){var b=put(rig,new T.BoxGeometry(.06,1.72,.06),mLo,0,.5+i*.82,.42);b.rotation.z=q*1.08;});}
  put(rig,new T.BoxGeometry(1.95,.24,.42),mSky,0,3.62,.42);
  var head=new T.Group();g.add(head);put(head,new T.RoundedBoxGeometry(1.2,.66,.86,3,.1),mSky,0,.4,Z-.2);put(head,new T.BoxGeometry(1.8,.2,.34),mNavy,0,.4,.5);put(head,new T.CylinderGeometry(.24,.29,.26,22),mNavy,0,0,Z);
  var lamp=flat(put(head,sph,B(cInk),.38,.46,Z+.235));lamp.scale.set(.09,.09,.04);
  /* cần khoan và mũi khoan */
  var rod=put(g,new T.CylinderGeometry(.13,.13,1,18),mSteel,0,0,Z),dr=new T.Group();dr.position.z=Z;g.add(dr);
  put(dr,new T.ConeGeometry(.42,.74,32),mSteel,0,.37,0).rotation.x=PI;
  put(dr,helix(function(){return 0;},function(k){return .05+k*.49;},.76,1.5,70),mSteel);
  put(dr,helix(function(){return .08;},function(){return .54;},1.75,2.6,120),mSteel,0,.76,0);put(dr,new T.CylinderGeometry(.14,.14,1.8,18),mSteel,0,1.62,0);
  var hot=glow(g,cSunI,.62);
  /* mảnh đá văng */
  var NB=46,bits=new T.InstancedMesh(new T.IcosahedronGeometry(.055,0),M(cInk2,{roughness:.9}),NB),bp=[],o3=new T.Object3D();for(i=0;i<NB;i++)bp.push([rnd(),rnd(),rnd(),.6+rnd()*.9]);bits.frustumCulled=false;g.add(bits);
  /* đội: ba agent thay phiên, một người điều phối cầm kính */
  var crew=[peg(g,mSky,mInk,1.25),peg(g,mSky,mInk,1.25),peg(g,mSky,mInk,1.25)],chief=peg(g,mInk,mNavy,1.35);
  var lz=lens(g,.42),cable=flat(put(g,new T.CylinderGeometry(.018,.018,1,8),mInk));
  var who=lab(g,"tag"),lay=[lab(g,"soft","Vòng 1"),lab(g,"soft","Vòng 2"),lab(g,"soft","Vòng 3")],goal=lab(g,"goal","");
  var TIP=[[1.1,.24],[1.5,0],[3.8,-1.5],[4.3,-1.5],[5,-.3],[7.7,-.3],[8.2,-1.5],[10.1,-2.85],[10.5,-2.85],[11.1,-1.6],[12.3,-1.6],[12.7,-2.85],[14.7,-4.02],[15.3,-4.02],[16.2,.24]],
      DUG=[[1.5,0],[3.8,-1.5],[8.2,-1.5],[10.1,-2.85],[12.7,-2.85],[14.7,-4.02]],BOT=[[4.3,-1.5],[5,-2.85],[10.5,-2.85],[11.1,-4.02]],RUN=[[1.4,3.85],[8.1,10.15],[12.6,14.75]];
  var ang=0,stand=[-1.75,.62];
  function hop(p,t,a,b,A,Bb){var k=E.inOut(K(t,a,b));p.position.set(lerp(A[0],Bb[0],k),.32*Math.abs(Math.sin(k*PI*3))*(k>0&&k<1?1:0),lerp(A[1],Bb[1],k)-Math.sin(k*PI)*.5);}
  return {g:g,view:{az:-.2,el:.13,dist:22.2,target:[0,-.95,0]},
    aria:"Mô hình 3D: giàn khoan đứng trên khối đá cắt đôi, khoan qua từng tầng tới viên tinh thể ở đáy. Ba agent thay phiên nhau, người sau tìm ra vết nứt đỏ của người trước, vá lại rồi khoan tiếp",
    pose:function(t,amb,dt){
      var tip=key(t,TIP),dug=key(t,DUG),bot=key(t,BOT),run=RUN.some(function(r){return t>r[0]&&t<r[1];}),gy=g.position.y,i;
      if(run)ang-=dt*9;else ang-=dt*(t<15.3?.5:0);
      pA.normal.set(SL,-1,0);pA.constant=dug+gy;pA.normalize();pB.normal.set(-SL,-1,0);pB.constant=dug+gy;pB.normalize();
      var sh=run?Math.sin(amb*61)*.012:0;dr.position.set(sh,tip,Z);dr.rotation.y=ang;
      var my=clamp(.95+(tip-bot)*1.05,.95,2.75);head.position.y=my;rod.position.set(sh,(tip+1.9+my)/2,Z);rod.scale.y=Math.max(.05,my-tip-1.9);rod.visible=my>tip+1.9;rod.rotation.y=ang;
      if(tip+2.5>my)head.position.y=my=Math.min(2.75,tip+2.5);
      lamp.material.color.copy(run?cSun:cInk);
      hot.position.set(0,tip+.05,Z+.35);hot.material.opacity=run?(.35+.12*Math.sin(amb*23))*(tip<-2.8?1.5:1):0;
      bits.visible=run&&CN.moving;if(bits.visible){for(i=0;i<NB;i++){var q=bp[i],k=(amb*q[3]+q[0])%1;o3.position.set((q[1]-.5)*(.5+2.3*k),Math.min(tip+.4,0)+k*1.5-k*k*2.6+.1,Z+.15+k*(.5+q[2]*.9));o3.rotation.set(k*9,q[1]*9,0);o3.scale.setScalar(1-k*.7);o3.updateMatrix();bits.setMatrixAt(i,o3.matrix);}bits.instanceMatrix.needsUpdate=true;}
      /* vết nứt */
      [[3,5.4,7.1,8],[9.4,11.4,12,12.7]].forEach(function(c,n){var w=cr[n],a=K(t,c[0],c[0]+.5),f=K(t,c[1],c[1]+.5),x=E.inOut(K(t,c[2],c[3])),pul=f*(1-x);
        w.o.visible=a>0;w.o.material.opacity=a*(.35+.65*Math.max(f,x));w.o.material.color.copy(cSunI).lerp(cSun,f).lerp(cSky,x);w.gl.material.opacity=pul*(.55+.25*Math.sin(amb*6));
        w.c.visible=x>0;w.c.position.y=lerp(.7,w.y,x);});
      /* người */
      hop(crew[0],t,.15,1,[-3.2,.5],stand);if(t>4.2)hop(crew[0],t,4.2,5.1,stand,[2.55,.45]);
      hop(crew[1],t,4.3,5.2,[-4.05,.5],stand);if(t>10.3)hop(crew[1],t,10.3,11.2,stand,[3.35,.45]);
      hop(crew[2],t,10.4,11.3,[-4.9,.5],stand);if(t>15.2)hop(crew[2],t,15.2,16.1,stand,[4.15,.45]);
      hop(chief,t,15.3,16.4,[5.05,-.1],[1.55,.95]);
      crew.concat(chief).forEach(function(p,n){p.rotation.y=(p.position.x<-1?.35:-.4)+.06*Math.sin(amb*1.3+n);});
      var act=t<4.2?0:t<10.3?1:t<15.2?2:3,txt=["Agent 1 khoan",t<7?"Agent 2 tìm chỗ hở":"Agent 2 vá, khoan tiếp",t<12?"Agent 3 lại tìm lỗi":"Agent 3 khoan tiếp","Kiểm tra độc lập"][act],pp=act<3?crew[act]:chief;
      who.at(t>.9,pp.position.x+(act<3?-.9:1.2),1.62,pp.position.z,txt,(act===1&&t<7)||(act===2&&t<12)?"warn":act===3?"ok":null);
      /* kính lúp thả từ miệng hố xuống đáy */
      var ly=key(t,[[16.1,.5],[16.6,.1],[18.2,-4.35]],lin),lv=t>16.1;lz.visible=cable.visible=lv;if(lv){lz.position.set(0,ly,Z+.34);lz.rotation.z=.1*Math.sin(amb*2);lz.glass.emissiveIntensity=.7+.2*Math.sin(amb*4);
        cable.position.set(0,(ly+.42+.95)/2,Z+.34);cable.scale.y=Math.max(.05,.95-ly-.42);}
      var done=E.out(K(t,18,18.9)),near=K(t,13.6,14.7);
      gemM.emissiveIntensity=.25+.4*near+.35*done;gGlow.material.opacity=.12+.3*near+.3*done+.05*Math.sin(amb*2);rim.material.color.copy(cLo).lerp(cSky,near).lerp(cInk,done);gem.scale.setScalar(1+.14*done);
      spot.position.set(0,lerp(-4.4,Math.max(-4.4,ly),lv&&t<18.2?1:0)+gy,Z+1.1);spot.intensity=lv?4:2.4*near;
      var front=Math.cos(s.angle.az)>.2;/* xoay ra phía sau thì cất nhãn dán trên mặt cắt */
      for(i=0;i<3;i++){var on=dug<base[i+1]+.55;lay[i].at(front,4.55,(base[i]+base[i+1])/2-.12,Z,null,on?"lit":null);}
      goal.at(front,-2.0,-4.75,Z,done>.5?"Đã soát tới đáy":"Lời giải đúng",done>.5?"ok":null);
      sunL.intensity=2.3;}};
}

/* =============== 2. TỔ ONG =============== */
function Swarm(){
  var g=new T.Group(),S=.8,i,j,cells=[],o3=new T.Object3D(),c3=new T.Color();
  for(var q=-2;q<=2;q++)for(var r=-2;r<=2;r++)if(Math.abs(q+r)<=2){var x=S*Math.sqrt(3)*(q+r/2),z=S*1.5*r,a=Math.atan2(-z,x);
    /* ba vùng: 0 bên trái, 1 ở giữa phía trước, 2 bên phải; ô chính giữa để đựng kết quả chung */
    cells.push({x:x,z:z,d:Math.hypot(x,z),a:a,zone:q===0&&r===0?-1:a>PI/2-.02||a<-5*PI/6-.02?0:a<-PI/6-.02?1:2});}
  var zones=[0,1,2].map(function(k){return cells.filter(function(c){return c.zone===k;}).sort(function(a,b){return k===1?a.x-b.x||a.z-b.z:a.z-b.z||a.x-b.x;});});
  var dir=[[-.82,-.36],[0,.95],[.82,-.36]];
  function hexShape(rad,hole){var sh=new T.Shape(),k,an;for(k=0;k<6;k++){an=k*PI/3+PI/6;k?sh.lineTo(Math.cos(an)*rad,Math.sin(an)*rad):sh.moveTo(Math.cos(an)*rad,Math.sin(an)*rad);}sh.closePath();
    if(hole){var h=new T.Path();for(k=5;k>=0;k--){an=k*PI/3+PI/6;k===5?h.moveTo(Math.cos(an)*hole,Math.sin(an)*hole):h.lineTo(Math.cos(an)*hole,Math.sin(an)*hole);}h.closePath();sh.holes.push(h);}return sh;}
  var wg=new T.ExtrudeGeometry(hexShape(S*.93,S*.74),{depth:.56,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2});wg.rotateX(-PI/2);
  var fg=new T.ExtrudeGeometry(hexShape(S*.94),{depth:.12,bevelEnabled:false});fg.rotateX(-PI/2);
  var hg=new T.ExtrudeGeometry(hexShape(S*.75),{depth:1,bevelEnabled:false});hg.rotateX(-PI/2);
  var n=cells.length,wall=new T.InstancedMesh(wg,M("#fff",{roughness:.5}),n),floor=new T.InstancedMesh(fg,M(mx(cBg,cDeep,.5),{roughness:.8}),n);
  var honM=new T.MeshPhysicalMaterial({color:"#fff",roughness:.16,clearcoat:1,clearcoatRoughness:.1,emissive:cSky,emissiveIntensity:.2}),hon=new T.InstancedMesh(hg,honM,n);
  [wall,floor,hon].forEach(function(m){m.castShadow=m!==hon;m.receiveShadow=true;m.frustumCulled=false;g.add(m);});
  var zc=[mx(cLo,cP2,.1),mx(cLo,cSky,.55),mx(cLo,cP2,.1)],cHon=mx(cSky,cInk,.26);
  /* ong */
  var stripe=tex(64,128,function(c){c.fillStyle=hexs(cInk);c.fillRect(0,0,64,128);c.fillStyle=hexs(mx(cBg,cPan,.25));[[22,15],[53,16],[86,15]].forEach(function(b){c.fillRect(0,b[0],64,b[1]);});});
  var bodyG=new T.SphereGeometry(1,32,24);bodyG.rotateX(PI/2);var bodyM=M("#fff",{map:stripe,roughness:.42}),wingM=new T.MeshPhysicalMaterial({color:mx(cInk,cSky,.35),transparent:true,opacity:.62,roughness:.15,side:T.DoubleSide,depthWrite:false,emissive:cSky,emissiveIntensity:.25});
  var wingG=new T.CircleGeometry(1,28);wingG.scale(.24,.42,1);wingG.translate(0,.4,0);
  function bee(k,crown){var b=new T.Group(),m=put(b,bodyG,bodyM);m.scale.set(.31,.3,.45);m=put(b,sph,mNavy,0,.05,.46);m.scale.setScalar(.215);b.eye=[];
    [-1,1].forEach(function(s){var e=flat(put(b,sph,mInk,s*.1,.1,.62));e.scale.setScalar(.066);b.eye.push(e);e=flat(put(b,sph,mDark,s*.105,.105,.675));e.scale.setScalar(.034);b.eye.push(e);
      var an=put(b,new T.CylinderGeometry(.014,.014,.3,8),mNavy,s*.1,.33,.56);an.rotation.set(.45,0,-s*.4);e=put(b,sph,mNavy,s*.16,.47,.625);e.scale.setScalar(.04);});
    m=put(b,new T.ConeGeometry(.07,.2,12),mNavy,0,-.02,-.52);m.rotation.x=-PI/2;
    b.w=[-1,1].map(function(s){var p=new T.Group();p.position.set(s*.1,.24,.06);p.rotation.y=s*.35;b.add(p);var f=flat(put(p,wingG,wingM));f.rotation.x=-.5;f=flat(put(p,wingG,wingM,0,0,-.12));f.scale.setScalar(.72);f.rotation.x=-1;p.s=s;return p;});
    if(crown){var c=new T.Group();c.position.set(0,.27,.44);c.rotation.x=.18;b.add(c);put(c,new T.CylinderGeometry(.15,.135,.09,20,1,true),M(cInk,{metalness:.5,roughness:.25,side:T.DoubleSide}));
      for(var u=0;u<5;u++){var an=u/5*TAU+PI/2;put(c,new T.ConeGeometry(.045,.16,8),mInk,Math.cos(an)*.135,.11,Math.sin(an)*.135);m=put(c,sph,mSun,Math.cos(an)*.135,.2,Math.sin(an)*.135);m.scale.setScalar(.026);}}
    b.scale.setScalar(k);g.add(b);return b;}
  function flap(b,amb,on){b.eye.forEach(function(e,n){e.visible=on||!(n%2);e.scale.y=on?e.scale.x:.014;});/* ngủ thì nhắm mắt */
    b.w.forEach(function(p){p.rotation.z=-p.s*(on?.75+.42*Math.sin(amb*52):1.5);});}
  var work=[bee(1.12),bee(1.12),bee(1.12)],queen=bee(1.45,true),ver=bee(1.2),vl=lens(ver,.24);vl.position.set(.02,-.1,.93);
  /* ong ngủ: chữ z bay lên */
  var zt=tex(64,64,function(c){c.font="800 54px "+FONT;c.textAlign="center";c.textBaseline="middle";c.fillStyle="#fff";c.fillText("z",32,30);});reText.push(zt);
  function zzz(){return [0,1,2].map(function(){var p=new T.Sprite(new T.SpriteMaterial({map:zt,color:cInk,transparent:true,depthWrite:false,opacity:0}));g.add(p);return p;});}
  var zz=[zzz(),zzz(),zzz(),zzz()];
  function sleep(k,b,amb,on){zz[k].forEach(function(p,n){var u=(amb*.32+n/3)%1;p.visible=on>0;p.position.set(b.position.x+.3+u*.35,b.position.y+.55+u*.95,b.position.z+.1);p.scale.setScalar(.2+u*.24);p.material.opacity=on*Math.sin(u*PI);});}
  /* bảng tin chung */
  var bd=new T.Group();bd.position.set(0,-.22,-3.95);bd.rotation.x=-.1;g.add(bd);
  put(bd,new T.RoundedBoxGeometry(5.5,2.5,.16,3,.08),mInk,0,2.2,-.02);var face=tex(1024,448,function(c){c.fillStyle=hexs(mx(cPan,cBg,.3));c.fillRect(0,0,1024,448);c.fillStyle=hexs(cInk);c.font="760 58px "+FONT;c.textAlign="center";c.textBaseline="middle";c.fillText("Bảng tin chung",512,56);
      c.strokeStyle=hexs(cLine);c.lineWidth=4;c.setLineDash([12,10]);for(var a=0;a<3;a++)for(var b=0;b<2;b++)c.strokeRect(58+a*312,112+b*162,284,140);});reText.push(face);
  flat(put(bd,new T.PlaneGeometry(5.26,2.3),M("#fff",{map:face,roughness:.7}),0,2.2,.066));[-2.1,2.1].forEach(function(x){put(bd,new T.CylinderGeometry(.07,.07,2.2,12),mInk2(),x,.2,-.05);});
  function mInk2(){return M(cInk2);}
  function slot(c,rw){return V(-1.602+c*1.602,2.2+1.15-(182+rw*162)/448*2.3,.1);}
  function card(num,sym,bg,fgc){var t=tex(264,132,function(c){c.fillStyle=hexs(bg);c.beginPath();c.roundRect(2,2,260,128,18);c.fill();c.fillStyle=c.strokeStyle=hexs(fgc);c.font="780 84px "+FONT;c.textAlign="center";c.textBaseline="middle";c.fillText(num,72,72);c.lineWidth=15;c.lineCap=c.lineJoin="round";c.beginPath();
        if(sym==="ok"){c.moveTo(150,68);c.lineTo(178,96);c.lineTo(226,38);}else if(sym==="bad"){c.moveTo(190,30);c.lineTo(190,72);c.moveTo(190,102);c.lineTo(190,103);}else{c.lineWidth=11;c.moveTo(140,46);c.lineTo(232,46);c.moveTo(140,86);c.lineTo(206,86);}c.stroke();});reText.push(t);
    var m=flat(put(g,new T.PlaneGeometry(1.36,.68),new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide})));return m;}
  var give=[1,2,3].map(function(k){return card(k,"job",mx(cInk2,cSky,.1),cOn);}),ok=[1,2,3].map(function(k){return card(k,"ok",cSky,cOn);}),bad=card(2,"bad",cSun,new T.Color("#fff")),fixd=card(2,"ok",cSky,cOn);
  bd.updateMatrixWorld(true);
  function fly(m,t,a,from,c,rw,gone){var k=E.inOut(K(t,a,a+.95));m.visible=k>0&&!(gone&&t>gone);if(!m.visible)return;pv.copy(slot(c,rw));pv.applyMatrix4(bd.matrix);
    m.position.set(lerp(from.x,pv.x,k),lerp(from.y,pv.y,k)+Math.sin(k*PI)*.7,lerp(from.z,pv.z,k)+(rw?.012:0)+(m===fixd||m===bad?.012:0));m.rotation.set(lerp(-.7,-.1,k),Math.sin(k*PI)*.5,0);m.scale.setScalar(lerp(.35,1,k));}
  var ST=[4.1,4.5,3.8],FI=[8.2,9.2,7.3],BAD=zones[1][3],lq=lab(g,"tag","Người điều phối"),lv=lab(g,"tag","@verifier"),lz=[1,2,3].map(function(k){return lab(g,"soft","Đề cương "+k);}),le=lab(g,"goal","Một kết quả");
  var rl=glow(g,cSun,1.1),cg=glow(g,cSky,2.4),drops=[0,1,2].map(function(){var m=put(g,sph,honM);m.scale.setScalar(.2);return m;}),dark=mx(cDeep,cBg,.6);
  function cellPos(c,sep,out){var d=c.zone<0?[0,0]:dir[c.zone];out.set(c.x+d[0]*sep*.42,0,c.z+d[1]*sep*.42);return out;}
  var a1=V(0,0,0),a2=V(0,0,0),home=[V(-6,2.6,2),V(.5,3.4,6),V(6,2.6,2)],VT=[[10.6,11.5],[12,13],[14.6,15.5]];
  return {g:g,view:{az:-.1,el:.56,dist:17.3,target:[.1,.62,-.45]},
    aria:"Mô hình 3D: tổ ong mười chín ô chia thành ba vùng, ba con ong thợ rót mật vào vùng của mình cùng một lúc, ong đội vương miện điều phối, ong cầm kính lúp đi soát, phía sau là bảng tin chung",
    pose:function(t,amb){
      var sep=E.inOut(K(t,1.1,2.4))*(1-E.inOut(K(t,16.4,17.6))),i,k,idx=0,fin=E.out(K(t,17.6,18.8)),fixK=K(t,14.7,15.5);
      cells.forEach(function(c,n){var p=cellPos(c,sep,a1);
        o3.position.set(p.x,.12,p.z);o3.rotation.set(0,0,0);o3.scale.setScalar(1);o3.updateMatrix();wall.setMatrixAt(n,o3.matrix);o3.position.y=0;o3.updateMatrix();floor.setMatrixAt(n,o3.matrix);
        var f=0;if(c.zone>=0){var zi=zones[c.zone].indexOf(c);f=K((t-ST[c.zone])/(FI[c.zone]-ST[c.zone])*6,zi+.12,zi+.95);}else f=fin;
        var h=.02+.5*f;if(c===BAD&&t>14.7)h=.02+.5*(fixK<.4?1-fixK/.4:(fixK-.4)/.6);
        o3.position.set(p.x,.13,p.z);if(f>0)o3.scale.set(1,h,1);else o3.scale.setScalar(.0001);o3.updateMatrix();hon.setMatrixAt(n,o3.matrix);
        c3.copy(cHon);if(c===BAD)c3.lerp(cSun,K(t,12.5,12.9)*(1-K(t,14.9,15.1)));hon.setColorAt(n,c3);
        c3.copy(c.zone<0?cInk:mx(cLo,zc[c.zone],sep));wall.setColorAt(n,c3);});
      [wall,floor,hon].forEach(function(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;});
      honM.emissiveIntensity=.2+.25*fin;
      cellPos(BAD,sep,a1);rl.position.set(a1.x,.9,a1.z);rl.material.opacity=K(t,12.5,12.9)*(1-K(t,14.8,15.2))*(.6+.25*Math.sin(amb*6));
      cg.position.set(0,.9,0);cg.material.opacity=fin*(.42+.06*Math.sin(amb*2));spot.position.set(0,1.7,0);spot.intensity=5*fin;
      /* ong thợ */
      work.forEach(function(b,k){var z=zones[k],u=clamp((t-ST[k])/(FI[k]-ST[k])*6,0,5.999),ci=Math.floor(u),f=u-ci,mv=E.inOut(clamp((f-.95)/.05,0,1)),dip=t>ST[k]&&t<FI[k]?Math.sin(clamp(f/.95,0,1)*PI):0,arr=E.out(K(t,1.7+k*.25,3.4+k*.2));
        cellPos(z[ci],sep,a1);if(ci<5){cellPos(z[ci+1],sep,a2);a1.lerp(a2,E.inOut(clamp((f-.72)/.28,0,1)));}
        var slp=E.inOut(K(t,FI[k]+.9,FI[k]+1.7)),wake=k===1?E.inOut(K(t,14,14.5))*(1-E.inOut(K(t,15.6,16.2))):0;slp*=1-wake;
        if(wake>0){a2.copy(a1);cellPos(BAD,sep,a1);a1.lerpVectors(a2,a1.clone(),wake);dip=K(t,14.6,14.9)*(1-K(t,15.4,15.6));}
        a1.y=1.62-.42*dip+.07*Math.sin(amb*2.6+k*2);a1.y=lerp(a1.y,1.0,slp);a1.z+=.12*(1-slp);
        b.position.lerpVectors(home[k],a1,arr);b.rotation.set(-.3+.62*dip-.05*slp,[.55,.12,-.55][k]+.14*Math.sin(amb*1.1+k),.05*Math.sin(amb*3+k));
        flap(b,amb+k,slp<.6);sleep(k,b,amb,CN.moving?slp*(1-fin):slp*(1-K(t,16,16.5)));});
      /* ong soát */
      var on=E.inOut(K(t,10.05,10.6)),bk=E.inOut(K(t,15.9,16.6));a1.set(3.85,1.35,.95);
      if(on>0){var ks=[[10.05,3.85,.95]];VT.forEach(function(v,n){var c=n===1?BAD:zones[n][2],p=cellPos(c,sep,a2);ks.push([v[0],p.x+.1,p.z+.35]);ks.push([v[1]+(n===1?.2:0),p.x+(n===1?.1:.75*(n?-1:1)),p.z+(n===1?.35:.9)]);});ks.push([16.5,3.85,.95]);
        a1.set(key(t,ks.map(function(a){return [a[0],a[1]];})),lerp(1.35,1.75,on*(1-bk)),key(t,ks.map(function(a){return [a[0],a[2]];})));}
      var vin=E.out(K(t,2.2,3.4)),asl=vin*(1-on)+bk;a1.y+=.06*Math.sin(amb*2.2)*(1-asl);ver.position.set(lerp(7.5,a1.x,vin),lerp(3.5,a1.y,vin),a1.z);ver.rotation.set(-.2+.3*on*(1-bk),-.38+.1*Math.sin(amb),0);
      flap(ver,amb+.4,asl<.7);sleep(3,ver,amb,K(t,3.4,4)*(1-K(t,9.8,10.1)));vl.glass.emissiveIntensity=.4+on*.6;
      /* người điều phối */
      var up=E.inOut(K(t,16.3,17.1));queen.position.set(.12*up*Math.sin(amb*.7),lerp(1.02,1.52,up)+(.025+.05*up)*Math.sin(amb*1.9)+.3*Math.sin(K(t,17.7,18.9)*PI),lerp(.02,-.2,up));queen.rotation.set(-.24,-.1+.22*Math.sin(amb*.6)+E.inOut(K(t,17.7,18.9))*TAU,0);flap(queen,amb+.7,true);/* người điều phối ngồi giữa, không tự làm phần việc nào */
      /* thẻ lên bảng */
      give.forEach(function(m,k){fly(m,t,.5+k*.4,queen.position,k,0);});
      ok.forEach(function(m,k){fly(m,t,FI[k]+.1,work[k].position,k,1,k===1?14:0);});fly(bad,t,13,ver.position,1,1,16.2);fly(fixd,t,15.3,work[1].position,1,1);
      drops.forEach(function(m,k){var u=K(t,16.9+k*.12,17.9+k*.12);m.visible=u>0&&u<1;var e=E.inOut(u);m.position.set(dir[k][0]*2.1*(1-e),.7+Math.sin(u*PI)*1.3,dir[k][1]*2.1*(1-e));});
      lq.at(t>.3&&t<3.6,queen.position.x,queen.position.y+1.12,queen.position.z);
      var vx=on*(1-bk)*(ver.position.x>1?1.25:-1.35);lv.at(t>3.3&&t<16.4,ver.position.x+vx,ver.position.y+(vx?.25:.62),ver.position.z,t<10?"@verifier đang chờ":t>12.5&&t<14?"@verifier thấy lỗi":"@verifier đang soát",t>12.5&&t<14?"warn":null);
      var lp=[[-3.2,1.3],[0,3.75],[3.35,2.45]];
      lz.forEach(function(l,k){l.at(sep>.5&&!small,dir[k][0]*.42+lp[k][0],.05,dir[k][1]*.42+lp[k][1],null,k===1&&t>12.6&&t<15.2?"warn":null);});
      le.at(fin>.5,0,.1,1.0,null,"ok");
      sunL.intensity=2.2;}};
}

/* =============== 3. CON ĐƯỜNG CỘT MỐC =============== */
function Road(){
  var g=new T.Group(),i,j,RX=6.4,RZ=5.7,rnd=CN.rng(21);
  function sl(z){return .17*(4.6-z);}
  var way=new T.CatmullRomCurve3([[-4.95,4],[-3.4,4.12],[-.4,4.05],[2.8,3.8],[4.1,2.75],[2.9,1.7],[.2,1.5],[-2.9,1.25],[-4.15,.2],[-3,-.85],[-.2,-1.05],[2.7,-1.25],[3.85,-2.25],[2.7,-3.2],[.2,-3.35],[-1.9,-3.5],[-2.75,-4.15],[-2.85,-5]].map(function(p){return V(p[0],sl(p[1]),p[1]);}),false,"centripetal");
  way.arcLengthDivisions=600;var dots=way.getSpacedPoints(160);
  /* cổng đặt đúng chỗ đường quay mặt về phía người xem */
  function apex(a,b){var m=9,o=a;for(var u=a;u<b;u+=.002){var x=Math.abs(way.getTangentAt(u).x);if(x<m){m=x;o=u;}}return o;}
  var U=[apex(.2,.42),apex(.45,.66),apex(.68,.88)];
  U.forEach(function(u,k){var p=way.getPointAt(u);for(var a=0;a<5;a++)dots.push(V(p.x+[.8,-.8,.8][k]*(1+a*.22),0,p.z+.3));});/* chân cột cây số cũng phải bằng phẳng */
  function near(x,z){var m=99;for(var k=0;k<dots.length;k+=1){var d=Math.hypot(x-dots[k].x,z-dots[k].z);if(d<m)m=d;}return m;}
  function bump(x,z){return .5+.5*Math.sin(x*1.7+1.3)*Math.cos(z*1.5-.4)+.35*Math.sin(x*3.1-z*2.3);}
  /* đảo đất lơ lửng: mặt trên gợn đồi, mặt dưới nhọn như tảng đá */
  (function(){var N=88,Rn=26,p=[],ix=[],cl=[],c=new T.Color(),lo=mx(cP2,cLo,.35),hi=mx(cLo,cSky,.42),un=mx(cBg,cP2,.55);
    function ring(k,fn){for(var a=0;a<N;a++){var th=a/N*TAU,ct=Math.cos(th),st=Math.sin(th),f=Math.pow(Math.pow(Math.abs(ct),2.6)+Math.pow(Math.abs(st),2.6),-1/2.6);fn(ct*f*RX*k,st*f*RZ*k,a);}}
    for(i=0;i<=Rn;i++)ring(i/Rn,function(x,z){var d=near(x,z),b=clamp((d-.72)/1,0,1),h=b*b*.62*bump(x,z)*(i===Rn?.2:1);p.push(x,sl(z)+h-(d<.75?.03:0),z);c.copy(lo).lerp(hi,clamp(h*1.5,0,1));cl.push(c.r,c.g,c.b);});
    [[.985,.4],[.86,1],[.6,1.75],[.3,2.5],[.02,3]].forEach(function(q){ring(q[0],function(x,z,a){var w=CN.rng(a*7+q[1]*100|0)();p.push(x,lerp(sl(z),.7,Math.min(1,q[1]/2))-q[1]*(.8+.4*w),z);c.copy(un).multiplyScalar(1-.12*q[1]);cl.push(c.r,c.g,c.b);});});
    var tot=p.length/3/N;for(i=0;i<tot-1;i++)for(j=0;j<N;j++){var a=i*N+j,b=i*N+(j+1)%N,d=a+N,e=b+N;ix.push(a,b,d,b,e,d);}
    var ge=new T.BufferGeometry();ge.setAttribute("position",new T.Float32BufferAttribute(p,3));ge.setAttribute("color",new T.Float32BufferAttribute(cl,3));ge.setIndex(ix);ge.computeVertexNormals();put(g,ge,M("#fff",{vertexColors:true,flatShading:true,roughness:.92,side:T.DoubleSide}));})();
  /* mặt đường và vạch */
  function strip(o0,o1,y,u0,u1,m){var p=[],ix=[],n=Math.max(2,Math.round((u1-u0)*260));for(var k=0;k<=n;k++){var u=lerp(u0,u1,k/n),a=way.getPointAt(u),t=way.getTangentAt(u),l=Math.hypot(t.x,t.z),nx=-t.z/l,nz=t.x/l;p.push(a.x+nx*o0,a.y+y,a.z+nz*o0,a.x+nx*o1,a.y+y,a.z+nz*o1);if(k<n){var j=k*2;ix.push(j,j+1,j+2,j+1,j+3,j+2);}}
    var ge=new T.BufferGeometry();ge.setAttribute("position",new T.Float32BufferAttribute(p,3));ge.setIndex(ix);ge.computeVertexNormals();var o=put(g,ge,m);o.castShadow=false;return o;}
  var mRoad=M(mx(cBg,cDeep,.35),{roughness:.85,side:T.DoubleSide}),mLine=B(mx(cInk,cInk2,.4),{side:T.DoubleSide});
  strip(-.47,.47,.045,0,1,mRoad);[-.43,.4].forEach(function(o){strip(o,o+.035,.055,0,1,mLine);});for(i=0;i<44;i++)strip(-.022,.022,.055,(i+.2)/44,(i+.7)/44,mLine);
  /* vệt kiểm lần cuối: sáng dần từ đầu tới đích */
  var litN=60,lit=[];var mLit=B(cSky,{side:T.DoubleSide,transparent:true,opacity:.85});for(i=0;i<litN;i++)lit.push(strip(-.3,.3,.062,.02+i/litN*.95,.02+(i+1)/litN*.95,mLit));
  /* cây thông cho thấy tỉ lệ */
  (function(){var n=0,tr=0;while(n<17&&tr++<900){var x=(rnd()*2-1)*RX*.9,z=(rnd()*2-1)*RZ*.9;if(Math.pow(Math.abs(x/RX),2.6)+Math.pow(Math.abs(z/RZ),2.6)>.78||near(x,z)<1.02||(z>2.4&&Math.abs(x)>3.4)||(z<-3.6&&x<-1))continue;var d=near(x,z),b=clamp((d-.72)/1,0,1),y=sl(z)+b*b*.62*bump(x,z),k=.5+rnd()*.4;
      put(g,new T.CylinderGeometry(.05,.06,.2,7),mNavy,x,y+.08,z);var c=put(g,new T.ConeGeometry(.24*k*1.5,.62*k*1.5,7),mTree(),x,y+.12+.31*k*1.5,z);c.rotation.y=rnd()*3;n++;}})();
  function mTree(){return M(mx(cLo,cBg,.15+rnd()*.35),{flatShading:true,roughness:.9});}
  function place(o,u,dy){var p=way.getPointAt(u),t=way.getTangentAt(u);o.position.set(p.x,p.y+(dy||0),p.z);o.rotation.y=Math.atan2(t.x,t.z);return o;}
  /* cột cây số quen thuộc: thân trắng, đầu đỏ */
  function stone(num,x,z,y){var sh=new T.Shape(),r=.3;sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,.46);sh.lineTo(-r,.46);sh.closePath();var c=new T.Shape();c.moveTo(-r,0);c.lineTo(r,0);c.absarc(0,0,r,0,PI,false);c.closePath();
    var q=new T.Group(),ex={depth:.24,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2};put(q,new T.ExtrudeGeometry(sh,ex),mInk,0,0,-.12);put(q,new T.ExtrudeGeometry(c,Object.assign({curveSegments:18},ex)),mSun,0,.49,-.12);
    var t=tex(128,96,function(c){c.fillStyle=hexs(mx(cBg,cDeep,.2));c.font="800 92px "+FONT;c.textAlign="center";c.textBaseline="middle";c.fillText(num,64,54);});reText.push(t);
    flat(put(q,new T.PlaneGeometry(.52,.39),new T.MeshBasicMaterial({map:t,transparent:true}),0,.24,.145));q.position.set(x,y,z);q.scale.setScalar(1.25);g.add(q);return q;}
  /* cổng ba đèn */
  function gate(u){var a=new T.Group();g.add(place(a,u));a.rotation.y+=PI;[-.72,.72].forEach(function(x){put(a,new T.BoxGeometry(.15,1.62,.15),mInk,x,.81,0);});put(a,new T.RoundedBoxGeometry(1.86,.5,.24,3,.07),mNavy,0,1.72,0);
    a.l=[-.55,0,.55].map(function(x){var m=new T.MeshStandardMaterial({color:mx(cLine,cBg,.4),roughness:.35,emissive:cSky,emissiveIntensity:0}),b=flat(put(a,sph,m,x,1.72,.13));b.scale.set(.165,.165,.09);b.gl=glow(a,cSky,.5);b.gl.position.set(x,1.72,.3);return b;});return a;}
  var gates=U.map(gate);
  var SP=U.map(function(u,k){var p=way.getPointAt(u);return stone(k+1,p.x+[1.4,-1.4,1.4][k],p.z+.25,p.y+.12);});
  /* vạch xuất phát: bạn đứng cạnh thanh chắn */
  var bar=new T.Group();g.add(place(bar,.082));put(bar,new T.BoxGeometry(.2,.62,.2),mInk,.68,.31,0);var arm=new T.Group();arm.position.set(.68,.6,0);bar.add(arm);for(i=0;i<6;i++)put(arm,new T.BoxGeometry(.25,.1,.1),i%2?mSun:mInk,-.2-i*.25,0,0);
  var you=peg(g,mSun,null,.86),yp=way.getPointAt(.105);you.position.set(yp.x+.05,yp.y+.02,yp.z-.98);you.rotation.y=-.5;
  /* đích: cổng kẻ ô và lá cờ */
  var fin=new T.Group(),FU=.955;g.add(place(fin,FU));fin.rotation.y+=PI;var chk=tex(256,64,function(c){for(var a=0;a<12;a++)for(var b=0;b<3;b++){c.fillStyle=(a+b)%2?hexs(cInk):hexs(mx(cBg,cDeep,.3));c.fillRect(a*21.4,b*21.4,21.4,21.4);}});
  [-.75,.75].forEach(function(x){put(fin,new T.CylinderGeometry(.065,.065,1.7,12),mInk,x,.85,0);});put(fin,new T.BoxGeometry(1.62,.38,.1),M("#fff",{map:chk,roughness:.6}),0,1.6,0);
  var fp=way.getPointAt(1),pole=put(g,new T.CylinderGeometry(.045,.055,2.7,12),mInk,fp.x-1.1,fp.y+1.35,fp.z+.2),fg=new T.PlaneGeometry(1.25,.72,14,1);fg.translate(.63,0,0);var flag=put(g,fg,M(cSun,{side:T.DoubleSide,roughness:.6}),fp.x-1.07,fp.y+.6,fp.z+.2),f0=fg.attributes.position.array.slice();
  var judge=peg(g,mInk,mNavy,.82),jl=lens(g,.2);
  /* xe chở cả đội */
  var car=new T.Group();g.add(car);put(car,new T.RoundedBoxGeometry(.62,.24,1.2,3,.06),mSky,0,.27,0);put(car,new T.RoundedBoxGeometry(.6,.4,.4,3,.08),mInk,0,.53,.36);flat(put(car,new T.BoxGeometry(.5,.17,.02),mNavy,0,.58,.565));
  [[-.28,.02],[.28,.02]].forEach(function(p){put(car,new T.BoxGeometry(.05,.16,.62),mSky,p[0],.44,-.24);});
  var wh=[];[[-.31,.36],[.31,.36],[-.31,-.36],[.31,-.36]].forEach(function(p){var w=put(car,disc,mDark,p[0],.15,p[1]);w.scale.set(.15,.1,.15);w.rotation.z=PI/2;wh.push(w);});
  var riders=[[-.14,.02,mLo,mInk],[.14,-.16,mInk,mSky],[-.12,-.38,mLo,mInk]].map(function(q){var p=peg(car,q[2],q[3],.5);p.position.set(q[0],.36,q[1]);return p;});
  var beam=[-.2,.2].map(function(x){var o=glow(car,mx(cInk,cSunI,.25),.55);o.position.set(x,.3,.75);return o;});car.scale.setScalar(1.18);
  /* mặt trời, mặt trăng đi qua: chuyện kéo dài qua ngày */
  var sunB=flat(put(g,sph,B(cSun))),moon=flat(put(g,sph,B(cInk))),sg=glow(g,cSun,1.7),mg=glow(g,cSky,1.3);sunB.scale.setScalar(.42);moon.scale.setScalar(.32);
  var bub=lab(g,"bub"),yes=lab(g,"bub me","Duyệt"),lyou=lab(g,"tag","Bạn"),lg=lab(g,"tag"),ls=["Đề cương","Slide","Câu hỏi"].map(function(n){var l=lab(g,"soft",n);l.under=true;return l;}),lf=lab(g,"tag");
  lyou.side=1;
  var P=[[0,.0],[.9,.048],[6.2,.048],[8,U[0]-.045],[9.3,U[0]-.045],[11,U[1]-.045],[12.1,U[1]-.045],[12.8,U[1]-.12],[13.5,U[1]-.12],[14,U[1]-.045],[15,U[1]-.045],[16.2,U[2]-.045],[17.2,U[2]-.045],[18.6,.935]];
  /* giờ sáng của từng đèn: [bật, (hỏng), (bật lại)] */
  var LT=[[[8.1],[8.5],[8.9]],[[11.1],[11.6,1,14.15],[14.55]],[[16.3],[16.65],[17]]],NM=["Critic","Challenger","Auditor"],Q=["Làm gì, cho ai?","Cần những gì?","Thế nào là xong?"],wa=0,lastU=0,nc=mx(cSky,cLo,.35),dc=new T.Color("#fff");
  return {g:g,view:{az:.02,el:.5,dist:22.8,target:[0,.72,-.2]},
    aria:"Mô hình 3D: con đường uốn khúc trên một hòn đảo lơ lửng. Chiếc xe chở cả đội dừng hỏi bạn ở thanh chắn, đi qua ba cột mốc có cổng ba đèn kiểm tra, có lần trượt phải lùi lại sửa, rồi tới đích có lá cờ. Mặt trời và mặt trăng thay nhau đi qua",
    pose:function(t,amb,dt){
      var u=key(t,P),p=way.getPointAt(u),tn=way.getTangentAt(u),i,k;car.position.set(p.x,p.y+.05,p.z);car.rotation.y=Math.atan2(tn.x,tn.z);car.rotation.x=-Math.atan2(tn.y,Math.hypot(tn.x,tn.z));
      wa+=(u-lastU)*140;lastU=u;wh.forEach(function(w){w.rotation.x=wa;});var mv=[[0,.9],[6.2,8],[9.3,11],[12.1,12.8],[13.5,14],[15,16.2],[17.2,18.6]].some(function(r){return t>r[0]&&t<r[1];});
      riders.forEach(function(r,n){r.position.y=.36+(mv?.02*Math.abs(Math.sin(amb*9+n*1.7)):0);});
      /* ngày và đêm: hai đêm trên đường */
      var d=K(t,6,19),ph=d*2*TAU,day=.5+.5*Math.cos(ph);if(!CN.moving)day=Math.max(day,.8);
      function orb(o,gl,al){var x=Math.cos(al)*6.6,y=.7+Math.sin(al)*2.75,k=E.out(K(y,.75,1.5));o.position.set(x,y,-5.9);o.scale.setScalar(k*(o===moon?.32:.42)||.001);gl.position.copy(o.position);o.visible=gl.visible=k>0;gl.material.opacity=.45*k;}
      orb(sunB,sg,PI/2-ph);orb(moon,mg,-PI/2-ph);
      sunL.intensity=lerp(.6,2.35,day);sunL.color.copy(nc).lerp(dc,day);scene.environmentIntensity=lerp(.36,.62,day);var nt=1-day;
      beam.forEach(function(b){b.material.opacity=nt*.9;});spot.position.set(car.position.x,car.position.y+1.1,car.position.z+.9);spot.intensity=nt*2.4;
      /* đèn ở cổng */
      var now=null;gates.forEach(function(gt,m){gt.l.forEach(function(b,n){var q=LT[m][n],on=t>=q[0],bad=q[1]&&t<q[2]&&on,k=on?1:0;b.material.emissive.copy(bad?cSun:cSky);b.material.emissiveIntensity=k*(bad?.5:.8);b.material.color.copy(on?(bad?cSun:cSky):mLamp);b.gl.material.color.copy(bad?cSun:cSky);b.gl.material.opacity=k*(.35+.4*nt+(bad?.2*Math.sin(amb*7):0));
          if(on&&t<q[0]+(n===2?.75:.45))now=[m,n,bad];if(q[1]&&on&&t<q[2]+.4)now=[m,n,t<q[2]];});
        var ps=t>LT[m][2][0]+.1;SP[m].scale.setScalar(1.25*(1+.16*Math.sin(K(t,LT[m][2][0],LT[m][2][0]+.6)*PI)));ls[m].at(true,SP[m].position.x,SP[m].position.y-.02,SP[m].position.z+.15,null,ps?"lit":null);});
      if(now){var gp=gates[now[0]].position;lg.side=now[0]===1?1:-1;lg.at(true,gp.x+lg.side*1.02,gp.y+1.72,gp.z,now[2]?(t<12.1?"Challenger: chưa đạt":"Lùi lại sửa"):NM[now[1]]+": đạt",now[2]?"warn":"ok");}else lg.at(false);
      /* xuất phát */
      arm.rotation.z=-E.inOut(K(t,5.5,6.3))*1.25;var qi=t>1&&t<4.4?Math.min(2,Math.floor((t-1)/1.05)):-1;bub.at(qi>=0,car.position.x+.55,car.position.y+1.15,car.position.z,qi>=0?Q[qi]:null);
      yes.at(t>4.5&&t<7,you.position.x+.2,you.position.y+1.22,you.position.z);lyou.at(t>.4&&t<4.5,you.position.x+.36,you.position.y+.62,you.position.z);you.position.y=yp.y+.02+(t>4.5&&t<5.3?.14*Math.abs(Math.sin((t-4.5)*PI/.4)):0);
      /* đích */
      var sw=K(t,19,21),up=E.inOut(K(t,21,21.9)),jp=way.getPointAt(sw>0&&sw<1?.02+sw*.95:FU);for(i=0;i<litN;i++)lit[i].visible=i/litN<sw;mLit.opacity=.75-.2*K(t,21.2,22.2);
      if(sw>0&&sw<1){judge.position.set(jp.x,jp.y+.09+.05*Math.abs(Math.sin(amb*9)),jp.z);}else judge.position.set(fp.x+2.4,fp.y-.02,fp.z+.62);judge.rotation.y=.1;jl.position.copy(judge.position);jl.position.x+=.34;jl.position.y+=.62;jl.position.z+=.25;jl.glass.emissiveIntensity=sw>0&&sw<1?1.3:.5;
      lf.at(t>17.6,judge.position.x+(sw>0&&sw<1?0:.25),judge.position.y+1.2,judge.position.z,t<21?"Success Auditor":"Đạt, giao cho bạn",t>=21?"ok":null);
      flag.position.y=lerp(fp.y+.5,fp.y+2.3,up);var fa=fg.attributes.position;for(i=0;i<fa.count;i++){var x=f0[i*3];fa.array[i*3+2]=Math.sin(x*4.6-amb*5)*.11*x*(.35+.65*up);}fa.needsUpdate=true;fg.computeVertexNormals();}};
}
var mLamp=mx(cLine,cBg,.4);

/* =============== điều khiển =============== */
var MK={boost:Boost,swarm:Swarm,teamwork:Road},model={},small=false,t=0,amb=0,rise=1;
IDS.forEach(function(id){var m=model[id]=MK[id]();m.g.visible=id===cur;scene.add(m.g);m.pose(0,0,0);});/* đặt dáng một lần để vật liệu được biên dịch đủ ngay từ đầu, bấm tab lần đầu không khựng */
labs.forEach(function(l){l.at(false);});
function pose(dt){var m=model[cur];m.g.position.y=(1-E.out(rise))*-1.6+(CN.moving?.05*Math.sin(amb*.9):0);if(cur!=="teamwork"){sunL.color.set("#fff");scene.environmentIntensity=.62;}m.pose(t,amb,dt||0);sync();}
/* người xem xoay xong, để yên 4 giây thì mô hình tự quay về mặt chính cho dễ đọc */
var idle=0,hold=false;
["pointerdown","keydown"].forEach(function(n){s.canvas.addEventListener(n,function(e){if(n==="keydown"&&e.key.slice(0,5)!=="Arrow")return;hold=n==="pointerdown";idle=4;});});
["pointerup","pointercancel"].forEach(function(n){s.canvas.addEventListener(n,function(){hold=false;idle=4;});});
s.frame(function(dt){if(idle>0&&!hold&&(idle-=dt)<=0)s.view(eye(),1.4);amb+=dt;t=Math.min(D[cur].end,t+dt);if(rise<1)rise=Math.min(1,rise+dt*1.1);pose(dt);});
function redraw(){pose(0);s.draw();}
function sync(){var d=D[cur],k=0,i;for(i=0;i<4;i++)if(t>=d.st[i][2])k=i;
  for(i=0;i<4;i++){var a=d.st[i][2],b=i<3?d.st[i+1][2]:d.end;stepB[i].style.setProperty("--p",CN.moving?clamp((t-a)/(b-a),0,1).toFixed(3):i<=k?1:0);}
  if(k===step)return;step=k;for(i=0;i<4;i++){if(i===k)stepB[i].setAttribute("aria-current","step");else stepB[i].removeAttribute("aria-current");}
  IDS.forEach(function(id){says[id].forEach(function(p,n){p.classList.toggle("on",id===cur&&n===k);});});}
function play(at){t=at;if(!CN.moving)t=at===0?D[cur].end:at;rise=1;redraw();}
function jump(i){var q=D[cur].st[i];play(CN.moving?q[2]:q[3]);live.textContent="Bước "+(i+1)+": "+q[0]+". "+q[1];}
function dress(){var d=D[cur];step=-1;stepB.forEach(function(b,i){b.children[1].textContent=d.st[i][0];});s.canvas.setAttribute("aria-label",model[cur].aria+". Kéo ngang hoặc dùng phím mũi tên để xoay.");}
/* góc nhìn gốc, cộng số vòng người xem đã xoay để máy quay về theo đường ngắn nhất */
function eye(){var v=model[cur].view;return {az:v.az+Math.round((s.angle.az-v.az)/TAU)*TAU,el:v.el,dist:v.dist*(small?.93:1),target:v.target};}
function aim(sweep){var v=model[cur].view,o=eye();if(sweep&&CN.moving){s.view({az:v.az-.55,el:v.el+.12,dist:o.dist*1.12,target:v.target},0);s.view(o,1.3);}else s.view(o,0);}
function select(id,user){
  if(id===cur&&user){replay();return;}
  idle=0;model[cur].g.visible=false;labs.forEach(function(l){l.at(false);});cur=id;model[cur].g.visible=true;spot.intensity=0;
  IDS.forEach(function(k){tabs[k].setAttribute("aria-pressed",String(k===id));panels[k].classList.toggle("on",k===id);});
  dress();aim(true);play(0);if(CN.moving)rise=0;
  var d=D[id];live.textContent="/"+id+": "+d.head+". "+d.lead+" "+d.diff+" Kéo dài: "+d.time+". Gói: "+d.plan+". "+d.sub2;}
function replay(){idle=0;s.view(eye(),.7);play(0);}/* đang xoay lệch thì đưa máy quay về chỗ cũ */
function motion(){again.style.visibility=CN.moving?"":"hidden";}
document.addEventListener("cn-motion",motion);motion();dress();aim(false);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){reText.forEach(function(x){x.redraw();});labs.forEach(function(l){l.w=0;});if(!CN.moving)redraw();});
return {start:function(){s.start();},stop:function(){s.stop();},
  still:function(){s.stop();t=D[cur].end;rise=1;amb=0;redraw();},
  resize:function(w){root.classList.toggle("is-wide",w>=940);root.classList.toggle("is-mid",w>=620&&w<940);root.classList.toggle("is-narrow",w<620);
    var v=w<620;if(v!==small){small=v;aim(false);}labs.forEach(function(l){l.w=0;});redraw();}};
});
