// Run via npm exec --package=@google/clasp@3.4.1 -- node scripts/install-fixed-loader.mjs
import {execFileSync} from 'node:child_process';
import {existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, delimiter, join, resolve} from 'node:path';
import {createInterface} from 'node:readline/promises';

function findClasp() {
  for (const dir of (process.env.PATH || '').split(delimiter)) {
    if (basename(dir) !== '.bin') continue;
    const root = resolve(dir, '..', '@google', 'clasp');
    if (!existsSync(join(root, 'package.json'))) continue;
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    if (pkg.version === '3.4.1') return join(root, pkg.bin.clasp);
  }
  throw Error('READMEに記載の npm exec コマンドから起動してください。');
}

function sources(dir) {
  const result = new Map();
  function collect(path, prefix) {
    for (const file of readdirSync(path, {withFileTypes:true})) {
      if (file.name.startsWith('.')) continue;
      const name = prefix + file.name;
      if (file.isDirectory()) collect(join(path, file.name), name + '/');
      else result.set(name, readFileSync(join(path, file.name), 'utf8').replace(/\r\n/g, '\n'));
    }
  }
  collect(dir, '');
  return result;
}

function same(a, b) {
  return a.size === b.size && [...a].every(([name, value]) => b.get(name) === value);
}

async function install() {
  let input = process.argv[2];
  if (!input) {
    const rl = createInterface({input:process.stdin, output:process.stdout});
    try { input = await rl.question('今使っているGASの公開URL（/exec）: '); }
    finally { rl.close(); }
  }
  const match = /^https:\/\/script\.google\.com\/(?:a\/[^/?#]+\/)?macros\/s\/([\w-]+)\/exec(?:[?#].*)?$/.exec(input.trim());
  if (!match) throw Error('script.google.com の /exec URLを指定してください。');
  const deployment = match[1];
  const scriptId = process.argv[3];
  if (scriptId && !/^[\w-]+$/.test(scriptId)) throw Error('スクリプトIDが無効です。');
  const cli = findClasp();
  const tmp = mkdtempSync(join(tmpdir(), 'xeroxyt-loader-'));
  function clasp(args, cwd = tmp, interactive = false) {
    const common = ['--user', 'xeroxyt-fixed-loader'];
    const output = execFileSync(process.execPath, [cli, ...common, ...(interactive ? [] : ['--json']), ...args], {
      cwd, encoding:'utf8', stdio:interactive ? 'inherit' : ['ignore','pipe','inherit'], maxBuffer:8*1024*1024
    });
    return interactive ? undefined : JSON.parse(output);
  }
  function snapshot(project, name, version) {
    const dir = join(tmp, name);
    mkdirSync(dir);
    clasp(['clone-script', project, ...(version ? [String(version)] : [])], dir);
    return {dir, files:sources(dir)};
  }
  try {
    if (!clasp(['show-authorized-user']).loggedIn) clasp(['login'], tmp, true);
    const projects = scriptId ? [{id:scriptId}] : clasp(['list-scripts']);
    let project, live;
    for (const candidate of projects) {
      const releases = clasp(['list-deployments', candidate.id]);
      live = releases.find(item => item.deploymentId === deployment && Number.isInteger(item.versionNumber));
      if (live) { project = candidate.id; break; }
    }
    if (!project) throw Error('このアカウントで指定URLを管理できません。GAS所有者でログインするか、URLの後にスクリプトIDを指定してください。');

    const published = snapshot(project, 'published', live.versionNumber);
    const loader = readFileSync(new URL('../gas/Code.gs', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    const entrypoints = [...published.files].filter(([name, text]) =>
      /\.(gs|js)$/i.test(name) && /function\s+doGet\s*\(/.test(text) && /function\s+gasRequest\s*\(/.test(text));
    if (entrypoints.length !== 1) throw Error('公開中のXeroxYT用エントリーポイントを特定できません。');
    const [[name, old]] = entrypoints;
    if (old.trim() === loader.trim()) { console.log('固定ローダーは導入済みです。公開URL: '+input); return; }

    const draft = snapshot(project, 'working');
    const expected = new Map(published.files).set(name, loader);
    if (!same(draft.files, expected)) {
      if (!same(draft.files, published.files)) throw Error('未公開の編集があるため中断しました。対象プロジェクトの下書きを確認してください。');
      writeFileSync(join(draft.dir, name), loader);
      clasp(['push', '--force'], draft.dir);
    }
    const {versionNumber} = clasp(['create-version', 'XeroxYT GitHub固定ローダー'], draft.dir);
    if (!Number.isInteger(versionNumber) || !same(snapshot(project, 'verify', versionNumber).files, expected)) {
      throw Error('作成したバージョンの内容が一致しません。現在の公開先は維持されています。');
    }
    const active = clasp(['list-deployments', project]).find(item => item.deploymentId === deployment);
    if (active?.versionNumber !== live.versionNumber) throw Error('別の更新が公開されたため中断しました。');
    clasp(['update-deployment', deployment, '--versionNumber', String(versionNumber), '--description', live.description || 'XeroxYT'], draft.dir);
    const updated = clasp(['list-deployments', project]).find(item => item.deploymentId === deployment);
    if (updated?.versionNumber !== versionNumber) throw Error('公開バージョンの確認に失敗しました。');
    console.log('GitHub固定ローダーを公開しました。ブラウザで次のURLを再読み込みしてください。\n'+input);
  } finally { rmSync(tmp, {recursive:true, force:true}); }
}
install().catch(error => { console.error(error.message); process.exitCode = 1; });
