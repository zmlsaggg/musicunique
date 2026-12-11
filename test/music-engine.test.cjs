const test = require('node:test');
const assert = require('node:assert/strict');
const { normalize, artistCreditName, collectMatches, scoreFootprint } = require('../music-engine.js');

test('normalizes punctuation, accents and spacing', () => assert.equal(normalize('  Café—DEL   Mar '), 'cafe del mar'));
test('reads MusicBrainz artist credits including join phrases', () => {
  assert.equal(artistCreditName([{name:'Artist A',joinphrase:' feat. '},{name:'Artist B',joinphrase:''}]), 'Artist A feat. Artist B');
});
test('deduplicates the same track across catalog providers', () => {
  const matches = collectMatches(
    [{trackName:'Song',artistName:'Artist',collectionName:'Album',trackViewUrl:'https://music.apple.com/song'}],
    [{title:'Song','artist-credit':[{name:'Artist',joinphrase:''}],releases:[{title:'Album'}],id:'abc'}],
    'song','artist'
  );
  assert.equal(matches.length,1);
  assert.deepEqual(new Set(matches[0].sources),new Set(['iTunes','MusicBrainz']));
  assert.deepEqual(matches[0].albums,['Album']);
});
test('filters exact normalized title and artist', () => {
  const matches=collectMatches([{trackName:'Song (Live)',artistName:'Artist'},{trackName:'Song',artistName:'Other'}],[],'Song','Artist');
  assert.equal(matches.length,0);
});
test('does not count unsafe external links', () => {
  const matches=collectMatches([{trackName:'Song',artistName:'Artist',trackViewUrl:'javascript:alert(1)',artworkUrl100:'https://evil.example/cover.jpg'}],[],'Song','Artist');
  assert.equal(matches[0].url,'');
  assert.equal(matches[0].cover,'');
});
test('returns null for no matches and bounded score for matches', () => {
  assert.equal(scoreFootprint([]),null);
  const score=scoreFootprint([{albums:['Album']}]);
  assert.ok(score>=0&&score<=100);
});

test('rejects URLs containing embedded credentials', () => {
  const matches=collectMatches([{trackName:'Song',artistName:'Artist',trackViewUrl:'https://user:pass@music.apple.com/song'}],[],'Song','Artist');
  assert.equal(matches[0].url,'');
});
