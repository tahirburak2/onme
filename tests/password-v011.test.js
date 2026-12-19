import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../db.js';
import {createServer} from '../server.js';

test('password change verifies current secret, revokes other sessions, and notifies owner',async()=>{
 const s=createStore(),server=createServer(s);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;const password='original-password-123';const first=s.register({name:'Tester',email:'password@test.example',password,role:'supporter'}),second=s.login({email:'password@test.example',password});const change=(token,body)=>fetch(base+'/api/auth/password',{method:'POST',headers:token?{Cookie:'onme_session='+token}:{},body:JSON.stringify(body)});
 try{assert.equal((await change(null,{current_password:password,new_password:'replacement-password-123'})).status,401);assert.equal((await change(first.token,{current_password:'incorrect',new_password:'replacement-password-123'})).status,401);assert.equal((await change(first.token,{current_password:password,new_password:password})).status,400);assert.equal((await change(first.token,{current_password:password,new_password:'short'})).status,400);assert.equal((await change(first.token,{current_password:password,new_password:'replacement-password-123'})).status,200);assert.ok(s.session(first.token));assert.equal(s.session(second.token),null);assert.throws(()=>s.login({email:'password@test.example',password}),{status:401});assert.ok(s.login({email:'password@test.example',password:'replacement-password-123'}).token);assert.equal(s.notifications.list(first.user).filter(n=>n.type==='security').length,1)}finally{await new Promise(resolve=>server.close(resolve));s.close()}
});
