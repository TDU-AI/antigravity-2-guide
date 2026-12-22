// Ghép cẩm nang Antigravity thành MỘT file, ghi ra hai tên: ../../index.html và ../../huong-dan-antigravity-2.html
// Chạy: node src/antigravity/build.mjs   (muốn ghép thử ra chỗ khác thì thêm đường dẫn file, khi đó hai file thật không bị đụng tới)
// Đồ dùng chung (màu, khung trang, bộ điều khiển cảnh, logo, phông, three.js, vài cảnh) lấy từ ../claude. Cảnh có trong modules/ của thư mục này được ưu tiên.
import fs from "fs";import path from "path";import {fileURLToPath} from "url";
const D=path.dirname(fileURLToPath(import.meta.url)),C=path.join(D,"../claude");
const rd=p=>fs.readFileSync(p,"utf8").replace(/\r\n/g,"\n"),own=f=>rd(path.join(D,f)),shared=f=>rd(path.join(C,f));
const find=f=>[path.join(D,"modules",f),path.join(C,"modules",f)].find(p=>fs.existsSync(p));
const T=own("index.template.html");let names=[...new Set([...T.matchAll(/data-demo="([\w-]+)"/g)].map(m=>m[1]))];
const missing=names.filter(n=>!find(n+".js"));if(missing.length){console.error("CHƯA CÓ CẢNH:",missing.join(", "));if(!(process.env.CHO_THIEU&&process.argv[2]))process.exit(1);names=names.filter(n=>!missing.includes(n));} // CHO_THIEU=1 chỉ có tác dụng khi ghép thử ra file khác
const css=[shared("base.css"),shared("page.css"),own("extra.css"),own("heights.css")].concat(names.map(n=>{const p=find(n+".css");return p?`/* cảnh: ${n} */\n`+rd(p):"";})).join("\n");
const js=[shared("vendor/three.bundle.js"),shared("logo.js"),shared("core.js")].concat(names.map(n=>rd(find(n+".js"))),[own("app.js")]).join("\n;\n").replace(/<\/script/gi,"<\\/script").replace(/<!--/g,"<\\!--");
const ft=(f,r)=>`@font-face{font-family:"Archivo N";font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(C,"vendor/font",f)).toString("base64")}) format("woff2");unicode-range:${r}}\n`;
const fonts=ft("archivo-viet.woff2","U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB")+ft("archivo-latin.woff2","U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD");
const logo=shared("logo.svg").trim(),L=logo.replace("<svg ",'<svg role="img" aria-label="Logo Trường Đại học Thành Đông" ');
const put={FAVICON:"data:image/svg+xml;base64,"+Buffer.from(logo).toString("base64"),CSS:fonts+css,LOGO:L,BANGLENH:own("bang-lenh.html"),NGUON:own("nguon.html"),JS:js};
const out=T.replace(/@@(\w+)@@/g,(m,k)=>{if(!(k in put))throw new Error("Thiếu "+k);return put[k];});
const to=process.argv[2]?[process.argv[2]]:["index.html","huong-dan-antigravity-2.html"].map(f=>path.join(D,"../..",f));
to.forEach(f=>fs.writeFileSync(f,out));
console.log("Đã ghép",names.length,"cảnh,",(out.length/1024).toFixed(0),"KB:",names.map(n=>n+(find(n+".js").startsWith(D)?"":"*")).join(" "),"(* = mượn của cẩm nang Claude)");
