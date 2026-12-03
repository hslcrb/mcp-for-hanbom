import next from "./.open-next/worker.js";
import legacy from "./worker.mjs";
import {dispatch} from "./lib/worker-routing.mjs";
export default {fetch(request,env,ctx){return dispatch(next,legacy,request,env,ctx);}};
export * from "./.open-next/worker.js";
