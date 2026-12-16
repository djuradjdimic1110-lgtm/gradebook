export type SerbianScript = 'sr-Cyrl' | 'sr-Latn';

const CYRL_SINGLE: Record<string, string> = {
  А: 'A',
  Б: 'B',
  В: 'V',
  Г: 'G',
  Д: 'D',
  Ђ: 'Đ',
  Е: 'E',
  Ж: 'Ž',
  З: 'Z',
  И: 'I',
  Ј: 'J',
  К: 'K',
  Л: 'L',
  М: 'M',
  Н: 'N',
  О: 'O',
  П: 'P',
  Р: 'R',
  С: 'S',
  Т: 'T',
  Ћ: 'Ć',
  У: 'U',
  Ф: 'F',
  Х: 'H',
  Ц: 'C',
  Ч: 'Č',
  Ш: 'Š',
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  ђ: 'đ',
  е: 'e',
  ж: 'ž',
  з: 'z',
  и: 'i',
  ј: 'j',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  ћ: 'ć',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'c',
  ч: 'č',
  ш: 'š',
  љ: 'lj',
  њ: 'nj',
  џ: 'dž',
};

const UPPER_CYRL_RE = /[АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ]/;
const LOWER_CYRL_RE = /[абвгдђежзијклљмнњопрстћуфхцчџш]/;

const UPPER_DIGRAPH: Record<string, { upper: string; title: string }> = {
  Љ: { upper: 'LJ', title: 'Lj' },
  Њ: { upper: 'NJ', title: 'Nj' },
  Џ: { upper: 'DŽ', title: 'Dž' },
};

export function cyrlToLatn(input: string): string {
  if (!input) return input;
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const digraph = UPPER_DIGRAPH[ch];
    if (digraph) {
      const prev = i > 0 ? input[i - 1] : '';
      const next = i + 1 < input.length ? input[i + 1] : '';
      const isAllCapsContext =
        UPPER_CYRL_RE.test(next) || (UPPER_CYRL_RE.test(prev) && !LOWER_CYRL_RE.test(next));
      out += isAllCapsContext ? digraph.upper : digraph.title;
      continue;
    }
    out += CYRL_SINGLE[ch] ?? ch;
  }
  return out;
}

export function formatByScript(text: string, script: SerbianScript = 'sr-Cyrl'): string {
  if (script === 'sr-Latn') {
    return cyrlToLatn(text);
  }
  return text;
}
