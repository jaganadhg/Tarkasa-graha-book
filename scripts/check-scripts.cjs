// Exercise the same tables as the web reader on the complete book.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync('_book/assets/' + name, 'utf8');
const {passages, sanskrit} = vm.runInNewContext(
  read('passages.js') + '\n' + read('scripts.js') + '\n({passages,sanskrit})'
);
const sample = {
  Deva: 'निधाय', Beng: 'নিধায', Assam: 'নিধায', Gujr: 'નિધાય', Guru: 'ਨਿਧਾਯ',
  Knda: 'ನಿಧಾಯ', Mlym: 'നിധായ', Orya: 'ନିଧାଯ', Taml: 'நிதா⁴ய', Telu: 'నిధాయ', Latn: 'nidhāya'
};
assert.equal(sanskrit(passages[0].sa, 'Latn'),
  'nidhāya hṛdi viśveśaṃ vidhāya guruvandanam | bālānāṃ sukhabodhāya kriyate tarkasaṃgrahaḥ ||');
assert.equal(sanskrit('वर्ण', 'Assam'), 'ৱৰ্ণ');
assert.equal(sanskrit(passages[0].sa, 'Mlym'),
  'നിധായ ഹൃദി വിശ്വേശം വിധായ ഗുരുവന്ദനം । ബാലാനാം സുഖബോധായ ക്രിയതേ തർകസംഗ്രഹഃ ॥');
assert.equal(sanskrit('गुरुवन्दनम्। कर्म धर्मः पर्वतः वर्णः', 'Mlym'),
  'ഗുരുവന്ദനം। കർമ ധർമഃ പർവതഃ വർണഃ');
assert.equal(sanskrit('वह्निमान् आत्मन् ण् ल् ळ् र्', 'Mlym'), 'വഹ്നിമാൻ ആത്മൻ ൺ ൽ ൾ ർ');
assert.equal(sanskrit('धूमवान्स पक्षः संदिग्धसाध्यवान्पक्षः', 'Mlym'),
  'ധൂമവാൻസ പക്ഷഃ സംദിഗ്ധസാധ്യവാൻപക്ഷഃ');
assert.equal(sanskrit('केवलान्वयि साध्याभाववान्विपक्षः', 'Mlym'),
  'കേവലാന്വയി സാധ്യാഭാവവാൻവിപക്ഷഃ');
assert.equal(sanskrit('कार्यम् इन्द्रियम् गन्धः अनन्तम् अन्वयः पिण्डम् कम्पः', 'Mlym'),
  'കാര്യം ഇന്ദ്രിയം ഗന്ധഃ അനന്തം അന്വയഃ പിണ്ഡം കമ്പഃ');
assert.equal(sanskrit('गुरुवन्दनम्\nआत्मन्॥', 'Mlym'), 'ഗുരുവന്ദനം\nആത്മൻ॥');
assert.equal(sanskrit('ज्ञाने', 'Latn'), 'jñāne');
const glossary = fs.readFileSync('_book/glossary.html', 'utf8');
const headwords = [...glossary.matchAll(/<span class="sa" lang="sa-Deva">([^<]+)<\/span><em>([^<]+)<\/em>/gu)];
assert(headwords.length > 0);
for (const [, sa, roman] of headwords) assert.equal(sanskrit(sa, 'Latn'), roman, sa);
const originals = passages.map(p => p.sa).concat(headwords.map(match => match[1]));
const home = fs.readFileSync('_book/index.html', 'utf8');
for (const [key, expected] of Object.entries(sample)) {
  assert(home.includes('value="' + key + '"'));
  assert.equal(sanskrit('निधाय', key), expected);
  for (const sa of originals) {
    const value = sanskrit(sa, key);
    assert(value && !value.includes('undefined') && !value.includes('�'));
    if (key !== 'Deva') assert.doesNotMatch(value, /[\u0900-\u0963]/);
    else assert.equal(value, sa);
    if (key === 'Mlym') assert.doesNotMatch(value, /[മരണനലള]്(?=\s|[।॥]|$)/u);
  }
}
console.log('Checked ' + passages.length + ' Sanskrit passages and ' + headwords.length +
  ' glossary entries in ' + Object.keys(sample).length + ' scripts.');
