// Ghép mọi thứ trong thư mục này thành MỘT file: ../../huong-dan-claude.html  (chạy: node src/claude/build.mjs; muốn ghép thử ra chỗ khác thì thêm đường dẫn file)
import fs from "fs";import path from "path";import {fileURLToPath} from "url";
const D=path.dirname(fileURLToPath(import.meta.url)),rd=f=>fs.readFileSync(path.join(D,f),"utf8").replace(/\r\n/g,"\n");
const T=rd("index.template.html"),names=[...new Set([...T.matchAll(/data-demo="([\w-]+)"/g)].map(m=>m[1]))];
const missing=names.filter(n=>!fs.existsSync(path.join(D,"modules",n+".js")));if(missing.length)console.log("CHƯA CÓ CẢNH:",missing.join(", "));
const have=names.filter(n=>!missing.includes(n));
const css=["base.css","page.css","heights.css"].map(rd).concat(have.map(n=>fs.existsSync(path.join(D,"modules",n+".css"))?`/* cảnh: ${n} */\n`+rd("modules/"+n+".css"):"")).join("\n");
const js=["vendor/three.bundle.js","logo.js","core.js"].map(rd).concat(have.map(n=>rd("modules/"+n+".js")),[rd("app.js")]).join("\n;\n").replace(/<\/script/gi,"<\\/script").replace(/<!--/g,"<\\!--");
// phông dự phòng nhúng sẵn (chỉ có trục đậm nhạt): dùng khi không có mạng. Có mạng thì bản đủ trục rộng hẹp từ Google Fonts được ưu tiên.
const ft=(f,r)=>`@font-face{font-family:"Archivo N";font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(D,"vendor/font",f)).toString("base64")}) format("woff2");unicode-range:${r}}\n`;
const fonts=ft("archivo-viet.woff2","U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB")+ft("archivo-latin.woff2","U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD");
const logo=rd("logo.svg").trim(),L=logo.replace("<svg ",'<svg role="img" aria-label="Logo Trường Đại học Thành Đông" ');
const put={FAVICON:"data:image/svg+xml;base64,"+Buffer.from(logo).toString("base64"),CSS:fonts+css,LOGO:L,BANGLENH:rd("bang-lenh.html"),NGUON:rd("nguon.html"),JS:js};
const out=T.replace(/@@(\w+)@@/g,(m,k)=>{if(!(k in put))throw new Error("Thiếu "+k);return put[k];});
fs.writeFileSync(process.argv[2]||path.join(D,"../../huong-dan-claude.html"),out);console.log("Đã ghép",have.length,"cảnh,",(out.length/1024).toFixed(0),"KB");
