const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

test('MusicUnique combines web and catalog evidence into a human verdict',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.route('https://itunes.apple.com/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({resultCount:1,results:[{trackName:'Star Shopping',artistName:'Lil Peep',collectionName:'Come Over When You’re Sober, Pt. 1',releaseDate:'2017-08-15T00:00:00Z',primaryGenreName:'Hip-Hop/Rap',trackViewUrl:'https://music.apple.com/us/song/star-shopping',artworkUrl100:''}]})}));
  await page.route('https://musicbrainz.org/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({count:1,recordings:[{id:'recording-id',title:'Star Shopping','artist-credit':[{name:'Lil Peep',joinphrase:''}],releases:[{title:'Come Over When You’re Sober, Pt. 1',date:'2017'}]}]})}));
  await page.route('https://r.jina.ai/**',route=>route.fulfill({status:200,contentType:'text/plain',headers:{'access-control-allow-origin':'*'},body:'Search results: [Star Shopping - Genius](https://genius.com/lil-peep-star-shopping-lyrics)'}));
  await page.goto(pathToFileURL(path.resolve('index.html')).href);\n  assert.equal(await page.evaluate(()=>typeof window.MusicEngine?.parseWebSearch),'function');
  await page.locator('#title').fill('Star Shopping');await page.locator('#artist').fill('Lil Peep');await page.locator('#go').click();
  await page.waitForFunction(()=>document.querySelector('#resultstate').textContent.includes('2/2 CATALOGS'));
  assert.equal(await page.locator('#matches').innerText(),'2');
  assert.equal(await page.locator('.track').count(),2); // one catalog match + one deduplicated web source
  assert.notEqual(await page.locator('#score').innerText(),'—');
  assert.notEqual(await page.locator('#verdict').innerText(),'Your next discovery starts here');
 }finally{await browser.close()}
});

test('MusicUnique shows no score when every provider fails',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.route('https://itunes.apple.com/**',route=>route.abort());
  await page.route('https://musicbrainz.org/**',route=>route.abort());
  await page.route('https://r.jina.ai/**',route=>route.abort());
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.locator('#title').fill('Unknown track');await page.locator('#go').click();
  await page.waitForFunction(()=>document.querySelector('#resultstate').textContent==='NO USABLE SEARCH DATA');
  assert.equal(await page.locator('#score').innerText(),'—');
  assert.match(await page.locator('#verdict').innerText(),/не удалось/i);
 }finally{await browser.close()}
});
