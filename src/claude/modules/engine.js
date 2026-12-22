/* Cảnh "engine": động cơ 4 kỳ một xi lanh DOHC cắt bổ, dựng bằng Three.js.
   Mọi chuyển động tính thẳng từ góc trục khuỷu th (0..720 độ), nên kéo tới, kéo lùi hay cho chạy đều ra cùng một hình.
   Đơn vị dài: bán kính xi lanh = 1. Tâm trục khuỷu ở gốc tọa độ, trục khuỷu dọc theo z, xi lanh dọc theo y. */
CN.module("engine",function(root){
"use strict";
var T=window.THREE,PI=Math.PI,RAD=PI/180,E=CN.el,S=CN.svg,clamp=CN.clamp,lerp=CN.lerp;
var css=function(n){return CN.css(root,n);};

/* ---------- lời ---------- */
var KY=[
  {n:"Nạp",sub:"Xu páp nạp mở",say:"Piston đi xuống, xu páp nạp mở, hỗn hợp xăng và không khí bị hút vào xi lanh.",at:98},
  {n:"Nén",sub:"Hai xu páp đóng kín",say:"Hai xu páp đóng kín. Piston đi lên, ép hỗn hợp lại thật chặt trước khi đốt.",at:326},
  {n:"Nổ",sub:"Khí cháy sinh công",say:"Bugi vừa đánh lửa. Khí cháy giãn nở, đẩy piston xuống. Đây là kỳ duy nhất sinh công.",at:398},
  {n:"Xả",sub:"Xu páp xả mở",say:"Xu páp xả mở. Piston đi lên, đẩy khí đã cháy ra ngoài. Sau đó máy quay lại kỳ nạp.",at:624}];
var BP=[
  ["plug","Bugi","Đánh tia lửa đốt hỗn hợp xăng và không khí, ngay trước khi piston lên hết.",.35,.3],
  ["cam","Trục cam","Có vấu nhô ra để đẩy xu páp mở. Trục cam quay chậm bằng nửa trục khuỷu.",.5,.42],
  ["vin","Xu páp nạp","Cánh cửa cho hỗn hợp xăng và không khí vào xi lanh. Vấu cam đẩy mở, lò xo kéo đóng.",.3,.14],
  ["vex","Xu páp xả","Cánh cửa cho khí đã cháy thoát ra. Vấu cam đẩy mở, lò xo kéo đóng.",-.3,.14],
  ["pin","Đường nạp","Dẫn hỗn hợp xăng và không khí từ ngoài tới xu páp nạp.",-.25,.2],
  ["pex","Đường xả","Dẫn khí nóng đã cháy từ xu páp xả ra ngoài.",.45,.2],
  ["head","Nắp máy","Đậy kín phía trên xi lanh thành buồng đốt, đồng thời đỡ xu páp, bugi và trục cam.",.4,.3],
  ["cyl","Xi lanh","Ống trụ để piston chạy lên xuống. Các cánh mỏng bên ngoài giúp tỏa nhiệt.",.4,.16],
  ["pis","Piston","Nhận sức đẩy của khí cháy. Các vòng xéc măng quanh đầu piston giữ khí không lọt xuống dưới.",.35,.2],
  ["rod","Thanh truyền","Nối piston với trục khuỷu, biến chuyển động lên xuống thành chuyển động quay.",.6,.12],
  ["crk","Trục khuỷu","Quay nhờ lực đẩy của thanh truyền. Phần đối trọng nặng phía dưới giúp máy bớt rung.",.6,.14],
  ["cas","Hộp trục khuỷu","Vỏ dưới của máy, đỡ trục khuỷu và giữ dầu bôi trơn.",.55,.2],
  ["blt","Dây đai cam","Nối trục khuỷu với hai trục cam, để xu páp luôn mở đúng nhịp piston.",2.55,.2],
  ["fly","Bánh đà","Đĩa nặng giữ đà quay, giúp máy đi tiếp qua ba kỳ không sinh công.",2.5,.16]];

/* ---------- khung HTML ---------- */
var stage=E("div",{"class":"eg-stage"}),lead=S("svg",{"class":"eg-lead","aria-hidden":"true"}),
  leadP=S("path",{pathLength:1}),leadO=S("circle",{r:7}),leadD=S("circle",{r:2.6,"class":"dot"});
lead.append(leadP,leadO,leadD);
var kyN=E("p",{"class":"eg-ky"}),kySay=E("p",{"class":"eg-say"}),rows={};
function row(k,l){rows[k]=E("dd",{text:""});return E("div",{},E("dt",{text:l}),rows[k]);}
var now=E("div",{"class":"eg-now"},kyN,kySay,E("dl",{"class":"eg-read"},row("i","Xu páp nạp"),row("e","Xu páp xả"),row("c","Trục khuỷu"),row("m","Trục cam")));
var cardN=E("p",{"class":"eg-pn"}),cardS=E("p",{"class":"eg-ps"}),sel=E("select",{"class":"eg-sel","aria-label":"Chọn bộ phận để xem"},E("option",{value:"",text:"Chọn một bộ phận"}));
var card=E("div",{"class":"eg-card"},cardN,sel,cardS),list=E("div",{"class":"eg-list",role:"group","aria-label":"Các bộ phận của động cơ"});
var side=E("div",{"class":"eg-side"},card,list),view=E("div",{"class":"eg-view"},now,stage,side,lead);
var live=E("p",{"class":"sr","aria-live":"polite"});
var kyB=KY.map(function(k,i){return E("button",{type:"button","aria-pressed":"false",onclick:function(){go(i);}},E("strong",{text:k.n}),E("span",{text:k.sub}));});
var curve=S("svg",{"class":"eg-curve","aria-hidden":"true",preserveAspectRatio:"none",viewBox:"0 0 720 100"}),knob=E("span",{"class":"eg-knob","aria-hidden":"true"});
var range=CN.range({min:0,max:720,step:1,value:0,label:"Kéo để xem từng kỳ",text:function(v){return "Kỳ "+KY[v>=720?3:kyOf(v)].n.toLowerCase()+", trục khuỷu quay "+Math.round(v)+" độ";},input:function(v){halt();setTh(v);}});
var stem=E("span",{"class":"eg-stem","aria-hidden":"true"}),strip=E("div",{"class":"eg-strip"},curve,stem,knob,range);
var time=E("div",{"class":"eg-time"},E("div",{"class":"eg-kys",role:"group","aria-label":"Chạy tới một kỳ"},kyB),strip);
var bPlay=E("button",{type:"button","class":"btn go eg-play",onclick:playBtn}),
  bSlow=E("button",{type:"button","aria-pressed":"true",text:"Chậm",onclick:function(){setSpeed(0);}}),
  bFast=E("button",{type:"button","aria-pressed":"false",text:"Nhanh",onclick:function(){setSpeed(1);}}),
  bEx=E("button",{type:"button","class":"btn eg-ex",text:"Tách rời các chi tiết",onclick:function(){explode(!apart);}});
var spd=E("div",{"class":"seg eg-sp",role:"group","aria-label":"Tốc độ máy"},E("span",{text:"Tốc độ"}),bSlow,bFast);
var ctl=E("div",{"class":"eg-ctl"},bPlay,bEx,spd);
root.append(E("div",{"class":"eg"},view,time,ctl,E("p",{"class":"note",text:"Kéo chấm tròn để xem từng kỳ; đường cong cho biết piston đang ở cao hay thấp. Hình đã giản lược: ở máy thật, xu páp mở sớm hơn và đóng muộn hơn một chút so với lúc đổi kỳ."}),live));

/* ---------- dựng qua nhiều nhịp ngắn ----------
   Mỗi bộ phận là một việc trong jobs. Mỗi nhịp chỉ làm chừng 9 phần nghìn giây rồi nhường cho trang cuộn tiếp.
   Khung 3D tạo ở nhịp cuối, khi mọi bộ phận đã có đủ: lõi biên dịch vật liệu một lần rồi mới vẽ khung đầu. */
var jobs=[],built=false,on=false;
function job(f){jobs.push(f);}
function work(){var t=performance.now();
  try{while(jobs.length&&performance.now()-t<9)jobs.shift()();}
  catch(e){console.error("Cảnh engine lỗi:",e);jobs=[];built=false;root.replaceChildren(E("p",{"class":"note",text:"Cảnh này chưa chạy được trên trình duyệt của bạn. Nội dung bằng chữ vẫn có ngay bên dưới."}));return;}
  if(jobs.length)setTimeout(work,0);}

/* ---------- sân khấu ---------- */
var small=root.clientWidth<640,s3=null,cam=null,sc=new T.Group(),mac=new T.Group();mac.visible=false;sc.add(mac);
var cSky=new T.Color(css("--sky")),cBg=new T.Color(css("--bg")),cSun=new T.Color(css("--sun")),cInk=new T.Color(css("--ink"));
function openStage(){
  s3=CN.scene3d(stage,{fov:26,az:.44,el:.17,dist:26,target:[0,2.7,-.4],minEl:-.25,maxEl:1.25,shadows:true,aspect:.001,env:.95,exposure:1.08,label:"Mô hình 3D động cơ 4 kỳ đã cắt bổ để thấy bên trong"});
  cam=s3.camera;s3.scene.add(sc);s3.renderer.shadowMap.autoUpdate=false;s3.renderer.shadowMap.type=T.PCFShadowMap;}

/* môi trường phản chiếu kiểu phòng chụp sản phẩm: nền navy, chân trời sáng, vài tấm đèn dài; một vệt mặt trời nhỏ phía sau */
function studio(){var q=new T.Scene();
  q.add(new T.Mesh(new T.SphereGeometry(40,64,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:"varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec3 p;void main(){float h=p.y;vec3 c=h>0.?mix(vec3(.62,.72,.86),vec3(.10,.14,.26),smoothstep(0.,.55,h)):mix(vec3(.46,.55,.70),vec3(.03,.045,.10),smoothstep(0.,.5,-h));vec2 q=normalize(vec2(p.x,p.z));float f=max(max(0.,dot(q,normalize(vec2(-.36,.93)))),.95*max(0.,dot(q,normalize(vec2(-.55,-.83)))));c*=.42+1.05*pow(f,5.)*smoothstep(-.42,.12,h);float s=max(0.,dot(p,normalize(vec3(-.97,-.06,-.2))));c+=vec3(.9,.2,.08)*pow(s,90.);gl_FragColor=vec4(c,1.);}"})));
  function box(x,y,z,w,h,i,b){var m=new T.Mesh(new T.BoxGeometry(w,h,.2),new T.MeshBasicMaterial({color:new T.Color(i*(b?.86:1),i*(b?.95:1),i*1.03)}));m.position.set(x,y,z);m.lookAt(0,0,0);q.add(m);}
  box(-9,17,11,15,6,9);box(-19,5,6,2.2,20,6);box(17,7,9,2.6,18,5,1);box(7,5,-20,3,18,4,1);box(20,2,-6,2,14,3,1);box(2,24,-4,16,3,4);
  var pm=new T.PMREMGenerator(s3.renderer);s3.scene.environment=pm.fromScene(q,.012).texture;pm.dispose();}

/* ---------- dụng cụ dựng hình ---------- */
/* làm mượt mặt cong nhưng giữ cạnh sắc: chỉ trộn pháp tuyến các mặt lệch nhau dưới deg độ */
function crease(g,deg){if(g.index)g=g.toNonIndexed();var p=g.attributes.position.array,n=p.length/9|0,fn=new Float32Array(n*3),un=new Float32Array(n*3),map=new Map(),lim=Math.cos((deg||34)*RAD),i,j,k;
  for(i=0;i<n;i++){var a=i*9,ux=p[a+3]-p[a],uy=p[a+4]-p[a+1],uz=p[a+5]-p[a+2],vx=p[a+6]-p[a],vy=p[a+7]-p[a+1],vz=p[a+8]-p[a+2];
    var x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1;fn[i*3]=x;fn[i*3+1]=y;fn[i*3+2]=z;un[i*3]=x/l;un[i*3+1]=y/l;un[i*3+2]=z/l;
    for(k=0;k<3;k++){var q=a+k*3,h=Math.round(p[q]*1500)*73856093^Math.round(p[q+1]*1500)*19349663^Math.round(p[q+2]*1500)*83492791,m=map.get(h);if(m)m.push(i,q);else map.set(h,[i,q]);}}
  var out=new Float32Array(p.length);
  map.forEach(function(m){for(var a=0;a<m.length;a+=2){var f=m[a],q=m[a+1],x=0,y=0,z=0;
    for(var b=0;b<m.length;b+=2){var f2=m[b],q2=m[b+1];if(Math.abs(p[q]-p[q2])+Math.abs(p[q+1]-p[q2+1])+Math.abs(p[q+2]-p[q2+2])>.003)continue;
      if(un[f*3]*un[f2*3]+un[f*3+1]*un[f2*3+1]+un[f*3+2]*un[f2*3+2]>=lim){x+=fn[f2*3];y+=fn[f2*3+1];z+=fn[f2*3+2];}}
    var l=Math.hypot(x,y,z);if(l<1e-12){x=un[f*3];y=un[f*3+1];z=un[f*3+2];l=1;}out[q]=x/l;out[q+1]=y/l;out[q+2]=z/l;}});
  var r=new T.BufferGeometry();r.setAttribute("position",new T.BufferAttribute(p,3));r.setAttribute("normal",new T.BufferAttribute(out,3));return r;}
function merge(a){var n=0;a.forEach(function(g){n+=g.attributes.position.array.length;});var p=new Float32Array(n),q=new Float32Array(n),o=0;
  a.forEach(function(g){p.set(g.attributes.position.array,o);q.set(g.attributes.normal.array,o);o+=g.attributes.position.array.length;});
  var r=new T.BufferGeometry();r.setAttribute("position",new T.BufferAttribute(p,3));r.setAttribute("normal",new T.BufferAttribute(q,3));return r;}
function v2(a){return a.map(function(p){return new T.Vector2(p[0],p[1]);});}
function lathe(pts,seg,a,b){return crease(new T.LatheGeometry(v2(pts),seg||56,a||0,b||PI*2));}
/* khối trụ có vát cạnh dọc trục y, có thể rỗng ruột */
function cyl(r,y0,y1,b,seg,ri){b=b==null?.02:b;var p=[[ri||0,y0],[r-b,y0],[r,y0+b],[r,y1-b],[r-b,y1],[ri||0,y1]];if(ri)p.push([ri,y0]);return lathe(p,seg||40);}
function cylZ(r,z0,z1,b,seg,ri){return cyl(r,z0,z1,b,seg,ri).rotateX(PI/2);}
function shape(p,holes){var s=new T.Shape(v2(p));(holes||[]).forEach(function(h){s.holes.push(new T.Path(v2(h)));});return s;}
function ring(cx,cy,r,n,cw){var a=[];for(var i=0;i<n;i++){var t=(cw?-1:1)*i/n*PI*2;a.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r]);}return a;}
function ext(sh,z0,z1,b,seg){b=b||0;var g=new T.ExtrudeGeometry(sh,{depth:z1-z0-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:seg||24});g.translate(0,0,z0+b);return crease(g,30);}
function flat(sh,z){var g=new T.ShapeGeometry(sh,24);g=g.toNonIndexed();g.deleteAttribute("uv");g.translate(0,0,z);return g;}
function mir(p){return p.map(function(q){return [-q[0],q[1]];}).reverse();}
function hex(r){return ring(0,0,r,6);}

/* ---------- bộ phận và vật liệu ---------- */
var parts={},pieces=[];
BP.forEach(function(b){parts[b[0]]={id:b[0],name:b[1],say:b[2],az:b[3],el:b[4],mats:{},roots:[],anchor:new T.Object3D()};});
var KIND={
  steel:{color:"#e6ecf5",metalness:1,roughness:.17},
  satin:{color:"#b3bfd3",metalness:1,roughness:.3},
  turn:{color:"#c3cddd",metalness:1,roughness:.34},
  alu:{color:"#93a6c6",metalness:.9,roughness:.42},
  cast:{color:"#5f78ae",metalness:.75,roughness:.46},
  dark:{color:"#4a5d8c",metalness:.95,roughness:.3},
  bore:{color:"#8796b2",metalness:1,roughness:.27},
  rubber:{color:"#4f69b0",metalness:.1,roughness:.62},
  white:{color:"#f1f5fb",metalness:0,roughness:.25},
  cut:{color:"sky",metalness:0,roughness:.7},
  cut2:{color:"ink",metalness:.1,roughness:.5}};
/* chi tiết bề mặt vẽ trong shader: gợn rất nhẹ cho kim loại, vệt sáng hình nơ của mặt tiện tròn (uT), nét gạch chéo của mặt cắt theo quy ước bản vẽ kỹ thuật (uC, chiều nghiêng uD).
   Mọi vật liệu dùng CHUNG một shader, chỉ khác tham số, để trình duyệt chỉ phải biên dịch một lần. */
function surface(m,k,dir){m.onBeforeCompile=function(sh){sh.uniforms.uT={value:k==="turn"?1:0};sh.uniforms.uC={value:k==="cut"?1:0};sh.uniforms.uD={value:dir};
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vLp,vLn;varying vec2 vRd;").replace("#include <begin_vertex>","#include <begin_vertex>\nvLp=transformed;vLn=normal;vRd=(mat3(modelMatrix)*vec3(transformed.xy,0.)).xy;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uT,uC,uD;varying vec3 vLp,vLn;varying vec2 vRd;")
      .replace("#include <color_fragment>","#include <color_fragment>\nfloat hq=(vLp.x+uD*vLp.y)*4.6,hw=fwidth(hq);diffuseColor.rgb*=1.-uC*.2*smoothstep(.09+hw,.09,abs(fract(hq)-.5))*(1.-smoothstep(.25,.6,hw));")
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\nnormal=normalize(normal+.007*(1.-uC)*vec3(sin(vLp.y*5.+vLp.z*3.),sin(vLp.x*6.-vLp.y*2.),sin(vLp.x*4.+vLp.z*5.)));")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance*=mix(.16+2.*pow(1.-abs(dot(normal,normalize(vViewPosition))),1.6),.8,uC);")
      .replace("#include <opaque_fragment>","float tm=uT*smoothstep(.95,.995,abs(vLn.z)),tr=length(vRd);vec2 td=vRd/max(tr,.001);float bow=pow(abs(dot(td,normalize(vec2(-.42,.9)))),9.)+.5*pow(abs(dot(td,normalize(vec2(.95,.3)))),14.);float gq=tr*34.;outgoingLight*=mix(1.,.8+.95*bow+.07*sin(gq*6.283)*(1.-smoothstep(.2,.5,fwidth(gq))),tm);\n#include <opaque_fragment>");};
  m.customProgramCacheKey=function(){return "eg";};}
function mat(id,k,dbl){var P=parts[id],key=k+(dbl?"2":"");if(P.mats[key])return P.mats[key];var d=KIND[k],m=new T.MeshStandardMaterial({color:d.color==="sky"?cSky:d.color==="ink"?cInk:d.color,metalness:d.metalness,roughness:d.roughness,side:dbl?T.DoubleSide:T.FrontSide});
  if(k==="cut")m.color.lerp(new T.Color("#4884c0"),.3);surface(m,k,id==="cas"||id==="pin"||id==="pex"?-1:1);
  m.userData={c:m.color.clone(),d:m.color.clone().lerp(cBg,.72),me:d.metalness};m.emissive.copy(cSky).lerp(new T.Color("#3f7fc4"),.4);m.emissiveIntensity=0;return P.mats[key]=m;}
/* nhóm ngoài mang độ dời khi tách rời; bên trong là chuyển động của máy */
function piece(id,x,y,z,delay){var g=new T.Group();g.userData.part=id;parts[id].roots.push(g);mac.add(g);pieces.push({g:g,x:x,y:y,z:z,d:delay||0});return g;}
function add(g,geo,id,k,o){var m=new T.Mesh(geo,mat(id,k,o&&o.dbl));m.castShadow=!(o&&o.noCast);m.receiveShadow=true;g.add(m);return m;}
function inst(g,geo,id,k,list){var m=new T.InstancedMesh(geo,mat(id,k),list.length),o=new T.Object3D();list.forEach(function(q,i){o.position.set(q[0],q[1],q[2]);o.rotation.set(q[3]||0,q[4]||0,q[5]||0);o.updateMatrix();m.setMatrixAt(i,o.matrix);});m.castShadow=m.receiveShadow=true;g.add(m);return m;}

/* ---------- kích thước ---------- */
var CR=.95,RL=2.95,DECK=4.57,PINH=.6,A=20*RAD,SA=Math.sin(A),CA=Math.cos(A),TA=Math.tan(A),PEAK=DECK+TA;
var SX=.53,SY=DECK+(1-SX)*TA,LIFT=.3,DUR=50*RAD,CB=.34,FR=.2,CAMS=2.66,CX=SX+CAMS*SA,CY=SY+CAMS*CA;
var BZ=-1.62,PR=.52;
function liftAt(th,peak){var f=((th-peak)/2+540)%360-180,x=f*RAD/DUR;if(Math.abs(x)>=1)return 0;x=1-x*x;return LIFT*x*x;}
function pinY(th){var a=th*RAD,q=CR*Math.sin(a);return CR*Math.cos(a)+Math.sqrt(RL*RL-q*q);}
function kyOf(th){return Math.min(3,Math.floor((th%720)/180));}

/* ---------- đường khí: tính ở phía trái (nạp), phía phải (xả) lật gương ---------- */
function bez(a,b,c,d,t){var u=1-t;return a*u*u*u+3*b*u*u*t+3*c*u*t*t+d*t*t*t;}
function port(o){var ex=-1.95,ey=DECK+.56,pts=[],i,t,n1=22,n2=34,P=[[-SX,SY],[-SX-SA*.6,SY+CA*.6],[ex-o.dx*.8,ey-o.dy*.8],[ex,ey]],Q=[[ex,ey],[ex+o.dx*o.k1,ey+o.dy*o.k1],[o.x-o.ux*o.k2,o.y-o.uy*o.k2],[o.x,o.y]];
  function put(B,t,r){pts.push({x:bez(B[0][0],B[1][0],B[2][0],B[3][0],t),y:bez(B[0][1],B[1][1],B[2][1],B[3][1],t),r:r});}
  for(i=0;i<=n1;i++){t=i/n1;put(P,t,lerp(o.r,.28,CN.ease.out(t)));}
  for(i=1;i<=n2;i++){t=i/n2;put(Q,t,.28+(o.bell?.2*Math.pow(Math.max(0,(t-.72)/.28),2.2):0));}
  for(i=0;i<pts.length;i++){var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b.x-a.x,b.y-a.y);pts[i].tx=(b.x-a.x)/l;pts[i].ty=(b.y-a.y)/l;}
  pts[0].tx=-SA;pts[0].ty=CA;pts[n1].tx=o.dx;pts[n1].ty=o.dy;
  pts.forEach(function(p){p.nx=-p.ty;p.ny=p.tx;});pts.n1=n1;return pts;}
function unit(x,y){var l=Math.hypot(x,y);return {x:x/l,y:y/l};}
var dI=unit(-1,.1),uI=unit(-.72,.69),dE=unit(-1,.05);
var PI_=port({r:.36,dx:dI.x,dy:dI.y,k1:.75,k2:.7,x:-3.38,y:DECK+1.42,ux:uI.x,uy:uI.y,bell:true});
var PE_=port({r:.31,dx:dE.x,dy:dE.y,k1:.95,k2:1.05,x:-3.2,y:DECK-1.55,ux:0,uy:-1});
/* ống xẻ nửa: giữ nửa sau (z<0), mép cắt nằm ở z=0 */
function halfPipe(P,i0,i1,sx,wall,m){m=m||18;var pos=[],cut=[],i,j;
  function pt(p,a,r){return [sx*(p.x+p.nx*Math.cos(a)*r),p.y+p.ny*Math.cos(a)*r,-Math.sin(a)*r];}
  function quad(o,a,b,c,d){o.push.apply(o,a);o.push.apply(o,b);o.push.apply(o,c);o.push.apply(o,a);o.push.apply(o,c);o.push.apply(o,d);}
  for(i=i0;i<i1;i++){var p=P[i],q=P[i+1];for(j=0;j<m;j++){var a=j/m*PI,b=(j+1)/m*PI;
      quad(pos,pt(p,a,p.r),pt(q,a,q.r),pt(q,b,q.r),pt(p,b,p.r));
      if(wall)quad(pos,pt(p,a,p.r+wall),pt(p,b,p.r+wall),pt(q,b,q.r+wall),pt(q,a,q.r+wall));}
    if(wall)[0,PI].forEach(function(a){var c=[pt(p,a,p.r),pt(q,a,q.r),pt(q,a,q.r+wall),pt(p,a,p.r+wall)];c.forEach(function(v){v[2]=.004;});quad(cut,c[0],c[1],c[2],c[3]);});}
  if(wall)for(j=0;j<m;j++){var e=P[i1],a1=j/m*PI,b1=(j+1)/m*PI;quad(pos,pt(e,a1,e.r),pt(e,a1,e.r+wall),pt(e,b1,e.r+wall),pt(e,b1,e.r));}
  function mk(a){var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(a),3));return g;}
  var r={body:crease(mk(pos),40)};
  if(wall){var g=mk(cut),n=new Float32Array(cut.length);for(i=2;i<n.length;i+=3)n[i]=1;g.setAttribute("normal",new T.BufferAttribute(n,3));r.cut=g;}return r;}

/* ---------- đế ---------- */
job(function(){var g=new T.Group();mac.add(g);
  var m=new T.MeshStandardMaterial({color:cBg.clone().lerp(cSky,.1),metalness:.2,roughness:.55,envMapIntensity:.55});surface(m,"base",1);
  var b=new T.Mesh(lathe([[0,-2.48],[2.5,-2.48],[2.56,-2.45],[2.56,-2.36],[2.52,-2.3],[2.44,-2.28],[0,-2.28]],96),m);b.position.z=-.8;b.receiveShadow=true;g.add(b);
  var r=new T.Mesh(new T.RingGeometry(2.24,2.265,128),new T.MeshBasicMaterial({color:cSky,transparent:true,opacity:.55}));r.rotation.x=-PI/2;r.position.set(0,-2.277,-.8);g.add(r);});

/* ---------- hộp trục khuỷu ---------- */
job(function(){var g=piece("cas",0,0,0,.0),out=[],inn=[],i,a,a0=Math.asin(.62/1.82),a1=Math.asin(.9/1.62);
  out.push([-1.72,1.78]);for(i=0;i<=40;i++){a=PI-a0+(PI+2*a0)*i/40;out.push([Math.cos(a)*1.82,Math.sin(a)*1.82]);}out.push([1.72,1.78]);
  inn.push([1.09,1.78],[1.09,1.52]);for(i=0;i<=40;i++){a=a1-(PI+2*a1)*i/40;inn.push([Math.cos(a)*1.62,Math.sin(a)*1.62]);}inn.push([-1.09,1.52],[-1.09,1.78]);
  var wall=shape(out.concat(inn));
  add(g,merge([ext(wall,-1.0,0,0,24),ext(shape(out,[ring(0,0,.36,40,true)]),-1.16,-1.0,.03,24)]),"cas","cast");
  add(g,flat(wall,.004),"cas","cut",{noCast:true});
  add(g,merge([cylZ(.56,-1.24,-.94,.03,48,.33)]),"cas","satin");
  /* cổ chân đứng */
  add(g,lathe([[1.0,-2.28],[1.02,-2.25],[1.0,-2.2],[.74,-2.12],[.62,-1.98],[.64,-1.84],[.8,-1.7],[.8,-1.5]],64).scale(1,1,.62).translate(0,0,-.56),"cas","satin",{dbl:true});
  inst(g,ext(shape(hex(.085)),0,.09,.012).rotateX(-PI/2),"cas","steel",[[-1.55,1.98,-.22],[1.55,1.98,-.22],[-1.45,1.98,-.85],[1.45,1.98,-.85]]);
  parts.cas.anchor.position.set(1.7,-.35,0);g.add(parts.cas.anchor);});

/* ---------- xi lanh ---------- */
job(function(){var g=piece("cyl",0,.5,0,.08),p=[[1.07,1.78],[1.66,1.78],[1.68,1.8],[1.68,1.93],[1.66,1.95],[1.27,1.99],[1.24,2.04]],k,y;
  for(k=0;k<7;k++){y=2.16+k*.315;p.push([1.24,y],[1.7,y+.025],[1.745,y+.045],[1.745,y+.075],[1.7,y+.095],[1.24,y+.125]);}
  p.push([1.25,4.33],[1.6,4.37],[1.62,4.39],[1.62,DECK-.02],[1.6,DECK],[1.07,DECK]);
  var lg=new T.LatheGeometry(v2(p),72,PI/2,PI),pa=lg.attributes.position;for(k=0;k<pa.count;k++)if(pa.getZ(k)<-1.4)pa.setZ(k,-1.4);
  add(g,crease(lg,28),"cyl","alu");
  add(g,merge([flat(shape(p),.004),flat(shape(mir(p)),.004)]),"cyl","cut",{noCast:true});
  /* ống lót */
  var q=[[1.0,1.62],[1.07,1.62],[1.07,DECK],[1.0,DECK]];
  add(g,crease(new T.LatheGeometry(v2(q.concat([q[0]])),72,PI/2,PI),30),"cyl","bore",{dbl:true});
  add(g,merge([flat(shape(q),.006),flat(shape(mir(q)),.006)]),"cyl","cut2",{noCast:true});
  parts.cyl.anchor.position.set(1.68,3.15,0);g.add(parts.cyl.anchor);});

/* ---------- nắp máy ---------- */
job(function(){var g=piece("head",0,1.35,0,.16),top=[[-1.95,DECK+1.02],[-1.62,DECK+1.02],[-SX-1.12*SA-.42*CA,SY+1.12*CA-.42*SA],[-SX-1.12*SA+.42*CA,SY+1.12*CA+.42*SA],[-.36,SY+1.12*CA+.42*SA],[-.32,DECK+.98]];
  function halfC(P,r){var a=[[0,PEAK],[-SX+CA*r,SY+SA*r]],i;for(i=1;i<=P.n1;i++)a.push([Math.max(-1.95,P[i].x-P[i].nx*P[i].r),P[i].y-P[i].ny*P[i].r]);a[a.length-1][0]=-1.95;return a.concat(top);}
  function low(P,r){var a=[[-1,DECK],[-1.95,DECK]],i;for(i=P.n1;i>=1;i--)a.push([i===P.n1?-1.95:Math.max(-1.95,P[i].x+P[i].nx*P[i].r),P[i].y+P[i].ny*P[i].r]);a.push([-SX-CA*r,SY-SA*r]);return a;}
  var c=shape(halfC(PI_,.36).concat(mir(halfC(PE_,.31)).slice(0,-1))),l=shape(low(PI_,.36)),r=shape(mir(low(PE_,.31)));
  var roof=[[-1.95,DECK],[-1,DECK],[0,PEAK],[1,DECK],[1.95,DECK]],tp=top.concat(mir(top));
  var mid=shape(roof.concat(tp.slice().reverse())),back=shape([[-1.95,DECK],[1.95,DECK]].concat(tp.slice().reverse()));
  add(g,merge([ext(c,-.42,0),ext(l,-.42,0),ext(r,-.42,0),ext(mid,-1.02,-.42),ext(back,-1.36,-1.02,.0)]),"head","alu");
  add(g,merge([flat(c,.004),flat(l,.004),flat(r,.004)]),"head","cut",{noCast:true});
  add(g,merge([halfPipe(PI_,0,PI_.n1,1).body,halfPipe(PE_,0,PE_.n1,-1).body,lathe([[1,DECK],[1,PEAK]],56,PI/2,PI)]),"head","bore",{dbl:true,noCast:true});
  /* đế xu páp, ống dẫn hướng */
  function seat(sx,r){var a=lathe([[r-.005,-.02],[r+.09,-.02],[r+.09,.09],[r-.005,.07]],40,PI/2,PI),b=cyl(.125,.66,1.2,.02,24,.075);
    var m=merge([a,b]);m.rotateZ(-sx*A);m.translate(sx*SX,SY,0);return m;}
  add(g,merge([seat(-1,.36),seat(1,.31)]),"head","steel",{dbl:true});
  /* gối đỡ trục cam */
  function ped(sx){var p=[],i,a,y0=DECK+.99,y1=CY-.12;for(i=0;i<=12;i++){a=i/12;p.push([sx*CX+lerp(.46,.33,a)-.17*Math.sin(a*PI),lerp(y0,y1,a)]);}
    for(i=0;i<=22;i++){a=-.35+(PI+.7)*i/22;p.push([sx*CX+Math.cos(a)*.34,CY+Math.sin(a)*.34]);}for(i=12;i>=0;i--){a=i/12;p.push([sx*CX-lerp(.46,.33,a)+.17*Math.sin(a*PI),lerp(y0,y1,a)]);}return ext(shape(p,[ring(sx*CX,CY,.185,32,true)]),-.74,-.5,.025);}
  add(g,merge([ped(-1),ped(1)]),"head","alu");
  inst(g,ext(shape(hex(.07)),0,.1,.012),"head","steel",[[-CX,CY-1.28,-.5],[-CX,CY-1.0,-.5],[CX,CY-1.28,-.5],[CX,CY-1.0,-.5]]);
  inst(g,ext(shape(hex(.1)),0,.11,.014).rotateX(-PI/2),"head","steel",[[-1.78,DECK+1.02,-.3],[1.78,DECK+1.02,-.3],[-1.78,DECK+1.02,-1.12],[1.78,DECK+1.02,-1.12]]);
  parts.head.anchor.position.set(.62,DECK+.72,0);g.add(parts.head.anchor);});

/* ---------- đường nạp, đường xả ---------- */
job(function(){
  function pipe(id,P,sx,dx,dy,k,ek){var g=piece(id,dx,dy,0,.2),h=halfPipe(P,P.n1,P.length-1,sx,.06,22);add(g,h.body,id,k,{dbl:true});add(g,h.cut,id,"cut",{noCast:true});
    var f=P[P.n1],c=[[-.5,-.4],[.5,-.4],[.56,-.34],[.56,0],[-.56,0],[-.56,-.34]],hole=[];
    /* mặt bích nửa sau */
    var fl=lathe([[.285,0],[.5,0],[.52,.02],[.52,.1],[.5,.12],[.285,.12]],32,PI/2,PI);
    fl.rotateZ(Math.atan2(-f.tx,f.ty));fl.translate(f.x,f.y,0);if(sx<0){fl.scale(-1,1,1);var q=fl.attributes.normal.array;for(var i=0;i<q.length;i+=3)q[i]*=1;}
    add(g,fl,id,"satin",{dbl:true});
    var e=P[P.length-1],ri=lathe([[e.r,-.02],[e.r+.085,-.02],[e.r+.1,.02],[e.r+.085,.06],[e.r,.06]],36,PI/2,PI);ri.rotateZ(Math.atan2(-e.tx,e.ty));ri.translate(e.x,e.y,0);if(sx<0)ri.scale(-1,1,1);add(g,ri,id,"steel",{dbl:true});
    var m=P[P.n1+ek];parts[id].anchor.position.set(sx*(m.x+m.nx*(sx>0?-.3:.3)),m.y+m.ny*(sx>0?-.3:.3),0);g.add(parts[id].anchor);}
  pipe("pin",PI_,1,-1.7,1.25,"satin",20);pipe("pex",PE_,-1,1.5,.2,"dark",22);});

/* ---------- xu páp, lò xo, con đội ---------- */
function valve(id,sx,r,ex){var g=piece(id,sx*ex*SA,1.35+ex*CA,0,.26),ax=new T.Group();ax.position.set(sx*SX,SY,0);ax.rotation.z=-sx*A;g.add(ax);
  var mv=new T.Group();ax.add(mv);
  add(mv,lathe([[0,-.075],[r-.03,-.075],[r,-.05],[r,-.02],[r-.05,.04],[r*.62,.1],[r*.34,.2],[.12,.34],[.07,.52],[.066,1.93],[.05,1.95],[0,1.95]],44),id,"steel");
  add(mv,merge([lathe([[.06,1.8],[.2,1.8],[.22,1.84],[.31,1.84],[.32,1.86],[.32,1.9],[.3,1.92],[.06,1.92]],36),
    lathe([[0,1.94],[.27,1.94],[.29,1.96],[.29,2.06],[.27,2.08],[0,2.08]],36)]),id,"satin");
  /* con lăn và hai tai đỡ */
  var ear=ext(shape([[-.13,2.05],[.13,2.05],[.09,2.15]].concat([0,1,2,3,4,5,6].map(function(i){var a=.2+(PI-.4)*i/6;return [Math.cos(a)*.09,2.12+Math.sin(a)*.09];}),[[-.09,2.15]])),0,.05,.008);
  add(mv,merge([ear.clone().translate(0,0,.15),ear.clone().translate(0,0,-.2)]),id,"satin");
  add(mv,cylZ(FR,-.135,.135,.02,36).translate(0,2.12,0),id,"steel");
  var N=130,turn=5,cv=[];for(var i=0;i<=N;i++){var t=i/N,k=t*turn*PI*2,e=t<.09?0:t>.91?1:(t-.09)/.82;cv.push(new T.Vector3(Math.cos(k)*.245,e,Math.sin(k)*.245));}
  /* dây lò xo: dựng ở chiều dài 1, co giãn trong đỉnh nên dây không bị bẹp */
  var tg=new T.TubeGeometry(new T.CatmullRomCurve3(cv),220,.034,8),sm=mat(id,"steel");
  var sp=new T.Mesh(tg,sm);sp.castShadow=true;ax.add(sp);
  var pos=tg.attributes.position,base=new Float32Array(pos.count),off=new Float32Array(pos.count);
  (function(){var P=new T.CatmullRomCurve3(cv),n=221,q=new T.Vector3();for(var a=0;a<n;a++){P.getPointAt(a/220,q);for(var b=0;b<=8;b++){var j=a*9+b;base[j]=q.y;off[j]=pos.getY(j)-q.y;}}})();
  parts[id].anchor.position.set(sx*.06,.62,.07);mv.add(parts[id].anchor);
  var last=-1;
  return function(l){mv.position.y=-l;if(Math.abs(l-last)<1e-4)return;last=l;var y0=1.2,len=1.82-l-y0-.03;for(var j=0;j<pos.count;j++)pos.setY(j,y0+.034+base[j]*(len-.034)+off[j]);pos.needsUpdate=true;};}
var setIn,setEx;job(function(){setIn=valve("vin",-1,.42,1.35);});job(function(){setEx=valve("vex",1,.37,1.35);});

/* ---------- trục cam: biên dạng vấu cam tính từ độ nâng, nên vấu luôn chạm con lăn ---------- */
function lobe(){var a=[],N=150,i;for(i=0;i<N;i++){var f=-PI+i/N*PI*2,x=f/DUR,h=0,d=0;if(Math.abs(x)<1){var u=1-x*x;h=LIFT*u*u;d=LIFT*2*u*(-2*x)/DUR;}
    var r=CB+FR+h,l=Math.hypot(r,d),nr=r/l,nf=-d/l,pr=r-FR*nr,pf=-FR*nf;a.push([pr*Math.cos(f)-pf*Math.sin(f),pr*Math.sin(f)+pf*Math.cos(f)]);}return shape(a);}
var cams;job(function(){cams=[-1,1].map(function(sx){var g=piece("cam",sx*.6,3.15,0,.36),r=new T.Group();r.position.set(sx*CX,CY,0);g.add(r);
  add(r,merge([ext(lobe(),-.12,.12,.018),cylZ(.18,-1.5,.36,.02,32),cylZ(.23,-.44,-.2,.02,32),cylZ(.23,-.98,-.8,.02,32),cylZ(.12,.34,.44,.02,24)]),"cam","steel");
  add(r,merge([cylZ(.045,.43,.47,.005,16).translate(.0,.0,0)]),"cam","dark");
  /* góc đặt vấu: đỉnh vấu chĩa vào con đội đúng giữa kỳ nạp (90 độ) và giữa kỳ xả (630 độ) */
  r.userData.a0=Math.atan2(-CA,-sx*SA)+(sx<0?45:315)*RAD;if(sx>0){parts.cam.anchor.position.set(0,.0,.44);r.add(parts.cam.anchor);}return r;});});

/* ---------- bugi ---------- */
job(function(){var g=piece("plug",0,2.5,0,.3),b=PEAK-.03;
  add(g,merge([cyl(.115,b,b+.5,.012,28),lathe([[0,b+.5],[.2,b+.5],[.2,b+.56],[.17,b+.6],[.17,b+.66],[0,b+.66]],32),ext(shape(hex(.24)),0,.26,.025).rotateX(-PI/2).translate(0,b+.64,0),lathe([[.19,b+.89],[.19,b+.95],[.15,b+1.0],[0,b+1.0]],32),cyl(.055,b+1.86,b+2.06,.015,20)]),"plug","steel");
  var th=[];for(var i=0;i<7;i++)th.push(cyl(.13,b+.06+i*.06,b+.085+i*.06,.01,28));add(g,merge(th),"plug","satin");
  add(g,lathe([[0,b+.98],[.14,b+.98],[.145,b+1.2],[.125,b+1.24],[.14,b+1.28],[.12,b+1.33],[.135,b+1.38],[.115,b+1.43],[.13,b+1.48],[.11,b+1.53],[.1,b+1.82],[.08,b+1.87],[0,b+1.87]],32),"plug","white");
  /* điện cực giữa và điện cực mass */
  add(g,merge([cyl(.028,b-.07,b+.02,.006,14),crease(new T.BoxGeometry(.045,.13,.06).translate(.095,b-.06,0),20),crease(new T.BoxGeometry(.13,.035,.06).translate(.05,b-.125,0),20)]),"plug","steel");
  parts.plug.anchor.position.set(0,b+1.35,.13);g.add(parts.plug.anchor);});

/* ---------- piston ---------- */
var pis=new T.Group();
job(function(){var g=piece("pis",0,1.3,5.0,.1),h=PINH;g.add(pis);
  var pr=[[0,h-.05],[.62,h-.05],[.72,h],[.95,h],[.985,h-.03]];[.1,.2,.31].forEach(function(d,i){var w=i===2?.075:.055;pr.push([.985,h-d],[.9,h-d-.003],[.9,h-d-w],[.985,h-d-w-.003]);});
  pr.push([.985,.1],[.97,.08],[.9,.08],[.88,.16],[0,.16]);pr.reverse();
  add(pis,lathe(pr,72),"pis","satin");
  add(pis,merge([.1,.2,.31].map(function(d,i){var w=i===2?.06:.042;return lathe([[.9,h-d-w-.008],[.992,h-d-w-.008],[.999,h-d-w],[.999,h-d-.012],[.992,h-d-.006],[.9,h-d-.006]],72);})),"pis","dark");
  /* áo piston: tròn kín, khoét vòm ở trước và sau cho thanh truyền lắc */
  (function(){var N=96,p=[],i;function yb(a){return -.5+.2*smooth(.5,.96,Math.abs(Math.sin(a)));}
    function q(a,b,c,d){p.push.apply(p,[].concat(a,b,c,a,c,d));}
    for(i=0;i<N;i++){var a=i/N*PI*2,b=(i+1)/N*PI*2,f=function(t,r,y){return [Math.cos(t)*r,y,Math.sin(t)*r];},ya=yb(a),y2=yb(b);
      q(f(a,.982,ya+.02),f(a,.982,.09),f(b,.982,.09),f(b,.982,y2+.02));q(f(a,.962,ya),f(a,.982,ya+.02),f(b,.982,y2+.02),f(b,.962,y2));q(f(a,.89,ya),f(a,.962,ya),f(b,.962,y2),f(b,.89,y2));q(f(a,.89,.1),f(a,.89,ya),f(b,.89,y2),f(b,.89,.1));}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(p),3));add(pis,crease(g,32),"pis","satin",{dbl:true});})();
  add(pis,merge([cylZ(.25,.8,.99,.015,40,.185),cylZ(.25,-.99,-.8,.015,40,.185)]),"pis","satin");
  add(pis,merge([cylZ(.186,.8,.986,.0,36),cylZ(.186,-.986,-.8,.0,36)]),"pis","dark");
  add(pis,merge([cylZ(.15,-.996,.996,.014,36)]),"pis","steel");
  parts.pis.anchor.position.set(.6,h-.02,.55);pis.add(parts.pis.anchor);});

/* ---------- thanh truyền chữ I ---------- */
var rod=new T.Group();
job(function(){var g=piece("rod",0,.6,5.0,.05);g.add(rod);
  function arc(cx,cy,r,a,b,n){var o=[];for(var i=0;i<=n;i++){var t=a+(b-a)*i/n;o.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r]);}return o;}
  var big=shape(arc(0,0,.46,-PI/2-1.05,-PI/2+1.05,18).concat([[.47,-.2],[.47,.22],[.36,.42]],arc(0,.0,.5,PI/2-.62,PI/2+.62,8),[[-.36,.42],[-.47,.22],[-.47,-.2]]),[ring(0,0,.275,40,true)]);
  var sm=shape(ring(0,RL,.285,40),[ring(0,RL,.178,32,true)]);
  /* thân: vách mỏng ở giữa, hai gờ dày hai bên */
  function X(y){return lerp(.235,.165,(y-.4)/(RL-.6));}
  var web=shape([[-X(.4),.38],[X(.4),.38],[X(RL-.2),RL-.2],[-X(RL-.2),RL-.2]]);
  function fl(s){return shape([[s*(X(.4)+.09),.3],[s*(X(.8)+.012),.8],[s*X(RL-.2),RL-.2],[s*(X(RL-.2)-.055),RL-.2],[s*(X(.8)-.05),.8],[s*(X(.4)-.03),.3]].slice(s>0?0:0));}
  add(rod,merge([ext(big,-.2,.2,.025),ext(sm,-.19,.19,.025),ext(fl(1),-.14,.14,.02),ext(fl(-1),-.14,.14,.02)]),"rod","satin");
  add(rod,ext(web,-.05,.05,.0),"rod","alu");
  /* bạc lót, khe chia nắp và hai bu lông */
  add(rod,merge([cylZ(.29,-.208,.208,.006,40,.262)]),"rod","steel");
  add(rod,merge([crease(new T.BoxGeometry(.2,.014,.405).translate(.375,0,0),20),crease(new T.BoxGeometry(.2,.014,.405).translate(-.375,0,0),20)]),"rod","dark");
  add(rod,merge([-1,1].map(function(q){return ext(shape(hex(.075)),0,.12,.012).rotateX(PI/2).translate(q*.375,-.2,0);})),"rod","steel");
  parts.rod.anchor.position.set(.1,1.55,.14);rod.add(parts.rod.anchor);});

/* ---------- trục khuỷu ---------- */
var crk=new T.Group();
job(function(){var g=piece("crk",0,-.1,5.0,0);g.add(crk);
  var web=new T.Shape(),w=1.05,bx=Math.sin(w)*1.34,by=-Math.cos(w)*1.34;
  web.moveTo(-bx,by);web.absarc(0,0,1.34,-PI/2-w,-PI/2+w,false);web.quadraticCurveTo(bx+.06,by+.3,bx-.24,by+.35);web.bezierCurveTo(.6,-.24,.47,.02,.41,.42);web.absarc(0,CR,.38,-.4,PI+.4,false);web.lineTo(-.41,.42);web.bezierCurveTo(-.47,.02,-.6,-.24,-bx+.24,by+.35);web.quadraticCurveTo(-bx-.06,by+.3,-bx,by);
  add(crk,merge([ext(web,.235,.47,.03),ext(web,-.47,-.235,.03)]),"crk","turn");
  add(crk,merge([cylZ(.262,-.25,.25,.0,36).translate(0,CR,0),cylZ(.32,.45,.62,.02,40),cylZ(.25,.6,.98,.03,36),cylZ(.32,-1.35,-.45,.02,40),cylZ(.22,-2.42,-1.33,.02,36)]),"crk","steel");
  /* nút bịt đường dầu ở đầu chốt khuỷu, đinh ốc đầu trục */
  add(crk,merge([cylZ(.13,.46,.485,.008,24).translate(0,CR,0),ext(shape(hex(.15)),.96,1.08,.015),ext(shape(hex(.1)),.45,.53,.012).translate(.52,-.74,0),ext(shape(hex(.1)),.45,.53,.012).translate(-.52,-.74,0)]),"crk","dark");
  parts.crk.anchor.position.set(.3,-.92,.47);crk.add(parts.crk.anchor);});

/* ---------- dây đai cam và ba bánh răng đai ---------- */
var blt={};
job(function(){var g=piece("blt",0,.7,-3.6,.12),C=[{x:0,y:0,r:PR,n:20},{x:CX,y:CY,r:PR*2,n:40},{x:-CX,y:CY,r:PR*2,n:40}],i;
  function tan(a,b){var dx=b.x-a.x,dy=b.y-a.y,D=Math.hypot(dx,dy);dx/=D;dy/=D;var c=(a.r-b.r)/D,q=Math.sqrt(1-c*c);return Math.atan2(dy*c-dx*q,dx*c+dy*q);}
  var n=[tan(C[0],C[1]),tan(C[1],C[2]),tan(C[2],C[0])],seg=[],L=0;
  for(i=0;i<3;i++){var c=C[i],d=C[(i+1)%3],a0=n[(i+2)%3],a1=n[i];while(a1<a0)a1+=PI*2;seg.push({s:L,l:(a1-a0)*c.r,c:c,a:a0});L+=(a1-a0)*c.r;
    var x0=c.x+Math.cos(a1)*c.r,y0=c.y+Math.sin(a1)*c.r,x1=d.x+Math.cos(a1)*d.r,y1=d.y+Math.sin(a1)*d.r,l=Math.hypot(x1-x0,y1-y0);seg.push({s:L,l:l,x:x0,y:y0,dx:(x1-x0)/l,dy:(y1-y0)/l,a:a1});L+=l;}
  function at(s,o){s=((s%L)+L)%L;var k=0;while(k<5&&s>=seg[k].s+seg[k].l)k++;var q=seg[k],t=s-q.s;if(q.c){var a=q.a+t/q.c.r;o.a=a;o.x=q.c.x+Math.cos(a)*q.c.r;o.y=q.c.y+Math.sin(a)*q.c.r;}else{o.a=q.a;o.x=q.x+q.dx*t;o.y=q.y+q.dy*t;}return o;}
  /* thân đai */
  var N=260,pos=[],o={},P=[];for(i=0;i<N;i++){at(L*i/N,o);P.push([o.x,o.y,Math.cos(o.a),Math.sin(o.a)]);}
  function quad(a,b,c,d){pos.push.apply(pos,[].concat(a,b,c,a,c,d));}
  for(i=0;i<N;i++){var u=P[i],v=P[(i+1)%N],h=.055,z0=BZ-.15,z1=BZ+.15,f=function(p,k,z){return [p[0]+p[2]*k,p[1]+p[3]*k,z];};
    quad(f(u,h,z1),f(u,h,z0),f(v,h,z0),f(v,h,z1));quad(f(u,0,z0),f(u,0,z1),f(v,0,z1),f(v,0,z0));quad(f(u,0,z1),f(u,h,z1),f(v,h,z1),f(v,0,z1));quad(f(u,h,z0),f(u,0,z0),f(v,0,z0),f(v,h,z0));}
  var bg=new T.BufferGeometry();bg.setAttribute("position",new T.BufferAttribute(new Float32Array(pos),3));add(g,crease(bg,30),"blt","rubber",{dbl:true});
  var M=Math.round(L/(2*PI*PR/20)),pitch=L/M,teeth=new T.InstancedMesh(new T.BoxGeometry(.06,.085,.29),mat("blt","rubber"),M),
    marks=new T.InstancedMesh(new T.BoxGeometry(.012,.12,.2),mat("blt","white"),8),ob=new T.Object3D();teeth.receiveShadow=true;teeth.frustumCulled=marks.frustumCulled=false;g.add(teeth,marks);
  /* bánh răng đai */
  function wheel(c,big){var p=[],w=c.n*4,i;for(i=0;i<w;i++){var a=((i+.5)/w)*PI*2,k=i%4;p.push([Math.cos(a)*(c.r-((k===0||k===3)?.055:.004)),Math.sin(a)*(c.r-((k===0||k===3)?.055:.004))]);}
    var hs=[];if(big)for(i=0;i<5;i++){var h=[],a0=i/5*PI*2,j,r0=c.r*.4,r1=c.r*.74;for(j=0;j<=14;j++){a=a0+lerp(.17,PI*.4-.17,j/14);h.push([Math.cos(a)*r1,Math.sin(a)*r1]);}for(j=8;j>=0;j--){a=a0+lerp(.31,PI*.4-.31,j/8);h.push([Math.cos(a)*r0,Math.sin(a)*r0]);}hs.push(h.reverse());}
    var r=new T.Group();r.position.set(c.x,c.y,BZ);g.add(r);
    add(r,ext(shape(p,hs),big?-.08:-.14,big?.08:.14,.012),"blt","turn");
    add(r,merge([cylZ(big?.26:.3,-.17,.19,.02,36),cylZ(c.r+.05,-.2,-.17,.008,60,c.r-.2)].concat(big?[cylZ(c.r-.06,-.14,.14,.015,60,c.r-.17)]:[])),"blt","alu");
    add(r,ext(shape(hex(big?.13:.17)),big?.18:.18,.27,.012),"blt","steel");
    add(r,cylZ(big?.055:.045,.07,big?.165:.2,.01,18).translate(0,c.r-.115,0),"blt","white");return r;}
  var W=[wheel(C[0],false),wheel(C[1],true),wheel(C[2],true)],ph=[seg[0],seg[2],seg[4]].map(function(q){var k=Math.ceil(q.s/pitch);return q.a+(k*pitch-q.s)/q.c.r;});
  blt.set=function(a){var sh=-a*PR;for(var i=0;i<M;i++){at(i*pitch+sh,o);ob.position.set(o.x-Math.cos(o.a)*.02,o.y-Math.sin(o.a)*.02,BZ);ob.rotation.z=o.a;ob.updateMatrix();teeth.setMatrixAt(i,ob.matrix);}
    for(i=0;i<8;i++){at(i*L/8+sh,o);ob.position.set(o.x+Math.cos(o.a)*.055,o.y+Math.sin(o.a)*.055,BZ);ob.rotation.z=o.a;ob.updateMatrix();marks.setMatrixAt(i,ob.matrix);}
    teeth.instanceMatrix.needsUpdate=marks.instanceMatrix.needsUpdate=true;
    W[0].rotation.z=ph[0]-a;W[1].rotation.z=ph[1]-a/2;W[2].rotation.z=ph[2]-a/2;};
  var A0=new T.Vector3((seg[1].x+seg[1].dx*seg[1].l*.62),(seg[1].y+seg[1].dy*seg[1].l*.62),BZ);parts.blt.anchor.position.copy(A0);g.add(parts.blt.anchor);});

/* ---------- bánh đà ---------- */
var fly=new T.Group();
job(function(){var g=piece("fly",0,.1,-6.2,.04);g.add(fly);var hs=[],i,te=[],n=84;for(i=0;i<6;i++)hs.push(ring(Math.cos(i*PI/3)*1.12,Math.sin(i*PI/3)*1.12,.27,30,true));
  for(i=0;i<n*4;i++){var a=(i+.5)/(n*4)*PI*2,k=i%4,r=(k===0||k===3)?2.04:2.12;te.push([Math.cos(a)*r,Math.sin(a)*r]);}
  add(fly,merge([ext(shape(ring(0,0,1.75,96),hs),-2.24,-2.06,.02),lathe([[1.62,-2.34],[1.94,-2.34],[1.97,-2.31],[1.97,-1.99],[1.94,-1.96],[1.62,-1.96],[1.58,-2.0],[1.58,-2.3],[1.62,-2.34]],96).rotateX(PI/2),cylZ(.5,-2.36,-1.95,.03,44)]),"fly","turn");
  add(fly,ext(shape(te,[ring(0,0,1.95,90,true)]),-2.24,-2.08,.0),"fly","dark");
  add(fly,merge([0,1,2,3,4,5].map(function(i){var a=(i+.5)*PI/3;return ext(shape(hex(.065)),0,.07,.01).rotateX(PI).translate(Math.cos(a)*.36,Math.sin(a)*.36,-2.35);})),"fly","steel");
  add(fly,merge([cylZ(.07,-2.37,-2.3,.01,20).translate(0,1.78,0),cylZ(.07,-1.99,-1.93,.01,20).translate(0,1.78,0)]),"fly","white");
  parts.fly.anchor.position.set(-1.35,-1.25,-2.34);g.add(parts.fly.anchor);});

/* ---------- khí trong máy ---------- */
var NG=300,NI=64,NX=72,NP=NG+NI+NX,rnd=CN.rng(20),gas,flame,spark,fireLight,glowS;
var gp=new Float32Array(NP*3),gc=new Float32Array(NP*3),gs=new Float32Array(NP),gal=new Float32Array(NP),gh=new Float32Array(NP),seed=[];
job(function(){for(var i=0;i<NP;i++){var a=rnd()*PI*2,r=Math.sqrt(rnd())*.9,z=Math.sin(a)*r;if(z>.62)z-=1.0;
    seed.push({x:Math.cos(a)*r,z:z,w:.05+rnd()*.9,ti:rnd()*.8,te:rnd()*.84,b:rnd(),a:rnd()*PI*2,q:Math.sqrt(rnd())*.72,p:rnd()*PI*2,f:1.2+rnd()*2.2,s:.8+rnd()*.5});}
  var g=new T.BufferGeometry();function at(n,a,k){var b=new T.BufferAttribute(a,k);b.usage=T.DynamicDrawUsage;g.setAttribute(n,b);}at("position",gp,3);at("col",gc,3);at("size",gs,1);at("alp",gal,1);at("hot",gh,1);
  gas=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:600}},
    vertexShader:"attribute vec3 col;attribute float size,alp,hot;uniform float k;varying vec3 c;varying float a,h;void main(){c=col;a=alp;h=hot;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=size*k/-m.z;}",
    fragmentShader:"varying vec3 c;varying float a,h;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r=dot(p,p);if(r>1.||a<.01)discard;vec3 n=vec3(p,sqrt(1.-r));float l=max(0.,dot(n,normalize(vec3(-.45,.7,.6))));vec3 o=mix(c*(.5+.75*l)+vec3(.55)*pow(l,14.),c*(1.25-.5*r),h);gl_FragColor=vec4(o,a*mix(smoothstep(1.,.72,r),pow(1.-r,1.1),h));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"}));
  gas.frustumCulled=false;gas.renderOrder=5;mac.add(gas);
  /* khối lửa: hình trụ co giãn theo khoảng trống trên đầu piston, sáng dần từ bugi ra */
  flame=new T.Mesh(new T.CylinderGeometry(.96,.96,1,48,12,false),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{y0:{value:0},h:{value:1},fr:{value:0},k:{value:0},c1:{value:new T.Color("#ffb36b")},c2:{value:cSun.clone()},t:{value:0},pk:{value:PEAK-.1}},
    vertexShader:"uniform float y0,h;varying vec3 p,n,v;void main(){p=vec3(position.x,y0+(position.y+.5)*h+(position.y>.49?(1.-abs(position.x))*.34:0.),position.z);n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(p,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}",
    fragmentShader:"uniform float fr,k,t,pk;uniform vec3 c1,c2;varying vec3 p,n,v;void main(){float d=distance(p,vec3(0.,pk,0.));float w=.13*sin(p.x*9.+t*7.)*sin(p.y*7.-t*9.)+.09*sin(p.x*17.-t*11.+p.y*5.);float f=smoothstep(fr,fr-.7,d+w);float e=pow(abs(dot(normalize(n),normalize(v))),1.4);vec3 c=mix(c2,c1,clamp(1.25-d/(fr+.001)*1.1+w,0.,1.));gl_FragColor=vec4(c*f*e*k,1.);\n#include <colorspace_fragment>\n}"}));
  flame.frustumCulled=false;flame.renderOrder=4;mac.add(flame);
  /* quầng sáng mềm */
  var cv=document.createElement("canvas");cv.width=cv.height=128;var x=cv.getContext("2d"),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.18,"rgba(255,255,255,.55)");gr.addColorStop(.5,"rgba(255,255,255,.13)");gr.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=gr;x.fillRect(0,0,128,128);
  var tx=new T.CanvasTexture(cv);function spr(c,o){var q=new T.Sprite(new T.SpriteMaterial({map:tx,color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:o}));q.renderOrder=6;q.visible=false;mac.add(q);return q;}
  glowS=spr(cSun.clone().lerp(new T.Color("#ff8a3c"),.45),false);spark=spr("#eaf4ff",false);
  fireLight=new T.PointLight("#ff7438",0,5,1.6);sc.add(fireLight);});
var cA=cSky.clone().lerp(new T.Color("#ffffff"),.08),cA2=cSky.clone().lerp(new T.Color("#ffffff"),.6),cH=new T.Color("#ffb070").multiplyScalar(1.35),cF=new T.Color("#ff6a2c").multiplyScalar(1.3),cR=cSun.clone().lerp(new T.Color("#ff9a6a"),.35),cG=new T.Color("#a7a2aa"),cG2=new T.Color("#8d92a8"),tc=new T.Color();
function smooth(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}
function path(P,s,sx,q,a,out,o){var f=s*(P.length-1),i=clamp(Math.floor(f),0,P.length-2),t=f-i,p=P[i],n=P[i+1],r=lerp(p.r,n.r,t)*q,c=Math.cos(a)*r;
  out[o]=sx*(lerp(p.x,n.x,t)+lerp(p.nx,n.nx,t)*c);out[o+1]=lerp(p.y,n.y,t)+lerp(p.ny,n.ny,t)*c;out[o+2]=Math.sin(a)*r*.8-.04;}
function gasAt(th,t,vis){
  var crown=pinY(th)+PINH,k=kyOf(th),i,o,p,q=(th%180)/180,g=(1-Math.cos(q*PI))/2,lin=liftAt(th,90),lex=liftAt(th,630),fr=(th-352)/26*1.0,hot=th>352&&th<720;
  for(i=0;i<NG;i++){p=seed[i];o=i*3;var ro=DECK+TA*(1-Math.abs(p.x)),hgt=Math.max(.03,ro-crown-.1),X=p.x,Y=crown+.05+p.w*hgt,Z=p.z,al=1,sz=.115*p.s,mv=.012+.02*Math.min(1,hgt);
    X+=Math.sin(t*p.f+p.p)*mv;Y+=Math.cos(t*p.f*.8+p.p*2)*mv*(hgt>.3?1:.3);
    tc.copy(p.b<.22?cA2:cA);var hh=0;
    if(k===0){var a=(g-p.ti)/.2;if(a<=0)al=0;else if(a<1){a=1-(1-a)*(1-a);var ca=Math.cos(p.a)*.4,gx=-SX+ca*CA,gy=SY+ca*SA-lin*.55,gz=Math.sin(p.a)*.38-.05,bx=gx+Math.cos(p.a)*.22+SA*.3,by=Math.max(crown+.08,gy-.45),bz=gz*1.4,u=1-a;
        X=u*u*gx+2*u*a*bx+a*a*X;Y=u*u*gy+2*u*a*by+a*a*Y;Z=u*u*gz+2*u*a*bz+a*a*Z;al=Math.min(1,a*4);}}
    else if(k===1){tc.lerp(cA2,smooth(.55,1,q)*.45);}
    if(hot){var d=Math.hypot(X,Y-PEAK+.1,Z),b=clamp((fr-d)/.35,0,1);if(b>0){var co=clamp((th-372)/125,0,1);
        if(co<.18)tc.lerp(cH,b);else{tc.copy(cH).lerp(cF,smooth(.18,.42,co));tc.lerp(cR,smooth(.4,.7,co));tc.lerp(cG,smooth(.62,1,co));}sz*=1+.9*b*(1-co);hh=Math.max(.35*b,b*(1-smooth(.6,1,co)));}}
    if(k===3){var e=(g-p.te)/.16;if(e>=1)al=0;else if(e>0){var ce=Math.cos(p.a)*.36,ex=SX+ce*CA,ey=SY-ce*SA-lex*.5,ez=Math.sin(p.a)*.34-.04;e=e*e;X=lerp(X,ex,e);Y=lerp(Y,ey,e);Z=lerp(Z,ez,e);al=1-smooth(.75,1,e);}}
    gp[o]=X;gp[o+1]=Y;gp[o+2]=Z;gc[o]=tc.r;gc[o+1]=tc.g;gc[o+2]=tc.b;gs[i]=sz;gh[i]=hh;gal[i]=al*vis*(1-.3*hh);}
  /* khí chờ và chảy trong đường nạp */
  var fi=k===0?g:0,run=k===0?Math.sin(q*PI):0,s;
  for(i=0;i<NI;i++){p=seed[NG+i];o=(NG+i)*3;s=(p.b+fi*2)%1;var s2=1-s*1.02;path(PI_,Math.max(0,s2),1,p.q,p.a,gp,o);gp[o]+=Math.sin(t*p.f+p.p)*.012;gp[o+1]+=Math.cos(t*p.f+p.p)*.012;
    if(s<.12){var w=(.12-s)/.12;gp[o]+=(-.3+Math.cos(p.a)*.16)*w;gp[o+1]+=(.3+Math.sin(p.a)*.16)*w;}
    tc.copy(p.w<.25?cA2:cA);o=(NG+i)*3;gc[o]=tc.r;gc[o+1]=tc.g;gc[o+2]=tc.b;gs[NG+i]=.105*p.s;gal[NG+i]=vis*smooth(0,.14,s)*(1-smooth(.93,1,s))*(.6+.4*run);}
  /* khí cháy thoát theo đường xả, còn vương lại một lát ở đầu kỳ nạp */
  var fe=k===3?g:0,left=k===3?1:k===0?1-smooth(0,.6,q):0;
  for(i=0;i<NX;i++){p=seed[NG+NI+i];o=(NG+NI+i)*3;s=(p.b+fe*2)%1;path(PE_,Math.min(1,s*1.08),-1,p.q,p.a,gp,o);if(s>.88){var e2=(s-.88)/.12;gp[o+1]-=e2*.45;gp[o]+=Math.cos(p.a)*.22*e2;}
    gp[o]+=Math.sin(t*p.f+p.p)*.014;gp[o+1]+=Math.cos(t*p.f+p.p)*.014;tc.copy(cR).lerp(cG,.45+smooth(0,.35,s)*.55).lerp(cG2,smooth(.4,1,s)*.6);
    gc[o]=tc.r;gc[o+1]=tc.g;gc[o+2]=tc.b;gs[NG+NI+i]=(.12+.08*s)*p.s;gh[NG+NI+i]=.35;gal[NG+NI+i]=vis*left*(k===3?1-smooth(g*3-.08,g*3,s):1)*smooth(0,.05,s)*(1-smooth(.9,1,s))*.92;}
  var at=gas.geometry.attributes;at.position.needsUpdate=at.col.needsUpdate=at.size.needsUpdate=at.alp.needsUpdate=at.hot.needsUpdate=true;
  /* lửa */
  var f=th>354&&th<520?smooth(354,366,th)*(1-smooth(380,505,th)):0;f*=vis;var u=flame.material.uniforms;flame.visible=f>.004;u.y0.value=crown+.02;u.h.value=Math.max(.02,DECK-crown);u.fr.value=clamp(fr*1.15,0,3.2);u.k.value=f*.95;u.t.value=t;
  fireLight.intensity=f*26;fireLight.position.set(0,lerp(DECK,crown,.35)+.12,.35);
  glowS.visible=f>.01;if(glowS.visible){var gz2=2.3+1.5*f;glowS.scale.set(gz2,gz2,1);glowS.position.set(0,lerp(PEAK,crown,.4),.2);glowS.material.opacity=f*.62;}
  var sp=(th>346&&th<364?smooth(346,351,th)*(1-smooth(356,364,th)):0)*vis;spark.visible=sp>.01;if(spark.visible){spark.scale.set(.75*sp+.1,.75*sp+.1,1);spark.position.set(0,PEAK-.12,.08);spark.material.opacity=sp;}}

/* ---------- ánh sáng ---------- */
job(function(){var k=new T.DirectionalLight("#ffffff",2.0);k.position.set(-7,15,12);k.target.position.set(0,2.5,0);k.castShadow=true;var z=small?1024:2048;k.shadow.mapSize.set(z,z);var c=k.shadow.camera;c.left=-9;c.right=9;c.top=11;c.bottom=-9;c.near=2;c.far=40;k.shadow.bias=-.0006;k.shadow.normalBias=.06;k.shadow.radius=3;sc.add(k,k.target);
  var f=new T.DirectionalLight(cSky,.8);f.position.set(9,3,8);sc.add(f);var b=new T.DirectionalLight("#dfeaff",.55);b.position.set(6,11,-12);sc.add(b);});

/* ---------- trạng thái ---------- */
var th=0,play=CN.moving,auto=true,speed=0,SP=[80,330],apart=false,exk=0,cur=null,hov=null,tm=0,stopT=null,stopX=null,stopH=null,dirty=true,hi={},gdim=0;
BP.forEach(function(b){hi[b[0]]={g:0,d:0,g1:0,d1:0,g0:0,d0:0};});
function pose(){var a=th*RAD,y=pinY(th),px=CR*Math.sin(a),py=CR*Math.cos(a),li=liftAt(th,90),le=liftAt(th,630);ui(li,le);if(!built)return;
  crk.rotation.z=-a;fly.rotation.z=-a;rod.position.set(px,py,0);rod.rotation.z=Math.asin(px/RL);pis.position.y=y;
  setIn(li);setEx(le);cams[0].rotation.z=cams[0].userData.a0-a/2;cams[1].rotation.z=cams[1].userData.a0-a/2;blt.set(a);
  gasAt(th,tm,vis());dirty=true;}
function vis(){return clamp(1-exk*4,0,1)*(1-.5*gdim);}
function setTh(v,quiet){th=clamp(v,0,720);if(!quiet)range.set(Math.round(th));pose();paint();}
function paint(){if(!built)return;if(dirty){s3.renderer.shadowMap.needsUpdate=true;dirty=false;}s3.draw();}
var shown={};
function txt(k,n,v){if(shown[k]!==v){shown[k]=v;n.textContent=v;}}
function ui(li,le){var t=th%720,k=th>=720?3:kyOf(t);if(shown.k!==k){shown.k=k;kyN.textContent=KY[k].n;kySay.textContent=KY[k].say;view.dataset.ky=k;time.dataset.ky=k;kyB.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===k));});}
  txt("i",rows.i,li>.012?"mở":"đóng");txt("e",rows.e,le>.012?"mở":"đóng");rows.i.classList.toggle("on",li>.012);rows.e.classList.toggle("on",le>.012);
  txt("c",rows.c,Math.round(th)+" độ");txt("m",rows.m,Math.round(th/2)+" độ");
  knob.style.left=(th/7.2)+"%";knob.style.top=(curveY(th))+"%";stem.style.left=knob.style.left;stem.style.top=knob.style.top;}
/* đường cong: độ cao piston theo góc quay, tính bằng đúng công thức tay quay thanh truyền */
var Y0=pinY(180),Y1=pinY(0);function curveY(v){return 90-(pinY(v)-Y0)/(Y1-Y0)*80;}
(function(){var d="",a="",i;for(i=0;i<=720;i+=6)d+=(i?"L":"M")+i+" "+curveY(i).toFixed(2);a=d+"L720 100L0 100Z";
  curve.append(S("path",{d:a,"class":"ar"}));
  [0,1,2,3].forEach(function(k){var x=k*180,q="M"+x+" 100",j;for(j=0;j<=180;j+=6)q+="L"+(x+j)+" "+curveY(x+j).toFixed(2);curve.append(S("path",{"class":"now k"+k,d:q+"L"+(x+180)+" 100Z"}));});
  [180,360,540].forEach(function(x){curve.append(S("path",{d:"M"+x+" 0V100","class":"tick"}));});curve.append(S("path",{d:d,"class":"ln"}));})();

/* ---------- điều khiển ---------- */
function say(){live.textContent="Kỳ "+KY[shown.k].n.toLowerCase()+". "+KY[shown.k].say;}
function halt(){auto=false;if(stopT){stopT();stopT=null;}if(play){play=false;labels();}}
function labels(){bPlay.textContent=!CN.moving?"Sang kỳ tiếp theo":play?"Dừng máy":"Cho máy chạy";spd.style.visibility=CN.moving?"":"hidden";}
function playBtn(){if(!CN.moving){go((kyOf(th)+1)%4);return;}if(stopT){stopT();stopT=null;}play=auto=!play;if(th>=720)th=0;if(!play)range.set(Math.round(th));labels();}
function setSpeed(i){speed=i;bSlow.setAttribute("aria-pressed",String(!i));bFast.setAttribute("aria-pressed",String(!!i));if(CN.moving&&!play){halt();play=auto=true;if(th>=720)th=0;labels();}}
function go(i){halt();if(th>=720)th=0;var a=th,d=((KY[i].at-a)%720+720)%720;if(d<2){say();return;}
  stopT=CN.tween({dur:.8+d/720*2.2,ease:CN.ease.inOut,step:function(k){setTh((a+d*k)%720);},done:function(){stopT=null;say();}});}
function explode(v,quiet){apart=v;bEx.textContent=v?"Ráp lại như cũ":"Tách rời các chi tiết";if(stopX)stopX();var a=exk,b=v?1:0;frameCam(true);
  stopX=CN.tween({dur:1.7,ease:function(t){return t;},step:function(k){exk=lerp(a,b,k);if(!built)return;spread();gasAt(th,tm,vis());dirty=true;paint();},done:function(){stopX=null;}});
  if(!quiet)live.textContent=v?"Các chi tiết đã tách rời.":"Động cơ đã ráp lại.";}
function spread(){pieces.forEach(function(p){var k=CN.ease.inOut(clamp((exk*1.4-p.d)/(1.4-.4),0,1));p.g.position.set(p.x*k,p.y*k,p.z*k);});}

/* chọn bộ phận */
function pick(id,fromList){if(id===cur&&!fromList)id=null;cur=id;var P=id&&parts[id];
  cardN.textContent=P?P.name:"Bấm vào một bộ phận";cardS.textContent=P?P.say:"Chạm thẳng vào máy hoặc chọn tên trong danh sách để xem nó làm gì.";sel.value=id||"";card.classList.toggle("on",!!P);
  Object.keys(btns).forEach(function(k){btns[k].setAttribute("aria-pressed",String(k===id));});
  live.textContent=P?P.name+". "+P.say:"";lead.classList.remove("on");if(P){void lead.getBoundingClientRect();lead.classList.add("on");}light();
  if(P&&fromList&&!apart&&built){var n=s3.angle.az,d=((n-P.az)%(2*PI)+3*PI)%(2*PI)-PI;if(Math.abs(d)>.75)s3.view({az:n-d,el:P.el},1.1);}}
function light(){if(!built)return;if(stopH)stopH();Object.keys(hi).forEach(function(k){var h=hi[k];h.g0=h.g;h.d0=h.d;h.g1=k===cur?1:k===hov?.42:0;h.d1=cur&&k!==cur?(k===hov?.35:1):0;});
  var gd0=gdim,gd1=cur&&"plug pin pex".indexOf(cur)<0?1:0;
  stopH=CN.tween({dur:.35,ease:CN.ease.out,step:function(t){gdim=lerp(gd0,gd1,t);Object.keys(hi).forEach(function(k){var h=hi[k],P=parts[k];h.g=lerp(h.g0,h.g1,t);h.d=lerp(h.d0,h.d1,t);
    for(var m in P.mats){var q=P.mats[m],u=q.userData;q.color.copy(u.c).lerp(u.d,h.d);q.envMapIntensity=1-.6*h.d;q.emissiveIntensity=h.g*.5;q.envMapIntensity+=h.g*.35;}});gasAt(th,tm,vis());s3.draw();},done:function(){stopH=null;}});}
var btns={};BP.forEach(function(b){btns[b[0]]=E("button",{type:"button","aria-pressed":"false",text:b[1],onclick:function(){pick(cur===b[0]?null:b[0],true);}});list.append(btns[b[0]]);sel.append(E("option",{value:b[0],text:b[1]}));});
sel.addEventListener("change",function(){pick(sel.value||null,true);});
root.addEventListener("keydown",function(e){if(e.key==="Escape"&&cur)pick(null);});
function wire(){s3.pick(pieces.map(function(p){return p.g;}),function(o){if(o)pick(o.userData.part);else if(cur)pick(null);},function(o){var id=o?o.userData.part:null;if(id!==hov){hov=id;light();}});
  s3.after=after;s3.frame(tick);}
range.addEventListener("change",say);

/* ---------- máy quay: tự lùi vừa đủ để thấy trọn máy ở mọi bề rộng ---------- */
function frameCam(anim){if(!built)return;var W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;var wide=W>900,free=(wide?W-540:W)/H,t=2*Math.tan(13*RAD),h=apart?14.9:11.9,w=apart?13.4:7.6,d=Math.max(h/t,w/(t*free));
  s3.view(apart?{az:.74,el:.19,dist:d,target:[0,4.0,-.6]}:anim?{az:.44,el:.17,dist:d,target:[0,2.7,-.4]}:{dist:d},anim?1.7:0);}

/* ---------- đường dẫn nhãn ---------- */
var av=new T.Vector3(),R0=null;
function rects(){var a=view.getBoundingClientRect(),b=stage.getBoundingClientRect(),c=card.getBoundingClientRect();R0={x:b.left-a.left,y:b.top-a.top,w:b.width,h:b.height,cx:c.left-a.left,cy:c.top-a.top,cw:c.width};lead.setAttribute("viewBox","0 0 "+a.width+" "+a.height);}
var seen=false; /* lõi chỉ gọi after khi vật liệu đã biên dịch xong và sắp vẽ thật: đó là lúc máy hiện ra */
function after(){if(!seen){seen=true;show();}gas.material.uniforms.k.value=stage.clientHeight*s3.renderer.getPixelRatio()/(2*Math.tan(13*RAD));
  if(!cur||!R0)return;cam.updateMatrixWorld();var an=parts[cur].anchor;an.updateWorldMatrix(true,false);av.setFromMatrixPosition(an.matrixWorld).project(cam);
  var x=R0.x+(av.x+1)/2*R0.w,y=R0.y+(1-av.y)/2*R0.h,d;
  if(R0.cx>R0.x+R0.w*.6||R0.cx>x+20&&R0.cy<y+40){var ex=R0.cx-14,ey=R0.cy+17,mx=Math.max(x+10,ex-46);d="M"+ex+" "+ey+"L"+mx.toFixed(1)+" "+ey+"L"+x.toFixed(1)+" "+y.toFixed(1);}
  else{var bx=clamp(x,R0.cx+16,R0.cx+R0.cw-16);d="M"+bx.toFixed(1)+" "+(R0.cy-2)+"L"+bx.toFixed(1)+" "+(R0.cy-18)+"L"+x.toFixed(1)+" "+y.toFixed(1);}
  leadP.setAttribute("d",d);leadO.setAttribute("cx",x);leadO.setAttribute("cy",y);leadD.setAttribute("cx",x);leadD.setAttribute("cy",y);}

/* ---------- vòng lặp ---------- */
function tick(dt,t){tm=t;if(play){th=(th+SP[speed]*Math.max(0,dt))%720;range.value=th;range.style.setProperty("--v",(th/7.2)+"%");pose();}else gasAt(th,tm,vis());
  if(dirty){s3.renderer.shadowMap.needsUpdate=true;dirty=false;}}
document.addEventListener("cn-motion",function(){labels();});
new ResizeObserver(rects).observe(view);
/* lần đầu hiện ra thì các chi tiết bay về ráp thành máy */
var intro=CN.moving;
function show(){if(!seen)return;if(!intro){dirty=true;paint();return;}if(!on)return;intro=false;setTimeout(function(){if(apart&&!stopX)explode(false,true);},260);}
if(intro){apart=true;exk=1;}
pick(null);setTh(0);labels();rects();
job(openStage);job(studio);
job(function(){built=mac.visible=true;wire();spread();pose();frameCam(false);light();dirty=true;paint();if(on)s3.start();});
setTimeout(work,0);
return {start:function(){if(auto){play=true;if(th>=720)th=0;}labels();on=true;if(built)s3.start();show();},stop:function(){on=false;if(built)s3.stop();if(!CN.moving)labels();range.set(Math.round(th));},
  still:function(){play=false;labels();if(intro){intro=false;explode(false,true);show();}if(th<1)setTh(398);else setTh(th);},
  resize:function(){rects();frameCam(false);dirty=true;paint();}};
});
