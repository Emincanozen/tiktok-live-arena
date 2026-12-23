#!/usr/bin/env node
'use strict';
/**
 * TikTok Live Game Factory CLI
 * Zero-dependency generator for listing archetypes, scaffolding new OverlayModes,
 * and exporting standalone TikTok Live Arena projects.
 */
const fs = require('fs');
const path = require('path');

// The skill is usually installed outside the game repo (~/.claude/skills, ~/.codex/skills...),
// so the repo is taken from --repo, then from the current folder, then from the script location.
function isGameRepo(dir) {
  return ['server.js', 'src/store.js', 'public/js/overlay.js'].every((f) => fs.existsSync(path.join(dir, f)));
}

function findRepo(explicit) {
  if (explicit) {
    const dir = path.resolve(explicit);
    if (!isGameRepo(dir)) throw new Error(`${dir} is not a TikTok Live Arena repo (server.js, src/store.js, public/js/overlay.js expected).`);
    return dir;
  }
  for (const start of [process.cwd(), path.resolve(__dirname, '..', '..', '..')]) {
    for (let dir = start; ; dir = path.dirname(dir)) {
      if (isGameRepo(dir)) return dir;
      if (dir === path.dirname(dir)) break;
    }
  }
  throw new Error('TikTok Live Arena repo not found. Pass --repo <path>.');
}

const ARCHETYPES = [
  {
    slug: 'arena',
    title: 'Castle Siege',
    submodes: 'frontline, lanes, tug',
    hooks: '1/red & 2/blue join teams; gifts spawn soldiers (1-50); 500+💎 boosts castle & horn.',
  },
  {
    slug: 'balls',
    title: 'Chaos Ball Ring',
    submodes: 'none',
    hooks: 'Likes/chat/gifts spawn named bouncing balls; gift value scales radius/trail; bounce triggers harmonic notes.',
  },
  {
    slug: 'halay',
    title: 'Live Halay & Dance Party',
    submodes: 'none',
    hooks: 'Viewers join curved dance chain; top gifter becomes crowned Halay Leader; gifts raise BPM & folk-synth tempo.',
  },
  {
    slug: 'music',
    title: 'Synth Maestro & Note Rush',
    submodes: 'none',
    hooks: 'Viewer events drop Lead/Bass/Arp/Beat orbs into target rings; gifts boost BPM, harmony & combo multiplier.',
  },
  {
    slug: 'boss',
    title: 'Titan Boss Raid',
    submodes: 'none',
    hooks: 'Co-op heroes attack multi-phase Titan Boss; 100-499💎 & 500+💎 trigger Meteor/Laser/Shield finishers.',
  },
  {
    slug: 'monster',
    title: 'Monster Hunt',
    submodes: 'none',
    hooks: '1-99💎 = Turbo Dash + 4s Shield / Revive; 100-499💎 = Become the Monster takeover; 500+💎 + @name = Targeted Snipe.',
  },
];

function printHelp() {
  console.log(`TikTok Live Game Factory CLI

Usage:
  node create-game-mode.js --list
  node create-game-mode.js --scaffold-mode <slug> [--title "<Title>"] [--out <file> | --wire [--repo <dir>]]
  node create-game-mode.js --export <empty-dir> [--modes arena,monster,...] [--repo <dir>]
  node create-game-mode.js --help

Options:
  --list                     Print all 6 built-in game archetypes and monetization hooks
  --scaffold-mode <slug>     Generate an OverlayModes.<slug> JS skeleton using E_SHARED
  --title "<Title>"          Human-readable title for the scaffolded mode
  --out <file>               Write scaffolded JS to <file> (prints to stdout if omitted)
  --wire                     Write public/js/mode-<slug>.js in the repo and register it in the
                             5 files that must know it (all or nothing, safe to re-run)
  --repo <dir>               TikTok Live Arena repo (default: current folder or a parent)
  --export <empty-dir>       Export a clean standalone project
  --modes <m1,m2,...>        First one becomes the default mode of the export. The others stay
                             installed: this option does not remove any mode
  --help, -h                 Show this help message`);
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--list') args.list = true;
    else if (a === '--scaffold-mode') args.scaffoldMode = argv[++i];
    else if (a === '--title') args.title = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--export') args.exportDir = argv[++i];
    else if (a === '--modes') args.modes = argv[++i];
    else if (a === '--repo') args.repo = argv[++i];
    else if (a === '--wire') args.wire = true;
    else throw new Error(`Unknown option: ${a} (see --help)`);
  }
  return args;
}

function sanitizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '') || 'custom_mode';
}

function listArchetypes() {
  console.log('Built-in TikTok Live Arena Archetypes (6 modes):\n');
  for (const m of ARCHETYPES) {
    console.log(`- ${m.slug} (${m.title}) [submodes: ${m.submodes}]`);
    console.log(`  Hooks: ${m.hooks}`);
  }
}

function buildScaffold(slug, title) {
  const safeVar = slug.replace(/-/g, '_');
  const displayTitle = title || slug.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const js = (s) => JSON.stringify(s).slice(1, -1).replace(/'/g, "\\'");
  const code = `/* TikTok Live Arena — Custom Mode: ${displayTitle.replace(/\*\//g, '')} (${slug}) */
(function () {
  'use strict';

  window.OverlayModes = window.OverlayModes || {};

  window.OverlayModes['${safeVar}'] = (function () {
    let actors = [];
    let score = 0;
    let pulse = 0;

    function reset(clear) {
      actors = [];
      pulse = 0;
      if (clear) score = 0;
    }

    function onAction(E, a, ev, u) {
      const dm = (ev.gift && ev.gift.diamonds ? ev.gift.diamonds : 0) * (ev.gift && ev.gift.count ? ev.gift.count : 1);
      const name = (u && u.nickname) || 'Viewer';
      const avatar = (u && u.avatar) || '';

      if (a.type === 'join' || a.type === 'spawn') {
        actors.push({
          x: 240 + Math.random() * (E.W - 480),
          y: 240 + Math.random() * (E.H - 440),
          vx: (Math.random() - 0.5) * 140,
          vy: (Math.random() - 0.5) * 140,
          r: dm >= 100 ? 58 : 36,
          name,
          avatar,
          col: dm >= 100 ? '#ffd23f' : '#00e5ff',
        });
        if (actors.length > 80) actors.shift();
        score += Math.max(1, dm || a.units || 1);
        E.tone(440 + Math.min(440, dm * 4), 0.09, 'triangle', 0.12);
      } else if (a.type === 'boost') {
        pulse = 1;
        score += a.power || 50;
        E.addShake(14);
        E.confetti();
        E.pushAlert('${js(displayTitle)}: ' + name + ' triggered a MEGA BOOST!', 'big');
      }
    }

    function update(E, dt) {
      if (pulse > 0) pulse = Math.max(0, pulse - dt * 1.5);
      for (const p of actors) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 120 || p.x > E.W - 120) p.vx *= -1;
        if (p.y < 160 || p.y > E.H - 140) p.vy *= -1;
      }
    }

    function draw(E) {
      const ctx = E.ctx;
      if (pulse > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 210, 63, ' + (pulse * 0.18).toFixed(3) + ')';
        ctx.fillRect(0, 0, E.W, E.H);
        ctx.restore();
      }
      for (const p of actors) {
        E.drawAvatar(p.x, p.y, p.r, p.avatar, p.name, p.col);
        E.txt(p.name.slice(0, 12), p.x, p.y + p.r + 42, '700 40px Segoe UI, Arial', '#fff', 'center');
      }
      E.txt('${js(displayTitle.toUpperCase())} • SCORE: ' + score, E.W / 2, 150, '800 60px Segoe UI, Arial', '#ffd23f', 'center');
    }

    return { reset, onAction, update, draw };
  })();
})();
`;
  const checklist = `Wiring checklist for '${safeVar}' (or let --wire do it):
1. src/store.js            -> add '${safeVar}' to GAME_MODES
2. public/js/overlay.js    -> add '${safeVar}' to VALID_MODES
3. public/overlay.html     -> load the script after overlay-modes.js and before overlay.js
4. public/dashboard.html   -> add <button type="button" class="mode-card" data-mode="${safeVar}"> inside #modeGrid
5. public/js/dashboard.js  -> add a label to MODE_LABELS
6. tests/smoke.js          -> add { gameMode: '${safeVar}' } to modeCases, then run npm test`;

  return { code, checklist, key: safeVar, displayTitle };
}

function wireMode(repo, slug, scaffold) {
  const { code, key, displayTitle } = scaffold;
  if (ARCHETYPES.some((a) => a.slug === key)) throw new Error(`'${key}' is already a built-in mode.`);
  const html = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const file = `mode-${key.replace(/_/g, '-')}.js`;
  const quoted = `'${key}'`;
  const label = JSON.stringify(displayTitle);
  const edits = [
    ['src/store.js', quoted, /(const GAME_MODES = \[[^\]]*)\]/, (m, a) => `${a}, ${quoted}]`],
    ['public/js/overlay.js', quoted, /(const VALID_MODES = \[[^\]]*)\]/, (m, a) => `${a}, ${quoted}]`],
    ['public/overlay.html', `/js/${file}`, /(<script src="\/js\/overlay\.js"><\/script>)/, (m, a) => `<script src="/js/${file}"></script>\n${a}`],
    ['public/dashboard.html', `data-mode="${key}"`, /(id="modeGrid">[\s\S]*?<\/button>)(\s*<\/div>)/,
      (m, a, b) => `${a}\n          <button type="button" class="mode-card" data-mode="${key}">\n            <span class="mode-icon">🎮</span>\n            <span class="mode-name">${html(displayTitle)}</span>\n            <span class="mode-sub">New</span>\n          </button>${b}`],
    ['public/js/dashboard.js', `${key}:`, /(const MODE_LABELS = \{)/, (m, a) => `${a}\n    ${key}: ${label},`],
    ['tests/smoke.js', `gameMode: ${quoted}`, /(const modeCases = \[)/, (m, a) => `${a}\n      { gameMode: ${quoted} },`],
  ];
  const writes = [];
  const missing = [];
  for (const [rel, already, find, replace] of edits) {
    const abs = path.join(repo, rel);
    const raw = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
    const text = raw.replace(/\r\n/g, '\n');
    if (text.includes(already)) { writes.push([rel, null]); continue; }
    if (!find.test(text)) { missing.push(rel); continue; }
    const next = text.replace(find, replace);
    writes.push([rel, raw.includes('\r\n') ? next.replace(/\n/g, '\r\n') : next]);
  }
  if (missing.length) throw new Error(`Nothing was written: expected code not found in ${missing.join(', ')}. Wire by hand with the checklist.`);
  const modeFile = path.join(repo, 'public', 'js', file);
  if (fs.existsSync(modeFile)) console.log(`kept      public/js/${file} (already there, your code is not overwritten)`);
  else { fs.writeFileSync(modeFile, code, 'utf8'); console.log(`created   public/js/${file}`); }
  for (const [rel, content] of writes) {
    if (content === null) { console.log(`unchanged ${rel}`); continue; }
    fs.writeFileSync(path.join(repo, rel), content, 'utf8');
    console.log(`wired     ${rel}`);
  }
  console.log(`\nNow: npm test, then open http://localhost:3000/overlay.html?bg=1&mode=${key}&mock=1 and look at it.`);
}

function copyRecursive(src, dst) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry === 'node_modules' || entry === '.git' || entry === 'skills') continue;
      copyRecursive(path.join(src, entry), path.join(dst, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

function exportProject(targetDir, modesCsv, repo) {
  const dest = path.resolve(targetDir);
  const inside = path.relative(repo, dest);
  if (!inside || !(inside.startsWith('..') || path.isAbsolute(inside))) {
    throw new Error('Export outside the source repository.');
  }
  if (fs.existsSync(dest) && fs.readdirSync(dest).length) throw new Error(`${dest} is not empty.`);
  const storeText = fs.readFileSync(path.join(repo, 'src', 'store.js'), 'utf8');
  const listed = storeText.match(/const GAME_MODES = \[([^\]]*)\]/);
  const known = listed ? listed[1].match(/[\w-]+/g) : ARCHETYPES.map((a) => a.slug);
  const selected = (modesCsv || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const unknown = selected.filter((s) => !known.includes(s));
  if (unknown.length) throw new Error(`Unknown mode: ${unknown.join(', ')}. Known: ${known.join(', ')}.`);
  const copyItems = [
    'server.js',
    'src',
    'public',
    'tests',
    'package.json',
    'package-lock.json',
    '.env.example',
    '.gitignore',
    'LICENSE',
    'start.bat',
    'README.md',
  ];

  fs.mkdirSync(dest, { recursive: true });
  for (const item of copyItems) {
    const srcPath = path.join(repo, item);
    if (fs.existsSync(srcPath)) {
      copyRecursive(srcPath, path.join(dest, item));
    }
  }

  const dataDir = path.join(dest, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(dataDir, '.gitkeep'), '', 'utf8');

  // The smoke test also checks the skills/ folder, which is not exported.
  const smoke = path.join(dest, 'tests', 'smoke.js');
  if (fs.existsSync(smoke)) {
    const text = fs.readFileSync(smoke, 'utf8');
    fs.writeFileSync(smoke, text.replace(/[ \t]*\/\/ 8\. Skill & CLI[\s\S]*?console\.log\('\[smoke\] Skill[^\n]*\n/, ''), 'utf8');
  }

  if (selected.length) {
    const storeFile = path.join(dest, 'src', 'store.js');
    const before = fs.readFileSync(storeFile, 'utf8');
    const after = before.replace(/gameMode:\s*'[\w-]+'/, `gameMode: '${selected[0]}'`);
    fs.writeFileSync(storeFile, after, 'utf8');
    if (!after.includes(`gameMode: '${selected[0]}'`)) throw new Error('Default mode not set: gameMode not found in src/store.js.');
    // The smoke test asserts the default mode.
    if (fs.existsSync(smoke)) {
      const text = fs.readFileSync(smoke, 'utf8');
      fs.writeFileSync(smoke, text
        .replace(/(initial\.settings\.gameMode, )'[\w-]+'/, `$1'${selected[0]}'`)
        .replace(/(initial\.mode, \{ gameMode: )'[\w-]+'/, `$1'${selected[0]}'`), 'utf8');
    }
    const readmeFile = path.join(dest, 'README.md');
    if (fs.existsSync(readmeFile)) {
      const rest = known.filter((m) => m !== selected[0]).map((m) => `\`${m}\``).join(', ');
      fs.writeFileSync(readmeFile, `> Standalone export. Default mode: **\`${selected[0]}\`**. Also installed: ${rest}.\n\n` + fs.readFileSync(readmeFile, 'utf8'), 'utf8');
    }
  }

  console.log(`Exported standalone project to: ${dest}`);
  console.log('Next steps: cd into target directory, run `npm install`, `npm test`, then `npm start`.');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || (!args.list && !args.scaffoldMode && !args.exportDir)) {
    printHelp();
    return;
  }
  if (args.list) {
    listArchetypes();
  }
  if (args.scaffoldMode) {
    const slug = sanitizeSlug(args.scaffoldMode);
    const scaffold = buildScaffold(slug, args.title);
    const { code, checklist } = scaffold;
    if (args.wire) {
      wireMode(findRepo(args.repo), slug, scaffold);
    } else if (args.out) {
      const outPath = path.resolve(args.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, code, 'utf8');
      console.log(`Scaffolded mode '${slug}' to ${outPath}\n\n${checklist}`);
    } else {
      console.log(code);
      console.error('\n' + checklist);
    }
  }
  if (args.exportDir) {
    exportProject(args.exportDir, args.modes, findRepo(args.repo));
  }
}

try {
  main();
} catch (err) {
  console.error('[create-game-mode] Error:', err.message);
  process.exit(1);
}
