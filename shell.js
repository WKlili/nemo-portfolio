// A read-only, entirely in-browser shell for the portfolio's virtual file tree.
// It never executes a process, JavaScript code, or a network request.
import { HOME, SHELL_HOST } from './identity.js';
const MAX_INPUT = 4096;
const MAX_LINES = 20000;

const COMMAND_HELP_ZH = {
  help: '显示命令速查表 · help [command]',
  ls: '列出目录/文件 · ls [-l] [-a] [path]',
  cd: '切换目录 · cd [path]   (.., ~, -)',
  pwd: '显示当前完整路径',
  cat: '阅读文本文件 · cat [-n] <file>',
  less: '阅读文本文件 · less <file>',
  head: '查看文件前几行 · head [-n N] <file>',
  tail: '查看文件末尾几行 · tail [-n N] <file>',
  grep: '查找包含指定文字的行（非正则）· grep [-invF] <text> [file]',
  tree: '以树状结构浏览文件 · tree [-a] [path]',
  find: '按文件名查找 · find [path] [-name "pattern"] [-type f|d]',
  wc: '统计行数、字数、字节数 · wc [-lwc] <file>',
  sort: '排序文本行 · sort [-r] <file>',
  uniq: '合并相邻重复行 · uniq <file>',
  echo: '回显输入文本 · echo <text>',
  whoami: '查看当前访客身份',
  hostname: '查看虚拟主机名称',
  date: '显示当前时间',
  uname: '查看虚拟系统信息 · uname [-a]',
  history: '查看本次会话的命令历史',
  resume: '直接阅读简历 · resume',
  download: '下载公开版简历文本 · download',
  theme: '切换主题 · theme [light|dark|toggle]',
  clear: '清理终端输出 · clear（Ctrl+L）',
  man: '查看命令说明 · man <command>'
};
const COMMAND_HELP_EN = {
  help: 'Show the command reference · help [command]',
  ls: 'List directory contents · ls [-l] [-a] [path]',
  cd: 'Change directory · cd [path]   (.., ~, -)',
  pwd: 'Print the current absolute path',
  cat: 'Read text files · cat [-n] <file>',
  less: 'Read text files · less <file>',
  head: 'Show the first lines of a file · head [-n N] <file>',
  tail: 'Show the last lines of a file · tail [-n N] <file>',
  grep: 'Find lines containing literal text (not regex) · grep [-invF] <text> [file]',
  tree: 'Display the directory tree · tree [-a] [path]',
  find: 'Find files by name · find [path] [-name "pattern"] [-type f|d]',
  wc: 'Count lines, words and bytes · wc [-lwc] <file>',
  sort: 'Sort text lines · sort [-r] <file>',
  uniq: 'Merge adjacent duplicate lines · uniq <file>',
  echo: 'Print the input text · echo <text>',
  whoami: 'Show the current guest identity',
  hostname: 'Show the virtual hostname',
  date: 'Show the current date and time',
  uname: 'Show virtual system information · uname [-a]',
  history: 'Show the command history for this session',
  resume: 'Read the full resume · resume',
  download: 'Download the public text resume · download',
  theme: 'Switch themes · theme [light|dark|toggle]',
  clear: 'Clear terminal output · clear (Ctrl+L)',
  man: 'Show help for a command · man <command>'
};

const HELP_TEXT = {
  zh: {
    heading: '可用命令 / AVAILABLE COMMANDS',
    footer: 'Tab 自动补全 · ↑/↓ 历史命令 · Ctrl+L 清屏\n可用管道：cat ~/about.txt | grep TypeScript\n简写：ll, la, about\n本站是只读虚拟文件系统，不连接真实服务器。'
  },
  en: {
    heading: 'AVAILABLE COMMANDS',
    footer: 'Tab to autocomplete · ↑/↓ for command history · Ctrl+L to clear\nTry a pipeline: cat ~/about.txt | grep TypeScript\nAliases: ll, la, about\nThis is a read-only virtual filesystem with no connection to a real server.'
  }
};

const aliases = {
  ll: ['ls', '-l'],
  la: ['ls', '-a'],
  l: ['ls'],
  more: ['less'],
  open: ['cat'],
  about: ['cat', '~/about.txt']
};
const ALL_COMMANDS = [...Object.keys(COMMAND_HELP_ZH), ...Object.keys(aliases)].sort();
const PIPE_COMMANDS = new Set(['ls', 'cat', 'less', 'head', 'tail', 'grep', 'echo', 'tree', 'find', 'history', 'wc', 'sort', 'uniq', 'pwd', 'whoami', 'hostname', 'date', 'uname', 'resume']);

const output = (text = '', extra = {}) => ({ kind: 'text', text: String(text), ...extra });
const error = text => output(text, { kind: 'error' });
const parentPath = path => path.slice(0, path.lastIndexOf('/')) || '/';
const basename = path => path.split('/').filter(Boolean).at(-1) || '/';
const formatPath = path => path === HOME ? '~' : path.startsWith(HOME + '/') ? '~' + path.slice(HOME.length) : path;
const utf8Length = text => new TextEncoder().encode(text).length;

function normalizePath(value, cwd) {
  let path = String(value || '');
  if (path === '~') path = HOME;
  else if (path.startsWith('~/')) path = HOME + path.slice(1);
  if (!path.startsWith('/')) path = cwd + '/' + path;
  const parts = [];
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return '/' + parts.join('/');
}

function tokenize(line) {
  const stages = [[]];
  let token = '', quote = '', started = false, escaped = false;
  const push = () => {
    if (started) stages.at(-1).push(token);
    token = ''; started = false;
  };
  for (const char of line) {
    if (escaped) {
      token += char; started = true; escaped = false; continue;
    }
    if (char === '\\' && quote !== "'") { escaped = true; started = true; continue; }
    if (quote) {
      if (char === quote) quote = '';
      else token += char;
      continue;
    }
    if (char === '"' || char === "'") { quote = char; started = true; continue; }
    if (char === '|') {
      push();
      if (!stages.at(-1).length) throw new Error('shell: empty pipeline stage');
      stages.push([]); continue;
    }
    if (';&<>'.includes(char)) throw new Error('shell: this read-only terminal does not support redirection or control operators');
    if (/\s/.test(char)) push();
    else { token += char; started = true; }
  }
  if (quote || escaped) throw new Error('shell: incomplete quote or escape');
  push();
  if (stages.length > 1 && !stages.at(-1).length) throw new Error('shell: incomplete pipeline');
  if (stages.length > 8) throw new Error('shell: maximum 8 pipeline stages');
  return stages;
}

function parseOptions(args, allowed, longOptions = {}) {
  const flags = new Set(), operands = [];
  let options = true;
  for (const arg of args) {
    if (options && arg === '--') { options = false; continue; }
    if (options && arg.startsWith('--')) {
      const flag = longOptions[arg];
      if (!flag) throw new Error('invalid option: ' + arg);
      flags.add(flag);
    } else if (options && arg.startsWith('-') && arg.length > 1) {
      for (const char of arg.slice(1)) {
        if (!allowed.includes(char)) throw new Error('invalid option: -' + char);
        flags.add(char);
      }
    } else operands.push(arg);
  }
  return { flags, operands };
}

function parseCountArgs(args, command) {
  let count = 10; const operands = [];
  let options = true;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (options && arg === '--') options = false;
    else if (options && (arg === '-n' || arg === '--lines')) count = Number(args[++i]);
    else if (options && arg.startsWith('--lines=')) count = Number(arg.slice(8));
    else if (options && /^-n?\d+$/.test(arg)) count = Number(arg.replace(/^-n?/, ''));
    else if (options && arg.startsWith('-') && arg !== '-') throw new Error(command + ': invalid option: ' + arg);
    else operands.push(arg);
  }
  if (!Number.isInteger(count) || count < 0 || count > MAX_LINES) throw new Error(command + ': invalid line count');
  return {count, operands};
}
const grepOptions = {'--ignore-case': 'i', '--line-number': 'n', '--invert-match': 'v', '--recursive': 'r', '--fixed-strings': 'F'};

function splitLines(text) {
  if (!text) return [];
  const clean = text.replace(/\r\n/g, '\n');
  return (clean.endsWith('\n') ? clean.slice(0, -1) : clean).split('\n').slice(0, MAX_LINES);
}

function quoteArg(value) {
  return /[\s"'\\|;&<>]/.test(value) ? '"' + value.replace(/["\\]/g, '\\$&') + '"' : value;
}

function wildcardMatch(name, pattern) {
  // Simple glob matching (no regular-expression evaluation or backtracking).
  let ni = 0, pi = 0, star = -1, resume = 0;
  while (ni < name.length) {
    if (pi < pattern.length && (pattern[pi] === '?' || pattern[pi] === name[ni])) { ni++; pi++; }
    else if (pattern[pi] === '*') { star = pi++; resume = ni; }
    else if (star !== -1) { pi = star + 1; ni = ++resume; }
    else return false;
  }
  while (pattern[pi] === '*') pi++;
  return pi === pattern.length;
}

export class Shell {
  constructor(tree = {}, { language = 'zh' } = {}) {
    this.language = language === 'en' ? 'en' : 'zh';
    this.home = HOME;
    this.cwd = HOME;
    this.previousCwd = HOME;
    this.history = [];
    this.tree = new Map();
    for (const [path, entry] of Object.entries(tree)) {
      if (entry && (entry.type === 'file' || entry.type === 'dir')) {
        this.tree.set(normalizePath(path, '/'), { ...entry, content: entry.type === 'file' ? String(entry.content ?? '') : undefined });
      }
    }
    for (const path of ['/', '/home', HOME]) this.tree.set(path, { type: 'dir', ...this.tree.get(path) });
    for (const path of [...this.tree.keys()]) {
      let p = path;
      while (p !== '/') {
        p = parentPath(p);
        if (!this.tree.has(p)) this.tree.set(p, { type: 'dir' });
      }
    }
  }
  displayPath(path = this.cwd) { return formatPath(path); }
  resolve(path) { return normalizePath(path, this.cwd); }
  entry(path) {
    const item = this.tree.get(path);
    if (!item) return null;
    return {
      ...item, name: basename(path), path,
      mode: item.type === 'dir' ? 'dr-xr-xr-x' : '-r--r--r--',
      size: item.type === 'dir' ? 0 : Number.isSafeInteger(item.byteLength) && item.byteLength >= 0 ? item.byteLength : utf8Length(item.content)
    };
  }
  children(path, all = false) {
    return [...this.tree.keys()]
      .filter(p => p !== path && parentPath(p) === path && (all || !basename(p).startsWith('.')))
      .map(p => this.entry(p))
      .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name, 'en'));
  }
  file(command, path) {
    const absolute = this.resolve(path);
    const item = this.entry(absolute);
    if (!item) throw new Error(command + ': ' + path + ': No such file or directory');
    if (item.type !== 'file') throw new Error(command + ': ' + path + ': Is a directory');
    return item;
  }
  inputFiles(command, operands, stdin) {
    if (!operands.length) {
      if (stdin !== undefined) return stdin;
      throw new Error(command + ': missing file operand');
    }
    return operands.map(p => p === '-' && stdin !== undefined ? stdin : this.file(command, p).content).join('\n');
  }
  listing(args = []) {
    const { flags, operands } = parseOptions(args, 'alh', { '--all': 'a', '--long': 'l', '--human-readable': 'h' });
    const paths = operands.length ? operands : ['.'];
    const groups = [];
    for (const operand of paths) {
      const path = this.resolve(operand);
      const entry = this.entry(path);
      if (!entry) throw new Error('ls: cannot access ' + operand + ': No such file or directory');
      let entries = entry.type === 'dir' ? this.children(path, flags.has('a')) : [entry];
      if (entry.type === 'dir' && flags.has('a')) {
        entries = [
          { ...this.entry(path), name: '.' },
          { ...this.entry(parentPath(path)), name: '..' },
          ...entries
        ];
      }
      groups.push({ path, entries });
    }
    const long = flags.has('l');
    const format = item => {
      const displaySize = flags.has('h') && item.size >= 1024 ? (item.size / 1024).toFixed(1) + 'K' : String(item.size);
      return long
        ? item.mode + '  ' + SHELL_HOST + '  ' + displaySize.padStart(6) + '  ' + item.name + (item.type === 'dir' ? '/' : '')
        : item.name + (item.type === 'dir' ? '/' : '');
    };
    const text = groups.map(group => (groups.length > 1 ? formatPath(group.path) + ':\n' : '') + (long ? 'total ' + group.entries.length + '\n' : '') + group.entries.map(format).join(long ? '\n' : '  ')).join('\n\n');
    return output(text, { kind: 'listing', long, human: flags.has('h'), entries: groups.flatMap(group => group.entries), groups, path: groups[0].path });
  }
  // Identify only the indexed document bodies that a valid read command can
  // actually consume. Directory/list/find operations need metadata, not bodies;
  // pipelines and recursive grep follow the same path resolution as execute().
  requiredDocumentIds(line) {
    const source = String(line ?? '').trim();
    if (!source || source.length > MAX_INPUT) return [];
    const ids = new Set();
    try {
      const stages = tokenize(source).map(([command, ...args]) =>
        Object.hasOwn(aliases, command) ? [...aliases[command], ...args] : [command, ...args]);
      if (stages.length > 1 && stages.some(([command]) => !PIPE_COMMANDS.has(command))) return [];
      const include = (operand, recursive, hasStdin) => {
        if (operand === '-' && hasStdin) return;
        const path = this.resolve(operand);
        const item = this.tree.get(path);
        if (item?.type === 'file' && item.docId) ids.add(item.docId);
        else if (recursive && item?.type === 'dir') {
          const prefix = path === '/' ? '/' : path + '/';
          for (const [filePath, entry] of this.tree) {
            if (filePath.startsWith(prefix) && entry.type === 'file' && entry.docId) ids.add(entry.docId);
          }
        }
      };
      stages.forEach(([command, ...args], index) => {
        // Commands that only display help never consume source files.
        if (args.length === 1 && args[0] === '--help') return;
        let operands = [], recursive = false;
        switch (command) {
          case 'cat':
          case 'less': operands = parseOptions(args, 'n', {'--number':'n'}).operands; break;
          case 'head':
          case 'tail': operands = parseCountArgs(args, command).operands; break;
          case 'wc': operands = parseOptions(args, 'lwc', {'--lines':'l', '--words':'w', '--bytes':'c'}).operands; break;
          case 'sort': operands = parseOptions(args, 'ru', {'--reverse':'r', '--unique':'u'}).operands; break;
          case 'uniq': operands = args; break;
          case 'grep': {
            const parsed = parseOptions(args, 'invrF', grepOptions);
            if (!parsed.operands.length) return;
            recursive = parsed.flags.has('r');
            operands = parsed.operands.slice(1);
            if (!operands.length && recursive && index === 0) operands = ['.'];
            break;
          }
          default: return;
        }
        for (const operand of operands) include(operand, recursive, index > 0);
      });
    } catch { return []; }
    return [...ids];
  }
  execute(argv, stdin) {
    let [command, ...args] = argv;
    const language = this.language === 'en' ? 'en' : 'zh';
    const COMMAND_HELP = language === 'en' ? COMMAND_HELP_EN : COMMAND_HELP_ZH;
    if (Object.hasOwn(aliases, command)) [command, ...args] = [...aliases[command], ...args];
    if (!command) return output();
    if (args.length === 1 && args[0] === '--help' && Object.hasOwn(COMMAND_HELP, command)) return output(COMMAND_HELP[command]);
    switch (command) {
      case 'help':
        if (args.length) return Object.hasOwn(COMMAND_HELP, args[0]) ? output(COMMAND_HELP[args[0]]) : Object.hasOwn(aliases, args[0]) ? output('alias ' + args[0] + ' = ' + aliases[args[0]].join(' ')) : error('Unknown command: ' + args[0]);
        return output(HELP_TEXT[language].heading + '\n\n' + Object.entries(COMMAND_HELP).map(([name, description]) => name.padEnd(11) + description).join('\n') + '\n\n' + HELP_TEXT[language].footer);
      case 'man':
        if (!args.length) return error('man: specify a command (try help)');
        return this.execute(['help', args[0]], stdin);
      case 'ls': return this.listing(args);
      case 'cd': {
        if (args.length > 1) return error('cd: too many arguments');
        const path = args[0] === '-' ? this.previousCwd : this.resolve(args[0] || '~');
        const item = this.entry(path);
        if (!item) return error('cd: ' + args[0] + ': No such file or directory');
        if (item.type !== 'dir') return error('cd: ' + args[0] + ': Not a directory');
        this.previousCwd = this.cwd;
        this.cwd = path;
        return output([args[0] === '-' ? path : '', item.description || ''].filter(Boolean).join('\n'));
      }
      case 'pwd': return output(this.cwd);
      case 'cat':
      case 'less': {
        const { flags, operands } = parseOptions(args, 'n', { '--number': 'n' });
        const text = this.inputFiles(command, operands, stdin);
        const content = flags.has('n') ? splitLines(text).map((line, i) => String(i + 1).padStart(6) + '  ' + line).join('\n') : text;
        if (operands.length === 1 && operands[0] !== '-') return output(content, { kind: 'file', path: this.resolve(operands[0]), entry: this.entry(this.resolve(operands[0])) });
        return output(content);
      }
      case 'head':
      case 'tail': {
        const {count, operands} = parseCountArgs(args, command);
        const lines = splitLines(this.inputFiles(command, operands, stdin));
        return output((command === 'head' ? lines.slice(0, count) : count ? lines.slice(-count) : []).join('\n'));
      }
      case 'grep': {
        const { flags, operands } = parseOptions(args, 'invrF', grepOptions);
        if (!operands.length) return error('grep: missing search pattern');
        let [needle, ...paths] = operands;
        if (flags.has('i')) needle = needle.toLowerCase();
        const files = [];
        if (!paths.length && stdin !== undefined) files.push({ path: '', content: stdin });
        else if (!paths.length && !flags.has('r')) return error('grep: specify a file or pipe input');
        else {
          if (!paths.length) paths = ['.'];
          for (const operand of paths) {
            if (operand === '-' && stdin !== undefined) { files.push({ path: '', content: stdin }); continue; }
            const path = this.resolve(operand);
            const item = this.entry(path);
            if (!item) return error('grep: ' + operand + ': No such file or directory');
            if (item.type === 'file') files.push(item);
            else if (flags.has('r')) files.push(...[...this.tree.keys()].filter(p => p.startsWith(path === '/' ? '/' : path + '/') && this.tree.get(p).type === 'file').map(p => this.entry(p)));
            else return error('grep: ' + operand + ': Is a directory');
          }
        }
        const results = [];
        for (const file of files) for (const [index, line] of splitLines(file.content).entries()) {
          const match = (flags.has('i') ? line.toLowerCase() : line).includes(needle);
          if (match !== flags.has('v')) {
            const prefix = (files.length > 1 || flags.has('r')) && file.path ? formatPath(file.path) + ':' : '';
            results.push(prefix + (flags.has('n') ? index + 1 + ':' : '') + line);
          }
        }
        return output(results.join('\n'));
      }
      case 'tree': {
        const { flags, operands } = parseOptions(args, 'a', { '--all': 'a' });
        if (operands.length > 1) return error('tree: too many arguments');
        const path = this.resolve(operands[0] || '.');
        const entry = this.entry(path);
        if (!entry) return error('tree: ' + operands[0] + ': No such file or directory');
        const lines = [formatPath(path)];
        const visit = (folder, prefix) => {
          const children = this.children(folder, flags.has('a'));
          children.forEach((child, i) => {
            const last = i === children.length - 1;
            lines.push(prefix + (last ? '└── ' : '├── ') + child.name + (child.type === 'dir' ? '/' : ''));
            if (child.type === 'dir') visit(child.path, prefix + (last ? '    ' : '│   '));
          });
        };
        if (entry.type === 'dir') visit(path, '');
        return output(lines.join('\n'));
      }
      case 'find': {
        let pathArg = '.', pattern = '*', type = '';
        let i = 0;
        if (args[0] && !args[0].startsWith('-')) pathArg = args[i++];
        while (i < args.length) {
          const arg = args[i++];
          if (arg === '-name' && i < args.length) pattern = args[i++];
          else if (arg === '-type' && i < args.length) type = args[i++];
          else return error('find: unsupported option: ' + arg);
        }
        if (type && !['d', 'f'].includes(type)) return error('find: -type must be f or d');
        const path = this.resolve(pathArg);
        if (!this.entry(path)) return error('find: ' + pathArg + ': No such file or directory');
        const items = [...this.tree.keys()].filter(p => p === path || p.startsWith(path === '/' ? '/' : path + '/')).sort();
        return output(items.filter(p => wildcardMatch(basename(p), pattern) && (!type || this.tree.get(p).type === (type === 'f' ? 'file' : 'dir'))).map(formatPath).join('\n'));
      }
      case 'wc': {
        const { flags, operands } = parseOptions(args, 'lwc', { '--lines': 'l', '--words': 'w', '--bytes': 'c' });
        const text = this.inputFiles(command, operands, stdin);
        const lines = splitLines(text).length;
        const words = text.trim() ? text.trim().split(/\s+/).length : 0;
        const bytes = utf8Length(text);
        return output([!flags.size || flags.has('l') ? lines : null, !flags.size || flags.has('w') ? words : null, !flags.size || flags.has('c') ? bytes : null].filter(v => v !== null).join('  ') + (operands.length ? '  ' + operands.join(' ') : ''));
      }
      case 'sort': {
        const { flags, operands } = parseOptions(args, 'ru', { '--reverse': 'r', '--unique': 'u' });
        let lines = splitLines(this.inputFiles(command, operands, stdin)).sort((a, b) => a.localeCompare(b, 'en'));
        if (flags.has('r')) lines.reverse();
        if (flags.has('u')) lines = [...new Set(lines)];
        return output(lines.join('\n'));
      }
      case 'uniq': {
        const lines = splitLines(this.inputFiles(command, args, stdin));
        return output(lines.filter((line, i) => i === 0 || line !== lines[i - 1]).join('\n'));
      }
      case 'echo': {
        return output(args.join(' '));
      }
      case 'whoami': return output('guest');
      case 'hostname': return output(SHELL_HOST);
      case 'date': return output(new Date().toString());
      case 'uname': return output(args.includes('-a') ? 'WebLinux ' + SHELL_HOST + ' 1.0 browser virtual-shell read-only (not a real OS)' : 'WebLinux');
      case 'history': return output(this.history.map((line, i) => String(i + 1).padStart(4) + '  ' + line).join('\n'));
      case 'resume': return this.execute(['cat', HOME + '/about.txt'], stdin);
      case 'download': {
        if (args.length && args[0] !== 'resume' && this.resolve(args[0]) !== HOME + '/about.txt') return error('download: only the public resume is available for download');
        const item = this.file(command, HOME + '/about.txt');
        return output(item.content, { kind: 'download', path: item.path });
      }
      case 'theme': {
        const theme = args[0] || 'toggle';
        if (args.length > 1 || !['light', 'dark', 'toggle'].includes(theme)) return error('Usage: theme [light|dark|toggle]');
        return output('', { kind: 'theme', theme });
      }
      case 'clear': return output('', { kind: 'clear' });
      default: return error(command + ': command not found. Type help for available commands.');
    }
  }
  run(line) {
    const source = String(line ?? '').trim();
    if (!source) return output();
    if (source.length > MAX_INPUT) return error('shell: command is too long');
    this.history.push(source);
    try {
      const stages = tokenize(source);
      let result;
      if (stages.length > 1) {
        for (const [command] of stages) {
          const expanded = Object.hasOwn(aliases, command) ? aliases[command][0] : command;
          if (!PIPE_COMMANDS.has(expanded)) return error('shell: ' + command + ' is not available in pipelines');
        }
      }
      for (const stage of stages) {
        result = this.execute(stage, result?.text);
        if (result.kind === 'error') return result;
      }
      if (stages.length > 1) return output(result.text);
      return result;
    } catch (exception) {
      return error(exception instanceof Error ? exception.message : String(exception));
    }
  }
  complete(line = '') {
    const source = String(line);
    if (source.length > MAX_INPUT) return [];
    // Extract the current token while respecting quotes and backslash escapes.
    let current = '', start = 0, quote = '', escaped = false, stageStart = 0;
    let hasCommand = false;
    for (let i = 0; i < source.length; i++) {
      const char = source[i];
      if (escaped) { current += char; escaped = false; continue; }
      if (char === '\\' && quote !== "'") { escaped = true; continue; }
      if (quote) {
        if (char === quote) quote = '';
        else current += char;
        continue;
      }
      if (char === '"' || char === "'") { quote = char; continue; }
      if (char === '|') { current = ''; start = i + 1; stageStart = i + 1; hasCommand = false; continue; }
      if (/\s/.test(char)) {
        if (current || start < i) hasCommand = true;
        current = '';
        start = i + 1;
      } else current += char;
    }
    const prefix = source.slice(0, start);
    if (!hasCommand) return ALL_COMMANDS.filter(command => command.startsWith(current)).map(command => prefix + command);
    let command;
    try { command = tokenize(source.slice(stageStart, start).trim())[0][0]; }
    catch { return []; }
    if (command === 'theme') return ['light', 'dark', 'toggle'].filter(value => value.startsWith(current)).map(value => prefix + value);
    if (command === 'help' || command === 'man') return ALL_COMMANDS.filter(value => value.startsWith(current)).map(value => prefix + value);
    if (current === '~') return [prefix + '~/'];
    if (command === 'cd' && ['.', '..'].includes(current)) return [prefix + current + '/'];
    const slash = current.lastIndexOf('/');
    const base = slash === -1 ? '' : current.slice(0, slash + 1);
    const partial = slash === -1 ? current : current.slice(slash + 1);
    const dir = this.resolve(base || '.');
    if (this.entry(dir)?.type !== 'dir') return [];
    const candidates = this.children(dir, partial.startsWith('.')).filter(entry => entry.name.startsWith(partial) && (command !== 'cd' || entry.type === 'dir'));
    return candidates.map(entry => prefix + quoteArg(base + entry.name + (entry.type === 'dir' ? '/' : '')));
  }
}
