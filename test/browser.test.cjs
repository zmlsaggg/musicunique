const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

test('MusicUnique combines provider data into one exact track',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.route('https://itunes.apple.com/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({results:[{trackName:'Star Shopping',artistName:'Lil Peep',collectionName:'Come Over When You’re Sober, Pt. 1',releaseDate:'2017-08-15T00:00:00Z',primaryGenreName:'Hip-Hop/Rap',trackViewUrl:'https://music.apple.com/us/song/star-shopping',artworkUrl100:''}]})}));
  await page.route('https://musicbrainz.org/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({recordings:[{id:'recording-id',title:'Star Shopping','artist-credit':[{name:'Lil Peep',joinphrase:''}],releases:[{title:'Come Over When You’re Sober, Pt. 1',date:'2017'}]}]})}));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.locator('#title').fill('Star Shopping');
  await page.locator('#artist').fill('Lil Peep');
  await page.locator('#go').click();
  await page.waitForFunction(()=>document.querySelector('#resultstate').textContent==='2/2 CATALOGS REPLIED');
  assert.equal(await page.locator('#matches').innerText(),'1');
  assert.equal(await page.locator('.track').count(),1);
  assert.notEqual(await page.locator('#score').innerText(),'—');
 }finally{await browser.close()}
});

test('MusicUnique does not invent a score for zero exact matches',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.route('https://itunes.apple.com/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({results:[]})}));
  await page.route('https://musicbrainz.org/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({recordings:[]})}));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.locator('#title').fill('A track that does not exist');
  await page.locator('#go').click();
  await page.waitForFunction(()=>document.querySelector('#resultstate').textContent==='2/2 CATALOGS REPLIED');
  assert.equal(await page.locator('#matches').innerText(),'0');
  assert.equal(await page.locator('#score').innerText(),'—');
 }finally{await browser.close()}
});
