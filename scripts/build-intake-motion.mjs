// Copyright (c) 2026 Wise Wong. SPDX-License-Identifier: Apache-2.0
import {build} from 'esbuild';
import {readFile, readdir, writeFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {assertProjectWrite} from './output-boundary.mjs';
// 2026-12-03 确认收录的四部作品，每部一个绘制包；尚未提供组件目录的作品跳过。
const FILMS = ['inference', 'ai-costly', 'codex6skill', 'boids'];
const NAMES = {inference: '推理框架', 'ai-costly': '又贵又难用', codex6skill: 'AI 必装的 6 个 Skill', boids: '鸟群'};
export async function buildIntakeMotion(checking = false) {
  const root = new URL('../', import.meta.url);
  for (const film of FILMS) {
    const entry = new URL(`catalog/remotion/intake-20261203/${film}/catalog.js`, root);
    if (!await stat(entry).then(() => true, () => false)) continue;
    const result = await build({absWorkingDir: root.pathname, entryPoints: [entry.pathname], bundle: true, write: false,
      format: 'iife', target: ['chrome120', 'safari17'], minify: true, legalComments: 'eof'});
    const content = `/* ${NAMES[film]} selected drawings (2026-12-03 intake). Apache-2.0; see catalog/assets/intake-20261203/${film}. */\n` + result.outputFiles[0].text;
    const target = new URL(`catalog/effects/intake-20261203-${film}.js`, root);
    if (checking) {
      if (await readFile(target, 'utf8') !== content) throw new Error(`${NAMES[film]}动作绘制文件过期，请运行 npm run build`);
    } else {
      await assertProjectWrite(target.pathname);
      await writeFile(target, content);
    }
  }
  await buildIntakeImages(checking);
}
// 鸟群的贴图原字节封装成按需脚本：本机直开目录页时，按文件地址载入的图片会让画布受跨来源限制，静态缩略图导不出来。
// 与 build-scene-images.mjs 同一做法；独立工程仍从素材目录读取原图。
async function buildIntakeImages(checking) {
  const root = new URL('../', import.meta.url);
  const directory = 'assets/intake-20261203/boids/';
  const folder = new URL('catalog/' + directory, root);
  if (!await stat(folder).then(() => true, () => false)) return;
  const images = {};
  for (const name of (await readdir(folder, {recursive: true})).filter(name => name.endsWith('.webp')).sort()) {
    images[directory + name.split(path.sep).join('/')] = 'data:image/webp;base64,' + (await readFile(new URL(name, folder))).toString('base64');
  }
  const source = `/* 鸟群贴图（WebP 原字节）封装；来源记录见 assets/intake-20261203/boids。 */\n` +
    'globalThis.WiseIntakeImages=Object.assign(globalThis.WiseIntakeImages||{},' + JSON.stringify(images) + ');\n';
  const target = new URL('catalog/effects/intake-20261203-boids-images.js', root);
  if (checking) {
    if (await readFile(target, 'utf8') !== source) throw new Error('鸟群贴图封装与原件不同，请运行 npm run build');
  } else {
    await assertProjectWrite(target.pathname);
    await writeFile(target, source);
  }
}
