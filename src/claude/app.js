/* ===== Điều khiển trang: thanh trên, mục lục, chép câu lệnh, in ===== */
(function(){
"use strict";
CN.boot();
var top=document.getElementById("top"),links=[].slice.call(document.querySelectorAll("#nav a"));
// mỗi mục là một tia của logo, nghiêng dần như nan quạt
links.forEach(function(a,i){var s=CN.svg("svg",{viewBox:"-11 -10 22 20","aria-hidden":"true"},CN.svg("path",{d:"M-7.5 -9L7.5 -9L4.4 9L-4.4 9Z",transform:"rotate("+((i-3)*15)+")"}));a.prepend(s);});
var secs=links.map(function(a){return document.querySelector(a.getAttribute("href"));});
function mark(){var cur=-1;secs.forEach(function(s,i){if(s.getBoundingClientRect().top<innerHeight*.4)cur=i;});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)cur=secs.length-1;
  links.forEach(function(a,i){a.classList.toggle("read",i<cur);if(i===cur)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");});
  top.classList.toggle("solid",scrollY>40);}
addEventListener("scroll",mark,{passive:true});mark();
document.querySelectorAll(".menu a").forEach(function(a){a.addEventListener("click",function(){a.closest("details").open=false;});});
document.addEventListener("click",function(e){var m=document.querySelector(".menu[open]");if(m&&!m.contains(e.target))m.open=false;});

// nhảy tới một mục: cuộn xong mà lệch (vì cảnh ở giữa vừa nạp) thì canh lại cho đúng
var goal=null,tm=0;
function align(){if(!goal)return;var d=goal.getBoundingClientRect().top-84,room=document.documentElement.scrollHeight-innerHeight-scrollY;if(Math.abs(d)>6&&(d<0||room>6))goal.scrollIntoView({behavior:"instant"});}
function aim(id){goal=id?document.getElementById(id):null;if(!goal)return;clearTimeout(tm);tm=setTimeout(function(){align();goal=null;},2600);}
addEventListener("scrollend",align);
["wheel","touchstart","pointerdown","keydown"].forEach(function(n){addEventListener(n,function(){goal=null;},{passive:true,capture:true});});
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(a)aim(a.getAttribute("href").slice(1));});
if(location.hash)aim(location.hash.slice(1));

var mb=document.getElementById("motion");
function mt(){mb.textContent=CN.moving?"Dừng chuyển động":"Bật chuyển động";mb.setAttribute("aria-pressed",String(!CN.moving));}
mb.addEventListener("click",function(){CN.setMotion(!CN.moving);mt();});mt();

document.querySelectorAll(".t:not(.keep)").forEach(function(t){
  var h=[].map.call(t.querySelectorAll("thead th"),function(x){return x.textContent;});
  t.querySelectorAll("tbody tr:not(.band)").forEach(function(r){[].forEach.call(r.children,function(c,i){if(c.tagName==="TD"&&h[i])c.setAttribute("data-l",h[i]);});});});

document.querySelectorAll(".prompt .btn").forEach(function(b){b.addEventListener("click",function(){
  var p=b.parentNode.querySelector("p");
  function done(m){b.textContent=m;setTimeout(function(){b.textContent="Chép câu lệnh";},1800);}
  function select(){var g=document.createRange();g.selectNodeContents(p);var s=getSelection();s.removeAllRanges();s.addRange(g);var ok=false;try{ok=document.execCommand("copy");}catch(e){}done(ok?"Đã chép":"Bấm Ctrl+C");}
  if(navigator.clipboard&&isSecureContext)navigator.clipboard.writeText(p.textContent).then(function(){done("Đã chép");},select);else select();});});

document.getElementById("print").addEventListener("click",function(){print();});
var opened=[];
// bản in không có cảnh động, nên chép bảng số liệu của vài cảnh ra giấy
function tables(){["race","lines","gate"].forEach(function(n){var d=document.querySelector('[data-demo="'+n+'"]');if(!d)return;CN.mount(d);
  var t=d.querySelector("table"),o=d.nextElementSibling;if(o&&o.className==="ptab")o.remove();if(!t)return;
  t=t.cloneNode(true);t.removeAttribute("class");
  t.querySelectorAll("svg,.sm,.sr").forEach(function(x){x.remove();});t.querySelectorAll("button").forEach(function(x){x.replaceWith(x.textContent);});
  if(n==="gate"&&t.caption)t.caption.textContent="Mỗi chế độ cho Claude tự làm gì";t.querySelectorAll("[id]").forEach(function(x){x.removeAttribute("id");});
  d.after(CN.el("div",{"class":"ptab"},t));});}
addEventListener("beforeprint",function(){tables();opened=[].filter.call(document.querySelectorAll("details.more"),function(d){if(!d.open){d.open=true;return true;}});});
addEventListener("afterprint",function(){opened.forEach(function(d){d.open=false;});opened=[];});
})();
