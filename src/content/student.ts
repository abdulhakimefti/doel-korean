/** Student work rules. Checked by hand on CHECKED against the pages in SOURCES. They change, so the app always shows the date. */
export const CHECKED = '2026-12-22'
export const SOURCES = [
  { name: 'Easy Law (Korean government legal guide)', url: 'https://www.easylaw.go.kr/CSA/template/hwp/csm/2853/3-6-1-6/parsed/content.view.html' },
  { name: 'Sungshin Women\'s University notice, updated November 2026', url: 'https://www.sungshin.ac.kr/bbs/main_eng/4941/153101/artclView.do' }
]
export const COURSES = [
  { id: 'b12', bn: 'D-2: অ্যাসোসিয়েট, বা ব্যাচেলর ১ম-২য় বর্ষ', en: 'D-2: associate, or bachelor\'s year 1-2', need: 'TOPIK 3', no: 10, yes: 25 },
  { id: 'b34', bn: 'D-2: ব্যাচেলর ৩য়-৪র্থ বর্ষ', en: 'D-2: bachelor\'s year 3-4', need: 'TOPIK 4', no: 10, yes: 25 },
  { id: 'g', bn: 'D-2: মাস্টার্স বা পিএইচডি', en: 'D-2: master\'s or PhD', need: 'TOPIK 4', no: 15, yes: 30 }
]
export type Verdict = 'yes' | 'no' | 'ask'
export const JOB_RULES: { ko: string; bn: string; en: string; v: Verdict; why: { bn: string; en: string } }[] = [
  { ko: '식당 (홀, 주방)', bn: 'রেস্টুরেন্ট (হল, রান্নাঘর)', en: 'Restaurant (hall, kitchen)', v: 'yes', why: { bn: 'অনুমতি নেওয়ার পর। স্বাস্থ্য সনদও লাগে।', en: 'Once you have the permit. You also need a health certificate.' } },
  { ko: '카페, 편의점', bn: 'ক্যাফে, কনভিনিয়েন্স স্টোর', en: 'Cafe, convenience store', v: 'yes', why: { bn: 'সাধারণ ছাত্রদের কাজ। অনুমতি নেওয়ার পর।', en: 'Ordinary student work, once you have the permit.' } },
  { ko: '사무 보조, 통역', bn: 'অফিস সহকারী, দোভাষী', en: 'Office assistant, interpreting', v: 'yes', why: { bn: 'বিশ্ববিদ্যালয়গুলো উদাহরণ হিসেবে দেয়। অনুমতি লাগে।', en: 'Universities list it as an example. Permit needed.' } },
  { ko: '배달, 택배, 대리운전', bn: 'ডেলিভারি, কুরিয়ার, ড্রাইভার', en: 'Delivery, courier, driving', v: 'no', why: { bn: 'ছাত্র ভিসায় নিষেধ। ধরা পড়লে ভিসা বাতিল হতে পারে।', en: 'Not allowed on a student visa. It can cost you the visa.' } },
  { ko: '건설 현장', bn: 'নির্মাণ কাজ', en: 'Construction', v: 'no', why: { bn: 'ছাত্র ভিসায় নিষেধ।', en: 'Not allowed on a student visa.' } },
  { ko: '공장', bn: 'কারখানা', en: 'Factory', v: 'ask', why: { bn: 'TOPIK 4 বা সমমান থাকলে তবেই।', en: 'Only with TOPIK 4 or equal.' } },
  { ko: '파견, 인력사무소', bn: 'এজেন্সির মাধ্যমে কাজ', en: 'Work through an agency', v: 'no', why: { bn: 'মালিক নিজে সরাসরি নিয়োগ দিতে হবে।', en: 'The employer must hire you directly.' } },
  { ko: '과외, 학원', bn: 'টিউশন, কোচিং', en: 'Tutoring, private academy', v: 'ask', why: { bn: 'আলাদা নিয়ম আছে। আগে ১৩৪৫-এ ফোন করো।', en: 'Separate rules apply. Call 1345 first.' } },
  { ko: '농촌 계절근로', bn: 'মৌসুমি কৃষিকাজ', en: 'Seasonal farm work', v: 'ask', why: { bn: 'বিশেষ ক্ষেত্রে অনুমতি দেয়। ১৩৪৫-এ জিজ্ঞেস করো।', en: 'Allowed in special cases. Ask 1345.' } }
]
export const PAPERS: { id: string; ko: string; bn: string; en: string }[] = [
  { id: 'form', ko: '시간제취업 확인서', bn: 'পার্টটাইম কাজের নিশ্চিতকরণ ফর্ম (বিশ্ববিদ্যালয় সই করবে)', en: 'Part-time work confirmation form, signed by your university' },
  { id: 'pass', ko: '여권', bn: 'পাসপোর্ট', en: 'Passport' }, { id: 'arc', ko: '외국인등록증', bn: 'বিদেশি নিবন্ধন কার্ড (ARC)', en: 'Alien registration card' },
  { id: 'contract', ko: '표준근로계약서', bn: 'চুক্তিপত্র: ঘণ্টার বেতন, কাজ ও সময় লেখা', en: 'Standard contract with pay, duties and hours' },
  { id: 'biz', ko: '사업자등록증 사본', bn: 'দোকানের নিবন্ধনের কপি', en: 'Copy of the business registration' }, { id: 'boss', ko: '고용주 신분증 사본', bn: 'মালিকের পরিচয়পত্রের কপি', en: "Copy of the employer's ID" },
  { id: 'grades', ko: '성적증명서', bn: 'ট্রান্সক্রিপ্ট (গড় ২.০ বা বেশি), D-4 হলে উপস্থিতির কাগজ', en: 'Transcript (average 2.0 or higher), or attendance record for D-4' },
  { id: 'topik', ko: 'TOPIK 성적표', bn: 'ভাষার সনদ (থাকলে)', en: 'Language certificate, if you have one' },
  { id: 'health', ko: '보건증', bn: 'স্বাস্থ্য সনদ (খাবারের কাজের জন্য, স্থানীয় 보건소 থেকে)', en: 'Health certificate for food work, from a public health centre' }
]
