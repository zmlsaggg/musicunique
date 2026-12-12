;(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;if(root)root.MusicEngine=api;})(typeof window!=="undefined"?window:typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function normalize(value){return String(value??"").normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/&/g," and ").replace(/[^\\p{L}\\p{N}]+/gu," ").trim().replace(/\\s+/g," ")}
function artistCreditName(credit){if(!Array.isArray(credit))return "";return credit.map(part=>typeof part==="string"?part:(part?.name||"")+(part?.joinphrase||"")).join("").trim()}
function safeExternalUrl(value,allowed){try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&allowed.some(host=>u.hostname===host||u.hostname.endsWith("."+host))?u.href:""}catch{return ""}}
function artistMatches(found,wanted){const a=normalize(found),b=normalize(wanted);return !b||a===b||a.includes(b)||b.includes(a)}
function collectMatches(itunes,recordings,title,artist){
 const wantedTitle=normalize(title),wantedArtist=normalize(artist),map=new Map();
 function put(record,source){const name=record.artist||"",nt=normalize(record.title);if(!record.title||!(nt===wantedTitle||nt.startsWith(wantedTitle+" ")||wantedTitle.startsWith(nt+" "))||!artistMatches(name,wantedArtist))return;const key=nt+"|"+normalize(name);let item=map.get(key);if(!item){item={title:record.title,artist:name,albums:new Set(),years:new Set(),genres:new Set(),cover:"",urls:[],sources:new Set()};map.set(key,item)}if(record.album)item.albums.add(record.album);if(record.year)item.years.add(record.year);if(record.genre)item.genres.add(record.genre);if(!item.cover&&record.cover)item.cover=safeExternalUrl(record.cover,["mzstatic.com"]);if(record.url){const u=safeExternalUrl(record.url,["music.apple.com","musicbrainz.org"]);if(u)item.urls.push(u)}item.sources.add(source)}
 for(const x of Array.isArray(itunes)?itunes:[])put({title:x.trackName,artist:x.artistName,album:x.collectionName,year:x.releaseDate?.slice(0,4),genre:x.primaryGenreName,cover:x.artworkUrl100,url:x.trackViewUrl},"iTunes");
 for(const x of Array.isArray(recordings)?recordings:[]){const artist=artistCreditName(x["artist-credit"])||"Unknown artist",release=x.releases?.[0];put({title:x.title,artist,album:release?.title,year:release?.date?.slice(0,4),genre:x.tags?.[0]?.name,url:"https://musicbrainz.org/recording/"+x.id},"MusicBrainz")}
 return [...map.values()].map(x=>({...x,albums:[...x.albums],years:[...x.years],genres:[...x.genres],sources:[...x.sources],url:x.urls[0]||""}));
}
function parseWebSearch(text,provider){
 const raw=String(text||""),results=[],seen=new Set();
 const patterns=[...raw.matchAll(/\\[([^\\]]{2,240})\\]\\((https?:\\/\\/[^\\s)]+)\\)/g),...raw.matchAll(/(?:^|\\n)\\s*(?:\\d+\\.\\s*)?([^\\n]{3,180})\\n(?:\\s*)(https?:\\/\\/[^\\s<>)]{8,})/g)];
 for(const m of patterns){const label=m[1]||"",candidate=m[2]||m[3];try{const u=new URL(candidate);if(!/^https?:$/.test(u.protocol)||!u.hostname||/(^|\\.)((google|bing|r\\.jina)\\.com|microsoft\\.com)$/.test(u.hostname))continue;u.hash="";const key=u.hostname+u.pathname;if(seen.has(key))continue;seen.add(key);results.push({title:label.trim()||u.hostname,url:u.href,domain:u.hostname.replace(/^www\\./,""),provider})}catch{}}
 if(!results.length){for(const m of raw.matchAll(/https?:\\/\\/[^\\s<>)]{8,}/g)){try{const u=new URL(m[0]);if(/(google|bing|jina)\\./.test(u.hostname))continue;const key=u.hostname+u.pathname;if(!seen.has(key)){seen.add(key);results.push({title:u.hostname,url:u.href,domain:u.hostname.replace(/^www\\./,""),provider})}}catch{}}}
 const blocked=/captcha|unusual traffic|access denied|robot check|temporarily blocked/i.test(raw),explicitEmpty=/no results found|did not match any documents|no results for/i.test(raw);
 return {provider,ok:!blocked&&(results.length>0||explicitEmpty),blocked,results:results.slice(0,60),mentions:results.length};
}
const PLATFORM_WEIGHTS={youtube:13,spotify:12,soundcloud:11,bandcamp:9,genius:8,reddit:7,tiktok:9,instagram:5,deezer:5,apple:6,amazon:4,lastfm:6,rateyourmusic:7,discogs:5,musicbrainz:2};
function assessDiscovery({webSearches=[],matches=[],catalogCounts={}}){
 const searches=webSearches.filter(x=>x&&x.ok),all=searches.flatMap(x=>x.results||[]),unique=new Map();
 for(const r of all){try{const u=new URL(r.url);unique.set(u.hostname+u.pathname,r)}catch{}}
 const results=[...unique.values()],domains=new Set(results.map(r=>r.domain)),hosts=[...domains].join(" ").toLowerCase();
 const platformSignals=Object.entries(PLATFORM_WEIGHTS).filter(([key])=>hosts.includes(key)).map(([key,weight])=>({platform:key,weight}));
 const platformWeight=platformSignals.reduce((n,x)=>n+x.weight,0),catalogHits=Number(catalogCounts.itunes||0)+Number(catalogCounts.musicbrainz||0),exact=matches.length;
 if(!searches.length&&!catalogCounts.itunesOk&&!catalogCounts.musicbrainzOk)return {score:null,verdict:"Не удалось собрать данные",level:"unknown",confidence:"нет данных",explain:"Поисковики и музыкальные каталоги не вернули данные. Это не означает, что трек редкий."};
 // Search-result footprint is deliberately asymmetric: known music platforms matter more than one obscure blog.
 const footprint=results.length*3.1+domains.size*1.6+platformWeight+Math.min(Math.log2(1+catalogHits)*1.5,9)+Math.min(exact,15)*1.2;
 let score=Math.max(0,Math.min(100,Math.round(100-footprint)));
 const enoughEvidence=searches.length>=3&&domains.size>=3&&results.length>=4;
 if(!enoughEvidence)score=Math.min(score,64);
 let verdict,level;
 if(!enoughEvidence){verdict="Слишком мало следов для уверенного вердикта";level="thin"}
 else if(score>=82){verdict="Похоже на скрытый гем";level="gem"}else if(score>=65){verdict="Недооценённая находка";level="under"}else if(score>=42){verdict="Есть своя аудитория";level="mid"}else if(score>=20){verdict="Уже довольно на слуху";level="known"}else{verdict="Сильно засвеченный трек";level="over"}
 const confidence=enoughEvidence&&catalogCounts.itunesOk&&catalogCounts.musicbrainzOk?"средняя":enoughEvidence?"низкая":"недостаточно данных";
 const platforms=platformSignals.map(x=>x.platform).join(", ")||"крупные платформы не обнаружены";
 const explain="Найдено "+results.length+" уникальных страниц на "+domains.size+" доменах. Платформы/сообщества: "+platforms+". Каталоги: "+catalogHits+" записей; точных совпадений: "+exact+". "+(enoughEvidence?"Оценка показывает публичную заметность, не реальные прослушивания.":"Поисковая выборка слишком мала: сервис не станет называть трек гемом только из-за отсутствия результатов.");
 return {score,verdict,level,confidence,explain,webMentions:results.length,domains:domains.size,catalogHits,exact,platforms:platformSignals.map(x=>x.platform)};
}
return {normalize,artistCreditName,collectMatches,safeExternalUrl,parseWebSearch,assessDiscovery};
});