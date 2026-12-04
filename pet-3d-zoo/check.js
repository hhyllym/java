#!/usr/bin/env node
/**
 * 静态页面体检脚本
 * 用法: node check.js <html文件路径> [更多文件...]
 *
 * 检查项：
 *  1. 内联 <script> 语法（用 new Function 解析）
 *  2. HTML 标签配对（div / section / script / style 等）
 *  3. CSS 大括号配平
 *  4. 重复的 id
 *  5. 引用但不存在的本地 id（getElementById 的目标）
 *  6. 未闭合的标签提示
 */
const fs = require('fs');
const path = require('path');

const files = process.argv.slice(2);
if (!files.length) {
  console.log('用法: node check.js <html文件> [更多文件...]');
  process.exit(1);
}

const VOID = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
const PAIR = ['div','section','span','p','a','ul','ol','li','button','label','form','table','tr','td','th','thead','tbody','nav','header','footer','main','article','aside','h1','h2','h3','h4','h5','h6','pre','code','strong','em','textarea','select','option','figure','blockquote','dl','dt','dd'];

let totalProblems = 0;

for (const f of files) {
  const problems = [];
  const html = fs.readFileSync(f, 'utf8');
  const name = path.basename(f);

  /* ---------- 1. 脚本语法 ---------- */
  const re = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;
  let m, idx = 0;
  while ((m = re.exec(html)) !== null) {
    idx++;
    try { new Function(m[1]); }
    catch (e) { problems.push(`脚本 #${idx} 语法错误: ${e.message}`); }
  }

  /* ---------- 2. CSS 大括号 ---------- */
  const styleBlocks = html.match(/<style[^>]*>[\s\S]*?<\/style>/g) || [];
  styleBlocks.forEach((s, i) => {
    const css = s.replace(/<\/?style[^>]*>/g, '');
    const open = (css.match(/{/g) || []).length;
    const close = (css.match(/}/g) || []).length;
    if (open !== close) problems.push(`CSS 块 #${i + 1} 大括号不配平: { ${open} 个, } ${close} 个`);
  });

  /* ---------- 3. 标签配对 ---------- */
  const body = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let t;
  while ((t = tagRe.exec(body)) !== null) {
    const closing = t[1] === '/';
    const tag = t[2].toLowerCase();
    if (VOID.has(tag) || tag === '!doctype') continue;
    if (!PAIR.includes(tag)) continue;
    if (!closing) {
      stack.push({ tag, at: t.index });
    } else {
      if (!stack.length) { problems.push(`多余的闭合标签 </${tag}>`); continue; }
      const top = stack.pop();
      if (top.tag !== tag) problems.push(`标签错配: 期望 </${top.tag}>，实际 </${tag}>`);
    }
  }
  stack.forEach(s => problems.push(`未闭合的标签 <${s.tag}>`));

  /* ---------- 4. 重复 id ---------- */
  const ids = {};
  const idRe = /\sid\s*=\s*["']([^"']+)["']/g;
  let i;
  while ((i = idRe.exec(html)) !== null) {
    ids[i[1]] = (ids[i[1]] || 0) + 1;
  }
  Object.entries(ids).forEach(([k, v]) => { if (v > 1) problems.push(`重复的 id "${k}" 出现 ${v} 次`); });

  /* ---------- 5. 引用了不存在的 id ---------- */
  const referenced = new Set();
  const getByIdRe = /getElementById\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((i = getByIdRe.exec(html)) !== null) referenced.add(i[1]);
  const dollarRe = /\$\(\s*['"]#([A-Za-z][\w-]*)['"]\s*\)/g;
  while ((i = dollarRe.exec(html)) !== null) referenced.add(i[1]);
  const qRefRe = /querySelector(?:All)?\(\s*['"]#([A-Za-z][\w-]*)['"]\s*\)/g;
  while ((i = qRefRe.exec(html)) !== null) referenced.add(i[1]);
  const missing = [...referenced].filter(r => !(r in ids));
  if (missing.length) problems.push(`引用了不存在的 id: ${missing.join(', ')}`);

  /* ---------- 输出 ---------- */
  console.log(`\n=== ${name} ===`);
  if (!problems.length) {
    console.log('全部检查通过 ✓');
  } else {
    problems.forEach(p => console.log('  ✗ ' + p));
    totalProblems += problems.length;
  }
  console.log(`  统计: ${Object.keys(ids).length} 个 id, ${idx} 段脚本, ${styleBlocks.length} 段样式`);
}

console.log(totalProblems ? `\n共发现 ${totalProblems} 个问题` : '\n所有文件均无问题');
process.exit(totalProblems ? 1 : 0);
