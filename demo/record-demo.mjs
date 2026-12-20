import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createStore} from '../db.js';
import {createServer} from '../server.js';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_CORE_PATH||'/tmp/onme-demo-tools/node_modules/playwright-core');
const temp=mkdtempSync(path.join(tmpdir(),'onme-demo-'));
process.env.DOCUMENT_DIR=path.join(temp,'documents');
const store=createStore(path.join(temp,'onme-demo.sqlite'));
const adminEmail='admin@onme-demo.test',adminPassword='SyntheticAdminPass-2026';
store.bootstrapAdmin(adminEmail,adminPassword);
const server=createServer(store);
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,recordVideo:{dir:path.join(temp,'recordings'),size:{width:1920,height:1080}}});
await context.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{
 const ring=document.createElement('div');ring.style.cssText='position:fixed;width:46px;height:46px;border:3px solid #f58608;border-radius:50%;pointer-events:none;z-index:2147483646;left:-50px;top:-50px;opacity:0;transform:translate(-50%,-50%) scale(.45);transition:opacity .2s,transform .25s';
 const cursor=document.createElement('div');cursor.style.cssText='position:fixed;width:31px;height:36px;pointer-events:none;z-index:2147483647;left:-50px;top:-50px;filter:drop-shadow(1px 2px 2px #0008)';cursor.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="31" height="36" viewBox="0 0 31 36"><path d="M3 2v27l7-8 6 12 5-3-6-11h12z" fill="white" stroke="#222" stroke-width="2.5" stroke-linejoin="round"/><path d="M3 2v27l7-8" fill="none" stroke="#f58608" stroke-width="2"/></svg>';
 document.body.append(ring,cursor);document.addEventListener('mousemove',event=>{cursor.style.left=event.clientX+'px';cursor.style.top=event.clientY+'px';ring.style.left=event.clientX+'px';ring.style.top=event.clientY+'px'});document.addEventListener('mousedown',()=>{ring.style.opacity='.9';ring.style.transform='translate(-50%,-50%) scale(1)'});document.addEventListener('mouseup',()=>{ring.style.opacity='0';ring.style.transform='translate(-50%,-50%) scale(1.35)'})
})});
const page=await context.newPage();page.on('dialog',async dialog=>{await dialog.accept(dialog.type()==='prompt'?'DEMO-TRACK-001':undefined)});
const fast=Boolean(process.env.DEMO_FAST),pause=ms=>page.waitForTimeout(fast?50:ms);
let pointer={x:960,y:540};
const moveTo=async selector=>{const loc=page.locator(selector).first();await loc.scrollIntoViewIfNeeded();const box=await loc.boundingBox();if(!box)throw Error(`Target not visible: ${selector}`);const target={x:box.x+box.width/2,y:box.y+box.height/2};if(fast){await page.mouse.move(target.x,target.y)}else{const from={...pointer};for(let step=1;step<=22;step++){const t=step/22,eased=t*t*(3-2*t);await page.mouse.move(from.x+(target.x-from.x)*eased,from.y+(target.y-from.y)*eased);await page.waitForTimeout(9)}}pointer=target;return loc};
const click=async selector=>{const loc=await moveTo(selector);await pause(90);await loc.click();await pause(780)};
const type=async(selector,value)=>{const loc=await moveTo(selector);await loc.click();await loc.fill('');await loc.pressSequentially(value,{delay:fast?0:50});await pause(240)};
const select=async(selector,value)=>{const loc=await moveTo(selector);await loc.selectOption(value);await pause(400)};
const nav=async name=>click('#sideNav [data-nav="'+name+'"]');
const signout=async()=>{await nav('profile');await click('[data-logout]:visible');await click('#accountButton');await page.locator('#loginForm').waitFor()};
const login=async(email,password)=>{await type('#loginForm [name=email]',email);await type('#loginForm [name=password]',password);await click('#loginForm button[type=submit]');await page.locator('#profileForm').waitFor()};
const demoPdf=path.join(temp,'SYNTHETIC-ENROLLMENT.pdf');writeFileSync(demoPdf,'%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF\n');
const studentEmail='student@onme-demo.test',supporterEmail='supporter@onme-demo.test';
const studentPassword='SyntheticStudentPass-2026',supporterPassword='SyntheticSupportPass-2026';
const started=Date.now();
try{
 await page.goto(origin);await page.locator('.hero').waitFor();await pause(2000);
 await click('#accountButton');await type('#registerForm [name=name]','Alex Morgan');await type('#registerForm [name=email]',studentEmail);await type('#registerForm [name=password]',studentPassword);await select('#registerForm [name=role]','student');await type('#registerForm [name=university]','Example University');await click('#registerForm button');await page.locator('#profileForm').waitFor();await pause(900);
 await nav('create');await type('#verifyForm [name=university]','Example University');await moveTo('#verifyForm [name=document]');await page.locator('#verifyForm [name=document]').setInputFiles(demoPdf);await pause(1100);await click('#verifyForm button[type=submit]');await page.getByText('Verification pending').first().waitFor();await pause(950);
 await signout();await login(adminEmail,adminPassword);await page.getByText('Pending student verifications').first().waitFor();await pause(900);await click('[data-verify][data-approved=true]');await page.getByText('No pending requests.').first().waitFor();await pause(800);await page.locator('#opportunityForm [name=title]').scrollIntoViewIfNeeded();await type('#opportunityForm [name=title]','Campus Study Workshop');await select('#opportunityForm [name=kind]','event');await type('#opportunityForm [name=description]','Free study skills workshop for students.');await type('#opportunityForm [name=location]','Campus Library');await click('#opportunityForm button');await pause(900);
 await signout();await login(studentEmail,studentPassword);await nav('create');await type('#wishForm [name=title]','Study Essentials Kit');await type('#wishForm [name=price]','450');await select('#wishForm [name=category]','Books');await type('#wishForm [name=quantity]','1');await type('#wishForm [name=description]','Textbooks and notebooks for the new semester.');await type('#wishForm [name=reason]','Helps me prepare for my courses.');await pause(650);await click('#wishForm button[value=draft]');await page.getByText('My wishlist').first().waitFor();await pause(900);await click('[data-publish]');await page.getByText('active',{exact:true}).first().waitFor();await pause(900);
 await signout();await type('#registerForm [name=name]','Jordan Lee');await type('#registerForm [name=email]',supporterEmail);await type('#registerForm [name=password]',supporterPassword);await select('#registerForm [name=role]','supporter');await click('#registerForm button');await page.locator('#profileForm').waitFor();await nav('explore');await type('#search','Study');await pause(700);await click('[data-wish]');await pause(1100);await click('[data-pledge]');await nav('perks');await page.getByText('Campus Study Workshop').first().waitFor();await pause(900);await click('[data-save]');await nav('profile');await page.getByText('My support').first().waitFor();await pause(900);await page.locator('#businessForm [name=business_name]').scrollIntoViewIfNeeded();await type('#businessForm [name=business_name]','Demo Campus Books');await type('#businessForm [name=website]','https://example.org');await click('#businessForm button');await page.getByText('pending',{exact:false}).first().waitFor();await pause(700);await page.getByText('My support').first().scrollIntoViewIfNeeded();
 await click('[data-fulfillment][data-action=purchase]');await page.locator('[data-fulfillment][data-action=progress]').first().waitFor();await pause(600);await click('[data-fulfillment][data-action=progress]');await page.locator('[data-fulfillment][data-action=delivered]').first().waitFor();await pause(600);await click('[data-fulfillment][data-action=delivered]');await pause(900);
 await signout();await login(studentEmail,studentPassword);await page.getByText('Delivery status').first().waitFor();await pause(1400);await click('[data-received]');await page.getByText('completed',{exact:false}).first().waitFor();await pause(900);await page.getByText('Notifications',{exact:false}).first().scrollIntoViewIfNeeded();await pause(2000);
 const video=page.video();await context.close();await video.saveAs(path.resolve('demo/onme-browser-recording.webm'));
 console.log('RECORDED demo/onme-browser-recording.webm; seconds:',((Date.now()-started)/1000).toFixed(1));
}catch(error){console.log('Demo failure:',page.url(),await page.locator('#toast').textContent({timeout:1000}).catch(()=>'<no toast>'));throw error}finally{await browser.close();await new Promise(resolve=>server.close(resolve));store.close();rmSync(temp,{recursive:true,force:true})}
