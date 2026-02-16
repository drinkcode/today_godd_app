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

// 환경 설정 (--dev 또는 --prod 플래그로 결정)
const isDev = process.argv.includes('--dev');
const isProd = process.argv.includes('--prod');

// 기본값은 production
const isProduction = isProd || !isDev;

console.log(`\n🔧 Build mode: ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'}\n`);

// esbuild 실행 — import 그래프를 자동으로 해석
esbuild.build({
  entryPoints: ['ts/main.ts'],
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
  // Phoenix static 디렉토리로 복사
  const phoenixStaticDir = path.join(__dirname, '..', 'priv', 'static', 'assets', 'js');
  if (!fs.existsSync(phoenixStaticDir)) {
    fs.mkdirSync(phoenixStaticDir, { recursive: true });
  }

  const destFile = path.join(phoenixStaticDir, 'app.bundle.js');
  fs.copyFileSync(outputFile, destFile);

  // sourcemap도 복사 (dev 모드)
  if (!isProduction && fs.existsSync(outputFile + '.map')) {
    fs.copyFileSync(outputFile + '.map', destFile + '.map');
  }

  console.log('✅ Bundle created successfully!');
  console.log(`📦 Copied to: ${destFile}`);
}).catch((error) => {
  console.error('❌ Build failed:', error);
  process.exit(1);
});

// Task Detail 페이지용 별도 번들
const taskDetailOutput = 'js/task-detail.js';
if (fs.existsSync(taskDetailOutput)) {
  fs.unlinkSync(taskDetailOutput);
}
if (fs.existsSync(taskDetailOutput + '.map')) {
  fs.unlinkSync(taskDetailOutput + '.map');
}

esbuild.build({
  entryPoints: ['ts/taskDetail.ts'],
  bundle: true,
  outfile: taskDetailOutput,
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
  const phoenixStaticDir = path.join(__dirname, '..', 'priv', 'static', 'assets', 'js');
  if (!fs.existsSync(phoenixStaticDir)) {
    fs.mkdirSync(phoenixStaticDir, { recursive: true });
  }

  const destFile = path.join(phoenixStaticDir, 'task-detail.js');
  fs.copyFileSync(taskDetailOutput, destFile);

  if (!isProduction && fs.existsSync(taskDetailOutput + '.map')) {
    fs.copyFileSync(taskDetailOutput + '.map', destFile + '.map');
  }

  console.log('✅ Task Detail bundle created!');
  console.log(`📦 Copied to: ${destFile}`);
}).catch((error) => {
  console.error('❌ Task Detail build failed:', error);
  process.exit(1);
});
