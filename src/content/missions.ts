import type { Tri } from '../lib/types'
/** Scripted talks. `ok` lists the ideas a reply must contain; each idea is a pattern matched without spaces or punctuation. */
export interface Step { say: Tri; goal: { bn: string; en: string }; ok: RegExp[]; sample: Tri }
export interface Mission { id: string; ko: string; bn: string; en: string; who: { bn: string; en: string }; steps: Step[] }
const t = (ko: string, bn: string, en: string): Tri => ({ ko, bn, en })
const g = (bn: string, en: string) => ({ bn, en })
const s = (say: Tri, goal: { bn: string; en: string }, ok: RegExp[], sample: Tri): Step => ({ say, goal, ok, sample })

export const MISSIONS: Mission[] = [
  { id: 'intro', ko: '자기소개', bn: 'নতুন মানুষের সাথে পরিচয়', en: 'Meeting someone new', who: g('নতুন সহপাঠী', 'A new classmate'), steps: [
    s(t('안녕하세요! 이름이 뭐예요?', 'হ্যালো! নাম কী?', 'Hello! What is your name?'), g('নিজের নাম বলো', 'Say your name'), [/이에요|예요|입니다|이름|라고/], t('안녕하세요. 저는 라힘이에요.', 'হ্যালো। আমি রহিম।', 'Hello. I am Rahim.')),
    s(t('어느 나라 사람이에요?', 'কোন দেশের মানুষ?', 'What country are you from?'), g('দেশ বলো', 'Say your country'), [/방글라데시|인도|네팔|파키스탄/], t('방글라데시 사람이에요.', 'আমি বাংলাদেশি।', 'I am Bangladeshi.')),
    s(t('한국에서 뭐 해요?', 'কোরিয়ায় কী করো?', 'What do you do in Korea?'), g('পড়া বা কাজের কথা বলো', 'Say you study or work'), [/학생|공부|대학|일해|일을|직원|다녀/], t('학생이에요. 한국어를 공부해요.', 'আমি ছাত্র। কোরিয়ান পড়ি।', 'I am a student. I study Korean.')),
    s(t('와, 반가워요! 내일 또 봐요.', 'বাহ, ভালো লাগল! কাল আবার দেখা হবে।', 'Nice to meet you! See you tomorrow.'), g('বিদায় জানাও', 'Say goodbye'), [/내일봐|안녕히|반가|반갑|또봐/], t('네, 반가워요. 내일 봐요.', 'জি, ভালো লাগল। কাল দেখা হবে।', 'Yes, nice to meet you. See you tomorrow.'))
  ] },
  { id: 'cafe', ko: '카페 주문', bn: 'ক্যাফেতে অর্ডার', en: 'Ordering at a cafe', who: g('ক্যাফের কর্মী', 'Cafe worker'), steps: [
    s(t('어서 오세요. 주문하시겠어요?', 'আসুন। অর্ডার দেবেন?', 'Welcome. Ready to order?'), g('দুটো কফি চাও', 'Ask for two coffees'), [/커피|아메리카노|라떼/, /두|둘|2/, /주세요|주실|할게요/], t('커피 두 잔 주세요.', 'দুই কাপ কফি দিন।', 'Two coffees, please.')),
    s(t('드시고 가세요, 포장이세요?', 'এখানে খাবেন, না পার্সেল?', 'For here or to go?'), g('একটা বেছে বলো', 'Choose one'), [/포장|가져갈|먹고|마시고|여기서|테이크아웃/], t('포장해 주세요.', 'পার্সেল করে দিন।', 'To go, please.')),
    s(t('구천 원입니다. 카드로 하시겠어요?', '৯,০০০ ওন। কার্ডে দেবেন?', "That's 9,000 won. By card?"), g('কীভাবে টাকা দেবে বলো', 'Say how you will pay'), [/카드|현금|네/], t('네, 카드로 할게요.', 'জি, কার্ডে দেব।', 'Yes, by card.')),
    s(t('영수증 필요하세요?', 'রসিদ লাগবে?', 'Do you need a receipt?'), g('হ্যাঁ বা না বলো', 'Say yes or no'), [/네|아니요|괜찮|필요|주세요/], t('아니요, 괜찮아요.', 'না, লাগবে না।', "No, that's okay."))
  ] },
  { id: 'way', ko: '길 묻기', bn: 'পথ জিজ্ঞেস করা', en: 'Asking the way', who: g('পথচারী', 'Passer-by'), steps: [
    s(t('네? 무슨 일이세요?', 'জি? কী হয়েছে?', 'Yes? What is it?'), g('স্টেশন কোথায় জিজ্ঞেস করো', 'Ask where the station is'), [/역/, /어디|어떻게/], t('저기요, 지하철역이 어디예요?', 'শুনুন, মেট্রো স্টেশন কোথায়?', 'Excuse me, where is the subway station?')),
    s(t('쭉 가서 은행에서 오른쪽으로 가세요.', 'সোজা গিয়ে ব্যাংকের কাছে ডানে যান।', 'Go straight and turn right at the bank.'), g('আবার বলতে অনুরোধ করো', 'Ask them to repeat'), [/다시|천천히|한번더/, /말|주세요|한번/], t('죄송합니다. 다시 한번 말해 주세요.', 'দুঃখিত। আরেকবার বলুন।', 'Sorry. Please say it once more.')),
    s(t('은행에서 오른쪽이요.', 'ব্যাংকের কাছে ডানে।', 'Right at the bank.'), g('কতক্ষণ লাগে জিজ্ঞেস করো', 'Ask how long it takes'), [/얼마나|몇분|시간|멀|가까/], t('얼마나 걸려요?', 'কতক্ষণ লাগে?', 'How long does it take?')),
    s(t('걸어서 오 분쯤 걸려요.', 'হেঁটে পাঁচ মিনিট।', 'About five minutes on foot.'), g('ধন্যবাদ দাও', 'Say thank you'), [/감사|고마/], t('네, 감사합니다.', 'জি, ধন্যবাদ।', 'Okay, thank you.'))
  ] },
  { id: 'call', ko: '아르바이트 전화', bn: 'কাজের জন্য ফোন', en: 'Calling about a job', who: g('রেস্টুরেন্টের মালিক', 'Restaurant owner'), steps: [
    s(t('여보세요? 한국식당입니다.', 'হ্যালো? হানগুক রেস্টুরেন্ট।', 'Hello? Hanguk Restaurant.'), g('কেন ফোন করেছ বলো', 'Say why you are calling'), [/아르바이트|알바|일|구하|광고/], t('안녕하세요. 아르바이트 때문에 전화했어요.', 'হ্যালো। পার্টটাইম কাজের জন্য ফোন করেছি।', 'Hello. I am calling about the part-time job.')),
    s(t('네, 식당에서 일해 봤어요?', 'জি, রেস্টুরেন্টে কাজ করেছেন?', 'Yes, have you worked in a restaurant?'), g('সত্যি কথা বলো: করেছ বা প্রথমবার', 'Answer honestly'), [/네|봤|있|처음|없|아니/], t('아니요, 처음이에요. 열심히 하겠습니다.', 'না, প্রথমবার। মন দিয়ে করব।', "No, it's my first time. I'll work hard.")),
    s(t('무슨 요일에 일할 수 있어요?', 'কোন বারে কাজ করতে পারবেন?', 'Which days can you work?'), g('দিন বলো', 'Say which days'), [/요일|주말|평일|매일/], t('주말에 할 수 있어요.', 'সাপ্তাহিক ছুটিতে পারব।', 'I can work on weekends.')),
    s(t('그럼 내일 세 시에 면접 보러 오세요.', 'তাহলে কাল তিনটায় ইন্টারভিউতে আসুন।', 'Then come for an interview tomorrow at three.'), g('সময়টা আবার বলে নিশ্চিত করো', 'Repeat the time to confirm'), [/세시|3시|내일/, /네|알겠|가겠|갈게|뵙|감사/], t('네, 내일 세 시에 가겠습니다. 감사합니다.', 'জি, কাল তিনটায় আসব। ধন্যবাদ।', "Yes, I'll be there tomorrow at three. Thank you."))
  ] },
  { id: 'interview', ko: '면접', bn: 'চাকরির ইন্টারভিউ', en: 'Job interview', who: g('ম্যানেজার', 'The manager'), steps: [
    s(t('자기소개를 해 주세요.', 'নিজের সম্পর্কে বলুন।', 'Please introduce yourself.'), g('নাম আর দেশ বলো', 'Say your name and country'), [/입니다|이에요|예요|이름/, /방글라데시|왔|사람/], t('저는 라힘입니다. 방글라데시에서 왔습니다.', 'আমি রহিম। বাংলাদেশ থেকে এসেছি।', 'I am Rahim. I came from Bangladesh.')),
    s(t('한국말은 잘해요?', 'কোরিয়ান ভালো পারেন?', 'Is your Korean good?'), g('কতটা পারো বলো', 'Say how much you can speak'), [/조금|할수|배우|공부|잘|못/], t('조금 할 수 있어요. 열심히 공부하고 있어요.', 'একটু পারি। মন দিয়ে পড়ছি।', 'I can speak a little. I am studying hard.')),
    s(t('언제부터 일할 수 있어요?', 'কবে থেকে কাজ করতে পারবেন?', 'When can you start?'), g('আগে কাজের অনুমতি লাগবে বলো', 'Say you need a work permit first'), [/허가/, /받|필요|먼저/], t('먼저 시간제취업 허가를 받아야 해요.', 'আগে কাজের অনুমতি নিতে হবে।', 'First I have to get a work permit.')),
    s(t('네, 알겠어요. 질문 있어요?', 'আচ্ছা, বুঝেছি। কোনো প্রশ্ন আছে?', 'Okay. Any questions?'), g('ঘণ্টাপ্রতি বেতন জিজ্ঞেস করো', 'Ask about the hourly pay'), [/시급|월급|돈/, /얼마|어떻게/], t('네, 시급이 얼마예요?', 'জি, ঘণ্টায় বেতন কত?', 'Yes, how much is the hourly pay?')),
    s(t('만 칠백 원이에요. 연락할게요.', '১০,৭০০ ওন। যোগাযোগ করব।', "It's 10,700 won. We'll contact you."), g('ভদ্রভাবে শেষ করো', 'End politely'), [/감사|부탁|기다리/], t('감사합니다. 잘 부탁드립니다.', 'ধন্যবাদ। আপনার সহযোগিতা চাই।', 'Thank you. I look forward to working with you.'))
  ] },
  { id: 'sick', ko: '몸이 아플 때', bn: 'অসুস্থ হলে বসকে ফোন', en: 'Calling in sick', who: g('বস', 'Your boss'), steps: [
    s(t('여보세요? 무슨 일이에요?', 'হ্যালো? কী হয়েছে?', "Hello? What's up?"), g('শরীর খারাপ, বলো', 'Say you are sick'), [/아파|아프|열|안좋|감기|머리|배/], t('사장님, 죄송합니다. 열이 나고 머리가 아파요.', 'বস, দুঃখিত। জ্বর আর মাথা ব্যথা।', 'Boss, I am sorry. I have a fever and a headache.')),
    s(t('많이 아파요? 오늘 올 수 있어요?', 'বেশি অসুস্থ? আজ আসতে পারবেন?', 'Is it bad? Can you come today?'), g('আজ পারবে না, বলো', "Say you can't come today"), [/못|없|쉬|힘들/], t('죄송해요. 오늘은 못 가요.', 'দুঃখিত। আজ আসতে পারব না।', "Sorry. I can't come today.")),
    s(t('병원에 갔어요?', 'হাসপাতালে গেছেন?', 'Did you see a doctor?'), g('এখন যাবে বা গেছ, বলো', 'Say you went or will go'), [/병원|갔|갈|지금|약/], t('지금 병원에 갈 거예요.', 'এখন হাসপাতালে যাব।', 'I am going to the hospital now.')),
    s(t('알겠어요. 내일은요?', 'বুঝেছি। কাল?', 'Okay. What about tomorrow?'), g('কাল আসবে বা জানাবে, বলো', 'Say you will come or let them know'), [/내일|연락|전화|갈|나오/], t('내일은 갈 수 있어요. 다시 연락드리겠습니다.', 'কাল আসতে পারব। আবার জানাব।', 'I can come tomorrow. I will contact you again.'))
  ] },
  { id: 'order', ko: '주문 받기', bn: 'কাস্টমারের অর্ডার নেওয়া', en: 'Taking an order', who: g('কাস্টমার', 'A customer'), steps: [
    s(t('안녕하세요.', 'হ্যালো।', 'Hello.'), g('স্বাগত জানিয়ে কয়জন জিজ্ঞেস করো', 'Welcome them and ask how many'), [/몇분|몇명/], t('어서 오세요! 몇 분이세요?', 'আসুন! কয়জন?', 'Welcome! How many people?')),
    s(t('두 명이에요.', 'দুজন।', 'Two of us.'), g('বসতে বলো', 'Show them to a seat'), [/앉|자리|이쪽/], t('네, 이쪽으로 앉으세요.', 'জি, এদিকে বসুন।', 'Yes, please sit this way.')),
    s(t('저기요!', 'শুনুন!', 'Excuse me!'), g('অর্ডার দেবে কি না জিজ্ঞেস করো', 'Ask if they are ready to order'), [/주문|드릴까|뭐드/], t('네, 주문하시겠어요?', 'জি, অর্ডার দেবেন?', 'Yes, are you ready to order?')),
    s(t('불고기 이 인분하고 콜라 두 병 주세요.', 'দুজনের বুলগোগি আর দুই বোতল কোলা দিন।', 'Two portions of bulgogi and two colas, please.'), g('পুরো অর্ডারটা আবার বলে মিলিয়ে নাও', 'Repeat the whole order'), [/불고기/, /이인분|2인분|두개|둘/, /콜라/, /두병|2병|두개|이병/], t('불고기 이 인분, 콜라 두 병 맞으세요?', 'দুজনের বুলগোগি, দুই বোতল কোলা, ঠিক?', 'Two bulgogi and two colas, right?')),
    s(t('네, 맞아요.', 'জি, ঠিক।', "Yes, that's right."), g('একটু অপেক্ষা করতে বলো', 'Ask them to wait a moment'), [/잠시|기다|금방|준비|알겠/], t('네, 잠시만 기다려 주세요.', 'জি, একটু অপেক্ষা করুন।', 'Okay, one moment please.'))
  ] },
  { id: 'pay', ko: '계산하기', bn: 'বিল নেওয়া', en: 'Taking payment', who: g('কাস্টমার', 'A customer'), steps: [
    s(t('계산할게요. 얼마예요?', 'বিল দেব। কত?', "I'd like to pay. How much?"), g('২৩,০০০ ওন, বলো', 'Say it is 23,000 won'), [/이만삼천|2만3천|23000|23천/], t('모두 이만 삼천 원입니다.', 'মোট ২৩,০০০ ওন।', "It's 23,000 won in total.")),
    s(t('네.', 'আচ্ছা।', 'Okay.'), g('কার্ডে দেবে কি না জিজ্ঞেস করো', 'Ask if they will pay by card'), [/카드|현금/], t('카드로 하시겠어요?', 'কার্ডে দেবেন?', 'Will you pay by card?')),
    s(t('네, 여기요.', 'জি, এই নিন।', 'Yes, here.'), g('রসিদ লাগবে কি না জিজ্ঞেস করো', 'Ask if they need a receipt'), [/영수증/], t('영수증 필요하세요?', 'রসিদ লাগবে?', 'Do you need a receipt?')),
    s(t('아니요, 괜찮아요. 잘 먹었습니다.', 'না, লাগবে না। ভালো খেয়েছি।', "No thanks. The food was good."), g('ধন্যবাদ দিয়ে বিদায় জানাও', 'Thank them and say goodbye'), [/감사|안녕히가|또오/], t('감사합니다. 안녕히 가세요!', 'ধন্যবাদ। বিদায়!', 'Thank you. Goodbye!'))
  ] },
  { id: 'complaint', ko: '불만 해결', bn: 'রাগী কাস্টমার সামলানো', en: 'An unhappy customer', who: g('রাগী কাস্টমার', 'An unhappy customer'), steps: [
    s(t('저기요! 이거 안 시켰어요.', 'শুনুন! এটা অর্ডার দিইনি।', "Excuse me! I didn't order this."), g('ক্ষমা চেয়ে বলো এখনই দেখছ', 'Apologise and say you will check'), [/죄송|미안/, /확인|볼게|알아|잠시/], t('죄송합니다. 바로 확인하겠습니다.', 'দুঃখিত। এখনই দেখছি।', "I'm sorry. I'll check right away.")),
    s(t('저는 김치찌개를 시켰어요.', 'আমি কিমচি স্ট্যু অর্ডার দিয়েছি।', 'I ordered kimchi stew.'), g('বদলে বা বানিয়ে দেবে, বলো', 'Offer to change or remake it'), [/바꿔|다시|갖다|가져|만들|드릴|드리/], t('네, 바로 바꿔 드리겠습니다.', 'জি, এখনই বদলে দিচ্ছি।', "Yes, I'll change it right away.")),
    s(t('얼마나 걸려요?', 'কতক্ষণ লাগবে?', 'How long will it take?'), g('৫ বা ১০ মিনিট বলো', 'Say five or ten minutes'), [/분|금방|빨리/], t('오 분쯤 걸립니다.', 'পাঁচ মিনিটের মতো লাগবে।', 'About five minutes.')),
    s(t('네, 빨리 주세요.', 'আচ্ছা, তাড়াতাড়ি দিন।', 'Okay, please hurry.'), g('অসুবিধার জন্য ক্ষমা চাও', 'Apologise for the trouble'), [/죄송|미안/], t('네, 불편을 드려 죄송합니다.', 'জি, অসুবিধার জন্য দুঃখিত।', "Yes, I'm sorry for the trouble."))
  ] },
  { id: 'cafework', ko: '카페 근무', bn: 'ক্যাফেতে কাজ', en: 'Working in a cafe', who: g('ক্যাফের কাস্টমার', 'Cafe customer'), steps: [
    s(t('아메리카노 두 잔 주세요.', 'দুটো আমেরিকানো দিন।', 'Two americanos, please.'), g('গরম না ঠান্ডা, জিজ্ঞেস করো', 'Ask whether hot or iced'), [/따뜻|뜨거/, /차가|시원|아이스/], t('따뜻한 걸로 드릴까요, 차가운 걸로 드릴까요?', 'গরম দেব, না ঠান্ডা?', 'Hot or iced?')),
    s(t('차가운 걸로 주세요.', 'ঠান্ডা দিন।', 'Iced, please.'), g('এখানে খাবে না নিয়ে যাবে, জিজ্ঞেস করো', 'Ask if it is for here or to go'), [/드시고|가져가|포장|여기서/], t('드시고 가세요, 가져가세요?', 'এখানে খাবেন, না নিয়ে যাবেন?', 'For here or to take away?')),
    s(t('가져갈게요. 얼마예요?', 'নিয়ে যাব। কত?', "To take away. How much is it?"), g('দাম বলো: ৮,০০০ ওন', 'Say the price: 8,000 won'), [/팔천원|8000원|8,000원/], t('팔천 원입니다.', 'আট হাজার ওন।', "That's 8,000 won.")),
    s(t('네, 카드요. 어디에서 받아요?', 'এই যে কার্ড। কোথায় নেব?', 'By card. Where do I pick it up?'), g('পেজার কাঁপলে আসতে বলো', 'Say to come when the pager buzzes'), [/진동벨|울리/, /오세요|와주세요|오시/], t('진동벨이 울리면 오세요.', 'পেজার কাঁপলে আসবেন।', 'Come when the pager buzzes.'))
  ] },
  { id: 'storework', ko: '편의점 근무', bn: 'স্টোরের কাউন্টারে', en: 'At the store till', who: g('স্টোরের কাস্টমার', 'Store customer'), steps: [
    s(t('이 도시락 하나 주세요.', 'এই লাঞ্চবক্সটা দিন।', 'This lunch box, please.'), g('গরম করে দেবে কি না জিজ্ঞেস করো', 'Offer to heat it'), [/데워|데울/], t('데워 드릴까요?', 'গরম করে দেব?', 'Shall I heat it up?')),
    s(t('네, 부탁해요.', 'হ্যাঁ, দিন।', 'Yes, please.'), g('ব্যাগ লাগবে কি না জিজ্ঞেস করো', 'Ask if they need a bag'), [/봉투/], t('봉투 필요하세요?', 'ব্যাগ লাগবে?', 'Do you need a bag?')),
    s(t('아니요. 그리고 맥주도 하나 주세요.', 'না। আর একটা বিয়ারও দিন।', 'No. And a beer too, please.'), g('পরিচয়পত্র চাও', 'Ask for ID'), [/신분증|민증/], t('신분증 보여 주세요.', 'পরিচয়পত্র দেখান।', 'Please show me your ID.')),
    s(t('안 가져왔는데 그냥 주시면 안 돼요?', 'আনিনি। এমনি দেওয়া যাবে না?', "I don't have it with me. Can't you just sell it?"), g('ভদ্রভাবে না বলো', 'Politely refuse'), [/죄송|미안/, /못팔|안됩|안돼|안되|수없|어렵/], t('죄송합니다. 신분증이 없으면 못 팔아요.', 'দুঃখিত। আইডি ছাড়া বিক্রি করতে পারি না।', "Sorry, I can't sell it without ID."))
  ] },
  { id: 'hotelwork', ko: '호텔 근무', bn: 'হোটেলে অতিথির সাথে', en: 'With a hotel guest', who: g('হোটেলের অতিথি', 'Hotel guest'), steps: [
    s(t('네, 누구세요?', 'কে?', 'Yes? Who is it?'), g('বলো ঘর পরিষ্কার করতে এসেছ', 'Say you are housekeeping'), [/청소/], t('객실 청소입니다.', 'ঘর পরিষ্কার করতে এসেছি।', 'Housekeeping.')),
    s(t('아, 지금은 좀 쉬고 싶은데요.', 'ও, এখন একটু বিশ্রাম নিতে চাই।', "Oh, I'd like to rest for now."), g('পরে আবার আসবে, বলো', 'Say you will come back later'), [/나중|이따|다시|다음/, /오겠|올게|오면|와도/], t('네, 나중에 다시 오겠습니다.', 'আচ্ছা, পরে আবার আসব।', "Of course. I'll come back later.")),
    s(t('그런데 수건이 부족해요.', 'তবে তোয়ালে কম।', "But I'm short of towels."), g('এনে দেবে, বলো', 'Say you will bring some'), [/갖다|가져다|가져오|드릴|드리/], t('바로 가져다 드리겠습니다.', 'এখনই এনে দিচ্ছি।', "I'll bring some right away.")),
    s(t('고마워요. 체크아웃은 몇 시까지예요?', 'ধন্যবাদ। চেক-আউট কয়টার মধ্যে?', 'Thanks. What time is check-out?'), g('এগারোটা, বলো', 'Say eleven'), [/열한시|11시/], t('열한 시까지입니다.', 'এগারোটার মধ্যে।', 'By eleven.'))
  ] },
  { id: 'cleanwork', ko: '청소 근무', bn: 'পরিষ্কারের কাজে', en: 'On a cleaning job', who: g('দলনেতা', 'Team leader'), steps: [
    s(t('오늘은 삼 층이에요. 바닥부터 해 주세요.', 'আজ তিন তলা। আগে মেঝে করুন।', "It's the third floor today. Start with the floor."), g('রাজি হও, আর মপ কোথায় জিজ্ঞেস করো', 'Agree and ask where the mop is'), [/걸레/, /어디/], t('네, 대걸레는 어디에 있어요?', 'আচ্ছা, মপ কোথায়?', 'OK. Where is the mop?')),
    s(t('화장실 옆 창고에 있어요.', 'টয়লেটের পাশের স্টোরে।', 'In the storeroom by the toilet.'), g('টয়লেটও পরিষ্কার করবে কি না জিজ্ঞেস করো', 'Ask if you should clean the toilet too'), [/화장실/, /청소|할까|닦|해요|하나요/], t('화장실도 청소할까요?', 'টয়লেটও পরিষ্কার করব?', 'Shall I clean the toilet too?')),
    s(t('네, 부탁해요. 혹시 다른 문제는 없어요?', 'হ্যাঁ, করুন। আর কোনো সমস্যা নেই তো?', 'Yes, please. Any other problems?'), g('বলো ভাঙা কাপ আছে', 'Report a broken cup'), [/깨진|깨져/, /컵/], t('깨진 컵이 하나 있어요.', 'একটা ভাঙা কাপ আছে।', 'There is a broken cup.')),
    s(t('그래요? 어떤 컵이에요?', 'তাই? কোন কাপ?', 'Really? Which cup?'), g('ছবি পাঠাবে, বলো', 'Say you will send a photo'), [/사진/, /보내|찍/], t('사진 보내 드릴게요.', 'ছবি পাঠাচ্ছি।', "I'll send you a photo."))
  ] },
  { id: 'factorywork', ko: '공장 근무', bn: 'কারখানায় বিপদ জানানো', en: 'Reporting trouble at the factory', who: g('দলনেতা', 'Team leader'), steps: [
    s(t('무슨 일이에요?', 'কী হয়েছে?', "What's the matter?"), g('মেশিনে অদ্ভুত শব্দ হচ্ছে, বলো', 'Say the machine is making a strange noise'), [/기계/, /소리/], t('기계에서 이상한 소리가 나요.', 'মেশিনে অদ্ভুত শব্দ হচ্ছে।', 'The machine is making a strange noise.')),
    s(t('빨간 버튼을 눌렀어요?', 'লাল বোতাম টিপেছেন?', 'Did you press the red button?'), g('হ্যাঁ বলো, মেশিন থেমেছে', 'Say yes, it has stopped'), [/네|예/, /멈췄|멈춰|눌렀|껐/], t('네, 기계가 멈췄어요.', 'হ্যাঁ, মেশিন থেমেছে।', 'Yes, the machine has stopped.')),
    s(t('잘했어요. 손은 왜 그래요?', 'ভালো করেছেন। হাতে কী হলো?', 'Well done. What happened to your hand?'), g('হাত কেটেছে, বলো', 'Say you cut your hand'), [/손/, /베였|다쳤|베었/], t('손을 베였어요.', 'হাত কেটে গেছে।', 'I cut my hand.')),
    s(t('큰일이네요. 어떻게 할까요?', 'সর্বনাশ। কী করব?', "That's serious. What shall we do?"), g('হাসপাতালে নিয়ে যেতে বলো', 'Ask to be taken to hospital'), [/병원/], t('병원에 데려다 주세요.', 'হাসপাতালে নিয়ে চলুন।', 'Please take me to a hospital.'))
  ] }
]
