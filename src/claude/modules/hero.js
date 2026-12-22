/* Mở đầu: bình minh nhìn từ quỹ đạo. Huy hiệu TDU 3D ráp từ các mảnh, mặt trời mọc sau quyển sách, 8 tia sáng của logo kéo dài ra bầu trời. */
CN.module("hero",function(root){
  var T=THREE,L=window.TDU_LOGO,K=.01;
  var r=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  r.setPixelRatio(Math.min(devicePixelRatio||1,1.75));r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.02;
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
  var c=r.domElement;c.tabIndex=0;c.setAttribute("role","img");c.setAttribute("aria-label","Huy hiệu Trường Đại học Thành Đông dạng 3D, mặt trời đỏ mọc phía sau quyển sách mở. Kéo hoặc dùng phím mũi tên để xoay.");root.append(c);
  var scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,100);cam.position.set(0,0,14);
  scene.environment=CN.dawnEnv(T,r);scene.environmentIntensity=.55;

  /* --- bầu trời: vẽ bằng shader toàn màn hình --- */
  var U={res:{value:new T.Vector2(1,1)},t:{value:0},dawn:{value:0},sun:{value:new T.Vector2(.4,.1)},limb:{value:-.2},rays:{value:new Float32Array(8)},sc:{value:1}};
  var sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:"void main(){gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader:[
    "uniform vec2 res,sun;uniform float t,dawn,limb,sc;uniform float rays[8];",
    "float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}",
    "void main(){vec2 p=(gl_FragCoord.xy-.5*res)/res.y;",
    " const float R=2.6;vec2 C=vec2(sun.x*.92,limb-R);vec2 q=p-C;float d=length(q)-R;",
    " float ang=atan(q.x,q.y)-atan(sun.x-C.x,sun.y-C.y);float w=exp(-ang*ang*9.);",
    " vec3 navy=vec3(.031,.055,.169),deep=vec3(.020,.035,.115),blue=vec3(.22,.50,.86),pale=vec3(.72,.89,1.),warm=vec3(1.,.36,.22);",
    " vec3 col=mix(navy,deep,smoothstep(0.,.9,p.y-limb));",
    // sao
    " vec2 g=p*150.;vec2 id=floor(g);float s=h1(id);vec2 o=vec2(h1(id+7.1),h1(id+3.7))-.5;float st=smoothstep(.10+.10*fract(s*91.),.0,length(fract(g)-.5-o*.6))*step(.972,s);",
    " st*=.55+.45*sin(t*(.6+fract(s*37.)*1.6)+s*60.);col+=vec3(.75,.86,1.)*st*(1.-.75*dawn*exp(-max(d,0.)*2.2))*step(0.,d);",
    // khí quyển
    " float a=max(d,0.);float I=mix(.16,1.,dawn);",
    " col+=blue*exp(-a*5.2)*(.10+.62*w)*I+pale*exp(-a*34.)*(.16+.75*w)*I+warm*exp(-a*15.)*pow(w,5.)*dawn*.42;",
    // 8 tia của logo
    " vec2 v=p-sun;float rr=length(v);float th=atan(v.x,v.y);float beam=0.;",
    " for(int i=0;i<8;i++){float m=(float(i)-3.5)*.3927;float e=abs(th-m);float wd=.150;float fall=pow(smoothstep(wd,.0,e),.8);beam+=fall*rays[i];}",
    " beam*=smoothstep(.26*sc,.46*sc,rr)*exp(-rr*1.7);beam*=.72+.28*n2(vec2(th*9.,rr*3.-t*.12));col+=mix(blue,pale,.3)*beam*.40*step(0.,d);",
    " col+=mix(blue,pale,.4)*exp(-rr*rr*7./(sc*sc))*.22*dawn;",
    // mặt hành tinh với đường kinh vĩ của logo
    " if(d<0.){vec2 s2=q/R;float z=sqrt(max(0.,1.-dot(s2,s2)));vec3 N=vec3(s2,z);float ca=cos(1.12),sa=sin(1.12);vec3 M=vec3(N.x,ca*N.y-sa*N.z,sa*N.y+ca*N.z);",
    "  float lat=asin(clamp(M.y,-1.,1.)),lon=atan(M.x,M.z)+t*.006;vec2 gr=vec2(lon,lat)*(180./3.14159)/6.;vec2 fw=fwidth(gr)*1.1;vec2 l=smoothstep(fw,vec2(0.),abs(fract(gr-.5)-.5));",
    "  float line=smoothstep(-.003,-.02,d)*max(l.x*(1.-smoothstep(.3,.8,fw.x)),l.y*(1.-smoothstep(.3,.8,fw.y)));",
    "  vec3 base=mix(vec3(.022,.040,.125),vec3(.055,.105,.30),exp(d*7.)*(.35+.65*w)*I);",
    "  float land=smoothstep(.50,.62,n2(gr*.42+3.)*.6+n2(gr*1.1)*.4);base+=vec3(.02,.05,.13)*land*(.4+.6*w);",
    "  vec2 cg=gr*7.;vec2 ci=floor(cg);float cs=h1(ci+19.);float city=smoothstep(.30,.0,length(fract(cg)-.5))*step(.90,cs)*land;",
    "  base+=vec3(1.,.72,.50)*city*.55*(1.-.55*dawn*w)*smoothstep(0.,-.06,d);",
    "  col=base+vec3(.35,.62,.95)*line*(.09+.30*exp(d*5.)*w*I);",
    "  col+=pale*exp(d*70.)*(.18+.9*w)*I+blue*exp(d*13.)*(.06+.40*w)*I+warm*exp(d*26.)*pow(w,5.)*dawn*.55;}",
    // hòa vào nền phần kế tiếp (#0a1236)
    " float f=smoothstep(.16,.0,gl_FragCoord.y/res.y);col=mix(col,vec3(.0392,.0706,.2118),f);",
    " col+=(h1(gl_FragCoord.xy+fract(t))-.5)/170.;gl_FragColor=vec4(col,1.);}"].join("\n")}));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);

  /* --- huy hiệu --- */
  function shp(a){var s=new T.Shape();a.forEach(function(q,i){i?s.lineTo(q[0]*K,-q[1]*K):s.moveTo(q[0]*K,-q[1]*K);});s.closePath();return s;}
  function chaikin(a){var o=[];for(var i=0;i<a.length;i++){var p=a[i],q=a[(i+1)%a.length];o.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75]);}return o;}
  function inside(p,a){var k=false;for(var i=0,j=a.length-1;i<a.length;j=i++){if((a[i][1]>p[1])!==(a[j][1]>p[1])&&p[0]<(a[j][0]-a[i][0])*(p[1]-a[i][1])/(a[j][1]-a[i][1])+a[i][0])k=!k;}return k;}
  var ex=function(s,d,b,seg){return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:!!b,bevelThickness:b||0,bevelSize:(b||0)*.8,bevelOffset:-(b||0)*.8,bevelSegments:3,curveSegments:seg||8});};
  var mNavy=new T.MeshPhysicalMaterial({color:"#2c3d8c",metalness:.25,roughness:.34,clearcoat:.6,clearcoatRoughness:.25});
  var mWhite=new T.MeshPhysicalMaterial({color:"#eef4fb",metalness:0,roughness:.42,clearcoat:.35,clearcoatRoughness:.4});
  var mBlue=function(){return new T.MeshPhysicalMaterial({color:"#4a8ed0",metalness:.1,roughness:.22,clearcoat:.9,clearcoatRoughness:.12,emissive:"#3f8fe0",emissiveIntensity:0});};
  var mRed=new T.MeshPhysicalMaterial({color:"#ea2f22",roughness:.32,clearcoat:.8,emissive:"#ff2d18",emissiveIntensity:0});
  var badge=new T.Group();scene.add(badge);
  var parts=[]; // {o, home, from, rot, t0, dur}
  function side(flip){var g=new T.Group();if(flip)g.rotation.y=Math.PI;badge.add(g);return g;}
  function disc(R,h,b){var s=new T.Shape();s.absarc(0,0,R,0,Math.PI*2);var g=ex(s,h,b,120);g.translate(0,0,-h/2);return g;}
  var plate=new T.Mesh(disc(2.33,.16,.05),mWhite);plate.receiveShadow=true;badge.add(plate);
  var F=.13; // mặt trước của đĩa
  function build(flip){var g=side(flip);
    function add(geo,mat,z,o){geo.computeBoundingBox();var ce=new T.Vector3();geo.boundingBox.getCenter(ce);ce.z=0;geo.translate(-ce.x,-ce.y,0);var m=new T.Mesh(geo,mat);m.position.set(ce.x,ce.y,z);m.castShadow=!flip;m.receiveShadow=true;g.add(m);
      if(!flip)parts.push(Object.assign({o:m,home:m.position.clone(),rh:m.rotation.clone()},o));return m;}
    var ring=new T.Shape();ring.absarc(0,0,2.254,0,Math.PI*2);var h=new T.Path();h.absarc(0,0,2.163,0,Math.PI*2,true);ring.holes.push(h);
    add(ex(ring,.07,.018,140),mNavy,F,{t:.15,k:"ring"});
    // chữ
    var solids=L.text.filter(function(s){return !s.hole;}),holes=L.text.filter(function(s){return s.hole;});
    solids.forEach(function(s,i){var sh=shp(s.p);holes.forEach(function(q){if(inside(q.p[0],s.p))sh.holes.push(new T.Path(shp(q.p).getPoints(1)));});
      var x=s.p[0][0],y=s.p[0][1];add(ex(sh,.05,.0045,4),mNavy,F,{t:.9+((Math.atan2(x,-y)+Math.PI)/(2*Math.PI))*1.1,k:"text"});});
    L.star.forEach(function(s,i){add(ex(shp(s.p),.05,.012,4),mRed,F,{t:2+i*.1,k:"text"});});
    // quả địa cầu: từng tấm nghiêng theo mặt cầu
    L.globe.forEach(function(s,i){var m=add(ex(shp(chaikin(s.p)),.12,.025,4),mNavy,F+.02,{t:.35+i*.07,k:"panel"});
      var x=m.position.x,y=m.position.y+.1;m.rotation.set(-y*.13,x*.13,0);m.position.z+=Math.max(0,.16-(x*x+y*y)*.05);
      if(!flip){var e=parts[parts.length-1];e.home.copy(m.position);e.rh=m.rotation.clone();}});
    add(ex(shp(chaikin(L.book[0].p)),.20,.035,4),mNavy,F+.17,{t:1.15,k:"book"});
    L.ray.forEach(function(s,i){var mt=mBlue();var m=add(ex(shp(clean(s.p)),.11,.028,6),mt,F+.03,{t:1.7+i*.09,k:"ray",i:i});});
    var sg=ex(shp(chaikin(L.sun[0].p)),.10,.03,6);add(sg,mRed,F+.05,{t:2.1,k:"sun"});return g;}
  /* tia: lấy 4–5 đỉnh thật, dựng lại cạnh thẳng và bo góc cho sắc nét */
  function clean(p){var R=p.map(function(q){return Math.hypot(q[0],q[1]+20);});var far=0;var a=simp(p,3.4),o=[];
    for(var i=0;i<a.length;i++){var b=a[(i-1+a.length)%a.length],q=a[i],e=a[(i+1)%a.length];var l1=Math.hypot(b[0]-q[0],b[1]-q[1]),l2=Math.hypot(e[0]-q[0],e[1]-q[1]),k=Math.min(3.2,l1*.3,l2*.3);
      var A=[q[0]+(b[0]-q[0])/l1*k,q[1]+(b[1]-q[1])/l1*k],B=[q[0]+(e[0]-q[0])/l2*k,q[1]+(e[1]-q[1])/l2*k];
      for(var j=0;j<=4;j++){var t=j/4;o.push([(1-t)*(1-t)*A[0]+2*t*(1-t)*q[0]+t*t*B[0],(1-t)*(1-t)*A[1]+2*t*(1-t)*q[1]+t*t*B[1]]);}}return o;}
  function simp(p,eps){var a=0,d=0;p.forEach(function(q,i){var k=Math.hypot(q[0]-p[0][0],q[1]-p[0][1]);if(k>d){d=k;a=i;}});
    // bắt đầu từ góc xa tâm nhất để không cắt vào giữa cạnh
    var s=0,m=0;p.forEach(function(q,i){var k=Math.hypot(q[0]-p[a][0],q[1]-p[a][1]);if(k>m){m=k;s=i;}});
    var l=p.slice(s).concat(p.slice(0,s)),f=0,g=0;l.forEach(function(q,i){var k=Math.hypot(q[0]-l[0][0],q[1]-l[0][1]);if(k>g){g=k;f=i;}});
    return dp(l.slice(0,f+1),eps).slice(0,-1).concat(dp(l.slice(f).concat([l[0]]),eps).slice(0,-1));}
  function dp(p,e){if(p.length<3)return p;var a=p[0],b=p[p.length-1],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1,m=0,k=0;for(var i=1;i<p.length-1;i++){var d=Math.abs((p[i][0]-a[0])*dy-(p[i][1]-a[1])*dx)/n;if(d>m){m=d;k=i;}}return m<=e?[a,b]:dp(p.slice(0,k+1),e).slice(0,-1).concat(dp(p.slice(k),e));}
  build(false);var back=build(true);

  var rnd=CN.rng(8);
  parts.forEach(function(p){var a=Math.atan2(p.home.y,p.home.x)+(rnd()-.5)*.8,R=p.k==="text"?3.6:4.6+rnd()*2;
    p.from=new T.Vector3(Math.cos(a)*R,Math.sin(a)*R*.8,(p.k==="text"?1.2:2.4)+rnd()*3.4);p.fr=new T.Euler((rnd()-.5)*4,(rnd()-.5)*4,(rnd()-.5)*3);
    if(p.k==="ring"){p.from.set(0,0,5.5);p.fr.set(1.5,0,0);}
    if(p.k==="sun"){p.from.set(p.home.x,p.home.y-.62,p.home.z-.04);p.fr.set(0,0,0);}
    p.dur=p.k==="sun"?1.7:p.k==="text"?1.0:1.35;});

  var key=new T.DirectionalLight("#ffffff",2.1);key.position.set(3.5,5.5,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=2.4;key.shadow.bias=-.0006;
  var sc=key.shadow.camera;sc.left=-4;sc.right=4;sc.top=4;sc.bottom=-4;sc.near=2;sc.far=24;badge.parent.add(key);badge.parent.add(key.target);
  var rim=new T.DirectionalLight("#6fb8ff",1.6);rim.position.set(-6,2,-3);scene.add(rim);
  var warm=new T.PointLight("#ff5a36",0,6,1.6);warm.position.set(0,.55,1.1);badge.add(warm);

  /* --- bố cục theo khung nhìn --- */
  var W=0,H=0,bx=0,by=0,bs=1,narrow=false,sunL=new T.Vector3(0,.42,F),tmp=new T.Vector3();
  function size(){var w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;W=w;H=h;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();U.res.value.set(w*r.getPixelRatio(),h*r.getPixelRatio());
    narrow=w<900;var vh=2*Math.tan(cam.fov*Math.PI/360)*14,vw=vh*w/h;
    if(narrow){var px=Math.min(w*.80,h*.42);bs=px/h*vh/4.66;bx=0;by=vh*(.5-(78+px/2)/h);U.limb.value=(by/vh)-px/h*.30;}
    else{var py=Math.min(h*.70,w*.43);bs=py/h*vh/4.66;bx=vw*(.5-.045)-py/h*vh/2;by=vh*.02;U.limb.value=-.235;}
    U.sc.value=bs*4.66/vh/.70;paint();}
  /* --- tiến trình --- */
  var T0=0,END=4.1,rx=0,ry=0,vx=0,vy=0,tx=0,ty=0,drag=null;
  function pose(t){back.visible=t>=1.1;parts.forEach(function(p){var k=CN.clamp((t-p.t)/p.dur,0,1),e=p.k==="sun"?CN.ease.inOut(k):CN.ease.out(k),b=p.k==="sun"?e:CN.ease.back(k);
      p.o.position.lerpVectors(p.from,p.home,e);p.o.position.z=CN.lerp(p.from.z,p.home.z,p.k==="text"?e:b);
      p.o.rotation.set(CN.lerp(p.fr.x,p.rh.x,e),CN.lerp(p.fr.y,p.rh.y,e),CN.lerp(p.fr.z,p.rh.z,e));
      var s=p.k==="sun"?1:.001+CN.clamp(k*4,0,1)*.999;p.o.scale.setScalar(s);
      if(p.k==="ray"){var l=CN.clamp((t-2.75-Math.abs(p.i-3.5)*.13)/.7,0,1);p.o.material.emissiveIntensity=l*.42;U.rays.value[p.i]=CN.ease.inOut(l);}});
    var d=CN.ease.inOut(CN.clamp((t-2.2)/1.9,0,1));U.dawn.value=d;mRed.emissiveIntensity=.20*d;warm.intensity=2.1*d*Math.pow(U.sc.value,1.7);scene.environmentIntensity=.42+.28*d;key.intensity=1.35+.95*d;
    var k0=CN.clamp(t/1.1,0,1);plate.scale.setScalar(.6+.4*CN.ease.out(k0));plate.position.z=-2.5*(1-CN.ease.out(k0));}
  function paint(){if(!W)return;badge.position.set(bx,by,0);badge.scale.setScalar(bs);badge.rotation.set(rx,ry,0);badge.updateMatrixWorld();key.position.set(bx+3.5*bs,by+5.5*bs,9);key.target.position.set(bx,by,0);
    tmp.copy(sunL);badge.localToWorld(tmp);tmp.project(cam);U.sun.value.set(tmp.x*.5*W/H,tmp.y*.5);r.render(scene,cam);}
  var lp=CN.loop(function(dt,t){T0=Math.min(END,T0+dt);if(T0<=END)pose(T0);U.t.value=t;
    if(!drag){var gx=tx*.10+Math.sin(t*.5)*.02,gy=ty*.22-.16+Math.sin(t*.37)*.05;var n=Math.round((ry-gy)/(Math.PI*2))*Math.PI*2;
      vy+=((gy+n-ry)*9-vy*3.6)*dt;vx+=((gx-rx)*12-vx*5)*dt;ry+=vy*dt;rx+=vx*dt;}
    paint();});
  addEventListener("pointermove",function(e){if(e.pointerType==="touch")return;ty=e.clientX/innerWidth*2-1-.35;tx=e.clientY/innerHeight*2-1;},{passive:true});
  c.addEventListener("pointerdown",function(e){drag={x:e.clientX,y:e.clientY,t:e.timeStamp,touch:e.pointerType==="touch"};try{c.setPointerCapture(e.pointerId);}catch(_){}});
  c.addEventListener("pointermove",function(e){if(!drag)return;var dt=Math.max(.008,(e.timeStamp-drag.t)/1000),dx=(e.clientX-drag.x)*.0095,dy=drag.touch?0:(e.clientY-drag.y)*.006;ry+=dx;rx=CN.clamp(rx+dy,-.9,.9);vy=CN.clamp(dx/dt,-9,9);vx=CN.clamp(dy/dt,-4,4);drag={x:e.clientX,y:e.clientY,t:e.timeStamp,touch:drag.touch};if(!lp.on)paint();});
  ["pointerup","pointercancel"].forEach(function(n){c.addEventListener(n,function(){drag=null;});});
  c.addEventListener("keydown",function(e){var m={ArrowLeft:-2.6,ArrowRight:2.6}[e.key];if(!m)return;e.preventDefault();if(lp.on)vy+=m;else{ry+=m*.12;paint();}});
  new ResizeObserver(size).observe(root);pose(0);size();ry=-.9;
  return {start:lp.start,stop:lp.stop,still:function(){lp.stop();T0=END;pose(END);U.t.value=3;ry=-.16;rx=0;paint();}};
});
