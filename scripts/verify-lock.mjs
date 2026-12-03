import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=name=>JSON.parse(readFileSync(new URL("../"+name,import.meta.url),"utf8"));
const manifest=read("package.json"),lock=read("package-lock.json");
assert.equal(lock.lockfileVersion,3);
assert.equal(lock.name,manifest.name);
assert.equal(lock.version,manifest.version);
assert.deepEqual(lock.packages[""].dependencies,manifest.dependencies);
assert.deepEqual(lock.packages[""].devDependencies,manifest.devDependencies);
assert.deepEqual(lock.packages[""].engines,manifest.engines);
for(const [name,entry] of Object.entries(lock.packages)){
 if(!name||entry.link)continue;
 assert.ok(entry.version,"Version missing: "+name);
 if(entry.resolved){assert.ok(entry.resolved.startsWith("https://registry.npmjs.org/"),"Non-public registry: "+name);assert.match(entry.integrity||"",/^sha(512|384|256|1)-/,"Integrity missing: "+name);}
}
for(const [parent,deps] of Object.entries(manifest.overrides||{})){
 for(const [name,version] of Object.entries(deps)){
  const nested=lock.packages["node_modules/"+parent+"/node_modules/"+name];
  const hoisted=lock.packages["node_modules/"+name];
  assert.equal((nested||hoisted)?.version,version,"Security override not reflected in lock: "+parent+"/"+name);
 }
}
console.log("LOCK_OK version=3 entries="+Object.keys(lock.packages).length);
