import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createStore,HttpError} from './db.js';
const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};
const attempts=new Map();
const uploads=new Map();
function guardUpload(id){const now=Date.now(), entry=uploads.get(id);const value=entry&&entry.until>now?entry:{count:0,until:now+60*60_000};if(++value.count>5)throw new HttpError(429,'Too many verification uploads. Try later.');uploads.set(id,value);if(uploads.size>5000)for(const [key,item] of uploads)if(item.until<now)uploads.delete(key)}
function guardAuth(ip){const t=Date.now(),current=attempts.get(ip);const a=current&&current.expires>t?current:{count:0,expires:t+15*60_000};if(++a.count>20)throw new HttpError(429,'Too many authentication attempts. Please try later.');attempts.set(ip,a);if(attempts.size>5000){for(const [k,v] of attempts){if(v.expires<t)attempts.delete(k)}}}
const allowed=new Set(['index.html','styles.css','app.js','favicon.svg']);
function cookie(req){const match=(req.headers.cookie||'').match(/(?:^|;\s*)onme_session=([a-f0-9]{64})(?:;|$)/);return match?.[1]}
function setCookie(res,token,clear=false){res.setHeader('Set-Cookie',`onme_session=${token||''}; HttpOnly; SameSite=Strict; Path=/; ${clear?'Max-Age=0':'Max-Age=604800'}${process.env.NODE_ENV==='production'?'; Secure':''}`)}
function json(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))}
async function body(req){let raw='';const limit=req.url?.startsWith('/api/verification')?2_800_000:32768;for await(const chunk of req){raw+=chunk;if(raw.length>limit)throw new HttpError(413,'Request too large.')}try{const value=raw?JSON.parse(raw):{};if(!value||Array.isArray(value)||typeof value!=='object')throw new Error();return value}catch{throw new HttpError(400,'Invalid JSON object.')}}
export function createServer(store=createStore(process.env.DB_PATH||path.join(root,'data','onme.sqlite'))){
 return http.createServer(async(req,res)=>{try{
  const url=new URL(req.url,'http://localhost');const pathname=url.pathname;
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');res.setHeader('Cross-Origin-Resource-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  if(pathname.startsWith('/api/')){
   const method=req.method||'GET';if(!['GET','POST','PATCH'].includes(method))throw new HttpError(405,'Method not allowed.');
   if(method!=='GET') {const origin=req.headers.origin;if(origin && origin!==`http://${req.headers.host}` && origin!==`https://${req.headers.host}`)throw new HttpError(403,'Invalid origin.');const fetchSite=req.headers['sec-fetch-site'];if(fetchSite==='cross-site')throw new HttpError(403,'Cross-site request denied.');}
   const user=store.session(cookie(req));const input=method==='GET'?{}:await body(req);
   if(pathname==='/api/health'&&method==='GET')return json(res,200,{ok:true});
   if(pathname==='/api/auth/register'&&method==='POST'){guardAuth(req.socket.remoteAddress||'unknown');const out=store.register(input);setCookie(res,out.token);return json(res,201,{user:out.user})}
   if(pathname==='/api/auth/login'&&method==='POST'){guardAuth(req.socket.remoteAddress||'unknown');const out=store.login(input);setCookie(res,out.token);return json(res,200,{user:out.user})}
   if(pathname==='/api/auth/logout'&&method==='POST'){store.logout(cookie(req));setCookie(res,null,true);return json(res,200,{ok:true})}
   if(pathname==='/api/auth/logout-all'&&method==='POST'){const result=store.logoutAll(user);setCookie(res,null,true);return json(res,200,result)}
   if(pathname==='/api/auth/password'&&method==='POST'){guardAuth(req.socket.remoteAddress||'unknown');return json(res,200,store.changePassword(user,cookie(req),input))}
   if(pathname==='/api/me'&&method==='GET')return json(res,200,{user});
   if(pathname==='/api/account/export'&&method==='GET'){const data=store.privacy.exportAccount(user);res.setHeader('Content-Disposition','attachment; filename=onme-account-data.json');return json(res,200,data)}
   if(pathname==='/api/notifications'&&method==='GET')return json(res,200,{items:store.notifications.list(user)});
   const notification=pathname.match(/^\/api\/notifications\/([\w-]+)\/read$/);
   if(notification&&method==='POST')return json(res,200,store.notifications.markRead(user,notification[1]));
   if(pathname==='/api/business/profile'&&method==='POST')return json(res,201,{business:store.partners.submitProfile(user,input.business_name,input.website)});
   if(pathname==='/api/business/submissions'&&method==='GET')return json(res,200,{items:store.partners.listSubmissions(user)});
   if(pathname==='/api/business/submissions'&&method==='POST')return json(res,201,{item:store.partners.submitOpportunity(user,input)});
   if(pathname==='/api/admin/businesses'&&method==='GET')return json(res,200,{items:store.partners.listProfiles(user)});
   const businessMatch=pathname.match(/^\/api\/admin\/businesses\/([\w-]+)$/);
   if(businessMatch&&method==='PATCH')return json(res,200,{business:store.partners.decideProfile(user,businessMatch[1],input.approved)});
   if(pathname==='/api/admin/business-submissions'&&method==='GET')return json(res,200,{items:store.partners.listSubmissions(user)});
   const submissionMatch=pathname.match(/^\/api\/admin\/business-submissions\/([\w-]+)$/);
   if(submissionMatch&&method==='PATCH')return json(res,200,{item:store.partners.decideSubmission(user,submissionMatch[1],input.approved)});
   if(pathname==='/api/profile'&&method==='PATCH')return json(res,200,{user:store.updateProfile(user,input)});
   if(pathname==='/api/activity'&&method==='GET')return json(res,200,{items:store.activity(user)});
   const documentMatch=pathname.match(/^\/api\/admin\/verifications\/([\w-]+)\/document$/);
   if(documentMatch&&method==='GET'){const doc=store.readVerificationDocument(user,documentMatch[1]);res.writeHead(200,{'Content-Type':doc.mime,'Content-Disposition':'attachment; filename=enrollment-document','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(doc.bytes)}
   if(pathname==='/api/verification'&&method==='POST'){if(user?.role==='student')guardUpload(user.id);return json(res,200,{user:store.submitVerification(user,input)})}
   if(pathname==='/api/admin/verifications'&&method==='GET')return json(res,200,{items:store.listVerification(user)});
   const verify=pathname.match(/^\/api\/admin\/verifications\/([\w-]+)$/);
   if(verify&&method==='PATCH')return json(res,200,{user:store.decideVerification(user,verify[1],input.approved,input.reason)});
   if(pathname==='/api/wishes'&&method==='GET')return json(res,200,{items:store.listWishes({category:url.searchParams.get('category'),search:url.searchParams.get('search'),status:url.searchParams.get('status')})});
   if(pathname==='/api/wishes/mine'&&method==='GET'){if(user?.role!=='student')throw new HttpError(user?403:401,'Student account required.');return json(res,200,{items:store.listWishes({mine:user.id,status:url.searchParams.get('status'),category:url.searchParams.get('category')})})}
   if(pathname==='/api/wishes'&&method==='POST')return json(res,201,{item:store.createWish(user,input)});
   const wish=pathname.match(/^\/api\/wishes\/([\w-]+)$/);
   if(wish&&method==='GET'){const item=store.listWishes().find(w=>w.id===wish[1])||(user?.role==='student'?store.listWishes({mine:user.id}).find(w=>w.id===wish[1]):null);if(!item)throw new HttpError(404,'Wish not found.');return json(res,200,{item})}
   if(wish&&method==='PATCH')return json(res,200,{item:store.updateWish(user,wish[1],input)});
   const pledge=pathname.match(/^\/api\/wishes\/([\w-]+)\/pledge$/);
   if(pledge&&method==='POST')return json(res,201,{item:store.pledge(user,pledge[1])});
   const pledgeAction=pathname.match(/^\/api\/pledges\/([\w-]+)\/(cancel|received)$/);
   if(pledgeAction&&method==='POST')return json(res,200,pledgeAction[2]==='cancel'?store.cancelPledge(user,pledgeAction[1]):store.confirmReceived(user,pledgeAction[1]));
   if(pathname==='/api/admin/disputes'&&method==='GET')return json(res,200,{items:store.fulfillment.disputes(user)});
   const disputeResolve=pathname.match(/^\/api\/admin\/disputes\/([\w-]+)\/resolve$/);
   if(disputeResolve&&method==='POST')return json(res,200,{item:store.fulfillment.resolve(user,disputeResolve[1],input)});
   const fulfillmentAction=pathname.match(/^\/api\/fulfillments\/([\w-]+)\/(purchase|progress|delivered|dispute)$/);
   if(fulfillmentAction&&method==='POST')return json(res,200,{item:store.fulfillment.transition(user,fulfillmentAction[1],fulfillmentAction[2],input)});
   const fulfillmentDetail=pathname.match(/^\/api\/fulfillments\/([\w-]+)$/);
   if(fulfillmentDetail&&method==='GET')return json(res,200,{item:store.fulfillment.detail(user,fulfillmentDetail[1])});
   if(pathname==='/api/admin/audit'&&method==='GET')return json(res,200,{items:store.listAudit(user)});
   if(pathname==='/api/pledges'&&method==='GET')return json(res,200,{items:store.listPledges(user)});
   if(pathname==='/api/opportunities'&&method==='GET')return json(res,200,{items:store.listOpportunities()});
   if(pathname==='/api/opportunities'&&method==='POST')return json(res,201,{item:store.addOpportunity(user,input)});
   if(pathname==='/api/opportunities/saved'&&method==='GET')return json(res,200,{ids:store.saved(user)});
   const save=pathname.match(/^\/api\/opportunities\/([\w-]+)\/save$/);
   if(save&&method==='POST')return json(res,200,store.toggleSaved(user,save[1]));
   throw new HttpError(404,'Endpoint not found.');
  }
  if(req.method!=='GET'&&req.method!=='HEAD')throw new HttpError(405,'Method not allowed.');
  const filename=pathname==='/'?'index.html':decodeURIComponent(pathname).replace(/^\//,'');if(!allowed.has(filename))throw new HttpError(404,'Not found.');
  const file=await fs.readFile(path.join(root,filename));res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream','Cache-Control':'no-store'});return res.end(req.method==='HEAD'?undefined:file);
 }catch(err){return json(res,err.status||500,{error:err.status?err.message:'Internal server error.'})}})
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const store=createStore(process.env.DB_PATH||path.join(root,'data','onme.sqlite'));
 if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD)store.bootstrapAdmin(process.env.ADMIN_EMAIL,process.env.ADMIN_PASSWORD);
 const port=Number(process.env.PORT||4173);createServer(store).listen(port,()=>console.log(`OnMe platform running at http://localhost:${port}`));
}
