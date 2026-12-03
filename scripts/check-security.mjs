// Production security gate; only advisory counts and package names are logged.
import {spawnSync} from "node:child_process";
const cli=process.env.npm_execpath;
if(!cli)throw Error("Run using npm run audit:check");
const r=spawnSync(process.execPath,[cli,"audit","--json","--audit-level=moderate"],{encoding:"utf8",maxBuffer:16*1024*1024});
if(r.error)throw r.error;
let report;
try{report=JSON.parse(r.stdout);}catch{throw Error("npm audit did not return JSON");}
const counts=report.metadata?.vulnerabilities;
if(report.error||!counts||![0,1].includes(r.status))throw Error("npm audit unavailable; deployment is blocked");
console.log("SECURITY_AUDIT "+JSON.stringify(counts));
if(counts.moderate+counts.high+counts.critical>0||r.status!==0){
 console.error("Dependency vulnerabilities: "+Object.keys(report.vulnerabilities||{}).join(", "));
 process.exitCode=1;
}
