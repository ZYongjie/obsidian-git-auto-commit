import { mkdir, cp, rm } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = __dirname;

const releaseDir = join(root, 'git-auto-commit');
const filesToCopy = ['main.js', 'manifest.json', 'README.md', 'versions.json'];

async function main() {
  // 清理并创建 release 目录
  await rm(releaseDir, { recursive: true, force: true });
  await mkdir(releaseDir, { recursive: true });

  // 复制文件
  for (const file of filesToCopy) {
    try {
      await cp(join(root, file), join(releaseDir, file), { force: true });
      console.log(`✓ Copied ${file}`);
    } catch (e) {
      // README.md 和 versions.json 可能不存在，忽略
      if (file !== 'README.md' && file !== 'versions.json') {
        throw e;
      }
      console.log(`- Skipped ${file} (not found)`);
    }
  }

  console.log(`\nRelease package created at: ${releaseDir}`);
  console.log('Files ready to distribute:');
  for (const file of filesToCopy) {
    console.log(`  - release/${file}`);
  }
}

main().catch(console.error);
