/**
 * 자주 쓰는 종목과 동의어.
 * 동의어는 공백을 빼고 소문자로 비교한다. 여기 없는 종목은 사용자가 한 번 연결하면 기억한다.
 */
export interface ExerciseDef {
  name: string
  synonyms: string[]
  bodyweight?: boolean
  cardio?: boolean
  /** 통증 메모와 연결할 관절 */
  joints?: string[]
}

export const EXERCISES: ExerciseDef[] = [
  // 가슴
  { name: '벤치프레스', synonyms: ['벤치', '벤프', '벤치프레스', '바벨벤치프레스', '플랫벤치', '플랫벤치프레스', 'bench', 'benchpress'], joints: ['어깨', '팔꿈치', '손목'] },
  { name: '인클라인 벤치프레스', synonyms: ['인클라인벤치', '인클라인벤치프레스', '인벤', '인클라인바벨프레스'], joints: ['어깨', '팔꿈치', '손목'] },
  { name: '인클라인 덤벨프레스', synonyms: ['인클라인덤벨', '인클라인덤벨프레스', '인덤프', '인클덤프'], joints: ['어깨', '팔꿈치', '손목'] },
  { name: '인클라인 프레스', synonyms: ['인클라인', '인클라인프레스', '인클'], joints: ['어깨', '팔꿈치', '손목'] },
  { name: '덤벨프레스', synonyms: ['덤벨프레스', '덤프', '덤벨벤치', '덤벨벤치프레스'], joints: ['어깨', '팔꿈치', '손목'] },
  { name: '체스트프레스', synonyms: ['체스트프레스', '머신체스트프레스', '체프', '체스트프레스머신'], joints: ['어깨', '팔꿈치'] },
  { name: '펙덱 플라이', synonyms: ['펙덱', '펙덱플라이', '체스트플라이', '머신플라이', '버터플라이'], joints: ['어깨'] },
  { name: '케이블 크로스오버', synonyms: ['케이블크로스오버', '크로스오버', '케이블플라이'], joints: ['어깨'] },
  { name: '딥스', synonyms: ['딥스', '딥', '평행봉'], bodyweight: true, joints: ['어깨', '팔꿈치'] },
  { name: '푸시업', synonyms: ['푸시업', '푸쉬업', '팔굽혀펴기', 'pushup'], bodyweight: true, joints: ['어깨', '손목'] },

  // 등
  // 턱걸이와 풀업은 같은 종목 (사용자 확인)
  { name: '턱걸이', synonyms: ['턱걸이', '풀업', 'pullup', '풀업스'], bodyweight: true, joints: ['어깨', '팔꿈치'] },
  { name: '친업', synonyms: ['친업', 'chinup'], bodyweight: true, joints: ['어깨', '팔꿈치'] },
  { name: '어시스티드 풀업', synonyms: ['어시스티드풀업', '어시풀업', '어시스트풀업'], joints: ['어깨', '팔꿈치'] },
  { name: '랫풀다운', synonyms: ['랫풀다운', '랫풀', '렛풀다운', '렛풀', '랫풀다운머신'], joints: ['어깨', '팔꿈치'] },
  { name: '시티드로우', synonyms: ['시티드로우', '시티드케이블로우', '케이블로우', '시티드로', '로우머신'], joints: ['어깨', '허리'] },
  { name: '바벨로우', synonyms: ['바벨로우', '벤트오버로우', '벤트오버바벨로우', '바로우'], joints: ['허리'] },
  { name: '덤벨로우', synonyms: ['덤벨로우', '원암덤벨로우'], joints: ['허리'] },
  { name: '티바로우', synonyms: ['티바로우', 't바로우'], joints: ['허리'] },
  { name: '데드리프트', synonyms: ['데드리프트', '데드', '컨벤셔널데드리프트', '컨벤', 'deadlift'], joints: ['허리', '무릎'] },
  { name: '루마니안 데드리프트', synonyms: ['루마니안데드리프트', '루마니안데드', '루마니안', 'rdl', '루데'], joints: ['허리'] },
  { name: '페이스풀', synonyms: ['페이스풀', '페이스풀스'], joints: ['어깨'] },
  { name: '슈러그', synonyms: ['슈러그', '바벨슈러그', '덤벨슈러그'] },

  // 어깨
  { name: '오버헤드프레스', synonyms: ['오버헤드프레스', 'ohp', '밀리터리프레스', '밀프', '바벨숄더프레스'], joints: ['어깨', '허리'] },
  // 그냥 "숄더프레스"는 덤벨. 머신은 "머신"을 붙여 쓴다 (사용자 확인)
  { name: '덤벨 숄더프레스', synonyms: ['덤벨숄더프레스', '덤숄프', '숄더프레스', '숄프'], joints: ['어깨'] },
  { name: '머신 숄더프레스', synonyms: ['머신숄더프레스', '숄더프레스머신'], joints: ['어깨'] },
  { name: '사이드 레터럴 레이즈', synonyms: ['사이드레터럴레이즈', '사레레', '레터럴레이즈', '사이드레이즈', '사레'], joints: ['어깨'] },
  { name: '리어델트 플라이', synonyms: ['리어델트', '리어델트플라이', '리버스플라이', '리버스펙덱'], joints: ['어깨'] },

  // 팔
  { name: '바벨컬', synonyms: ['바벨컬', '이지바컬', 'ez바컬'], joints: ['팔꿈치', '손목'] },
  { name: '덤벨컬', synonyms: ['덤벨컬', '이두컬', '이두덤벨컬', '덤벨이두컬', '스탠딩덤벨컬', '스탠딩이두덤벨컬', '스탠딩덤벨암컬', '덤벨암컬'], joints: ['팔꿈치', '손목'] },
  { name: '해머컬', synonyms: ['해머컬', '햄머컬'], joints: ['팔꿈치', '손목'] },
  { name: '트라이셉스 푸시다운', synonyms: ['푸시다운', '푸쉬다운', '케이블푸시다운', '트라이셉스푸시다운', '삼두푸시다운', '로프푸시다운'], joints: ['팔꿈치'] },
  { name: '라잉 트라이셉스 익스텐션', synonyms: ['라잉트라이셉스익스텐션', '스컬크러셔', '라잉익스텐션'], joints: ['팔꿈치'] },
  { name: '오버헤드 익스텐션', synonyms: ['오버헤드익스텐션', '오버헤드트라이셉스익스텐션', '오버헤드삼두푸시', '오버헤드삼두', '케이블오버헤드익스텐션'], joints: ['팔꿈치', '어깨'] },

  // 하체
  { name: '스쿼트', synonyms: ['스쿼트', '스쾃', '백스쿼트', '바벨스쿼트', 'squat'], joints: ['무릎', '허리', '고관절'] },
  { name: '고블릿 스쿼트', synonyms: ['고블릿스쿼트', '고블렛스쿼트', '고블릿'], joints: ['무릎', '고관절'] },
  { name: '프론트 스쿼트', synonyms: ['프론트스쿼트', '프스'], joints: ['무릎', '허리'] },
  { name: '핵스쿼트', synonyms: ['핵스쿼트', '핵스쾃', '핵'], joints: ['무릎'] },
  { name: '스미스 스쿼트', synonyms: ['스미스스쿼트', '스미스머신스쿼트'], joints: ['무릎', '허리'] },
  { name: '레그프레스', synonyms: ['레그프레스', '레프', '레그프레스머신'], joints: ['무릎', '허리'] },
  { name: '레그익스텐션', synonyms: ['레그익스텐션', '레익', '레그익스텐숀'], joints: ['무릎'] },
  { name: '레그컬', synonyms: ['레그컬', '라잉레그컬', '시티드레그컬', '햄스트링컬'], joints: ['무릎'] },
  { name: '불가리안 스플릿 스쿼트', synonyms: ['불가리안스플릿스쿼트', '불가리안', '불스스', '불가리안스쿼트'], joints: ['무릎', '고관절'] },
  { name: '런지', synonyms: ['런지', '워킹런지', '덤벨런지'], joints: ['무릎', '고관절'] },
  { name: '힙쓰러스트', synonyms: ['힙쓰러스트', '힙스러스트', '힙트러스트', '힙쓰'], joints: ['고관절', '허리'] },
  { name: '힙 어브덕션', synonyms: ['힙어브덕션', '어브덕션', '아웃타이'], joints: ['고관절'] },
  { name: '힙 어덕션', synonyms: ['힙어덕션', '어덕션', '이너타이'], joints: ['고관절'] },
  { name: '카프레이즈', synonyms: ['카프레이즈', '카프', '스탠딩카프레이즈', '시티드카프레이즈'], joints: ['발목'] },

  // 코어
  { name: '행잉 레그레이즈', synonyms: ['행잉레그레이즈', '행레', '행잉레그'], bodyweight: true, joints: ['허리', '어깨'] },
  { name: '크런치', synonyms: ['크런치', '케이블크런치'], bodyweight: true, joints: ['허리'] },
  { name: '플랭크', synonyms: ['플랭크', '플랭', 'plank'], bodyweight: true, joints: ['허리'] },
  { name: '백 익스텐션', synonyms: ['백익스텐션', '백익스', '하이퍼익스텐션'], bodyweight: true, joints: ['허리'] },

  // 유산소
  { name: '러닝', synonyms: ['러닝', '런닝', '달리기', '조깅', '러닝머신', '런닝머신', '트레드밀', 'running', '런'], cardio: true, joints: ['무릎', '발목'] },
  { name: '걷기', synonyms: ['걷기', '산책', '워킹', '인클라인워킹', '경사걷기'], cardio: true },
  { name: '사이클', synonyms: ['사이클', '싸이클', '실내자전거', '자전거', '스피닝'], cardio: true, joints: ['무릎'] },
  { name: '천국의 계단', synonyms: ['천국의계단', '천계', '스텝밀', '스텝퍼'], cardio: true, joints: ['무릎'] },
  { name: '로잉머신', synonyms: ['로잉머신', '로잉', '에르고'], cardio: true, joints: ['허리'] },
  { name: '줄넘기', synonyms: ['줄넘기'], cardio: true, joints: ['발목', '무릎'] },
  { name: '수영', synonyms: ['수영'], cardio: true, joints: ['어깨'] },
]

/** 종목명 앞에 붙는 수식어. 이것만 붙은 이름은 기본 종목 + 수식어로 읽는다. */
export const MODIFIERS: Record<string, { label?: string; weightNote?: string }> = {
  원암: { label: '원암', weightNote: '한 팔' },
  원핸드: { label: '원암', weightNote: '한 팔' },
  싱글암: { label: '원암', weightNote: '한 팔' },
  한팔: { label: '원암', weightNote: '한 팔' },
  원레그: { label: '원레그', weightNote: '한 다리' },
  싱글레그: { label: '원레그', weightNote: '한 다리' },
  한다리: { label: '원레그', weightNote: '한 다리' },
}

/** 공백·기호를 빼고, "쉬/시"처럼 흔히 섞어 쓰는 표기를 맞춘다 (푸쉬다운 = 푸시다운) */
export const normName = (s: string) => s.replace(/[\s\-_·.]/g, '').replace(/쉬/g, '시').toLowerCase()

const byKey = new Map<string, ExerciseDef>()
for (const def of EXERCISES) {
  byKey.set(normName(def.name), def)
  for (const s of def.synonyms) byKey.set(normName(s), def)
}

export function findExercise(name: string): ExerciseDef | undefined {
  return byKey.get(normName(name))
}

export function exerciseByName(name: string): ExerciseDef | undefined {
  return EXERCISES.find((e) => e.name === name)
}

export interface NameMatch {
  name: string
  known: boolean
  bodyweight: boolean
  cardio: boolean
  weightNote?: string
}

/**
 * 붙여 쓴 이름("원암시티드로우")까지 읽는다.
 * 사용자 연결(aliases) → 사전 → 수식어+사전 순서.
 */
export function matchName(
  raw: string,
  aliases: Record<string, string> = {},
  bodyweightNames: string[] = [],
): NameMatch | undefined {
  const key = normName(raw)
  if (!key) return undefined
  const aliased = aliases[key]
  if (aliased) {
    const def = exerciseByName(aliased) ?? findExercise(aliased)
    return {
      name: aliased,
      known: true,
      bodyweight: !!def?.bodyweight || bodyweightNames.includes(aliased),
      cardio: !!def?.cardio,
    }
  }
  const def = byKey.get(key)
  if (def) return { name: def.name, known: true, bodyweight: !!def.bodyweight, cardio: !!def.cardio }

  // 수식어 + 종목 (원암 시티드로우)
  for (const [mod, info] of Object.entries(MODIFIERS)) {
    if (!key.startsWith(mod)) continue
    const rest = key.slice(mod.length)
    const base = byKey.get(rest) ?? (aliases[rest] ? exerciseByName(aliases[rest]) : undefined)
    if (base) {
      return {
        // "원레그 레그컬"은 다른 날 "레그컬 한다리씩"과 같은 종목으로 본다
        name: info.weightNote === '한 다리' ? base.name : `${info.label} ${base.name}`,
        known: true,
        bodyweight: !!base.bodyweight,
        cardio: !!base.cardio,
        weightNote: info.weightNote,
      }
    }
  }
  return undefined
}

/** 단어 묶음의 뒤쪽에서 아는 종목을 찾는다. 앞쪽 남는 말은 돌려준다. */
export function matchTrailingName(
  words: string[],
  aliases: Record<string, string> = {},
  bodyweightNames: string[] = [],
): { match: NameMatch; rest: string[]; used: string[] } | undefined {
  for (let i = 0; i < words.length; i++) {
    const used = words.slice(i)
    const m = matchName(used.join(''), aliases, bodyweightNames)
    if (m) return { match: m, rest: words.slice(0, i), used }
  }
  return undefined
}
