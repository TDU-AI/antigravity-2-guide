/* ===== Cảnh "slash": bàn phím lệnh gạch chéo và bình ngữ cảnh =====
   Trái: 20 phím lệnh, ba hàng theo mức tốn. Phải: bình thủy tinh chứa các lớp tin nhắn (three.js).
   Đơn vị trong máy tính của cảnh: nghìn token. Bình chứa 48, lúc đầu có 22 (đúng ví dụ chính thức của /compact). */
(function(){
"use strict";
var CAP=48,H=4.4,U=H/CAP,FLOOR=-.74,A=1.25,B=1.0,R=.56,WALL=.085,MAXS=96,DIST=14.5;

/* ---------- chữ: lấy nguyên từ bảng lệnh của cẩm nang ---------- */
var GROUPS=[
  {t:"Gần như không tốn",s:"chỉ đổi cài đặt hoặc hiện thông tin",k:["clear","context","usage","model","effort","rewind","memory"]},
  {t:"Khoảng một đến vài lượt chat",k:["btw","plan","compact","init","doctor"]},
  {t:"Tốn nhiều, dùng có chủ đích",k:["goal","loop","schedule","deep-research","design","slides","insights","code-review"]}];
var CMD={
  clear:["Dọn sạch cuộc chat để sang việc khác. Đây là lệnh tiết kiệm nhất","Dùng được, có thể hoàn tác"],
  context:["Xem cái gì đang chiếm chỗ trong cuộc chat","Dùng được"],
  usage:["Xem đã dùng bao nhiêu hạn mức","Bấm vòng tròn hạn mức gần ô chat"],
  model:["Đổi model, đổi mức. Đổi model thì tin kế tiếp tốn hơn","Dùng menu dưới ô chat"],
  effort:["Đổi model, đổi mức. Đổi model thì tin kế tiếp tốn hơn","Dùng menu dưới ô chat"],
  rewind:["Quay cuộc chat và file về trước một tin nhắn","Dùng được"],
  memory:["Xem, sửa những gì Claude ghi nhớ","Chưa chắc, xem mục Memory trong khung chi tiết phiên"],
  btw:["Hỏi ngang một câu mà không làm dài cuộc chat chính","Dùng được, hoặc <code>Ctrl+;</code>"],
  plan:["Bắt Claude trình kế hoạch cho bạn duyệt trước khi làm","Dùng được, hoặc chọn chế độ Plan"],
  compact:["Tóm tắt cuộc chat dài để làm tiếp. Trong ví dụ chính thức, 22.000 token còn khoảng 10.000","Dùng được"],
  init:["Đọc thư mục rồi viết file hướng dẫn <code>CLAUDE.md</code> cho dự án","Dùng được"],
  doctor:["Kiểm tra cài đặt, chỉ ra thứ thừa gây tốn","Chưa chắc, thử gõ <code>/</code>"],
  goal:["Làm liên tục tới khi đạt điều kiện. Luôn thêm giới hạn, ví dụ “hoặc dừng sau 20 lượt”","Dùng được"],
  loop:["Lặp lại một việc theo chu kỳ trong phiên đang mở. Mỗi lần lặp đọc lại cả cuộc chat","Dùng được"],
  schedule:["Đặt lịch chạy trên máy chủ Anthropic, cách nhau ít nhất 1 giờ. Mỗi lần chạy đều trừ hạn mức","Dùng được, hoặc mục Scheduled"],
  "deep-research":["Nhiều agent tra nhiều nguồn, đối chiếu rồi viết báo cáo có dẫn nguồn. Hãy thử câu hỏi hẹp trước","Thử gõ <code>/</code>, tên có thể hơi khác"],
  design:["Tạo bản thiết kế hoặc bài trình chiếu, lưu trên tài khoản claude.ai","Dùng được nếu tài khoản bật Artifact"],
  slides:["Tạo bản thiết kế hoặc bài trình chiếu, lưu trên tài khoản claude.ai","Dùng được nếu tài khoản bật Artifact"],
  insights:["Báo cáo thói quen dùng Claude của bạn, đọc tới 200 phiên","Chưa chắc, thử gõ <code>/</code>"],
  "code-review":["Soát lỗi trong mã nguồn. Riêng mức <code>ultra</code> tính tiền riêng, thường $5 đến $25 mỗi lần sau 3 lần miễn phí","Dùng được"]};
var EXTRA={
  _intro:["Dấu / tự nó không tốn","Tốn hay không là do lệnh đó bắt Claude làm bao nhiêu việc, và cuộc chat của bạn đã dài tới đâu."],
  _send:["Một tin nhắn thường","Mỗi tin nhắn, Claude đều đọc lại toàn bộ cuộc chat, từ lớp đáy lên lớp trên cùng."],
  _file:["Dán cả một file dài","Dán nội dung hoặc gõ <code>@tên-file</code> là đưa cả file vào cuộc chat. File dài thì nên đưa đường dẫn, để Claude đọc phần cần thiết."],
  _full:["Bình đã đầy","Đang dở việc thì bấm <code>/compact</code> để tóm tắt rồi làm tiếp. Xong việc rồi thì bấm <code>/clear</code> để dọn sạch."]};
function tk(k){return CN.vn(Math.round(k*10)*100,0);}
function heat(v){var x=CN.clamp((v-24)/(46-24),0,1);return x*x*(3-2*x);}

CN.module("slash",function(root){
  var T=window.THREE,el=CN.el,css=function(n){return CN.css(root,n);};
  var clamp=CN.clamp,lerp=CN.lerp,E=CN.ease,lin=function(t){return t;};

  /* =============== khung trang =============== */
  var keys={};
  var kb=el("div",{"class":"sl-kb",role:"group","aria-label":"Bàn phím các lệnh gạch chéo"},
    GROUPS.map(function(g,i){
      var row=el("div",{"class":"sl-keys"});
      g.k.forEach(function(n,j){
        if(j===4&&i!==1)row.append(el("i",{"class":"sl-brk b"+i}));
        var b=el("button",{type:"button","class":"sl-k",id:"sl-key-"+n,"aria-label":"/"+n},
          el("span",{"class":"sl-cap","aria-hidden":"true"},el("span",{"class":"sl-top"},el("span",{"class":"sl-leg"},el("i",{text:"/"}),n))));
        b.addEventListener("click",function(){press(n);});keys[n]=b;row.append(b);});
      return el("div",{"class":"sl-row g"+i},el("p",{"class":"sl-rt"},el("b",{text:g.t}),g.s?el("span",{text:g.s}):null),row);}));

  var host=el("div",{"class":"sl-host"});
  var mT=el("span",{"class":"t",text:"Lượt này phải đọc lại"}),mN=el("b",{text:"0"}),mU=el("span",{"class":"u",text:"token"});
  var meterEl=el("div",{"class":"sl-meter"},mT,mN,mU);
  var lines=CN.svg("svg",{"class":"sl-lines"});
  function tag(cls){var p=CN.svg("path",{"class":"ln"}),d=CN.svg("circle",{r:3.5,"class":"dt"}),l=el("div",{"class":"sl-tag "+(cls||"")});lines.append(p,d);
    return {p:p,d:d,l:l,on:false,show:function(v){this.on=v;l.classList.toggle("on",v);p.classList.toggle("on",v);d.classList.toggle("on",v);}};}
  var lvN=el("b"),lv=tag("lv");lv.l.append(lvN,el("span",{text:"trong bình"}));
  var ctx=[tag("cx"),tag("cx"),tag("cx")];
  var side=el("div",{"class":"sl-side"}),curL=el("div",{"class":"sl-cur"});
  var grads=[10,20,30,40].map(function(v){return {v:v,e:el("span",{"class":"sl-gr",text:v+".000"})};});
  var ov=el("div",{"class":"sl-ov","aria-hidden":"true"},lines,grads.map(function(g){return g.e;}),curL,meterEl,lv.l,ctx.map(function(c){return c.l;}),side);
  var stage=el("div",{"class":"sl-stage"},host,ov);

  var bars=el("div",{"class":"sl-bars",role:"img"});
  var ringA=CN.svg("circle",{cx:17,cy:17,r:13,"class":"a",pathLength:100}),ring=el("span",{"class":"sl-ring"},
    CN.svg("svg",{viewBox:"0 0 34 34","aria-hidden":"true"},CN.svg("circle",{cx:17,cy:17,r:13,"class":"b"}),ringA),el("span",{text:"Hạn mức đã dùng"}));
  var act=el("div",{"class":"sl-act"},
    el("p",{"class":"sl-ht",text:"Mỗi lượt tốn chừng nào"}),ring,bars,
    el("div",{"class":"sl-btns"},
      el("button",{type:"button","class":"btn go",id:"sl-send",text:"Gửi một tin nhắn",onclick:function(){go(send);}}),
      el("button",{type:"button","class":"btn",id:"sl-file",text:"Dán một file dài",onclick:function(){go(file);}}),
      el("button",{type:"button","class":"btn",id:"sl-reset",text:"Làm lại từ đầu",onclick:function(){go(reset);}})));

  /* khung thông tin: mọi bản chữ nằm chồng cùng một ô nên chiều cao không đổi khi bấm */
  var panes={},paneBox=el("div",{"class":"sl-panes"});
  function pane(id,name,use,app,g){var p=el("div",{"class":"sl-pane"+(g==null?"":" g"+g)},el("h3",{text:name}),el("p",{"class":"use",html:use}),
      app?el("p",{"class":"app"},el("b",{text:"Trên app desktop: "}),el("span",{html:app})):null);panes[id]=p;paneBox.append(p);}
  for(var e0 in EXTRA)pane(e0,EXTRA[e0][0],EXTRA[e0][1]);
  GROUPS.forEach(function(g,i){g.k.forEach(function(n){pane(n,"/"+n,CMD[n][0]+".",CMD[n][1]+".",i);});});
  var res=el("p",{"class":"sl-res","aria-live":"polite"});
  var info=el("div",{"class":"sl-info"},paneBox,res);
  var cable=CN.svg("svg",{"class":"sl-cable","aria-hidden":"true"}),cb0=CN.svg("path",{"class":"c0"}),cb1=CN.svg("path",{"class":"c1"}),cb2=CN.svg("path",{"class":"c2",pathLength:100});cable.append(cb0,cb1,cb2);
  root.append(cable,kb,stage,act,info,el("p",{"class":"note sl-note",text:"Bình và các cột là hình minh họa để so sánh, không phải số đo thật. Riêng mức 22.000 còn khoảng 10.000 token của /compact là ví dụ chính thức. Con số 4 lần và 15 lần là mức trung bình Anthropic công bố, không đo riêng cho từng lệnh."}));

  var curPane=null,curKey=null;
  function show(id,text){if(curPane)curPane.classList.remove("on");curPane=panes[id];curPane.classList.add("on");res.textContent=text;}
  function latch(n){if(curKey){curKey.classList.remove("cur");curKey.removeAttribute("aria-current");}curKey=n?keys[n]:null;curL.textContent=n?"/"+n:"";if(curKey){curKey.classList.add("cur");curKey.setAttribute("aria-current","true");}}
  function hint(v){["compact","clear"].forEach(function(n){keys[n].classList.toggle("hint",v);});}

  /* =============== sân khấu 3D =============== */
  var s=CN.scene3d(host,{fov:26,az:-.46,el:.2,dist:DIST,target:[0,1.96,0],minEl:.02,maxEl:.95,aspect:.98,fit:.85,env:.9,label:"Bình thủy tinh chứa các lớp tin nhắn của cuộc chat"});
  var scene=s.scene,cam=s.camera,GL={blending:5,blendSrc:201,blendDst:201,blendEquation:100,blendSrcAlpha:200,blendDstAlpha:201}; // cộng ánh sáng, giữ nguyên độ trong của nền
  function col(n){return new T.Color(css(n));}
  var cSky=col("--sky"),cLo=col("--sky-lo"),cSun=col("--sun"),cInk=col("--ink"),cPan=col("--panel"),cPan2=col("--panel-2"),cBg=col("--bg");
  function mix(a,b,t){return a.clone().lerp(b,t);}
  var cSunI=col("--sun-ink");function hc(h,o){return h<.4?o.copy(cSky).lerp(cInk,h/.4):h<.7?o.copy(cInk).lerp(cSunI,(h-.4)/.3):o.copy(cSunI).lerp(cSun,(h-.7)/.3);}   // nóng dần: xanh, trắng, cam nhạt, đỏ
  var KCOL=[mix(cInk,cSky,.42),mix(cLo,cSky,.16),mix(cPan2,cLo,.22),mix(cSky,cLo,.12),mix(cLo,cPan2,.42)];   // tin của bạn, Claude trả lời, file, bản tóm tắt, lớp xen kẽ
  var key=new T.DirectionalLight("#ffffff",1.9);key.position.set(-3,7,6);scene.add(key);
  var fil=new T.DirectionalLight(cSky,.9);fil.position.set(6,2,3);scene.add(fil);

  /* vật thể tiện theo chu vi chữ nhật bo góc. prof: [thụt vào, y, đầu trên?, pháp tuyến ra ngoài, pháp tuyến y] */
  function per(a,b,r,n){var o=[],i,j;for(i=0;i<4;i++)for(j=0;j<=n;j++){var th=(i+j/n)*Math.PI/2,c=Math.cos(th),q=Math.sin(th);
      o.push([(i===0||i===3?1:-1)*(a-r)+c*r,(i<2?1:-1)*(b-r)+q*r,c,q]);}return o;}
  function loft(a,b,r,n,prof,capB,capT){var P=per(a,b,r,n),m=P.length,po=[],no=[],sd=[],uv=[],ix=[];
    prof.forEach(function(f,k){for(var i=0;i<=m;i++){var p=P[i%m];po.push(p[0]-p[2]*f[0],f[1],p[1]-p[3]*f[0]);no.push(p[2]*f[3],f[4],p[3]*f[3]);sd.push(f[2]||0);uv.push(i/m,k/(prof.length-1));}});
    for(var k=0;k<prof.length-1;k++)for(var i=0;i<m;i++){var x=k*(m+1)+i,y=x+m+1;ix.push(x,y,x+1,x+1,y,y+1);}
    function cap(f,up){var o=po.length/3;po.push(0,f[1],0);no.push(0,up,0);sd.push(f[2]||0);uv.push(.5,.5);
      for(var i=0;i<=m;i++){var p=P[i%m];po.push(p[0]-p[2]*f[0],f[1],p[1]-p[3]*f[0]);no.push(0,up,0);sd.push(f[2]||0);uv.push(0,0);}
      for(i=1;i<=m;i++)up>0?ix.push(o,o+i+1,o+i):ix.push(o,o+i,o+i+1);}
    if(capB)cap(prof[0],-1);if(capT)cap(prof[prof.length-1],1);
    var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(po,3));g.setAttribute("normal",new T.Float32BufferAttribute(no,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("aSide",new T.Float32BufferAttribute(sd,1));g.setIndex(ix);return g;}

  /* --- các lớp tin nhắn: một lần vẽ cho mọi lớp --- */
  var sg=loft(A-.045,B-.045,R-.04,12,[[.05,0,0,.35,-.94],[.016,.014,0,.8,-.6],[0,.045,0,1,0],[0,-.045,1,1,0],[.016,-.014,1,.8,.6],[.05,0,1,.35,.94]],true,true);
  var aPos=new T.InstancedBufferAttribute(new Float32Array(MAXS*4),4),aA=new T.InstancedBufferAttribute(new Float32Array(MAXS*4),4),aCol=new T.InstancedBufferAttribute(new Float32Array(MAXS*3),3);
  [aPos,aA,aCol].forEach(function(a){a.setUsage(T.DynamicDrawUsage);});
  sg.setAttribute("iPos",aPos);sg.setAttribute("iA",aA);sg.setAttribute("iCol",aCol);
  var su={uScan:{value:-1},uBeam:{value:0},uHot:{value:0},uRead:{value:0},uCold:{value:0},uScanCol:{value:cSky.clone()},uLine:{value:mix(cInk,cSky,.1)},uColdCol:{value:mix(cBg,cPan,.75)}};
  var smat=new T.MeshPhysicalMaterial({color:"#fff",roughness:.42,metalness:0,clearcoat:.35,clearcoatRoughness:.25,envMapIntensity:.5});
  smat.onBeforeCompile=function(sh){Object.assign(sh.uniforms,su);
    sh.vertexShader="attribute float aSide;attribute vec4 iPos;attribute vec4 iA;attribute vec3 iCol;varying vec3 vW;varying vec3 vK;varying vec4 vA;varying vec3 vN0;varying vec3 vL;varying float vH;\n"+
      sh.vertexShader.replace("#include <begin_vertex>","float bh=min(min(1.,iPos.w/.1),iA.x*1.3);vec3 transformed=vec3(position.x*iA.x,position.y*bh+aSide*iPos.w,position.z*iA.x);vL=vec3(position.x,transformed.y/iA.x,position.z);vH=iPos.w/iA.x;transformed+=iPos.xyz;vW=transformed;vK=iCol;vA=iA;vN0=normal;");
    sh.fragmentShader="uniform float uScan,uBeam,uRead,uCold,uHot;uniform vec3 uScanCol,uLine,uColdCol;varying vec3 vW;varying vec3 vK;varying vec4 vA;varying vec3 vN0;varying vec3 vL;varying float vH;\n"+
      "float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n"+
      sh.fragmentShader.replace("#include <color_fragment>",
        "bool inV=vA.x>.9;if(inV&&vW.y<0.)discard;float dS=vW.y-uScan;float below=inV?smoothstep(.015,-.015,dS):0.;float cold=inV?uCold*(1.-below):0.;float dim=max(0.,-vA.w);\n"+
        "float trail=inV?uBeam*mix(max(below*exp(dS*2.1)*.62,exp(-abs(dS)*16.)*.9),smoothstep(.13,.07,abs(dS+.04)),uHot):0.;vec3 bc=mix(mix(vK,uColdCol,cold),uColdCol,dim*.72);bc=mix(bc,uScanCol*mix(.62,.95,uHot),trail);diffuseColor.rgb=bc;")
      .replace("#include <emissivemap_fragment>",
        "vec3 an=abs(vN0);float u=an.x>an.z?vL.z/"+(B-R+.13).toFixed(3)+":vL.x/"+(A-R+.17).toFixed(3)+";float sp=vA.z>2.5&&vA.z<3.5?.066:.082;float row=vL.y/sp;float ri=floor(row),fy=fract(row);\n"+
        "float seed=floor(vA.y+.5)*1.37+(an.x>an.z?7.:0.)+(vN0.x+vN0.z>0.?3.:0.);float rn=h2(vec2(ri,seed));float n=floor(vH/sp);float x1=ri>=n-1.?mix(-.5,.35,rn):mix(.5,1.,rn);\n"+
        "float aay=fwidth(row)*.8+.02,ln=smoothstep(.34-aay,.34,fy)*smoothstep(.70+aay,.70,fy);float wd=(u+1.)*3.6;float gap=step(.09,fract(wd+rn*3.))+step(h2(vec2(floor(wd+rn*3.),ri+seed)),.45);\n"+
        "ln*=step(-1.,u)*step(u,x1)*min(1.,gap)*step(an.y,.4)*step(ri+.99,n)*step(0.,ri)*smoothstep(.9,.45,fwidth(row))*smoothstep(.055,.03,fwidth(u));\n"+
        "totalEmissiveRadiance+=bc*(.10+max(0.,vA.w)*.42)*(1.-dim*.8);float lum=smoothstep(.22,.36,dot(vK,vec3(.2126,.7152,.0722)))*(1.-trail);\n"+
        "float lit=(.20+uRead*below*.95+max(0.,vA.w)*.75)*(1.-cold*.85)*(1.-dim);totalEmissiveRadiance+=uLine*ln*lit*(1.-lum);diffuseColor.rgb=mix(diffuseColor.rgb,uColdCol,ln*lum*(.62+.3*uRead*below));\n"+
        "if(inV)totalEmissiveRadiance+=uScanCol*uBeam*(exp(-abs(dS)*mix(38.,70.,uHot))*1.7+below*exp(dS*2.4)*.16*(1.-uHot));");};
  var im=new T.InstancedMesh(sg,smat,MAXS),I4=new T.Matrix4();for(var i0=0;i0<MAXS;i0++)im.setMatrixAt(i0,I4);im.frustumCulled=false;scene.add(im);

  /* --- thủy tinh --- */
  function glass(k,st){return new T.ShaderMaterial(Object.assign({uniforms:{uEdge:{value:cSky},uInk:{value:cInk},uK:{value:k},uSt:{value:st==null?1:st}},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:"varying vec3 n,w;varying vec2 v;void main(){vec4 p=vec4(position,1.);vec3 q=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;q=mat3(instanceMatrix)*q;\n#endif\np=modelMatrix*p;n=normalize(mat3(modelMatrix)*q);w=p.xyz;v=uv;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:"varying vec3 n,w;varying vec2 v;uniform vec3 uEdge,uInk;uniform float uK,uSt;float sb(float a,float c,float d){return smoothstep(d,d*.45,abs(a-c));}void main(){vec3 e=normalize(cameraPosition-w),m=normalize(n);if(dot(m,e)<0.)m=-m;float fr=1.-clamp(dot(m,e),0.,1.);vec3 r=reflect(-e,m);float an=atan(r.x,r.z);"+
      "vec3 c=uEdge*(.004+pow(fr,4.2)*uK);float lit=gl_FrontFacing?1.:.35;c+=uInk*uSt*lit*(sb(an,-1.02,.17)*.11+sb(an,-.60,.05)*.07+sb(an,1.45,.09)*.10)*smoothstep(-.9,.1,r.y+.35);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}"},GL));}
  var gp=[[-WALL+.05,-.02,0,.7,-.7],[-WALL,.04,0,1,0]];for(var g0=1;g0<=6;g0++)gp.push([-WALL,.04+(H-.02)*g0/6,0,1,0]);
  gp.push([-WALL-.035,H+.06,0,.9,.2],[-WALL-.045,H+.11,0,.7,.7],[-WALL*.5,H+.15,0,0,1],[.01,H+.11,0,-.7,.7],[0,H+.05,0,-1,0],[0,.02,0,-1,0]);
  var gg=loft(A,B,R,16,gp),gm=new T.Mesh(gg,glass(.36));gm.renderOrder=5;scene.add(gm);
  var basG=loft(A+WALL,B+WALL,R+WALL,16,[[.02,-.30,0,.5,-.8],[0,-.24,0,1,0],[0,-.06,0,1,0],[.05,-.015,0,.6,.8]],true,true),bas=new T.Mesh(basG,glass(.10,.4));bas.renderOrder=4;scene.add(bas);

  /* --- chân đế và vòng đèn --- */
  var metal=new T.MeshPhysicalMaterial({color:mix(cPan,cLo,.25),roughness:.3,metalness:.72,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:1.15});
  scene.add(new T.Mesh(loft(1.62,1.37,.93,18,[[.05,FLOOR,0,.7,-.7],[0,FLOOR+.05,0,1,0],[0,FLOOR+.2,0,1,0],[.03,FLOOR+.25,0,.7,.7],[.16,FLOOR+.29,0,.35,.94],[.2,-.36,0,.8,.6],[.21,-.32,0,1,0],[.26,-.285,0,.4,.92]],true,true),metal));
  var ledM=new T.MeshBasicMaterial({color:cSky.clone(),toneMapped:false}),led=new T.Mesh(loft(1.625,1.375,.935,18,[[0,FLOOR+.10,0,1,0],[0,FLOOR+.135,0,1,0]]),ledM);scene.add(led);

  /* --- mặt sàn: quầng sáng, gợn sóng, quỹ đạo các nhánh --- */
  var fu={uC:{value:cSky},uRip:{value:0},uRipA:{value:0},uOrb:{value:0}};
  var fl=new T.Mesh(new T.CircleGeometry(6.2,64),new T.ShaderMaterial(Object.assign({uniforms:fu,transparent:true,depthWrite:false,vertexShader:"varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 p;uniform vec3 uC;uniform float uRip,uRipA,uOrb;void main(){float r=length(p);float f=smoothstep(4.6,1.6,r);float a=.15*exp(-max(0.,r-1.3)*2.1)*f;a+=uRipA*exp(-abs(r-uRip)*7.)*.55*f;float w=fwidth(r);a+=uOrb*.34*smoothstep(w*1.6,0.,abs(r-2.95));vec3 c=uC;gl_FragColor=vec4(c*a,1.);\n#include <colorspace_fragment>\n}"},GL)));
  fl.rotation.x=-Math.PI/2;fl.position.y=FLOOR-.005;fl.renderOrder=1;scene.add(fl);

  /* --- tia quét --- */
  var bu={uC:su.uScanCol,uA:su.uBeam,uH:su.uHot};
  function beamMat(f){return new T.ShaderMaterial(Object.assign({uniforms:bu,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:"varying float y;varying vec3 q;void main(){y=position.y;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying float y;varying vec3 q;uniform vec3 uC;uniform float uA,uH;void main(){float a="+f+";gl_FragColor=vec4(uC*a*uA,1.);\n#include <colorspace_fragment>\n}"},GL));}
  var beam=new T.Group();
  beam.add(new T.Mesh(loft(A+WALL+.012,B+WALL+.012,R+WALL,16,[[0,-.62,0,1,0],[0,-.3,0,1,0],[0,-.05,0,1,0],[0,0,0,1,0],[0,.05,0,1,0],[0,.2,0,1,0]]),beamMat("exp(-abs(y)*(y>0.?26.:mix(7.,24.,uH)))*.42+exp(-abs(y)*70.)*1.1")));
  beam.children[0].renderOrder=7;scene.add(beam);

  /* --- tấm ép của /compact --- */
  var press3=new T.Group(),pm3=new T.MeshPhysicalMaterial({color:mix(cInk,cSky,.35),roughness:.22,metalness:.85,clearcoat:1,envMapIntensity:1.3});
  press3.add(new T.Mesh(loft(A-.05,B-.05,R-.045,14,[[.04,0,0,.6,-.8],[0,.03,0,1,0],[0,.12,0,1,0],[.04,.16,0,.6,.8],[.4,.2,0,.3,.95]],true,true),pm3));
  var rod=new T.Mesh(new T.CylinderGeometry(.13,.13,6.4,28),pm3);rod.position.y=3.38;press3.add(rod);var kn=new T.Mesh(new T.CylinderGeometry(.24,.3,.14,32),pm3);kn.position.y=.26;press3.add(kn);press3.visible=false;scene.add(press3);

  /* --- bong bóng /btw --- */
  var bub=new T.Mesh(new T.SphereGeometry(.78,40,28),glass(1.1));bub.renderOrder=6;bub.visible=false;scene.add(bub);

  /* --- các nhánh: ống dẫn và bình nhỏ --- */
  var fanG=new T.Group();scene.add(fanG);
  var vials=new T.InstancedMesh(gg,glass(.55),8);vials.frustumCulled=false;vials.renderOrder=5;vials.count=0;scene.add(vials);
  var pu={uC:{value:cSky},uG:{value:0},uB:{value:0},uT:{value:0}},pipe=null;
  var pipeM=new T.ShaderMaterial(Object.assign({uniforms:pu,transparent:true,depthWrite:false,vertexShader:"varying vec2 v;varying vec3 n;void main(){v=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 v;varying vec3 n;uniform vec3 uC;uniform float uG,uB,uT;void main(){float i=floor(v.y),x=v.x;if(x>uG)discard;float a=.34+.5*pow(abs(n.z),2.);a+=smoothstep(.07,0.,uG-x)*step(uG,.999)*2.;float o=fract(x-uT*.9-i*.17);a+=(1.-uB)*smoothstep(.86,1.,o)*1.1*step(.999,uG);float b=fract(-x-uT*.9-i*.13);a+=uB*smoothstep(.82,1.,b)*1.5;gl_FragColor=vec4(uC*a,1.);\n#include <colorspace_fragment>\n}"},GL));
  function buildPipes(ang,rad){if(pipe){fanG.remove(pipe);pipe.geometry.dispose();}
    var po=[],no=[],uv=[],ix=[];ang.forEach(function(th,k){var c=Math.cos(th),q=Math.sin(th),y=FLOOR+.05,bend=(k%2?.24:-.24);
      var cv=new T.CatmullRomCurve3([new T.Vector3(c*1.2,y,q*1.05),new T.Vector3(c*1.75,y,q*1.6),new T.Vector3(Math.cos(th+bend*.5)*2.2,y,Math.sin(th+bend*.5)*2.2),new T.Vector3(c*rad,y,q*rad)]);
      var g=new T.TubeGeometry(cv,36,.034,7),o=po.length/3,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
      for(var i=0;i<p.count;i++){po.push(p.getX(i),p.getY(i),p.getZ(i));no.push(n.getX(i),n.getY(i),n.getZ(i));uv.push(u.getX(i),k+.01+u.getY(i)*.5);}
      for(i=0;i<g.index.count;i++)ix.push(g.index.getX(i)+o);g.dispose();});
    var G=new T.BufferGeometry();G.setAttribute("position",new T.Float32BufferAttribute(po,3));G.setAttribute("normal",new T.Float32BufferAttribute(no,3));G.setAttribute("uv",new T.Float32BufferAttribute(uv,2));G.setIndex(ix);
    pipe=new T.Mesh(G,pipeM);pipe.frustumCulled=false;pipe.renderOrder=3;fanG.add(pipe);}

  /* --- tấm bản vẽ và slide của /design, /slides: vẽ bằng canvas một lần --- */
  function tex(w,h,draw){var c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
  var hx={navy:css("--on-sky"),ink:css("--ink"),sky:css("--sky"),lo:css("--sky-lo"),sun:css("--sun"),pan:css("--panel-2")};
  function bar(g,x,y,w,h,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,h/2);g.fill();}
  function dawn(g,w,h,cx,cy,r){g.fillStyle=hx.sun;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.fillStyle=hx.lo;g.beginPath();g.arc(cx,cy+r*3.1,r*3,0,7);g.fill();g.strokeStyle=hx.sky;g.lineWidth=w*.012;g.beginPath();g.arc(cx,cy+r*3.1,r*3,0,7);g.stroke();}
  var ART={
    poster:function(g,w,h){g.fillStyle=hx.navy;g.fillRect(0,0,w,h);g.save();g.beginPath();g.rect(0,0,w,h*.62);g.clip();dawn(g,w,h,w*.5,h*.36,w*.17);g.restore();bar(g,w*.1,h*.70,w*.8,h*.065,hx.ink);bar(g,w*.1,h*.80,w*.52,h*.035,hx.sky);bar(g,w*.1,h*.87,w*.64,h*.035,hx.lo);},
    page:function(g,w,h){g.fillStyle=hx.ink;g.fillRect(0,0,w,h);bar(g,w*.09,h*.09,w*.5,h*.06,hx.navy);g.fillStyle=hx.lo;g.beginPath();g.roundRect(w*.09,h*.21,w*.82,h*.32,w*.04);g.fill();[0,1,2,3].forEach(function(i){bar(g,w*.09,h*(.61+i*.08),w*(.82-i%2*.2),h*.032,hx.sky);});},
    ui:function(g,w,h){g.fillStyle=hx.sky;g.fillRect(0,0,w,h);[[.09,.08,.38,.26],[.53,.08,.38,.26],[.09,.39,.82,.24],[.09,.68,.38,.24],[.53,.68,.38,.24]].forEach(function(b,i){g.fillStyle=i===2?hx.navy:hx.ink;g.beginPath();g.roundRect(b[0]*w,b[1]*h,b[2]*w,b[3]*h,w*.05);g.fill();});},
    s1:function(g,w,h){g.fillStyle=hx.navy;g.fillRect(0,0,w,h);g.save();g.beginPath();g.rect(0,0,w,h);g.clip();dawn(g,w,h,w*.74,h*.52,h*.2);g.restore();bar(g,w*.07,h*.3,w*.38,h*.11,hx.ink);bar(g,w*.07,h*.48,w*.26,h*.06,hx.sky);},
    s2:function(g,w,h){g.fillStyle=hx.ink;g.fillRect(0,0,w,h);bar(g,w*.07,h*.12,w*.4,h*.09,hx.navy);[.3,.46,.38,.62,.78].forEach(function(v,i){g.fillStyle=i===4?hx.lo:hx.sky;g.fillRect(w*(.09+i*.17),h*.9-h*.58*v,w*.12,h*.58*v);});},
    s3:function(g,w,h){g.fillStyle=hx.lo;g.fillRect(0,0,w,h);bar(g,w*.07,h*.13,w*.46,h*.1,hx.ink);[0,1,2].forEach(function(i){g.fillStyle=hx.ink;g.beginPath();g.arc(w*(.2+i*.3),h*.6,h*.17,0,7);g.fill();});g.strokeStyle=hx.navy;g.lineWidth=h*.03;g.beginPath();g.moveTo(w*.3,h*.6);g.lineTo(w*.4,h*.6);g.moveTo(w*.6,h*.6);g.lineTo(w*.7,h*.6);g.stroke();},
    s4:function(g,w,h){g.fillStyle=hx.ink;g.fillRect(0,0,w,h);g.fillStyle=hx.navy;g.fillRect(0,0,w*.42,h);[0,1,2,3].forEach(function(i){bar(g,w*.49,h*(.18+i*.18),w*(.42-i%2*.12),h*.07,hx.lo);});bar(g,w*.06,h*.42,w*.28,h*.11,hx.ink);},
    s5:function(g,w,h){g.fillStyle=hx.sky;g.fillRect(0,0,w,h);bar(g,w*.2,h*.36,w*.6,h*.13,hx.navy);bar(g,w*.32,h*.57,w*.36,h*.07,hx.navy);}};
  var cardSets={},cardM=new T.MeshPhysicalMaterial({color:mix(cInk,cSky,.3),roughness:.35,metalness:.3});
  function cards(kind){if(cardSets[kind])return cardSets[kind];var por=kind==="design",w=por?.98:1.42,h=por?1.36:.84,g=new T.Group();g.visible=false;scene.add(g);
    var sh=new T.Shape(),r=.07,x=w/2,y=h/2;sh.moveTo(-x+r,-y);sh.lineTo(x-r,-y);sh.quadraticCurveTo(x,-y,x,-y+r);sh.lineTo(x,y-r);sh.quadraticCurveTo(x,y,x-r,y);sh.lineTo(-x+r,y);sh.quadraticCurveTo(-x,y,-x,y-r);sh.lineTo(-x,-y+r);sh.quadraticCurveTo(-x,-y,-x+r,-y);
    var geo=new T.ExtrudeGeometry(sh,{depth:.045,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:8});
    (por?["page","poster","ui"]:["s2","s3","s1","s4","s5"]).forEach(function(n){var t=tex(por?300:420,por?416:248,ART[n]);t.repeat.set(1/w,1/h);t.offset.set(.5,.5);
      g.add(new T.Mesh(geo,[new T.MeshPhysicalMaterial({map:t,roughness:.4,clearcoat:.5,emissiveMap:t,emissive:"#fff",emissiveIntensity:.32}),cardM]));});return cardSets[kind]=g;}

  /* --- 200 phiên của /insights --- */
  var tiles=null,tp=[];
  function buildTiles(){if(tiles)return;var g=new T.RoundedBoxGeometry(.2,.3,.045,2,.02);tiles=new T.InstancedMesh(g,new T.MeshPhysicalMaterial({color:"#fff",roughness:.35,clearcoat:.4,envMapIntensity:.7}),200);tiles.frustumCulled=false;
    [[2.15,26],[2.55,32],[2.95,37],[3.35,42],[3.75,63]].forEach(function(r,j){for(var i=0;i<r[1];i++){var th=(i+(j%2)*.5)/r[1]*Math.PI*2;tp.push([Math.cos(th)*r[0],Math.sin(th)*r[0],th,r[0]]);}});for(var i=0;i<200;i++)tiles.setColorAt(i,cSky);scene.add(tiles);tiles.visible=false;}

  /* --- đồng hồ của /schedule, /loop --- */
  var clk=new T.Group(),hand=new T.Group(),hourH=new T.Group();(function(){
    var rim=new T.Mesh(new T.TorusGeometry(.78,.055,18,72),metal),face=new T.Mesh(new T.CircleGeometry(.77,56),new T.MeshPhysicalMaterial({color:mix(cBg,cPan,.5),roughness:.35,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:.6}));face.position.z=-.03;clk.add(rim,face);
    for(var i=0;i<12;i++){var a=i/12*Math.PI*2,tk1=new T.Mesh(new T.BoxGeometry(i%3?.022:.04,i%3?.07:.13,.02),new T.MeshBasicMaterial({color:i%3?cSky:cInk}));tk1.position.set(Math.sin(a)*(i%3?.66:.63),Math.cos(a)*(i%3?.66:.63),0);tk1.rotation.z=-a;clk.add(tk1);}
    function h(w,l,c,gp){var m=new T.Mesh(new T.RoundedBoxGeometry(w,l,.03,2,.012),new T.MeshBasicMaterial({color:c}));m.position.y=l/2-.09;gp.add(m);}h(.05,.62,cSky,hand);h(.075,.42,cInk,hourH);hand.position.z=.05;hourH.position.z=.03;
    var pin=new T.Mesh(new T.SphereGeometry(.055,16,12),new T.MeshBasicMaterial({color:cInk}));pin.position.z=.06;clk.add(hourH,hand,pin);clk.visible=false;scene.add(clk);})();

  /* =============== trạng thái =============== */
  var stack=[],loose=[],sid=0,turn=0,hist=[],total=0,quota=0,W=0,mode="";   // total: số token cuộc chat này đã đọc; quota: phần hạn mức đã dùng
  var V={scan:-1,beam:0,beamT:0,rd:0,rdT:0,cold:0,sink:0,fx:.415,fxT:.415,rip:0,ripA:0,orb:0,glow:0,sideY:1,sideX:2.75,meter:0};
  function slab(k,v,t,o){return Object.assign({k:k,v:v,t:t,h:v*U,off:0,x:0,z:0,y:0,sc:1,g:0,seed:++sid,c:KCOL[k]},o);}
  function sum(){return stack.reduce(function(a,b){return a+b.v;},0);}
  function base(){turn=5;sid=0;stack=[slab(0,.6,1),slab(1,1.2,1),slab(0,.6,2),slab(2,12,2),slab(1,1.6,2),slab(0,.6,3),slab(1,1.4,3),slab(0,.6,4),slab(1,1.4,4),slab(0,.6,5),slab(1,1.4,5)];
    hist=[{v:.6},{v:14.4},{v:16.6},{v:18.6},{v:20.6}];total=quota=70.8;}
  function top(){var y=0;for(var i=0;i<stack.length;i++)y+=stack[i].h;return y;}

  /* --- hàng đợi các bước diễn. hold: chỗ dừng lại để xem khi chuyển động đang tắt --- */
  var Q=[];
  function anim(){return CN.moving;}
  function begin(q){if(!q.on){q.on=1;q.t=0;if(q.init)q.init();}}
  function tick(dt){var guard=0;while(Q.length&&guard++<40){var q=Q[0];begin(q);q.t+=dt;var k=q.dur?Math.min(1,q.t/q.dur):1;if(q.step)q.step((q.ease||E.inOut)(k),q.t);if(k<1)return;dt=q.t-(q.dur||0);if(Q[0]===q)Q.shift();if(q.done)q.done();}}
  function flush(toHold){while(Q.length){var q=Q[0];begin(q);if(q.step)q.step(1,q.dur||0);if(toHold&&q.hold)return;Q.shift();if(q.done)q.done();}}
  function play(st){Q=st;if(!anim()){flush(true);V.fx=V.fxT;V.beam=0;V.rd=0;V.ripA=0;V.glow=0;}redraw();}
  function go(f){flush();clearSide();hint(false);latch(null);f();}
  function press(n){flush();clearSide();hint(false);latch(n);var b=keys[n];b.classList.add("dn");setTimeout(function(){b.classList.remove("dn");},130);pulse(n);RUN[n]();}
  function clearSide(){side.classList.remove("on");ctx.forEach(function(c){c.show(false);});lv.show(true);stack.forEach(function(a){a.g=0;});clk.visible=bub.visible=false;loose=[];ring.classList.remove("hi");mN.style.color="";next();}

  /* --- đồng hồ số, lịch sử, hạn mức --- */
  var mShown="";
  function meter(k,t,u,raw){var a=typeof raw==="string"?raw:raw!=null?CN.vn(raw,0):tk(k),z=(t||"Lượt này phải đọc lại")+"|"+a+"|"+(u||"token");if(z===mShown)return;mShown=z;mT.textContent=t||"Lượt này phải đọc lại";mN.textContent=a;mU.textContent=u||"token";}
  function next(){meter(sum(),"Lượt sau phải đọc lại");}
  /* lệnh tỏa ra ngoài bình: chỉ nói gấp mấy lần, không có số token */
  function many(o,k){if(o.x)meter(0,"Tốn khoảng","trò chuyện thường",Math.max(1,Math.round(o.x*k))+" lần");else meter(0,o.mt,o.mu,"Nhiều");}
  /* màu cột giá rẻ: xanh, trắng, cam nhạt. Không lên tới đỏ, vì đỏ để dành cho cột tốn thật */
  function hotCss(v){var h=Math.min(.66,heat(v)),m=function(a,b,k){return "color-mix(in oklab, var(--"+b+") "+Math.round(k*100)+"%, var(--"+a+"))";};return h<.4?m("sky","ink",h/.4):h<.7?m("ink","sun-ink",(h-.4)/.3):"var(--sun-ink)";}
  /* Cột cao theo mức TỐN: phần chat cũ thường được đọc lại với giá rẻ, chỉ cột "giá đầy đủ" là bị tính đủ giá.
     Một cuộc trò chuyện thường (CHAT) là mốc để so 4 lần và 15 lần, nên hai số này không đổi theo mức bình. */
  var slots=30,CHAT=22,UNIT=1.15,FULL=3.2;
  function barH(h){return h.x?Math.min(100,h.x*CHAT*UNIT):clamp(h.v*UNIT*(h.hot?FULL:1),3,100);}
  function drawBars(){while(hist.length>slots)hist.shift();var n=hist.length,i,j;while(bars.children.length<n)bars.append(el("i",{style:{height:"0%"}}));while(bars.children.length>n)bars.firstChild.remove();
    var pit=Math.min(mode==="s"?25:38,((bars.clientWidth||360)+4)/n),lw=function(t){return t.length*7.6+10;};
    for(i=0;i<n;i++){var h=hist[i],b=bars.children[i],p=barH(h),z=p+"|"+h.hot;
      if(b._p!==z){b._p=z;b.style.background=h.hot?"":hotCss(h.v);b.className=h.hot?(h.x>6?"big top":"big"):"";void b.offsetWidth;b.style.height=p+"%";}
      var crowd=false;for(j=i+1;j<n&&j<i+12;j++)if(hist[j].big&&(j-i)*pit<lw(hist[j].big))crowd=true;b.dataset.x=h.big&&!crowd?h.big:"";b.classList.toggle("lft",!!h.big&&(i+1)*pit<lw(h.big));}
    var l=hist[n-1];bars.setAttribute("aria-label","Biểu đồ cột mức tốn của "+n+" lượt gần nhất."+(!l?"":l.hot?" Lượt cuối tốn hơn hẳn: "+l.big+".":" Lượt cuối đọc lại "+tk(l.v)+" token với giá rẻ."));}
  /* o: {hot, big: nhãn trên cột, x: gấp mấy lần một cuộc trò chuyện thường} */
  function book(v,o){o=o||{};hist.push({v:v,hot:o.hot?1:0,big:o.big||"",x:o.x||0});if(hist.length>slots){bars.firstChild&&bars.firstChild.remove();hist.shift();}if(!o.x)total+=v;quota+=o.x?o.x*CHAT:v*(o.hot?FULL:1);drawBars();drawRing();}
  function drawRing(){var f=clamp(quota/1600,0,1);ringA.style.strokeDasharray=(f*100)+" 100";ringA.classList.toggle("hot",f>.7);}

  /* --- viên gạch dựng cảnh --- */
  function wait(d,f){return {dur:d,done:f};}
  function call(f){return {dur:0,init:f};}
  function drop(a,d){return {dur:d||.42,ease:lin,init:function(){a.off=.9;a.sc=.94;stack.push(a);},step:function(k){var q=E.out(Math.min(1,k*1.0));a.off=(1-k*k)*Math.max(.35,H+.55-top());a.sc=lerp(.94,1,q);if(k===1){a.off=0;a.sc=1;}},done:function(){a.g=.0;}};}
  function grow(a,d){return {dur:d||.5,ease:E.out,init:function(){a.hh=a.h;a.h=.001;a.g=1;stack.push(a);},step:function(k){a.h=Math.max(.001,a.hh*k);a.g=1-k*k;}};}
  function scan(v,o){o=o||{};var y0;return {dur:o.dur||.3+v/CAP*2.5*(o.slow||1),ease:o.ease||function(t){return t<.5?2*t*t*.9+t*.1:1-(2*(1-t)*(1-t)*.9+(1-t)*.1);},
    init:function(){y0=top();V.beam=1;V.rd=V.rdT=1;var ho=o.hot?1:heat(v);hc(ho,su.uScanCol.value);su.uHot.value=clamp((ho-.4)/.25,0,1);mN.style.color=o.hot||heat(v)>.5?"var(--sun-ink)":"";},
    step:function(k){V.scan=lerp(-.05,y0+.02,k);if(!o.quiet)meter(v*(o.flat?1:k),o.t);},
    done:function(){V.beam=0;V.rdT=0;if(!o.quiet)meter(v,o.t);if(!o.nobook)book(v,o);}};}
  function ripple(){return call(function(){V.rip=1.4;V.ripA=anim()?1:0;});}
  function sideTxt(t){if(side.textContent!==t)side.textContent=t;side.classList.add("on");}
  function sideOff(){side.classList.remove("on");}
  function turnOf(c,o){o=o||{};var t=++turn,L=sum(),u=slab(0,.6,t),a=slab(o.k||1,c,t,{c:t%2?KCOL[1]:KCOL[4]});if(o.c)a.c=o.c;return {read:L+.6,steps:[drop(u),scan(L+.6,o),grow(a)]};}
  function room(v){return sum()+v<=CAP+.01;}
  function full(){show("_full","Bình trong hình chỉ chứa được "+tk(CAP)+" token, không còn chỗ cho lớp mới.");hint(true);
    play([{dur:1.1,step:function(k){V.warm=Math.sin(k*Math.PI*3)*.5+.5;},done:function(){V.warm=0;}}]);}
  function light(){return [call(function(){V.glow=1;}),ripple(),wait(.5)];}

  /* =============== phản ứng của từng lệnh =============== */
  function send(){if(!room(3))return full();var a=turnOf(2.4);
    show("_send","Để trả lời tin này, Claude đọc lại "+tk(a.read)+" token. Bình dày thêm một lớp, nên tin sau phải đọc nhiều hơn.");play(a.steps);}
  function file(){if(!room(11))return full();var t=++turn,L=sum(),r=L+9.6;
    show("_file","File này chiếm 9.000 token và nằm lại trong bình. Từ giờ, tin nào cũng phải đọc lại nó.");
    play([drop(slab(0,.6,t),.35),drop(slab(2,9,t),.55),scan(r),grow(slab(1,1.4,t))]);}
  function reset(){latch(null);base();V.sink=0;V.cold=0;V.scan=-1;mN.style.color="";next();drawBars();drawRing();show("_intro","Bấm một phím lệnh hoặc gửi một tin nhắn, rồi nhìn cái bình.");play(light());}
  var ANG=function(n,o){var r=[];for(var i=0;i<n;i++)r.push((o||0)+Math.PI/2+(i+.5)/n*Math.PI*2);return r;};
  function wide(v){V.fxT=v?(mode==="s"?.425:.465):fx0();s.view(v?{el:.36,dist:mode==="s"?19.6:mode==="m"?17.4:18*Math.max(1,1.17/(s.size.w/s.size.h||1.17))}:{el:.2,dist:DIST},anim()?.9:0);root.classList.toggle("wide",!!v);}
  function fx0(){return mode==="s"?.40:mode==="m"?.40:.415;}

  /* tỏa nhánh ra các bình nhỏ, mỗi bình tự đọc, rồi kết quả chạy về */
  function fan(n,o){var ang=ANG(n,-s.angle.az),rad=2.95,M=new T.Matrix4(),q0=new T.Quaternion(),ps=new T.Vector3(),sc=new T.Vector3(),sl=[];
    function place(k){vials.count=n;for(var i=0;i<n;i++){var e=E.back(clamp(k*1.7-i*.09,0,1))*.33;e=Math.max(.0001,e);ps.set(Math.cos(ang[i])*rad,FLOOR+.06,Math.sin(ang[i])*rad);sc.setScalar(e);M.compose(ps,q0,sc);vials.setMatrixAt(i,M);}vials.instanceMatrix.needsUpdate=true;}
    var L=sum(),fits=room(2.4),st=[call(function(){wide(1);buildPipes(ang,rad);pu.uG.value=0;pu.uB.value=0;V.glow=1;}),
      {dur:.75,ease:E.inOut,step:function(k){pu.uG.value=k;V.orb=k;}},{dur:.7,ease:lin,step:place},
      call(function(){sl=ang.map(function(th,i){return [0,1,2,3].map(function(j){return slab(j%2?1:(j?4:2),1,0,{sc:.31,h:0,x:Math.cos(th)*rad,z:Math.sin(th)*rad,y:FLOOR+.08,c:KCOL[j%2?1:(j?4:2)]});});});sl.forEach(function(a){loose.push.apply(loose,a);});}),
      {dur:o.dur||2.4,ease:lin,step:function(k){sl.forEach(function(a,i){var f=clamp(k*1.35-(i*.37%1)*.3,0,1),y=FLOOR+.08;a.forEach(function(b,j){b.h=clamp(f*4-j,0,1)*(.24+((i*7+j*5)%4)*.055);b.y=y;y+=b.h;b.g=f<1&&f*4-j>0&&f*4-j<1?.9:0;});});many(o,k);sideTxt(o.lab);}},
      wait(.25,function(){book(CAP,{hot:1,big:o.big,x:o.x||9});}),{dur:1.1,ease:lin,init:function(){pu.uB.value=1;sideTxt(o.back);},step:function(k){sl.forEach(function(a){a.forEach(function(b){b.g=.5*Math.sin(k*Math.PI);});});}}];
    if(fits)st.push(grow(slab(1,2.4,++turn,{c:KCOL[3]}),.7));
    st.push({dur:1.5,hold:true},{dur:.6,ease:E.inOut,init:function(){wide(0);sideOff();},step:function(k){pu.uG.value=1-k;V.orb=1-k;place(1-k);sl.forEach(function(a){a.forEach(function(b){b.sc=.31*(1-k)+.0001;b.h*=1-k*.4;});});},
      done:function(){vials.count=0;loose=[];if(pipe)pipe.visible=false;}});
    st[0].init=(function(f){return function(){f();pipe.visible=true;};})(st[0].init);return st;}
  /* tỏa nhánh ra các tấm bản vẽ */
  function board(kind,o){var g=cards(kind),n=g.children.length,fits=room(2.4),
      pos=kind==="design"?[[-2.55,1.72,-.5,1.08],[2.72,.5,.55,1.42],[-2.5,.05,.9,1.08]]:[[-2.62,2.35,-.5,1.12],[-2.66,1.2,.2,1.12],[-2.55,.05,.95,1.12],[2.85,1.25,-.2,1.12],[2.8,.05,.8,1.12]];
    function put(k){g.children.forEach(function(m,i){var e=clamp(k*1.9-i*.9/n,0,1),q=E.inOut(e),p=pos[i],z=s.angle.az;m.visible=e>.01;
      var x=p[0]*Math.cos(z)+p[2]*Math.sin(z),w=-p[0]*Math.sin(z)+p[2]*Math.cos(z);
      m.position.set(x*q,lerp(H*.75,p[1],q)+Math.sin(q*Math.PI)*1.5,w*q);m.scale.setScalar(Math.max(.001,p[3]*lerp(.12,1,q)));m.rotation.set(0,z*.95+(p[0]>0?-.2:.2)+(1-q)*2.2,0);});}
    return [call(function(){wide(1);g.visible=true;put(0);V.glow=1;}),scan(sum()+.6,{nobook:true,dur:.9,quiet:true}),
      {dur:2.3,ease:lin,step:function(k){put(k);many(o,k);sideTxt(o.lab);},done:function(){book(CAP,{hot:1,big:o.big,x:o.x});}},
      fits?grow(slab(1,2.4,++turn,{c:KCOL[3]}),.6):wait(.1),{dur:2,hold:true,step:function(){put(1);}},
      {dur:.6,ease:lin,init:function(){wide(0);sideOff();},step:function(k){put(1-k);},done:function(){g.visible=false;}}];}

  var RUN={
    clear:function(){var L=sum();show("clear",L?"Bình đã được dọn sạch "+tk(L)+" token. Tin kế tiếp, Claude gần như chỉ phải đọc đúng tin đó.":"Bình vốn đã trống. Giờ gửi tin mới là rẻ nhất.");
      var H0;play([{dur:L?.95:.3,ease:function(t){return t*t*t*.75+t*.25;},init:function(){H0=top();V.ripA=0;},step:function(k){V.sink=k*(H0+.1);V.led=k;},done:function(){stack=[];V.sink=0;V.led=0;mN.style.color="";next();}},ripple(),wait(.7)]);},
    context:function(){var L=sum(),by={},NM=["Tin của bạn","Claude trả lời","File bạn dán vào","Bản tóm tắt"];
      stack.forEach(function(a){var k=a.k===4?1:a.k;(by[k]=by[k]||{k:k,v:0,big:null,n:0});by[k].v+=a.v;by[k].n++;if(!by[k].big||a.v>by[k].big.v)by[k].big=a;});
      var gs=Object.keys(by).map(function(k){return by[k];}).sort(function(a,b){return b.v-a.v;}).slice(0,3);
      if(!gs.length){show("context","Bình đang trống, chưa có gì chiếm chỗ.");return play(light());}
      show("context","Chiếm chỗ nhiều nhất: "+NM[gs[0].k].toLowerCase().replace("claude","Claude")+", "+tk(gs[0].v)+" trong "+tk(L)+" token.");
      gs.forEach(function(g,i){var c=ctx[i];c.a=g.big;c.l.replaceChildren(el("b",{text:NM[g.k]}),el("span",{text:tk(g.v)+" token"}));});
      var st=[call(function(){lv.show(false);})];
      gs.forEach(function(g,i){st.push({dur:.8,ease:lin,init:function(){ctx[i].show(true);},step:function(k){stack.forEach(function(a){var on=(a.k===4?1:a.k)===g.k;a.g=on?Math.sin(Math.min(1,k*1.4)*Math.PI/2)*.8:-Math.min(1,k*3);});}});});
      st.push({dur:.4,hold:true,step:function(k){stack.forEach(function(a){a.g=lerp(a.g,(a.k===4?1:a.k)===gs[0].k?.45:0,k);});}});play(st);},
    usage:function(){show("usage","Bình không thay đổi. Trong hình, vòng tròn “Hạn mức đã dùng” đầy thêm một chút mỗi lần Claude đọc lại.");ring.classList.add("hi");play(light().concat([{dur:.8,ease:E.out,step:function(k){meter(total*k,"Đã đọc cộng dồn");}}]));},
    model:function(){var L=sum();if(!L){show("model","Bình đang trống nên đổi model lúc này không mất gì. Đây là lúc tốt nhất để đổi.");return play(light());}
      var fit=room(3),t=++turn,r=L+(fit?.6:0);show("model","Bấm đổi thì không tốn. Nhưng tin kế tiếp đắt hơn: bình thường phần chat cũ được đọc lại với giá rẻ, còn model mới phải đọc cả bình với giá đầy đủ.");
      play([{dur:.7,init:function(){V.scan=-1;meter(0);},step:function(k){V.cold=k;}},wait(.25)].concat(fit?[drop(slab(0,.6,t))]:[],[scan(r,{hot:1,big:"giá đầy đủ",slow:1.45,t:"Đọc với giá đầy đủ"}),call(function(){V.cold=0;})],fit?[grow(slab(1,2.4,t))]:[]));},
    effort:function(){show("effort","Bình không thay đổi. Với các model hiện tại, đổi effort không bắt Claude đọc lại cả cuộc chat như khi đổi model.");play(light());},
    rewind:function(){var t=stack.length?stack[stack.length-1].t:0,up=stack.filter(function(a){return a.t===t&&t;}),v=up.reduce(function(a,b){return a+b.v;},0);
      if(!up.length){show("rewind",stack.length?"Chỉ còn bản tóm tắt, không có tin nào để quay lại.":"Bình đang trống, không có tin nào để quay lại.");return play(light());}
      show("rewind","Lượt chat trên cùng được rút ra, bình vơi đi "+tk(v)+" token.");
      play([{dur:.75,ease:function(k){return k*k*(2.2*k-1.2);},step:function(k){up.forEach(function(a,i){a.off=Math.max(-.02,k)*(H+.9-top()+v*U)+i*.12*Math.max(0,k);a.g=.6;a.sc=1;});}},
        {dur:.3,ease:E.inOut,step:function(k){up.forEach(function(a){a.sc=Math.max(.001,1-k);});},done:function(){stack=stack.filter(function(a){return up.indexOf(a)<0;});meter(sum(),"Lượt sau phải đọc lại");}},wait(.1)]);},
    memory:function(){show("memory","Bình không đầy thêm. Bạn chỉ mở phần ghi nhớ ra xem hoặc sửa.");var ts;
      play([call(function(){V.glow=1;ts=[0,1,2].map(function(i){return slab(i===1?0:3,1,0,{sc:.001,h:.12,y:0,side:[0,i*.2],c:i===1?KCOL[0]:KCOL[3]});});loose=ts;V.sideY=sideSlot();sideTxt("Điều Claude ghi nhớ");}),
        {dur:.7,ease:lin,step:function(k){ts.forEach(function(a,i){a.sc=Math.max(.001,E.back(clamp(k*1.6-i*.22,0,1))*.52);});}},{dur:1.6,hold:true},
        {dur:.35,init:sideOff,step:function(k){ts.forEach(function(a){a.sc=Math.max(.001,.52*(1-k));});},done:function(){loose=[];}}]);},
    btw:function(){var L=sum(),q=slab(0,.6,0,{sc:.001,h:.1,side:[0,-.2]}),a=slab(1,1,0,{sc:.001,h:0,side:[0,-.08],c:KCOL[3]}),y1;
      show("btw","Claude vẫn đọc bình một lần để trả lời, nhưng câu hỏi ngang nằm ở bong bóng riêng rồi tan đi. Bình giữ nguyên "+tk(L)+" token.");
      play([{dur:.7,ease:E.out,init:function(){y1=sideSlot();V.sideY=y1;V.bub=0;bub.visible=true;loose=[q,a];},step:function(k){V.bub=k;q.sc=.001+.4*k;}},call(function(){sideTxt("Hỏi riêng một câu");}),scan(L+.6),
        {dur:.6,ease:E.out,step:function(k){a.sc=.4;a.h=.26*k;a.g=1-k;}},{dur:1.7,hold:true},
        {dur:.4,ease:lin,init:sideOff,step:function(k){V.bub=1+k*.5;V.pop=k;q.sc=a.sc=Math.max(.001,.4*(1-k*1.6));},done:function(){bub.visible=false;V.pop=0;loose=[];}}]);},
    plan:function(){if(!room(3))return full();var t=++turn,L=sum(),p=slab(1,2.4,t,{c:KCOL[3]}),hv;
      show("plan","Claude đọc lại "+tk(L+.6)+" token rồi trình kế hoạch. Bạn duyệt thì kế hoạch mới vào bình và việc mới bắt đầu.");
      play([drop(slab(0,.6,t)),scan(L+.6),{dur:.55,ease:E.out,init:function(){stack.push(p);hv=H+.32-(top()-p.h);p.off=hv;V.sideY=4.05;},step:function(k){p.sc=lerp(.2,1,k);p.off=hv;p.g=.5;}},
        {dur:1.7,hold:true,init:function(){sideTxt("Kế hoạch chờ bạn duyệt");},step:function(k,q){p.off=hv+Math.sin(q*3)*.04;}},{dur:.55,ease:function(k){return k*k;},init:sideOff,step:function(k){p.off=hv*(1-k);p.g=.5*(1-k);}},ripple(),wait(.3)]);},
    compact:function(){var L=sum();if(L<1){show("compact","Bình đang trống, chưa có gì để tóm tắt.");return play(light());}
      var N=L*10/22,ex=Math.abs(L-22)<.01,y0,sm;show("compact",ex?"Claude đọc lại bình một lần rồi ép thành bản tóm tắt: 22.000 token còn khoảng 10.000, đúng như ví dụ chính thức.":"Ép theo tỉ lệ của ví dụ chính thức (22.000 còn khoảng 10.000), bình này từ "+tk(L)+" xuống khoảng "+tk(N)+" token.");
      play([scan(L),{dur:.5,ease:E.inOut,init:function(){y0=top();press3.visible=true;},step:function(k){press3.position.y=lerp(H+2.6,y0+.01,k);}},wait(.08),
        {dur:.95,ease:function(t){return E.inOut(Math.min(1,t*1.02));},init:function(){stack.forEach(function(a){a.h0=a.h;a.c0=a.c;});},step:function(k){var f=lerp(1,N/L,k);stack.forEach(function(a){a.h=a.h0*f;a.g=k*.35;a.c=a.c0.clone().lerp(KCOL[3],k*.85);});press3.position.y=top()+.01;},
          done:function(){sm=slab(3,N,0,{g:1});stack=[sm];V.ripA=anim()?1:0;V.rip=1.4;}},
        {dur:.8,ease:E.inOut,step:function(k){sm.g=1-k;press3.position.y=lerp(top()+.01,H+3.2,k);meter(lerp(L,N,k),"Lượt sau phải đọc lại");},done:function(){press3.visible=false;mN.style.color="";}}]);},
    init:function(){if(!room(3))return full();var t=++turn,L=sum(),fs;show("init","Claude lướt qua các file trong thư mục rồi viết ra một file hướng dẫn. Bình thêm một lớp, đã đọc lại "+tk(L+.6)+" token.");
      play([drop(slab(0,.6,t)),call(function(){V.sideY=sideSlot();sideTxt("File trong thư mục");fs=[0,1,2,3,4].map(function(i){return slab(i%2?1:2,1,0,{sc:.001,h:.1,side:[(i%2-.5)*.34,i*.2-.3],fly:0});});loose=fs;}),
        {dur:.6,ease:lin,step:function(k){fs.forEach(function(a,i){a.sc=Math.max(.001,E.back(clamp(k*1.8-i*.18,0,1))*.36);});}},{dur:1.25,ease:lin,step:function(k){fs.forEach(function(a,i){var f=E.inOut(clamp(k*1.7-(4-i)*.17,0,1));a.fly=f;a.sc=lerp(.36,.2,f)*(f>.97?.001:1);});},done:function(){loose=[];sideOff();}},
        scan(L+.6),grow(slab(1,2.4,t,{c:KCOL[3]}),.7)]);},
    doctor:function(){if(!room(3))return full();var a=turnOf(2.4);show("doctor","Claude rà các cài đặt rồi báo thứ thừa gây tốn. Bình thêm một lớp, đã đọc lại "+tk(a.read)+" token.");
      function sw(){return {dur:.34,ease:lin,init:function(){V.beam=.8;V.rd=0;V.rdT=0;su.uScanCol.value.copy(cInk);su.uHot.value=0;},step:function(k){V.scan=lerp(0,H,k);},done:function(){V.beam=0;}};}play([sw(),sw()].concat(a.steps));},
    goal:function(){auto("goal",20,1,function(i,n){return "Lượt "+i+" của\u00a0"+n;});},
    loop:function(){auto("loop",6,2,function(i,n){return "Lần lặp "+i+" của\u00a0"+n;});},
    schedule:function(){var N=5,j,st=[call(function(){V.sideY=sideSlot(1);clk.visible=true;V.clk=0;V.min=0;sideTxt("Chờ tới giờ chạy");})];st.push({dur:.45,ease:E.back,step:function(k){V.clk=k;}});
      show("schedule","Việc chạy trên máy chủ Anthropic, không làm bình này đầy thêm. Nhưng mỗi lần chạy, vòng hạn mức lại đầy thêm một nấc.");
      function run(j){st.push({dur:.75,ease:E.inOut,step:function(k){V.min=j+k;}},{dur:.32,ease:lin,init:function(){sideTxt("Lần chạy "+(j+1)+" của "+N);ring.classList.remove("hi");void ring.offsetWidth;ring.classList.add("hi");quota+=26;drawRing();V.ripA=anim()?.9:0;V.rip=1.4;},step:function(k){V.clkP=Math.sin(k*Math.PI);meter(0,"Đã chạy","lần",j+1);}});}
      for(j=0;j<N;j++)run(j);st.push({dur:1.3,hold:true},{dur:.3,init:sideOff,step:function(k){V.clk=1-k;},done:function(){clk.visible=false;ring.classList.remove("hi");}});play(st);},
    "deep-research":function(){show("deep-research","Mỗi agent mở một bình riêng và tự đọc, rồi gửi kết quả về. Theo số liệu của Anthropic, hệ thống nhiều agent dùng khoảng 15 lần token so với trò chuyện thường.");
      play(fan(6,{x:15,big:"gấp 15",lab:"Nhiều agent, mỗi agent một bình",back:"Kết quả gom về báo cáo",dur:2.8}));},
    "code-review":function(){show("code-review","Claude chia ra soát nhiều chỗ rồi gom lỗi tìm được về đây. Mã càng dài, soát càng kỹ thì càng tốn.");
      play(fan(4,{big:"nhiều",lab:"Soát nhiều chỗ cùng lúc",back:"Gom lỗi tìm được",mt:"Lượng phải đọc",mu:"tùy độ dài mã",dur:2}));},
    design:function(){make("design","Bản thiết kế nằm ngoài bình, lưu trên claude.ai. Theo số liệu của Anthropic, một agent thường dùng khoảng 4 lần token so với trò chuyện thường.","Bản thiết kế thành hình");},
    slides:function(){make("slides","Bài trình chiếu nằm ngoài bình, lưu trên claude.ai. Theo số liệu của Anthropic, một agent thường dùng khoảng 4 lần token so với trò chuyện thường.","Từng slide thành hình");},
    insights:function(){var fits=room(2.4),M=new T.Matrix4(),q=new T.Quaternion(),ax=new T.Vector3(0,1,0),p=new T.Vector3(),sc=new T.Vector3(),cc=new T.Color(),dark=mix(cPan2,cLo,.35);buildTiles();
      show("insights","Mỗi thẻ nhỏ là một phiên làm việc cũ. Lệnh này đọc tới 200 phiên để viết báo cáo, nên hãy dùng thưa thôi.");
      function put(k,w){for(var i=0;i<200;i++){var a=tp[i],e=E.back(clamp(k*2.2-(i%50)/50*.9-(a[3]-2.15)*.18,0,1));q.setFromAxisAngle(ax,-a[2]+Math.PI/2);p.set(a[0],FLOOR+.16*e,a[1]);sc.setScalar(Math.max(.0001,e));M.compose(p,q,sc);tiles.setMatrixAt(i,M);
          var f=i/200,l=clamp((w-f)*14,0,1),pk=Math.max(0,1-Math.abs(w-f)*18);cc.copy(dark).lerp(cSky,l*.85).lerp(cInk,pk);tiles.setColorAt(i,cc);}tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;}
      play([call(function(){wide(1);tiles.visible=true;put(0,0);V.glow=1;}),{dur:1.1,ease:lin,step:function(k){put(k,0);}},
        {dur:2.4,ease:lin,step:function(k){put(1,k*1.05);meter(0,"Số phiên phải đọc","phiên",Math.round(200*k));sideTxt("Đọc tới 200 phiên cũ");},done:function(){book(CAP,{hot:1,big:"nhiều",x:7});}},
        fits?grow(slab(1,2.4,++turn,{c:KCOL[3]}),.6):wait(.1),{dur:1.6,hold:true},{dur:.7,ease:lin,init:function(){wide(0);sideOff();},step:function(k){put(1-k,1.1);},done:function(){tiles.visible=false;}}]);}};
  function make(kind,txt,lab){show(kind,txt);play(board(kind,{x:4,big:"gấp 4",lab:lab}));}
  /* /goal và /loop: tự gửi, tự đọc, tự thêm lớp, rồi dừng ở giới hạn */
  function auto(id,N,v,name){var L=sum(),n=Math.min(N,Math.floor((CAP-L+.01)/v)),loop=id==="loop",r=0,j;if(n<1)return full();for(j=0;j<n;j++)r+=L+j*v;
    show(id,(n<N?"Bình đầy sau "+n+" lượt, chưa tới giới hạn "+N+". ":loop?"Lặp "+n+" lần rồi dừng. ":"Đủ "+n+" lượt thì dừng. ")+"Thêm "+tk(n*v)+" token vào bình, nhưng đọc lại cộng dồn tới "+tk(r)+" token.");
    var st=[call(function(){V.sideY=sideSlot(loop?1:0);if(loop){clk.visible=true;V.clk=0;V.min=0;}})];if(loop)st.push({dur:.4,ease:E.back,step:function(k){V.clk=k;}});
    function one(j){var l0=L+j*v,t=++turn;if(loop)st.push({dur:.5,ease:E.inOut,step:function(k){V.min=j+k;}});
      st.push(call(function(){sideTxt(name(j+1,N));}),scan(l0,{dur:loop?.35+l0/CAP*.8:Math.max(.14,.34-j*.012),ease:lin,flat:!loop}),grow(slab(1,v,t,{c:j%2?KCOL[4]:KCOL[1]}),loop?.3:.1));}
    for(j=0;j<n;j++)one(j);
    st.push({dur:2,hold:true,init:function(){sideTxt(n<N?"Bình đầy, phải dừng":loop?"Dừng sau "+n+" lần":"Dừng ở giới hạn "+N+"\u00a0lượt");V.ripA=anim()?1:0;V.rip=1.4;if(n<N)hint(true);}},
      {dur:.3,init:sideOff,step:function(k){V.clk=1-k;},done:function(){clk.visible=false;}});play(st);}

  /* chỗ đứng cho vật ở bên cạnh bình: luôn ở góc dưới, nhãn mực nước tự nhích lên trên (xem over) */
  function sideSlot(big){return big?.55:.5;}

  /* =============== vẽ mỗi khung =============== */
  var rt=new T.Vector3(),hsc=new T.Vector3();
  function sync(dt){dt=dt||0;var y=-V.sink,n=0,i,a,az=s.angle.az;rt.set(Math.cos(az),0,-Math.sin(az));
    function put(a,x,yy,z){if(n>=MAXS||a.sc<.002||a.h<.0015)return;var gap=a.sc>.9?Math.min(.018,a.h*.25):.006;aPos.setXYZW(n,x,yy,z,a.h-gap);aA.setXYZW(n,a.sc>.995?1:Math.min(a.sc,a.sc>.9?a.sc:.89),a.seed,a.k,a.g||0);aCol.setXYZ(n,a.c.r,a.c.g,a.c.b);n++;}
    for(i=0;i<stack.length;i++){a=stack[i];put(a,a.x,y+a.off,a.z);y+=a.off>.4||a.h<0?0:a.h;}
    var sx=V.sideX;
    for(i=0;i<loose.length;i++){a=loose[i];if(a.side){var f=a.fly||0,px=rt.x*(sx+a.side[0]),pz=rt.z*(sx+a.side[0]),py=V.sideY+a.side[1]+(a.fly==null?0:0),tp2=H+.6;put(a,px*(1-f),lerp(py,tp2,Math.sin(f*Math.PI/2)),pz*(1-f));}else put(a,a.x,a.y,a.z);}
    im.count=n;aPos.needsUpdate=aA.needsUpdate=aCol.needsUpdate=true;
    var q=1-Math.exp(-5*dt);V.rd+=(V.rdT-V.rd)*(1-Math.exp(-2.4*dt));V.fx+=(V.fxT-V.fx)*q;
    V.beamS=V.beamS==null?0:V.beamS+(V.beam-V.beamS)*(dt?1-Math.exp(-16*dt):1);
    su.uScan.value=V.scan;su.uBeam.value=V.beamS;su.uRead.value=V.rd;su.uCold.value=V.cold;beam.position.y=V.scan;beam.visible=V.beamS>.01;
    if(V.ripA>0){V.rip+=dt*3.4;V.ripA=Math.max(0,V.ripA-dt*1.1);}V.glow=Math.max(0,V.glow-dt*1.3);
    fu.uRip.value=V.rip;fu.uRipA.value=V.ripA;fu.uOrb.value=V.orb;
    var ht=heat(top()/U);
    hc(Math.max(ht,V.warm||0),ledM.color).multiplyScalar(.85+V.glow*.9+(V.led||0)*.8);
    pu.uT.value+=dt;
    if(bub.visible){var b=V.bub||0;bub.position.set(rt.x*lerp(.4,sx,Math.min(1,b)),lerp(top()+.3,V.sideY,Math.min(1,b)),rt.z*lerp(.4,sx,Math.min(1,b)));bub.scale.setScalar(Math.max(.001,b)*(1-(V.pop||0)*.0));bub.visible=b>0&&(V.pop||0)<.96;}
    if(clk.visible){clk.position.set(rt.x*sx,V.sideY+.1,rt.z*sx);clk.quaternion.copy(cam.quaternion);clk.scale.setScalar(Math.max(.001,V.clk||0)*(1+(V.clkP||0)*.1));hand.rotation.z=-(V.min||0)*Math.PI*2;hourH.rotation.z=-(1+(V.min||0)/12)*Math.PI*2-.9;}}
  s.frame(function(dt,t){s.spin=.045*Math.cos(t*.42);tick(dt);sync(dt);});
  function redraw(){if(!s.on){sync(0);s.draw();}}

  /* nhãn HTML bám theo hình */
  var v3=new T.Vector3(),lastK="";
  function px(x,y,z){v3.set(x,y,z).project(cam);return [(v3.x+1)/2*s.size.w,(1-v3.y)/2*s.size.h];}
  function sil(y,sg){var az=s.angle.az,c=Math.cos(az),q=-Math.sin(az),bx=(A-R)*Math.sign(c||1),bz=(B-R)*Math.sign(q||1),r=R+WALL;return px(sg*(bx+c*r),y,sg*(bz+q*r));}
  s.after=function(){var w=s.size.w,h=s.size.h;if(!w)return;cam.setViewOffset(w,h,(.5-V.fx)*w,mode==="s"?-h*.012:-h*.012,w,h);cam.updateMatrixWorld();over(w,h);};
  function over(w,h){var y=Math.max(0,top()-V.sink),i,small=mode==="s";
    grads.forEach(function(g){var p=sil(g.v*U,-1);g.e.style.transform="translate("+(p[0]-8).toFixed(1)+"px,"+p[1].toFixed(1)+"px) translate(-100%,-50%)";});
    var mb=meterEl.offsetTop+meterEl.offsetHeight+16,x0=w-(small||w<430?112:158);
    if(lv.on){var p=sil(y,1),n=tk(y/U);if(lvN.textContent!==n)lvN.textContent=n;var ly=Math.max(p[1],mb+18);if(clk.visible||bub.visible||(loose.length&&loose[0].side))ly=Math.min(ly,px(0,V.sideY+.95,0)[1]-20);join(lv,p,x0,ly);}
    var last=mb+4;ctx.map(function(c){return c;}).filter(function(c){return c.on&&c.a;}).map(function(c){var b=0;for(i=0;i<stack.length&&stack[i]!==c.a;i++)b+=stack[i].h;c.y=b+c.a.h/2;return c;}).sort(function(a,b){return b.y-a.y;}).forEach(function(c){var p=sil(c.y,1),yy=Math.max(p[1],last+22);last=yy+(small?44:46);join(c,p,x0,yy);});
    if(side.classList.contains("on")){var az=s.angle.az;
      if(root.classList.contains("wide")){if(side._m){side._m=0;side.style.maxWidth="";}side.style.transform="translate("+meterEl.offsetLeft+"px,"+(mb-4)+"px)";}
      else{var q=px(Math.cos(az)*V.sideX,V.sideY-(clk.visible?1.02:bub.visible?1.0:.55),-Math.sin(az)*V.sideX),sr=sil(1,1)[0],ex=sr+(sr-sil(1,-1)[0])*.15+4,mw=Math.min(160,Math.floor((w-ex-2)/8)*8),hw,mn;if(mw!==side._m){side._m=mw;side.style.maxWidth=mw+"px";}hw=side.offsetWidth/2;mn=ex+hw;
        side.style.transform="translate("+Math.max(mn,Math.min(q[0],w-hw-2)).toFixed(1)+"px,"+Math.min(q[1],h-30-(side.offsetHeight-20)).toFixed(1)+"px) translate(-50%,0)";}}}
  function join(t,p,x,y){t.p.setAttribute("d","M"+(p[0]+5).toFixed(1)+" "+p[1].toFixed(1)+"L"+(x-22).toFixed(1)+" "+y.toFixed(1)+"H"+(x-7));t.d.setAttribute("cx",(p[0]+2).toFixed(1));t.d.setAttribute("cy",p[1].toFixed(1));t.l.style.transform="translate("+x+"px,"+y.toFixed(1)+"px) translate(0,-50%)";}

  /* dựng sẵn và biên dịch trước ở nền mọi vật hiện muộn, để lần bấm đầu tiên không khựng */
  function warm(){buildTiles();cards("design");cards("slides");if(!pipe){buildPipes([0],2.5);pipe.visible=false;}if(s.renderer.compileAsync)s.renderer.compileAsync(scene,cam).catch(function(){});}
  (window.requestIdleCallback||function(f){setTimeout(f,500);})(warm,{timeout:1500});

  /* dây nối từ bàn phím tới chân bình: bấm phím thì tín hiệu chạy sang */
  function wire(){if(mode!=="l"){cable.style.display="none";return;}cable.style.display="";var r=root.getBoundingClientRect(),k=kb.getBoundingClientRect(),g=host.getBoundingClientRect();
    var x0=k.right-r.left-2,y0=k.bottom-r.top-58,x1=g.left-r.left+g.width*fx0()-g.width*.225,y1=g.top-r.top+g.height*.905,d="M"+x0+" "+y0+"C"+(x0+46)+" "+y0+" "+(x1-60)+" "+y1+" "+x1+" "+y1;[cb0,cb1,cb2].forEach(function(p){p.setAttribute("d",d);});}
  function pulse(n){var g=GROUPS.findIndex(function(a){return a.k.indexOf(n)>=0;});cb2.style.stroke=g===2?"var(--sun)":g===1?"var(--sky)":"var(--ink)";cb2.classList.remove("run");if(anim()){void cb2.getBoundingClientRect();cb2.classList.add("run");}}

  function fitKeys(){GROUPS.forEach(function(g){g.k.forEach(function(n){keys[n].style.setProperty("--n",Math.ceil(keys[n].querySelector(".sl-leg").offsetWidth+(mode==="s"?14:18)));});});}
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitKeys);
  function resize(w){W=w;var m=w>=1090?"l":w>=600?"m":"s";if(m!==mode){mode=m;root.classList.remove("w-l","w-m","w-s");root.classList.add("w-"+m);V.fxT=V.fx=fx0();V.sideX=m==="s"?2.5:2.75;}
    fitKeys();slots=Math.max(12,Math.floor(((bars.clientWidth||300)+4)/(m==="s"?11:14)));drawBars();requestAnimationFrame(function(){wire();redraw();});}

  base();show("_intro","Bấm một phím lệnh hoặc gửi một tin nhắn, rồi nhìn cái bình.");lv.show(true);next();resize(root.clientWidth||1100);drawRing();sync(0);
  /* lần đầu hiện ra: một làn sóng chạy qua các phím, báo rằng phím này bấm được */
  var waved=false;
  function wave(){if(waved)return;waved=true;GROUPS.forEach(function(g,r){g.k.forEach(function(n,c){setTimeout(function(){if(curKey)return;keys[n].classList.add("dn");setTimeout(function(){keys[n].classList.remove("dn");},150);},700+c*55+r*120);});});}
  var m={start:function(){s.on=true;s.start();wave();},stop:function(){s.on=false;s.stop();},still:function(){s.on=false;flush(true);V.fx=V.fxT;V.beam=0;V.beamS=0;V.rd=V.rdT=0;V.ripA=0;V.glow=0;sync(0);s.draw();},resize:resize};
  return m;});
})();
