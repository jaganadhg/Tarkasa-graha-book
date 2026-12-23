// Sanskrit in this edition uses the standard Devanagari consonants and vowels.
// The Sanskrit source always stays in Devanagari. Convert directly from it.
const malayalamSpelling = (() => {
  const finals = { മ: 'ം', ന: 'ൻ', ണ: 'ൺ', ര: 'ർ', ല: 'ൽ', ള: 'ൾ' };
  return text => text
    // A chillu may also be entered as consonant + virama + zero-width joiner.
    .replace(/([നണരലള])്\u200d/gu, (_, c) => finals[c])
    .replace(/([മനണരലള])്(?![\p{L}\p{M}])/gu, (_, c) => finals[c])
    // Use chillus across consonants, but keep ര്യ, ന്ദ, ന്ത, ന്യ, ന്വ and other conjuncts.
    .replace(/ര്(?=[ക-ഹ])(?![യര])/gu, 'ർ')
    .replace(/ന്(?=[കഖഗഘപഫബഭശഷസഹ]|വ്യ)/gu, 'ൻ')
    // The ending -vān can run into a following v, unlike the stem anvaya.
    .replace(/വാന്(?=വ)/gu, 'വാൻ')
    .replace(/ല്(?=[കപമ])/gu, 'ൽ');
})();

const sanskrit = (() => {
  const sets = {
    Deva: 'अ आ इ ई उ ऊ ऋ ए ऐ ओ औ|ा ि ी ु ू ृ े ै ो ौ|क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह|ं ः ् ऽ',
    Beng: 'অ আ ই ঈ উ ঊ ঋ এ ঐ ও ঔ|া ি ী ু ূ ৃ ে ৈ ো ৌ|ক খ গ ঘ ঙ চ ছ জ ঝ ঞ ট ঠ ড ঢ ণ ত থ দ ধ ন প ফ ব ভ ম য র ল ব শ ষ স হ|ং ঃ ্ ঽ',
    Gujr: 'અ આ ઇ ઈ ઉ ઊ ઋ એ ઐ ઓ ઔ|ા િ ી ુ ૂ ૃ ે ૈ ો ૌ|ક ખ ગ ઘ ઙ ચ છ જ ઝ ઞ ટ ઠ ડ ઢ ણ ત થ દ ધ ન પ ફ બ ભ મ ય ર લ વ શ ષ સ હ|ં ઃ ્ ઽ',
    Guru: 'ਅ ਆ ਇ ਈ ਉ ਊ ਰਿ ਏ ਐ ਓ ਔ|ਾ ਿ ੀ ੁ ੂ ੍ਰਿ ੇ ੈ ੋ ੌ|ਕ ਖ ਗ ਘ ਙ ਚ ਛ ਜ ਝ ਞ ਟ ਠ ਡ ਢ ਣ ਤ ਥ ਦ ਧ ਨ ਪ ਫ ਬ ਭ ਮ ਯ ਰ ਲ ਵ ਸ਼ ਸ਼ ਸ ਹ|ਂ ਃ ੍ ’',
    Knda: 'ಅ ಆ ಇ ಈ ಉ ಊ ಋ ಏ ಐ ಓ ಔ|ಾ ಿ ೀ ು ೂ ೃ ೇ ೈ ೋ ೌ|ಕ ಖ ಗ ಘ ಙ ಚ ಛ ಜ ಝ ಞ ಟ ಠ ಡ ಢ ಣ ತ ಥ ದ ಧ ನ ಪ ಫ ಬ ಭ ಮ ಯ ರ ಲ ವ ಶ ಷ ಸ ಹ|ಂ ಃ ್ ಽ',
    Mlym: 'അ ആ ഇ ഈ ഉ ഊ ഋ ഏ ഐ ഓ ഔ|ാ ി ീ ു ൂ ൃ േ ൈ ോ ൌ|ക ഖ ഗ ഘ ങ ച ഛ ജ ഝ ഞ ട ഠ ഡ ഢ ണ ത ഥ ദ ധ ന പ ഫ ബ ഭ മ യ ര ല വ ശ ഷ സ ഹ|ം ഃ ് ഽ',
    Orya: 'ଅ ଆ ଇ ଈ ଉ ଊ ଋ ଏ ଐ ଓ ଔ|ା ି ୀ ୁ ୂ ୃ େ ୈ ୋ ୌ|କ ଖ ଗ ଘ ଙ ଚ ଛ ଜ ଝ ଞ ଟ ଠ ଡ ଢ ଣ ତ ଥ ଦ ଧ ନ ପ ଫ ବ ଭ ମ ଯ ର ଲ ଵ ଶ ଷ ସ ହ|ଂ ଃ ୍ ଽ',
    Taml: 'அ ஆ இ ஈ உ ஊ ரு ஏ ஐ ஓ ஔ|ா ி ீ ு ூ ்ரு ே ை ோ ௌ|க க² க³ க⁴ ங ச ச² ஜ ஜ² ஞ ட ட² ட³ ட⁴ ண த த² த³ த⁴ ந ப ப² ப³ ப⁴ ம ய ர ல வ ஶ ஷ ஸ ஹ|ம் ஃ ் ’',
    Telu: 'అ ఆ ఇ ఈ ఉ ఊ ఋ ఏ ఐ ఓ ఔ|ా ి ీ ు ూ ృ ే ై ో ౌ|క ఖ గ ఘ ఙ చ ఛ జ ఝ ఞ ట ఠ డ ఢ ణ త థ ద ధ న ప ఫ బ భ మ య ర ల వ శ ష స హ|ం ః ్ ఽ',
    Latn: 'a ā i ī u ū ṛ e ai o au|ā i ī u ū ṛ e ai o au|k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v ś ṣ s h|ṃ ḥ ~ ’'
  };
  sets.Assam = sets.Beng.replace('র ল ব', 'ৰ ল ৱ');
  const split = s => s.split(/[ |]/);
  const letters = split(sets.Deva);
  const [, signs, consonants] = sets.Deva.split('|').map(group => new Set(group.split(' ')));
  const tables = {};
  for (const [id, set] of Object.entries(sets)) {
    const values = split(set);
    if (letters.length !== values.length) throw new Error('Incomplete alphabet ' + id);
    tables[id] = Object.fromEntries(letters.map((letter, i) => [letter, values[i]]));
  }
  tables.Mlym['ळ'] = 'ള';
  return (text, key) => {
    if (key === 'Deva' || !Object.hasOwn(tables, key)) return text;
    const table = tables[key];
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i+1];
      let value = table[ch] ?? ch;
      if (key === 'Latn') {
        if (ch === '्') continue;
        if (consonants.has(ch) && next !== '्' && !signs.has(next)) value += 'a';
        if (ch === '।') value = '|';
        if (ch === '॥') value = '||';
      } else if (key === 'Taml') {
        // Vowel marks and pulli attach to the consonant, before the raised digit.
        if (/[²³⁴]/.test(value) && (signs.has(next) || next === '्')) {
          value = value[0] + table[next] + value[1];
          i++;
        }
        if (ch === 'ं') {
          if (/[कखगघ]/.test(next)) value = 'ங்';
          if (/[चछजझ]/.test(next)) value = 'ஞ்';
          if (/[टठडढ]/.test(next)) value = 'ண்';
          if (/[तथदध]/.test(next)) value = 'ந்';
        }
      }
      out += value;
    }
    return key === 'Mlym' ? malayalamSpelling(out) : out;
  };
})();
