;(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;if(root)root.MusicEngine=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function normalize(value){return String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g," and ").replace(/[^\p{L}\p{N}]+/gu," ").trim().replace(/\s+/g," ")}
function artistCreditName(credit){if(!Array.isArray(credit))return "";return credit.map(part=>typeof part==="string"?part:(part?.name||"")+(part?.joinphrase||"")).join("").trim()}
function safeExternalUrl(value,allowed){try{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password&&allowed.includes(url.hostname)?url.href:""}catch{return ""}}
function collectMatches(itunes,recordings,title,artist){
 const wantedTitle=normalize(title),wantedArtist=normalize(artist),map=new Map();
 function put(record,source){
  const name=record.artist||"",key=normalize(record.title)+"|"+normalize(name);
  if(!record.title||normalize(record.title)!==wantedTitle||(wantedArtist&&normalize(name)!==wantedArtist))return;
  let item=map.get(key);if(!item){item={title:record.title,artist:name,albums:new Set(),years:new Set(),genres:new Set(),cover:"",urls:[],sources:new Set()};map.set(key,item)}
  if(record.album)item.albums.add(record.album);if(record.year)item.years.add(record.year);if(record.genre)item.genres.add(record.genre);if(!item.cover&&record.cover)item.cover=safeExternalUrl(record.cover,["is1-ssl.mzstatic.com","is2-ssl.mzstatic.com","is3-ssl.mzstatic.com","is4-ssl.mzstatic.com","is5-ssl.mzstatic.com"]);if(record.url){const url=safeExternalUrl(record.url,["music.apple.com","musicbrainz.org"]);if(url)item.urls.push(url)}item.sources.add(source);
 }
 for(const item of Array.isArray(itunes)?itunes:[])put({title:item.trackName,artist:item.artistName,album:item.collectionName,year:item.releaseDate?.slice(0,4),genre:item.primaryGenreName,cover:item.artworkUrl100,url:item.trackViewUrl},"iTunes");
 for(const item of Array.isArray(recordings)?recordings:[]){const artistName=artistCreditName(item["artist-credit"])||"Unknown artist",release=item.releases?.[0];put({title:item.title,artist:artistName,album:release?.title,year:release?.date?.slice(0,4),genre:item.tags?.[0]?.name,url:"https://musicbrainz.org/recording/"+item.id},"MusicBrainz")}
 return [...map.values()].map(item=>({...item,albums:[...item.albums],years:[...item.years],genres:[...item.genres],sources:[...item.sources],url:item.urls[0]||""})).sort((a,b)=>a.title.localeCompare(b.title)||a.artist.localeCompare(b.artist));
}
function scoreFootprint(matches){if(!matches.length)return null;const releases=new Set(matches.flatMap(item=>item.albums)).size;return Math.max(0,Math.min(100,100-Math.round(19*Math.log2(1+matches.length)+4*Math.log2(1+releases))))}
return {normalize,artistCreditName,collectMatches,scoreFootprint};
});