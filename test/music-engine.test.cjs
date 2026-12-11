const test=require('node:test');
const assert=require('node:assert/strict');
const {normalize,artistCreditName,collectMatches,parseWebSearch,assessDiscovery}=require('../music-engine.js');

test('normalizes punctuation, accents and spacing',()=>assert.equal(normalize('  Café—DEL   Mar '),'cafe del mar'));
test('reads MusicBrainz artist credits including join phrases',()=>assert.equal(artistCreditName([{name:'Artist A',joinphrase:' feat. '},{name:'Artist B',joinphrase:''}]),'Artist A feat. Artist B'));
test('deduplicates provider results and accepts normalized exact matches',()=>{
 const matches=collectMatches([{trackName:'Song',artistName:'Artist',collectionName:'Album',trackViewUrl:'https://music.apple.com/song'}],[{title:'Song','artist-credit':[{name:'Artist',joinphrase:''}],releases:[{title:'Album'}],id:'abc'}],'song','artist');
 assert.equal(matches.length,1);assert.deepEqual(new Set(matches[0].sources),new Set(['iTunes','MusicBrainz']));assert.deepEqual(matches[0].albums,['Album']);
});
test('filters unrelated titles and artists',()=>assert.equal(collectMatches([{trackName:'Song (Live)',artistName:'Other'}],[],'Song','Artist').length,0));
test('does not count unsafe external links',()=>{const matches=collectMatches([{trackName:'Song',artistName:'Artist',trackViewUrl:'javascript:alert(1)',artworkUrl100:'https://evil.example/cover.jpg'}],[],'Song','Artist');assert.equal(matches[0].url,'');assert.equal(matches[0].cover,'')});
test('extracts distinct domains from search-engine reader output',()=>{const parsed=parseWebSearch('Results: [Song review](https://music.example/review) [Song profile](https://lyrics.example/song) [Duplicate](https://music.example/other)','Google');assert.equal(parsed.ok,true);assert.equal(parsed.mentions,2)});
test('scores a low-footprint track as a potential gem',()=>{const result=assessDiscovery({webSearches:[{ok:true,mentions:1,results:[{domain:'smallblog.example'}]}],matches:[],catalogCounts:{itunesOk:true,itunes:1}});assert.ok(result.score>=82);assert.equal(result.level,'gem')});
test('scores a heavily indexed track as overexposed',()=>{const results=Array.from({length:25},(_,i)=>({domain:'site'+i+'.example'}));const result=assessDiscovery({webSearches:[{ok:true,mentions:25,results}],matches:Array.from({length:15},()=>({})),catalogCounts:{itunesOk:true,itunes:100,musicbrainzOk:true,musicbrainz:100}});assert.ok(result.score<20);assert.equal(result.level,'over')});
test('does not convert total provider failure into a fake zero score',()=>{const result=assessDiscovery({webSearches:[],matches:[],catalogCounts:{}});assert.equal(result.score,null);assert.equal(result.level,'unknown')});
test('allows blank artist search and rejects credentialed URLs',()=>{const matches=collectMatches([{trackName:'Song',artistName:'Artist',trackViewUrl:'https://user:pass@music.apple.com/song'}],[],'Song','');assert.equal(matches.length,1);assert.equal(matches[0].url,'')});
