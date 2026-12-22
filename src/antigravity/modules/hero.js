/* Mở đầu: không trọng lượng. Các mảnh logo TDU trôi lơ lửng trong quỹ đạo rồi bị hút về, ghép thành huy hiệu trong khoảng 3 giây;
   ghép xong thì mặt trời mọc và 8 tia sáng của logo kéo dài ra bầu trời. Bấm hoặc kéo: các mảnh bị đẩy ra rồi tự trôi về. */
CN.module("hero",function(root){
  var T=THREE,L=window.TDU_LOGO,K=.01;
  var r=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
  r.setPixelRatio(Math.min(devicePixelRatio||1,1.75));r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.02;
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
  var c=r.domElement;c.tabIndex=0;c.setAttribute("role","img");c.setAttribute("aria-label","Huy hiệu Trường Đại học Thành Đông dạng 3D, các mảnh lơ lửng rồi ghép lại, mặt trời đỏ mọc phía sau quyển sách mở. Kéo hoặc dùng phím mũi tên để xoay, bấm hoặc nhấn Enter để đẩy các mảnh ra.");root.append(c);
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
  var mNavy=new T.MeshPhysicalMaterial({color:"#2c3d8c",metalness:.25,roughness:.34,clearcoat:.6,clearcoatRoughness:.25,emissive:"#4884c0",emissiveIntensity:0});
  var mWhite=new T.MeshPhysicalMaterial({color:"#eef4fb",metalness:0,roughness:.42,clearcoat:.35,clearcoatRoughness:.4});
  var mBlue=function(){return new T.MeshPhysicalMaterial({color:"#4a8ed0",metalness:.1,roughness:.22,clearcoat:.9,clearcoatRoughness:.12,emissive:"#3f8fe0",emissiveIntensity:0});};
  var mRed=new T.MeshPhysicalMaterial({color:"#ea2f22",roughness:.32,clearcoat:.8,emissive:"#ff2d18",emissiveIntensity:0});
  var badge=new T.Group();scene.add(badge);
  var parts=[],rears=[]; // rears: mặt sau, chỉ dùng khi bị đẩy. {o, home, rh: chỗ và góc trong logo; from, fr: chỗ và góc lúc đang trôi; t, dur: lúc bắt đầu bị hút và thời gian bay; off, vel, ro, rv: phần lệch do người xem đẩy}
  function side(flip){var g=new T.Group();if(flip)g.rotation.y=Math.PI;badge.add(g);return g;}
  function disc(R,h,b){var s=new T.Shape();s.absarc(0,0,R,0,Math.PI*2);var g=ex(s,h,b,120);g.translate(0,0,-h/2);return g;}
  var plate=new T.Mesh(disc(2.33,.16,.05),mWhite);plate.receiveShadow=true;badge.add(plate);
  var F=.13; // mặt trước của đĩa
  function build(flip){var g=side(flip);
    function add(geo,mat,z,o){geo.computeBoundingBox();var ce=new T.Vector3();geo.boundingBox.getCenter(ce);ce.z=0;geo.translate(-ce.x,-ce.y,0);var m=new T.Mesh(geo,mat);m.position.set(ce.x,ce.y,z);m.castShadow=!flip;m.receiveShadow=true;g.add(m);
      var p=Object.assign({o:m,home:m.position.clone(),rh:m.rotation.clone()},o);(flip?rears:parts).push(p);return m;}
    var ring=new T.Shape();ring.absarc(0,0,2.254,0,Math.PI*2);var h=new T.Path();h.absarc(0,0,2.163,0,Math.PI*2,true);ring.holes.push(h);
    add(ex(ring,.07,.018,140),mNavy,F,{t:.85,k:"ring"});
    // chữ
    var solids=L.text.filter(function(s){return !s.hole;}),holes=L.text.filter(function(s){return s.hole;});
    solids.forEach(function(s,i){var sh=shp(s.p);holes.forEach(function(q){if(inside(q.p[0],s.p))sh.holes.push(new T.Path(shp(q.p).getPoints(1)));});
      var x=s.p[0][0],y=s.p[0][1];add(ex(sh,.05,.0045,4),mNavy,F,{t:1.05+((Math.atan2(x,-y)+Math.PI)/(2*Math.PI))*.85,k:"text",a:Math.atan2(x,-y)});});
    L.star.forEach(function(s,i){add(ex(shp(s.p),.05,.012,4),mRed,F,{t:1.95+i*.1,k:"star"});});
    // quả địa cầu: từng tấm nghiêng theo mặt cầu
    L.globe.forEach(function(s,i){var m=add(ex(shp(chaikin(s.p)),.12,.025,4),mNavy,F+.02,{t:.95+i*.06,k:"panel"});
      var x=m.position.x,y=m.position.y+.1;m.rotation.set(-y*.13,x*.13,0);m.position.z+=Math.max(0,.16-(x*x+y*y)*.05);
      var l=flip?rears:parts,e=l[l.length-1];e.home.copy(m.position);e.rh=m.rotation.clone();});
    add(ex(shp(chaikin(L.book[0].p)),.20,.035,4),mNavy,F+.17,{t:1.35,k:"book"});
    L.ray.forEach(function(s,i){var mt=mBlue();var m=add(ex(shp(clean(s.p)),.11,.028,6),mt,F+.03,{t:1.45+i*.07,k:"ray",i:i});});
    var sg=ex(shp(chaikin(L.sun[0].p)),.10,.03,6);add(sg,mRed,F+.05,{t:1.75,k:"sun"});return g;}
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

  /* chỗ trôi của từng mảnh, tính theo khung nhìn: rải đều trong phần trời trống (không đè lên chữ), gần xa khác nhau */
  var rnd=CN.rng(23),taken=[];
  parts.forEach(function(p){var best=null,bd=-1;for(var n=0;n<14;n++){var q=[rnd(),rnd()],d=9;taken.forEach(function(o){d=Math.min(d,Math.hypot(o[0]-q[0],(o[1]-q[1])*1.3));});if(d>bd){bd=d;best=q;}}
    taken.push(best);p.uv=best;p.z=p.k==="text"?1+rnd()*4.2:p.k==="ring"?-1.5:p.k==="book"?1.2:-1.5+rnd()*5;p.from=new T.Vector3();p.ph=rnd()*6.28;
    p.fr=new T.Vector3((rnd()-.5)*2.6,(rnd()-.5)*2.6,(rnd()-.5)*2.2);p.sp=new T.Vector3((rnd()-.5)*1.1,(rnd()-.5)*1.1,(rnd()-.5)*.9);p.dv=new T.Vector3((rnd()-.5)*.5,(rnd()-.5)*.5,(rnd()-.5)*.4);
        if(p.k==="ring"){p.uv=[.5,.5];p.fr.set(1.05,-.5,0);p.sp.set(.16,.2,0);p.dv.set(0,.1,0);}
    if(p.k==="book"){p.uv=[.3,.2];p.z=.4;p.fr.set(-.5,.45,.35);p.sp.set(.2,-.3,-.15);}
    p.sw=(rnd()-.5)*1.5;p.dur=p.k==="ring"?1.25:p.k==="text"?1.05:p.k==="sun"?1.3:1.2;});
  parts.concat(rears).forEach(function(p,i){p.off=new T.Vector3();p.vel=new T.Vector3();p.ro=new T.Vector3();p.rv=new T.Vector3();if(!p.sp)p.sp=parts[i%parts.length].sp;});
  function scatter(vw,vh){var b=narrow?{l:-.46,r:.46,t:.5-84/H,b:.5-(Math.min(W*.8,H*.42)+66)/H}:{l:.05,r:.47,t:.37,b:-.42},cy=Math.cos(RY0),sy=Math.sin(RY0);
    parts.forEach(function(p){var z=p.z*(narrow?.5:1),k=(14-z)/14,x=(CN.lerp(b.l,b.r,p.uv[0])*vw*k-bx)/bs,y=(CN.lerp(b.b,b.t,p.uv[1])*vh*k-by)/bs;z/=bs;p.from.set(cy*x-sy*z,y,sy*x+cy*z);});}

  var key=new T.DirectionalLight("#ffffff",2.1);key.position.set(3.5,5.5,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=2.4;key.shadow.bias=-.0006;
  var sc=key.shadow.camera;sc.left=-4;sc.right=4;sc.top=4;sc.bottom=-4;sc.near=2;sc.far=24;badge.parent.add(key);badge.parent.add(key.target);
  var rim=new T.DirectionalLight("#6fb8ff",1.6);rim.position.set(-6,2,-3);scene.add(rim);
  var warm=new T.PointLight("#ff5a36",0,6,1.6);warm.position.set(0,.55,1.1);badge.add(warm);

  /* --- bố cục theo khung nhìn --- */
  var W=0,H=0,bx=0,by=0,bs=1,narrow=false,RY0=-.16,sunL=new T.Vector3(0,.42,F),tmp=new T.Vector3();
  function size(){var w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;W=w;H=h;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();U.res.value.set(w*r.getPixelRatio(),h*r.getPixelRatio());
    narrow=w<900;var vh=2*Math.tan(cam.fov*Math.PI/360)*14,vw=vh*w/h;
    if(narrow){var px=Math.min(w*.80,h*.42);bs=px/h*vh/4.66;bx=0;by=vh*(.5-(78+px/2)/h);U.limb.value=(by/vh)-px/h*.30;}
    else{var py=Math.min(h*.70,w*.43);bs=py/h*vh/4.66;bx=vw*(.5-.045)-py/h*vh/2;by=vh*.02;U.limb.value=-.235;}
    U.sc.value=bs*4.66/vh/.70;scatter(vw,vh);pose(T0);paint();}
  /* --- tiến trình --- */
  var T0=0,END=4,clock=0,rx=0,ry=0,vx=0,vy=0,tx=0,ty=0,drag=null,V=new T.Vector3();
  function pose(t){back.visible=t>=2.9;parts.forEach(function(p){
      var k=CN.clamp((t-p.t)/p.dur,0,1),e=k*k*(3-2*k);e=e*(.35+.65*k);var ez=CN.lerp(e,CN.ease.back(k),k),fl=1-e; // bị hút: chậm lúc đầu, nhanh dần, khớp vào thì nảy nhẹ
      var o=p.o,P=o.position,s=Math.sin(Math.PI*e)*p.sw,d=Math.min(t,3);
      P.set(p.from.x+p.dv.x*d+Math.sin(t*1.3+p.ph)*.06,p.from.y+p.dv.y*d+Math.cos(t*1.1+p.ph)*.08,p.from.z+p.dv.z*d);
      P.x=CN.lerp(P.x,p.home.x,e)-p.home.y*.28*s;P.y=CN.lerp(P.y,p.home.y,e)+p.home.x*.28*s;P.z=CN.lerp(P.z,p.home.z,ez);
      o.rotation.set(p.rh.x+(p.fr.x+p.sp.x*d)*fl,p.rh.y+(p.fr.y+p.sp.y*d)*fl,p.rh.z+(p.fr.z+p.sp.z*d)*fl);
      // ghép xong vẫn bồng bềnh: chủ yếu nhích ra vào (thấy qua bóng đổ), nên hình logo không méo
      var b=CN.clamp((t-p.t-p.dur)/1.1,0,1);if(b&&CN.moving){if(p.k==="text")P.z+=b*(.022+.022*Math.sin(clock*1.15-p.a*2));
        else if(p.k!=="ring"){P.z+=b*(.045+.045*Math.sin(clock*.95+p.ph));P.y+=b*.012*Math.sin(clock*.8+p.ph*1.7);o.rotation.x+=b*.022*Math.sin(clock*.7+p.ph);o.rotation.y+=b*.022*Math.cos(clock*.62+p.ph);}}
      P.add(p.off);o.rotation.x+=p.ro.x;o.rotation.y+=p.ro.y;o.rotation.z+=p.ro.z;
      if(p.k==="ray"){var l=CN.clamp((t-2.75-Math.abs(p.i-3.5)*.12)/.7,0,1);o.material.emissiveIntensity=.10*(1-l)+l*.42;U.rays.value[p.i]=CN.ease.inOut(l);}});
    var d=CN.ease.inOut(CN.clamp((t-2.3)/1.6,0,1)),m=1-CN.ease.inOut(CN.clamp((t-1.2)/1.6,0,1));
    U.dawn.value=d;mRed.emissiveIntensity=.16*m+.20*d;mNavy.emissiveIntensity=.34*m;warm.intensity=2.1*d*Math.pow(U.sc.value,1.7);scene.environmentIntensity=.55+.15*d;key.intensity=1.6+.7*d;rim.intensity=1.6+2.4*m;
    // mặt đĩa trắng: lúc đầu nghiêng như một vầng trăng ở xa, rồi trôi tới làm nền
    var q=CN.ease.inOut(CN.clamp((t-.35)/1.45,0,1)),n=1-q;plate.position.set(.35*n,-.25*n+Math.sin(t*.9)*.05*n,-5.5*n);plate.rotation.set(1.12*n+t*.10*n,-.55*n-t*.12*n,0);}
  /* đẩy các mảnh quanh điểm (x,y) trên mặt logo; f: lực, (dx,dy): hướng kéo tay */
  function push(x,y,f,dx,dy,R,rear){if(rear){x=-x;dx=-(dx||0);}(rear?rears:parts).forEach(function(p){var a=p.home.x-x,b=p.home.y-y,l=Math.hypot(a,b)||.001,g=f*Math.exp(-l*l/(R*R))*(p.k==="ring"?.12:1);if(g<.02)return;
      p.vel.x+=(a/l*.9+(dx||0))*g;p.vel.y+=(b/l*.9+(dy||0))*g;p.vel.z+=1.25*g;p.rv.x+=(-b/l+p.sp.x)*g*.55;p.rv.y+=(a/l+p.sp.y)*g*.55;p.rv.z+=p.sp.z*g*.7;});}
  function spring(dt){[parts,rears].forEach(function(l){l.forEach(function(p){p.vel.addScaledVector(p.off,-6.5*dt).multiplyScalar(Math.exp(-2.9*dt));p.off.addScaledVector(p.vel,dt);p.rv.addScaledVector(p.ro,-6*dt).multiplyScalar(Math.exp(-2.7*dt));p.ro.addScaledVector(p.rv,dt);
      if(p.off.z<-.02){p.off.z=-.02;p.vel.z=Math.max(0,p.vel.z);}if(p.off.lengthSq()>6)p.off.setLength(2.45);
      if(l===rears){p.o.position.addVectors(p.home,p.off);p.o.rotation.set(p.rh.x+p.ro.x,p.rh.y+p.ro.y,p.rh.z+p.ro.z);}});});}
  /* điểm bấm trên mặt logo, tính trong hệ tọa độ của huy hiệu */
  function hit(e){var b=c.getBoundingClientRect();V.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2,.5).unproject(cam);badge.worldToLocal(V);var o=badge.worldToLocal(cam.position.clone()),rear=o.z<0,k=((rear?-F:F)-o.z)/(V.z-o.z);return {x:o.x+(V.x-o.x)*k,y:o.y+(V.y-o.y)*k,rear:rear};}
  function paint(){if(!W)return;badge.position.set(bx,by,0);badge.scale.setScalar(bs);badge.rotation.set(rx,ry,0);badge.updateMatrixWorld();key.position.set(bx+3.5*bs,by+5.5*bs,9);key.target.position.set(bx,by,0);
    tmp.copy(sunL);badge.localToWorld(tmp);tmp.project(cam);U.sun.value.set(tmp.x*.5*W/H,tmp.y*.5);r.render(scene,cam);}
  var lp=CN.loop(function(dt,t){T0=Math.min(END,T0+dt);clock=t;spring(dt);pose(T0);U.t.value=t;
    if(!drag){var gx=tx*.10+Math.sin(t*.5)*.02,gy=ty*.22+RY0+Math.sin(t*.37)*.05;var n=Math.round((ry-gy)/(Math.PI*2))*Math.PI*2;
      vy+=((gy+n-ry)*9-vy*3.6)*dt;vx+=((gx-rx)*12-vx*5)*dt;ry+=vy*dt;rx+=vx*dt;}
    paint();});
  addEventListener("pointermove",function(e){if(e.pointerType==="touch")return;ty=e.clientX/innerWidth*2-1-.35;tx=e.clientY/innerHeight*2-1;},{passive:true});
  c.addEventListener("pointerdown",function(e){drag={x:e.clientX,y:e.clientY,t:e.timeStamp,touch:e.pointerType==="touch",sx:e.clientX};if(lp.on&&!drag.touch){var h=hit(e);push(h.x,h.y,2.5,0,0,1.5,h.rear);}try{c.setPointerCapture(e.pointerId);}catch(_){}});
  c.addEventListener("pointermove",function(e){if(!drag)return;var dt=Math.max(.008,(e.timeStamp-drag.t)/1000),dx=(e.clientX-drag.x)*.0075,dy=drag.touch?0:(e.clientY-drag.y)*.006;ry+=dx;rx=CN.clamp(rx+dy,-.9,.9);vy=CN.clamp(dx/dt,-9,9);vx=CN.clamp(dy/dt,-4,4);if(lp.on){var h=hit(e),sp=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);if(sp>1)push(h.x,h.y,Math.min(.6,sp*.03),(e.clientX-drag.x)/sp*.8,-(e.clientY-drag.y)/sp*.8,1.1,h.rear);}drag={x:e.clientX,y:e.clientY,t:e.timeStamp,touch:drag.touch,sx:drag.sx};if(!lp.on)paint();});
  ["pointerup","pointercancel"].forEach(function(n){c.addEventListener(n,function(e){if(drag&&drag.touch&&n==="pointerup"&&lp.on&&Math.abs(e.clientX-drag.sx)<8){var h=hit(e);push(h.x,h.y,2.5,0,0,1.5,h.rear);}drag=null;});}); // chạm trên điện thoại: đẩy lúc nhấc tay, để lướt trang không làm bung logo
  c.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();if(lp.on)push(0,-.2,2.6,0,0,3,Math.cos(ry)<0);return;}var m={ArrowLeft:-2.6,ArrowRight:2.6}[e.key];if(!m)return;e.preventDefault();if(lp.on)vy+=m;else{ry+=m*.12;paint();}});
  new ResizeObserver(size).observe(root);ry=RY0;size();
  return {start:lp.start,stop:lp.stop,still:function(){lp.stop();T0=END;parts.concat(rears).forEach(function(p){p.off.set(0,0,0);p.vel.set(0,0,0);p.ro.set(0,0,0);p.rv.set(0,0,0);});spring(0);pose(END);U.t.value=3;ry=RY0;rx=0;paint();}};
});
