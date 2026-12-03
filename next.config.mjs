import {initOpenNextCloudflareForDev} from "@opennextjs/cloudflare";
if(process.env.NODE_ENV==="development")initOpenNextCloudflareForDev();
const csp="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; img-src 'self' data: https://hanbom-h.goesw.kr/upload/common/fm/images/hanbom-h/; font-src 'self' https://cdn.jsdelivr.net; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
export default {
  poweredByHeader:false,
  images:{unoptimized:true},
  async headers(){return process.env.NODE_ENV==="development"?[]:[{source:"/:path*",headers:[{key:"Content-Security-Policy",value:csp},{key:"X-Content-Type-Options",value:"nosniff"}]}];}
};
