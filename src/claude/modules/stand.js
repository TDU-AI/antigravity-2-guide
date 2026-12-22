/* ===== Cảnh "stand": từ câu lệnh tới giá đỡ điện thoại in 3D =====
   1 đơn vị trong cảnh = 1 cm. Khối giá đỡ là một hàm khoảng cách (SDF); lưới tam giác, nét bản vẽ, đường chạy của đầu in
   và các số đo đều tính ra từ chính hàm đó, nên kéo góc hay bề rộng là mọi thứ đổi theo. */
(function(){
"use strict";
var HB=.5,YJ=3.2,TB=.52,LEN=8.6,SLOT=.7,HV=.25,LAYER=.02; // đế, cao gờ đỡ, dày lưng, dài lưng, nửa rãnh, một lượt vẽ, một lớp thật

/* ---------- hình khối ---------- */
function shape(P){
  var th=P.ang*Math.PI/180,c=Math.cos(th),s=Math.sin(th),hw=P.w/2,slot=P.slot;
  var foot=(YJ-HB)/Math.tan(th),front=Math.max(foot,1.64*s)+.95,back=Math.max(4.3,7.5*c+1.5),D=front+back,zJ=(back-front)/2,hd=D/2;
  var a0=-(YJ-.25-TB*c)/s,am=(a0+LEN)/2,ha=(LEN-a0)/2,RT=1.5,RH=Math.min(1.75,hw-1.35),AH=5.15,gz=zJ+foot+.5;
  var W=[[-.3,-.08],[1.42,-.08],[1.56,-.3],[1.46,-.62],[.05,-2.1],[-.3,-2.1]],n=W.length,ex=[],ey=[],el=[];
  for(var i=0;i<n;i++){var j=(i+1)%n;ex[i]=W[j][0]-W[i][0];ey[i]=W[j][1]-W[i][1];el[i]=ex[i]*ex[i]+ey[i]*ey[i];}
  function box(p,q){var m=p>q?p:q;if(m<=0)return m;p=p>0?p:0;q=q>0?q:0;return Math.sqrt(p*p+q*q);}
  function smin(a,b,k){var h=k-(a>b?a-b:b-a);if(h<=0)return a<b?a:b;return(a<b?a:b)-h*h/k*.25;}
  function smax(a,b,k){var h=k-(a>b?a-b:b-a);if(h<=0)return a>b?a:b;return(a>b?a:b)+h*h/k*.25;}
  function wedge(px,py){var d=1e9,sg=1;for(var i=0;i<n;i++){var wx=px-W[i][0],wy=py-W[i][1],t=(wx*ex[i]+wy*ey[i])/el[i];t=t<0?0:t>1?1:t;var bx=wx-ex[i]*t,by=wy-ey[i]*t,q=bx*bx+by*by;if(q<d)d=q;
      var j=(i+1)%n,c1=py>=W[i][1],c2=py<W[j][1],c3=ex[i]*wy>ey[i]*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))sg=-sg;}
    return sg*Math.sqrt(d);}
  // tách làm hai bước: row() tính mặt cắt bên theo (y,z), fx() thêm chiều ngang x. Cả hàng x dùng chung một row() nên dựng lưới rất nhanh.
  var r2=0,sa=0,sz=0,sl=0,sh=0,ar=0,eb=0,fl=0,ge=0,gm=0;
  function row(y,z){
    var dy=y-YJ,dz=z-zJ,a=dy*s-dz*c,b=dz*s+dy*c,az=z<0?-z:z,d,e,q,r;
    r=box(az-hd+.14,Math.abs(y-HB/2)-HB/2+.14)-.14;                                                       // đế
    r=smin(r,box(Math.abs(a-am)-ha+.15,Math.abs(b+TB/2)-TB/2+.15)-.15,.75);                               // lưng tựa
    if(a<1.5&&a>-3&&b>-1&&b<2.3){q=a<-.3?-.3:a>.72?.72:a;d=Math.sqrt((b-1.42)*(b-1.42)+(a-q)*(a-q))-.22;r=smin(r,smin(d,wedge(b,a)-.08,.22),.42);} // gờ chặn
    r2=r>-y?r:-y;
    sa=a-LEN+RT;sz=az-hd+1.1-(y>.7?y-.7:0);sl=a-.52-(b<1.2?(1.2-b)*8:0);sh=(a-AH)*(a-AH);
    if(slot){ar=a+.65;eb=.12-b;q=HB-.14-y;e=z-gz-.1;if(e>q)q=e;e=gz-1.85-z;if(e>q)q=e;e=HB+.06-y;fl=e<q?e:q;ge=y-(HB-.06);gm=z-gz;e=y-HB-.3;if(e>gm)gm=e;}
    return r2;}
  function fx(x){
    if(x<0)x=-x;var u=x-hw,d=box(u+RT,sa)-RT,q=box(u+1.1,sz)-1.1;if(q>d)d=q;q=box(u+.45,sl)-.45;if(q>d)d=q;q=RH-Math.sqrt(x*x+sh);if(q>d)d=q; // bo góc nhìn từ trước, từ trên, lỗ tròn
    var r=box(r2+.15,d+.15)-.15;
    if(slot){
      d=box(x-.1,ar)-.6;q=x-SLOT;if(eb>q)q=eb;if(q<d)d=q;if(fl>d)d=fl;                                     // khe cho đầu cắm + vòm dưới chân lưng
      q=(ge>0?x:Math.sqrt(x*x+ge*ge))-.24;if(gm>q)q=gm;if(q<d)d=q;                                        // rãnh dây trên mặt đế
      r=smax(r,-d,.11);}
    return r;}
  function f(x,y,z){row(y,z);return fx(x);}
  return {f:f,row:row,fx:fx,th:th,c:c,s:s,hw:hw,D:D,hd:hd,zJ:zJ,foot:foot,slot:slot,RH:RH,AH:AH,
    at:function(a,b,x,v){return v.set(x,YJ+a*s+b*c,zJ-a*c+b*s);}};
}

/* ---------- lưới tam giác từ SDF (surface nets), vùng nhớ dùng lại ---------- */
function mesher(){
  var F=new Float32Array(0),I=new Int32Array(0),pos=new Float32Array(3*60000),nor=new Float32Array(3*60000),idx=new Uint32Array(6*60000),o={pos:pos,nor:nor,idx:idx,nv:0,ni:0,H:0};
  var CO=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  // steps() trả về danh sách bước để chia ra nhiều nhịp lúc mới nạp; build() làm liền một mạch khi đang kéo
  o.build=function(S,h,fast){o.steps(S,h,fast).forEach(function(f){f();});return o;};
  o.steps=function(S,h,fast){
    var nx=Math.ceil((S.hw+.12)*2/h)+2,ny=Math.ceil(12.4/h)+2,nz=Math.ceil((S.hd+.12)*2/h)+2,x0=-(nx-1)*h/2,y0=-h*1.37,z0=-(nz-1)*h/2,N=nx*ny*nz,sx=1,sy=nx,sz=nx*ny,nv=0,ni=0,H=0,W=0,D=0;
    if(F.length<N){F=new Float32Array(N);I=new Int32Array(N);}
    function sample(z,zn){var row=S.row,fx=S.fx,x,y,i=z*sz,k;
    for(;z<zn;z++)for(y=0;y<ny;y++){var r0=row(y0+y*h,z0+z*h);if(r0>.35){F.fill(r0,i,i+nx);i+=nx;}else for(x=0;x<nx;){var d=fx(x0+x*h);F[i++]=d;x++;for(k=Math.floor(Math.abs(d)/h)-1;k>0&&x<nx;k--,x++)F[i++]=d;}}}
    function verts(){var x,y,z,i,k,off=[0,1,sy,sy+1,sz,sz+1,sz+sy,sz+sy+1],g=new Float32Array(8);
    for(z=0;z<nz-1;z++)for(y=0;y<ny-1;y++){i=z*sz+y*sy;for(x=0;x<nx-1;x++,i++){
      var m=0;for(k=0;k<8;k++){g[k]=F[i+off[k]];if(g[k]<0)m|=1<<k;}if(m===0||m===255)continue;
      var px=0,py=0,pz=0,n=0;for(k=0;k<12;k++){var a=CO[k][0],b=CO[k][1],ga=g[a],gb=g[b];if((ga<0)===(gb<0))continue;var t=ga/(ga-gb);
        px+=(a&1)+((b&1)-(a&1))*t;py+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;pz+=(a>>2)+((b>>2)-(a>>2))*t;n++;}
      pos[nv*3]=x0+(x+px/n)*h;pos[nv*3+1]=y0+(y+py/n)*h;pos[nv*3+2]=z0+(z+pz/n)*h;I[i]=nv++;}}}
    function quad(a,b,c,d,flip){if(flip){idx[ni++]=a;idx[ni++]=c;idx[ni++]=b;idx[ni++]=b;idx[ni++]=c;idx[ni++]=d;}else{idx[ni++]=a;idx[ni++]=b;idx[ni++]=c;idx[ni++]=b;idx[ni++]=d;idx[ni++]=c;}}
    function quads(){var x,y,z,i;for(z=1;z<nz-1;z++)for(y=1;y<ny-1;y++){i=z*sz+y*sy+1;for(x=1;x<nx-1;x++,i++){var v=F[i]<0;
      if(v!==(F[i+sx]<0))quad(I[i-sy-sz],I[i-sz],I[i-sy],I[i],!v);
      if(v!==(F[i+sy]<0))quad(I[i-sx-sz],I[i-sx],I[i-sz],I[i],!v);
      if(v!==(F[i+sz]<0))quad(I[i-sx-sy],I[i-sy],I[i-sx],I[i],!v);}}}
    // kéo đỉnh về đúng mặt rồi lấy pháp tuyến từ chính hàm khoảng cách
    function snap(k,kn){var row=S.row,fx=S.fx,e=.005;for(;k<kn;k++){var q=k*3,X=pos[q],Y=pos[q+1],Z=pos[q+2],d0,gx,gy,gz,l;
      for(var it=fast?1:0;it<2;it++){row(Y+e,Z);gy=fx(X);row(Y,Z+e);gz=fx(X);row(Y,Z);d0=fx(X);gx=(fx(X+e)-d0)/e;gy=(gy-d0)/e;gz=(gz-d0)/e;l=gx*gx+gy*gy+gz*gz||1;if(it<1||fast){d0/=l;d0=d0*d0*l>h*h*.5?0:d0;X-=d0*gx;Y-=d0*gy;Z-=d0*gz;}}
      l=Math.sqrt(l);pos[q]=X;pos[q+1]=Y;pos[q+2]=Z;nor[q]=gx/l;nor[q+1]=gy/l;nor[q+2]=gz/l;if(Y>H)H=Y;if(X>W)W=X;if(Z>D)D=Z;}}
    return [function(){sample(0,nz>>1);},function(){sample(nz>>1,nz);},verts,quads,function(){snap(0,nv>>1);},function(){snap(nv>>1,nv);o.W=W*2;o.D=D*2;o.nv=nv;o.ni=ni;o.H=H;}];};
  return o;
}

/* nét cắt của lưới với một họ mặt phẳng: lv(x,y,z) là hàm cao độ, at là danh sách cao độ */
function contour(M,out,fn,at){
  var p=M.pos,ix=M.idx,val=new Float32Array(M.nv),i,k;for(i=0;i<M.nv;i++)val[i]=fn(p[i*3],p[i*3+1],p[i*3+2]);
  for(i=0;i<M.ni;i+=3){var a=ix[i],b=ix[i+1],c=ix[i+2],va=val[a],vb=val[b],vc=val[c],lo=Math.min(va,vb,vc),hi=Math.max(va,vb,vc);
    for(k=0;k<at.length;k++){var l=at[k];if(l<=lo||l>hi)continue;var got=0;
      for(var e=0;e<3;e++){var u=e===0?a:e===1?b:c,w=e===0?b:e===1?c:a,vu=val[u],vw=val[w];if((vu<l)===(vw<l))continue;var t=(l-vu)/(vw-vu);
        out.push(p[u*3]+(p[w*3]-p[u*3])*t,p[u*3+1]+(p[w*3+1]-p[u*3+1])*t,p[u*3+2]+(p[w*3+2]-p[u*3+2])*t);got++;}
      if(got!==2)out.length-=got*3;}}}

CN.module("stand",function(root){
  var T=window.THREE,el=CN.el,vn=CN.vn,V=function(x,y,z){return new T.Vector3(x,y,z);};
  var P={ang:60,w:7.5,slot:true},DEF={ang:60,w:7.5,slot:true},stage=0;

  /* ================= khung chữ và nút ================= */
  function word(t,fn){return el("button",{type:"button","class":"w",onclick:fn},el("span",{text:t}));}
  var wAng=word("nghiêng 60 độ",function(){look(0,{az:1.32,el:.12,dist:29,target:[0,4.7,-.4]},"ang");}),
      wWid=word("rộng 7,5 cm",function(){look(0,{az:.12,el:.34,dist:29,target:[0,4.4,0]},"wid");}),
      wSlot=word("có rãnh luồn dây sạc",function(){look(0,{az:.32,el:.46,dist:29,target:[0,3.9,.4]},"slot");}),
      wBed=word("in được trên máy khổ 20 cm",function(){look(1,{az:.3,el:.74,dist:61,target:[2.3,3.4,0]},"bed");});
  function nb(b,c){return el("span",{"class":"nb"},b,c);}
  var sWid=el("span",null,nb(wWid,",")," "),sSlot=el("span",null,nb(wSlot,",")," ");
  var say=el("p",{"class":"say"},"Dùng 3D Builds thiết kế giá đỡ điện thoại để bàn, ",nb(wAng,",")," ",sWid,sSlot,nb(wBed,".")," Xuất file STL.");
  var copy=el("button",{type:"button","class":"btn",text:"Chép câu lệnh",onclick:doCopy}),copied=el("span",{"class":"sr","aria-live":"polite"});
  var head=el("div",{"class":"cmd"},say,el("div",{"class":"cp"},copy,copied));

  var STEPS=["Bản thiết kế","In từng lớp","Dùng thật"],btns=STEPS.map(function(t,i){return el("button",{type:"button","aria-pressed":i===0?"true":"false",text:t,onclick:function(){go(i);}});});
  var steps=el("div",{"class":"seg steps",role:"group","aria-label":"Chặng của giá đỡ"},btns);
  var tell=el("p",{"class":"tell","aria-live":"polite"});

  var stageEl=el("div",{"class":"stage"}),over=el("div",{"class":"over"});
  function lab(){var d=el("div",{"class":"lab","aria-hidden":"true"});over.append(d);return d;}
  var L={ang:lab(),wid:lab(),hei:lab(),slot:lab(),bed:lab()};L.bed.classList.add("bedl");
  function grip(name){var d=el("div",{"class":"grip","data-g":name,"aria-hidden":"true"},el("i"));over.append(d);return d;}
  var gA=grip("ang"),gW=grip("wid");

  var hint=el("p",{"class":"hint"});
  var play=el("button",{type:"button","class":"btn",text:"Tạm dừng",onclick:onPlay});
  var lay=CN.range({min:0,max:530,value:0,label:"Số lớp đã in",text:function(v){return "Lớp "+v+" trên "+layers();},input:function(v){playing=false;done=false;prog=v/layers()*K();scrub=.25;syncPrint();kick();}});
  var layT=el("p",{"class":"layt"}),pr=el("div",{"class":"pr"},play,el("div",{"class":"prr"},layT,lay));
  var lift=el("button",{type:"button","class":"btn",text:"Nhấc điện thoại ra",onclick:onLift}),us=el("div",{"class":"us"},lift);
  var strip=el("div",{"class":"strip"},hint,pr,us);
  var view=el("div",{"class":"view"},stageEl,over,strip);

  var oA=el("output",{"class":"val"}),oW=el("output",{"class":"val"});
  var rA=CN.range({min:50,max:75,step:1,value:60,label:"Góc nghiêng",text:function(v){return v+" độ";},input:function(v){setP("ang",v);}}),
      rW=CN.range({min:6,max:10,step:.1,value:7.5,label:"Chiều rộng",text:function(v){return vn(v,1)+" cm";},input:function(v){setP("w",v);}});
  var tg=el("button",{type:"button","class":"sw",role:"switch","aria-checked":"true",onclick:function(){setP("slot",!P.slot);}},el("span",{text:"Rãnh luồn dây sạc"}),el("i",{"aria-hidden":"true"}));
  var ctl=el("div",{"class":"ctl"},el("div",{"class":"row"},el("span",{text:"Góc nghiêng"}),oA),rA,el("div",{"class":"row"},el("span",{text:"Chiều rộng"}),oW),rW,tg);
  var nH=el("dd"),nD=el("dd"),nW=el("dd"),nL=el("dd");
  function num(t,d,u){return el("div",null,el("dt",{text:t}),d);}
  var nums=el("div",{"class":"nums"},el("dl",null,num("Cao",nH),num("Sâu",nD),num("Rộng",nW),num("Số lớp",nL)),el("p",{"class":"note",text:"Số tính từ mô hình minh họa, mỗi lớp dày 0,2 mm."}));
  var note=el("p",{"class":"note foot",text:"Mô hình này do Claude viết bằng code ngay trong trang để minh họa, không phải ảnh chụp từ 3D Builds. Vân lớp và mỗi lượt in được vẽ dày hơn thật cho dễ nhìn. Mô phỏng lực trong 3D Builds chỉ là ước tính."});
  root.append(head,el("div",{"class":"lay"},view,steps,tell,ctl,nums),note);

  /* ================= sân khấu ================= */
  var css=function(n){return CN.css(root,n);},raw=function(c){var o={};new T.Color(c).getRGB(o,T.SRGBColorSpace);return V(o.r,o.g,o.b);};
  var SKY=css("--sky"),SUN=css("--sun"),INK=css("--ink");
  var VIEW=[{az:.72,el:.3,dist:32,target:[.2,4.3,.1]},{az:.42,el:.3,dist:62,target:[2.4,5.9,0]},{az:.6,el:.25,dist:49,target:[-.7,5.9,0]}];
  var s=CN.scene3d(stageEl,{fov:28,az:VIEW[0].az,el:VIEW[0].el,dist:VIEW[0].dist,target:VIEW[0].target,minEl:.04,maxEl:1.25,shadows:true,env:.62,aspect:1.15,fit:.9,label:"Giá đỡ điện thoại 3D"}),scene=s.scene;
  s.renderer.localClippingEnabled=true;
  var key=new T.DirectionalLight("#ffffff",2.5);key.position.set(11,22,13);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=5;key.shadow.bias=-.0004;key.shadow.normalBias=.05;
  (function(c){c.left=-19;c.right=19;c.top=19;c.bottom=-15;c.near=2;c.far=60;})(key.shadow.camera);scene.add(key);
  var dawn=new T.DirectionalLight("#ffd2bd",.55);dawn.position.set(-14,3.2,-12);scene.add(dawn);
  // đèn ở mũi phun và đèn màn hình điện thoại luôn nằm trong cảnh, lúc không dùng thì để độ sáng 0:
  // số đèn không đổi thì vật liệu chỉ phải dịch một lần, khỏi khựng khi máy in hay cái bàn hiện ra
  var hotL=new T.PointLight(SUN,0,4.5,1.6),glow=new T.PointLight(SKY,0,16,1.6);scene.add(hotL,glow);

  var bed=new T.Group(); // mọi thứ nằm trên bàn in (chạy theo trục trước-sau)

  /* ---- nét vẽ dày có quầng sáng ---- */
  var RES=new T.Vector2(1,1),LV="attribute vec3 aB;attribute vec2 aE;uniform vec2 uRes;uniform float uW,uX;varying float vS;varying float vY;void main(){vec4 A=projectionMatrix*modelViewMatrix*vec4(position,1.),B=projectionMatrix*modelViewMatrix*vec4(aB,1.);vec2 d=(B.xy/B.w-A.xy/A.w)*uRes;float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);vec4 C=mix(A,B,aE.x);C.xy+=(vec2(-d.y,d.x)*aE.y+d*(aE.x*2.-1.)*uX)*uW/uRes*C.w;vS=aE.y;vY=mix(position.y,aB.y,aE.x);gl_Position=C;}",
    LF="uniform vec3 uC,uC2;uniform float uA,uMin,uMax,uCore;varying float vS;varying float vY;void main(){if(vY<uMin||vY>uMax)discard;float g=1.-abs(vS);float a=(.26*g*g+.9*smoothstep(uCore-.12,uCore+.12,g))*uA;float h=exp(-(uMax-vY)*2.2)*step(uMax,40.);a=min(1.,a*(1.+h*2.));vec3 c=mix(uC,uC2,h);gl_FragColor=vec4(c,a);}";
  function lines(max,o){
    var g=new T.BufferGeometry(),A=new Float32Array(max*12),B=new Float32Array(max*12),E=new Float32Array(max*8),ix=new Uint32Array(max*6),i;
    for(i=0;i<max;i++){E.set([0,-1,0,1,1,-1,1,1],i*8);var q=i*4;ix.set([q,q+1,q+2,q+2,q+1,q+3],i*6);}
    var pa=new T.BufferAttribute(A,3),pb=new T.BufferAttribute(B,3);pa.setUsage(T.DynamicDrawUsage);pb.setUsage(T.DynamicDrawUsage);
    g.setAttribute("position",pa);g.setAttribute("aB",pb);g.setAttribute("aE",new T.BufferAttribute(E,2));g.setIndex(new T.BufferAttribute(ix,1));g.setDrawRange(0,0);
    function mat(a,func){return new T.ShaderMaterial({vertexShader:LV,fragmentShader:LF,transparent:true,depthWrite:false,depthFunc:func,side:T.DoubleSide,
      uniforms:{uRes:{value:RES},uW:{value:o.w},uX:{value:func===6?-.04:0},uC:{value:raw(o.c)},uC2:{value:V(1,1,1)},uA:{value:a},uMin:{value:-99},uMax:{value:99},uCore:{value:o.core||.62}}});}
    var grp=new T.Group(),front=new T.Mesh(g,mat(1,3));front.renderOrder=4;front.frustumCulled=false;grp.add(front);var backm=null;
    if(o.hid){backm=new T.Mesh(g,mat(o.hid,6));backm.renderOrder=3;backm.frustumCulled=false;grp.add(backm);}
    return {obj:grp,front:front.material,back:backm&&backm.material,hid:o.hid||0,
      set:function(p){var n=Math.min(max,p.length/6|0);for(var i=0;i<n;i++){var k=i*6,q=i*12;for(var j=0;j<4;j++){A[q+j*3]=p[k];A[q+j*3+1]=p[k+1];A[q+j*3+2]=p[k+2];B[q+j*3]=p[k+3];B[q+j*3+1]=p[k+4];B[q+j*3+2]=p[k+5];}}
        pa.clearUpdateRanges&&pa.clearUpdateRanges();pa.needsUpdate=pb.needsUpdate=true;g.setDrawRange(0,n*6);}};}

  /* ---- khối giá đỡ ---- */
  var M=mesher(),geo=new T.BufferGeometry(),gp=new T.BufferAttribute(M.pos,3),gn=new T.BufferAttribute(M.nor,3),gi=new T.BufferAttribute(M.idx,1);
  [gp,gn,gi].forEach(function(a){a.setUsage(T.DynamicDrawUsage);});geo.setAttribute("position",gp);geo.setAttribute("normal",gn);geo.setIndex(gi);
  geo.boundingSphere=new T.Sphere(V(0,5,0),16);geo.boundingBox=new T.Box3(V(-6,0,-7),V(6,13,7));
  var U={uTop:{value:0},uHv:{value:HV},uRow:{value:V(0,1,1)},uCur:{value:-1},uN:{value:new T.Vector4(0,1,0,0)},uCam:{value:V(0,0,0)},uHot:{value:new T.Color(SUN)},uHeat:{value:0},uDir:{value:0}};
  var cut=new T.Plane(V(0,-1,0),0),PLA=new T.Color("#8cc9f6");
  var solidM=new T.MeshPhysicalMaterial({color:PLA,roughness:.42,metalness:0,clearcoat:.25,clearcoatRoughness:.5,side:T.DoubleSide,clippingPlanes:[cut],clipShadows:true,alphaToCoverage:true,blending:5,blendSrc:201,blendDst:200,blendEquation:100,blendSrcAlpha:201,blendDstAlpha:201});
  solidM.onBeforeCompile=function(sh){Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vP,vNo;").replace("#include <begin_vertex>","#include <begin_vertex>\nvP=position;vNo=normal;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>",["#include <common>","varying vec3 vP,vNo;uniform float uTop,uHv,uCur,uHeat,uDir;uniform vec3 uRow,uCam,uHot;uniform vec4 uN;",
      "float rowOf(float z){return floor((z-uRow.x)*uRow.z/uRow.y+.5);}",
      "float cov(vec2 p){float r=rowOf(p.y);return r<uCur-.5?1.:r>uCur+.5?0.:step((p.x-uN.x)*uN.y,0.);}",
      "float heat(vec2 p){float r=rowOf(p.y),d=9.;if(abs(r-uCur)<.5)d=(uN.x-p.x)*uN.y;else if(abs(r-uCur+1.)<.5)d=abs(uN.x-uN.z)+max(0.,(p.x-uN.z)*uN.y);return d<0.?0.:exp(-d*.62)*uHeat;}"].join("\n"))
      .replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\nfloat lim=uTop+cov(vP.xz)*uHv;if(lim<.004)discard;diffuseColor.a*=clamp((lim-vP.y)/max(fwidth(vP.y),1e-4)+.5,0.,1.);if(diffuseColor.a<=0.)discard;")
      .replace("#include <normal_fragment_maps>",["#include <normal_fragment_maps>","if(gl_FrontFacing){vec3 nw=normalize(vNo);float f1=vP.y/.2,w1=fwidth(f1),k1=1.-smoothstep(.3,.6,w1),cs=.5+.5*cos(6.28318*f1),gv=mix(pow(cs,7.),cs*cs,smoothstep(.04,.2,w1));float side=sqrt(max(0.,1.-nw.y*nw.y));",
        "nw.y-=k1*.3*sin(6.28318*f1)*(.35+.65*gv)*side;diffuseColor.rgb*=1.-.2*k1*side*gv;",
        "float fl=smoothstep(.985,.999,nw.y),f2=(vP.x+vP.z)/.14,k2=1.-smoothstep(.3,.7,fwidth(f2)),p2=(fract(f2)-.5)*2.;nw.xz+=fl*k2*.13*p2*p2*p2;",
        "normal=normalize((viewMatrix*vec4(nw,0.)).xyz);",
        "}"].join("\n"))
      .replace("#include <clearcoat_normal_fragment_begin>","#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\nclearcoatNormal=normal;\n#endif")
      .replace("#include <opaque_fragment>",["if(!gl_FrontFacing){vec3 rd=vP-uCam;float yT=uTop+uHv,t=(yT-uCam.y)/rd.y;vec3 q=uCam+rd*t;float cv=cov(q.xz);if(cv<.5){t=(uTop-uCam.y)/rd.y;q=uCam+rd*t;}",
        "float along=mix(q.z,q.z,uDir),fz=along/.13,kz=1.-smoothstep(.35,.9,fwidth(fz)),pz=abs(fract(fz)-.5)*2.;",
        "vec3 cc=diffuseColor.rgb*(cv>.5?1.18:.98)*(1.-.2*kz*pz*pz*pz);float ht=cv*heat(q.xz);cc=mix(cc,uHot*1.7+vec3(.35,.18,.08),clamp(ht,0.,1.)*.92);outgoingLight=cc;}",
        "else{float ht=heat(vP.xz)*exp(-(uTop+uHv-vP.y)*5.);outgoingLight=mix(outgoingLight,uHot*1.5+vec3(.25,.1,.05),clamp(ht,0.,1.)*.75);}","#include <opaque_fragment>"].join("\n"));};
  var solid=new T.Mesh(geo,solidM);solid.castShadow=solid.receiveShadow=true;solid.frustumCulled=false;bed.add(solid);

  /* ---- bản vẽ phát sáng ---- */
  var depthM=new T.MeshBasicMaterial({colorWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:1.2,polygonOffsetUnits:2}),depth=new T.Mesh(geo,depthM);depth.renderOrder=1;depth.frustumCulled=false;bed.add(depth);
  var holoM=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uC:{value:raw(SKY)},uA:{value:1},uMin:{value:-1},uMax:{value:99}},
    vertexShader:"varying vec3 n,v;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;y=position.y;gl_Position=projectionMatrix*p;}",
    fragmentShader:"uniform vec3 uC;uniform float uA,uMin,uMax;varying vec3 n,v;varying float y;void main(){if(y<uMin||y>uMax)discard;float d=abs(dot(normalize(n),normalize(v)));float a=.13+.5*pow(1.-d,2.4)+.1*max(0.,normalize(n).y);gl_FragColor=vec4(mix(uC,vec3(1.),.35*pow(1.-d,3.)),a*uA);}"}),holo=new T.Mesh(geo,holoM);holo.renderOrder=2;holo.frustumCulled=false;bed.add(holo);
  var wire=lines(26000,{w:2.1,c:SKY,hid:.15,core:.6}),edge=lines(9000,{w:3.4,c:INK,hid:.2,core:.64}),dimL=lines(400,{w:2.6,c:INK,hid:.35,core:.62}),pulse=lines(700,{w:6,c:INK,core:.62});
  bed.add(wire.obj,edge.obj,dimL.obj,pulse.obj);pulse.front.depthFunc=1;pulse.front.uniforms.uA.value=0;
  var secG=new T.BufferGeometry(),secP=new T.BufferAttribute(new Float32Array(3*3*32),3);secG.setAttribute("position",secP);
  var secM=new T.MeshBasicMaterial({color:SKY,transparent:true,opacity:.2,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,toneMapped:false}),sec=new T.Mesh(secG,secM);sec.renderOrder=3;sec.frustumCulled=false;bed.add(sec);

  /* ---- lưới 20 x 20 cm: vừa là giấy kẻ ô của bản vẽ, vừa là mặt bàn in ---- */
  var gridM=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uC:{value:raw(SKY)},uA:{value:1},uE:{value:0}},
    vertexShader:"varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform vec3 uC;uniform float uA,uE;varying vec2 p;float ln(vec2 q,float w){vec2 d=abs(fract(q-.5)-.5)/fwidth(q);return 1.-min(min(d.x,d.y)/w,1.);}void main(){float a=ln(p,1.1)*.3+ln(p/5.,1.6)*.5;float r=length(p)/10.;a*=mix(1.-smoothstep(.45,1.12,r),1.,uE);vec2 e=abs(abs(p)-10.)/fwidth(p);float b=1.-min(min(e.x,e.y)/1.8,1.);a=max(a,b*uE*.95);a+=.05*(1.-smoothstep(0.,1.,r))*(1.-uE);gl_FragColor=vec4(uC,a*uA);}"}),
    grid=new T.Mesh(new T.PlaneGeometry(20.2,20.2),gridM);grid.rotation.x=-Math.PI/2;grid.position.y=.012;grid.renderOrder=0;bed.add(grid);

  /* ================= máy in ================= */
  // trộn màu đặt tay để cùng một bộ shader dùng được cả lúc đục lẫn lúc mờ dần, khỏi phải dịch lại giữa chừng
  function kit(){var ms=[];return {all:ms,add:function(m){m.blending=5;m.blendSrc=204;m.blendDst=205;m.blendEquation=100;m.blendSrcAlpha=201;m.blendDstAlpha=205;ms.push(m);return m;},fade:function(v){for(var i=0;i<ms.length;i++){var m=ms[i],t=v<.995;if(m.transparent!==t&&!m.userData.t)m.transparent=t;m.opacity=(m.userData.o||1)*v;}}};}
  function std(k,c,r,mt,x){return k.add(new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:mt||0},x)));}
  function rb(w,h,d,r,m,x,y,z,g,seg){var o=new T.Mesh(new T.RoundedBoxGeometry(w,h,d,seg||4,r),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o;}
  function cyl(r1,r2,h,m,x,y,z,g,ax,n){var o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n||40),m);o.position.set(x,y,z);if(ax==="z")o.rotation.x=Math.PI/2;if(ax==="x")o.rotation.z=Math.PI/2;o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
  var kp=kit(),mShell=std(kp,"#eaf2fb",.38),mShell2=std(kp,"#c5d8ee",.45),mNavy=std(kp,"#14235c",.5,.1),mPlate=std(kp,"#101f55",.7,.0,{envMapIntensity:.45}),mAlu=std(kp,"#c4d2e6",.3,.85),mDark=std(kp,"#0b1538",.6,.2),mBrass=std(kp,"#d9a441",.28,.9),mSpool=std(kp,PLA,.4),
    mLed=kp.add(new T.MeshBasicMaterial({color:SKY,toneMapped:false}));
  var prn=new T.Group(),bedP=new T.Group(),gan=new T.Group(),hd=new T.Group(),bar,fan=new T.Group(),spool=new T.Group();prn.add(gan);gan.add(hd);
  function makeFrame(){
  rb(20.9,.34,20.9,.16,mPlate,0,-.2,0,bedP);rb(19,.5,19,.2,mDark,0,-.62,0,bedP);rb(4.6,.34,1.3,.16,mPlate,0,-.175,10.9,bedP);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(a){cyl(.42,.42,.5,mAlu,a[0]*8.6,-1,a[1]*8.6,bedP,null,24);});
  rb(27.6,2.7,16.4,.85,mShell,0,-2.95,-1,prn,6);rb(27.7,.42,16.5,.2,mShell2,0,-3.35,-1,prn);
  [-5.2,5.2].forEach(function(x){cyl(.26,.26,20,mAlu,x,-1.38,-1,prn,"z",20);});
  [[-11,-7],[11,-7],[-11,5],[11,5]].forEach(function(a){cyl(1.1,.95,.5,mDark,a[0],-4.5,a[1],prn,null,28);});
  rb(5.2,1.5,.2,.1,mDark,9.2,-2.6,7.22,prn);var barBg=rb(4.2,.26,.06,.03,mNavy,9.2,-2.86,7.34,prn);barBg.castShadow=false;
  bar=new T.Mesh(new T.PlaneGeometry(1,.26),mLed);bar.position.set(9.2,-2.86,7.39);prn.add(bar);
  cyl(.62,.66,.5,mShell2,4.9,-2.6,7.4,prn,"z");
  [-1,1].forEach(function(k){var x=k*12.6;rb(1.9,20.2,1.9,.22,mShell,x,8.1,-3.2,prn);rb(.5,19.2,.1,.04,mNavy,x,8.1,-2.23,prn);cyl(.2,.2,19,mAlu,x-k*1.45,8.1,-3.2,prn,null,16);rb(2.7,.9,2.7,.25,mShell2,x,-1.1,-3.2,prn);});
  rb(27.3,1.5,1.9,.3,mShell,0,18.6,-3.2,prn);
  // trục ngang
  rb(26.2,1.5,1.3,.22,mAlu,0,0,-3.2,gan);rb(25.2,.42,.12,.05,mNavy,0,.28,-2.52,gan);rb(25.2,.16,.12,.05,mDark,0,-.36,-2.52,gan);
  [-1,1].forEach(function(k){rb(3,2.9,2.8,.4,mShell2,k*12.4,0,-3.1,gan);cyl(.32,.32,.2,mAlu,k*12.4,.6,-1.68,gan,"z",20);cyl(.32,.32,.2,mAlu,k*12.4,-.6,-1.68,gan,"z",20);});
  cyl(.95,.95,1.5,mDark,-14.5,.1,-3.1,gan,"x",32);}
  // đầu in: gốc tọa độ là mũi phun
  var TIP=4.3; // khoảng cách từ mũi phun tới trục ngang
  function makeHead(){
  rb(4.3,4.5,3.3,.75,mShell,0,4.35,.05,hd,6);rb(3.2,2.4,1.4,.3,mNavy,0,4.3,-1.9,hd);rb(3.1,.8,2.5,.3,mShell2,0,1.95,.05,hd);
  var fanR=new T.Mesh(new T.TorusGeometry(1.36,.13,14,56),mShell2);fanR.position.set(0,4.55,1.74);hd.add(fanR);cyl(1.32,1.32,.12,mDark,0,4.55,1.68,hd,"z",48).castShadow=false;
  fan.position.set(0,4.55,1.78);hd.add(fan);(function(){var sh=new T.Shape();sh.moveTo(.24,-.12);sh.quadraticCurveTo(.8,-.42,1.16,-.1);sh.quadraticCurveTo(1.18,.2,1.02,.34);sh.quadraticCurveTo(.6,.02,.24,.16);var g=new T.ShapeGeometry(sh,8);for(var i=0;i<7;i++){var b=new T.Mesh(g,mShell2);b.rotation.z=i/7*Math.PI*2;fan.add(b);}
    cyl(.32,.32,.1,mNavy,0,0,.02,fan,"z",28);})();
  rb(1.5,.1,.06,.03,mLed,0,2.62,1.74,hd).castShadow=false;
  rb(1.1,.75,1.3,.12,mAlu,0,1.25,0,hd);cyl(.42,.42,.22,mBrass,0,.76,0,hd,null,6);cyl(.36,.09,.66,mBrass,0,.33,0,hd,null,32);cyl(.42,.5,.8,mShell2,0,6.85,-.3,hd,null,28);}
  // ảnh vẽ một lần thì vẽ bằng CPU (willReadFrequently), khỏi bắt card đồ họa dịch thêm bút vẽ giữa lúc trang đang cuộn
  var CPU={willReadFrequently:true};
  // quầng nóng ở mũi phun
  function blob(stops){var c=document.createElement("canvas");c.width=c.height=128;var g=c.getContext("2d",CPU),r=g.createRadialGradient(64,64,0,64,64,64);stops.forEach(function(a){r.addColorStop(a[0],a[1]);});g.fillStyle=r;g.fillRect(0,0,128,128);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
  var hotM=new T.SpriteMaterial({map:blob([[0,"rgba(255,236,214,1)"],[.12,"rgba(255,150,105,.85)"],[.4,"rgba(248,80,63,.28)"],[1,"rgba(248,80,63,0)"]]),transparent:true,depthWrite:false,toneMapped:false}),hot=new T.Sprite(hotM);hot.scale.setScalar(2.4);hot.renderOrder=5;hd.add(hot);
  // cuộn nhựa bên phải
  function makeSpool(){spool.position.set(16.7,9.6,-1.2);spool.scale.setScalar(.9);prn.add(spool);rb(4.2,1,1,.3,mShell2,14.9,9.6,-3.2,prn);cyl(.5,.5,3,mAlu,16.7,9.6,-2,prn,"z",24);
    var sh=new T.Shape();sh.absarc(0,0,3.25,0,Math.PI*2);var h=new T.Path();h.absarc(0,0,.75,0,Math.PI*2,true);sh.holes.push(h);for(var i=0;i<5;i++){var a=i/5*Math.PI*2,q=new T.Path();q.absarc(Math.cos(a)*1.55,Math.sin(a)*1.55,.48,0,Math.PI*2,true);sh.holes.push(q);}
    var g=new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:48});[-1.05,.89].forEach(function(z){var m=new T.Mesh(g,mShell);m.position.z=z;m.castShadow=true;spool.add(m);});
    var pf=[],n=60;for(i=0;i<=n;i++){pf.push(new T.Vector2(2.62+.06*Math.abs(Math.sin(i/n*Math.PI*9)),-.85+1.7*i/n));}var l=new T.Mesh(new T.LatheGeometry(pf,72),mSpool);l.rotation.x=Math.PI/2;l.castShadow=true;spool.add(l);cyl(1,1,1.9,mShell2,0,0,0,spool,"z",40);}
  // ống dẫn nhựa: uốn trong shader theo đầu in
  var tubeU={p0:{value:V(0,0,0)},p1:{value:V(0,0,0)},p2:{value:V(0,0,0)},p3:{value:V(0,0,0)},uC:{value:raw("#dcebf9")},uA:{value:1}};
  var tube=new T.Mesh(new T.CylinderGeometry(1,1,1,12,64,true),new T.ShaderMaterial({transparent:true,uniforms:tubeU,
    vertexShader:"uniform vec3 p0,p1,p2,p3;varying vec3 n;vec3 bz(float t){float u=1.-t;return u*u*u*p0+3.*u*u*t*p1+3.*u*t*t*p2+t*t*t*p3;}void main(){float t=clamp(position.y+.5,0.,1.);vec3 c=bz(t),d=normalize(bz(min(1.,t+.01))-bz(max(0.,t-.01)));vec3 a=normalize(cross(d,vec3(0.,0.,1.))),b=cross(a,d);n=a*position.x+b*position.z;gl_Position=projectionMatrix*viewMatrix*vec4(c+n*.17,1.);}",
    fragmentShader:"uniform vec3 uC;uniform float uA;varying vec3 n;void main(){float l=.55+.45*max(0.,dot(normalize(n),normalize(vec3(.4,.8,.5))));gl_FragColor=vec4(uC*l,.9*uA);}"}));tube.frustumCulled=false;prn.add(tube);

  /* ================= bàn làm việc, điện thoại, dây sạc ================= */
  var kd=kit(),desk=new T.Group(),DX=-.9,DZ=-1.1;
  var mDesk=std(kd,"#dfeaf7",.55),mEdge=std(kd,"#9fbfe4",.6),mCab=std(kd,"#f6fafe",.45),mMet=std(kd,"#c9d6e8",.25,.9),mBody=std(kd,"#101c48",.28,.55),mGlass=std(kd,"#050a1e",.12,.1),mPaper=std(kd,"#f8fbfe",.8),mBook=std(kd,"#1c3070",.85,0,{envMapIntensity:.4});
  function makeDesk(){[[12.6,.34,mDesk,-.0],[12.35,.42,mEdge,-.34]].forEach(function(q){var R=q[0],h=q[1],k=.14,pf=[new T.Vector2(0,0)];for(var i=0;i<=8;i++){var a=Math.PI/2*(1-i/8);pf.push(new T.Vector2(R-k+Math.cos(a)*k,-k+Math.sin(a)*k));}for(i=0;i<=8;i++){a=-Math.PI/2*i/8;pf.push(new T.Vector2(R-k+Math.cos(a)*k,-h+k+Math.sin(a)*k));}pf.push(new T.Vector2(0,-h));
    var m=new T.Mesh(new T.LatheGeometry(pf.reverse(),128),q[2]);m.position.set(DX,q[3],DZ);m.castShadow=m.receiveShadow=true;desk.add(m);});}
  var gobM=new T.MeshBasicMaterial({map:blob([[0,"rgba(4,10,36,.62)"],[.55,"rgba(4,10,36,.3)"],[1,"rgba(4,10,36,0)"]]),transparent:true,depthWrite:false,toneMapped:false}),gob=new T.Mesh(new T.PlaneGeometry(31,21),gobM);gob.rotation.x=-Math.PI/2;gob.renderOrder=-1;scene.add(gob);
  // logo TDU vẽ từ nét thật
  function logo(g,x,y,r,onNavy){var D=window.TDU_LOGO;if(!D)return;var k=r/D.rOut;g.save();g.translate(x,y);g.scale(k,k);
    if(!onNavy){g.fillStyle="#fff";g.beginPath();g.arc(0,0,D.rOut,0,7);g.fill();}
    g.fillStyle=onNavy?"#f6fafe":D.colors.navy;g.beginPath();g.arc(0,0,D.rOut,0,7);g.arc(0,0,D.rIn-5,0,7,true);g.fill();
    function draw(list,c){g.fillStyle=c;g.beginPath();list.forEach(function(q){q.p.forEach(function(p,i){i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);});g.closePath();});g.fill("evenodd");}
    var w="#f6fafe";draw(D.text,onNavy?w:D.colors.navy);draw(D.star,onNavy?w:D.colors.navy);draw(D.ray,onNavy?"#8cc9f6":D.colors.blue);draw(D.sun,D.colors.red);draw(D.globe,onNavy?"#8cc9f6":D.colors.blue);draw(D.book,onNavy?w:D.colors.navy);g.restore();}
  function tex(w,h,fn){var c=document.createElement("canvas");c.width=w;c.height=h;var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.redraw=function(){var g=c.getContext("2d",CPU);g.clearRect(0,0,w,h);fn(g,w,h);t.needsUpdate=true;};return t;}
  function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
  var chO,phone=new T.Group();desk.add(phone);
  var scr=tex(640,1360,function(g,w,h){ // bình minh nhìn từ quỹ đạo
    var b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,"#0a1236");b.addColorStop(.34,"#17307a");b.addColorStop(.52,"#3f82c8");b.addColorStop(.62,"#b9defa");g.fillStyle=b;g.fillRect(0,0,w,h);
    var R=1500,cy=h*.655+R,cx=w/2,sy=h*.655-26;
    g.save();g.translate(cx,sy);for(var i=0;i<8;i++){var a=-Math.PI+(i+.5)/8*Math.PI,q=g.createLinearGradient(0,0,Math.cos(a)*520,Math.sin(a)*520);q.addColorStop(0,"rgba(255,255,255,.55)");q.addColorStop(1,"rgba(165,214,250,0)");g.fillStyle=q;g.beginPath();g.moveTo(Math.cos(a-.035)*140,Math.sin(a-.035)*140);g.lineTo(Math.cos(a-.06)*560,Math.sin(a-.06)*560);g.lineTo(Math.cos(a+.06)*560,Math.sin(a+.06)*560);g.lineTo(Math.cos(a+.035)*140,Math.sin(a+.035)*140);g.fill();}
    var hl=g.createRadialGradient(0,0,60,0,0,330);hl.addColorStop(0,"rgba(255,226,205,.95)");hl.addColorStop(.35,"rgba(255,170,130,.42)");hl.addColorStop(1,"rgba(255,170,130,0)");g.fillStyle=hl;g.fillRect(-w,-w,2*w,2*w);
    g.fillStyle="#f0382b";g.beginPath();g.arc(0,0,104,0,7);g.fill();g.restore();
    g.save();g.beginPath();g.arc(cx,cy,R,0,7);g.clip();var e=g.createLinearGradient(0,h*.65,0,h);e.addColorStop(0,"#5aa7e6");e.addColorStop(.08,"#24519f");e.addColorStop(.5,"#13225c");e.addColorStop(1,"#0a1236");g.fillStyle=e;g.fillRect(0,0,w,h);
    g.strokeStyle="rgba(165,214,250,.34)";g.lineWidth=2.5;[-520,-300,-120,0,120,300,520].forEach(function(o){g.beginPath();g.moveTo(cx+o*.55,h*.64);g.quadraticCurveTo(cx+o*1.1,h*.8,cx+o*1.5,h);g.stroke();});[.71,.78,.88].forEach(function(k,i){g.beginPath();g.arc(cx,h*k+R*(1-i*.14),R*(1-i*.14),0,7);g.stroke();});g.restore();
    g.strokeStyle="rgba(255,255,255,.85)";g.lineWidth=5;g.beginPath();g.arc(cx,cy,R,-Math.PI/2-.3,-Math.PI/2+.3);g.stroke();
    logo(g,cx,212,92);g.textAlign="center";g.fillStyle="#fff";g.font="700 150px Archivo,'Archivo N','Segoe UI',sans-serif";g.fillText("6:00",cx,480);
    g.fillStyle="#050a1e";rr(g,cx-72,34,144,34,17);g.fill();});
  var chT=tex(512,128,function(g,w,h){g.fillStyle="rgba(10,18,54,.78)";rr(g,46,16,w-92,96,48);g.fill();g.fillStyle="#a5d6fa";g.beginPath();g.moveTo(134,34);g.lineTo(100,70);g.lineTo(120,70);g.lineTo(112,96);g.lineTo(146,58);g.lineTo(126,58);g.closePath();g.fill();g.fillStyle="#fff";g.font="650 50px Archivo,'Archivo N','Segoe UI',sans-serif";g.textAlign="left";g.textBaseline="middle";g.fillText("Đang sạc",168,66);});
  var logoT=tex(512,512,function(g){logo(g,256,256,236,true);}),logoM=kd.add(new T.MeshStandardMaterial({map:logoT,transparent:true,roughness:.6}));logoM.userData.t=1;
  var scrM=kd.add(new T.MeshBasicMaterial({map:scr,toneMapped:false})),chM=new T.MeshBasicMaterial({map:chT,transparent:true,toneMapped:false,depthWrite:false});
  function makeScreen(){scr.redraw();chT.redraw();logoT.redraw();
    if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load("700 40px Archivo","6:00"),document.fonts.load("650 40px Archivo","Đang sạc")]).then(function(){scr.redraw();chT.redraw();kick();},function(){});}
  function rrShape(w,h,r){var q=new T.Shape(),x=-w/2,y=-h/2;q.moveTo(x+r,y);q.lineTo(x+w-r,y);q.absarc(x+w-r,y+r,r,-Math.PI/2,0);q.lineTo(x+w,y+h-r);q.absarc(x+w-r,y+h-r,r,0,Math.PI/2);q.lineTo(x+r,y+h);q.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);q.lineTo(x,y+r);q.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return q;}
  function uvFit(g,w,h){var p=g.attributes.position,u=g.attributes.uv;for(var i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g;}
  function makePhone(){var g=new T.ExtrudeGeometry(rrShape(6.9,14.7,.95),{depth:.5,bevelEnabled:true,bevelSize:.15,bevelThickness:.15,bevelSegments:5,curveSegments:14});g.translate(0,0,-.25);var b=new T.Mesh(g,mBody);b.castShadow=b.receiveShadow=true;phone.add(b);
    var gl=new T.Mesh(new T.ShapeGeometry(rrShape(6.92,14.72,.96),14),mGlass);gl.position.z=.402;phone.add(gl);
    rb(.09,1.5,.22,.04,mMet,3.62,2.6,0,phone);rb(.09,.8,.22,.04,mMet,-3.62,3.6,0,phone);
    var cam=new T.Group();cam.position.set(-1.7,5.5,-.4);phone.add(cam);rb(2.5,2.5,.24,.11,mBody,0,0,-.06,cam);[[-.55,.55],[.55,-.55]].forEach(function(a){cyl(.48,.48,.22,mGlass,a[0],a[1],-.18,cam,"z",28);});
    var scrO=new T.Mesh(uvFit(new T.ShapeGeometry(rrShape(6.56,14.36,.8),14),6.56,14.36),scrM);scrO.position.z=.41;phone.add(scrO);
    chO=new T.Mesh(new T.PlaneGeometry(6,1.5),chM);chO.position.set(0,-4.7,.43);chO.renderOrder=2;phone.add(chO);
    // đầu sạc
    rb(.95,1.55,.52,.2,mCab,0,-.02,0,plug);cyl(.24,.2,.55,mCab,0,-1,0,plug,null,20);rb(.78,.62,.24,.11,mMet,0,1.02,0,plug);}
  var plug=new T.Group();desk.add(plug);
  var CS=170,cabO=new T.Mesh(new T.BufferGeometry(),mCab);cabO.castShadow=cabO.receiveShadow=true;cabO.frustumCulled=false;desk.add(cabO);var cabC=null,cabOld=false;
  // sổ tay bìa navy có logo, bút
  function makeBook(){var b=new T.Group();b.position.set(-8.7,0,-1.9);b.rotation.y=.5;b.scale.setScalar(.64);desk.add(b);rb(8.4,.18,11.6,.08,mBook,0,.1,0,b);rb(8,.8,11.2,.08,mPaper,.12,.58,0,b);rb(8.4,.18,11.6,.08,mBook,0,1.07,0,b);rb(.3,1.14,11.6,.14,mBook,-4.08,.58,0,b);
    var d=new T.Mesh(new T.PlaneGeometry(4.6,4.6),logoM);d.rotation.x=-Math.PI/2;d.position.set(.1,1.175,-.6);b.add(d);
    var p=new T.Group();p.position.set(2.7,1.36,.6);p.rotation.y=-.12;b.add(p);cyl(.2,.2,8,mCab,0,0,0,p,"z",24);cyl(.2,.05,.8,mMet,0,0,4.4,p,"z",24).rotation.x=Math.PI/2;cyl(.205,.205,.9,mBook,0,0,-3.9,p,"z",24);}

  /* ================= dựng lại khi đổi tham số ================= */
  function topOf(S){var m=0,b,i;for(b=0;b>-.4;b-=.02){var lo=LEN-.4,hi=LEN+.2;for(i=0;i<16;i++){var a=(lo+hi)/2;if(S.f(0,YJ+a*S.s+b*S.c,S.zJ-a*S.c+b*S.s)<0)lo=a;else hi=a;}m=Math.max(m,YJ+lo*S.s+b*S.c);}return m;}
  var S=null,H=0,tmp=V(0,0,0),tmp2=V(0,0,0),pend=false,plans={};
  function cm(v){return vn(v,1).replace(",0","");}
  function layers(){return Math.round(H/LAYER);}
  function K(){return H/HV;}
  function seg(o,a,b){o.push(a.x,a.y,a.z,b.x,b.y,b.z);}
  function dimPos(Q){var S=shape(Q),o={};o.zg=S.zJ+YJ/Math.tan(S.th);o.x=S.hw+.55;o.R=7.6;o.ang=V(o.x,o.R*S.s,o.zg-o.R*S.c);o.wid=V(S.hw,.03,S.hd+1.1);o.S=S;return o;}
  function rebuild(fast){var Q=shape(P);M.build(Q,fast?.2:.125,fast);dress(Q,fast);}
  function dress(Q,fast){pend=false;S=Q;H=topOf(S);S.D=M.D;
    gp.needsUpdate=gn.needsUpdate=gi.needsUpdate=true;geo.setDrawRange(0,M.ni);plans={};
    // nét bản vẽ: ô 1 cm theo chiều ngang và chiều cao, cộng đường bao
    var o=[],i,at=[];for(i=-Math.floor(S.hw-.3);i<=S.hw-.3;i++)at.push(i+.0007);contour(M,o,function(x){return x;},at);
    at=[];for(i=1;i<H;i++)at.push(i+.0007);contour(M,o,function(x,y){return y;},at);wire.set(o);
    o=[];contour(M,o,function(x){return x;},fast?[-S.hw+.13,S.hw-.13]:[-S.hw+.05,S.hw-.05]);contour(M,o,function(x,y,z){return (z-S.zJ)*S.s+(y-YJ)*S.c;},[-TB/2+.0003,1.42]);contour(M,o,function(x,y){return y;},[.25]);edge.set(o);
    // đường kích thước
    var d=dimPos(P);o=[];var g=V(d.x,.03,d.zg),n=26,p=secP.array,r=4.1,x=d.x;seg(o,g,d.ang);seg(o,g,V(x,.03,d.zg-r-1.6));
    for(i=0;i<n;i++){var a1=S.th*i/n,a2=S.th*(i+1)/n;tmp.set(x,.03+r*Math.sin(a1),d.zg-r*Math.cos(a1));tmp2.set(x,.03+r*Math.sin(a2),d.zg-r*Math.cos(a2));seg(o,tmp,tmp2);p.set([x,.03,d.zg,tmp.x,tmp.y,tmp.z,tmp2.x,tmp2.y,tmp2.z],i*9);}
    secG.setDrawRange(0,n*3);secP.needsUpdate=true;
    var zw=S.hd+1.1,hw=S.hw;seg(o,V(-hw,.03,zw),V(hw,.03,zw));[-hw,hw].forEach(function(q){seg(o,V(q,.03,S.hd+.25),V(q,.03,zw+.4));});
    var zt=S.zJ-LEN*S.c,xh=-hw-.9;seg(o,V(xh,.03,zw),V(xh,H,zw));seg(o,V(xh-.35,.03,zw),V(xh+.35,.03,zw));seg(o,V(xh-.35,H,zw),V(xh+.35,H,zw));seg(o,V(xh,H,zw),V(xh,H,zt));seg(o,V(xh,H,zt),V(-hw+1.2,H,zt));
    if(S.slot){S.at(1.15,1.42,0,tmp);seg(o,V(-SLOT,tmp.y,tmp.z),V(SLOT,tmp.y,tmp.z));[-1,1].forEach(function(k){seg(o,V(k*SLOT,tmp.y-.22,tmp.z),V(k*SLOT,tmp.y+.22,tmp.z));});}
    dimL.set(o);
    // điện thoại, dây
    phone.rotation.x=-(Math.PI/2-S.th);plug.rotation.x=phone.rotation.x;if(stage===2||A.dsk>0)cable();else cabOld=true;
    // chữ
    oA.textContent=P.ang+" độ";oW.textContent=vn(P.w,1)+" cm";nH.textContent=vn(H,1)+" cm";nD.textContent=vn(S.D,1)+" cm";nW.textContent=vn(P.w,1)+" cm";nL.textContent=layers();
    lay.max=layers();
    L.ang.textContent="Nghiêng "+P.ang+" độ";L.wid.textContent="Rộng "+cm(P.w)+" cm";L.hei.textContent="Cao "+vn(H,1)+" cm";L.slot.textContent="Rãnh "+vn(SLOT*2,1)+" cm";L.bed.textContent="Bàn in 20 x 20 cm";
    wAng.firstChild.textContent="nghiêng "+P.ang+" độ";wWid.firstChild.textContent="rộng "+cm(P.w)+" cm";sWid.hidden=Math.abs(P.w-DEF.w)<.05;sSlot.hidden=!P.slot;tg.setAttribute("aria-checked",P.slot);
    if(stage===1&&!playing)syncPrint();
  }
  var fineT=0;
  function setP(k,v){if(P[k]===v)return;need();P[k]=v;if(k==="ang")rA.set(v);if(k==="w")rW.set(v);var f=stage===1?prog/K():0;pend=f;clearTimeout(fineT);
    if(k==="slot"){rebuild();if(stage===1)prog=f*K();words();if(stage===2)seat();kick();return;}
    if(!setP.q){setP.q=1;requestAnimationFrame(function(){setP.q=0;rebuild(true);if(stage===1)prog=f*K();syncPrint();kick();});}
    fineT=setTimeout(function(){var q=stage===1?prog/K():0;rebuild();if(stage===1)prog=q*K();syncPrint();words(cur);kick();},140);}

  /* ================= đường chạy của đầu in ================= */
  function plan(k){if(plans[k])return plans[k];var y=Math.min(H-.03,(k+.5)*HV),f=S.f,z,x,z1=99,z2=-99,xs=[0,.35,.9,1.6,S.hw*.55,S.hw-.7,S.hw-.25];
    for(z=-S.hd-.1;z<S.hd+.1;z+=.06)for(x=0;x<xs.length;x++)if(f(xs[x],y,z)<0){if(z<z1)z1=z;if(z>z2)z2=z;break;}
    if(z1>z2){z1=0;z2=.1;}
    var n=CN.clamp(Math.round((z2-z1)/.8),2,8),st=(z2-z1+.06)/n,dir=k%2?-1:1,first=dir>0?z1+st/2:z2-st/2,mv=[],t=0,cx=null,cz=null,sx=1;
    for(var i=0;i<n;i++){z=first+dir*st*i;var iv=[],a=null;for(x=0;x<=S.hw+.1;x+=.08){var q=f(x,y,z)<0;if(q&&a===null)a=x;if(!q&&a!==null){iv.push([a,x-.04]);a=null;}}
      if(!iv.length)continue;var all=[];iv.forEach(function(v){if(v[0]===0)all.push([-v[1],v[1]]);else all.push([-v[1],-v[0]],[v[0],v[1]]);});all.sort(function(p,q){return(p[0]-q[0])*sx;});
      var s0=sx>0?all[0][0]:all[0][1];
      all.forEach(function(v){var A=sx>0?v[0]:v[1],B=sx>0?v[1]:v[0];if(cx!==null){var tr=Math.abs(A-cx)+Math.abs(z-cz),dt=tr/80+.012;mv.push({t:t,d:dt,x0:cx,z0:cz,x1:A,z1:z,r:i,sx:sx,s:s0,e:0});t+=dt;}
        var d2=Math.abs(B-A)/36+.015;mv.push({t:t,d:d2,x0:A,z0:z,x1:B,z1:z,r:i,sx:sx,s:s0,e:1});t+=d2;cx=B;cz=z;});sx=-sx;}
    if(!mv.length)mv.push({t:0,d:.3,x0:0,z0:0,x1:.1,z1:0,r:0,sx:1,s:0,e:1}),t=.3;
    return plans[k]={mv:mv,T:t,z0:first,st:st,dir:dir};}

  /* ================= trạng thái ================= */
  var prog=0,playing=false,done=false,scrub=0,phOn=true,wait=0;
  var A={hol:1,dim:1,prn:0,dsk:0,fill:0,cab:0,ph:0,chg:0,scan:0,pul:0},cancel=null,nz={x:0,y:0,z:0},bedZ=0;
  var ez=CN.ease;
  function to(B,win,dur,end){if(cancel)cancel();var F={};for(var k in B)F[k]=A[k];
    cancel=CN.tween({dur:dur,ease:function(t){return t;},step:function(t){for(var k in B){var w=win[k]||[0,1],q=CN.clamp((t*dur-w[0])/(w[1]-w[0]),0,1);if(t===1)q=1;A[k]=CN.lerp(F[k],B[k],(w[2]||ez.inOut)(q));}kick();},done:function(){cancel=null;if(end)end();}});}
  function reserve(){var a=sWid.hidden,b=sSlot.hidden;say.style.minHeight="";sWid.hidden=sSlot.hidden=false;var h=say.offsetHeight;sWid.hidden=a;sSlot.hidden=b;say.style.minHeight=h+"px";} // chừa chỗ để câu lệnh dài ra không đẩy trang
  function kick(){apply();if(!running)s.draw();}
  var running=false;

  function syncPrint(){if(stage!==1)return;var n=layers(),v=CN.clamp(Math.round(prog/K()*n),0,n);if(+lay.value!==v||!syncPrint.o)lay.set(v);syncPrint.o=1;layT.textContent="Lớp "+v+" trên "+n;
    play.textContent=!CN.moving?(v>=n?"In lại từ đầu":"In thêm 50 lớp"):done||v>=n?"In lại từ đầu":playing?"Tạm dừng":"In tiếp";bar.scale.x=Math.max(.001,4.2*v/n);bar.position.x=9.2-2.1+2.1*v/n;}
  function onPlay(){var n=layers();if(!CN.moving){prog=prog>=K()-.01?0:Math.min(K(),prog+50/n*K());done=prog>=K();syncPrint();kick();return;}
    if(done||prog>=K()){prog=0;done=false;playing=true;}else playing=!playing;syncPrint();kick();}
  function onLift(){phOn=!phOn;var v=fitView(2);s.view(phOn?{dist:v.dist,target:v.target}:{dist:v.dist*1.2,target:[-.7,8.7,0]},1.1);seat();}
  function seat(){lift.textContent=phOn?"Nhấc điện thoại ra":"Đặt điện thoại vào";words();to({ph:phOn?1:0,chg:phOn?1:0,cab:1},phOn?{ph:[0,.8,ez.out],chg:[.75,1.2]}:{chg:[0,.25],ph:[.1,.9]},1.2);}

  var cur=null;
  function words(w){cur=w||null;var t,W=cm(P.w),D=S?cm(S.D):"";[["ang",wAng],["wid",wWid],["slot",wSlot],["bed",wBed]].forEach(function(a){a[1].classList.toggle("on",a[0]===w);});
    if(w){t={ang:"Cụm “nghiêng "+P.ang+" độ” thành góc giữa lưng giá và mặt bàn.",wid:"Cụm “rộng "+W+" cm” thành bề ngang của cả giá.",slot:"Cụm “có rãnh luồn dây sạc” thành khe hở giữa gờ chặn và vòm dưới chân, để đầu cắm và dây chui qua.",bed:"Cụm “khổ 20 cm” báo cho Claude biết bàn in rộng chừng nào. Giá này rộng "+W+" cm, sâu "+D+" cm nên nằm gọn."}[w];tell.textContent=t;return;}
    if(stage===0)t=P.slot?"Mỗi cụm chữ gạch chân trong câu lệnh là một chi tiết trên mô hình. Bấm vào để xem nó nằm ở đâu.":"Bạn vừa bỏ cụm “có rãnh luồn dây sạc”. Gờ chặn giờ liền một dải, không còn chỗ cho đầu cắm.";
    else if(stage===1)t="Máy phun nhựa nóng thành từng lớp mỏng, chồng từ dưới lên. Vật rộng "+W+" cm, sâu "+D+" cm nên nằm gọn trên bàn in 20 x 20 cm.";
    else t=P.slot?(phOn?"Điện thoại tựa đúng góc "+P.ang+" độ, dây sạc luồn qua rãnh rồi ra phía sau.":"Nhấc máy ra, bạn thấy đầu sạc chờ sẵn trong rãnh."):"Không có rãnh thì gờ chặn che mất cổng sạc, dây đành nằm ngoài. Thiếu một cụm chữ trong câu lệnh là thiếu một chi tiết trên vật thật.";
    if(tell.textContent!==t)tell.textContent=t;}

  function go(n,v){need();if(n!==stage||v){btns.forEach(function(b,i){b.setAttribute("aria-pressed",i===n?"true":"false");});}
    var was=stage;stage=n;root.dataset.st=n;words();s.view(v||fitView(n),was===n?.9:1.5);
    if(was===n&&!first)return;first=false;
    
    if(n===0){playing=false;to({hol:1,dim:1,prn:0,dsk:0,fill:0,cab:0,ph:0,chg:0,scan:1},{prn:[0,.6],dsk:[.1,.7],fill:[.3,1.2],hol:[.2,1],dim:[1,1.6],ph:[0,.5],chg:[0,.2],cab:[0,.5],scan:[0,1.5,ez.out]},1.6);}
    if(n===1){if(prog>=K()-.01||was!==1&&prog<.01||done){prog=0;done=false;}playing=CN.moving;wait=1.1;if(!CN.moving&&prog===0)prog=K()*.55;syncPrint();
      to({hol:.55,dim:0,prn:1,dsk:0,fill:0,cab:0,ph:0,chg:0,scan:1},{dim:[0,.4],prn:[.25,1.2,ez.out],dsk:[0,.6],fill:[0,.8],ph:[0,.5],chg:[0,.2],cab:[0,.5],scan:[0,.6]},1.3);}
    if(n===2){if(cabOld||!cabC){cabOld=false;cable();}playing=false;phOn=true;lift.textContent="Nhấc điện thoại ra";A.fill=was===1?Math.min(1,prog/K()):A.fill;
      to({hol:0,dim:0,prn:0,dsk:1,fill:1,cab:1,ph:1,chg:1,scan:1},{dim:[0,.4],hol:[.2,1],prn:[0,.7],dsk:[.45,1.15,ez.out],fill:[0,1.1],cab:[1.1,2.2],ph:[1.9,2.9,ez.out],chg:[2.8,3.4]},3.4);}
    lay.tabIndex=play.tabIndex=n===1?0:-1;}
  var first=true;
  function look(n,v,what){go(n,narrow?Object.assign({},v,{dist:v.dist*1.08}):v);words(what);A.pul=1;if(pulT)pulT();var o=[],i;
    if(what==="bed"){[[-10,-10,10,-10],[10,-10,10,10],[10,10,-10,10],[-10,10,-10,-10]].forEach(function(q){o.push(q[0],.04,q[1],q[2],.04,q[3]);});}
    if(what==="ang"){var d=dimPos(P);seg(o,V(d.x,.03,d.zg),d.ang);seg(o,V(d.x,.03,d.zg),V(d.x,.03,d.zg-5.7));}
    if(what==="wid")seg(o,V(-S.hw,.03,S.hd+1.1),V(S.hw,.03,S.hd+1.1));
    if(what==="slot"){[-1,1].forEach(function(k){var q=[[.75,1.42],[-.3,1.62],[-.7,1.5]].map(function(a){return S.at(a[0],a[1],k*SLOT,V(0,0,0)).clone();});seg(o,q[0],q[1]);seg(o,q[1],q[2]);
      var a=S.at(-.75,0,k*SLOT,V(0,0,0)).clone(),b=V(k*SLOT,HB+.06,S.zJ+S.foot);seg(o,a,b);seg(o,V(k*.24,HB,S.zJ+S.foot-.5),V(k*.24,HB,-S.hd+.1));});
      for(i=0;i<16;i++){var u1=Math.PI*i/16,u2=Math.PI*(i+1)/16;var p1=S.at(-.75+.7*Math.sin(u1),0,.7*Math.cos(u1),V(0,0,0)).clone(),p2=S.at(-.75+.7*Math.sin(u2),0,.7*Math.cos(u2),V(0,0,0)).clone();seg(o,p1,p2);}}
    pulse.set(o);pulT=CN.tween({dur:2.6,ease:function(t){return t;},step:function(t){A.pul=CN.moving?(1-t)*(.55+.45*Math.cos(t*Math.PI*6)):0;pulse.front.uniforms.uA.value=Math.max(0,A.pul);kick();}});}
  var pulT=null,narrow=false,sized=false;
  function fitView(n){var v=Object.assign({},VIEW[n]);if(narrow){if(n===1){v.dist=52;v.target=[1.1,5.6,0];}if(n===2)v.dist=44;if(n===0)v.dist=31;}return v;}

  function cable(){if(!S)return;var a=[],E,u=V(0,S.s,-S.c),n=V(0,S.c,S.s),J=V(0,YJ,S.zJ);
    if(S.slot){E=J.clone().addScaledVector(n,.45).addScaledVector(u,-.86);cable.end=E;var B=E.clone().addScaledVector(u,-1.22),zf=S.zJ+S.foot,ap=Math.max(B.z,zf)+.42,yg=HB+.02-.06;
      a=[V(8.9,-4.5,-11.9),V(8.8,-1.2,-11.7),V(7.7,.15,-10),V(5.6,.17,-8.6),V(2.6,.17,-S.hd-2.6),V(.35,.2,-S.hd-1.1),V(0,yg-.05,-S.hd+.15),V(0,yg,-S.hd*.45),V(0,yg,zf-1.1),V(0,yg+.02,zf-.15),V(0,yg+.26,ap),V(0,(yg+B.y)/2+.22,ap+.12),B.clone().addScaledVector(u,-.12),B.clone().addScaledVector(u,.25)];}
    else{E=V(S.hw+3.4,.27,5.2);cable.end=E;var q=V(.35,0,.94).normalize();cable.dir=q;a=[V(8.9,-4.5,-11.9),V(8.8,-1.2,-11.7),V(7.7,.15,-10),V(7.6,.17,-7.6),V(S.hw+3.9,.17,-4.6),V(S.hw+1.7,.17,-1.2),V(S.hw+1.9,.17,2),E.clone().addScaledVector(q,-1.3).setY(.2),E.clone().addScaledVector(q,-.9)];}
    cabC=new T.CatmullRomCurve3(a,false,"centripetal");cabO.geometry.dispose();cabO.geometry=new T.TubeGeometry(cabC,CS,.165,10);}

  /* ================= áp trạng thái vào cảnh ================= */
  var prShadow=null,up=V(0,1,0),qA=new T.Quaternion(),lastP=0;
  function apply(){if(!S)return;
    var st1=stage===1,k=K(),top,it;
    // máy in
    if(prShadow!==(A.prn>.6)){prShadow=A.prn>.6;[prn,bedP].forEach(function(g){g.traverse(function(m){if(m.isMesh){if(m.userData.cs===undefined)m.userData.cs=m.castShadow;m.castShadow=prShadow&&m.userData.cs;}});});}
    kp.fade(A.prn);prn.visible=bedP.visible=A.prn>.004;tubeU.uA.value=A.prn;prn.position.y=(1-A.prn)*5;bedP.position.y=-(1-A.prn)*1.6;gridM.uniforms.uE.value=A.prn;gridM.uniforms.uA.value=Math.max(A.hol*(1-A.dsk),A.prn);grid.visible=A.dsk<.6;
    hotM.opacity=A.prn;
    // lớp in
    if(st1){var p=CN.clamp(prog,0,k-.0001),kk=Math.floor(p),pl=plan(kk),tt=(p-kk)*pl.T,mv=pl.mv,j=0;while(j<mv.length-1&&tt>mv[j].t+mv[j].d)j++;var m=mv[j],w=CN.clamp((tt-m.t)/m.d,0,1),x=CN.lerp(m.x0,m.x1,w),z=CN.lerp(m.z0,m.z1,w);
      var fin=done||prog>=k-.001,b=A.fill;
      U.uTop.value=fin?99:kk*HV;U.uRow.value.set(pl.z0,pl.st,pl.dir);U.uCur.value=m.r;U.uN.value.set(m.e?x:(w<.5&&m.r!==(mv[j-1]||m).r?m.s-m.sx*.01:x),m.sx,m.s,0);
      if(prog<=.0001){U.uTop.value=-1;U.uCur.value=-9;}
      U.uHeat.value=fin?0:A.prn*(playing||!CN.moving?1:.8);top=fin?99:(kk+1)*HV;
      var gy=(fin?Math.min(11.75,H+1.1):(kk+1)*HV+.02),gx=fin?-7:x,gz=fin?3.6:-z,q=scrub>0?.28:fin?.05:1;if(prog<=.0001){gx=-S.hw+.3;gz=S.hd-.4;gy=HV+(wait>0?1.6*Math.min(1,wait):0);q=.2;}
      if(!running)q=1;nz.x+=(gx-nz.x)*q;nz.y+=(gy-nz.y)*q;nz.z+=(gz-nz.z)*q;
      hot.visible=!fin;hotL.intensity=fin?0:2.6*A.prn;
    }else{var fh=A.fill*(H+.05);U.uTop.value=fh-HV;U.uCur.value=99;U.uHeat.value=0;top=A.fill<=.001?-1:fh;nz.z*=running?.9:0;hotL.intensity=0;if(A.fill<=.001){U.uTop.value=-9;}}
    if(st1&&A.fill>.01){top=Math.max(top,0);}
    bed.position.z=nz.z;cut.constant=top>=0?Math.min(top,50):-1;solid.visible=top>0;
    gan.position.y=nz.y+TIP;hd.position.set(nz.x,-TIP,0);hotL.position.set(nz.x,prn.position.y+nz.y+.5,.6);
    if(st1||A.prn>0){tubeU.p0.value.set(16.4,12.2,-1.2);tubeU.p1.value.set(13.6,20.4,-1.2);tubeU.p3.value.set(nz.x,nz.y+7.1+prn.position.y,-.3);tubeU.p2.value.set(nz.x*.9,Math.min(nz.y+13,20.6)+prn.position.y,-.3);tubeU.p0.value.y+=prn.position.y;tubeU.p1.value.y+=prn.position.y;}
    // bản vẽ
    var mn=top>=0?top+.02:-1,mx=A.scan>=1?99:A.scan*(H+1);holo.visible=depth.visible=wire.obj.visible=edge.obj.visible=A.hol>.01&&top<H;
    [wire,edge].forEach(function(l,i){var g=l.front.uniforms,h=l.back.uniforms,a=A.hol*(i?1:.72);g.uA.value=a;h.uA.value=l.hid*a*(1-A.prn);g.uMin.value=h.uMin.value=mn;g.uMax.value=h.uMax.value=mx;});
    holoM.uniforms.uA.value=A.hol*(1-.45*A.prn);holoM.uniforms.uMin.value=mn;holoM.uniforms.uMax.value=mx;
    var dv=A.dim*CN.clamp((A.scan-.75)*4,0,1);dimL.obj.visible=sec.visible=dv>.01;dimL.front.uniforms.uA.value=dv;dimL.back.uniforms.uA.value=.35*dv;secM.opacity=.22*dv;
    root.style.setProperty("--dim",dv.toFixed(3));
    // bàn làm việc
    kd.fade(A.dsk);desk.visible=A.dsk>.004;desk.position.y=-(1-A.dsk)*2.2;gob.visible=A.dsk+A.prn>.02;gob.position.set(1,A.prn>A.dsk?-4.9:-1.6,0);gobM.opacity=Math.max(A.dsk,A.prn)*.9;
    if(desk.visible){var o=1-A.ph;S.at(7.62+o*5.8,.45+o*2.4,0,phone.position);phone.position.x=o*1.2;phone.visible=A.ph>.004||A.cab>.95;phone.position.y-=desk.position.y*0;
      var ck=S.slot?A.chg:A.chg*.72;scrM.color.setScalar(.16+.84*ck);chM.opacity=S.slot?A.chg*A.dsk:0;chO.visible=S.slot&&A.chg>.01;glow.intensity=phone.visible?14*ck:0;glow.position.set(0,-1,4).applyEuler(phone.rotation).add(phone.position).add(desk.position);
      var cu=A.cab;cabO.visible=cu>.002;cabO.geometry.setDrawRange(0,Math.max(1,Math.floor(cu*CS))*60);plug.visible=cu>.002;
      if(cu>=.999){plug.position.copy(cable.end);if(S.slot)plug.quaternion.setFromEuler(phone.rotation);else{plug.quaternion.setFromUnitVectors(up,cable.dir);}}
      else{cabC.getPointAt(CN.clamp(Math.floor(cu*CS)/CS,0,1),tmp);cabC.getTangentAt(CN.clamp(cu,0,1),tmp2);plug.quaternion.setFromUnitVectors(up,tmp2);plug.position.copy(tmp).addScaledVector(tmp2,1.1);}
      if(S.slot&&cu>.9&&cu<.999){var e=(cu-.9)/.1;plug.position.lerp(cable.end,e*e);qA.setFromEuler(phone.rotation);plug.quaternion.slerp(qA,e);}
    }else glow.intensity=0;
  }

  /* nhãn HTML bám theo hình */
  var lp=V(0,0,0);
  s.after=function(){var z=s.size;RES.set(z.w/2,z.h/2);U.uCam.value.copy(s.camera.position);U.uCam.value.z-=bed.position.z;if(!S)return;
    var on=A.dim>.02&&A.scan>.7,bz=bed.position.z,d=on?dimC():null;over.classList.toggle("off",!on);
    if(on){place(gA,d.ang.x,d.ang.y,d.ang.z+bz,0,0,1);place(gW,d.wid.x,d.wid.y,d.wid.z+bz,0,0,1);
      var a=S.th*.5,sd=Math.cos(s.angle.az)>=-.2;place(L.ang,d.x,4.1*Math.sin(a),d.zg-4.1*Math.cos(a)+bz,Math.sin(s.angle.az)>=0?78:-78,-4);
      place(L.wid,0,.03,S.hd+1.1+bz,0,22);place(L.hei,-S.hw-.9,H*.5,S.hd+1.1+bz,0,0);
      L.slot.hidden=!S.slot;if(S.slot){S.at(1.15,1.42,0,lp);place(L.slot,lp.x,lp.y,lp.z+bz,0,-24);}
      apart();}
    var bo=stage===1&&A.prn>.9;L.bed.classList.toggle("show",bo);if(bo)place(L.bed,-6,-3,7.4,0,0);};
  var dc=null,dk="";function dimC(){var k=P.ang+"|"+P.w;if(k!==dk){dk=k;dc=dimPos(P);}return dc;}
  var box={};
  function place(e,x,y,z,dx,dy,raw){lp.set(x,y,z);var q=lp.project(s.camera),w=s.size.w,h=s.size.h,X=(q.x+1)/2*w+dx,Y=(1-q.y)/2*h+dy;
    if(!raw){if(!e._w||e._t!==e.textContent){e._w=e.offsetWidth;e._h=e.offsetHeight;e._t=e.textContent;}X=CN.clamp(X,e._w/2+2,w-e._w/2-2);Y=CN.clamp(Y,e._h/2+2,h-e._h/2-2);e._x=X;e._y=Y;}
    e.style.transform="translate(-50%,-50%) translate("+X.toFixed(1)+"px,"+Y.toFixed(1)+"px)";}
  function apart(){var l=[L.wid,L.slot,L.ang,L.hei].filter(function(e){return !e.hidden;});for(var r=0;r<3;r++)for(var i=0;i<l.length;i++)for(var j=i+1;j<l.length;j++){var a=l[i],b=l[j],ox=(a._w+b._w)/2+6-Math.abs(a._x-b._x),oy=(a._h+b._h)/2+4-Math.abs(a._y-b._y);if(ox<=0||oy<=0)continue;var u=a._y>=b._y?1:-1;a._y+=oy/2*u;b._y-=oy/2*u;}
    l.forEach(function(e){e.style.transform="translate(-50%,-50%) translate("+e._x.toFixed(1)+"px,"+CN.clamp(e._y,14,s.size.h-14).toFixed(1)+"px)";});}

  /* kéo trực tiếp trên hình: tìm giá trị mà tay nắm chiếu gần con trỏ nhất */
  function drag(g,key,lo,hi,st){var on=false;
    g.addEventListener("pointerdown",function(e){on=true;g.setPointerCapture(e.pointerId);g.classList.add("hot");e.preventDefault();});
    g.addEventListener("pointermove",function(e){if(!on)return;var b=stageEl.getBoundingClientRect(),mx=e.clientX-b.left,my=e.clientY-b.top,best=1e9,bv=P[key];
      for(var v=lo;v<=hi+1e-6;v+=st){var Q={ang:P.ang,w:P.w,slot:P.slot};Q[key]=v;var q=dimPos(Q)[key==="ang"?"ang":"wid"].project(s.camera),dx=(q.x+1)/2*s.size.w-mx,dy=(1-q.y)/2*s.size.h-my,dd=dx*dx+dy*dy;if(dd<best){best=dd;bv=v;}}
      setP(key,Math.round(bv*10)/10);});
    function end(){on=false;g.classList.remove("hot");}g.addEventListener("pointerup",end);g.addEventListener("pointercancel",end);}
  drag(gA,"ang",50,75,1);drag(gW,"w",6,10,.1);

  s.frame(function(dt){
    if(stage===1){if(wait>0)wait-=dt;else if(playing&&A.prn>.98){var k=K(),i=Math.floor(Math.min(prog,k-.001));prog+=dt/Math.max(.4,plan(i).T);if(prog>=k){prog=k;done=true;playing=false;}syncPrint();}
      if(scrub>0)scrub-=dt;if(playing||!done){fan.rotation.z-=dt*(playing?16:3);}if(playing&&wait<=0)spool.rotation.z+=dt*.55;}
    apply();});

  function doCopy(){var t="";function told(a,b){copy.textContent=a;copied.textContent=b;clearTimeout(doCopy.t);doCopy.t=setTimeout(function(){copy.textContent="Chép câu lệnh";copied.textContent="";},1800);}
    function ok(){told("Đã chép","Đã chép câu lệnh");}
    [].forEach.call(say.childNodes,function(n){if(!n.hidden)t+=n.textContent;});t=t.replace(/\s+/g," ").trim();
    function old(){var a=el("textarea",{"aria-hidden":"true",style:{position:"fixed",top:"0",left:"0",opacity:"0"}});a.value=t;document.body.append(a);a.select();var y=false;try{y=document.execCommand("copy");}catch(e){}a.remove();copy.focus({preventScroll:true});if(y)ok();else told("Chưa chép được","Trình duyệt chưa cho chép. Bạn bôi đen câu lệnh rồi bấm Ctrl+C.");}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,old);else old();}

  hint.textContent="Kéo trên hình để xoay. Kéo hai chấm tròn để đổi góc và bề rộng.";
  oA.textContent=P.ang+" độ";oW.textContent=vn(P.w,1)+" cm";[nH,nD,nW,nL].forEach(function(d){d.textContent="\u00a0";}); // giữ chỗ, số thật điền khi khối dựng xong
  over.classList.add("off");root.dataset.st=0;words();lay.tabIndex=play.tabIndex=-1;
  /* Dựng dần: mỗi việc nặng là một nhịp riêng, chen vào lúc máy rảnh để trang không khựng khi cuộn tới.
     Mọi vật liệu được dịch ngầm ngay từ đầu, lúc chưa vẽ gì; xong mới đưa hình vào cảnh. Người xem bấm sớm thì need() làm nốt ngay. */
  var jobs=[],busy=false,shown=false,intro=false,warm=null;
  function pump(){if(busy||!jobs.length)return;busy=true;(window.requestIdleCallback||function(f){setTimeout(f,20);})(function(){
    var j=jobs.shift(),w=j&&j();function next(){busy=false;pump();}
    if(w)w.then(next,next);else next();},{timeout:160});}
  function need(){for(var l=jobs,i=0;i<l.length;i++)if(!l[i].soft)l[i]();if(l.length)jobs=[];}
  function heat(){var g=new T.Group(),b=new T.BoxGeometry(1,1,1);
    [solidM,depthM,holoM,gridM,secM,gobM,chM,tube.material].concat(kp.all,kd.all,[wire,edge,dimL].map(function(l){return l.front;})).forEach(function(m){g.add(new T.Mesh(b,m));});g.add(new T.Sprite(hotM));
    warm=s.renderer.compileAsync(g,s.camera,scene);}
  // vẽ nháp hai chặng sau để card đồ họa nhận sẵn hình và ảnh, nhờ vậy lần bấm đầu không khựng.
  // Mỗi lần vẽ nháp chờ tới lúc hình đang đứng yên, và tách nhau ra để không dồn thành một nhịp khựng dài.
  function calm(){return new Promise(function(ok){(function wait(){setTimeout(function(){if(cancel)wait();else ok();},450);})();});}calm.soft=true;
  function draft(B){function f(){if(stage!==0||cancel&&A.scan>=1)return;var q=Object.assign({},A);Object.assign(A,B);if(B.dsk&&!cabC){cabOld=false;cable();}apply();s.renderer.render(scene,s.camera);Object.assign(A,q);apply();s.renderer.render(scene,s.camera);}f.soft=true;return f;}
  function open(){if(!running||!shown||intro)return;intro=true;first=false;if(stage===0&&A.scan<1)to({scan:1},{scan:[.15,1.9,ez.inOut]},1.9);}
  (function(){var Q=shape(P);
    jobs=[heat].concat(M.steps(Q,.125),function(){dress(Q);},function(){return warm;},function(){scene.add(bed);shown=true;kick();open();},
      makeFrame,makeHead,makeSpool,function(){scene.add(prn);bed.add(bedP);prShadow=null;kick();},
      makeDesk,makeScreen,makePhone,makeBook,function(){scene.add(desk);kick();},
      calm,draft({fill:.6}),calm,draft({prn:1,fill:.6}),calm,draft({dsk:1,fill:1,cab:1,ph:1,chg:1}));})();
  pump();
  return {
    start:function(){running=true;s.start();open();if(stage===1)syncPrint();},
    stop:function(){running=false;s.stop();},
    still:function(){running=false;intro=true;first=false;A.scan=1;playing=false;if(stage===1)syncPrint();apply();s.draw();},
    resize:function(w){var n=w<560;if(n!==narrow||!sized){narrow=n;sized=true;s.view(fitView(stage),0);}Object.keys(L).forEach(function(k){L[k]._w=0;});reserve();kick();}
  };
});
})();
