;(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;if(root)root.MusicEngine=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function normalize(value){return String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g," and ").replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ")}
function artistCreditName(credit){if(!Array.isArray(credit))return "";return credit.map(part=>typeof part==="string"?part:(part?.name||"")+(part?.joinphrase||"")).join("").trim()}
function safeExternalUrl(value,allowed){try{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password&&allowed.includes(url.hostname)?url.href:""}catch{return ""}}
function artistMatches(found,wanted){const a=normalize(found),b=normalize(wanted);return !b||a===b||a.includes(b)||b.includes(a)}
function collectMatches(itunes,recordings,title,artist){
 const wantedTitle=normalize(title),wantedArtist=normalize(artist),map=new Map();
 function put(record,source){
  const name=record.artist||"",normalizedTitle=normalize(record.title);
  if(!record.title||!(normalizedTitle===wantedTitle||normalizedTitle.startsWith(wantedTitle+" ")||wantedTitle.startsWith(normalizedTitle+" "))||!artistMatches(name,wantedArtist))return;
  const key=normalizedTitle+"|"+normalize(name);let item=map.get(key);
  if(!item){item={title:record.title,artist:name,albums:new Set(),years:new Set(),genres:new Set(),cover:"",urls:[],sources:new Set()};map.set(key,item)}
  if(record.album)item.albums.add(record.album);if(record.year)item.years.add(record.year);if(record.genre)item.genres.add(record.genre);
  if(!item.cover&&record.cover)item.cover=safeExternalUrl(record.cover,["is1-ssl.mzstatic.com","is2-ssl.mzstatic.com","is3-ssl.mzstatic.com","is4-ssl.mzstatic.com","is5-ssl.mzstatic.com"]);
  if(record.url){const url=safeExternalUrl(record.url,["music.apple.com","musicbrainz.org"]);if(url)item.urls.push(url)}item.sources.add(source);
 }
 for(const item of Array.isArray(itunes)?itunes:[])put({title:item.trackName,artist:item.artistName,album:item.collectionName,year:item.releaseDate?.slice(0,4),genre:item.primaryGenreName,cover:item.artworkUrl100,url:item.trackViewUrl},"iTunes");
 for(const item of Array.isArray(recordings)?recordings:[]){const artistName=artistCreditName(item["artist-credit"])||"Unknown artist",release=item.releases?.[0];put({title:item.title,artist:artistName,album:release?.title,year:release?.date?.slice(0,4),genre:item.tags?.[0]?.name,url:"https://musicbrainz.org/recording/"+item.id},"MusicBrainz")}
 return [...map.values()].map(item=>({...item,albums:[...item.albums],years:[...item.years],genres:[...item.genres],sources:[...item.sources],url:item.urls[0]||""})).sort((a,b)=>a.title.localeCompare(b.title)||a.artist.localeCompare(b.artist));
}
function parseWebSearch(text,provider){
 const raw=String(text||""),links=[...raw.matchAll(/\[([^\]]{2,180})\]\((https?:\/\/[^\s)]+)\)/g)],seen=new Set(),results=[];
 for(const m of links){try{const u=new URL(m[2]);if(!/^https?:$/.test(u.protocol)||/google\.|bing\.|r\.jina\.ai/.test(u.hostname))continue;const host=u.hostname.replace(/^www\./,"");if(seen.has(host))continue;seen.add(host);results.push({title:m[1].trim(),url:u.href,domain:host,provider})}catch{}}
 // Reader output sometimes renders plain result URLs rather than Markdown links.
 if(!results.length){for(const m of raw.matchAll(/https?:\/\/[^\s<>)]{8,}/g)){try{const u=new URL(m[0]);const host=u.hostname.replace(/^www\./,"");if(!seen.has(host)&&!/(google|bing|jina)\./.test(host)){seen.add(host);results.push({title:host,url:u.href,domain:host,provider})}}catch{}}}
 const explicitEmpty=/no results found|did not match any documents|no results for/i.test(raw);return {provider,ok:results.length>0||explicitEmpty,results:results.slice(0,30),mentions:results.length};
}
function assessDiscovery({webSearches=[],matches=[],catalogCounts={}}){
 const searches=webSearches.filter(x=>x&&x.ok),domains=new Set(searches.flatMap(x=>(x.results||[]).map(r=>r.domain))),webMentions=searches.reduce((n,x)=>n+(x.mentions||0),0),catalogHits=Number(catalogCounts.itunes||0)+Number(catalogCounts.musicbrainz||0),exact=matches.length;
 if(!searches.length&&!catalogCounts.itunesOk&&!catalogCounts.musicbrainzOk)return {score:null,verdict:"Не удалось собрать данные",level:"unknown",confidence:"нет данных",explain:"Поисковый источник и музыкальные каталоги не ответили. Это не означает, что трек редкий."};
 const footprint=webMentions*1.35+domains.size*2.2+Math.min(Math.log2(1+catalogHits)*3,18)+Math.min(exact,20)*1.5;
 const score=Math.max(0,Math.min(100,Math.round(100-footprint*1.55)));
 let verdict,level;
 if(score>=82){verdict="Похоже на скрытый гем";level="gem"}
 else if(score>=65){verdict="Недооценённая находка";level="under"}
 else if(score>=42){verdict="Есть своя аудитория";level="mid"}
 else if(score>=20){verdict="Уже довольно на слуху";level="known"}
 else{verdict="Сильно засвеченный трек";level="over"}
 const confidence=searches.length>=2&&(catalogCounts.itunesOk||catalogCounts.musicbrainzOk)?"средняя":searches.length>=1||catalogCounts.itunesOk||catalogCounts.musicbrainzOk?"низкая":"очень низкая";
 const explain="Оценка учитывает "+webMentions+" найденных веб-упоминаний на "+domains.size+" разных доменах, "+catalogHits+" результатов музыкальных каталогов и "+exact+" точных совпадений. Это оценка заметности по доступной выборке, а не прослушиваний или качества.";
 return {score,verdict,level,confidence,explain,webMentions,domains:domains.size,catalogHits,exact};
}
return {normalize,artistCreditName,collectMatches,safeExternalUrl,parseWebSearch,assessDiscovery};
});