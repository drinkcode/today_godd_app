const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// 아이콘 크기 목록
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

// 경로 설정
const svgPath = path.join(__dirname, '..', 'priv', 'static', 'images', 'icons', 'icon-base.svg');
const outputDir = path.join(__dirname, '..', 'priv', 'static', 'images', 'icons');

// SVG 파일이 존재하는지 확인
if (!fs.existsSync(svgPath)) {
    console.error('❌ SVG 파일을 찾을 수 없습니다:', svgPath);
    process.exit(1);
}

console.log('🎨 PWA 아이콘 생성 시작...\n');

// 각 크기별로 PNG 생성
async function generateIcons() {
    for (const size of sizes) {
        const outputPath = path.join(outputDir, `icon-${size}x${size}.png`);

        try {
            await sharp(svgPath)
                .resize(size, size)
                .png()
                .toFile(outputPath);

            console.log(`✅ icon-${size}x${size}.png 생성 완료`);
        } catch (error) {
            console.error(`❌ icon-${size}x${size}.png 생성 실패:`, error.message);
        }
    }

    console.log('\n🎉 모든 아이콘 생성 완료!');
}

generateIcons().catch(error => {
    console.error('❌ 아이콘 생성 중 오류:', error);
    process.exit(1);
});
