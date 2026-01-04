const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

// 빌드 전 기존 파일 삭제
const outputFile = 'js/app.bundle.js';
if (fs.existsSync(outputFile)) {
  fs.unlinkSync(outputFile);
}
if (fs.existsSync(outputFile + '.map')) {
  fs.unlinkSync(outputFile + '.map');
}

// TypeScript 파일들을 순서대로 나열 (의존성 순서 중요)
const tsFiles = [
  'ts/types.ts',
  'ts/config.ts',
  'ts/utils.ts',
  'ts/data.ts',
  'ts/tasks.ts',
  'ts/colorManager.ts',
  'ts/imageUpload.ts',
  'ts/modal.ts',
  'ts/render.ts',
  'ts/dragdrop.ts',
  'ts/eventHandlers.ts',
  'ts/postgresApi.ts',
  'ts/projectManager.ts',
  'ts/phoenix_socket.ts',
  'ts/syncManager.ts',
  'ts/mobileView.ts',
  'ts/main.ts'
];

// 모든 파일을 하나의 문자열로 합치기
const combinedContent = tsFiles.map(file => {
  const fullPath = path.join(__dirname, file);
  if (fs.existsSync(fullPath)) {
    return fs.readFileSync(fullPath, 'utf8');
  }
  return '';
}).join('\n\n');

// 임시 진입점 파일 생성
const entryFile = 'ts/_bundle_entry.ts';
fs.writeFileSync(entryFile, combinedContent);

// 환경 설정 (--dev 또는 --prod 플래그로 결정)
const isDev = process.argv.includes('--dev');
const isProd = process.argv.includes('--prod');

// 기본값은 production
const isProduction = isProd || !isDev;

console.log(`\n🔧 Build mode: ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'}\n`);

// esbuild 실행
esbuild.build({
  entryPoints: [entryFile],
  bundle: true,
  outfile: outputFile,
  sourcemap: !isProduction,
  target: 'es2020',
  platform: 'browser',
  format: 'iife',
  minify: isProduction,
  drop: isProduction ? ['console', 'debugger'] : [],
  logOverride: {
    'duplicate-case': 'silent',
  },
}).then(() => {
  // 임시 파일 삭제
  fs.unlinkSync(entryFile);

  // Phoenix static 디렉토리로 복사
  const phoenixStaticDir = path.join(__dirname, '..', 'priv', 'static', 'assets', 'js');
  if (!fs.existsSync(phoenixStaticDir)) {
    fs.mkdirSync(phoenixStaticDir, { recursive: true });
  }

  const destFile = path.join(phoenixStaticDir, 'app.bundle.js');
  fs.copyFileSync(outputFile, destFile);

  console.log('✅ Bundle created successfully!');
  console.log(`📦 Copied to: ${destFile}`);
}).catch((error) => {
  // 임시 파일 삭제
  if (fs.existsSync(entryFile)) {
    fs.unlinkSync(entryFile);
  }
  console.error('❌ Build failed:', error);
  process.exit(1);
});
