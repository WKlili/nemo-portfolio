// Local UI copy. Shell command syntax, file names and the nickname never change.
import { RESUME_FILENAME } from './identity.js';

export const messages = {
  zh: {
    home: '回到个人网站首页', helpTitle: '列出可用命令', themeTitle: '切换配色',
    language: '切换语言', main: '交互式终端简历', guestSession: '访客会话',
    portfolio: '个人简历', filesystem: '只读文件系统 · Web Shell',
    terminal: '终端', output: '命令输出', command: '终端命令',
    placeholder: '输入命令…', runTitle: '执行命令', suggestions: '命令补全建议',
    try: '试试', clickFile: '或点击文件', run: '执行', complete: '补全', history: '历史', clear: '清屏',
    download: '下载 ↓',
    footer: '为好奇的人而建。',
    darkMode: '深色模式', lightMode: '浅色模式', matches: '补全建议：',
    openDirectory: '进入目录 ', readFile: '阅读 ', downloaded: '已生成 ' + RESUME_FILENAME,
    shellError: 'shell: 无法执行此命令'
  },
  en: {
    home: 'Return to home', helpTitle: 'Show available commands', themeTitle: 'Toggle color theme',
    language: 'Language', main: 'Interactive terminal résumé', guestSession: 'guest session',
    portfolio: 'portfolio', filesystem: 'read-only filesystem · web shell',
    terminal: 'Terminal', output: 'Command output', command: 'Terminal command',
    placeholder: 'Enter a command…', runTitle: 'Run command', suggestions: 'Command completion suggestions',
    try: 'try', clickFile: 'or click a file', run: 'run', complete: 'complete', history: 'history', clear: 'clear',
    download: 'download ↓',
    footer: 'Built for curious people.',
    darkMode: 'dark mode', lightMode: 'light mode', matches: 'matches:',
    openDirectory: 'Open directory ', readFile: 'Read ', downloaded: 'Created ' + RESUME_FILENAME,
    shellError: 'shell: unable to execute this command'
  }
};
