/* ===== ORCHESTRATOR: hai vai chuyền nhau MỘT tập hồ sơ, trong MỘT khung chat =====
   Kiến trúc sư ngồi trái, thợ ngồi phải, cùng một bàn dài. Vệt đèn đi theo hồ sơ: đèn ở đâu thì người đó đang làm.
   Mỗi "nhịp" (BEAT) có hàm pose(u) trả về trạng thái ĐÍCH ở giây thứ u; mọi vật trượt mềm về đích.
   Nhờ vậy bấm nhảy tới nhịp nào cũng được, còn bản tĩnh chỉ là nhảy thẳng tới đích. */
CN.module("relay",function(root){
"use strict";
var T=window.THREE,el=CN.el,sv=CN.svg,clamp=CN.clamp,lerp=CN.lerp,PI=Math.PI;
var col=function(n){return CN.css(root,n);},up=function(u,a,d){return clamp((u-a)/(d||.001),0,1);};

/* ---------- lời ---------- */
var STEPS=["Đọc","Lập kế hoạch","Làm và kiểm tra","Vướng thì trả về","Xem lại, trả lời"];
/* call: nhãn ghim trên hình [chữ, chỗ ghim, đỏ?]; key: giây dùng cho bản tĩnh; ai: dòng trạng thái trong khung chat */
var B={
 /* việc nhiều bước */
 r1:{s:0,d:7,key:3,n:1,t:"Đọc trước, chưa sửa gì",p:"Kiến trúc sư mở các file liên quan ra xem. Lúc này nó chỉ được đọc, không đụng vào chữ nào.",ai:"Đang đọc ba báo cáo",
   pose:function(u){return {docs:"read",prog:(u-.7)/1.7,call:["Chỉ đọc, không sửa","docs"]};}},
 r2:{s:1,d:7.5,key:7,n:1,t:"Viết kế hoạch vào hồ sơ",p:"Kế hoạch ghi từng việc cho thợ, và ghi sẵn khi nào thì phải quay lại hỏi.",ai:"Đang lập kế hoạch",
   pose:function(u){return {docs:"rest",open:u>.3,wr:up(u,1,3.2),pen:u>.8&&u<4.4,tab:up(u,4.3,.7),call:u>4.5?["Khi nào phải quay lại hỏi","tab",1]:null};}},
 r3:{s:2,d:10,key:9.6,n:1,t:"Thợ làm theo kế hoạch",p:"Thợ tìm, sửa file, rồi tự kiểm tra xem kết quả có khớp với kế hoạch không.",ai:"Đang gộp báo cáo và kiểm tra",
   pose:function(u){return {p:1,open:1,wr:1,tab:1,docs:u<2.3?"rest":u<6.8?"work":"gone",prog:(u-3.2)/1.1,busy:u>3&&u<7.1,tk:clamp(Math.floor((u-3.4)/1.1),0,3),out:u>6.6,badge:u>7.9?"ok":null,call:u>7.9?["Thợ tự kiểm tra","out"]:null};}},
 r4:{s:3,d:10.6,key:7.9,n:1,t:"Vướng thì trả hồ sơ về",p:"Trả về khi gặp một trong ba chuyện:",why:["Kiểm tra hỏng hai lần","Gặp điều bất ngờ","Có điểm thiết kế chưa chốt"],ai:"Đang sửa lại kế hoạch",
   pose:function(u){return {p:u<1.7||u>8.1?1:0,open:1,wr:1,tab:1,hot:u<4.9,tk:1,docs:"gone",out:1,badge:u<4.9?"warn":null,rev:up(u,5.2,2),pen:u>4.9&&u<7.4,call:u<2.8?["Vướng, trả hồ sơ","out",1]:u>5.4&&u<8.4?["Kế hoạch được sửa","plan"]:null};}},
 r5:{s:4,d:10.8,key:10.4,n:1,t:"Xem lại rồi trả lời bạn",p:"Việc dài, hoặc khi bạn nhắn xen vào giữa chừng, thì thợ mang tiến độ về. Kiến trúc sư xem rồi cho làm tiếp, sửa kế hoạch hoặc chốt lại.",ai:"Đang xem lại lần cuối",
   pose:function(u){return {p:u<3.2?1:0,open:1,wr:1,tab:1,rev:1,tk:clamp(Math.floor(u/.7)+1,1,4),busy:u>.3&&u<2.3,docs:"gone",out:1,at:u<3.4?"W":u<8?"A":"up",badge:u>2.4?"ok":null,reply:u>8.3,call:u>5&&u<7.9?["Xem lại tiến độ","out"]:null};}},
 /* thợ sai hai lần */
 f1:{s:2,d:7.4,key:3,fast:1,t:"Sai lần thứ nhất: thợ tự sửa",p:"Thợ kiểm tra, thấy tổng giờ dạy không khớp. Nó tự sửa rồi kiểm tra lại, hồ sơ chưa đi đâu cả.",ai:"Đang kiểm tra kết quả",
   pose:function(u){return {p:1,open:1,wr:1,tab:1,tk:u<4?3:2,docs:"gone",out:1,badge:u>1.6&&u<4?"bad":null,shake:u>1.6&&u<2.1,busy:u>4&&u<7,call:u>1.6&&u<4.2?["Lần 1: tổng không khớp","out",1]:u>=4.2?["Thợ tự sửa","out"]:null};}},
 f2:{s:2,d:4.8,key:3,t:"Sai lần thứ hai: dừng lại",p:"Sửa rồi mà tổng vẫn không khớp. Kế hoạch đã dặn trước: tới đây thì phải trả hồ sơ, không làm cố nữa.",ai:"Đang kiểm tra lại",
   pose:function(u){return {p:1,open:u<3.4,wr:1,tab:1,hot:u>1.6,tk:2,docs:"gone",out:1,badge:u>.7?"bad":null,shake:u>.7&&u<1.2,call:u>.7?["Lần 2: vẫn không khớp","out",1]:null};}},
 f3:{s:3,d:8.4,key:7.8,t:"Hồ sơ quay về, kế hoạch được sửa",p:"Kiến trúc sư đọc lại và thấy: khoa A tính theo tiết, khoa B tính theo giờ. Nó ghi thêm bước đổi về cùng một đơn vị.",ai:"Đang sửa lại kế hoạch",
   pose:function(u){return {p:0,open:1,wr:1,tab:1,hot:u<4,tk:1,docs:"gone",out:1,badge:u<4?"bad":null,rev:up(u,4.2,2.2),pen:u>3.9&&u<6.6,call:u>4.4?["Thêm một bước","plan"]:null};}},
 f4:{s:2,d:8.6,key:8.2,t:"Đi tiếp theo kế hoạch mới",p:"Thợ nhận lại hồ sơ và làm theo bản đã sửa. Lần này tổng đã khớp.",ai:"Đang làm lại phần cộng giờ",
   pose:function(u){return {p:1,open:1,wr:1,tab:1,rev:1,tk:clamp(Math.floor((u-1.9)/1),1,4),docs:"gone",out:1,busy:u>2.7&&u<6,badge:u>6.2?"ok":null,call:u>6.2?["Lần này đã khớp","out"]:null};}},
 f5:{s:4,d:8,key:7.6,t:"Bạn nhận một câu trả lời",p:"Hồ sơ chạy qua chạy lại ở bên trong. Phía bạn vẫn là một lượt nhắn và một câu trả lời.",ai:"Đang xem lại lần cuối",
   pose:function(u){return {p:0,open:1,wr:1,tab:1,rev:1,tk:4,docs:"gone",out:1,at:u<4.9?"A":"up",badge:"ok",reply:u>5.2};}},
 /* chỉ hỏi một câu */
 q1:{s:0,d:4.6,key:3,q:1,t:"Kiến trúc sư đọc câu hỏi",p:"Chỉ là một câu hỏi, không có file nào phải sửa. Vậy thì không cần giao việc cho thợ.",ai:"Đang đọc báo cáo",
   pose:function(u){return {docs:"one",prog:(u-.6)/2.2,call:["Chỉ đọc, không sửa","docs"]};}},
 q2:{s:4,d:6,key:4,q:1,t:"Trả lời luôn, không giao thợ",p:"Hỏi đáp hoặc nhờ xem giúp thì kiến trúc sư trả lời thẳng. Hồ sơ không rời khỏi chỗ.",ai:"Đang trả lời",
   pose:function(u){return {docs:"one",prog:9,reply:u>.9,idle:1,call:u>.9?["Thợ không phải làm gì","rest"]:null};}}};
Object.keys(B).forEach(function(k){B[k].id=k;});
var RUNS=[
 {name:"Việc nhiều bước",list:[B.r1,B.r2,B.r3,B.r4,B.r5],loop:1,still:0},
 {name:"Cho thợ làm sai hai lần",list:[B.f1,B.f2,B.f3,B.f4,B.f5],done:[0,1],still:2},
 {name:"Chỉ hỏi một câu",list:[B.q1,B.q2],skip:[1,2,3],still:1}];
var ASK=["Gộp ba báo cáo này thành một bản nháp và cộng tổng giờ dạy.","Báo cáo này có mấy phần chính?"];
var ANS=["Đã gộp xong bản nháp, tổng giờ dạy của ba khoa đã khớp.","Có bốn phần: đội ngũ, giờ dạy, nghiên cứu và kinh phí."];

/* ---------- khung trang ---------- */
var run=0,at=0,u=0,auto=CN.moving,held=false,ended=false;
var segB=RUNS.map(function(r,i){return el("button",{type:"button","aria-pressed":String(!i),text:r.name,onclick:function(){pick(i);}});});
/* các đoạn lời xếp chồng một ô: đổi nhịp thì hình bên dưới không nhảy */
var says=Object.keys(B).map(function(k){var b=B[k],n=el("div",{"class":b.why?"rl-w":null},el("p",{"class":"rl-t"},b.n?el("span",{"class":"rl-n",text:b.s+1}):null,el("span",{text:b.t})),
  el("p",{"class":"rl-p",text:b.p}),b.why?el("ul",{"class":"rl-why"},b.why.map(function(w){return el("li",{text:w});})):null);b.say=n;return n;});
var me=ASK.map(function(x){return el("p",{text:x});}),ansT=ANS.map(function(x){return el("p",{"class":"rl-ans",text:x});}),
  stT=el("p",{"class":"rl-st"},el("span"),el("i",{"aria-hidden":"true"},el("b"),el("b"),el("b")));
var host=el("div",{"class":"rl-host"}),lay=el("div",{"class":"rl-lay","aria-hidden":"true"});
function plate(a,m,s){var n=el("div",{"class":"rl-pl"},el("b",{text:a}),el("span",null,el("em",{text:"Gemini "}),m+", mức "+s));lay.append(n);return n;}
var plA=plate("Kiến trúc sư","Neon","High"),plW=plate("Thợ","Helium","High"),tag=el("span",{"class":"rl-tag"});lay.append(tag);
var ai=el("div",{"class":"rl-ai"},el("span",{"class":"rl-av","aria-hidden":"true"},sv("svg",{viewBox:"0 0 24 24"},sv("path",{d:"M4 19C8.5 18 8.5 5 12 5s3.5 13 8 14",fill:"none",stroke:"currentColor","stroke-width":3,"stroke-linecap":"round"}))),
  el("div",{"class":"rl-msg"},el("b",{text:"Antigravity"}),el("div",{"class":"rl-stack"},stT,ansT)));
var win=el("div",{"class":"rl-win"},el("div",{"class":"rl-me rl-stack"},me),el("div",{"class":"rl-stage"},host,lay),ai);
var tabs=STEPS.map(function(s,i){var f=el("i"),sk=el("span",{"class":"sr"}),b=el("button",{type:"button",onclick:function(){toStep(i);}},el("span",{"class":"rl-bar","aria-hidden":"true"},f),el("span",{"class":"rl-k",text:i+1}),el("span",{"class":"rl-nm",text:s}),sk);b.f=f;b.sk=sk;return b;});
var back=el("button",{type:"button","class":"btn",text:"Lùi",onclick:function(){hop(-1);}}),
  next=el("button",{type:"button","class":"btn go",text:"Tiếp",onclick:function(){hop(1);}}),
  play=el("button",{type:"button","class":"btn rl-play",onclick:function(){if(ended){at=0;enter(true);auto=true;}else{held=auto;auto=!auto;}label();}});
var live=el("p",{"class":"sr","aria-live":"polite"});
var ROWS=[["1. Đọc","Kiến trúc sư (Gemini Neon, High)","Đọc các file liên quan. Chỉ đọc, không sửa.","Hồ sơ còn trống"],
  ["2. Lập kế hoạch","Kiến trúc sư","Ghi từng việc cho thợ, ghi sẵn khi nào phải quay lại hỏi. Nếu bạn chỉ hỏi một câu thì trả lời luôn, không giao thợ.","Kế hoạch vào hồ sơ, giao cho thợ"],
  ["3. Làm và kiểm tra","Thợ (Gemini Helium, High)","Tìm, sửa file, rồi tự kiểm tra kết quả theo kế hoạch.","Hồ sơ ở chỗ thợ"],
  ["4. Vướng thì trả về","Thợ trả, kiến trúc sư sửa","Trả hồ sơ khi: kiểm tra hỏng hai lần, gặp điều bất ngờ, hoặc có điểm thiết kế chưa chốt. Kế hoạch được sửa rồi thợ làm tiếp.","Hồ sơ quay về, rồi lại đi"],
  ["5. Xem lại, trả lời","Kiến trúc sư","Việc dài hoặc bạn nhắn xen vào thì xem lại tiến độ: cho làm tiếp, sửa kế hoạch hoặc chốt lại. Bạn nhận một câu trả lời.","Hồ sơ khép lại"]];
root.append(el("div",{"class":"seg rl-seg",role:"group","aria-label":"Chọn tình huống để xem"},segB),el("div",{"class":"rl-say rl-stack"},says),win,
  el("div",{"class":"rl-ctl"},el("div",{"class":"rl-rail",role:"group","aria-label":"Năm bước"},tabs),el("div",{"class":"rl-btns"},back,next,play)),
  el("p",{"class":"note",text:"Nếu bạn cài cả hai vai cùng một model và cùng một mức thì không có bàn giao, model đó tự làm từ đầu tới cuối. Cuộc chat và ba báo cáo trong hình là ví dụ."}),
  el("table",{"class":"t inonly"},el("thead",null,el("tr",null,["Bước","Ai làm","Làm gì","Hồ sơ ở đâu"].map(function(h){return el("th",{scope:"col",text:h});}))),
    el("tbody",null,ROWS.map(function(r){return el("tr",null,r.map(function(c,i){return el(i?"td":"th",{scope:i?null:"row",text:c});}));}))),live);

/* ---------- sân khấu 3D ---------- */
/* LX: chỗ ngồi, FX: chỗ đặt hồ sơ, DX: tâm dãy tài liệu khi đọc / khi làm, DG: khoảng cách, DK: cỡ tài liệu, FK: cỡ hồ sơ, WV,HV: bề rộng, bề cao cần thấy */
var L,mode="";
function measure(w){mode=w<560?"s":w<900?"m":"l";root.classList.toggle("rl-nar",mode!=="l");root.classList.toggle("rl-s",mode==="s");
  L={l:{LX:4.3,FX:3.95,DR:-1.35,DW:1.35,DG:1.02,DK:1,FK:1,OX:1.2,WV:12.5,HV:5.15},m:{LX:2.9,FX:2.62,DR:-.35,DW:.35,DG:.86,DK:.84,FK:.86,OX:.4,WV:8.9,HV:5.15},s:{LX:1.72,FX:1.46,DR:.08,DW:-.12,DG:.66,DK:.6,FK:.62,OX:0,WV:5.3,HV:4.6}}[mode];}
measure(root.clientWidth);
var FOV=24,EL=.31,TG=[0,.78,0];
function dist(){var w=host.clientWidth||1000,h=host.clientHeight||400;return Math.max(L.HV,L.WV/(w/h))/(2*Math.tan(FOV*PI/360));}
var s=CN.scene3d(host,{fov:FOV,aspect:.01,az:0,el:EL,dist:dist(),target:TG,minEl:.12,maxEl:.75,shadows:true,env:.32,exposure:1.05,
  label:"Hai nhân vật ngồi hai đầu một bàn dài, chuyền nhau một tập hồ sơ. Bên trái là kiến trúc sư, bên phải là thợ"});
var sc=s.scene,C=function(c){return new T.Color(c);},W=C("#ffffff");
var cSky=C(col("--sky")),cLo=C(col("--sky-lo")),cSun=C(col("--sun")),cLine=C(col("--line")),cP2=C(col("--panel-2")),cBg=C(col("--bg")),cSkin=C(col("--sun-ink")).lerp(W,.62);
function std(c,r,o){return new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:r==null?.4:r,clearcoat:.45,clearcoatRoughness:.3},o));}
function add(p,g,m,x,y,z,ns){var q=new T.Mesh(g,m);q.position.set(x||0,y||0,z||0);q.castShadow=!ns;q.receiveShadow=!ns;p.add(q);return q;}
function basic(o){return new T.MeshBasicMaterial(Object.assign({transparent:true,depthWrite:false,toneMapped:false},o));}
sc.add(new T.HemisphereLight("#cfe4ff",cP2,.95));
var rim=new T.DirectionalLight(cSky,1.5);rim.position.set(0,4,-6);sc.add(rim);
var front=new T.DirectionalLight("#fff4ec",1);front.position.set(2,5,9);sc.add(front);
/* đèn rọi đi theo hồ sơ */
var spot=new T.SpotLight("#fff6ee",3.5,0,.32,.75,0);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.radius=5;spot.shadow.bias=-.0006;spot.shadow.normalBias=.02;spot.shadow.camera.near=2;spot.shadow.camera.far=14;sc.add(spot,spot.target);
var glowT=(function(){var c=document.createElement("canvas");c.width=c.height=128;var g=c.getContext("2d"),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(.4,"rgba(255,255,255,.42)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);})();
var beam=new T.Mesh(new T.CylinderGeometry(.16,1.95,3.7,64,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:cSky.clone()},k:{value:.34}},
  vertexShader:"varying float h;varying vec3 n,v;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
  fragmentShader:"uniform vec3 c;uniform float k;varying float h;varying vec3 n,v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(c,k*e*smoothstep(0.,.25,h)*(1.-.35*h));}"}));sc.add(beam);

/* bàn: mặt bàn, mặt trước để gắn hai biển tên, vạch sáng chạy theo chiều hồ sơ đi */
var desk=new T.Group();sc.add(desk);
var mTop=std(cP2.clone().lerp(cLo,.42),.72,{clearcoat:.12,clearcoatRoughness:.6,envMapIntensity:.6}),mFace=std(cP2.clone().lerp(cBg,.25),.5),mEdge=new T.MeshBasicMaterial({color:cSky}),ND=30,dash=new T.InstancedMesh(new T.RoundedBoxGeometry(.13,.012,.05,2,.006),new T.MeshBasicMaterial({color:"#fff"}),ND),M4=new T.Matrix4(),tc=C("#fff");sc.add(dash);
function buildDesk(){desk.children.slice().forEach(function(m){m.geometry.dispose();desk.remove(m);});var w=2*L.LX+(mode==="s"?1.45:2.9);
  add(desk,new T.RoundedBoxGeometry(w,.14,2.5,5,.065),mTop,0,-.07,0);
  add(desk,new T.RoundedBoxGeometry(w-.1,.74,.16,4,.05),mFace,0,-.5,1.08);
  add(desk,new T.RoundedBoxGeometry(w-.02,.022,.02,2,.008),mEdge,0,-.07,1.252,true);
  [-1,1].forEach(function(k){add(desk,new T.RoundedBoxGeometry(.2,1.1,2.1,4,.06),mFace,k*(w/2-.3),-.66,0);});}
var pool=add(sc,new T.PlaneGeometry(1,1),basic({map:glowT,color:cLo,opacity:.55,blending:T.AdditiveBlending}),0,-1.24,.2,true);pool.rotation.x=-PI/2;

/* ---------- hai nhân vật ---------- */
var UP=new T.Vector3(0,1,0),v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),v4=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion();
var mSkin=std(cSkin,.5),mDark=std(C("#17234f"),.25,{clearcoat:1}),mWhite=std(C("#eaf3fc"),.42),mRed=std(cSun,.35,{emissive:cSun,emissiveIntensity:.18}),mBlueD=std(cLo.clone().lerp(C("#243060"),.25),.5),mSkyB=std(cSky.clone().lerp(cLo,.3),.45),mOver=std(C("#243060").lerp(cLo,.35),.55),mHair=std(C("#22305f"),.38),mWood=std(cSkin.clone().lerp(cLine,.45),.6),mSteel=std(C("#b9cbe6"),.25,{metalness:.55});
var BODY=[[0,-1],[.6,-1],[.69,-.7],[.7,-.3],[.66,.15],[.57,.52],[.43,.8],[.26,.95],[.15,1],[.15,1.12],[0,1.12]];
function lathe(p){return new T.LatheGeometry(new T.CatmullRomCurve3(p.map(function(a){return new T.Vector3(a[0],a[1],0);}),false,"catmullrom",.35).getPoints(48).map(function(a){return new T.Vector2(Math.max(0,a.x),a.y);}),56);}
function person(mBody,mArm,mHand){var g=new T.Group(),torso=new T.Group(),h=new T.Group();sc.add(g);g.add(torso);torso.add(h);h.position.set(0,1.52,.02);
  add(torso,lathe(BODY),mBody);add(torso,new T.CylinderGeometry(.15,.17,.3,24),mSkin,0,1.08,0);
  var sk=add(h,new T.SphereGeometry(.5,48,36),mSkin);sk.scale.set(1,.98,.96);
  [-1,1].forEach(function(k){add(h,new T.SphereGeometry(.09,20,16),mSkin,k*.495,-.04,.02);});
  var eyes=[-1,1].map(function(k){var e=add(h,new T.SphereGeometry(.052,20,16),mDark,k*.175,-.03,.462,true);return e;});
  var sm=add(h,new T.TorusGeometry(.1,.016,8,20,PI*.72),mDark,0,-.15,.452,true);sm.rotation.set(-.22,0,PI+PI*.14);
  var arms=[-1,1].map(function(k){var a={k:k,s:new T.Vector3(k*.52,.62,.1),h:new T.Vector3(k*.8,.1,.9),t:new T.Vector3(k*.8,.1,.9)};
    a.u=add(g,new T.CylinderGeometry(.115,.145,1,18),mArm);a.f=add(g,new T.CylinderGeometry(.095,.115,1,18),mArm);a.e=add(g,new T.SphereGeometry(.118,18,14),mArm);a.o=add(g,new T.SphereGeometry(.15,18,14),mArm);
    a.p=add(g,new T.SphereGeometry(.128,22,18),mHand);return a;});
  return {g:g,torso:torso,h:h,eyes:eyes,arms:arms,yaw:0,pit:0,ty:0,tp:0,look:new T.Vector3(),awake:1};}
function seg(m,a,b){v3.subVectors(b,a);var d=v3.length();m.position.addVectors(a,b).multiplyScalar(.5);m.scale.y=d;m.quaternion.setFromUnitVectors(UP,v3.divideScalar(d||1));}
function arm(a){var LN=.8,S=a.s,H=v1.copy(a.h);v2.subVectors(H,S);var d=v2.length(),mx=LN*2-.02;if(d>mx){H.copy(S).addScaledVector(v2,mx/d);d=mx;}v2.normalize();
  v4.set(a.k*.8,-.75,-.15);v4.addScaledVector(v2,-v4.dot(v2)).normalize();var e=a.e.position.copy(S).addScaledVector(v2,d/2).addScaledVector(v4,Math.sqrt(Math.max(0,LN*LN-d*d/4)));
  a.o.position.copy(S);a.p.position.copy(H);seg(a.u,e,S);seg(a.f,H,e);}
var A=person(mWhite,mWhite,mSkin),K=person(mSkyB,mSkyB,mWhite);
/* kiến trúc sư: tóc bạc, kính tròn, cổ áo trắng, bút chì cài tai */
(function(){var h=A.h,c=add(h,new T.SphereGeometry(.535,48,24,0,PI*2,0,PI*.5),mHair,0,.03,-.035);c.rotation.x=-.66;add(h,new T.SphereGeometry(.2,28,20),mHair,0,.5,-.3);
  [-1,1].forEach(function(k){add(h,new T.TorusGeometry(.148,.024,12,40),mDark,k*.18,-.03,.485,true);add(h,new T.CircleGeometry(.14,32),basic({color:cSky,opacity:.22}),k*.18,-.03,.487,true);
    var t=add(h,new T.CylinderGeometry(.016,.016,.42,8),mDark,k*.4,0,.3,true);t.rotation.set(PI/2,0,k*.42);});
  var b=add(h,new T.CylinderGeometry(.018,.018,.09,8),mDark,0,-.01,.5,true);b.rotation.z=PI/2;
  var sh=new T.Shape();sh.moveTo(-.2,0);sh.lineTo(.2,0);sh.lineTo(0,-.52);var vs=add(A.torso,new T.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:false}),mBlueD,0,.87,.36,true);vs.rotation.x=-.42;
  var tie=add(A.torso,new T.ConeGeometry(.06,.34,4),mRed,0,.62,.5,true);tie.rotation.set(PI-.42,PI/4,0);})();
var pen=new T.Group();sc.add(pen);(function(){add(pen,new T.CylinderGeometry(.032,.032,.5,6),mRed,0,.36,0);add(pen,new T.ConeGeometry(.032,.11,6),mWood,0,.055,0).rotation.x=PI;add(pen,new T.CylinderGeometry(.034,.034,.05,12),mSteel,0,.62,0);})();
/* thợ: mũ bảo hộ trắng sọc xanh, yếm, găng trắng, cây búa */
(function(){var h=K.h,m=new T.Group();h.add(m);m.position.set(0,.1,-.01);m.rotation.x=-.1;
  var d=add(m,new T.SphereGeometry(.57,48,24,0,PI*2,0,PI*.5),mWhite);d.scale.y=.92;
  var br=add(m,new T.CylinderGeometry(.62,.66,.05,56),mWhite,0,.0,.06);br.scale.z=1.08;
  var r=add(m,new T.TorusGeometry(.575,.05,12,48,PI),mSkyB);r.rotation.y=PI/2;r.scale.y=.93;
  add(m,new T.TorusGeometry(.575,.022,10,64),mSkyB,0,.065,0,true).rotation.x=PI/2;
  add(K.torso,lathe([[0,-1.02],[.62,-1.02],[.715,-.7],[.728,-.3],[.7,0],[.675,.1],[.6,.1],[0,.1]]),mOver);
  var bib=add(K.torso,new T.RoundedBoxGeometry(.62,.6,.1,4,.05),mOver,0,.32,.56);bib.rotation.x=-.2;
  [-1,1].forEach(function(k){var c=new T.QuadraticBezierCurve3(new T.Vector3(k*.24,.55,.56),new T.Vector3(k*.34,.92,.42),new T.Vector3(k*.33,.86,-.1));add(K.torso,new T.TubeGeometry(c,20,.05,10),mOver);add(K.torso,new T.SphereGeometry(.045,14,10),mWhite,k*.235,.55,.6,true);});
  var pk=add(K.torso,new T.RoundedBoxGeometry(.3,.2,.05,3,.02),mSkyB,0,.27,.62,true);pk.rotation.x=-.2;})();
var ham=new T.Group();sc.add(ham);(function(){add(ham,new T.CylinderGeometry(.032,.04,.62,14),mWood,0,.12,0);add(ham,new T.RoundedBoxGeometry(.34,.15,.15,4,.04),mSteel,0,.45,0);})();

/* ---------- hồ sơ ---------- */
var FW=1.42,FD=1.8,fam='"Archivo","Archivo N","Segoe UI",sans-serif';
function tex(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return {c:c,g:c.getContext("2d"),t:t};}
function bar(g,x,y,w,h,c){if(w<=0)return;g.fillStyle=c;g.beginPath();g.roundRect(x,y,Math.max(w,h),h,h/2);g.fill();}
/* chữ in trên giấy; màn hẹp chữ sẽ quá nhỏ nên thay bằng một vạch */
function cap(g,t,x,y,px,c){if(mode==="s"){bar(g,x,y-px*.62,px*3,px*.5,c);return;}g.fillStyle=c;g.font="800 "+px+"px "+fam;g.textBaseline="alphabetic";g.fillText(t,x,y);}
var NAVY="#17234f",BLUE="#4884c0",PALE="#b9cfe8",RED="#d92a1e",ICE="#f6faff";
var F=new T.Group(),Fi=new T.Group(),lid=new T.Group();sc.add(F);F.add(Fi);
var mFold=std(cSky,.36,{clearcoat:.8}),pg=tex(480,620),cv=tex(480,620),lt=tex(480,620),mPg=new T.MeshStandardMaterial({map:pg.t,roughness:.8,emissive:"#fff",emissiveMap:pg.t,emissiveIntensity:.14}),mLt=new T.MeshStandardMaterial({map:lt.t,roughness:.8,emissive:"#fff",emissiveMap:lt.t,emissiveIntensity:.04});
function flat_(w,d){var g=new T.PlaneGeometry(w,d);g.rotateX(-PI/2);return g;}
add(Fi,new T.RoundedBoxGeometry(FW,.045,FD,3,.02),mFold,0,.022,0);
add(Fi,new T.BoxGeometry(FW-.12,.035,FD-.14),mWhite,.01,.06,0);
add(Fi,flat_(FW-.12,FD-.14),mPg,.01,.0785,0).castShadow=false;
Fi.add(lid);lid.position.set(-FW/2,.085,0);
add(lid,new T.RoundedBoxGeometry(FW,.04,FD,3,.018),mFold,FW/2,.02,0);
add(lid,flat_(FW-.02,FD-.02),new T.MeshStandardMaterial({map:cv.t,roughness:.42,transparent:true}),FW/2,.041,0).castShadow=false;
(function(){var q=add(lid,flat_(FW-.12,FD-.14),mLt,FW/2,-.002,0);q.rotation.z=PI;q.castShadow=false;})(); /* trang trong của bìa, úp xuống khi khép */
var tabsM=[0,1,2].map(function(i){var m=add(Fi,new T.RoundedBoxGeometry(.3,.03,.26,3,.012),mRed.clone(),FW/2-.05,.062,-.56+i*.36);return m;});
var halo=add(sc,new T.PlaneGeometry(1,1),basic({map:glowT,color:cSky,opacity:.4,blending:T.AdditiveBlending}),0,.012,0,true);halo.rotation.x=-PI/2;
var PY=[176,284,392,500],PWD=[300,250,318,214];
function drawPage(w,tk,rv,tb){var g=pg.g;g.fillStyle=ICE;g.fillRect(0,0,480,620);if(w>0){g.save();g.beginPath();g.rect(0,0,60+420*up(w,0,.16),130);g.clip();cap(g,"KẾ HOẠCH",40,98,70,NAVY);g.restore();}
  bar(g,40,120,400*up(w,.08,.12),7,BLUE);
  PY.forEach(function(y,i){var k=up(w,.2+i*.2,.2);if(k<=0)return;var r1=i===1?up(rv,0,.4):0,done=tk>i;
    g.lineWidth=7;g.strokeStyle=done?BLUE:NAVY;g.beginPath();g.roundRect(40,y-8,50,50,10);if(done){g.fillStyle=BLUE;g.fill();}g.stroke();
    if(done){g.strokeStyle="#fff";g.lineWidth=9;g.lineCap=g.lineJoin="round";g.beginPath();g.moveTo(52,y+18);g.lineTo(62,y+29);g.lineTo(80,y+5);g.stroke();}
    bar(g,116,y+6,PWD[i]*k,24,i===1&&r1>0?PALE:done?BLUE:NAVY);
    if(r1>0){bar(g,104,y+11,(PWD[i]+26)*r1,14,RED);bar(g,116,y+50,318*up(rv,.4,.6),26,BLUE);}});
  pg.t.needsUpdate=true;}
function drawCover(){var g=cv.g;g.clearRect(0,0,480,620);g.fillStyle=ICE;g.beginPath();g.roundRect(70,150,340,150,18);g.fill();cap(g,"HỒ SƠ",116,250,mode==="s"?80:76,NAVY);g.strokeStyle="rgba(23,35,79,.35)";g.lineWidth=5;g.strokeRect(24,24,432,572);cv.t.needsUpdate=true;
  g=lt.g;g.fillStyle="#d3e2f3";g.fillRect(0,0,480,620);[[300,0],[360,46],[220,92]].forEach(function(b){bar(g,50,80+b[1],b[0],22,"#9fbbdc");});
  /* bìa trong: ba tài liệu kẹp sẵn */
  [0,1,2].forEach(function(i){g.save();g.translate(130+i*108,420);g.rotate((i-1)*.1);g.fillStyle="#fff";g.strokeStyle=PALE;g.lineWidth=5;g.beginPath();g.roundRect(-50,-72,100,144,8);g.fill();g.stroke();bar(g,-34,-50,68,16,BLUE);[0,1,2].forEach(function(j){bar(g,-34,-18+j*24,j===2?40:68,10,PALE);});g.restore();});lt.t.needsUpdate=true;}

/* ---------- tài liệu và bản nháp ---------- */
var DW=.86,DH=1.12;
function sheetMat(t){return new T.MeshStandardMaterial({map:t,roughness:.7,emissive:"#fff",emissiveMap:t,emissiveIntensity:.3});}
var docs=["Khoa A","Khoa B","Khoa C"].map(function(n,i){var x=tex(320,416),g=new T.Group();sc.add(g);add(g,new T.RoundedBoxGeometry(DW,DH,.03,3,.012),mWhite);add(g,new T.PlaneGeometry(DW-.02,DH-.02),sheetMat(x.t),0,0,.0165,true);
  var ln=add(g,new T.PlaneGeometry(DW+.16,.16),basic({map:glowT,color:cSky,blending:T.AdditiveBlending,opacity:0}),0,0,.05,true);
  var ed=add(g,new T.RoundedBoxGeometry(DW+.07,DH+.07,.02,3,.01),basic({color:cSky,opacity:0}),0,0,-.02,true);
  return {g:g,x:x,n:n,ln:ln,ed:ed,i:i,pos:new T.Vector3(),rot:new T.Vector3(-PI/2,0,0),k:0,ek:0};});
function drawDoc(d){var g=d.x.g,i=d.i;g.fillStyle=ICE;g.fillRect(0,0,320,416);g.fillStyle=BLUE;g.fillRect(0,0,320,96);cap(g,d.n,24,72,72,"#fff");
  [0,1,2].forEach(function(j){bar(g,28,130+j*36,[264,230,180][(j+i)%3],15,PALE);});for(var j=0;j<4;j++){var h=[70,112,54,92,120,64][(j*2+i)%6];g.fillStyle=j===i?RED:BLUE;g.globalAlpha=j===i?1:.75;g.beginPath();g.roundRect(34+j*64,388-h,44,h,6);g.fill();}g.globalAlpha=1;d.x.t.needsUpdate=true;}
var out=new T.Group(),ox=tex(420,540),oS={pos:new T.Vector3(1.5,1.3,0),k:0,sh:0};sc.add(out);
add(out,new T.RoundedBoxGeometry(1.16,1.49,.05,3,.02),mWhite);add(out,new T.PlaneGeometry(1.14,1.47),sheetMat(ox.t),0,0,.0265,true);
function drawOut(){var g=ox.g;g.fillStyle=ICE;g.fillRect(0,0,420,540);g.fillStyle=NAVY;g.fillRect(0,0,420,104);cap(g,"Bản nháp",24,74,64,"#fff");
  [340,300,350,240].forEach(function(w,i){bar(g,32,142+i*42,w,17,PALE);});for(var i=0;i<3;i++){bar(g,32,330+i*44,100,20,BLUE);bar(g,160,330+i*44,[190,130,160][i],20,BLUE);}g.fillStyle=NAVY;g.fillRect(32,460,356,7);bar(g,32,484,120,26,NAVY);bar(g,250,484,138,26,NAVY);ox.t.needsUpdate=true;}
function badgeTex(k){var x=tex(160,160),g=x.g;g.fillStyle=k==="ok"?col("--sky"):col("--sun");g.beginPath();g.arc(80,80,78,0,7);g.fill();g.strokeStyle=g.fillStyle=k==="ok"?NAVY:"#fff";g.lineWidth=20;g.lineCap=g.lineJoin="round";g.beginPath();
  if(k==="ok"){g.moveTo(46,84);g.lineTo(70,108);g.lineTo(114,56);g.stroke();}else if(k==="bad"){g.moveTo(54,54);g.lineTo(106,106);g.moveTo(106,54);g.lineTo(54,106);g.stroke();}else{g.moveTo(80,38);g.lineTo(80,88);g.stroke();g.beginPath();g.arc(80,120,12,0,7);g.fill();}return x.t;}
var BT={ok:badgeTex("ok"),bad:badgeTex("bad"),warn:badgeTex("warn")},badge=new T.Group();out.add(badge);badge.position.set(.64,.76,.1);
add(badge,new T.CircleGeometry(.36,40),basic({color:cBg}),0,0,-.002,true);var bF=add(badge,new T.CircleGeometry(.31,40),basic({map:BT.ok}),0,0,.002,true),bS=0,bNow=null;
function redraw(){drawCover();docs.forEach(drawDoc);drawOut();pk="";}
var pk="";redraw();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){redraw();world(0);s.draw();});

/* ---------- mỗi khung hình: mọi vật trượt về trạng thái đích ---------- */
var c={p:0,vp:0,open:0,hot:0,tab:0,rev:0,wr:0},clock=0,q={},blink=2,moving=false;
function near(a,b,r,dt){return a+(b-a)*(dt<0?1:1-Math.exp(-r*dt));}   /* dt<0: nhảy thẳng tới đích */
function goVec(v,x,y,z,r,dt){v.set(near(v.x,x,r,dt),near(v.y,y,r,dt),near(v.z,z,r,dt));}
var pw=new T.Vector3(),pagePt=new T.Vector3();
function onPage(x,y){return pagePt.set(-FW/2+.07+x/480*(FW-.12),.09,-FD/2+.07+y/620*(FD-.14));}
function world(dt){var snap=dt<0,b=B_(),live_=snap||CN.moving;if(!snap)clock+=dt;q=b.pose(snap?b.key:u);var tp=q.p?1:0,i;
  /* hồ sơ: khép lại rồi mới đi, tới nơi mới mở */
  moving=Math.abs(c.p-tp)>.03;c.open=near(c.open,!moving&&q.open?1:0,moving?9:5,dt);
  if(snap){c.p=tp;c.vp=0;moving=false;c.open=q.open?1:0;}else if(c.open<.2||!moving){var w=b.fast?5.5:2.8;c.vp+=((tp-c.p)*w*w-2*w*c.vp)*dt;c.p+=c.vp*dt;}
  c.hot=near(c.hot,q.hot?1:0,7,dt);c.tab=near(c.tab,q.tab||0,9,dt);c.wr=near(c.wr,q.wr||0,12,dt);c.rev=near(c.rev,q.rev||0,12,dt);
  var fx=lerp(-L.FX,L.FX,c.p),arc=Math.sin(PI*clamp(c.p,0,1)),op=c.open*c.open*(3-2*c.open);
  var tl=.46*op;F.position.set(fx,.03+arc*.78+Math.sin(tl)*FD/2*L.FK,.26);F.scale.setScalar(L.FK);F.rotation.set(tl+arc*.42,0,-clamp(c.vp*.075,-.22,.22));
  Fi.position.x=op*FW/2;lid.rotation.z=op*PI*.985;Fi.updateWorldMatrix(true,false);
  halo.position.x=fx;halo.scale.set((2.5+op*1.7)*L.FK,2.9*L.FK,1);halo.material.opacity=.34*(1-arc*.6);halo.material.color.copy(cSky).lerp(cSun,c.hot);
  tabsM.forEach(function(m,j){var h=j?0:c.hot;m.position.x=FW/2-.17+c.tab*.14+h*.1;m.scale.set(1+h*.35,1+h,1+h*.12);m.material.emissiveIntensity=.18+h*(live_&&!snap?.75+.35*Math.sin(clock*7):.8);m.visible=c.tab>.02;});
  var key=[c.wr.toFixed(2),q.tk||0,c.rev.toFixed(2)].join();if(key!==pk){pk=key;drawPage(c.wr,q.tk||0,c.rev);}
  /* đèn rọi theo hồ sơ; việc chỉ hỏi thì đèn ở yên bên kiến trúc sư */
  var lx=fx*(L.LX/L.FX);spot.position.set(lx*.82,6.4,2.6);spot.target.position.set(lx,.2,-.55);beam.position.set(lx,1.86,-.45);beam.material.uniforms.c.value.copy(cSky).lerp(cSun,c.hot*.75);
  /* vạch trên bàn */
  var dir=c.vp>.12?1:c.vp<-.12?-1:0,reach=L.FX-.62*L.FK*2.1;for(i=0;i<ND;i++){var x=lerp(-reach,reach,i/(ND-1)),n=1-Math.abs(x-fx)/1.5,b2=dir?clamp((fx-x)*dir>0?1-Math.abs(x-fx)/3.4:n,0,1):0;M4.makeTranslation(x,.008,.82);dash.setMatrixAt(i,M4);tc.copy(cLo).lerp(c.hot>.4?cSun:W,b2*.95);dash.setColorAt(i,tc);}dash.instanceMatrix.needsUpdate=dash.instanceColor.needsUpdate=true;
  /* tài liệu */
  docs.forEach(function(d,j){var st=q.docs,on=q.prog>=j&&q.prog<j+1,o=(j-1)*L.DG,x=0,y=0,z=0,rx=0,ry=0,rz=0,k=L.DK,fl=CN.moving&&!snap?Math.sin(clock*1.5+j*1.4)*.035:0;
    if(st==="read"||st==="work"){x=(st==="read"?L.DR:L.DW)+o;y=(mode==="s"?1.62:1.12)+(j===1?.1:0)+fl+(on?.1:0);z=-.35+(on?.25:0);ry=(st==="read"?-1:1)*(mode==="s"?0:.16);rx=-.12;if(on)k*=1.1;}
    else if(st==="one"){k*=j?0:mode==="s"?1.25:1.2;x=mode==="s"?0:L.DR;y=1.2+fl;z=-.2;rx=-.12;on=!j&&q.prog<1;}
    else if(st==="rest"){x=(j-1)*.34*L.DK;y=.03+j*.036;z=-.32+j*.05;rx=-PI/2;rz=(1-j)*.16;}
    else{x=L.OX;y=1.2;z=-.1;k=0;}
    if(st==="work"&&q.prog>=j+1&&q.prog>3){x=lerp(x,L.OX,.5);}
    var r=6;goVec(d.pos,x,y,z,r,dt);goVec(d.rot,rx,ry,rz,r,dt);d.k=near(d.k,k,st==="gone"?10:7,dt);
    d.g.position.copy(d.pos);d.g.rotation.set(d.rot.x,d.rot.y,d.rot.z);d.g.scale.setScalar(Math.max(.001,d.k));d.g.visible=d.k>.02;
    d.ek=near(d.ek,on?1:0,9,dt);d.ed.material.opacity=d.ek*.85;var f=clamp(q.prog-j,0,1);d.ln.position.y=lerp(DH/2,-DH/2,f);d.ln.material.opacity=d.ek*.95;});
  /* bản nháp và dấu kiểm */
  var ao=q.at||"W",ok=q.out?1:0,oX=ao==="A"?(mode==="s"?0:-L.OX*.86):ao==="up"?(mode==="s"?0:-L.OX*.86):L.OX,oY=1.18,oK=(mode==="s"?.8:mode==="m"?.92:1);if(ao==="up"){ok=0;oY=-.4;}
  goVec(oS.pos,oX,oY+(CN.moving&&!snap?Math.sin(clock*1.3)*.03:0),mode==="s"?-.5:-.15,ao==="up"?4:5,dt);oS.k=near(oS.k,ok*oK,ao==="up"?4:7,dt);oS.sh=near(oS.sh,q.shake?1:0,10,dt);
  out.position.copy(oS.pos);if(!snap)out.position.x+=Math.sin(clock*46)*.05*oS.sh;out.rotation.set(-.12,ao==="W"&&mode!=="s"?.12:ao==="A"&&mode!=="s"?-.12:0,snap?0:Math.sin(clock*39)*.04*oS.sh);out.scale.setScalar(Math.max(.001,oS.k));out.visible=oS.k>.02;
  if(q.badge&&q.badge!==bNow){bNow=q.badge;bF.material.map=BT[bNow];if(!snap)bS=0;}bS=near(bS,q.badge?1:0,q.badge?12:16,dt);badge.scale.setScalar(Math.max(.001,bS*(1+.35*Math.sin(PI*clamp(bS,0,1)))));badge.visible=bS>.02;
  /* người */
  blink-=snap?0:dt;if(blink<-.13)blink=2.2+((clock*7.3)%1)*2.6;
  var on=docs.filter(function(d){return d.ek>.5;})[0],focus=on?on.pos:null;
  act(A,-L.LX,1-c.p,dt,snap);act(K,L.LX,q.idle||q.docs==="one"?0:c.p,dt,snap);
  function act(m,x,w,dt,snap){var me=m===A,z=-1.62,awake=clamp(w*1.6-.3,0,1);m.awake=near(m.awake,awake,6,dt);var br=CN.moving&&!snap?Math.sin(clock*1.7+(me?0:2))*.012:0,k=mode==="s"?.86:1;
    m.g.position.set(x,mode==="s"?.02:.13,z);m.g.scale.setScalar(k);m.torso.position.y=lerp(-.07,.03,m.awake)+br;m.torso.rotation.z=(me?-1:1)*.03*m.awake;m.torso.rotation.x=.06*m.awake;
    /* nhìn vào thứ đang làm; hết việc thì ngó theo hồ sơ */
    var tx,ty,tz,mine=w>.5;if(mine&&focus&&(me?q.docs!=="work":true)){tx=focus.x;ty=focus.y;tz=focus.z+.5;}else if(mine&&q.out&&(q.badge||q.busy)&&!q.pen&&ao!=="up"){tx=oS.pos.x;ty=oS.pos.y;tz=.6;}else if(mine){tx=fx+(me?.2:0);ty=.1;tz=.9;}else{tx=fx*.55;ty=.75;tz=2.4;}
    if(q.reply&&me){tx=x+.4;ty=1.5;tz=6;}
    m.yaw=near(m.yaw,clamp(Math.atan2(tx-x,tz-z),-.85,.85),6,dt);m.pit=near(m.pit,clamp(-Math.atan2(ty-1.5,Math.hypot(tx-x,tz-z)),-.3,me?.32:.2),6,dt);m.h.rotation.set(m.pit,m.yaw,0);
    var sh=blink<0&&!snap?.12:1;m.eyes.forEach(function(e){e.scale.set(1,1.35*lerp(.55,1,m.awake)*sh,.6);});
    /* tay */
    m.arms.forEach(function(a){var hx,hy,hz,k2=a.k,r=9;hx=x+k2*.86;hy=.13;hz=-.62;                                     /* nghỉ: đặt tay lên bàn */
      if(mine&&!moving&&q.open){hx=fx+k2*(1.44*op+.02)*L.FK;hy=.03+.62*L.FK*op;hz=-.18;}                                       /* giữ hai mép hồ sơ */
      if(mine&&me&&q.pen&&k2>0){var ln=c.rev>.001&&c.rev<.999||q.rev!=null?1:clamp(Math.floor((c.wr-.2)/.2),0,3),f=q.rev!=null?up(c.rev,.4,.6):up(c.wr,.2+ln*.2,.2);onPage(116+PWD[ln]*f,PY[ln]+(q.rev!=null?62:18));Fi.localToWorld(pagePt);hx=pagePt.x+.1;hy=pagePt.y+.3;hz=pagePt.z-.06;r=16;}
      else if(mine&&me&&on&&k2>0){hx=x+.34;hy=1.02;hz=-.78;}                                                       /* tay chống cằm khi đọc */
      else if(mine&&!me&&q.busy){var bt=clock*8.5+(k2>0?PI:0),bx=on?on.pos.x:oS.pos.x;if(k2<0){hx=Math.max(x-1.12,bx+.62);hy=.95+Math.sin(clock*11)*.17;hz=-.5;r=26;}else{hx=x-.15+Math.sin(bt)*.24;hy=.32+Math.abs(Math.cos(bt))*.12;hz=-.45;r=22;}}
      else if(mine&&!me&&q.docs==="gone"&&q.badge&&k2<0){hx=x-.9;hy=.85;hz=-.6;}
      a.t.set((hx-x)/k,(hy-m.g.position.y)/k,(hz-z)/k);a.h.lerp(a.t,snap?1:1-Math.exp(-r*dt));arm(a);});}
  /* bút và búa đi theo tay */
  A.g.updateWorldMatrix(true,true);K.g.updateWorldMatrix(true,true);
  var wr=A.arms[1].p.getWorldPosition(pw);if(q.pen&&c.p<.4){pen.position.set(wr.x-.1,wr.y-.27,wr.z+.05);pen.rotation.set(.1,0,-.38+(snap?0:Math.sin(clock*13)*.07));pen.visible=true;}else pen.visible=false;
  K.arms[0].p.getWorldPosition(pw);var use=q.busy&&c.p>.6;ham.visible=!q.idle;if(use||c.p>.9&&!q.idle&&q.badge&&q.docs==="gone"){ham.position.set(pw.x,pw.y,pw.z+.02);ham.rotation.set(0,0,.55+(snap||!use?0:Math.sin(clock*11)*.5));}
  else{ham.position.set(L.LX+(mode==="s"?.62:1.18),.1,mode==="s"?-.2:.15);ham.rotation.set(.12,.5,PI/2);}}

/* ---------- nhãn chữ trên hình ---------- */
var P=new T.Vector3(),tagNow="";
function put(e,x,y,W_,ax){var w=e.offsetWidth;e.style.transform="translate("+clamp(x-w*(ax==null?.5:ax),8,Math.max(8,W_-w-8)).toFixed(1)+"px,"+y.toFixed(1)+"px)";}
s.after=function(){var az=s.angle.az;if(Math.abs(az)>.22){s.view({az:clamp(az,-.22,.22)},0);return;}   /* chỉ cho nghiêng nhẹ, để biển tên không lọt khỏi khung */
  var W_=s.size.w;if(!W_)return;s.camera.updateMatrixWorld();[[plA,-1],[plW,1]].forEach(function(a){var x=s.project(P.set(a[1]*L.LX,-.5,1.17));put(a[0],x.x,Math.min(x.y-a[0].offsetHeight/2,s.size.h-a[0].offsetHeight-4),W_);});
  plA.classList.toggle("on",c.p<.5);plW.classList.toggle("on",c.p>=.5&&!q.idle);
  var k=q.call;tag.classList.toggle("on",!!k);if(!k)return;if(tagNow!==k[0]){tagNow=k[0];tag.textContent=k[0];}tag.classList.toggle("hot",!!k[2]);
  var a=k[1],dy=-10,ax=null;if(a==="docs"){P.set(q.docs==="one"?docs[0].pos.x:L.DR,(q.docs==="one"?1.9*1:1.95)+(mode==="s"?.22:0),-.3);}
    else if(a==="out"){P.copy(oS.pos);if(mode!=="l")P.y+=mode==="s"?.79:.9;else{ax=q.at==="A"?0:1;P.x+=(ax?-1:1)*.78*oS.k;dy=tag.offsetHeight/2-6;}}
    else if(mode==="s"&&a!=="rest")P.set(0,2.02,-.5);
    else if(a==="tab"){P.set(FW/2+.1,.1,-.95);Fi.localToWorld(P);P.x+=mode==="s"?.2:.9;}
    else if(a==="plan"&&mode==="m")P.set(L.OX,2.1,-.15);
    else if(a==="plan"){P.set(0,.1,-FD/2-.05);Fi.localToWorld(P);P.x+=mode==="s"?.5:1.1*L.FK;}
    else if(mode!=="l")P.set(L.LX,mode==="s"?2.25:2.55,-1.6);else{P.set(L.LX-1.05,1.3,-1.6);ax=1;dy=tag.offsetHeight/2-6;}
  var x=s.project(P);put(tag,x.x,x.y-tag.offsetHeight+dy+6,W_,ax);};

/* ---------- điều khiển ---------- */
function B_(){return RUNS[run].list[at];}
function label(){play.textContent=ended?"Xem lại":auto?"Tạm dừng":"Chạy tiếp";play.hidden=!CN.moving;}
function chat(){var b=B_(),Q=b.q?1:0,r=!!q.reply;me.forEach(function(n,i){n.classList.toggle("on",i===Q);});ansT.forEach(function(n,i){n.classList.toggle("on",r&&i===Q);});stT.classList.toggle("on",!r);if(stT.firstChild.textContent!==b.ai)stT.firstChild.textContent=b.ai;}
function rail(){var r=RUNS[run],st=B_().s,i0=at,i1=at;while(i0>0&&r.list[i0-1].s===st)i0--;while(i1<r.list.length-1&&r.list[i1+1].s===st)i1++;
  var pr=((at-i0)+clamp(u/B_().d,0,1))/(i1-i0+1);if(!CN.moving)pr=1;
  tabs.forEach(function(t,i){var past=(r.done||[]).indexOf(i)>=0||r.list.slice(0,i0).some(function(b){return b.s===i;}),k=i===st?pr:past?1:0;
    t.f.style.transform="scaleX("+k.toFixed(3)+")";t.classList.toggle("past",past&&i!==st);});}
function enter(user){u=0;ended=held=false;var r=RUNS[run],b=B_();
  segB.forEach(function(n,i){n.setAttribute("aria-pressed",String(i===run));});says.forEach(function(n){n.classList.toggle("on",n===b.say);});
  tabs.forEach(function(t,i){var sk=(r.skip||[]).indexOf(i)>=0;t.setAttribute("aria-pressed",String(i===b.s));t.classList.toggle("skip",sk);t.sk.textContent=sk?" (bỏ qua)":"";});
  back.disabled=!at&&!r.loop;if(user)live.textContent=(b.n?"Bước "+(b.s+1)+". ":"")+b.t+". "+b.p+(b.why?" "+b.why.join("; ")+".":"");
  if(!CN.moving)snapNow();else{q=b.pose(0);}
  chat();rail();label();}
function snapNow(){u=B_().key;world(-1);chat();rail();s.draw();}
function pick(i){run=i;at=CN.moving?0:RUNS[i].still;auto=CN.moving;enter(true);}
function hop(d){var n=RUNS[run].list.length;at=(at+d+n)%n;auto=false;enter(true);}
function toStep(i){var k=RUNS[run].list.findIndex(function(b){return b.s===i;});if(k<0){run=0;k=i;}at=k;auto=false;enter(true);}
s.frame(function(dt){var r=RUNS[run],b=B_();
  if(held){}
  else if(u<b.d)u=Math.min(b.d,u+dt);
  else if(auto){if(at<r.list.length-1||r.loop){at=(at+1)%r.list.length;enter(false);}else if(!ended){ended=true;auto=false;label();}}
  world(dt);chat();rail();});
buildDesk();
var resume=false;   /* bật lại chuyển động sau khi tắt thì chạy tiếp từ đầu nhịp đang xem */
enter(false);if(CN.moving)world(-1);
return {
  start:function(){if(resume){resume=false;auto=true;enter(false);}s.start();},
  stop:function(){s.stop();},
  still:function(){auto=false;resume=true;enter(false);},
  resize:function(w){var m=mode;measure(w);if(m!==mode){buildDesk();redraw();}pool.scale.set(2*L.LX+5.5,5,1);s.view({dist:dist()},0);world(-1);s.draw();}};
});
