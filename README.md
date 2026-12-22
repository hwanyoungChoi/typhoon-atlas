# Typhoon Atlas

전 세계 태풍·허리케인·사이클론의 과거 경로와 현재 예보를 지도에서 탐색하는 웹 앱입니다.

![Typhoon Atlas](public/og.png)

[Typhoon Atlas 열기](https://typhoon.conychoi.dev)

## 지도에서 태풍 탐색

연도와 해역을 고르거나 태풍 이름을 검색해 경로를 살펴볼 수 있습니다. 풍속 등급에 따라 경로 색상이 달라지고, 진행 중인 태풍은 현재 위치를 중심으로 표시합니다.

![태풍 지도와 선택 패널](docs/typhoon-atlas-map.png)

### 이름으로 검색하고 경로 비교

한글·영문 이름이나 연도로 태풍을 찾고 최근 조회 기록을 다시 열 수 있습니다. 과거 경로를 재생하거나 두 태풍의 경로를 비교하고, 선택한 태풍의 링크를 공유할 수 있습니다.

![태풍 이름 검색 결과](docs/typhoon-atlas-search.png)

## 태풍 기록 아카이브

지도와 함께 연도별 기록, 개별 태풍 상세, 한반도 접근 기록을 별도 페이지로 제공합니다.

![한반도 접근 태풍 지도](docs/typhoon-atlas-korea.png)

- **연도별 기록** — 연도별 태풍의 기간, 최대 풍속, 최저 기압과 한반도 최근접 거리
- **한반도 접근** — 한반도 300km 이내로 접근한 태풍과 최근접 지점
- **역대 순위** — 중심기압과 풍속 기준 역대 최강 태풍 순위
- **태풍 이름** — 현재 사용되는 이름과 퇴출된 이름의 사용 이력
- **태풍 가이드** — 강도 등급, 단위 환산, 예보원·강풍반경 등 용어 설명

![연도별 태풍 경로 기록 목록](docs/typhoon-atlas-year.png)

개별 태풍 상세 페이지는 `/typhoon/{연도}/{슬러그}`에서 확인할 수 있습니다.

## 데이터

과거 확정 경로는 JMA RSMC Tokyo와 NOAA NHC 자료를 사용하고, 현재·예보 정보는 일본 기상청 방재정보를 사용합니다.

`.github/workflows/update-storm-data.yml`이 3시간마다 공식 원본을 확인합니다. 데이터가 변경되면 `public/data`와 아카이브용 요약 인덱스(`app/data/generated`)를 함께 갱신합니다.

## 개발

Node.js 22.13 이상이 필요합니다.

```bash
npm install
npm run dev
npm run build
```

## 배포

Cloudflare Workers Builds에서 아래 명령으로 배포합니다.

```bash
npm run build
npx wrangler deploy --config dist/server/wrangler.json
```
