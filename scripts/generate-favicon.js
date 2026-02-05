const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// 경로 설정
const svgPath = path.join(__dirname, '..', 'priv', 'static', 'images', 'icons', 'icon-base.svg');
const outputDir = path.join(__dirname, '..', 'priv', 'static', 'images');

// SVG 파일이 존재하는지 확인
if (!fs.existsSync(svgPath)) {
    console.error('❌ SVG 파일을 찾을 수 없습니다:', svgPath);
    process.exit(1);
}

console.log('🎨 Favicon 생성 시작...\n');

// Favicon 생성
async function generateFavicons() {
    // favicon.ico (32x32)
    const faviconPath = path.join(outputDir, 'favicon.ico');
    try {
        await sharp(svgPath)
            .resize(32, 32)
            .png()
            .toFile(faviconPath);
        console.log('✅ favicon.ico 생성 완료 (32x32)');
    } catch (error) {
        console.error('❌ favicon.ico 생성 실패:', error.message);
    }

    // apple-touch-icon.png (180x180)
    const appleTouchIconPath = path.join(outputDir, 'apple-touch-icon.png');
    try {
        await sharp(svgPath)
            .resize(180, 180)
            .png()
            .toFile(appleTouchIconPath);
        console.log('✅ apple-touch-icon.png 생성 완료 (180x180)');
    } catch (error) {
        console.error('❌ apple-touch-icon.png 생성 실패:', error.message);
    }

    // favicon-16x16.png
    const favicon16Path = path.join(outputDir, 'favicon-16x16.png');
    try {
        await sharp(svgPath)
            .resize(16, 16)
            .png()
            .toFile(favicon16Path);
        console.log('✅ favicon-16x16.png 생성 완료');
    } catch (error) {
        console.error('❌ favicon-16x16.png 생성 실패:', error.message);
    }

    // favicon-32x32.png
    const favicon32Path = path.join(outputDir, 'favicon-32x32.png');
    try {
        await sharp(svgPath)
            .resize(32, 32)
            .png()
            .toFile(favicon32Path);
        console.log('✅ favicon-32x32.png 생성 완료');
    } catch (error) {
        console.error('❌ favicon-32x32.png 생성 실패:', error.message);
    }

    console.log('\n🎉 모든 Favicon 생성 완료!');
}

generateFavicons().catch(error => {
    console.error('❌ Favicon 생성 중 오류:', error);
    process.exit(1);
});
