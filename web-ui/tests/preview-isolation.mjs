/** Run after building with VERCEL_ENV=preview and no Clerk keys.
 * Uses actual production Next server; no live endpoints or secrets.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/preview-only.ts", import.meta.url),"utf8");
const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
const runGuard = (env) => {
  const exports={};
  new Function("exports","process",js)(exports,{env});
  return exports.visualPreviewOnly();
};
assert.equal(runGuard({VERCEL_ENV:"preview"}),true);
assert.equal(runGuard({VERCEL_ENV:"preview",NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:"test",CLERK_SECRET_KEY:"test"}),false);
assert.equal(runGuard({VERCEL_ENV:"production"}),false);
assert.equal(runGuard({VERCEL_ENV:"development"}),false);
assert.equal(runGuard({}),false);

const port = 3198;
const env = {...process.env,VERCEL_ENV:"preview",NEXT_TELEMETRY_DISABLED:"1"};
delete env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
delete env.CLERK_SECRET_KEY;
const child = spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",String(port)],{env,stdio:["ignore","pipe","pipe"]});
let log="";
child.stdout.on("data",b=>log+=b);
child.stderr.on("data",b=>log+=b);
function get(path, method="GET"){
  return new Promise((resolve,reject)=>{
    const req=http.request({hostname:"127.0.0.1",port,path,method,timeout:10000},res=>{
      let body="";res.on("data",c=>body+=c);res.on("end",()=>resolve({code:res.statusCode,headers:res.headers,body}));
    });
    req.on("error",reject);req.on("timeout",()=>req.destroy(new Error("timeout")));req.end();
  });
}
try {
  let home;
  for(let i=0;i<40;i++){try{home=await get("/");break;}catch{await new Promise(r=>setTimeout(r,250));}}
  assert.equal(home?.code,200);
  assert.match(home.body,/Design preview/);
  assert.match(home.body,/A smarter way to/);
  const demo=await get("/app?demo=true");
  assert.equal(demo.code,200);
  for(const path of ["/app","/sign-in","/sign-up"]) {
    const response=await get(path);
    assert.ok([307,308].includes(response.code),`${path}: ${response.code}`);
    assert.match(response.headers.location,/\/app\?demo=true/);
  }
  for(const [path,method] of [["/api/health","GET"],["/api/sessions","GET"],["/api/documents","GET"],["/api/upload","POST"],["/api/sessions/test","DELETE"],["/api/diagnostic/start","POST"],["/api/flashcards/generate","POST"]]){
    const result=await get(path,method);
    assert.equal(result.code,503,`${method} ${path}`);
    assert.match(result.body,/Live backend is disabled/);
  }
  console.log("Guard environment matrix passed. Actual no-key preview HTTP: landing and demo 200; protected app/account redirect to demo; seven API requests denied 503.");
} catch(error) {
  console.error(log.slice(-3000));
  throw error;
} finally{
  child.kill("SIGTERM");
}
