import { exerciseByName, matchName, type NameMatch } from './exercises'
import { findDate } from './dates'
import type {
  Cardio,
  ParseContext,
  ParsedExercise,
  ParsedNote,
  ParsedSet,
  ParseResult,
  SetKind,
} from './types'

/* ───────────── 정규화 ───────────── */

export function normalize(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[～∼〜]/g, '~')
    .replace(/[–—−]/g, '-')
    .replace(/(\d)\s*(키로미터|킬로미터|km|KM|Km)/g, '$1km')
    .replace(/(\d)\s*(\?\s*)?(킬로그램|키로그램|키로|킬로|kg|KG|Kg|kG)/g, (_, d: string, q?: string) => `${d}${q ? '?' : ''}kg`)
    .replace(/(\d|kg)\s*[xX×✕*]\s*(\d)/g, '$1x$2')
    .replace(/(\d)\s*(회|개|번|reps|rep|REPS)/g, '$1회')
    .replace(/(\d)\s*(세트|셋|sets|set|SET)/g, '$1세트')
    // "1세트+60kg", "3세트+드롭": 단위 바로 뒤의 +는 "그리고" (추가 중량 "+10kg"와 구분)
    .replace(/(세트|회|kg|\))\s*\+/g, '$1 + ')
    // "원 레그컬" = 한 다리 레그컬, "다리 한쪽씩" = 한다리씩
    .replace(/(^|\s)원\s+(레그(?:컬|익스텐션|프레스))/g, '$1원레그 $2')
    .replace(/다리\s*한\s?쪽씩/g, '한다리씩')
}

/* ───────────── 문장 나누기 ───────────── */

/**
 * 줄바꿈, 문장 끝 마침표, 숫자 앞이 아닌 쉼표에서 나눈다.
 * "2.5kg", "10, 10, 10", 괄호 안 "(자극 위주, 대략 12~14회)"는 나누지 않는다.
 */
export function splitClauses(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    const rest = text.slice(i + 1)
    if (c === '(') depth++
    if (c === ')') depth = Math.max(0, depth - 1)
    const cut =
      depth === 0 &&
      (c === '\n' || c === ';' || (/[.。!]/.test(c) && /^(\s|$)/.test(rest)) || (c === ',' && /^\s*[^\s\d]/.test(rest)))
    if (cut) {
      out.push(cur)
      cur = ''
    } else cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim()).filter(Boolean)
}

/* ───────────── 낱말 사전 ───────────── */

const NOISE = new Set(
  (
    '오전 오후 아침 점심 저녁 밤 새벽 오늘 오늘은 오늘의 운동 오늘운동 헬스 헬스장 상체 하체 전신 상체날 하체날 등날 가슴날 어깨날 팔날 ' +
    '가슴 등 어깨 팔 이두 삼두 코어 복근 하체운동 상체운동 등운동 가슴운동 어깨운동 팔운동 루틴 본세트 메인 메인세트 ' +
    '시작 마무리 그리고 다음 개인운동 pt 유산소 무산소 근력 분할 데이 day 날 은 는 도 했음 함 완료 세션 운동세션'
  ).split(' '),
)

/** 숫자 사이에 끼어도 종목을 나누지 않는 말 */
const FILLER = new Set(
  (
    '로 으로 와 과 랑 이랑 하고 각 각각 씩 정도 대략 약 이후 중간에 만 짜리 놓고 들고 상태로 꽂은 끼운 ' +
    '수행 수행했어 수행함 수행했음 했어 햇어 했음 했다 했고 했는데 함 지금 총 추가 하나 하나추가 더 인데 다리 ' +
    '이렇게 저번 지난번 그다음 계속 쭉 바로 다시 또 세트 세트에 각세트 매세트 일단 그냥'
  ).split(' '),
)

/** 이름 없이 "이두는 13kg 10회"처럼 부위만 적은 기록 */
const BODYPARTS = new Set('이두 삼두 가슴 등 어깨 하체 상체 팔 복근 코어 엉덩이 둔근 햄스트링 허벅지 종아리'.split(' '))

const PARTICLE = /(으로|로|은|는|이|가|을|를|와|과|이랑|랑|하고|도|만|에서|에|씩|의)$/
export function stripParticle(w: string): string {
  const m = w.match(PARTICLE)
  if (!m) return w
  const s = w.slice(0, -m[1].length)
  return s.length >= 2 ? s : w
}

const isFiller = (w: string) => {
  const l = w.toLowerCase()
  const s = stripParticle(l)
  return FILLER.has(l) || NOISE.has(l) || NOISE.has(s) || FILLER.has(s)
}
const bodyPartTopic = (w: string) => /(은|는)$/.test(w) && BODYPARTS.has(w.slice(0, -1))

const PAIN =
  /(아프|아팠|아파|아픔|아픈|통증|뻐근|찌릿|찌르|저릿|저림|불편|시큰|시림|결림|결리|삐끗|쑤시|쑤심|욱신|땡기|땡김|부상|다쳤|다침)/
const PAIN_NEG =
  /(안\s*아프|안\s*아팠|안\s*아파|아프지\s*않|통증\s*(없|x)|안\s*불편|불편하지\s*않|불편\s*없|불편함\s*없|괜찮|멀쩡|문제\s*없|안\s*뻐근|뻐근하지\s*않|(그립|손잡이|기구|자리|세팅|패드)\S*\s*(너무\s*)?불편)/i
const PARTS =
  /(무릎|어깨|허리|팔꿈치|손목|발목|고관절|골반|햄스트링|종아리|허벅지|엉덩이|사타구니|가슴|목|등|팔)/
const QUESTION = /(\?|？|할까|될까|을까|ㄹ까|나요|는지|맞나|되나|어떨까|어때)\s*$/
/** "한 2세트 더 하고 싶은데"처럼 하려는 것: 기록이 아니라 메모 */
const WISH = /(싶은데|싶다|싶어|싶음|싶네|해볼까|해야지|해야겠)/
const SENTENCE_END =
  /(다|요|음|함|듯|네|ㅋ+|ㅎ+|ㅠ+|ㅜ+|서|는데|니까|해서|했고|였음|었음|았음|어|아|해|며|면서|고|데|지)$/

/* ───────────── 토큰 ───────────── */

interface El {
  v: number | null
  text: string
  tags: string[]
}

type Tok = { s: number; e: number } & (
  | { t: 'w'; v: string }
  | { t: 'warmup' | 'mainmark' | 'drop' | 'then' | 'more' | 'bw' | 'plates' | 'loaded' | 'sep' }
  | { t: 'side'; note: string }
  | { t: 'wt'; w: number | null; text: string; each: boolean; plus: boolean; approx?: string }
  | { t: 'wseq'; ws: number[]; text: string }
  | { t: 'reps'; el: El }
  | { t: 'seq'; els: El[] }
  | { t: 'num'; el: El }
  | { t: 'sets'; v: number }
  | { t: 'x'; a: number; b: number; c?: number; kg: boolean; text: string }
  | { t: 'km'; v: number }
  | { t: 'min'; v: number; text: string }
  | { t: 'sec'; text: string }
  | { t: 'tag'; v: string }
  | { t: 'paren'; text: string }
  | { t: 'unit'; text: string }
)

const N = String.raw`\d+(?:\.\d+)?`
const EL = String.raw`\d+(?:\s*\+\s*[가-힣a-zA-Z]*\s*\d+)*`
/** 숫자 단위 뒤에 붙는 조사: "45kg로", "3세트와", "1셋하고", "135kg정도" */
const P = String.raw`(?:씩)?(?:으로|로|정도|이랑|랑|하고|와|과|도|만|은|는|에|이|가|을|를)?`

function parseEl(text: string): El {
  const parts = text.split('+')
  let v = 0
  const tags: string[] = []
  for (const p of parts) {
    const m = p.match(/([가-힣a-zA-Z]*)\s*(\d+)/)
    if (!m) continue
    v += Number(m[2])
    if (m[1]) tags.push(m[1])
  }
  return { v, text: text.replace(/\s+/g, ''), tags: [...new Set(tags)] }
}

const SIDE_NOTES: [RegExp, string][] = [
  [/^한\s?다리/, '한 다리'],
  [/^한\s?발/, '한 다리'],
  [/^한\s?팔/, '한 팔'],
  [/^한\s?손/, '한 손'],
  [/^한쪽/, '한쪽'],
]

const TAG_WORDS =
  /스트랩|밴드|보조|치팅|파샬|정지|템포|네거티브|안\s?올라갈\s?때까지|실패까지|실패|데드행|패러랠그립|와이드그립|내로우그립|언더그립|오버그립/y

const RULES: [RegExp, (m: RegExpExecArray) => Tok | null][] = [
  [/\s+|[!,.:;·~\-/|]+/y, () => null],
  [/\([^)]*\)/y, (m) => ({ t: 'paren', text: m[0], s: 0, e: 0 })],
  [/(\d+)회\s*이상(?:\s*반복\s*불능)?/y, (m) => ({ t: 'reps', el: { v: null, text: m[0], tags: [] }, s: 0, e: 0 })],
  [/반복\s*불능(?:\s*\([^)]*\))?|max|맥스|MAX/y, (m) => ({ t: 'reps', el: { v: null, text: m[0], tags: [] }, s: 0, e: 0 })],
  [/웜업|워밍업|웜엎|워업|warm-?up/iy, () => ({ t: 'warmup', s: 0, e: 0 })],
  [/본\s?세트|본운동|메인\s?세트/y, () => ({ t: 'mainmark', s: 0, e: 0 })],
  [/드롭세트|드랍세트|드롭셋|드랍셋|드롭|드랍/y, () => ({ t: 'drop', s: 0, e: 0 })],
  [/(?:후에|후|그리고|다음에|→|->|>)(?=[\s\d]|$)/y, () => ({ t: 'then', s: 0, e: 0 })],
  [/\+/y, () => ({ t: 'sep', s: 0, e: 0 })],
  [/더(?=\s|$)/y, () => ({ t: 'more', s: 0, e: 0 })],
  [/맨몸/y, () => ({ t: 'bw', s: 0, e: 0 })],
  [/원판/y, () => ({ t: 'plates', s: 0, e: 0 })],
  [/(?:꽂고|꼽고|끼고|꽂아서|끼워서|달고|꽂은|놓고)(?=\s|$)/y, () => ({ t: 'loaded', s: 0, e: 0 })],
  [/(?:한\s?다리|한\s?발|한\s?팔|한\s?손|한쪽)씩?/y, (m) => ({ t: 'side', note: SIDE_NOTES.find(([r]) => r.test(m[0]))![1], s: 0, e: 0 })],
  [/빈봉|빈바/y, (m) => ({ t: 'wt', w: 20, text: m[0], each: false, plus: false, s: 0, e: 0 })],
  // 범위 무게 "45~50kg", "45-50kg": 적힌 그대로 보존
  [new RegExp(String.raw`${N}(?:kg)?\s*[~-]\s*${N}kg(?!\s*[-/]\s*\d)(씩)?${P}`, 'y'), (m) => ({ t: 'wt', w: null, text: m[0].replace(/kg.*$/, 'kg'), each: !!m[1], plus: false, s: 0, e: 0 })],
  // 무게 나열 "50kg-60kg-70kg"
  [new RegExp(String.raw`${N}kg(?:\s*[-/,]\s*${N}kg)+${P}`, 'y'), (m) => ({ t: 'wseq', ws: m[0].match(/\d+(?:\.\d+)?(?=kg)/g)!.map(Number), text: m[0], s: 0, e: 0 })],
  // 무게×횟수(×세트) "70x8", "70kgx8x3"
  [new RegExp(String.raw`(${N})(kg)?x(\d+)회?(?:x(\d+)세트?)?`, 'y'), (m) => ({ t: 'x', a: Number(m[1]), b: Number(m[3]), c: m[4] ? Number(m[4]) : undefined, kg: !!m[2], text: m[0], s: 0, e: 0 })],
  // "70kg", "+10kg"(추가 중량), "135?kg"(대략 적은 무게)
  [new RegExp(String.raw`(\+)?(${N})(\?)?kg(씩)?${P}`, 'y'), (m) => ({ t: 'wt', w: Number(m[2]), text: `${m[2]}kg`, each: !!m[4], plus: !!m[1], ...(m[3] ? { approx: `${m[2]}?kg` } : {}), s: 0, e: 0 })],
  // "원판 20짜리": 단위 없이 적은 무게
  [/(\d+(?:\.\d+)?)짜리/y, (m) => ({ t: 'wt', w: Number(m[1]), text: m[0], each: false, plus: false, approx: m[0], s: 0, e: 0 })],
  [new RegExp(String.raw`(${N})km`, 'y'), (m) => ({ t: 'km', v: Number(m[1]), s: 0, e: 0 })],
  [/(\d+)\s*시간\s*(?:(\d+)\s*분)?/y, (m) => ({ t: 'min', v: Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0), text: m[0].trim(), s: 0, e: 0 })],
  [/(\d+)\s*~\s*(\d+)\s*분/y, (m) => ({ t: 'min', v: Number(m[1]), text: m[0], s: 0, e: 0 })],
  [/(\d+)\s*분(?:\s*(\d+)\s*초)?/y, (m) => ({ t: 'min', v: Number(m[1]), text: m[0], s: 0, e: 0 })],
  [/(\d+)\s*초/y, (m) => ({ t: 'sec', text: m[0], s: 0, e: 0 })],
  [new RegExp(String.raw`(\d+)\s*~\s*(\d+)\s*회(씩)?${P}`, 'y'), (m) => ({ t: 'reps', el: { v: null, text: m[0].replace(/회.*$/, '회'), tags: [] }, s: 0, e: 0 })],
  [new RegExp(String.raw`(\d+)세트${P}`, 'y'), (m) => ({ t: 'sets', v: Number(m[1]), s: 0, e: 0 })],
  // 단위 없이 적은 소수 "벤치 72.5 8 8": 횟수는 소수가 될 수 없으니 무게
  [/(\d+\.\d+)(?![\d.가-힣a-zA-Z])/y, (m) => ({ t: 'wt', w: Number(m[1]), text: `${m[1]}kg`, each: false, plus: false, s: 0, e: 0 })],
  // 횟수 나열 "9-8-7", "10/10/10", "10, 10, 10", "15-10+스트랩5"
  [new RegExp(String.raw`${EL}(?:\s*[-/,]\s*${EL})+(?:회${P})?`, 'y'), (m) => ({ t: 'seq', els: m[0].replace(/회[^\d]*$/, '').split(/\s*[-/,]\s*/).map(parseEl), s: 0, e: 0 })],
  [new RegExp(String.raw`(\d+)회${P}`, 'y'), (m) => ({ t: 'reps', el: { v: Number(m[1]), text: `${m[1]}회`, tags: [] }, s: 0, e: 0 })],
  [new RegExp(EL + '(?![가-힣a-zA-Z])', 'y'), (m) => ({ t: 'num', el: parseEl(m[0]), s: 0, e: 0 })],
  // 모르는 단위 "10층", "3바퀴"
  [new RegExp(String.raw`${N}[가-힣a-zA-Z]+`, 'y'), (m) => ({ t: 'unit', text: m[0], s: 0, e: 0 })],
  [TAG_WORDS, (m) => ({ t: 'tag', v: m[0].replace(/\s/g, ''), s: 0, e: 0 })],
  [/[가-힣a-zA-Z]+/y, (m) => ({ t: 'w', v: m[0], s: 0, e: 0 })],
  [/[^\s]/y, () => null],
]

export function tokenize(clause: string): Tok[] {
  const out: Tok[] = []
  let pos = 0
  outer: while (pos < clause.length) {
    for (const [re, make] of RULES) {
      re.lastIndex = pos
      const m = re.exec(clause)
      if (!m || m[0].length === 0) continue
      const tok = make(m)
      if (tok) {
        tok.s = pos
        tok.e = pos + m[0].length
        out.push(tok)
      }
      pos += m[0].length
      continue outer
    }
    pos++
  }
  return out
}

/* ───────────── 분류 ───────────── */

const hangulCount = (t: string) => (t.match(/[가-힣]/g) ?? []).length

function classifyLoose(text: string, near?: string): { note?: ParsedNote; unread?: string } {
  const t = text.trim()
  if (!t) return {}
  if (QUESTION.test(t)) return { note: { kind: 'question', text: t } }
  if (PAIN.test(t) && !PAIN_NEG.test(t)) {
    const part = t.match(PARTS)?.[1]
    return { note: { kind: 'discomfort', text: t, ...(part ? { part } : {}), ...(near ? { near } : {}) } }
  }
  const words = t.split(/\s+/).filter((w) => !isFiller(w))
  if (words.length === 0) return {}
  if (/[가-힣]/.test(t) && !/\d/.test(t)) {
    // "음", "되네", "올렸어" 같은 짧은 말은 원문에만 남긴다
    if (hangulCount(words.join('')) < 4 && !PARTS.test(t)) return {}
    return { note: { kind: 'memo', text: t } }
  }
  return { unread: t }
}

/* ───────────── 세트 묶기 ───────────── */

interface Wt {
  w: number | null
  text: string
  each: boolean
  plus: boolean
}

interface Group {
  weights: Wt[]
  reps: El[]
  setsCount?: number
  kind: SetKind
  tags: string[]
  drop: boolean
}

const newGroup = (): Group => ({ weights: [], reps: [], kind: 'main', tags: [], drop: false })
const groupEmpty = (g: Group) => !g.weights.length && !g.reps.length && g.setsCount === undefined

interface BodyResult {
  sets: ParsedSet[]
  cardio?: Cardio
  checks: string[]
  weightNote?: string
  askWeight?: string
  unread: string[]
  /** 횟수 없이 끝난 무게: 다음 조각의 횟수와 잇는다 ("65키로로 올렸어. 8-7-6-7회") */
  pending?: { weights: Wt[]; afterSep: boolean }
}

const WEIGHT_TOKS = new Set(['wt', 'wseq', 'x'])

function parseBody(toks: Tok[], bodyweight: boolean, cardio: boolean, carry?: Wt[]): BodyResult {
  const groups: Group[] = []
  const checks: string[] = []
  const unread: string[] = []
  let weightNote: string | undefined
  let askWeight: string | undefined
  let explicitBw = false
  let card: Cardio | undefined
  let g = newGroup()
  if (carry) g.weights.push(...carry)
  let warmFrom = -1
  /** 지금 묶음이 "+"나 "후" 바로 뒤에서 시작했는지 */
  let afterSep = true

  const close = () => {
    if (!groupEmpty(g) || g.drop) groups.push(g)
    g = newGroup()
  }
  const lastEl = () => g.reps[g.reps.length - 1] ?? groups[groups.length - 1]?.reps.slice(-1)[0]
  /** "6회 4세트+5회 1세트": 세트 수까지 적은 묶음 뒤의 새 숫자는 새 묶음 */
  const closeIfDone = (weightComing: boolean) => {
    if (g.setsCount !== undefined && (g.reps.length || weightComing)) close()
  }

  for (let i = 0; i < toks.length; i++) {
    const tok = toks[i]
    const wasAfterSep: boolean = afterSep
    if (tok.t !== 'sep' && tok.t !== 'then') afterSep = false
    switch (tok.t) {
      case 'warmup':
        // "60kg 10회 웜업 후 …"는 앞에 적은 세트가, "웜업 빈봉 15 …"는 뒤에 적은 세트가 웜업
        if (groupEmpty(g)) warmFrom = groups.length
        g.kind = 'warmup'
        break
      case 'mainmark':
        // "웜업 ... 본세트 ..." → 웜업과 본세트 사이는 모두 웜업
        close()
        if (warmFrom >= 0) for (let k = warmFrom; k < groups.length; k++) groups[k].kind = 'warmup'
        warmFrom = -1
        break
      case 'drop':
        close()
        g.drop = true
        g.tags.push('드롭')
        break
      case 'then':
      case 'sep':
        close()
        afterSep = true
        break
      case 'more':
      case 'loaded':
        break
      case 'bw':
        explicitBw = true
        break
      case 'plates':
        weightNote = '원판'
        break
      case 'side':
        weightNote = tok.note
        break
      case 'wt':
      case 'wseq': {
        closeIfDone(true)
        if (g.weights.length && (g.reps.length || g.setsCount !== undefined)) close()
        if (groupEmpty(g)) afterSep = wasAfterSep
        if (tok.t === 'wt') {
          g.weights.push({ w: tok.w, text: tok.text, each: tok.each, plus: tok.plus })
          if (tok.each) askWeight = tok.text
          if (tok.plus) weightNote = '추가 중량'
          if (tok.approx) checks.push(`"${tok.approx}"를 ${tok.w}kg로 읽음`)
        } else {
          for (const w of tok.ws) g.weights.push({ w, text: `${w}kg`, each: false, plus: false })
        }
        break
      }
      case 'reps':
        closeIfDone(false)
        g.reps.push(tok.el)
        break
      case 'seq':
        closeIfDone(false)
        g.reps.push(...tok.els)
        break
      case 'num': {
        closeIfDone(false)
        // 맨숫자 묶음: "70 8 8 7" → 첫 숫자가 나머지보다 확실히 크면 무게
        const run: El[] = [tok.el]
        while (toks[i + 1]?.t === 'num') run.push((toks[++i] as { el: El }).el)
        const next = toks[i + 1]
        const following: El[] = next?.t === 'seq' ? next.els : next?.t === 'reps' ? [next.el] : []
        const canBeWeight = !bodyweight && !explicitBw && !g.weights.length && !cardio
        const all = [...run, ...following]
        if (canBeWeight && all.length >= 2 && run[0].tags.length === 0) {
          const first = run[0].v!
          const rest = all.slice(1).map((e) => e.v ?? 0)
          const maxRest = Math.max(...rest)
          if (first >= maxRest * 2 || (first >= 20 && first > maxRest)) {
            g.weights.push({ w: first, text: String(first), each: false, plus: false })
            if (first < maxRest * 2) checks.push(`첫 숫자 ${first}을 무게로 읽음`)
            run.shift()
          }
        } else if (canBeWeight && all.length === 1 && g.setsCount === undefined && toks[i + 1]?.t !== 'sets') {
          checks.push(`숫자 ${run[0].v}이 무게인지 횟수인지 모름`)
        }
        g.reps.push(...run)
        break
      }
      case 'sets':
        g.setsCount = tok.v
        break
      case 'x': {
        closeIfDone(true)
        if (g.weights.length && g.reps.length) close()
        const weightFirst = !g.weights.length && (tok.kg || (!bodyweight && tok.a >= 20 && tok.a >= tok.b * 2))
        if (weightFirst) {
          g.weights.push({ w: tok.a, text: `${tok.a}kg`, each: false, plus: false })
          g.reps.push({ v: tok.b, text: String(tok.b), tags: [] })
          if (tok.c) g.setsCount = tok.c
        } else {
          // "10x3"/"3x10": 큰 쪽이 횟수, 작은 쪽이 세트
          const reps = Math.max(tok.a, tok.b)
          const sets = Math.min(tok.a, tok.b)
          g.reps.push({ v: reps, text: String(reps), tags: [] })
          g.setsCount = sets
          if (tok.a < tok.b) checks.push(`${tok.text}: ${sets}세트 ${reps}회로 읽음`)
        }
        break
      }
      case 'km':
        card = { ...card, km: tok.v }
        break
      case 'min':
        if (cardio) card = { ...card, minutes: tok.v }
        else g.reps.push({ v: null, text: tok.text, tags: [] })
        break
      case 'sec':
        g.reps.push({ v: null, text: tok.text, tags: [] })
        break
      case 'tag': {
        const el = lastEl()
        if (el) el.tags.push(tok.v)
        else g.tags.push(tok.v)
        break
      }
      case 'paren': {
        const inner = tok.text.slice(1, -1).trim()
        if (!inner) break
        // "(자극 위주, 대략 12~14회)": 횟수는 횟수로, 나머지는 태그로
        const parts = inner.split(/\s*,\s*/)
        const repPart = parts.find((p) => /\d+\s*(~\s*\d+\s*)?회/.test(p))
        if (repPart && !g.reps.length) {
          const single = repPart.match(/^(\d+)회$/)
          g.reps.push({ v: single ? Number(single[1]) : null, text: repPart, tags: [] })
          g.tags.push(...parts.filter((p) => p !== repPart))
          break
        }
        const el = lastEl()
        if (el) el.tags.push(inner)
        else g.tags.push(inner)
        break
      }
      case 'unit':
        unread.push(tok.text)
        break
      case 'w':
        unread.push(tok.v)
        break
    }
  }

  // 횟수 없이 끝난 무게는 다음 조각으로 넘긴다
  let pending: BodyResult['pending']
  if (g.weights.length && !g.reps.length && g.setsCount === undefined && g.kind === 'main' && !g.drop) {
    pending = { weights: g.weights, afterSep }
    g = newGroup()
  }
  close()

  const sets: ParsedSet[] = []
  for (const x of groups) {
    const mk = (w: Wt | undefined, el: El | undefined): ParsedSet => {
      const s: ParsedSet = {
        weight: w?.w ?? null,
        reps: el ? el.v : null,
        kind: x.kind,
        tags: [...new Set([...x.tags, ...(el?.tags ?? [])])],
      }
      if (w && (w.w === null || /빈봉|빈바/.test(w.text))) s.weightText = w.text
      if (el && el.v === null) s.repsText = el.text
      if (el && /\+/.test(el.text)) s.text = el.text
      return s
    }
    // 웜업·드롭은 횟수를 안 적는 일이 많아 묻지 않는다
    const quiet = x.kind === 'warmup' || x.drop
    const W = x.weights
    const R = x.reps
    const n = x.setsCount
    if (W.length > 1) {
      if (R.length === W.length) W.forEach((w, k) => sets.push(mk(w, R[k])))
      else if (R.length === 1) W.forEach((w) => sets.push(mk(w, R[0])))
      else {
        const len = Math.max(W.length, R.length)
        for (let k = 0; k < len; k++) sets.push(mk(W[Math.min(k, W.length - 1)], R[k]))
        checks.push('무게와 횟수 개수가 다름')
      }
      continue
    }
    const w = W[0]
    if (n !== undefined) {
      if (R.length === 1) for (let k = 0; k < n; k++) sets.push(mk(w, { ...R[0], tags: [...R[0].tags] }))
      else if (R.length === 0) {
        for (let k = 0; k < n; k++) sets.push(mk(w, undefined))
        if (!quiet) checks.push('횟수가 없음')
      } else {
        R.forEach((el) => sets.push(mk(w, el)))
        if (R.length !== n) checks.push(`${n}세트라고 적었지만 횟수는 ${R.length}개`)
      }
    } else if (R.length) {
      R.forEach((el) => sets.push(mk(w, el)))
    } else if (w || x.drop) {
      sets.push(mk(w, undefined))
      if (!quiet) checks.push('횟수가 없음')
    }
  }

  return { sets, cardio: card, checks, weightNote, askWeight, unread, pending }
}

/* ───────────── 종목 이름 찾기 ───────────── */

interface Found {
  match: NameMatch
  used: string[]
}

/**
 * 낱말 묶음에서 아는 종목을 모두 찾는다 ("체스트프레스랑 랫풀다운").
 * 붙여 쓴 이름, 조사가 붙은 이름("머신으로")까지 읽는다. 남는 말은 rest.
 */
function findNames(words: string[], aliases: Record<string, string>, bw: string[]): { found: Found[]; rest: string[] } {
  const found: Found[] = []
  const rest: string[] = []
  let i = 0
  while (i < words.length) {
    let hit: (Found & { end: number }) | undefined
    for (let j = words.length; j > i && !hit; j--) {
      const span = words.slice(i, j)
      const stripped = [...span.slice(0, -1), stripParticle(span[span.length - 1])]
      const m = matchName(span.join(''), aliases, bw) ?? matchName(stripped.join(''), aliases, bw)
      if (m) hit = { match: m, used: span, end: j }
    }
    if (hit) {
      found.push({ match: hit.match, used: hit.used })
      i = hit.end
    } else {
      rest.push(words[i])
      i++
    }
  }
  return { found, rest }
}

const sentenceLike = (w: string) => SENTENCE_END.test(w) || PAIN.test(w) || QUESTION.test(w) || WISH.test(w)

/* ───────────── 메모 읽기 ───────────── */

interface Segment {
  words: { v: string; s: number; e: number }[]
  body: Tok[]
}

const NON_NUMERIC = new Set(['w', 'warmup', 'mainmark', 'drop', 'then', 'sep', 'more', 'tag', 'loaded', 'bw', 'plates', 'side', 'paren'])
const isNumeric = (t: Tok) => !NON_NUMERIC.has(t.t)

function startsWithWeight(body: Tok[]): boolean {
  const first = body.find(isNumeric)
  return !!first && WEIGHT_TOKS.has(first.t)
}

/** 낱말 덩어리마다 새 조각. 숫자 사이에 낀 조사·군말은 조각을 나누지 않는다. */
function segment(toks: Tok[]): Segment[] {
  const segs: Segment[] = []
  let cur: Segment | null = null
  let run: Segment['words'] = []
  const flush = () => {
    if (!run.length) return
    if (!cur || cur.body.some(isNumeric)) {
      cur = { words: run, body: [] }
      segs.push(cur)
    } else {
      cur.words.push(...run)
    }
    run = []
  }
  for (const t of toks) {
    if (t.t === 'w') {
      if (isFiller(t.v) && !bodyPartTopic(t.v)) continue
      run.push({ v: t.v, s: t.s, e: t.e })
      continue
    }
    flush()
    if (!cur) {
      cur = { words: [], body: [] }
      segs.push(cur)
    }
    cur.body.push(t)
  }
  flush()
  return segs
}

/** "마지막 3세트는 각 패러랠그립 2회 추가" → 앞 종목의 마지막 세트들에 더한다 */
const LAST_SETS = /^마지막\s*(\d+)세트\S*\s*(?:각\s*)?(?:([가-힣a-zA-Z]+?)(?:으로|로)?\s+)?(\d+)회\s*(?:씩\s*)?(?:추가|더)/

interface Pending {
  ex: ParsedExercise | null
  weights: Wt[]
  afterSep: boolean
  text: string
}

export function parseMemo(raw: string, ctx: ParseContext): ParseResult {
  const result: ParseResult = { raw, exercises: [], notes: [], unread: [] }
  let text = normalize(raw)

  const date = findDate(text, ctx.today)
  if (date) {
    result.dateHint = date.hint
    if (date.remove) text = text.replace(date.remove, ' ')
  }

  const aliases = ctx.aliases ?? {}
  const bwNames = ctx.bodyweightNames ?? []
  // 횟수 없이 끝난 무게 (다음 조각과 잇는다)
  const st: { pending: Pending | null } = { pending: null }

  /** 종목명 없는 숫자가 붙을 곳: 같은 메모의 앞 종목 → 직전 종목 → 묻기 */
  const namelessTarget = (segText: string): ParsedExercise => {
    const prev = result.exercises.at(-1)
    if (prev) return prev
    let ex: ParsedExercise
    if (ctx.lastExercise) {
      ex = {
        ...newExercise({ name: ctx.lastExercise.name, known: true, bodyweight: ctx.lastExercise.bodyweight, cardio: false }, '', segText),
        continuation: true,
      }
      ex.checks.push(`종목명이 없어 직전 종목(${ctx.lastExercise.name})에 붙임`)
    } else {
      ex = newExercise({ name: '', known: false, bodyweight: false, cardio: false }, '', segText)
      ex.name = null
      ex.checks.push('어느 종목인지 알려 주세요')
    }
    result.exercises.push(ex)
    return ex
  }

  const flushPending = () => {
    const p = st.pending
    if (!p) return
    st.pending = null
    const ex = p.ex ?? namelessTarget(p.text)
    for (const w of p.weights) {
      const s: ParsedSet = { weight: w.w, reps: null, kind: 'main', tags: [] }
      if (w.w === null || /빈봉|빈바/.test(w.text)) s.weightText = w.text
      ex.sets.push(s)
    }
    ex.checks.push('횟수가 없음')
  }

  const addText = (ex: ParsedExercise, t: string) => {
    if (!ex.text.includes(t)) ex.text = `${ex.text} ${t}`.trim()
  }

  for (const clause of splitClauses(text)) {
    if (QUESTION.test(clause)) {
      flushPending()
      result.notes.push({ kind: 'question', text: clause })
      continue
    }

    const toks = tokenize(clause)
    const allWords = toks.filter((t) => t.t === 'w').map((t) => (t as { v: string }).v)
    const named = findNames(allWords.filter((w) => !isFiller(w)), aliases, bwNames).found.length > 0
    const numeric = toks.filter(isNumeric)

    // "한 2세트 더 하고 싶은데", "모든 세션 끝내는데 1시간걸렸어": 기록이 아니라 메모
    const timeOnly = numeric.length > 0 && numeric.every((t) => t.t === 'min' || t.t === 'sec')
    if (!named && (WISH.test(clause) || timeOnly)) {
      flushPending()
      result.notes.push({ kind: 'memo', text: clause })
      continue
    }

    // "마지막 3세트는 각 패러랠그립 2회 추가"
    const last = clause.match(LAST_SETS)
    const prevEx = result.exercises.at(-1)
    if (last && prevEx && prevEx.sets.length >= Number(last[1])) {
      const n = Number(last[1])
      const label = last[2] ?? ''
      const add = Number(last[3])
      for (const s of prevEx.sets.slice(-n)) {
        const base = s.text ?? String(s.reps ?? '')
        if (s.reps !== null) s.reps += add
        s.text = `${base}+${label}${add}`
        if (label && !s.tags.includes(label)) s.tags.push(label)
      }
      addText(prevEx, clause)
      continue
    }

    // 숫자가 없는 줄: 종목명만 적은 줄이거나 메모
    if (!numeric.length) {
      const { found, rest } = findNames(allWords.filter((w) => !isFiller(w)), aliases, bwNames)
      if (found.length === 1 && rest.length === 0 && !PAIN.test(clause)) {
        flushPending()
        result.exercises.push(newExercise(found[0].match, found[0].used.join(' '), clause))
        continue
      }
      const c = classifyLoose(clause, result.exercises.at(-1)?.name ?? undefined)
      if (c.note) result.notes.push(c.note)
      if (c.unread) result.unread.push(c.unread)
      continue
    }

    const comments: string[] = []
    let clauseEx: ParsedExercise | undefined
    const segs = segment(toks)
    for (const [si, seg] of segs.entries()) {
      const from = Math.min(seg.words[0]?.s ?? Infinity, seg.body[0]?.s ?? Infinity)
      const to = Math.max(seg.words.at(-1)?.e ?? 0, seg.body.at(-1)?.e ?? 0)
      const segText = clause.slice(from, to).trim()
      const words = seg.words.map((w) => w.v)
      const hasNumbers = seg.body.some(isNumeric)
      const topic = words.find(bodyPartTopic)

      // 종목 찾기
      let { found, rest } = findNames(words.filter((w) => !bodyPartTopic(w)), aliases, bwNames)
      if (!found.length && hasNumbers && rest.length && !topic && !rest.some(sentenceLike)) {
        // 모르는 종목: 적힌 그대로 쓰고 나중에 한 번 연결
        const rawName = [...rest.slice(0, -1), stripParticle(rest[rest.length - 1])].join(' ')
        found = [{ match: { name: rawName, known: false, bodyweight: bwNames.includes(rawName), cardio: false }, used: rest }]
        rest = []
      }
      comments.push(...rest)

      let targets: ParsedExercise[]
      if (found.length) {
        // 앞 조각의 무게가 이 종목 것일 수 있으면 남겨 둔다 ("+ 35kg로 오버헤드삼두푸시 10회")
        if (!(found.length === 1 && hasNumbers && !startsWithWeight(seg.body))) flushPending()
        targets = found.map((f) => newExercise(f.match, f.used.join(' '), segText))
        result.exercises.push(...targets)
        if (found.length > 1 && !/각/.test(segText))
          targets[0].checks.push(`${found.map((f) => f.match.name).join(', ')}에 같은 기록을 넣음`)
      } else if (!hasNumbers) {
        continue
      } else if (topic) {
        // "이두는 … 13kg로 10회 3세트": 부위만 적은 기록 → 종목을 묻는다
        flushPending()
        const part = topic.slice(0, -1)
        const ex = newExercise({ name: '', known: false, bodyweight: false, cardio: false }, part, segText)
        ex.name = null
        ex.checks.push(`${part}: 어느 종목인지 알려 주세요`)
        result.exercises.push(ex)
        targets = [ex]
      } else {
        const onlyWeight = seg.body.filter(isNumeric).every((t) => t.t === 'wt' || t.t === 'wseq')
        if (onlyWeight && segs[si + 1]) {
          // "20키로 레그컬 …": 뒤에 오는 종목의 무게일 수 있다
          flushPending()
          const body = parseBody(seg.body, false, false)
          if (body.pending) st.pending = { ex: result.exercises.at(-1) ?? null, weights: body.pending.weights, afterSep: true, text: segText }
          continue
        }
        targets = [namelessTarget(segText)]
      }

      if (!hasNumbers) continue // 종목명만 있고 숫자는 다음 줄에
      const ex = targets[0]
      clauseEx = ex
      addText(ex, segText)

      let carry: Wt[] | undefined
      const p = st.pending
      if (p) {
        const own = p.ex === ex
        const transfer = !own && (p.ex === null || p.afterSep)
        if ((own || transfer) && !startsWithWeight(seg.body)) {
          carry = p.weights
          st.pending = null
        } else flushPending()
      }

      const body = parseBody(seg.body, ex.bodyweight, !!ex.cardio, carry)
      targets.forEach((t, k) => {
        t.sets.push(...(k === 0 ? body.sets : structuredClone(body.sets)))
        if (body.cardio) t.cardio = { ...t.cardio, ...body.cardio }
        t.checks.push(...body.checks)
        if (body.weightNote && !t.weightNote) t.weightNote = sideNote(body.weightNote, t.name)
        if (body.askWeight) t.askWeight = body.askWeight
      })
      if (body.unread.length) result.unread.push(...body.unread.map((u) => (ex.name ? `${ex.name}: ${u}` : u)))
      if (body.pending) st.pending = { ex, ...body.pending, text: segText }
    }

    // 문장 속 감상·통증은 한 줄 메모로
    if (comments.length) {
      const c = classifyLoose(comments.join(' '), (clauseEx ?? result.exercises.at(-1))?.name ?? undefined)
      if (c.note) result.notes.push(c.note)
    }
  }
  flushPending()

  for (const ex of result.exercises) markLightSets(ex.sets)
  // 세트도 유산소 기록도 없는 종목명 줄은 메모로 돌린다
  result.exercises = result.exercises.filter((ex) => {
    if (ex.sets.length || (ex.cardio && Object.keys(ex.cardio).length)) return true
    if (hangulCount(ex.text) >= 2) result.notes.push({ kind: 'memo', text: ex.text })
    return false
  })
  return result
}

/**
 * 빈봉·빈바 세트는 더 무거운 세트가 있으면 웜업으로 둔다 (사용자 확인).
 * 그 밖에 표시 없이 본세트보다 가벼운 첫 세트(들)는 "가벼운 세트"로 둔다.
 * 가벼운 세트는 웜업으로 자동 판정하지 않고, 사용자가 카드에서 바꿀 수 있다.
 */
export function markLightSets(sets: ParsedSet[]): void {
  const isMain = (s: ParsedSet) => s.kind === 'main' && !s.tags.includes('드롭')
  const isBar = (s: ParsedSet) => !!s.weightText && /빈봉|빈바/.test(s.weightText)
  if (sets.some((s) => !isBar(s) && s.weight !== null && s.weight > 20))
    for (const s of sets) if (isBar(s) && s.kind !== 'warmup') s.kind = 'warmup'
  const start = sets.findIndex(isMain)
  if (start < 0) return
  const first = sets[start].weight
  if (first === null) return
  const top = Math.max(...sets.filter((s) => isMain(s) && s.weight !== null).map((s) => s.weight!))
  if (first >= top) return
  for (let k = start; k < sets.length && isMain(sets[k]) && sets[k].weight === first; k++) sets[k].kind = 'light'
}

/** 하체 종목의 "한쪽씩"은 "한다리씩"과 같게 적는다 */
function sideNote(note: string, name: string | null): string {
  if (note !== '한쪽' || !name) return note
  const joints = exerciseByName(name)?.joints ?? []
  return joints.includes('무릎') || joints.includes('고관절') ? '한 다리' : note
}

function newExercise(m: NameMatch, rawName: string, text: string): ParsedExercise {
  const ex: ParsedExercise = {
    name: m.name,
    rawName,
    known: m.known,
    bodyweight: m.bodyweight,
    sets: [],
    checks: [],
    text,
  }
  if (m.weightNote) ex.weightNote = m.weightNote
  if (m.cardio) ex.cardio = {}
  return ex
}
