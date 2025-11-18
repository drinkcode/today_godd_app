# PWA 아이콘 생성 가이드

이 폴더에는 PWA(Progressive Web App)에 필요한 다양한 크기의 아이콘이 저장됩니다.

## 필요한 아이콘 크기

다음 크기의 PNG 아이콘이 필요합니다:

- `icon-72x72.png` - 72x72 pixels
- `icon-96x96.png` - 96x96 pixels
- `icon-128x128.png` - 128x128 pixels
- `icon-144x144.png` - 144x144 pixels
- `icon-152x152.png` - 152x152 pixels
- `icon-192x192.png` - 192x192 pixels (필수)
- `icon-384x384.png` - 384x384 pixels
- `icon-512x512.png` - 512x512 pixels (필수)

## 아이콘 생성 방법

### 방법 1: 온라인 도구 사용 (가장 쉬움)

1. **PWA Asset Generator** 사용
   - 웹사이트: https://www.pwabuilder.com/imageGenerator
   - 기존 logo.svg 또는 고해상도 이미지 업로드
   - 모든 크기의 아이콘 자동 생성 및 다운로드

2. **RealFaviconGenerator** 사용
   - 웹사이트: https://realfavicongenerator.net/
   - 이미지 업로드 후 PWA 옵션 선택
   - 생성된 아이콘을 이 폴더에 저장

### 방법 2: ImageMagick 사용 (커맨드라인)

ImageMagick이 설치되어 있다면:

\`\`\`bash
# logo.svg 또는 큰 PNG 파일에서 아이콘 생성
convert logo.svg -resize 72x72 icon-72x72.png
convert logo.svg -resize 96x96 icon-96x96.png
convert logo.svg -resize 128x128 icon-128x128.png
convert logo.svg -resize 144x144 icon-144x144.png
convert logo.svg -resize 152x152 icon-152x152.png
convert logo.svg -resize 192x192 icon-192x192.png
convert logo.svg -resize 384x384 icon-384x384.png
convert logo.svg -resize 512x512 icon-512x512.png
\`\`\`

### 방법 3: Node.js 스크립트 사용

다음 npm 패키지를 사용할 수 있습니다:

\`\`\`bash
npx pwa-asset-generator logo.svg ./priv/static/images/icons
\`\`\`

## 디자인 가이드라인

### 기본 권장사항
- **정사각형**: 모든 아이콘은 정사각형이어야 합니다
- **여백**: 아이콘 주변에 10-15%의 여백을 두세요 (safe zone)
- **단순성**: 작은 크기에서도 명확하게 보이도록 디자인
- **배경**: 투명 배경 또는 단색 배경 사용

### Maskable Icons (Android Adaptive Icons)
- 192x192와 512x512 아이콘은 "maskable"로 지정됨
- 중요한 콘텐츠는 중앙 80% 영역 내에 배치
- 테스트: https://maskable.app/

## 현재 테마 색상

manifest.json에 설정된 테마 색상:
- **Primary Color**: `#79bbff` (연한 파란색)
- **Background Color**: `#ffffff` (흰색)

아이콘 디자인 시 이 색상을 고려하세요.

## 확인 방법

아이콘 생성 후 다음으로 테스트:
1. Chrome DevTools > Application > Manifest
2. https://www.pwabuilder.com/ 에서 사이트 분석
