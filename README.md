# [jaegung94.dev](https://jaegung94.github.io/)

[**새 글 쓰기**](https://github.com/jaegung94/jaegung94.github.io/new/main/_posts?value=---%0Atitle%3A%20%22%EA%B8%80%20%EC%A0%9C%EB%AA%A9%22%0Atags%3A%20%5BDocker%2C%20Infra%5D%0A---%0A%0A%EC%97%AC%EA%B8%B0%EC%97%90%20%EB%B3%B8%EB%AC%B8%EC%9D%84%20%EC%9E%91%EC%84%B1%ED%95%A9%EB%8B%88%EB%8B%A4.%0A) · [글 수정](_posts) · [사진 올리기](https://github.com/jaegung94/jaegung94.github.io/upload/main/assets/photos) · [배포 확인](https://github.com/jaegung94/jaegung94.github.io/actions)

## 웹에서 글 쓰기

1. **새 글 쓰기**를 누르고 파일명을 `2026-12-28-docker-network.md`처럼 입력합니다. 날짜는 작성일로, 뒤의 이름은 글마다 다르게 정합니다.
2. 아래 형식으로 제목과 태그, 본문을 작성합니다. 날짜는 파일명에서 가져옵니다.
3. **Commit changes…**를 눌러 `main`에 저장합니다. GitHub Pages가 [글 목록](https://jaegung94.github.io/posts/)과 [태그](https://jaegung94.github.io/tags/)를 자동으로 갱신합니다.

```md
---
title: "글 제목"
tags: [Infra]
---

여기에 본문을 작성합니다.
```

기존 글은 [\_posts](_posts)에서 파일을 열고 연필 아이콘을 누르면 수정할 수 있습니다. 예시 글의 주소는 `/posts/docker-network/`입니다. 제목만 바꾸면 주소가 유지됩니다.

**이 저장소는 공개되어 있습니다.** 커밋한 글과 사진은 사이트에 표시되지 않아도 GitHub에서 볼 수 있습니다. 비공개 초안이나 민감한 정보는 올리지 마세요.

## 사진과 소개

- 글에 넣을 이미지는 [assets/images](https://github.com/jaegung94/jaegung94.github.io/upload/main/assets/images)에 올리고 본문에 `![사진 설명](/assets/images/desk.jpg)`로 넣습니다.
- [사진](https://jaegung94.github.io/photo/)에 올릴 파일은 [assets/photos](assets/photos)에 추가합니다. 파일명에서 확장자를 뺀 부분이 설명으로 표시됩니다.
- [소개 글과 책상·지도·유튜브·물건 기록 링크](_pages/about.md)를 함께 수정할 수 있습니다.
- 소개 페이지의 [내가 가본 우리나라](travel-map.html)는 공개용 여행 지도입니다. 편집기에서 방문한 곳을 누르고 **공개용 지도 저장**으로 받은 `travel-map.html`을 이 저장소 최상위에 같은 이름으로 교체합니다. 소개 링크는 그대로 유지됩니다. 저장한 파일은 편집기의 **기록 불러오기**로 다시 열 수 있습니다.

## 즐겨 보는 유튜브

[채널 목록](_data/youtube.yml)을 수정하면 [즐겨 보는 유튜브](https://jaegung94.github.io/youtube/)에 위에서부터 순서대로 표시됩니다.

- 같은 주제에 채널을 추가하려면 해당 `channels` 아래의 `name`, `url`, `note` 세 줄을 복사합니다.
- `name`에 채널 이름을 적고 `url`에 유튜브 채널 주소를 붙여 넣습니다. 짧은 설명을 담는 `note`는 생략할 수 있습니다.
- 새 주제는 `- topic`으로 시작하는 묶음을 복사해서 추가합니다.

## 내가 써 본 물건들

[물건 기록 편집](https://github.com/jaegung94/jaegung94.github.io/edit/main/_data/gear.yml)에서 종류별로 사용한 순서대로 적습니다. 저장하면 [내가 써 본 물건들](https://jaegung94.github.io/gear/)에 반영됩니다.

- 해당 종류의 `records` 맨 아래에 `- name: 제품명`을 추가합니다. 예전에 쓴 제품을 다시 쓰면 새 줄에 한 번 더 적습니다.
- 영문 모델명은 `model`, 기억나는 시기나 짧은 메모는 `note`에 적습니다. 둘 다 생략할 수 있습니다.
- 사용 중인 물건에만 `current: true`를 붙입니다. 다른 제품으로 바꾸면 이전 기록의 표시를 지웁니다.
- 모델명이 확실하지 않으면 `uncertain: true`와 함께 메모를 남깁니다. 타임라인에서는 점선으로 표시됩니다.
- 새 종류를 추가할 때는 `- title`부터 시작하는 묶음을 복사합니다. 그림이 필요 없으면 `icon` 줄을 지웁니다.

[GitHub Pages 글 작성 안내](https://docs.github.com/ko/pages/setting-up-a-github-pages-site-with-jekyll/adding-content-to-your-github-pages-site-using-jekyll)

## 저작권

© 2026 jaegung94. 직접 작성한 글과 촬영한 사진의 저작권은 작성자에게 있습니다.
