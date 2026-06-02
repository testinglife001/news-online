const HALANT = '\u09CD';

const CONSONANT_SET = new Set(['ক','খ','গ','ঘ','ঙ','চ','ছ','জ','ঝ','ঞ','ট','ঠ','ড','ঢ','ণ','ত','থ','দ','ধ','ন','প','ফ','ব','ভ','ম','য','র','ল','শ','ষ','স','হ','ড়','ঢ়','য়','ৎ']);

function isConsonant(ch) { return CONSONANT_SET.has(ch); }
function isLetter(ch) { return /^[a-zA-Z]$/.test(ch); }
function isVowelSign(ch) { return /[\u09BE-\u09CC]/.test(ch); }
function isDependentSign(ch) { return /[\u0981-\u0983]/.test(ch); }

const VOWEL_KAR = { 'অ': '\u09BE', 'আ': '\u09BE', 'ই': '\u09BF', 'ঈ': '\u09C0', 'উ': '\u09C1', 'ঊ': '\u09C2', 'ঋ': '\u09C3', 'এ': '\u09C7', 'ঐ': '\u09C8', 'ও': '\u09CB', 'ঔ': '\u09CC' };

const PATTERNS = [
  ['aa', 'আ'], ['AA', 'আ'], ['ri', 'ঋ'], ['RI', 'ঋ'],
  ['ou', 'ঔ'], ['OU', 'ঔ'], ['oi', 'ঐ'], ['OI', 'ঐ'],
  ['a', 'অ'], ['A', 'আ'], ['i', 'ই'], ['I', 'ঈ'],
  ['u', 'উ'], ['U', 'ঊ'], ['e', 'এ'], ['E', 'ঐ'],
  ['o', 'ও'], ['O', 'ঔ'],

  ['kSh', 'ক্ষ'], ['kk', 'ক্ক'], ['kt', 'ক্ত'], ['ks', 'ক্স'],
  ['ngg', 'ঙ্গ'], ['nng', 'ঙ্গ'], ['ng', 'ং'], ['nn', 'ন্ন'],
  ['nk', 'ঙ্ক'], ['nkh', 'ঙ্খ'], ['nggh', 'ঙ্গ'], ['nc', 'ঞ্চ'],
  ['nj', 'ঞ্জ'], ['nt', 'ন্ত'], ['ntr', 'ন্ত্র'],
  ['ndh', 'ন্ধ'], ['nd', 'ন্দ'],
  ['nth', 'ন্থ'], ['nm', 'ন্ম'],
  ['mbh', 'ম্ভ'], ['mp', 'ম্প'],
  ['ddh', 'দ্ধ'], ['dd', 'দ্দ'], ['db', 'দ্ব'], ['DD', 'ড্ড'],
  ['jjh', 'জ্ঝ'], ['tth', 'ত্ত'], ['tt', 'ত্ত'], ['TT', 'ট্ট'],
  ['ll', 'ল্ল'], ['kkh', 'ক্খ'],
  ['bl', 'ব্ল'], ['pl', 'প্ল'], ['gl', 'গ্ল'], ['fl', 'ফ্ল'],
  ['kl', 'ক্ল'], ['sl', 'স্ল'], ['ml', 'ম্ল'], ['hl', 'হ্ল'],
  ['bd', 'ব্দ'], ['rt', 'র্ত'], ['rth', 'র্থ'],
  ['gd', 'গ্দ'],

  ['bh', 'ভ'], ['chh', 'ছ'], ['ch', 'চ'],
  ['dh', 'ধ'], ['Dh', 'ঢ'], ['gh', 'ঘ'], ['jh', 'ঝ'],
  ['kh', 'খ'], ['ph', 'ফ'], ['shh', 'শ'],
  ['sh', 'শ'], ['Sh', 'ষ'], ['th', 'থ'], ['Th', 'ঠ'],
  ['Rh', 'ঢ়'],
  ['kr', 'ক্র'], ['gr', 'গ্র'], ['tr', 'ত্র'], ['dr', 'দ্র'],
  ['nr', 'ন্র'], ['pr', 'প্র'], ['br', 'ব্র'],
  ['mr', 'ম্র'], ['sr', 'স্র'], ['hr', 'হ্র'],
  ['ky', 'ক্য'], ['gy', 'গ্য'], ['ty', 'ত্য'], ['dy', 'দ্য'],
  ['ny', 'ন্য'], ['py', 'প্য'], ['by', 'ব্য'],
  ['my', 'ম্য'], ['sy', 'স্য'], ['hy', 'হ্য'],
  ['ry', 'র্য'], ['ly', 'ল্য'],

  ['b', 'ব'], ['c', 'চ'], ['C', 'ছ'], ['d', 'দ'],
  ['D', 'ড'], ['f', 'ফ'], ['g', 'গ'], ['G', 'গ'],
  ['h', 'হ'], ['j', 'জ'], ['k', 'ক'], ['l', 'ল'],
  ['m', 'ম'], ['n', 'ন'], ['N', 'ণ'], ['p', 'প'],
  ['r', 'র'], ['R', 'ড়'], ['s', 'স'], ['S', 'ষ'],
  ['t', 'ত'], ['T', 'ট'], ['v', 'ভ'], ['w', 'ও'],
  ['Y', 'য়'], ['y', 'য'], ['z', 'য'], ['q', 'ক'],
  ['X', 'ক্ষ'],

  ['0', '০'], ['1', '১'], ['2', '২'], ['3', '৩'], ['4', '৪'],
  ['5', '৫'], ['6', '৬'], ['7', '৭'], ['8', '৮'], ['9', '৯'],
  ['.', '।'],
];

const SORTED = [...PATTERNS].sort((a, b) => b[0].length - a[0].length || a[0].localeCompare(b[0]));

function lastConsonant(str) {
  for (let i = str.length - 1; i >= 0; i--) {
    if (isConsonant(str[i])) return str[i];
  }
  return null;
}

function lastIsConsonant(str) {
  if (!str.length) return false;
  const ch = str[str.length - 1];
  return isConsonant(ch);
}

function strEndsWithConsonant(str) {
  for (let i = str.length - 1; i >= 0; i--) {
    if (isConsonant(str[i])) return true;
    if (isVowelSign(str[i])) continue;
    if (str[i] === HALANT) continue;
    break;
  }
  return false;
}

export function convertPhonetic(text) {
  if (!text) return '';
  const chars = [...text];
  let out = '';
  let i = 0;

  while (i < chars.length) {
    const ch = chars[i];
    if (!isLetter(ch)) { out += ch; i++; continue; }

    let matched = false;
    for (const [pat, bangla] of SORTED) {
      if (chars.slice(i, i + pat.length).join('') !== pat) continue;

      const afterConsonant = lastConsonant(out) !== null;
      const endsWithCons = lastIsConsonant(out);
      const prevHasSign = out.length > 0 && isVowelSign(out[out.length - 1]);

      if (afterConsonant && isVowelSign(VOWEL_KAR[bangla])) {
        const kar = VOWEL_KAR[bangla];
        if (kar) out += kar;
        i += pat.length; matched = true; break;
      }

      out += bangla;
      i += pat.length; matched = true; break;
    }

    if (!matched) { out += chars[i]; i++; }
  }

  return out;
}

export class BanglaTypingEngine {
  constructor() { this.buffer = ''; }
  reset() { this.buffer = ''; }
  type(ch) {
    if (!isLetter(ch)) {
      if (ch === ' ') {
        const out = this.buffer ? convertPhonetic(this.buffer) : '';
        this.buffer = '';
        return out + ' ';
      }
      return this.buffer;
    }
    this.buffer += ch;
    return convertPhonetic(this.buffer);
  }
  flush() {
    const out = this.buffer ? convertPhonetic(this.buffer) : '';
    this.buffer = '';
    return out;
  }
  processText(text) {
    if (!text) return '';
    return text.split(/(\s+)/)
      .map(w => /^[a-zA-Z']+$/.test(w) ? convertPhonetic(w) : w)
      .join('');
  }
}

export function hasBanglaChar(text) {
  return /[\u0980-\u09FF]/.test(text);
}
