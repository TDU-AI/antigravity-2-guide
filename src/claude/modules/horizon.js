/* Bình minh: quyển sách trong logo chính là đường chân trời, mặt trời và 8 tia sáng lên theo tay người đọc kéo trang. */
CN.module("horizon",function(root){
  var L=TDU_LOGO,S=CN.svg,bk=L.bookClean,li=0,ri=0;
  bk.forEach(function(q,i){if(q[0]<bk[li][0])li=i;if(q[0]>bk[ri][0])ri=i;});
  function chain(a,b){var o=[];for(var i=a;;i=(i+1)%bk.length){o.push(bk[i]);if(i===b)break;}return o;}
  var A=chain(li,ri),B=chain(ri,li).reverse();function my(c){return c.reduce(function(s,q){return s+q[1];},0)/c.length;}
  var up=my(A)<my(B)?A:B,lo=my(A)<my(B)?B:A;
  function pt(c){return c.map(function(q){return q[0].toFixed(1)+" "+q[1].toFixed(1);}).join("L");}
  var hz="M-1400 150C-760 84 -420 50 -200 46C-168 45 -148 42 "+pt(up)+"C148 42 168 45 200 46C420 50 760 84 1400 150V500H-1400Z";
  var bg=getComputedStyle(root).getPropertyValue("--bg").trim()||"#1b3a86";
  var svg=S("svg",{viewBox:"-390 -214 780 300",preserveAspectRatio:"xMidYMax slice",role:"img","aria-label":"Mặt trời đỏ mọc sau quyển sách mở, tám tia sáng tỏa ra, theo hình trong logo Trường Đại học Thành Đông"});
  svg.innerHTML='<defs><linearGradient id="hzB" gradientUnits="userSpaceOnUse" x1="0" y1="-214" x2="0" y2="70"><stop offset="0" stop-color="#13225c"/><stop offset=".3" stop-color="#20489b"/><stop offset=".62" stop-color="#4a90d6"/><stop offset=".86" stop-color="#b5defb"/><stop offset="1" stop-color="#ffe9df"/></linearGradient>'+
   '<radialGradient id="hzG"><stop offset="0" stop-color="#fff"/><stop offset=".2" stop-color="#ffdccd" stop-opacity=".75"/><stop offset=".5" stop-color="#d7edff" stop-opacity=".32"/><stop offset="1" stop-color="#cfe9ff" stop-opacity="0"/></radialGradient>'+
   '<linearGradient id="hzM" gradientUnits="userSpaceOnUse" x1="0" y1="-140" x2="0" y2="20"><stop offset="0" stop-color="#5fa9e8"/><stop offset="1" stop-color="#f3faff"/></linearGradient>'+
   '<linearGradient id="hzP" gradientUnits="userSpaceOnUse" x1="0" y1="-34" x2="0" y2="70"><stop offset="0" stop-color="#2a56b4"/><stop offset="1" stop-color="'+bg+'"/></linearGradient>'+
   '<linearGradient id="hzV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b4a"/><stop offset=".55" stop-color="#f0382b"/><stop offset="1" stop-color="#cf2418"/></linearGradient>'+
   '<filter id="hzF" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>'+
   '<rect x="-1400" y="-600" width="2800" height="1100" fill="#13225c"/><rect id="hzSky" x="-1400" y="-214" width="2800" height="330" fill="url(#hzB)" opacity="0"/>';
  var skyB=svg.querySelector("#hzSky"),glow=S("circle",{r:196,cx:0,cy:-10,fill:"url(#hzG)",opacity:0}),halo=S("g",{filter:"url(#hzF)"}),mark=S("g");
  // sao cuối đêm, tắt dần khi trời sáng
  var stars=S("g",{fill:"#dcebfb"}),R=CN.rng(21);for(var i=0;i<130;i++)stars.append(S("circle",{cx:((R()-.5)*1500).toFixed(1),cy:(-214+R()*190).toFixed(1),r:(.25+R()*.65).toFixed(2),opacity:(.35+R()*.65).toFixed(2)}));
  L.rayClean.forEach(function(p){var d="M"+pt(p)+"Z";halo.append(S("path",{d:d,fill:"#e6f5ff"}));mark.append(S("path",{d:d,fill:"url(#hzM)"}));});
  var sun=S("circle",{cx:0,cy:-14,r:45,fill:"url(#hzV)"});
  // trang sách: các nét mảnh song song mép sách
  var pages=S("g",{fill:"none",stroke:"#9fd0f8","stroke-linejoin":"round"});for(i=1;i<=4;i++)pages.append(S("path",{d:"M"+up.map(function(q,j){var t=i/5,u=lo[Math.round(j/(up.length-1)*(lo.length-1))];return CN.lerp(q[0],u[0],t).toFixed(1)+" "+CN.lerp(q[1],u[1],t).toFixed(1);}).join("L"),"stroke-width":.7,opacity:.42-i*.07}));
  svg.append(stars,glow,halo,mark,sun,S("path",{d:hz,fill:"url(#hzP)"}),pages,S("path",{d:"M"+pt(up),fill:"none",stroke:"#eaf6ff","stroke-width":1.5,"stroke-linejoin":"round"}));
  root.append(svg);
  var h=[].slice.call(halo.children),m=[].slice.call(mark.children);
  function set(p){var e=CN.ease.inOut(CN.clamp(p,0,1));skyB.setAttribute("opacity",e.toFixed(3));glow.setAttribute("opacity",(e*.85).toFixed(3));stars.setAttribute("opacity",(1-e).toFixed(3));
    sun.setAttribute("transform","translate(0 "+((1-e)*66).toFixed(1)+")");
    for(var i=0;i<8;i++){var k=CN.clamp((p-.28-Math.abs(i-3.5)*.10)/.24,0,1),q=CN.ease.out(k),s=.86+.14*q;h[i].setAttribute("opacity",(k*.55).toFixed(3));m[i].setAttribute("opacity",(.12+k*.88).toFixed(3));m[i].setAttribute("transform","scale("+s.toFixed(3)+")");}}
  function upd(){if(!CN.moving){set(1);return;}var b=root.getBoundingClientRect();set((innerHeight-b.top-b.height*.30)/(b.height*.80));}
  addEventListener("scroll",upd,{passive:true});upd();
  return {start:upd,still:function(){set(1);},resize:upd};
});
