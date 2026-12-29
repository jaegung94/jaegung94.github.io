---
layout: default
title: 소개
permalink: /about/
---

<section class="about" aria-labelledby="about-title">
  <div class="about-intro">
    <div>
      <h1 id="about-title">안녕하세요,<br>jaegung94입니다.</h1>
      <p>저는 직접 구축하고 테스트하는 것들을 좋아하며 새로운 기술과 기기를 써보는 것이 재미있는 사람입니다.</p>
      <a class="about-mail" href="mailto:jaegung94@gmail.com">jaegung94@gmail.com</a>
    </div>
    <a class="about-desk" href="/desk/" aria-label="내 책상 보기">
      <svg viewBox="0 0 256 146" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M7 119h242m-229 0v7h216v-7m-207 7v11m198-11v11"/>
        <path d="M20 118v-3q0-4 4-4h24q4 0 4 4v3M34 111 19 64l31-39 7 5-31 36 15 45" fill="white"/>
        <circle cx="22" cy="65" r="5" fill="white"/><circle cx="22" cy="65" r="1"/>
        <path d="m49 29 9-12 11 8-8 11" fill="white"/>
        <path d="M45 46Q44 33 54 28t22 11l6 14Z" fill="#edf2f7"/>
        <path d="m57 49 1 4a6 6 0 0 0 10-3m-15 9-4 6m12-4-1 6m10-7 2 4" stroke-width="1.4"/>
        <rect x="80" y="52" width="94" height="60" rx="4" fill="white"/>
        <rect x="85" y="57" width="84" height="50" rx="1" fill="#f2f5f8" stroke-width="1.4"/>
        <path d="m97 73 5 4-5 4m10 0h9"/>
        <path d="M70 112h114q-1 7-9 7H79q-8 0-9-7Z" fill="white"/>
        <path d="M119 112q0 3 3 3h10q3 0 3-3" stroke-width="1.3"/>
        <rect x="193" y="64" width="39" height="55" rx="3" fill="#f2f5f8"/>
        <rect x="198" y="69" width="10" height="41" rx="1" fill="white"/>
        <rect x="211" y="69" width="10" height="41" rx="1" fill="white"/>
        <path d="M226 72v1m0 5v1m0 5v1m-24 19h2m11 0h2" stroke-width="1.6"/>
      </svg>
      <span>내 책상 보기</span>
    </a>
  </div>
  <nav class="about-links" aria-label="여행과 관심사">
    <a class="about-travel" href="/travel-map.html">
      <svg viewBox="0 0 68 62" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="m5 24 19-6 19 6 19-6v32l-19 6-19-6-19 6z" fill="white"/>
        <path d="M24 18v32m19-26v32" opacity=".55"/>
        <path d="M12 45q6-13 18-5 8 6 16 0l9-6" stroke-dasharray="2 4"/>
        <path d="M44 33c-3-4-11-12-11-19a11 11 0 1 1 22 0c0 7-8 15-11 19Z" fill="#ffed78"/>
        <circle cx="44" cy="14" r="4" fill="white"/>
      </svg>
      <span><strong>내가 가본 우리나라</strong><small>다녀온 곳을 하나씩 표시하는 여행 지도</small></span>
      <span class="about-open">지도 보기</span>
    </a>
    {% if site.data.youtube.size > 0 %}
    <a class="about-youtube" href="{{ '/youtube/' | relative_url }}">
      {% include channel-tv.svg %}
      <span><strong>즐겨 보는 유튜브</strong><small>경제와 투자, 창업자 인터뷰</small></span>
      <span class="about-open">채널 보기</span>
    </a>
    {% endif %}
    {% if site.data.gear.size > 0 %}
    <a class="about-gear" href="{{ '/gear/' | relative_url }}">
      {% include gear-box.svg %}
      <span><strong>내가 써 본 물건들</strong><small>신어 온 축구화와 써 온 휴대폰</small></span>
      <span class="about-open">기록 보기</span>
    </a>
    {% endif %}
  </nav>
</section>
