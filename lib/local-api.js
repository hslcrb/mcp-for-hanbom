import {getCloudflareContext} from "@opennextjs/cloudflare";
import worker from "../worker.mjs";
export async function forward(request){
 let env=process.env,ctx={};
 try{const cf=await getCloudflareContext({async:true});env=cf.env;ctx=cf.ctx;}catch{}
 return worker.fetch(request,env,ctx);
}
