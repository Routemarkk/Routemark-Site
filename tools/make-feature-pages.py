#!/usr/bin/env python3
"""Builds the hand-made feature pages: /daegu/markets/, /gokseong/ and /about/.
Run from the repo root:  python3 tools/make-feature-pages.py .
Style is copied from deals/index.html. Facts come from the Korea Tourism
Organization (TourAPI) entries named in each card; check them again before editing."""
import os, sys, html
from urllib.parse import quote

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
CHECKED_EN, CHECKED_KO = 'January 2, 2027', '2027년 1월 2일'
e = html.escape

import json
def ld(path, crumbs, name, desc, place=None):
    """JSON-LD for search engines: breadcrumb trail, the page, and the place it is about."""
    items = [{'@type': 'ListItem', 'position': 1, 'name': 'Korea', 'item': 'https://routemark.kr/'}]
    items += [{'@type': 'ListItem', 'position': i + 2, 'name': n, 'item': 'https://routemark.kr' + u} for i, (n, u) in enumerate(crumbs)]
    g = [{'@type': 'BreadcrumbList', 'itemListElement': items},
         {'@type': 'WebPage', 'name': name, 'description': desc, 'url': 'https://routemark.kr' + path, 'inLanguage': ['en', 'ko'],
          'publisher': {'@type': 'Organization', 'name': 'Routemark Korea', 'url': 'https://routemark.kr/'}}]
    if place:
        g.append({'@type': 'TouristDestination', 'name': place, 'description': desc, 'url': 'https://routemark.kr' + path,
                  'containedInPlace': {'@type': 'Country', 'name': 'South Korea'}})
    return '\n<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': g}, ensure_ascii=False).replace('</', '<\\/') + '</script>'

def BI(en, ko, tag='span', cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<{tag}{c} data-l="en">{en}</{tag}><{tag}{c} data-l="ko" lang="ko">{ko}</{tag}>'

def maps(ko):
    q = quote(ko)
    return (f'<a class="go" href="https://map.naver.com/p/search/{q}" target="_blank" rel="noopener">{BI("Naver Map","네이버 지도")}&nbsp;↗</a> · '
            f'<a class="go" href="https://www.google.com/maps/search/?api=1&amp;query={q}" target="_blank" rel="noopener">{BI("Google Maps","구글 지도")}&nbsp;↗</a>')

# Official photos: Korea Tourism Organization (TourAPI), KOGL Type 1 only, each checked by eye (2027-01-02).
# Extra Type 1 photos come from TourAPI detailImage2 (e.g. Seomun Market). A place with no Type 1 photo of that exact place gets none (Bullo, Sinmae, Dalseong Park dawn market,
# Gokseong five-day market, Gichadang market, Fairytale Garden, Gajeong, paragliding).
KOGL = 'https://www.kogl.or.kr/info/licenseType1.do'
CARD_PH = {
 "서문시장 · 서문야시장": "https://tong.visitkorea.or.kr/cms/resource/27/4163127_image2_1.png",
 "번개시장": "https://tong.visitkorea.or.kr/cms/resource/73/3569673_image2_1.JPG",
 "교동시장": "https://tong.visitkorea.or.kr/cms/resource/92/3570092_image2_1.JPG",
 "약령시 · 대구한약재도매시장": "https://tong.visitkorea.or.kr/cms/resource/54/3578154_image2_1.JPG",
 "남문시장": "https://tong.visitkorea.or.kr/cms/resource/75/3585375_image2_1.JPG",
 "방천시장": "https://tong.visitkorea.or.kr/cms/resource/14/3570114_image2_1.jpg",
 "칠성시장 · 별별상상 칠성야시장": "https://tong.visitkorea.or.kr/cms/resource/10/3586510_image2_1.JPG",
 "평화시장 닭똥집골목": "https://tong.visitkorea.or.kr/cms/resource/51/4177251_image2_1.jpg",
 "관문시장": "https://tong.visitkorea.or.kr/cms/resource/43/4177143_image2_1.jpg",
 "안지랑 곱창골목": "https://tong.visitkorea.or.kr/cms/resource/38/3569938_image2_1.JPG",
 "봉덕시장": "https://tong.visitkorea.or.kr/cms/resource/36/3569936_image2_1.JPG",
 "현풍백년도깨비시장": "https://tong.visitkorea.or.kr/cms/resource/04/3542604_image2_1.JPG",
 "섬진강기차마을": "https://tong.visitkorea.or.kr/cms/resource/47/3532347_image2_1.jpg",
 "섬진강 레일바이크": "https://tong.visitkorea.or.kr/cms/resource/02/3552902_image2_1.jpg",
 "도림사": "https://tong.visitkorea.or.kr/cms/resource/60/4174460_image2_1.jpg",
 "곡성 메타세쿼이아길": "https://tong.visitkorea.or.kr/cms/resource/50/4174450_image2_1.jpg",
 "국립곡성치유의숲": "https://tong.visitkorea.or.kr/cms/resource/32/4143732_image2_1.jpg"
}
ALL_PH = {
 "서문시장": "https://tong.visitkorea.or.kr/cms/resource/27/4163127_image2_1.png",
 "교동시장": "https://tong.visitkorea.or.kr/cms/resource/92/3570092_image2_1.JPG",
 "번개시장": "https://tong.visitkorea.or.kr/cms/resource/73/3569673_image2_1.JPG",
 "대구 한약재 도매시장": "https://tong.visitkorea.or.kr/cms/resource/54/3578154_image2_1.JPG",
 "남문시장": "https://tong.visitkorea.or.kr/cms/resource/75/3585375_image2_1.JPG",
 "방천시장": "https://tong.visitkorea.or.kr/cms/resource/14/3570114_image2_1.jpg",
 "칠성시장": "https://tong.visitkorea.or.kr/cms/resource/10/3586510_image2_1.JPG",
 "동대구시장": "https://tong.visitkorea.or.kr/cms/resource/45/4092645_image2_1.jpg",
 "산격종합시장": "https://tong.visitkorea.or.kr/cms/resource/17/3558117_image2_1.JPG",
 "침산골목시장": "https://tong.visitkorea.or.kr/cms/resource/01/3586501_image2_1.JPG",
 "팔달신시장": "https://tong.visitkorea.or.kr/cms/resource/64/4087764_image2_1.jpg",
 "대구칠곡시장": "https://tong.visitkorea.or.kr/cms/resource/52/4087752_image2_1.jpg",
 "관음시장": "https://tong.visitkorea.or.kr/cms/resource/20/4091520_image2_1.jpg",
 "대구농수산물도매시장": "https://tong.visitkorea.or.kr/cms/resource/38/4087738_image2_1.jpg",
 "평화시장": "https://tong.visitkorea.or.kr/cms/resource/62/4177862_image2_1.jpg",
 "동구시장": "https://tong.visitkorea.or.kr/cms/resource/85/4091285_image2_1.jpg",
 "효목시장": "https://tong.visitkorea.or.kr/cms/resource/21/4091321_image2_1.jpg",
 "방촌시장": "https://tong.visitkorea.or.kr/cms/resource/92/4088692_image2_1.jpg",
 "반야월종합시장": "https://tong.visitkorea.or.kr/cms/resource/84/4122984_image2_1.jpg",
 "관문시장": "https://tong.visitkorea.or.kr/cms/resource/43/4177143_image2_1.jpg",
 "안지랑시장": "https://tong.visitkorea.or.kr/cms/resource/38/3569938_image2_1.JPG",
 "봉덕시장": "https://tong.visitkorea.or.kr/cms/resource/36/3569936_image2_1.JPG",
 "대명시장": "https://tong.visitkorea.or.kr/cms/resource/59/3532359_image2_1.jpg",
 "성당시장": "https://tong.visitkorea.or.kr/cms/resource/93/4122893_image2_1.jpg",
 "영선시장": "https://tong.visitkorea.or.kr/cms/resource/04/4122904_image2_1.jpg",
 "새길시장": "https://tong.visitkorea.or.kr/cms/resource/16/4123016_image2_1.jpg",
 "대평리시장": "https://tong.visitkorea.or.kr/cms/resource/76/4087776_image2_1.jpg",
 "원대신시장": "https://tong.visitkorea.or.kr/cms/resource/02/4093602_image2_1.jpg",
 "수성시장": "https://tong.visitkorea.or.kr/cms/resource/59/4091559_image2_1.jpg",
 "황금시장": "https://tong.visitkorea.or.kr/cms/resource/84/4091584_image2_1.jpg",
 "상동시장": "https://tong.visitkorea.or.kr/cms/resource/98/3560998_image2_1.jpg",
 "청구시장": "https://tong.visitkorea.or.kr/cms/resource/71/4091571_image2_1.jpg",
 "지산목련시장": "https://tong.visitkorea.or.kr/cms/resource/78/4089478_image2_1.jpg",
 "서대구시장": "https://tong.visitkorea.or.kr/cms/resource/03/3577203_image2_1.JPG",
 "서남신시장": "https://tong.visitkorea.or.kr/cms/resource/60/3532360_image2_1.jpg",
 "달서시장": "https://tong.visitkorea.or.kr/cms/resource/10/4122910_image2_1.jpg",
 "송현시장": "https://tong.visitkorea.or.kr/cms/resource/64/3577164_image2_1.jpg",
 "와룡시장": "https://tong.visitkorea.or.kr/cms/resource/29/4122929_image2_1.jpg",
 "대곡시장": "https://tong.visitkorea.or.kr/cms/resource/09/3570009_image2_1.jpg",
 "대동종합시장": "https://tong.visitkorea.or.kr/cms/resource/08/3570008_image2_1.jpg",
 "월배시장": "https://tong.visitkorea.or.kr/cms/resource/44/4122944_image2_1.jpg",
 "현풍백년도깨비시장": "https://tong.visitkorea.or.kr/cms/resource/04/3542604_image2_1.JPG",
 "화원시장": "https://tong.visitkorea.or.kr/cms/resource/57/4122957_image2_1.jpg"
}
HERO_GS = 'https://tong.visitkorea.or.kr/cms/resource/82/3532782_image2_1.jpg'  # 섬진강장미공원
def photo(url, alt, cls='ph'):
    return (f'<figure class="{cls}"><img src="{url}" alt="{alt}" width="940" height="626" loading="lazy" decoding="async">'
            f'<figcaption>{BI("Photo: Korea Tourism Organization","사진: 한국관광공사")} · <a href="{KOGL}" target="_blank" rel="noopener">{BI("KOGL Type 1","공공누리 제1유형")}</a></figcaption></figure>')

def card(c):
    en, ko, tagE, tagK, dE, dK, q = c[:7]
    extra = c[7] if len(c) > 7 else ''
    tag = f'<span class="when">{BI(tagE, tagK)}</span>' if tagE else ''
    ph = photo(CARD_PH[ko], en) if ko in CARD_PH else ''
    return (f'<div class="d">{ph}{tag}<h3>{BI(e(en), e(ko))}</h3>'
            f'{BI(dE, dK, "p")}{extra}<div class="links">{maps(q)}</div></div>')

HEAD = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="https://routemark.kr{path}">
<meta property="og:title" content="{ogt}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="https://routemark.kr{path}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://routemark.kr{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://routemark.kr{og}">
<meta name="theme-color" content="#081243">{ld}
<link rel="icon" href="/favicon.ico">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=Noto+Sans+KR:wght@400;700&display=swap"></noscript>
<style>
:root{{--ink:#0f1630;--mute:#566080;--line:#dfe4f0;--card:#f3f5fb;--navy:#081243;--blue:#1F3FD1;--red:#D63E28;--ok:#118a4e;color-scheme:light}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;font:16px/1.6 Inter,"Noto Sans KR",system-ui,sans-serif;color:var(--ink);background:#fff;overflow-x:clip}}
html[lang=en] [data-l=ko],html[lang=ko] [data-l=en]{{display:none!important}}
html[lang=ko]{{word-break:keep-all;overflow-wrap:anywhere}}
a{{color:var(--blue)}}
.w{{max-width:860px;margin:0 auto;padding:0 20px}}
header{{background:var(--navy);color:#fff}}
header .w{{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}}
.logo{{white-space:nowrap;font:700 22px "Inter Tight",sans-serif;color:#fff;text-decoration:none}}.logo span{{background:var(--red);font-size:12px;padding:3px 8px;border-radius:999px;margin-left:6px;vertical-align:middle}}
.lang{{display:flex;flex:none;white-space:nowrap;border:1px solid rgba(255,255,255,.4);border-radius:999px;overflow:hidden}}
.lang button{{font:600 14px Inter,"Noto Sans KR",sans-serif;min-height:44px;padding:0 14px;border:0;background:none;color:#fff;cursor:pointer}}
.lang button[aria-pressed=true]{{background:#fff;color:var(--navy)}}
.hero{{background:var(--navy);color:#fff;padding:32px 0 44px}}
.hero a{{color:#fff}}
.crumb{{font-size:14px;opacity:.85;margin-bottom:8px}}
h1{{font:700 clamp(28px,5vw,40px)/1.15 "Inter Tight","Noto Sans KR",sans-serif;margin:0 0 12px}}
h2{{font:700 24px/1.3 "Inter Tight","Noto Sans KR",sans-serif;margin:0 0 8px}}
h3{{font:700 19px/1.35 "Inter Tight","Noto Sans KR",sans-serif;margin:0 0 4px}}
:focus-visible{{outline:3px solid #ffb400;outline-offset:2px}}
section{{padding:40px 0;border-top:1px solid var(--line);scroll-margin-top:8px}}
section:first-of-type{{border-top:0}}
.lead{{color:var(--mute);margin:0 0 18px}}
.d{{border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin:0 0 14px;background:#fff}}
.d p{{margin:6px 0;color:var(--mute)}}
.d .when{{display:inline-block;font-size:13px;font-weight:700;border-radius:999px;padding:2px 10px;background:#eafaf1;color:var(--ok)}}
.d .when.soon{{background:#fff4e5;color:#a35a00}}
.d a.go{{display:inline-flex;align-items:center;min-height:44px;font-weight:600}}
.links{{font-size:15px}}
.chips{{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0;padding:0;list-style:none}}
.chips a{{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.45);text-decoration:none;font-weight:600;font-size:15px}}
.feature{{background:#eef2ff;border-radius:22px;padding:24px 22px;margin:0 0 18px}}
.feature .d{{background:#fff}}
ol.route{{margin:8px 0 18px;padding-left:22px}}ol.route li{{margin:8px 0}}
.grey{{background:var(--card)}}
ul{{margin:0;padding-left:20px}}li{{margin:6px 0}}
table{{width:100%;border-collapse:collapse;font-size:15px;margin:8px 0 18px}}
th,td{{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top}}
th{{font-size:13px;color:var(--mute);font-weight:600}}
td a{{display:inline-block;min-height:32px;line-height:32px}}
figure.ph{{margin:-18px -20px 14px;}}figure.ph img{{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:18px 18px 0 0;background:var(--card)}}
figure figcaption{{font-size:12px;color:var(--mute);padding:4px 20px 0}}figure figcaption a{{color:inherit}}
figure.hero-ph{{margin:22px 0 0}}figure.hero-ph img{{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:18px}}figure.hero-ph figcaption{{color:#c9d2f5;padding:6px 2px 0}}
.mk{{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:8px 0 22px;padding:0;list-style:none}}.mk li{{margin:0}}
.mk a{{display:block;text-decoration:none;color:var(--ink);font-weight:600;font-size:15px;line-height:1.3;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff;min-height:44px}}
.mk img{{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;background:var(--card)}}.mk span.n{{display:block;padding:8px 10px}}
.mk .noph{{display:flex;align-items:center;justify-content:center;aspect-ratio:3/2;background:var(--card);color:var(--mute);font-size:12px;font-weight:500;padding:0 8px;text-align:center}}
footer{{color:var(--mute);font-size:14px;padding:24px 0 44px;border-top:1px solid var(--line)}}
@media(max-width:400px){{.logo span{{display:none}}}}
</style>
<script>if(location.hostname==='routemark.kr'){{const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-PJ13E7H3RF';document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){{dataLayer.push(arguments);}};gtag('js',new Date());gtag('config','G-PJ13E7H3RF');}}</script>
</head>
<body>
<header><div class="w"><a class="logo" href="/">Routemark<span>Korea</span></a><div class="lang" role="group" aria-label="Language"><button type="button" data-set="en" aria-pressed="true">English</button><button type="button" data-set="ko" lang="ko" aria-pressed="false">한국어</button></div></div></header>
'''

def tail(titleEn, titleKo, footEn, footKo):
    return f'''<footer><div class="w">{BI(footEn, footKo)}<br>© 2027 Routemark Korea · <a href="mailto:info@routemark.kr">info@routemark.kr</a> · <a href="/guides/">{BI('Travel guides','여행 가이드')}</a> · <a href="/about/">{BI('About','소개')}</a> · <a href="/privacy/">{BI('Privacy','개인정보 처리방침')}</a></div></footer>
<script>
{{const H=document.documentElement;
function setLang(l){{H.lang=l;document.querySelectorAll('[data-set]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.set===l));document.title=l==='ko'?{titleKo!r}:{titleEn!r};}}
document.querySelectorAll('[data-set]').forEach(x=>x.addEventListener('click',()=>{{try{{localStorage.setItem('rm-lang',x.dataset.set);}}catch(e){{}}setLang(x.dataset.set);}}));
let l=new URLSearchParams(location.search).get('lang');if(l!=='ko'&&l!=='en'){{try{{l=localStorage.getItem('rm-lang');}}catch(e){{}}}}if(l!=='ko'&&l!=='en')l='en';setLang(l);}}
</script>
</body>
</html>
'''

def write(path, text):
    p = os.path.join(ROOT, path.strip('/'), 'index.html')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(text)
    print('wrote', p)

def questbox(en, ko):
    return (f'<section><h2>{BI("Coming: the Routemark city card","준비 중: 루트마크 도시 카드")}</h2>'
            f'{BI(en, ko, "p", "lead")}<p><a class="go" href="/quest/card.html">{BI("See the card","카드 보기")} →</a></p></section>')

# ---------------------------------------------------------------- Daegu
GLOCAL = 'https://www.kbmaeil.com/article/20260617500077'
ZONES = [
 ('downtown', 'Gyodong &amp; Dongseong-ro, downtown', '교동·동성로 (도심)',
  'Daegu’s old center, between Daegu Station and the Dongseong-ro shopping street. Everything here is walkable in one morning, and it is the easiest market area to reach from the KTX.',
  '대구역과 동성로 사이의 옛 도심이에요. 모두 걸어서 한나절이면 돌 수 있고, KTX로 오면 가장 가기 쉬운 시장 구역이에요.',
  [('Beongae Market','번개시장','Early morning','새벽 시장',
    'A market building right next to Daegu Station. It started in the 1970s when farmers came in on the dawn trains, and still trades mainly from about 3 a.m. to 11 a.m.: vegetables, fruit, fish and everyday goods.',
    '대구역 바로 옆의 상가건물형 시장이에요. 1970년대 새벽 열차를 타고 온 보따리상들이 모이며 생겼고, 지금도 주로 새벽 3시부터 오전 11시까지 채소, 과일, 생선, 잡화를 팔아요.','대구 번개시장'),
   ('Gyodong Market','교동시장','Heart of the area','구역의 중심',
    'Narrow alleys between Daegu Station and Dongseong-ro, formed by refugees after the Korean War. Follow the little goblin (dokkaebi) signs at the entrance into lanes of clothing and goods, with a food alley serving everything from old-style dishes to fusion food.',
    '대구역과 동성로 사이의 좁은 골목 시장으로, 6·25전쟁 뒤 피란민들이 모이며 생겼어요. 입구의 도깨비 안내물을 따라 들어가면 의류·잡화 골목과 토속 음식부터 퓨전 음식까지 파는 먹자골목이 이어져요.','대구 교동시장'),
   ('Dongseong-ro shopping street','동성로','Shopping','쇼핑',
    'Daegu’s main shopping street, a few minutes’ walk south of Gyodong Market. Many fashion, cosmetics and sports shops here are listed by the Korea Tourism Organization as tax refund shops: bring your passport.',
    '교동시장에서 남쪽으로 몇 분 걸으면 나오는 대구 대표 쇼핑 거리예요. 한국관광공사에 사후면세점으로 등록된 패션·화장품·스포츠 매장이 많으니 여권을 챙기세요.','동성로'),
   ('Yangnyeongsi Herbal Medicine Market','약령시 · 대구한약재도매시장','Since 1658','1658년부터',
    'Korea’s best-known herbal medicine market, opened in 1658. Herb dealers, herbal pharmacies and clinics line a 90 m street. The wholesale market building has herbs on the ground floor and the Yangnyeongsi Oriental Medicine Museum upstairs, with hands-on activities such as a herbal foot bath.',
    '1658년에 문을 연 전국에서 가장 유명한 약령시예요. 90여 m 골목 양쪽에 약업사, 한약방, 한의원이 늘어서 있어요. 한약재도매시장 건물 1층은 약재 도매시장, 2~3층은 족욕 등 체험이 있는 약령시 한의학 박물관이에요.','대구 한약재 도매시장'),
   ('Nammun Market','남문시장','Rice cakes','떡집',
    'A small old market about 350 m from Banwoldang Station, known for three rice cake shops that make tteok from early morning. The local favorite is kongtteok (bean rice cake).',
    '반월당역에서 약 350m 떨어진 작은 옛 시장이에요. 이른 새벽부터 떡을 빚는 떡집 세 곳으로 유명하고, 가장 인기는 콩떡이에요.','남문시장 대구'),
   ('Bangcheon Market','방천시장','By the river','신천변',
    'Started after 1945 by people returning from Japan and Manchuria, on the embankment of the Sincheon stream next to Suseonggyo Bridge. Vegetables, fruit, grains and household goods; the Kim Kwang-seok mural street runs alongside.',
    '1945년 광복 뒤 일본과 만주에서 돌아온 사람들이 수성교 옆 신천 둑을 따라 장사를 시작하며 생긴 시장이에요. 채소, 과일, 곡물, 잡화를 팔고, 옆으로 김광석 다시그리기길이 이어져요.','방천시장')],
  True),
 ('seomun', 'Seomun &amp; Dalseong Park', '서문시장·달성공원',
  'West of downtown, on Metro Line 3: Daegu’s biggest market, and one stop north a dawn street market by Dalseong Park.',
  '도심 서쪽, 도시철도 3호선 구간이에요. 대구 최대의 시장과, 한 정거장 북쪽 달성공원 앞 새벽 장터가 있어요.',
  [('Seomun Market &amp; Night Market','서문시장 · 서문야시장','Largest market','대구 최대 시장',
    'Daegu’s biggest traditional market, with thousands of stalls of fabric, kitchenware and street food. Food stalls open in the evening on night-market days: check the schedule before you go. Metro Line 3, Seomun Market Station.',
    '원단, 그릇, 길거리 음식 등 수천 개 점포가 모인 대구 최대의 전통시장이에요. 야시장 운영일에는 저녁에 먹거리 노점이 열리니 가기 전에 일정을 확인하세요. 도시철도 3호선 서문시장역.','대구 서문시장'),
   ('Dalseong Park Dawn Market','달성공원 새벽시장','Early morning','새벽 시장',
    'An informal street market that fills about 600 m of road from the Dalseong Park main gate toward Taepyeong-ro, with some 200 stalls of vegetables, fruit, side dishes, clothes and breakfast foods such as gukbap and kimbap. Stalls set up around 4–5 a.m. and pack up around 8:30 a.m. (about 10 a.m. on Sundays). It grew from roadside vegetable stalls around 2000, and its size changes with district rules. Metro Line 3, Dalseong Park Station.',
    '달성공원 정문에서 태평로 쪽으로 약 600m 길에 200여 개 노점이 서는 거리 장터예요. 채소, 과일, 반찬, 옷과 국밥·김밥 같은 아침 먹거리를 팔아요. 새벽 4~5시쯤 열고 오전 8시 30분쯤(일요일은 10시쯤) 정리해요. 2000년 전후 길가 채소 노점에서 시작됐고, 구청 단속에 따라 규모가 달라져요. 도시철도 3호선 달성공원역.','달성공원 새벽시장',
    f'<p style="font-size:13px"><a href="https://www.imaeil.com/page/view/2026080310440692111" target="_blank" rel="noopener">{BI("Maeil Shinmun, Aug 2026 (Korean)","매일신문 2026.8")}&nbsp;↗</a></p>')],
  False),
 ('chilseong', 'Chilseong &amp; the Sincheon riverside', '칠성시장·신천변',
  'North of downtown, one stop from Daegu Station on Metro Line 1.',
  '도심 북쪽, 대구역에서 도시철도 1호선으로 한 정거장이에요.',
  [('Chilseong Market &amp; Byeolbyeol Sangsang Night Market','칠성시장 · 별별상상 칠성야시장','Night market','야시장',
    'With Seomun, one of Daegu’s two largest markets: a cluster of markets for produce, fish, flowers, furniture and ritual goods, with famous pork, chicken and puffed-rice alleys. The night market on the Sincheon riverbank (opened 2019) has about 60 kinds of food, 400 seats and a flea market Friday to Sunday. Metro Line 1, Chilseong Market Station.',
    '서문시장과 함께 대구 최대 규모의 시장으로, 청과·수산·꽃·가구·제수품 시장이 모인 종합시장이에요. 돼지 골목, 닭 골목, 튀밥 골목이 유명해요. 2019년 신천둔치에 문을 연 야시장에는 먹거리 60여 종과 400석 쉼터가 있고, 금~일요일엔 프리마켓도 열려요. 도시철도 1호선 칠성시장역.','칠성시장 대구')],
  False),
 ('east', 'Dongdaegu Station &amp; the east', '동대구역·동구',
  'Good for a stop on the way in or out by KTX, or on the road to Palgongsan.',
  'KTX를 타고 오가는 길이나 팔공산 가는 길에 들르기 좋아요.',
  [('Pyeonghwa Market (chicken gizzard alley)','평화시장 닭똥집골목','Near Dongdaegu Station','동대구역 근처',
    'A small neighborhood market from the 1970s, about 80 shops, now famous for its alley of chicken gizzard (dak-ttongjip) restaurants. A popular first stop after arriving at Dongdaegu Station.',
    '1970년대에 생긴 80여 개 점포의 작은 동네 시장인데, 닭똥집 골목으로 유명해졌어요. 동대구역에 내려 한 번쯤 들르는 곳이에요.','대구 평화시장 닭똥집골목'),
   ('Bullo Market','불로전통시장','5-day market','오일장',
    'On the road past Daegu Airport toward Palgongsan, trading since the 1930s. Shops are open daily, and a big five-day market fills the street on dates ending in 5 or 0.',
    '대구공항을 지나 팔공산으로 가는 길목에 1930년대부터 이어진 시장이에요. 상설 점포가 있고, 날짜 끝자리가 5나 0인 날엔 오일장이 크게 열려요.','불로전통시장')],
  False),
 ('south', 'Apsan &amp; the south', '앞산·남구',
  'Below Apsan mountain, on Metro Line 1 south of downtown.',
  '도심 남쪽 도시철도 1호선 구간, 앞산 아래예요.',
  [('Gwanmun Market','관문시장','Vintage clothes','구제 골목',
    'One of Daegu’s big three markets, right by Seobu Bus Terminal Station on Metro Line 1. Fully roofed, so it works in rain or snow; known locally for its vintage clothing alley, plus side dishes and produce from nearby Goryeong and Waegwan.',
    '대구 3대 전통시장 중 하나로 도시철도 1호선 서부정류장역 바로 옆이에요. 시장 전체에 지붕이 있어 날씨와 상관없이 다닐 수 있고, 구제 골목과 고령·왜관에서 온 채소, 반찬이 유명해요.','관문시장'),
   ('Anjirang Market (gopchang alley)','안지랑 곱창골목','Evenings','저녁',
    'On the road up to Apsan’s Anjirang valley. Since the late 1970s it has filled with grilled marinated gopchang (beef or pork intestine) restaurants, now a lively spot for young people in the evening.',
    '안지랑오거리에서 앞산 안지랑골로 가는 길에 있어요. 1970년대 말부터 양념 곱창집이 들어서 지금은 저녁에 젊은 사람들로 붐비는 거리가 됐어요.','안지랑곱창골목'),
   ('Bongdeok Market','봉덕시장','History','역사',
    'Grew up during the Korean War around goods from nearby US bases: C-rations, blankets, sewing machines. Once one of Daegu’s four biggest markets, it was roofed and modernised in 2004.',
    '6·25전쟁 때 근처 미군부대에서 나온 물건(씨레이션, 담요, 재봉틀 등)을 팔며 생긴 시장이에요. 한때 대구 4대 시장이었고 2004년 아케이드를 설치했어요.','대구 봉덕시장')],
  False),
 ('dalseong', 'Dalseong, south of the city', '달성군 (도시 남쪽)',
  'A half-day trip south of central Daegu.',
  '대구 도심에서 남쪽으로 반나절 나들이 코스예요.',
  [('Hyeonpung Baengnyeon Dokkaebi Market','현풍백년도깨비시장','5-day market','오일장',
    'Open since March 1918. A traditional market, a five-day market on dates ending in 5 or 0, and a youth mall of young shop owners, selling local farm produce and crafts.',
    '1918년 3월 문을 연 시장이에요. 전통시장, 끝자리 5·0일에 열리는 오일장, 청년몰이 함께 있고 지역 농산물과 토산품을 팔아요.','현풍백년도깨비시장')],
  False),
]
# All KTO-listed markets, by district (TourAPI areaBasedList2, contentTypeId 38, checked 2027-01-02)
ALL = [
 ('Jung-gu','중구',[('Gyodong Market','교동시장'),('Beongae Market','번개시장'),('Seomun Market','서문시장'),('Herbal Medicine Wholesale Market (Yangnyeongsi)','대구 한약재 도매시장'),('Nammun Market','남문시장'),('Bangcheon Market','방천시장')]),
 ('Buk-gu','북구',[('Chilseong Market','칠성시장'),('Dongdaegu Market','동대구시장'),('Sangyeok Market','산격종합시장'),('Chimsan Alley Market','침산골목시장'),('Paldal New Market','팔달신시장'),('Chilgok Market','대구칠곡시장'),('Gwaneum Market','관음시장'),('Daegu Agricultural &amp; Fisheries Wholesale Market','대구농수산물도매시장')]),
 ('Dong-gu','동구',[('Pyeonghwa Market','평화시장'),('Bullo Market','불로전통시장'),('Dong-gu Market','동구시장'),('Hyomok Market','효목시장'),('Bangchon Market','방촌시장'),('Banyawol Market','반야월종합시장')]),
 ('Nam-gu','남구',[('Gwanmun Market','관문시장'),('Anjirang Market','안지랑시장'),('Bongdeok Market','봉덕시장'),('Daemyeong Market','대명시장'),('Seongdang Market','성당시장'),('Yeongseon Market','영선시장')]),
 ('Seo-gu','서구',[('Saegil Market','새길시장'),('Daepyeongni Market','대평리시장'),('Wondae New Market','원대신시장')]),
 ('Suseong-gu','수성구',[('Suseong Market','수성시장'),('Hwanggeum Market','황금시장'),('Sang-dong Market','상동시장'),('Cheonggu Market','청구시장'),('Jisan Mongnyeon Market','지산목련시장'),('Sinmae Market','신매시장')]),
 ('Dalseo-gu','달서구',[('Seodaegu Market','서대구시장'),('Seonam New Market','서남신시장'),('Dalseo Market','달서시장'),('Songhyeon Market','송현시장'),('Waryong Market','와룡시장'),('Daegok Market','대곡시장'),('Daedong Market','대동종합시장'),('Wolbae Market','월배시장')]),
 ('Dalseong-gun','달성군',[('Hyeonpung Baengnyeon Dokkaebi Market','현풍백년도깨비시장'),('Hwawon Market','화원시장')]),
]

def daegu():
    chips = ''.join(f'<li><a href="#{z[0]}">{BI(z[1], z[2])}</a></li>' for z in ZONES) + f'<li><a href="#all">{BI("All markets by district","구·군별 전체 목록")}</a></li>'
    secs = []
    for zid, nE, nK, iE, iK, cards, feat in ZONES:
        body = ''.join(card(c) for c in cards)
        if feat:
            route = ('<h3>' + BI('A morning walk, in order','걷는 순서 (오전 코스)') + '</h3><ol class="route">' + ''.join(
                f'<li>{BI(a,b)}</li>' for a, b in [
                 ('Daegu Station → Beongae Market (best before 11 a.m.)','대구역 → 번개시장 (오전 11시 전 추천)'),
                 ('Gyodong Market alleys and food alley','교동시장 골목과 먹자골목'),
                 ('Dongseong-ro shopping street (tax refund shops)','동성로 쇼핑 거리 (사후면세점)'),
                 ('Yangnyeongsi herbal market and museum','약령시 한약재 시장과 한의학 박물관'),
                 ('Nammun Market rice cakes, near Banwoldang Station','반월당역 근처 남문시장 떡집'),
                 ('Optional: Bangcheon Market and the Kim Kwang-seok mural street','더 걷고 싶다면: 방천시장과 김광석 다시그리기길')]) + '</ol>')
            note = BI(f'In 2026 the national government chose the Gyodong area as a “global local commercial district”, a two-year program to make it easier for international visitors to shop and eat there (<a href="{GLOCAL}" target="_blank" rel="noopener">Kyongbuk Maeil, June 17, 2026</a>). Services may change as the program rolls out.',
                      f'2026년 중소벤처기업부가 교동 일대를 ‘글로컬 상권’으로 선정했어요. 외국인 방문객이 쇼핑하고 먹기 편하도록 2년간 지원하는 사업이에요 (<a href="{GLOCAL}" target="_blank" rel="noopener">경북매일, 2026.6.17</a>). 사업이 진행되면서 서비스가 바뀔 수 있어요.', 'p', 'lead')
            secs.append(f'<section id="{zid}"><div class="feature"><h2>{BI(nE,nK)}</h2>{BI(iE,iK,"p","lead")}{note}{route}{body}</div></section>')
        else:
            secs.append(f'<section id="{zid}"><h2>{BI(nE,nK)}</h2>{BI(iE,iK,"p","lead")}{body}</section>')
    total = sum(len(m) for _, _, m in ALL)
    def tile(en, k):
        img = (f'<img src="{ALL_PH[k].replace("_image2_1", "_image3_1")}" alt="{e(en)}" width="300" height="200" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=this.src.replace(&#39;_image3_1&#39;,&#39;_image2_1&#39;)">' if k in ALL_PH
               else f'<span class="noph">{BI("No official photo","공식 사진 없음")}</span>')
        return (f'<li><a href="https://map.naver.com/p/search/{quote(k if "대구" in k else "대구 "+k)}" target="_blank" rel="noopener">'
                f'{img}<span class="n">{BI(e(en), e(k))}</span></a></li>')
    rows = ''.join(f'<h3>{BI(dE,dK)}</h3><ul class="mk">' + ''.join(tile(en, k) for en, k in ms) + '</ul>' for dE, dK, ms in ALL)
    secs.append(f'''<section id="all" class="grey"><div><h2>{BI(f"All {total} markets by district", f"구·군별 전체 {total}곳")}</h2>
{BI("Traditional markets listed by the Korea Tourism Organization, grouped by district, with their official photos. Tap a market to open it on Naver Map. The city has more small markets and shopping streets than this list.","한국관광공사에 등록된 대구 전통시장을 구·군별로 공식 사진과 함께 묶었어요. 시장을 누르면 네이버 지도가 열려요. 대구에는 이 목록 말고도 작은 시장과 상점가가 더 있어요.","p","lead")}
{rows}<p style="font-size:13px;color:var(--mute)">{BI("Photos: Korea Tourism Organization, KOGL Type 1.","사진: 한국관광공사, 공공누리 제1유형.")}</p></div></section>''')
    secs.append(f'''<section><h2>{BI("Tips for market visits","시장 갈 때 팁")}</h2><ul>
<li>{BI("Five-day markets (Bullo, Hyeonpung) are busiest on their market days; shops in the market buildings open daily.","오일장(불로, 현풍)은 장날에 가장 붐비고, 상설 점포는 매일 열어요.")}</li>
<li>{BI("Many small stalls prefer cash or Korean bank transfer. Carry some won in small notes.","작은 노점은 현금이나 계좌이체를 선호하는 곳이 많아요. 소액 현금을 챙기세요.")}</li>
<li>{BI("Opening days and night-market schedules change by season. Check before you go, or call the 1330 travel hotline (English, 24 hours).","운영일과 야시장 일정은 계절마다 바뀌어요. 가기 전에 확인하거나 1330 관광 안내 전화(24시간)를 이용하세요.")}</li>
</ul><p><a href="/daegu/">{BI("Daegu travel guide","대구 여행 가이드")} →</a> · <a href="/festivals/">{BI("2027 festival calendar","2027 축제 달력")} →</a></p></section>''')
    secs.append(questbox('We are preparing a collectible city card for visitors who explore a town’s markets and streets in person. It is not running in Daegu yet.','직접 시장과 골목을 둘러본 여행자에게 드리는 도시 카드를 준비하고 있어요. 대구에서는 아직 운영하지 않아요.'))
    tE, tK = 'Daegu traditional markets by area: Gyodong, Dongseong-ro, Seomun, Chilseong · Routemark Korea', '대구 전통시장 구역별 안내: 교동·동성로·서문·칠성 · 루트마크 코리아'
    desc = 'Daegu’s traditional markets grouped by area: the Gyodong and Dongseong-ro downtown walk, Seomun, Dalseong Park dawn market, Chilseong night market, Pyeonghwa, Gwanmun and all 45 KTO-listed markets by district.'
    out = HEAD.format(title=tE, desc=e(desc), ogt='Daegu traditional markets, area by area', path='/daegu/markets/', og='/og/daegu-markets.jpg', ld=ld('/daegu/markets/', [('Daegu','/daegu/'),('Markets','/daegu/markets/')], tE, desc))
    out += f'''<div class="hero"><div class="w">
<div class="crumb"><a href="/">{BI("Korea","한국")}</a> › <a href="/daegu/">{BI("Daegu","대구")}</a> › {BI("Markets","전통시장")}</div>
{BI("Daegu’s traditional markets, area by area","대구 전통시장, 구역별로 보기","h1")}
{BI("Daegu is a market city. Start downtown with Gyodong Market and the Dongseong-ro shopping street, all walkable from Daegu Station, then pick the area that fits your day: Seomun for size, Dalseong Park at dawn, Chilseong for the night market, Apsan for gopchang, or a five-day market out of town.","대구는 시장의 도시예요. 대구역에서 걸어갈 수 있는 교동시장과 동성로에서 시작해, 하루 일정에 맞는 구역을 고르세요. 큰 시장은 서문, 새벽 장터는 달성공원, 야시장은 칠성, 곱창은 앞산, 오일장은 도시 밖으로.","p")}
<ul class="chips">{chips}</ul>
</div></div>
<main class="w">
{''.join(secs)}
</main>
'''
    out += tail(tE, tK, f'Checked {CHECKED_EN}. Market descriptions: Korea Tourism Organization (TourAPI). Routemark is independent and not affiliated with the markets, the City of Daegu or any market organization.',
                f'{CHECKED_KO} 확인. 시장 설명 출처: 한국관광공사(TourAPI). 루트마크는 독립 사이트이며 각 시장, 대구시, 시장 관련 기관과 관계가 없어요.')
    write('/daegu/markets/', out)

# ---------------------------------------------------------------- Gokseong
GS_SRC = 'https://m.go.seoul.co.kr/news/2026/09/29/20260929017002'
GS_ZONES = [
 ('station', 'Around Gokseong Station (walkable)', '곡성역 주변 (걸어서)',
  'The KTX station, the market and the train village are all within a short walk of each other.',
  'KTX역, 시장, 기차마을이 모두 걸어서 가까워요.',
  [('Gokseong Train Village Traditional Market','곡성기차마을전통시장','5-day market','오일장',
    'Opened in 1956 and moved into a new market building in 2009. The five-day market is held on dates ending in 3 or 8. Look for grains, bamboo crafts, chestnuts, bowls, native honey and Dolsil hemp cloth from Seokgok.',
    '1956년에 문을 열고 2009년 새 시장 건물로 옮긴 시장이에요. 날짜 끝자리가 3이나 8인 날에 오일장이 서요. 곡물, 죽공예품, 밤, 그릇, 토종꿀, 석곡 돌실마포를 팔아요.','곡성기차마을전통시장'),
   ('Gichadang Ttukbang Market','곡성 기차당 뚝방마켓','Local makers','주민 장터',
    'A riverside market run by residents, with handmade goods and produce grown in Gokseong. It opens on set days only, so check before you go.',
    '주민들이 직접 여는 강변 장터로, 손으로 만든 물건과 곡성에서 키운 농산물을 팔아요. 정해진 날에만 열리니 가기 전에 확인하세요.','곡성 기차당 뚝방마켓'),
   ('Seomjingang Train Village','섬진강기차마을','Steam train','증기기관차',
    'The old Gokseong Station area, with a steam train ride along the Seomjingang River and a large rose park. Runs per day are limited, so arrive early on weekends.',
    '옛 곡성역 일대로, 섬진강을 따라 달리는 증기기관차와 큰 장미공원이 있어요. 하루 운행 횟수가 정해져 있으니 주말엔 일찍 가세요.','섬진강기차마을'),
   ('Seomjingang Fairytale Garden','섬진강 동화정원','Open in season','계절 개방',
    'A new themed garden by the river, already open in season, with flower fields and weekend concerts in autumn.',
    '섬진강 옆 새 테마 정원이에요. 계절마다 개방하고 가을엔 꽃밭과 주말 음악회가 열려요.','섬진강 동화정원')]),
 ('river', 'Along the Seomjingang', '섬진강 따라',
  'Outdoor activities on the old rail line and the river.',
  '옛 철길과 강에서 즐기는 야외 활동이에요.',
  [('Seomjingang Rail Bike','섬진강 레일바이크','','','Pedal rail bikes on the old line by the river.','강변 옛 철길을 달리는 레일바이크.','섬진강 레일바이크'),
   ('Gajeong Station area','가정역','','','Riverside stop of the steam train, with a suspension bridge and cycling path.','증기기관차 종점. 출렁다리와 자전거길이 있어요.','곡성 가정역'),
   ('Paragliding at the Train Village','곡성기차마을 패러글라이딩','','','Paragliding flights near the train village, listed by the Korea Tourism Organization. Flights depend on the weather; book ahead.','한국관광공사에 등록된 기차마을 근처 패러글라이딩이에요. 날씨에 따라 비행 여부가 정해지니 미리 예약하세요.','곡성기차마을 패러글라이딩')]),
 ('quiet', 'Quiet Gokseong', '조용한 곡성',
  'Forests, temples and tree-lined roads a short drive from town.',
  '읍내에서 차로 가까운 숲, 절, 가로수길이에요.',
  [('Dorimsa Temple','도림사','','','A temple in a rocky valley on Dongaksan, beautiful in autumn.','동악산 계곡의 절. 가을 단풍이 좋아요.','곡성 도림사'),
   ('Gokseong Metasequoia Road','곡성 메타세쿼이아길','','','A road lined with tall metasequoia trees in Gokseong-eup.','곡성읍의 키 큰 메타세쿼이아 가로수길.','곡성 메타세쿼이아길'),
   ('National Gokseong Healing Forest','국립곡성치유의숲','','','A national forest with walking trails and forest healing programs.','숲길과 산림치유 프로그램이 있는 국립 치유의 숲.','국립곡성치유의숲')]),
]
GS_SOON = [('Seomjingang Fairytale Garden (full opening)','섬진강 동화정원 (전체 완공)','A 10-hectare garden on the garden belt around the train village and rose park, a ₩25.7 billion project due in 2027.','기차마을·장미정원과 이어지는 약 10만㎡ 정원. 257억 원 사업으로 2027년 완공 예정이에요.','2027','2027년'),
           ('Eco forest tourism garden','생태형 산림관광정원','A forest garden with a “Supertree” observation tower, a ₩33.3 billion project.','“슈퍼트리” 전망대가 들어서는 숲 정원. 333억 원 규모 사업이에요.','By 2028','2028년까지')]

def gokseong():
    chips = ''.join(f'<li><a href="#{z[0]}">{BI(z[1], z[2])}</a></li>' for z in GS_ZONES) + f'<li><a href="#soon">{BI("Coming soon &amp; proposed","새로 생기는 곳·추진 사업")}</a></li>'
    secs = []
    for i, (zid, nE, nK, iE, iK, cards) in enumerate(GS_ZONES):
        body = ''.join(card(c) for c in cards)
        if i == 0:
            route = ('<h3>' + BI('A day trip by KTX, in order','KTX 당일 코스 (순서대로)') + '</h3><ol class="route">' + ''.join(
                f'<li>{BI(a,b)}</li>' for a, b in [
                 ('KTX from Yongsan to Gokseong (about 2 hours)','용산역 → 곡성역 KTX (약 2시간)'),
                 ('Train Village Traditional Market (best on dates ending in 3 or 8)','곡성기차마을전통시장 (끝자리 3·8일 장날 추천)'),
                 ('Seomjingang Train Village: steam train and rose park','섬진강기차마을: 증기기관차와 장미공원'),
                 ('Seomjingang Fairytale Garden','섬진강 동화정원'),
                 ('Rail bike or Gajeong Station by the river','레일바이크 또는 강변 가정역'),
                 ('Back to Gokseong Station for the KTX','곡성역에서 KTX로 귀가')]) + '</ol>')
            secs.append(f'<section id="{zid}"><div class="feature"><h2>{BI(nE,nK)}</h2>{BI(iE,iK,"p","lead")}{route}{body}</div></section>')
        else:
            secs.append(f'<section id="{zid}"><h2>{BI(nE,nK)}</h2>{BI(iE,iK,"p","lead")}{body}</section>')
    soon = ''.join(f'<div class="d"><span class="when soon">{BI(yE,yK)}</span><h3>{BI(e(a),e(ak))}</h3>{BI(d,dk,"p")}<a class="go" href="{GS_SRC}" target="_blank" rel="noopener">{BI("Source (Korean news)","출처 (기사)")}&nbsp;↗</a></div>' for a, ak, d, dk, yE, yK in GS_SOON)
    prop = (f'<h3 style="margin-top:26px">{BI("What Gokseong is asking for","곡성이 정부에 요청하고 있는 사업")}</h3>'
            f'<div class="d"><span class="when soon">{BI("Proposed · not approved yet","추진 중 · 아직 승인 전")}</span>'
            f'<h3>{BI("Seomjingang water leisure complex and boat racing course","섬진강 수상레저 관광단지와 경정장")}</h3>'
            + BI('Since 2022 Gokseong has asked the national government for a permit to run boat races (kyeongjeong) at a planned water leisure complex by the Seomjingang, with a rafting park, resort and water park, to be built with private investment. The culture ministry was hesitant in 2023. In October 2026 the South Jeolla–Gwangju mayor and the county asked the culture minister again, and the minister was reported as saying he would review it quickly. If it goes ahead, it would turn the train-village day trip into an overnight stay.',
                 '곡성군은 2022년부터 섬진강변에 래프팅 파크, 리조트, 워터파크를 갖춘 수상레저 관광단지를 민간 투자로 만들고, 그 안에서 경정을 열 수 있게 허가해 달라고 정부에 요청하고 있어요. 2023년엔 문화체육관광부가 난색을 보였고, 2026년 10월 전남광주통합특별시장과 곡성군이 장관에게 다시 건의했어요. 장관은 서둘러 검토하겠다고 답한 것으로 보도됐어요. 성사되면 기차마을 당일 여행이 하룻밤 머무는 여행으로 바뀌어요.', 'p')
            + f'<a class="go" href="https://www.ytn.co.kr/_ln/0115_202309280633240756" target="_blank" rel="noopener">{BI("YTN, Sep 2023 (Korean)","YTN 2023.9")}&nbsp;↗</a> · '
            f'<a class="go" href="https://www.naewoeilbo.com/news/articleView.html?idxno=2434017" target="_blank" rel="noopener">{BI("Naewoe Ilbo, Oct 2026 (Korean)","내외일보 2026.10")}&nbsp;↗</a></div>')
    secs.append(f'<section id="soon" class="grey"><div><h2>{BI("Coming soon in Gokseong","곡성에 새로 생기는 곳")}</h2>{BI("Funded leisure and culture projects. Dates are the county’s plan and may change.","예산이 잡힌 레저·문화시설 사업이에요. 시기는 군의 계획이라 바뀔 수 있어요.","p","lead")}{soon}{prop}</div></section>')
    secs.append(f'''<section><h2>{BI("Festivals and getting there","축제와 가는 길")}</h2><ul>
<li>{BI("The Gokseong World Rose Festival is usually in late May, next to the train village. 2027 dates are not announced yet.","곡성세계장미축제는 보통 5월 말 기차마을 옆에서 열려요. 2027년 날짜는 아직 발표되지 않았어요.")}</li>
<li>{BI("KTX trains that stop at Gokseong take about 2 hours from Yongsan Station in Seoul. The train village is a short walk from the station.","곡성에 서는 KTX로 서울 용산역에서 약 2시간이에요. 기차마을은 역에서 걸어서 가까워요.")}</li>
<li>{BI("Local food to try: sundae gukbap near the station and freshwater fish stew (maeuntang) from the Seomjingang.","먹어 볼 음식: 역 근처 순대국밥, 섬진강 민물 매운탕.")}</li>
</ul><p><a href="/south-jeolla/gokseong/">{BI("Gokseong town guide: restaurants, stays and photos","곡성 동네 가이드: 식당·숙소·사진")} →</a> · <a href="/festivals/">{BI("2027 festival calendar","2027 축제 달력")} →</a></p></section>''')
    secs.append(questbox('We are preparing a collectible city card for visitors who travel a town’s route in person. It is not running in Gokseong yet.','직접 그 도시의 코스를 여행한 사람에게 드리는 도시 카드를 준비하고 있어요. 곡성에서는 아직 운영하지 않아요.'))
    tE, tK = 'Gokseong: steam train, roses and the Seomjingang, a KTX day trip · Routemark Korea', '곡성: 증기기관차·장미·섬진강 KTX 당일 여행 · 루트마크 코리아'
    desc = 'Gokseong by area: the walkable station zone with the five-day market and Seomjingang Train Village, river activities, quiet forests and temples, new leisure and culture projects coming in 2027–2028, and the proposed boat racing and water leisure complex.'
    out = HEAD.format(title=tE, desc=e(desc), ogt='Gokseong: steam train, roses and the Seomjingang', path='/gokseong/', og='/og/gokseong.jpg', ld=ld('/gokseong/', [('South Jeolla','/south-jeolla/'),('Gokseong','/gokseong/')], tE, desc, place='Gokseong County'))
    out += f'''<div class="hero"><div class="w">
<div class="crumb"><a href="/">{BI("Korea","한국")}</a> › <a href="/south-jeolla/">{BI("South Jeolla","전남")}</a> › {BI("Gokseong","곡성")}</div>
{BI("Gokseong: steam trains, roses and the Seomjingang","곡성: 증기기관차, 장미, 섬진강","h1")}
{BI("A quiet county on the Seomjingang River, about 2 hours from Seoul by KTX. The station, a five-day market and the steam-train village are all within walking distance, and new gardens and leisure facilities are on the way.","섬진강이 흐르는 조용한 군으로, 서울에서 KTX로 약 2시간이에요. 역, 오일장, 증기기관차 마을이 모두 걸어서 가깝고, 새 정원과 레저 시설도 생기고 있어요.","p")}
<ul class="chips">{chips}</ul>
{photo(HERO_GS, "Seomjingang Rose Park in Gokseong", "hero-ph")}
</div></div>
<main class="w">
{''.join(secs)}
</main>
'''
    out += tail(tE, tK, f'Checked {CHECKED_EN}. Place descriptions: Korea Tourism Organization (TourAPI) and the sources linked. Routemark is independent and not affiliated with Gokseong County.',
                f'{CHECKED_KO} 확인. 장소 설명 출처: 한국관광공사(TourAPI)와 링크한 자료. 루트마크는 독립 사이트이며 곡성군과 관계가 없어요.')
    write('/gokseong/', out)

# ---------------------------------------------------------------- About
def about():
    def blk(hE, hK, items):
        lis = ''.join(f'<li>{BI(a, b)}</li>' for a, b in items)
        return f'<section><h2>{BI(hE, hK)}</h2><ul>{lis}</ul></section>'
    secs = [
     blk('What Routemark is', '루트마크는 어떤 곳인가요', [
      ('An independent travel map of Korea’s 18 regions, written in English for visitors from overseas and readable in Korean with one tap.',
       '해외 여행자를 위해 영어로 만든 한국 18개 지역 여행 지도예요. 버튼 하나로 한국어로도 볼 수 있어요.'),
      ('Each region opens town by town: what to see, what to eat, where to stay, how to get there by KTX or bus, and the official links for help.',
       '지역마다 동네 단위로 볼거리, 먹거리, 숙소 지역, KTX·버스로 가는 길, 공식 안내 링크를 정리해요.'),
      ('Feature pages go deeper on places that are easy to miss, such as Daegu’s traditional markets and Gokseong on the Seomjingang.',
       '대구 전통시장, 섬진강 곡성처럼 여행자가 놓치기 쉬운 곳은 따로 깊이 있는 페이지로 소개해요.')]),
     blk('How we check information', '정보는 이렇게 확인해요', [
      ('Facts come from official sources: the Korea Tourism Organization (TourAPI), city and county websites, and national news. Each page says when it was last checked.',
       '한국관광공사(TourAPI), 시·군 누리집, 주요 언론 같은 공식 자료를 바탕으로 해요. 페이지마다 마지막 확인 날짜를 적어요.'),
      ('New projects are shown as “coming” only when they are approved or funded. Proposals are labelled “Proposed · not approved yet” with a source.',
       '새 사업은 승인되거나 예산이 잡힌 것만 “새로 생기는 곳”으로 보여 줘요. 추진 중인 사업은 “아직 승인 전”이라고 출처와 함께 표시해요.'),
      ('Photos carry their source and licence, mostly Korea Tourism Organization images under KOGL Type 1.',
       '사진에는 출처와 이용 조건을 함께 적어요. 대부분 공공누리 제1유형 한국관광공사 사진이에요.'),
      ('Prices and timetables change. We give a price only when an official source shows it, and link to that source.',
       '요금과 시간표는 바뀌어요. 공식 자료에 나온 가격만 적고, 그 자료를 링크해요.')]),
     blk('Independence and money', '독립성과 수익', [
      ('Being on Routemark is free for every region, and corrections are always free.',
       '모든 지역은 무료로 소개되고, 잘못된 정보를 고치는 것도 늘 무료예요.'),
      ('Paid placements are marked “Advertisement” and never change what we write about a place.',
       '유료 광고에는 “광고” 표시를 하고, 광고가 장소 설명 내용을 바꾸지 않아요.'),
      ('Some booking links are affiliate links: we may earn a commission at no extra cost to you. Bookings are made on the partner’s site.',
       '일부 예약 링크는 제휴 링크예요. 추가 비용 없이 루트마크에 수수료가 지급될 수 있고, 예약은 제휴사 사이트에서 이뤄져요.'),
      ('Routemark is not run by, or affiliated with, any city, county or government body.',
       '루트마크는 어떤 지자체나 정부 기관이 운영하거나 제휴한 사이트가 아니에요.')]),
    ]
    secs.append('<section class="grey"><div><h2>' + BI("For cities, counties and tourism offices","지자체·관광 기관 담당자께") + '</h2>'
        + BI("We work with local governments that want more overseas visitors: an English region page built from your official sources, English Shorts about your flagship places, and a visitor mission with a collectible city card, confirmed at your tourist information center.",
             "해외 관광객을 늘리고 싶은 지자체와 함께 일해요. 공식 자료로 만든 영어 지역 페이지, 대표 명소를 소개하는 영어 쇼츠, 관광안내소에서 확인하고 도시 카드를 드리는 방문 미션을 준비해 드려요.","p","lead")
        + '<p><a class="go" href="/advertise/">' + BI("Partner and ad options","협력·광고 안내") + ' →</a> · <a class="go" href="/gokseong/">' + BI("Example: Gokseong","예시: 곡성")
        + ' →</a> · <a class="go" href="/daegu/markets/">' + BI("Example: Daegu markets","예시: 대구 전통시장") + ' →</a></p></div></section>')
    secs.append('<section><h2>' + BI("Contact and corrections","문의와 정정 요청") + '</h2>'
        + BI("Found something out of date, or want to work with us? Email us and we will reply in English or Korean.","바뀐 정보를 발견했거나 함께 일하고 싶으시면 메일 주세요. 한국어나 영어로 답장드려요.","p")
        + '<p><a class="go" href="mailto:info@routemark.kr">info@routemark.kr</a> · <a class="go" href="https://www.youtube.com/@Routemarkk" target="_blank" rel="noopener">YouTube&nbsp;↗</a> · '
        + '<a class="go" href="https://www.instagram.com/routemarkk" target="_blank" rel="noopener">Instagram&nbsp;↗</a></p></section>')
    tE, tK = 'About Routemark Korea: an independent English travel map of Korea', '루트마크 코리아 소개: 해외 여행자를 위한 한국 여행 지도'
    desc = 'Routemark Korea is an independent travel map of Korea’s 18 regions for overseas visitors, in English and Korean: how we check information, how the site is funded, and how cities and counties can work with us.'
    org = {'@context': 'https://schema.org', '@type': 'Organization', 'name': 'Routemark Korea', 'url': 'https://routemark.kr/',
           'logo': 'https://routemark.kr/og.png', 'email': 'info@routemark.kr',
           'sameAs': ['https://www.youtube.com/@Routemarkk', 'https://www.instagram.com/routemarkk']}
    ldo = '\n<script type="application/ld+json">' + json.dumps(org, ensure_ascii=False) + '</script>'
    out = HEAD.format(title=tE, desc=e(desc), ogt='About Routemark Korea', path='/about/', og='/og.png', ld=ldo)
    out += ('<div class="hero"><div class="w">\n<div class="crumb"><a href="/">' + BI("Korea","한국") + '</a> › ' + BI("About","소개") + '</div>\n'
        + BI("A travel map of Korea, town by town","한국을 동네 단위로 보는 여행 지도","h1") + '\n'
        + BI("Routemark helps travelers from overseas plan trips beyond Seoul, with checked facts, clear directions and links to official help.","루트마크는 해외 여행자가 서울 밖까지 여행을 계획할 수 있도록, 확인된 정보와 쉬운 길 안내, 공식 안내 링크를 모아 둔 사이트예요.","p")
        + '\n</div></div>\n<main class="w">\n' + ''.join(secs) + '\n</main>\n')
    out += tail(tE, tK, f'Checked {CHECKED_EN}.', f'{CHECKED_KO} 확인.')
    write('/about/', out)

daegu()
gokseong()
about()
