// Protocol routes keep the existing Worker handler and its original headers.
export const isProtocolPath=path=>path==="/mcp"||path==="/health"||path.startsWith("/api/")||path.startsWith("/assets/logos/");
export function dispatch(next,legacy,request,env,ctx){
 const url=new URL(request.url);
 if(isProtocolPath(url.pathname))return legacy.fetch(request,env,ctx);
 if(url.pathname==="/index.html"){url.pathname="/";return next.fetch(new Request(url,request),env,ctx);}
 return next.fetch(request,env,ctx);
}
