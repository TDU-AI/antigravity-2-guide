/* ===== CN: bộ điều khiển chung cho các cảnh trong cẩm nang =====
   Đăng ký:  CN.module("ten", function(root, ctx){ ...dựng DOM trong root...; return {start, stop, still, resize}; });
   - start(): cảnh vào khung nhìn VÀ chuyển động đang bật.  stop(): ra khỏi khung nhìn hoặc người xem tắt chuyển động.
   - still(): (tùy chọn) được gọi khi chuyển động bị tắt, để vẽ một trạng thái tĩnh có đủ thông tin.
   - resize(w): (tùy chọn) khi bề rộng của root đổi. */
(function(){
"use strict";
var mq=matchMedia("(prefers-reduced-motion: reduce)");
var CN=window.CN={defs:{},live:[],reduced:mq.matches,moving:!mq.matches};
CN.module=function(name,def){CN.defs[name]=def;};

CN.el=function(tag,attrs){
  var e=document.createElement(tag);fill(e,attrs,[].slice.call(arguments,2));return e;};
CN.svg=function(tag,attrs){
  var e=document.createElementNS("http://www.w3.org/2000/svg",tag);fill(e,attrs,[].slice.call(arguments,2));return e;};
function fill(e,attrs,kids){
  for(var k in attrs||{}){var v=attrs[k];if(v==null||v===false)continue;
    if(k==="text")e.textContent=v;else if(k==="html")e.innerHTML=v;
    else if(k.slice(0,2)==="on"&&typeof v==="function")e.addEventListener(k.slice(2),v);
    else if(k==="style"&&typeof v==="object"){for(var s in v){if(s.slice(0,2)==="--")e.style.setProperty(s,v[s]);else e.style[s]=v[s];}}
    else e.setAttribute(k,v===true?"":v);}
  kids.flat().forEach(function(c){if(c!=null)e.append(c);});}

CN.vn=function(n,d){return n.toFixed(d||0).replace(".",",").replace(/\B(?=(\d{3})+(?!\d))(?<!,\d*)/g,".");};
CN.css=function(root,name){return getComputedStyle(root).getPropertyValue(name).trim();};
CN.clamp=function(v,a,b){return Math.max(a,Math.min(b,v));};
CN.lerp=function(a,b,t){return a+(b-a)*t;};
CN.ease={out:function(t){return 1-Math.pow(1-t,3);},inOut:function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;},
  back:function(t){var c=1.4;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);}};
/* số ngẫu nhiên có hạt giống: mỗi lần mở trang hình giống nhau */
CN.rng=function(seed){var s=seed>>>0||1;return function(){s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
/* vòng lặp hình: fn(dt, t) tính bằng giây */
CN.loop=function(fn){var id=0,last=0,t=0;
  function tick(now){id=requestAnimationFrame(tick);var dt=Math.min(.05,(now-last)/1000||0);last=now;t+=dt;fn(dt,t);}
  return {start:function(){if(!id){last=performance.now();id=requestAnimationFrame(tick);}},stop:function(){cancelAnimationFrame(id);id=0;},get on(){return !!id;}};};
/* tween: chạy một lần theo thao tác người xem; khi tắt chuyển động thì nhảy thẳng tới cuối. Trả về hàm hủy. */
CN.tween=function(o){var id=0,t0=0,e=o.ease||CN.ease.inOut;
  if(!CN.moving||!o.dur){o.step(1);if(o.done)o.done();return function(){};}
  function off(){cancelAnimationFrame(id);document.removeEventListener("cn-motion",stop);}
  function stop(ev){if(ev.detail)return;off();o.step(1);if(o.done)o.done();}
  function f(now){if(!t0)t0=now;var k=Math.min(1,(now-t0)/(o.dur*1000));o.step(e(k));if(k<1)id=requestAnimationFrame(f);else{off();if(o.done)o.done();}}
  document.addEventListener("cn-motion",stop);id=requestAnimationFrame(f);return off;};
/* canvas 2D nét trên mọi màn hình: trả về {c, g, w, h, fit(w,h)} ; tọa độ vẽ là px CSS */
CN.canvas2d=function(host,label){var c=CN.el("canvas",{role:"img","aria-label":label||""});host.append(c);var g=c.getContext("2d");
  var o={c:c,g:g,w:0,h:0,fit:function(w,h){var r=Math.min(2,devicePixelRatio||1);o.w=w;o.h=h;c.width=Math.round(w*r);c.height=Math.round(h*r);c.style.width=w+"px";c.style.height=h+"px";g.setTransform(r,0,0,r,0,0);}};return o;};
/* thanh kéo: tô phần đã kéo */
CN.range=function(o){var r=CN.el("input",{type:"range","class":"range",min:o.min,max:o.max,step:o.step||1,value:o.value,"aria-label":o.label});
  function paint(){r.style.setProperty("--v",((r.value-r.min)/(r.max-r.min)*100)+"%");if(o.text)r.setAttribute("aria-valuetext",o.text(+r.value));}
  r.addEventListener("input",function(){paint();o.input(+r.value);});r.set=function(v){r.value=v;paint();};paint();return r;};

/* ----- sân khấu 3D dùng chung (cần THREE) -----
   var s=CN.scene3d(host,{fov:32, az:-.5, el:.3, dist:12, target:[0,1,0], minEl:-.1, maxEl:1.2, shadows:true, spin:0, label:"..."});
   s.scene, s.camera, s.renderer; s.frame(fn(dt,t)) đăng ký hàm chạy mỗi khung; s.pick(objects, onClick(obj,hit), onHover(obj|null));
   s.start(), s.stop() cho vòng lặp; s.draw() vẽ lại 1 khung (gọi sau khi đổi gì đó lúc đang dừng); s.view({az,el,dist,target},giây) đưa máy quay tới góc mới;
   s.project(Vector3) -> {x,y} px trong host, để đặt nhãn HTML. */
CN.scene3d=function(host,o){
  var T=window.THREE;o=Object.assign({fov:32,az:-.5,el:.3,dist:12,target:[0,0,0],minEl:-.05,maxEl:1.3,spin:0},o);
  host.classList.add("stage3d");
  var r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
  r.setPixelRatio(Math.min(devicePixelRatio||1,1.75));r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=o.exposure||1.05;
  if(o.shadows){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;}
  var c=r.domElement;c.tabIndex=0;c.setAttribute("role","img");c.setAttribute("aria-label",(o.label||"Mô hình 3D")+". Kéo ngang hoặc dùng phím mũi tên để xoay.");host.append(c);
  var scene=new T.Scene(),cam=new T.PerspectiveCamera(o.fov,1,.1,200);
  scene.environment=dawnEnv(T,r);scene.environmentIntensity=o.env==null?.85:o.env;
  var az=o.az,el=o.el,dist=o.dist,tg=new T.Vector3().fromArray(o.target),vaz=0,vel=0,fns=[],drag=null,dirty=true,W=0,H=0,cancel=null;
  var s={THREE:T,scene:scene,camera:cam,renderer:r,canvas:c,host:host,spin:o.spin};
  function place(){var k=Math.cos(el),f=W&&W/H<(o.aspect||1.2)?(o.aspect||1.2)/(W/H):1,d=dist*(1+(f-1)*(o.fit==null?.8:o.fit));
    cam.position.set(tg.x+Math.sin(az)*k*d,tg.y+Math.sin(el)*d,tg.z+Math.cos(az)*k*d);cam.lookAt(tg);}
  function size(){var w=host.clientWidth,h=host.clientHeight;if(!w||!h||(w===W&&h===H))return;W=w;H=h;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();s.draw();}
  var ready=0; // 0: chưa vẽ lần nào, 1: đang biên dịch vật liệu ở luồng khác, 2: vẽ được
  function paint(){place();
    if(ready<2){cam.updateMatrixWorld();if(!ready){ready=1;var go=function(){if(ready<2){ready=2;paint();}};setTimeout(go,4000);r.compileAsync(scene,cam).then(go,go);}return;}
    if(s.after)s.after();r.render(scene,cam);}
  var lp=CN.loop(function(dt,t){if(!drag){az+=vaz*dt+s.spin*dt;el=CN.clamp(el+vel*dt,o.minEl,o.maxEl);var q=Math.exp(-4*dt);vaz*=q;vel*=q;}
    for(var i=0;i<fns.length;i++)fns[i](dt,t);paint();});
  s.frame=function(f){fns.push(f);};s.start=function(){lp.start();};s.stop=function(){lp.stop();};
  s.draw=function(){if(!lp.on&&!dirty)return;if(lp.on)return;dirty=true;requestAnimationFrame(function(){if(!lp.on)paint();});};
  s.view=function(v,sec){if(cancel)cancel();vaz=vel=0;var a={az:az,el:el,dist:dist,t:tg.clone()},b={az:v.az==null?az:v.az,el:v.el==null?el:v.el,dist:v.dist||dist,t:v.target?new T.Vector3().fromArray(v.target):tg.clone()};
    cancel=CN.tween({dur:sec==null?.9:sec,step:function(k){az=CN.lerp(a.az,b.az,k);el=CN.lerp(a.el,b.el,k);dist=CN.lerp(a.dist,b.dist,k);tg.lerpVectors(a.t,b.t,k);if(!lp.on)paint();}});};
  s.project=function(v){var p=v.clone().project(cam);return {x:(p.x+1)/2*W,y:(1-p.y)/2*H,z:p.z};};
  Object.defineProperty(s,"size",{get:function(){return {w:W,h:H};}});
  Object.defineProperty(s,"angle",{get:function(){return {az:az,el:el,dist:dist};}});
  // xoay
  c.addEventListener("pointerdown",function(e){if(cancel)cancel();drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:e.timeStamp,touch:e.pointerType==="touch"};try{c.setPointerCapture(e.pointerId);}catch(_){}});
  c.addEventListener("pointermove",function(e){if(!drag){hover(e);return;}var dx=e.clientX-drag.x,dy=drag.touch?0:e.clientY-drag.y,dt=Math.max(.008,(e.timeStamp-drag.t)/1000);
    az-=dx*.0085;el=CN.clamp(el+dy*.006,o.minEl,o.maxEl);vaz=CN.clamp(-dx*.0085/dt,-6,6);vel=CN.clamp(dy*.006/dt,-3,3);drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;if(!lp.on)paint();});
  function up(e){if(!drag)return;var moved=Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy);if(e.timeStamp-drag.t>90)vaz=vel=0;drag=null;if(moved<6&&e.type==="pointerup"&&pk){var h=ray(e);pk.click(h?h.obj:null,h);}}
  c.addEventListener("pointerup",up);c.addEventListener("pointercancel",up);
  c.addEventListener("pointerleave",function(){if(pk&&pk.hover){pk.hover(null);pk.last=null;}});
  c.addEventListener("keydown",function(e){var m={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];if(!m)return;e.preventDefault();az+=m[0];el=CN.clamp(el+m[1],o.minEl,o.maxEl);if(!lp.on)paint();});
  var pk=null,rc=new T.Raycaster(),v2=new T.Vector2();
  s.pick=function(list,click,hov){pk={list:list,click:click,hover:hov,last:null};};
  function ray(e){var b=c.getBoundingClientRect();v2.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);rc.setFromCamera(v2,cam);var hs=rc.intersectObjects(pk.list,true).filter(function(h){for(var q=h.object;q;q=q.parent)if(!q.visible)return false;return true;});if(!hs.length)return null;
    var ob=hs[0].object;while(ob&&pk.list.indexOf(ob)<0)ob=ob.parent;return {obj:ob,point:hs[0].point,hit:hs[0]};}
  function hover(e){if(!pk||e.pointerType==="touch")return;var h=ray(e),ob=h?h.obj:null;if(ob!==pk.last){pk.last=ob;c.style.cursor=ob?"pointer":"";if(pk.hover)pk.hover(ob);if(!lp.on)paint();}}
  new ResizeObserver(size).observe(host);size();
  return s;};
/* ánh sáng môi trường kiểu bình minh: trên navy, chân trời xanh, một dải đỏ cam phía mặt trời */
function dawnEnv(T,r){var sc=new T.Scene();
  sc.add(new T.Mesh(new T.SphereGeometry(30,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    vertexShader:"varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec3 p;void main(){float h=p.y;vec3 z=vec3(.10,.17,.42),m=vec3(.55,.78,1.),g=vec3(.05,.08,.22);vec3 c=h>0.?mix(m,z,smoothstep(0.,.65,h)):mix(m*.7,g,smoothstep(0.,.35,-h));float s=max(0.,dot(normalize(vec3(p.x,p.y*2.2,p.z)),normalize(vec3(-.55,.05,-.8))));c+=vec3(1.5,.42,.22)*pow(s,9.);gl_FragColor=vec4(c,1.);}"})));
  function box(x,y,z,w,h,d,i){var m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(i,i,i*1.04)}));m.position.set(x,y,z);m.lookAt(0,0,0);sc.add(m);}
  box(8,14,10,12,7,.2,7);box(-14,9,8,4,12,.2,3.5);box(12,3,-12,3,9,.2,3);
  var pm=new T.PMREMGenerator(r),t=pm.fromScene(sc,.035).texture;pm.dispose();return t;}
CN.dawnEnv=dawnEnv;

/* ----- gắn các cảnh vào trang ----- */
function mount(root){var d=CN.defs[root.dataset.demo];if(!d||root._cn)return;root._cn=1;root.classList.add("mounted");
  var m;try{root.replaceChildren();m=d(root,{reduced:CN.reduced})||{};}catch(e){console.error("Cảnh "+root.dataset.demo+" lỗi:",e);root.replaceChildren(CN.el("p",{"class":"note",text:"Cảnh này chưa chạy được trên trình duyệt của bạn. Nội dung bằng chữ vẫn có ngay bên dưới."}));return;}
  m.root=root;m.seen=false;m.on=false;CN.live.push(m);
  if(m.resize){m.w=root.clientWidth;if(m.w)m.resize(m.w);} // chốt chiều cao ngay, tránh trang nhảy một nhịp
  if(m.resize)new ResizeObserver(function(){var w=root.clientWidth;if(w&&w!==m.w){m.w=w;m.resize(w);}}).observe(root);
  new IntersectionObserver(function(es){m.seen=es[es.length-1].isIntersecting;sync(m);},{threshold:.12}).observe(root);
  if(!CN.moving&&m.still)m.still();}
function sync(m){var want=m.seen&&CN.moving&&!document.hidden;if(want===m.on)return;m.on=want;if(want){if(m.start)m.start();}else if(m.stop)m.stop();}
CN.setMotion=function(v){CN.moving=v;document.body.classList.toggle("still",!v);CN.live.forEach(function(m){sync(m);if(!v&&m.still)m.still();});document.dispatchEvent(new CustomEvent("cn-motion",{detail:v}));};
document.addEventListener("visibilitychange",function(){CN.live.forEach(sync);});
CN.boot=function(){document.body.classList.toggle("still",!CN.moving);
  var near=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){near.unobserve(e.target);mount(e.target);}});},{rootMargin:"1000px 0px"});
  document.querySelectorAll("[data-demo]").forEach(function(n){near.observe(n);});
  // đi bằng phím Tab: cảnh kế tiếp chưa nạp thì nạp ngay, để Tab không bỏ qua nó
  document.addEventListener("keydown",function(e){if(e.key!=="Tab")return;var a=document.activeElement,l=[].filter.call(document.querySelectorAll("[data-demo]"),function(n){
      if(n._cn)return false;var p=a.compareDocumentPosition(n);return e.shiftKey?p&Node.DOCUMENT_POSITION_PRECEDING:p&Node.DOCUMENT_POSITION_FOLLOWING;});
    var n=e.shiftKey?l[l.length-1]:l[0];if(n&&a!==document.body)mount(n);},true);
  CN.mount=mount;CN.mountAll=function(){document.querySelectorAll("[data-demo]").forEach(mount);};};
})();
