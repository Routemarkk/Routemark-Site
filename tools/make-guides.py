#!/usr/bin/env python3
"""Builds /guides/ pages (EN + KO) for routemark.kr. Usage: python3 tools/make-guides.py .  (style is copied from deals/index.html)"""
import os, sys, html, json
ROOT = sys.argv[1]
_d = open(os.path.join(ROOT, 'deals/index.html')).read(); STYLE = _d[_d.index('<style>'):_d.index('</style>') + 8]
SITE = 'https://routemark.kr'
CHECKED_EN, CHECKED_KO = 'December 31, 2026', '2026년 12월 31일'

GA = """<script>if(location.hostname==='routemark.kr'){const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-PJ13E7H3RF';document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag('js',new Date());gtag('config','G-PJ13E7H3RF');}</script>"""

def bi(en, ko, tag='p', cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<{tag}{c} data-l="en">{en}</{tag}><{tag}{c} data-l="ko" lang="ko">{ko}</{tag}>'

def a(url, text):
    ext = url.startswith('http')
    return f'<a href="{url}"' + (' target="_blank" rel="noopener"' if ext else '') + f'>{text}</a>'

def page(slug, title_en, title_ko, desc_en, h1_en, h1_ko, intro_en, intro_ko, body, crumbs):
    url = SITE + '/guides/' + (slug + '/' if slug else '')
    ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(crumbs)]}
    e = html.escape
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title_en)} · Routemark Korea</title>
<meta name="description" content="{e(desc_en)}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{e(title_en)}">
<meta property="og:description" content="{e(desc_en)}">
<meta property="og:url" content="{url}">
<meta property="og:type" content="article">
<meta property="og:image" content="https://routemark.kr/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://routemark.kr/og.png">
<meta name="theme-color" content="#081243">
<link rel="icon" href="/favicon.ico">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap"></noscript>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
{STYLE.replace('</style>', '.crumb{font-size:14px;color:#b9c3ea;margin:0 0 10px}.crumb a{color:#fff}.next{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.next a{display:block;border:1px solid var(--line);border-radius:16px;padding:16px 18px;text-decoration:none;color:var(--ink);font-weight:600;min-height:44px}.next a small{display:block;color:var(--mute);font-weight:400}</style>')}
{GA}
</head>
<body>
<header><div class="w"><a class="logo" href="/">Routemark<span>Korea</span></a><div class="lang" role="group" aria-label="Language"><button type="button" data-set="en" aria-pressed="true">English</button><button type="button" data-set="ko" lang="ko" aria-pressed="false">한국어</button></div></div></header>
<div class="hero"><div class="w">
<p class="crumb"><a href="/">Routemark</a>{' › <a href="/guides/"><span data-l="en">Guides</span><span data-l="ko" lang="ko">여행 가이드</span></a>' if slug else ''}</p>
{bi(h1_en, h1_ko, 'h1')}
{bi(intro_en, intro_ko)}
</div></div>
<main class="w">
{body}
</main>
<footer><div class="w">{bi(f'Checked {CHECKED_EN}. Rules, fares and timetables change: confirm on the official site before you travel. Routemark is not affiliated with the Korean government or the transport operators named here.', f'{CHECKED_KO} 확인. 규정, 요금, 시간표는 바뀔 수 있으니 떠나기 전에 공식 사이트에서 확인하세요. 루트마크는 한국 정부나 여기 나온 교통 회사와 관계가 없어요.', 'span')}<br>© 2027 Routemark Korea · <a href="mailto:info@routemark.kr">info@routemark.kr</a> · <a href="/about/"><span data-l="en">About</span><span data-l="ko" lang="ko">소개</span></a> · <a href="/privacy/"><span data-l="en">Privacy</span><span data-l="ko" lang="ko">개인정보 처리방침</span></a></div></footer>
<script>
{{const H=document.documentElement,T={json.dumps({'en': title_en + ' · Routemark Korea', 'ko': title_ko + ' · 루트마크 코리아'}, ensure_ascii=False)};
function setLang(l){{H.lang=l;document.querySelectorAll('[data-set]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.set===l));document.title=T[l];}}
document.querySelectorAll('[data-set]').forEach(x=>x.addEventListener('click',()=>{{try{{localStorage.setItem('rm-lang',x.dataset.set);}}catch(e){{}}setLang(x.dataset.set);}}));
let l=new URLSearchParams(location.search).get('lang');if(l!=='ko'&&l!=='en'){{try{{l=localStorage.getItem('rm-lang');}}catch(e){{}}}}if(l!=='ko'&&l!=='en')l='en';setLang(l);}}
</script>
</body>
</html>
"""

def sec(h_en, h_ko, inner, cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<section{c}>\n{bi(h_en, h_ko, "h2")}\n{inner}\n</section>\n'

def card(h_en, h_ko, ps):
    return '<div class="d">' + bi(h_en, h_ko, 'h3') + ''.join(bi(en, ko) for en, ko in ps) + '</div>'

def lst(items):
    return ''.join(f'<ul data-l="{l}"' + (' lang="ko"' if l == 'ko' else '') + '>' + ''.join(f'<li>{x[i]}</li>' for x in items) + '</ul>' for i, l in ((0, 'en'), (1, 'ko')))

def nxt(links):
    return '<div class="next">' + ''.join(f'<a href="{u}"><span data-l="en">{en}<small>{sen}</small></span><span data-l="ko" lang="ko">{ko}<small>{sko}</small></span></a>' for u, en, ko, sen, sko in links) + '</div>'

S_KVK = 'https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=1596082'
S_KETA = 'https://www.k-eta.go.kr'
S_ICN = 'https://www.airport.kr/ap_en/1448/subview.do'
S_EAC = 'https://www.e-arrivalcard.go.kr'
S_FT = 'https://focustaiwan.tw/society/202612150010'
S_AREX = 'https://www.arex.or.kr/main.do?lang=en'
S_CARDS = 'https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=140663'
S_KTOUR = 'https://www.koreatimes.co.kr/lifestyle/travel-food/20261001/koreas-new-k-tour-pass-offers-foreign-travelers-gateway-beyond-seoul'
S_KORAIL = 'https://www.letskorail.com/ebizbf/EbizbfForeign_pr16100.do?gubun=1'
S_VK = 'https://english.visitkorea.or.kr'

C22 = 'Australia, Austria, Belgium, Canada, Denmark, Finland, France, Germany, Hong Kong, Italy, Japan, Macao, the Netherlands, New Zealand, Norway, Poland, Singapore, Spain, Sweden, Taiwan, the United Kingdom and the United States (including Guam)'
C22KO = '호주, 오스트리아, 벨기에, 캐나다, 덴마크, 핀란드, 프랑스, 독일, 홍콩, 이탈리아, 일본, 마카오, 네덜란드, 뉴질랜드, 노르웨이, 폴란드, 싱가포르, 스페인, 스웨덴, 대만, 영국, 미국(괌 포함)'

# ---------- Arriving ----------
arr = ''
arr += sec('1. Do you need a K-ETA?', '1. K-ETA가 필요할까요?',
  card('No, if you hold one of these 22 passports', '이 22개 국가·지역 여권이면 필요 없어요', [
    (f'Korea has extended its temporary K-ETA exemption to <b>December 31, 2027</b> ({a(S_KVK, "VisitKorea notice, Nov 24, 2026")}). It covers {C22}.',
     f'한국은 K-ETA 한시 면제를 <b>2027년 12월 31일</b>까지 연장했어요 ({a(S_KVK, "한국관광공사 안내, 2026.11.24")}). 대상: {C22KO}.'),
    ('US passport holders can stay up to 90 days for tourism without a visa.', '미국 여권 소지자는 관광 목적으로 최대 90일까지 무비자로 머물 수 있어요.'),
  ]) +
  card('Other visa-free nationalities', '그 밖의 무비자 국가', [
    (f'Apply for a K-ETA online at least 72 hours before your flight, only on the official site {a(S_KETA, "k-eta.go.kr")}. Look-alike sites charge extra fees.',
     f'출발 72시간 전까지 공식 사이트 {a(S_KETA, "k-eta.go.kr")}에서만 신청하세요. 비슷하게 생긴 대행 사이트는 수수료를 더 받아요.'),
    ('Exempt travelers may still apply for a K-ETA voluntarily: holders skip the arrival card.', '면제 대상도 원하면 K-ETA를 신청할 수 있고, K-ETA가 있으면 입국신고서를 쓰지 않아도 돼요.'),
  ]))
arr += sec('2. The arrival card', '2. 입국신고서',
  card('Normally online, free, from 72 hours before you land', '보통은 도착 72시간 전부터 온라인으로, 무료', [
    (f'Foreign visitors without a K-ETA fill in an arrival card. The online e-Arrival Card can be sent from 72 hours before arrival and costs nothing ({a(S_ICN, "Incheon Airport")}). Official site: {a(S_EAC, "e-arrivalcard.go.kr")}.',
     f'K-ETA가 없는 외국인은 입국신고서를 써요. 전자입국신고서는 도착 72시간 전부터 낼 수 있고 무료예요 ({a(S_ICN, "인천공항 안내")}). 공식 사이트: {a(S_EAC, "e-arrivalcard.go.kr")}.'),
    (f'<b>Until January 6, 2027</b> the online system is paused for maintenance, so use the paper card handed out on the plane or at immigration ({a(S_FT, "Korea Tourism Organization via Focus Taiwan, Dec 15, 2026")}).',
     f'<b>2027년 1월 6일까지</b>는 점검으로 온라인 신고가 멈춰 있어서, 기내나 입국심사대에서 주는 종이 신고서를 쓰면 돼요 ({a(S_FT, "한국관광공사 안내, 포커스타이완 2026.12.15")}).'),
  ]))
arr += sec('3. Incheon Airport to Seoul', '3. 인천공항에서 서울 가기',
  card('AREX Express train: fastest to Seoul Station', '공항철도 직통열차: 서울역까지 가장 빨라요', [
    ('Non-stop to Seoul Station in about 43 minutes from Terminal 1 and 51 minutes from Terminal 2, roughly every 20 to 40 minutes. Last trains leave around 11 pm.',
     '서울역까지 논스톱으로 1터미널에서 약 43분, 2터미널에서 약 51분 걸리고, 20~40분 간격이에요. 막차는 밤 11시 무렵이에요.'),
    (f'Fares and online discounts vary by seller, so check the price on the {a(S_AREX, "official AREX site")} before you buy.',
     f'요금과 온라인 할인은 판매처마다 달라서 사기 전에 {a(S_AREX, "공항철도 공식 사이트")}에서 확인하세요.'),
  ]) +
  card('AREX All-Stop train: cheapest, links to the subway', '공항철도 일반열차: 가장 싸고 지하철과 이어져요', [
    ('About 59 minutes from Terminal 1 and 66 from Terminal 2 to Seoul Station, every 10 to 15 minutes. Pay with a T-money card. It stops at Gimpo Airport, Hongik University (Hongdae) and Gongdeok, where you can change to the subway.',
     '서울역까지 1터미널에서 약 59분, 2터미널에서 약 66분, 10~15분 간격이에요. 티머니 카드로 타요. 김포공항, 홍대입구, 공덕에 서서 지하철로 갈아탈 수 있어요.'),
  ]) +
  card('Airport limousine bus or taxi', '공항 리무진 버스와 택시', [
    ('Limousine buses go straight to hotel areas across Seoul and other cities; buy tickets at the counters or kiosks in the arrivals hall. They are the easiest choice with big luggage or a late arrival.',
     '리무진 버스는 서울 곳곳의 호텔 지역과 다른 도시로 바로 가요. 입국장 매표소나 무인 발권기에서 표를 사요. 짐이 많거나 늦게 도착하면 가장 편해요.'),
    ('Taxis cost much more than the train. Take one only from the official taxi stand outside arrivals, or book in the Kakao T app.',
     '택시는 기차보다 훨씬 비싸요. 입국장 밖 공식 택시 승강장에서 타거나 카카오 T 앱으로 부르세요.'),
  ]))
arr += sec('4. Your first hour in Korea', '4. 도착 후 첫 한 시간', lst([
  ('Buy a T-money card at a convenience store in arrivals and top it up with cash.', '입국장 편의점에서 티머니 카드를 사고 현금으로 충전하세요.'),
  ('Pick up your eSIM or SIM, or turn on roaming, before you leave the airport.', '공항을 나서기 전에 eSIM·유심을 받거나 로밍을 켜세요.'),
  ('Download Naver Map or Kakao Map: Google Maps cannot give walking or driving directions in Korea.', '네이버지도나 카카오맵을 받으세요. 한국에서는 구글 지도가 도보·자동차 길안내를 못 해요.'),
  ('Save the 1330 Korea Travel Hotline: free help in English, Japanese, Chinese and more.', '1330 관광통역안내전화를 저장하세요. 영어, 일본어, 중국어 등으로 도와줘요.'),
]))
arr += sec('Keep reading', '더 읽어 보기', nxt([
  ('/guides/getting-around-korea/', 'Getting around Korea', '한국에서 이동하기', 'Transit cards, KTX and the apps to use', '교통카드, KTX, 꼭 필요한 앱'),
  ('/seoul/', 'Seoul guide', '서울 가이드', 'Neighborhoods, food and sights', '동네, 맛집, 명소'),
  ('/deals/', 'Deals for visitors', '외국인 할인 정보', 'Official discounts you can use', '실제로 쓸 수 있는 공식 할인'),
]), 'grey')

# ---------- Getting around ----------
ga = ''
ga += sec('1. Pick a transit card', '1. 교통카드 고르기',
  card('T-money: the default card', '티머니: 기본 교통카드', [
    ('Costs ₩3,000 to ₩5,000 at GS25, CU, 7-Eleven and other convenience stores. It works on subways and buses across Korea and in taxis that take cards. Top it up at subway ticket machines or convenience stores.',
     'GS25, CU, 세븐일레븐 같은 편의점에서 3,000~5,000원에 팔아요. 전국 지하철과 버스, 카드 되는 택시에서 써요. 지하철 발매기나 편의점에서 충전해요.'),
  ]) +
  card('Climate Card tourist pass: unlimited rides in Seoul', '기후동행카드 단기권: 서울 무제한', [
    ('1 day ₩5,000, 2 days ₩8,000, 3 days ₩10,000, 5 days ₩15,000, 7 days ₩20,000, plus ₩3,000 for the card. Unlimited Seoul subway and city buses, except the Sinbundang Line and GTX. It does not cover AREX or airport buses. Worth it if you ride three or more times a day.',
     '1일 5,000원, 2일 8,000원, 3일 10,000원, 5일 15,000원, 7일 20,000원에 카드값 3,000원이 따로 들어요. 신분당선과 GTX를 뺀 서울 지하철·시내버스를 무제한으로 타요. 공항철도와 공항버스는 안 돼요. 하루 세 번 이상 타면 이득이에요.'),
  ]) +
  card('WOWPASS: transit plus payments', '와우패스: 교통 + 결제', [
    ('₩5,000 with your passport at kiosks in airports, stations and hotels. One card for transit, shop payments and currency exchange; leftover money can be taken out in won at a kiosk.',
     '여권이 있으면 공항, 역, 호텔의 무인기에서 5,000원에 사요. 교통, 결제, 환전을 한 장으로 하고 남은 돈은 무인기에서 원화로 찾을 수 있어요.'),
  ]) +
  bi(f'Not for visitors: the K-Pass refund program needs a Korean bank card and phone number, and the 30-day Climate Card has ended. Prices from the {a(S_CARDS, "VisitKorea transport card guide")} (updated August 2026).',
     f'외국인 여행자는 못 써요: K-패스는 한국 은행 카드와 휴대폰 번호가 필요하고, 30일 기후동행카드는 끝났어요. 가격은 {a(S_CARDS, "한국관광공사 교통카드 안내")}(2026년 8월 갱신) 기준이에요.', 'p', 'lead'))
ga += sec('2. Trains between cities', '2. 도시 사이 기차',
  card('KTX high-speed trains', 'KTX 고속열차', [
    (f'Book on Korail’s {a(S_KORAIL, "English booking site")} or at station ticket machines. Seats on weekends and holidays sell out, so book a few days ahead. Foreign visitors can also buy a Korail Pass for 2 to 5 days of rides.',
     f'코레일 {a(S_KORAIL, "외국인용 영어 예매 사이트")}나 역 발매기에서 사요. 주말과 연휴에는 표가 빨리 매진되니 며칠 전에 예매하세요. 외국인은 2~5일 동안 타는 코레일 패스도 살 수 있어요.'),
    ('Find towns with a KTX station on the Routemark map: open the home page and tap “KTX towns”.', '루트마크 지도에서 KTX가 서는 도시를 찾을 수 있어요. 홈에서 “KTX로 가는 곳”을 누르세요.'),
  ]) +
  card('K-Tour Pass for Busan trips', '부산 여행용 K-투어 패스', [
    (f'A ₩15,000 pilot pass for independent foreign travelers: up to 40% off intercity transport to Busan, free entry to one of 35 Busan attractions and partner discounts. Sold on Klook and at kiosks in Incheon, Gimpo and Gimhae airports and Seoul and Busan stations ({a(S_KTOUR, "Korea Times, Oct 1, 2026")}).',
     f'개별 여행 외국인을 위한 15,000원짜리 시범 패스예요. 부산행 교통 최대 40% 할인, 부산 유료 명소 35곳 중 1곳 무료 입장, 제휴처 할인이 있어요. 클룩, 인천·김포·김해공항과 서울역·부산역 무인기에서 팔아요 ({a(S_KTOUR, "코리아타임스, 2026.10.1")}).'),
  ]))
ga += sec('3. Apps that work in Korea', '3. 한국에서 잘 되는 앱', lst([
  ('<b>Naver Map</b> or <b>Kakao Map</b> for walking, transit and driving directions (Naver Map has an English setting). Google Maps finds places but cannot route walking or driving in Korea.', '<b>네이버지도</b>, <b>카카오맵</b>: 도보, 대중교통, 자동차 길안내 (네이버지도는 영어 설정 가능). 구글 지도는 장소는 찾지만 한국에서 도보·자동차 길안내를 못 해요.'),
  ('<b>Kakao T</b> to call a taxi.', '<b>카카오 T</b>: 택시 부르기.'),
  ('<b>Papago</b> to translate menus and signs with your camera.', '<b>파파고</b>: 카메라로 메뉴와 간판 번역.'),
  ('<b>1330</b> Korea Travel Hotline when you get stuck.', '<b>1330</b> 관광통역안내전화: 막힐 때 전화하세요.'),
]))
ga += sec('Plan where to go', '어디로 갈지 정하기', nxt([
  ('/', 'Korea travel map', '한국 여행 지도', '18 regions, towns and routes', '18개 지역, 동네, 추천 동선'),
  ('/busan/', 'Busan guide', '부산 가이드', 'Beaches, markets and food', '바다, 시장, 맛집'),
  ('/festivals/', '2027 festivals', '2027 축제', 'What’s on, month by month', '월별 축제'),
  ('/guides/arriving-in-korea/', 'Arriving in Korea', '한국 입국 가이드', 'K-ETA, arrival card, airport to Seoul', 'K-ETA, 입국신고서, 공항에서 서울'),
]), 'grey')

# ---------- Hub ----------
hub = sec('Before you go', '떠나기 전에', nxt([
  ('/guides/arriving-in-korea/', 'Arriving in Korea', '한국 입국 가이드', 'K-ETA, arrival card, Incheon Airport to Seoul', 'K-ETA, 입국신고서, 인천공항에서 서울'),
  ('/guides/getting-around-korea/', 'Getting around Korea', '한국에서 이동하기', 'T-money, Climate Card, KTX and apps', '티머니, 기후동행카드, KTX, 앱'),
  ('/deals/', 'Deals for visitors', '외국인 할인 정보', 'Official discounts open to foreigners', '외국인도 쓸 수 있는 공식 할인'),
  ('/festivals/', '2027 festivals', '2027 축제', 'Month by month across Korea', '전국 월별 축제'),
]))
REG = [('seoul','Seoul','서울'),('busan','Busan','부산'),('jeju','Jeju','제주'),('gyeonggi','Gyeonggi','경기'),('gangwon','Gangwon','강원'),('incheon','Incheon','인천'),('north-gyeongsang','North Gyeongsang','경북'),('south-gyeongsang','South Gyeongsang','경남'),('south-jeolla','South Jeolla','전남'),('north-jeolla','Jeonbuk','전북'),('daegu','Daegu','대구'),('gwangju','Gwangju','광주')]
hub += sec('Region guides', '지역 가이드', '<div class="next">' + ''.join(f'<a href="/{i}/"><span data-l="en">{en}</span><span data-l="ko" lang="ko">{ko}</span></a>' for i, en, ko in REG) + '</div>' +
  bi('All 18 regions are on the <a href="/">travel map</a>.', '18개 지역 전체는 <a href="/">여행 지도</a>에서 볼 수 있어요.'), 'grey')

home = ('Routemark', SITE + '/')
pages = {
  '': page('', 'Korea travel guides for first-time visitors', '첫 한국 여행 가이드 모음', 'Practical guides for visiting Korea: entry rules and K-ETA, getting from Incheon Airport to Seoul, transit cards, KTX trains and apps, checked December 2026.',
           'Korea travel guides', '한국 여행 가이드', 'Short, practical guides for your first trip to Korea, checked against official sources.', '첫 한국 여행에 필요한 것만 짧게 모았어요. 공식 자료로 확인한 내용이에요.', hub, [home, ('Guides', SITE + '/guides/')]),
  'arriving-in-korea': page('arriving-in-korea', 'Arriving in Korea: K-ETA, arrival card and Incheon Airport to Seoul', '한국 입국 가이드: K-ETA, 입국신고서, 인천공항에서 서울 가기',
           'Who needs a K-ETA in 2027 (22 countries exempt to Dec 31, 2027), the arrival card (paper until Jan 6, 2027), and how to get from Incheon Airport to Seoul by AREX, bus or taxi.',
           'Arriving in Korea', '한국 입국 가이드', 'K-ETA, the arrival card and the trip from Incheon Airport into Seoul: what changed for 2027, with links to the official sources.', 'K-ETA, 입국신고서, 인천공항에서 서울까지. 2027년에 바뀐 점을 공식 출처와 함께 정리했어요.', arr,
           [home, ('Guides', SITE + '/guides/'), ('Arriving in Korea', SITE + '/guides/arriving-in-korea/')]),
  'getting-around-korea': page('getting-around-korea', 'Getting around Korea: T-money, Climate Card, KTX and apps', '한국에서 이동하기: 티머니, 기후동행카드, KTX, 앱',
           'Which transit card to buy in Korea (T-money, Climate Card tourist pass, WOWPASS), how to book KTX trains as a foreigner, the K-Tour Pass for Busan, and the map apps that work.',
           'Getting around Korea', '한국에서 이동하기', 'Which transit card to buy, how to book the KTX as a foreign visitor, and the apps that actually work in Korea.', '어떤 교통카드를 살지, 외국인이 KTX를 어떻게 예매하는지, 한국에서 잘 되는 앱은 뭔지 정리했어요.', ga,
           [home, ('Guides', SITE + '/guides/'), ('Getting around Korea', SITE + '/guides/getting-around-korea/')]),
}
for slug, h in pages.items():
    d = os.path.join(ROOT, 'guides', slug)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w').write(h)
    print(d, len(h))
