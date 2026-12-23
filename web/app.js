/* 影音库 — a media-wall front end for copyparty. Talks to the stock copyparty HTTP API only. */
(() => {
'use strict';

const ROOT = 'media';                       // volume holding the shared folder
const STATE_URL = '/.wallstate/state.json'; // favourites + playback positions, shared between devices
const PAGE = 90;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const canHover = matchMedia('(hover: hover)').matches;

const VX = new Set('mp4 mkv webm mov m4v avi ts flv wmv mpg mpeg m2ts rmvb 3gp ogv'.split(' '));
const IX = new Set('jpg jpeg png gif webp bmp avif heic tif tiff'.split(' '));
const AX = new Set('mp3 flac m4a aac ogg opus wav wma ape'.split(' '));

/* ---------- icons ---------- */
const IC = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
  film: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M7.5 4.5v15M16.5 4.5v15M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21"/>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="m4 18 5.5-5 4 3.5 3-2.5 4 3.5"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.500 15.400 12 20 12 20z"/>',
  folder: '<path d="M3 7.500a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13.500a7.600 7.600 0 0 0 0-3l1.900-1.500-2-3.400-2.300.9a7.600 7.600 0 0 0-2.600-1.500L14 2.500h-4l-.4 2.500a7.600 7.600 0 0 0-2.600 1.500l-2.300-.9-2 3.400 1.900 1.500a7.600 7.600 0 0 0 0 3l-1.900 1.500 2 3.400 2.300-.9a7.600 7.600 0 0 0 2.600 1.500l.4 2.500h4l.4-2.500a7.600 7.600 0 0 0 2.600-1.500l2.300.9 2-3.400z"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.500-4.500L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.500 4.500L20 16"/><path d="M20 20v-4h-4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.1"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  chevl: '<path d="m15 6-6 6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  sort: '<path d="M7 5v14M7 19l-3-3M7 19l3-3M17 19V5M17 5l-3 3M17 5l3 3"/>',
  lock: '<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  out: '<path d="M15 4.500h3.500a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500H15"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  dl: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 19.500h14"/>',
  up: '<path d="M12 16V5M7.500 9 12 4.500 16.500 9M5 19.500h14"/>',
  trash: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500"/>',
  mini: '<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><rect x="12" y="12" width="6" height="5" rx="1" class="f"/>',
  max: '<rect x="4.500" y="4.500" width="15" height="15" rx="2"/>',
  fs: '<path d="M4.500 9.500v-5h5M19.500 9.500v-5h-5M4.500 14.500v5h5M19.500 14.500v5h-5"/>',
  tile: '<rect x="3.500" y="3.500" width="7.500" height="7.500" rx="1.500"/><rect x="13" y="3.500" width="7.500" height="7.500" rx="1.500"/><rect x="3.500" y="13" width="7.500" height="7.500" rx="1.500"/><rect x="13" y="13" width="7.500" height="7.500" rx="1.500"/>',
  vol: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  pause: '<path d="M8 5.500v13M16 5.500v13"/>',
  playo: '<path d="M7.500 5.500v13l11-6.500z"/>',
  ext: '<path d="M14 4.500h5.500V10M19.500 4.500 11 13M17.500 13.500v5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1h5"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  file: '<path d="M6.500 3.500h7l4.500 4.500v12.500h-11.500z"/><path d="M13.500 3.500V8H18"/>',
  edit: '<path d="M4.500 19.500h4l10-10-4-4-10 10z"/><path d="m13 7 4 4"/>',
  move: '<path d="M3 7.500a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9.500 13.500h6M13 11l2.500 2.500L13 16"/>',
  copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500V6a1.500 1.500 0 0 0-1.500-1.500H6A1.500 1.500 0 0 0 4.500 6v8A1.500 1.500 0 0 0 6 15.500h2.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  sel: '<rect x="4" y="4" width="16" height="16" rx="3.500"/><path d="m8 12.500 3 3 5-6"/>',
  zip: '<path d="M6.500 3.500h7l4.500 4.500v12.500h-11.500z"/><path d="M11 4v2M11 8v2M11 12v2M11 16v2"/>',
  link: '<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3-3a4.500 4.500 0 0 0-6.400-6.400l-1.200 1.200"/><path d="M14 10a4.500 4.500 0 0 0-6.400 0l-3 3a4.500 4.500 0 0 0 6.400 6.400l1.200-1.200"/>',
  back10: '<path d="M4 12.500a8 8 0 1 0 8-8"/><path d="M12.500 1.200v6.600l-5-3.300z" fill="currentColor" stroke="none"/><text x="12" y="15.400" font-size="7.500" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none">10</text>',
  fwd10: '<path d="M20 12.500a8 8 0 1 1-8-8"/><path d="M11.500 1.200v6.600l5-3.300z" fill="currentColor" stroke="none"/><text x="12" y="15.400" font-size="7.500" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none">10</text>',
  grab: '<path d="M12 3v18M3 12h18M9.500 5.500 12 3l2.500 2.500M9.500 18.500 12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500M18.500 9.500 21 12l-2.500 2.500"/>',
  memo: '<path d="M4.500 12.500a7.500 7.500 0 1 0 2.300-5.400L4.200 9.500"/><path d="M4.200 4.700v4.800H9M12 8.500v4.300l3 1.700"/>',
  mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="m15.500 9.500 5 5M20.500 9.500l-5 5"/>',
  pip: '<rect x="3" y="4.500" width="18" height="15" rx="2.500"/><path d="m7.500 8.500 5.500 4.500M13 9v4H8.500"/>',
  send: '<path d="M21 3 10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5z"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5c-2.400-2.500-3.600-5.300-3.600-8.500s1.200-6 3.600-8.500z"/>',
  pc: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  tablet: '<rect x="4.5" y="2.5" width="15" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  more: '<circle cx="5.500" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="18.500" cy="12" r="1.300"/>',
};
const ico = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24">${IC[n] || ''}</svg>`;
const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4.500v15l13-7.500z"/></svg>';

/* ---------- formatting ---------- */
function fmtDur(s) {
  s = Math.max(0, Math.round(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
}
function fmtLong(s) {
  s = Math.round(s || 0);
  if (s < 60) return s + ' 秒';
  const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60);
  return h ? h + ' 小时' + (m ? ' ' + m + ' 分钟' : '') : m + ' 分钟';
}
function fmtSize(n) {
  if (!n) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0;
  while (n >= 1024 && i < 4) { n /= 1024; i++; }
  return (n >= 100 || i === 0 ? Math.round(n) : n.toFixed(1)) + ' ' + u[i];
}
function fmtDate(ts) {
  if (!ts) return '';
  const d = new Date(ts * 1000);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/* ---------- settings + synced state ---------- */
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
const SET = Object.assign({ solo: true, hover: true, auto: true, poster: false, card: 240 }, lsGet('wall.set', {}));
const saveSet = () => lsSet('wall.set', SET);

/* ---------- language: the UI is written in Chinese and translated in place when English is chosen ---------- */
const LANG = SET.lang === 'zh' || SET.lang === 'en' ? SET.lang : ((navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en');
const I18N = (() => {
  const D = {
    '影音库': 'Media Wall', '输入访问密码，进入你的私人影音墙': 'Enter the access password to open your private media wall', '访问密码': 'Access password', '显示密码': 'Show password', '进 入': 'Enter',
    '文件服务由 copyparty 提供': 'File service powered by copyparty', '密码不正确': 'Wrong password', '密码不正确（连续输错多次会被服务器暂时封禁）': 'Wrong password (too many wrong attempts get you banned by the server for a while)', '无法连接服务器，请稍后再试': 'Cannot reach the server, please try again later',
    '互传': 'Transfer', '在自己的设备之间传文字和文件，或发布到公共中心': 'Send text and files between your devices, or post to the shared board', '本设备': 'This device', '修改本设备的名称': 'Rename this device', '发到哪里': 'Send to',
    '公共中心': 'Shared board', '所有设备都能看到': 'Visible on every device', '在线': 'Online', '从列表里移除': 'Remove from the list', '复制地址': 'Copy address', '地址已复制': 'Address copied',
    '在手机、平板或另一台电脑的浏览器里打开这台电脑的局域网地址（管理页面上有）并登录，它就会自动出现在这里。': 'Open this computer’s LAN address (shown on the control page) in the browser of a phone, tablet or another computer and log in: it then appears here by itself.',
    '在手机、平板或另一台电脑的浏览器里打开': 'In the browser of a phone, tablet or another computer, open', '并登录，它就会自动出现在这里。': 'and log in: it then appears here by itself.',
    '添加文件': 'Add files', '隐藏内容': 'Hide text', '发出后默认不显示文字，点眼睛按钮才显示，适合账号这类信息': 'The text stays hidden until the eye button is pressed; meant for things like account details', '发送': 'Send', '发布到公共中心': 'Post to the shared board',
    '输入要共享的文字；也可以把文件拖进来，或直接粘贴截图': 'Type the text to share; you can also drop files here or paste a screenshot', '发给我的': 'Sent to me', '我发出的': 'Sent by me', '发给本设备': 'To this device', '发给': 'To',
    '内容已隐藏，点眼睛按钮显示；不显示也可以直接复制': 'Hidden. Press the eye button to show it; Copy works without showing it', '复制': 'Copy', '复制这一行': 'Copy this line', '显示 / 隐藏内容': 'Show / hide the text', '打包下载': 'Download as zip', '移除': 'Remove',
    '这里还没有内容': 'Nothing here yet', '在上面输入文字或添加文件，发到公共中心或某台设备': 'Type some text or add files above, then send to the shared board or to a device', '内容保存在运行服务的那台电脑上，登录过的设备都能看到': 'Kept on the computer that runs the service; every logged-in device can see it',
    '这里暂时用不了': 'Not available here', '服务器的配置里需要一个可写的 /.wallstate 目录': 'The server configuration needs a writable /.wallstate volume', '已复制': 'Copied', '复制失败，请手动选中文字复制': 'Could not copy; please select the text and copy it yourself',
    '先输入文字或添加文件': 'Type some text or add a file first', '已发布到公共中心': 'Posted to the shared board', '已删除': 'Deleted', '查看': 'Show', '刚刚': 'just now', '本设备的名称': 'Name of this device', '保存': 'Save',
    '其他设备在“互传”里看到的就是这个名称。': 'This is the name other devices see under “Transfer”.', '网络中断': 'connection lost', '文件没有保存下来': 'the files were not stored',
    '首页': 'Home', '视频': 'Videos', '图片': 'Images', '音乐': 'Music', '收藏': 'Favourites', '文件夹': 'Folders', '目录': 'Library', '退出登录': 'Log out',
    '搜索影片、图片、音乐…': 'Search videos, images, music…', '清除': 'Clear', '重新扫描媒体库': 'Reload library', '设置': 'Settings', '已看完': 'Watched', '详情': 'Details', '取消收藏': 'Remove favourite', '文件': 'file',
    '服务器正在建立媒体索引，暂时只显示部分内容；稍后点右上角的刷新按钮即可看到全部。': 'The server is still indexing your media, so only part of it is shown. Use the reload button at the top right in a moment to see everything.',
    '继续观看': 'Continue watching', '最新入库': 'Just added', '播放': 'Play', '全部': 'All', '最近添加': 'Recently added', '我的收藏': 'My favourites', '最新图片': 'Latest images',
    '媒体库是空的': 'The library is empty', '把视频、图片或音乐放进共享文件夹，再点右上角的刷新': 'Put videos, images or music into the shared folder, then press reload at the top right', '欢迎': 'Welcome', '没有找到视频或图片': 'No videos or images found', '可以在“文件夹”里浏览全部文件': 'Browse all files under “Folders”',
    '（根目录）': '(top level)', '清晰度': 'Resolution', '未知': 'Unknown', '时长': 'Duration', '10 分钟以内': 'Under 10 min', '10–60 分钟': '10–60 min', '1 小时以上': 'Over 1 hour', '年份': 'Year', '格式': 'Format', '无': 'None',
    '观看状态': 'Status', '未观看': 'Unwatched', '观看中': 'In progress', '最早添加': 'Oldest first', '名称': 'Name', '文件大小': 'File size', '最近观看': 'Last watched',
    '只看收藏': 'Favourites only', '清除筛选': 'Clear filters', '横版': 'Landscape', '海报': 'Poster', '卡片大小': 'Card size', '试试调整筛选条件或搜索词': 'Try changing the filters or the search words', '其他文件': 'Other files',
    '还没有收藏': 'No favourites yet', '把鼠标移到任意卡片上，点心形按钮即可收藏': 'Hover any card and press the heart to add it', '搜索': 'Search', '没有找到相关内容': 'Nothing found', '换个关键词试试': 'Try different words',
    '全部文件': 'All files', '无法打开这个文件夹': 'Cannot open this folder', '它可能已被移动或删除': 'It may have been moved or deleted', '取消全选': 'Select none', '全选': 'Select all', '重命名': 'Rename', '移动到': 'Move to', '复制到': 'Copy to', '下载': 'Download', '删除': 'Delete', '完成': 'Done',
    '新建文件夹': 'New folder', '上传': 'Upload', '多选管理': 'Select', '打包下载': 'Download as zip', '媒体目录': 'Libraries', '经典界面': 'Classic UI', '添加媒体目录': 'Add a library', '这个文件夹是空的': 'This folder is empty', '把文件拖到这里，或点“上传”': 'Drop files here, or press “Upload”',
    '取消': 'Cancel', '这里没有子文件夹': 'No subfolders here', '这一层不能存放文件，请进入下面的某个目录。': 'Files cannot be stored at this level; open one of the libraries below.', '影音库会扫描下面这些目录里的全部文件：': 'The wall scans every file in these libraries:', '（共享文件夹本身）': '(the shared folder itself)',
    '添加或移除目录': 'Adding or removing libraries', '在管理页面里操作。管理页面只能在运行服务的那台电脑上打开：双击': 'is done on the control page, which only opens on the computer that runs the service: double-click the', '图标，或者在那台电脑上点下面的按钮。': 'app, or press the button below on that computer.',
    '其他设备打不开管理页面——否则任何知道密码的人都能把那台电脑上的私人文件夹共享出来。': 'Other devices cannot open the control page — otherwise anyone who knows the password could share private folders of that computer.', '打开管理页面（仅本机）': 'Open the control page (this computer only)', '服务管理（仅本机）': 'Service control (this computer only)', '知道了': 'Got it',
    '没有权限执行这个操作': 'You do not have permission to do this', '创建': 'Create', '名称不能包含斜杠': 'Names cannot contain slashes', '复制到这里': 'Copy here', '移动到这里': 'Move here', '删除确认': 'Confirm delete',
    '打开': 'Open', '移动到…': 'Move to…', '复制到…': 'Copy to…', '打开所在文件夹': 'Show in folder', '不支持直接拖入文件夹，请拖入文件': 'Folders cannot be dropped; drop files instead',
    '只让当前窗口出声': 'Sound from the active window only', '自动播放下一集': 'Autoplay next episode', '鼠标悬停时预览': 'Preview on hover', '播放记录': 'Watch history', '导出播放记录和收藏': 'Export history and favourites', '导入播放记录和收藏': 'Import history and favourites', '清除观看记录': 'Clear watch history',
    '媒体目录（添加 / 移除）': 'Libraries (add / remove)', '经典界面（上传 / 管理）': 'Classic UI (upload / manage)', '观看记录已清除': 'Watch history cleared',
    '文件名': 'File name', '位置': 'Location', '大小': 'Size', '修改时间': 'Modified', '分辨率': 'Resolution', '视频编码': 'Video codec', '音频编码': 'Audio codec', '帧率': 'Frame rate', '标题': 'Title', '艺术家': 'Artist', '专辑': 'Album', '文件指纹': 'Fingerprint',
    '关闭': 'Close', '查看': 'View', '继续播放': 'Resume', '从头播放': 'Start over', '删除文件': 'Delete file', '上一个': 'Previous', '下一个': 'Next', '缩小到右侧': 'Shrink to the right edge', '铺满页面 / 还原': 'Fill page / restore', '全屏': 'Fullscreen',
    '浏览器无法播放这个文件': 'The browser cannot play this file', '浏览器不支持这种图片格式。': 'The browser does not support this image format.',
    '浏览器不支持它的封装或编码格式（常见于 HEVC、AC3/DTS 音轨、AVI、RMVB 等）。可以下载后用本地播放器打开，或复制链接到 IINA / VLC / Infuse 中播放。': 'The browser does not support its container or codec (common with HEVC, AC3/DTS audio, AVI, RMVB…). Download it and use a local player, or copy the link into IINA / VLC / Infuse.',
    '复制链接': 'Copy link', '这个浏览器不支持全屏': 'This browser does not support fullscreen', '这个浏览器不支持多窗口全屏，已改为平铺': 'This browser cannot put several windows fullscreen; tiled them instead',
    '平铺所有窗口': 'Tile all windows', '平铺': 'Tile', '全部缩小到右侧': 'Shrink all to the right edge', '全部缩小': 'Shrink all', '所有窗口一起全屏播放': 'Play all windows fullscreen together', '退出全屏': 'Exit fullscreen', '多窗口全屏': 'Fullscreen all',
    '当前：只有选中的窗口出声（点击切换为全部出声）': 'Now: only the active window has sound (click for sound from all)', '当前：所有窗口同时出声（点击切换）': 'Now: all windows have sound (click to switch)', '单窗口出声': 'Solo sound', '全部出声': 'All sound',
    '全部播放 / 暂停': 'Play / pause all', '全部暂停': 'Pause all', '全部播放': 'Play all', '关闭所有窗口': 'Close all windows', '链接已复制': 'Link copied', '只有选中的窗口出声': 'Only the active window has sound', '所有窗口同时出声': 'All windows have sound',
    '已加入收藏': 'Added to favourites', '已取消收藏': 'Removed from favourites', '刷新失败，请检查网络': 'Reload failed, check the network', '排序方式': 'Sort by', '无法连接服务器': 'Cannot reach the server', '请确认服务已启动，然后刷新页面': 'Make sure the service is running, then reload the page',
    '导入失败：这不是有效的播放记录文件': 'Import failed: this is not a valid history file', '导入失败：文件里没有播放记录': 'Import failed: the file has no history in it', '收藏': 'Favourite', '切换语言': 'Switch language',
    '分享链接…': 'Share link…', '分享': 'Share', '生成分享链接': 'Create a share link', '有效期': 'Expires after', '1 小时': '1 hour', '1 天': '1 day', '7 天': '7 days', '永久': 'Never', '生成链接': 'Create link',
    '分享链接已生成': 'Share link created', '查看和撤销已有的分享链接 →': 'See and revoke existing share links →', '管理分享链接': 'Manage share links', '请手动复制链接': 'Please copy the link by hand',
    '一次只能分享一个文件夹，或者同一文件夹里的若干文件': 'Share one folder at a time, or several files from the same folder', '一次分享的文件必须在同一个文件夹里': 'Files shared together must be in the same folder',
    '快退 10 秒': 'Back 10 seconds', '快进 10 秒': 'Forward 10 seconds', '播放 / 暂停': 'Play / pause', '静音 / 取消静音': 'Mute / unmute', '音量': 'Volume', '播放速度': 'Playback speed', '画中画': 'Picture in picture', '按住拖动窗口': 'Hold to drag the window', '回到记忆点（还没有记录）': 'Back to the remembered position (none yet)', '这个视频还没有记忆点': 'No remembered position for this video yet',
    '在新的浏览器窗口中播放': 'Play in a new browser window', '浏览器拦截了新窗口，请允许本站弹出窗口': 'The browser blocked the new window; please allow pop-ups for this site', '点击打开声音': 'Click for sound', '找不到这个视频': 'This video was not found', '它可能已被移动或删除，或者服务器还在建立索引': 'It may have been moved or deleted, or the server is still indexing',
    '特别篇': 'Specials', '看到': 'Watched to', '全部剧集': 'All episodes', '找不到这部剧': 'This series was not found',
    '服务器没有开启分享功能': 'sharing is not enabled on the server', '服务器正在建立索引，请稍后再试': 'the server is still indexing, try again in a moment',
  };
  D['收藏'] = 'Favourites';
  const dur = s => s.replace(/(\d+) 小时/g, '$1 h').replace(/(\d+) 分钟/g, '$1 min').replace(/(\d+) 秒/g, '$1 s');
  const kind = { '视频': 'videos', '图片': 'images', '音乐': 'music' }, tr = x => D[x] || x, pl = (n, w) => n + ' ' + w + (String(n) === '1' ? '' : 's');
  const R = [
    [/^(\d+) (分钟|小时|天)前(在线)?$/, m => (m[3] ? 'Online ' : '') + m[1] + ({ '分钟': ' min', '小时': ' h', '天': ' d' })[m[2]] + ' ago'],
    [/^(\d{4}-\d\d-\d\d)在线$/, m => 'Online ' + m[1]],
    [/^刚刚在线$/, () => 'Online just now'],
    [/^发给 (.+)$/, m => 'Send to ' + m[1]],
    [/^已发给 (.+)$/, m => 'Sent to ' + m[1]],
    [/^「(.*)」发来了新内容$/, m => '“' + m[1] + '” sent you something'],
    [/^收到 (\d+) 条新内容$/, m => m[1] + ' new items for this device'],
    [/^共 (\d+) 条，文件占用 (.+)$/, m => pl(m[1], 'item') + ', files take ' + m[2]],
    [/^(发送|删除)失败：(.*)$/, m => (m[1] === '发送' ? 'Could not send: ' : 'Could not delete: ') + tr(m[2])],
    [/^将删除这条内容(?:和它的 (\d+) 个文件)?，所有设备上都会消失。此操作无法撤销。$/, m => 'This deletes the item' + (m[1] ? ' and its ' + pl(m[1], 'file') : '') + ' on every device. It cannot be undone.'],
    [/^(?:\d+ 小时(?: \d+ 分钟)?|\d+ 分钟|\d+ 秒)$/, m => dur(m[0])],
    [/^(\d+ 小时(?: \d+ 分钟)?|\d+ 分钟|\d+ 秒)（([\d:]+)）$/, m => dur(m[1]) + ' (' + m[2] + ')'],
    [/^剩余 (.+)$/, m => dur(m[1]) + ' left'],
    [/^已看到 ([\d:]+)(?:，剩余 (.+))?$/, m => 'Watched to ' + m[1] + (m[2] ? ', ' + dur(m[2]) + ' left' : '')],
    [/^从 ([\d:]+) 继续$/, m => 'Resume from ' + m[1]],
    [/^已从 ([\d:]+) 继续播放$/, m => 'Resumed from ' + m[1]],
    [/^回到记忆点 ([\d:]+)$/, m => 'Back to the remembered position ' + m[1]],
    [/^已回到记忆点 ([\d:]+)$/, m => 'Back at ' + m[1]],
    [/^缩放到页面的 (\d\/\d)$/, m => 'Resize to ' + m[1] + ' of the page'],
    [/^已选 (\d+) 项$/, m => m[1] + ' selected'],
    [/^(\d+) 项$/, m => pl(m[1], 'item')],
    [/^(\d+(?: \/ \d+)?) (部|张|首)$/, m => m[1] + ' ' + ({ '部': 'videos', '张': 'images', '首': 'tracks' })[m[2]]],
    [/^第 (\d+) 集$/, m => 'Episode ' + m[1]],
    [/^第 (\d+) 季$/, m => 'Season ' + m[1]],
    [/^共 (\d+) 集$/, m => pl(m[1], 'episode')],
    [/^“(.*)” · (\d+) 个结果$/, m => '“' + m[1] + '” · ' + pl(m[2], 'result')],
    [/^(.+)（可多选）$/, m => tr(m[1]) + ' (pick any)'],
    [/^没有符合条件的(视频|图片|音乐)$/, m => 'No matching ' + kind[m[1]]],
    [/^还没有(视频|图片|音乐)$/, m => 'No ' + kind[m[1]] + ' yet'],
    [/^(\d+) 个文件夹(?:，(\d+) 个文件)?$/, m => pl(m[1], 'folder') + (m[2] ? ', ' + pl(m[2], 'file') : '')],
    [/^(\d+) 个文件$/, m => pl(m[1], 'file')],
    [/^(移动|复制)(?:「(.*)」| (\d+) 项)到…$/, m => (m[1] === '移动' ? 'Move ' : 'Copy ') + (m[3] ? m[3] + ' items' : '“' + m[2] + '”') + ' to…'],
    [/^已为 (\d+) 个改名或移动过的文件找回播放记录$/, m => 'Recovered the records of ' + pl(m[1], 'renamed or moved file')],
    [/^已导出 (\d+) 条播放记录、(\d+) 个收藏$/, m => 'Exported ' + pl(m[1], 'watch record') + ' and ' + pl(m[2], 'favourite')],
    [/^共 (\d+) 条，导入 (\d+) 条(?:，其余 (\d+) 条无效或比本机的旧，已跳过)?(?:；有 (\d+) 个文件的记录自动匹配到了新位置)?$/, m => m[1] + ' in the file, ' + m[2] + ' imported' + (m[3] ? ', ' + m[3] + ' skipped (invalid or older than what is here)' : '') + (m[4] ? '; ' + pl(m[4], 'file') + ' matched to a new location' : '')],
    [/^已创建 (.+)$/, m => 'Created ' + m[1]],
    [/^创建失败：(.*)$/, m => 'Could not create: ' + tr(m[1])],
    [/^已重命名为 (.+)$/, m => 'Renamed to ' + m[1]],
    [/^重命名失败：(.*)$/, m => 'Could not rename: ' + tr(m[1])],
    [/^已(复制|移动|删除) (\d+) 项$/, m => ({ '复制': 'Copied ', '移动': 'Moved ', '删除': 'Deleted ' })[m[1]] + pl(m[2], 'item')],
    [/^已上传 (\d+) 个文件$/, m => 'Uploaded ' + pl(m[1], 'file')],
    [/^上传完成，(\d+) 个失败$/, m => 'Upload finished, ' + m[1] + ' failed'],
    [/^正在上传 (\d+) \/ (\d+)：(.*)$/, m => 'Uploading ' + m[1] + ' / ' + m[2] + ': ' + m[3]],
    [/^正在下载 (\d+) 项，浏览器可能会询问是否允许下载多个文件$/, m => 'Downloading ' + m[1] + ' items; the browser may ask to allow several downloads'],
    [/^媒体库已刷新，共 (\d+) 个文件$/, m => 'Library reloaded, ' + pl(m[1], 'file')],
    [/^(\d+) 个窗口$/, m => pl(m[1], 'window')],
    [/^为(?:「(.*)」| (\d+) 个文件)生成一个链接。拿到链接的人不需要密码就能打开，但只能看到被分享的内容。$/, m => 'Create a link for ' + (m[2] ? m[2] + ' files' : '“' + m[1] + '”') + '. Anyone who has the link can open it without a password, and sees only what was shared.'],
    [/^(?:这个链接将在(.+)后失效。|这个链接长期有效，直到你撤销它。)它只在能访问到这台服务器的网络里有效（通常是同一个 Wi-Fi 或局域网）。$/, m => (m[1] ? 'This link stops working after ' + tr(m[1]).toLowerCase() + '. ' : 'This link works until you revoke it. ') + 'It only works where this server can be reached (usually the same Wi-Fi or LAN).'],
    [/^生成失败：(.*)$/, m => 'Could not create the link: ' + tr(m[1])],
    [/^将永久删除(?:「(.*)」| (\d+) 项)(（其中文件夹会连同里面的全部内容一起删除）)?。此操作无法撤销。$/, m => 'This permanently deletes ' + (m[2] ? m[2] + ' items' : '“' + m[1] + '”') + (m[3] ? ' (folders are deleted together with everything inside them)' : '') + '. It cannot be undone.'],
  ];
  const SUB = [['：已经在这个文件夹里', ': already in this folder'], ['：不能放进它自己里面', ': cannot be put inside itself'], ['：没有权限执行这个操作', ': no permission'], [/ 等 (\d+) 项失败/, ' … $1 failed in total'], [/；/g, '; ']];
  const CJK = /[㐀-鿿]/, SKIP = '.meta .t, .frow .fn, .hero h1, .hero .m .nt, .wt, .dpanel h2, .tops, .crumbs a:not(:first-child), .pfr span:not(.tr), [data-nt], script, style, textarea';
  function text(s) {
    const k = s.trim(); if (!k || !CJK.test(k)) return null;
    let r = D[k];
    if (r == null) for (const [re, fn] of R) { const m = re.exec(k); if (m) { r = fn(m); break; } }
    if (r == null) { let x = k; for (const [a, b] of SUB) x = x.replace(a, b); if (x !== k) r = x; }
    return r == null ? null : s.replace(k, () => r);
  }
  function node(n) {
    if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest(SKIP)) return; const r = text(n.nodeValue); if (r != null) n.nodeValue = r; return; }
    if (n.nodeType !== 1 || n.matches(SKIP)) return;
    for (const a of ['title', 'placeholder']) { const v = n.getAttribute(a); if (v) { const r = text(v); if (r != null) n.setAttribute(a, r); } }
    for (let c = n.firstChild; c; c = c.nextSibling) node(c);
  }
  function start() {
    document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-CN';
    if (LANG !== 'en') return;
    document.title = D['影音库'];
    node(document.body);
    new MutationObserver(ms => {
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(node);
        else if (m.type === 'characterData') node(m.target);
        else if (m.target.nodeType === 1 && !m.target.closest(SKIP)) { const v = m.target.getAttribute(m.attributeName); if (v) { const r = text(v); if (r != null) m.target.setAttribute(m.attributeName, r); } }
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder'] });
  }
  return { start, t: s => LANG === 'en' ? (text(s) || s) : s };
})();
I18N.start();
function switchLang() { SET.lang = LANG === 'en' ? 'zh' : 'en'; saveSet(); WM.saveAll(); pushState(true); location.reload(); }
const langBtn = cls => `<button class="${cls}" data-act="lang" title="切换语言">${LANG === 'en' ? '中文' : 'EN'}</button>`;


const ST = lsGet('wall.state', { fav: {}, pos: {} });
ST.fav = ST.fav || {}; ST.pos = ST.pos || {};
let pushT = 0, syncOff = false, dirtyState = false;
const isFav = p => !!(ST.fav[p] && ST.fav[p].on);
const getPos = p => { const x = ST.pos[p]; return x && (x.t > 0 || x.done) ? x : null; };
function stOf(it) { const x = getPos(it.p); return !x ? 0 : x.done ? 2 : 1; }
function pct(it) { const x = getPos(it.p); return !x ? 0 : x.done ? 100 : x.d ? clamp(x.t / x.d * 100, 0, 100) : 0; }
function setFav(p, on) { const o = ST.fav[p] || {}; ST.fav[p] = { on: on ? 1 : 0, ts: Date.now(), id: o.id, sz: o.sz }; stateDirty(); if (on && !o.id) queueId(p); }
function setPos(p, t, d, done) { const o = ST.pos[p] || {}; ST.pos[p] = { t: Math.floor(t || 0), d: Math.floor(d || 0), done: done ? 1 : 0, ts: Date.now(), id: o.id, sz: o.sz }; stateDirty(); if (!o.id) queueId(p); }
const recOn = (k, r) => !!r && (k === 'fav' ? !!r.on : r.t > 0 || !!r.done);
function stateDirty() {
  lsSet('wall.state', ST); dirtyState = true;
  clearTimeout(pushT); pushT = setTimeout(pushState, 4000);
}
function cleanRec(k, r) {
  if (!r || typeof r !== 'object' || typeof r.ts !== 'number' || !isFinite(r.ts)) return null;
  const o = k === 'fav' ? { on: r.on ? 1 : 0, ts: r.ts } : { t: Math.max(0, Math.floor(+r.t || 0)), d: Math.max(0, Math.floor(+r.d || 0)), done: r.done ? 1 : 0, ts: r.ts };
  if (typeof r.id === 'string' && r.id.length < 80) o.id = r.id;
  if (typeof r.sz === 'number' && r.sz > 0) o.sz = r.sz;
  return o;
}
function mergeState(r) {
  let n = 0;
  if (!r || typeof r !== 'object') return n;
  for (const k of ['fav', 'pos']) {
    const a = r[k]; if (!a || typeof a !== 'object') continue;
    for (const p of Object.keys(a)) {
      if (p === '__proto__' || p.length > 2000) continue;
      const x = cleanRec(k, a[p]);
      if (x && (!ST[k][p] || x.ts > ST[k][p].ts)) { ST[k][p] = x; n++; }
    }
  }
  lsSet('wall.state', ST);
  return n;
}
// several browser windows can be open at once: take over what the others record
addEventListener('storage', e => {
  if (e.key !== 'wall.state' || !e.newValue) return;
  let r; try { r = JSON.parse(e.newValue); } catch (x) { return; }
  const ch = new Set();
  for (const k of ['fav', 'pos']) for (const p of Object.keys((r && r[k]) || {})) {
    const x = cleanRec(k, r[k][p]);
    if (x && p !== '__proto__' && (!ST[k][p] || x.ts > ST[k][p].ts)) { ST[k][p] = x; ch.add(p); }
  }
  if (ch.size && ch.size < 50) ch.forEach(patchCards);
});
async function pullState() {
  if (syncOff) return;
  try {
    const r = await fetch(STATE_URL + '?t=' + Date.now(), { credentials: 'same-origin', cache: 'no-store' });
    if (r.ok) mergeState(await r.json());
    else if (r.status === 403 || r.status === 401) syncOff = true;
  } catch (e) { /* offline: keep local copy */ }
}
async function pushState(quick) {
  if (syncOff || !dirtyState) return;
  dirtyState = false;
  if (!quick) await pullState();
  try {
    const r = await fetch(STATE_URL, { method: 'PUT', credentials: 'same-origin', keepalive: !!quick, headers: { Replace: '1', 'Content-Type': 'application/json' }, body: JSON.stringify(ST) });
    if (r.status === 403 || r.status === 401) syncOff = true;
  } catch (e) { dirtyState = true; }
}
addEventListener('pagehide', () => { WM.saveAll(); pushState(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { WM.saveAll(); pushState(true); } });

/* ---------- library ---------- */
const S = { items: [], map: new Map(), user: '', perms: [], indexing: false, q: '', view: '', dir: '', f: {}, sort: {}, tops: [], selMode: false, sel: new Set(), dirPerms: [], roots: [], shows: [], showOf: new Map(), show: '', part: {} };
const THIS_YEAR = new Date().getFullYear();

function mk(p, url, sz, ts, tags) {
  const name = p.slice(p.lastIndexOf('/') + 1), dot = name.lastIndexOf('.');
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
  const base = dot > 0 ? name.slice(0, dot) : name;
  const dir = p.slice(0, p.lastIndexOf('/'));
  const rel = dir.length > ROOT.length ? dir.slice(ROOT.length + 1) : '';
  const t = tags || {};
  let w = 0, h = 0;
  const rm = /^(\d+)x(\d+)/.exec(t.res || ''); if (rm) { w = +rm[1]; h = +rm[2]; }
  const ym = /(?:^|[^\d])((?:19|20)\d{2})(?![\dxXpP×])/.exec(base);
  const year = ym && +ym[1] <= THIS_YEAR + 1 ? +ym[1] : 0;
  return {
    p, url, name, base, ext, dir, rel, sz: sz || 0, ts: ts || 0,
    title: (/\s/.test(base) ? base : base.replace(/[._]+/g, ' ')).replace(/\s*[(（\[]\s*(?:19|20)\d{2}\s*[)）\]]\s*$/, '').trim() || name,
    kind: VX.has(ext) ? 'v' : IX.has(ext) ? 'i' : AX.has(ext) ? 'a' : 'o',
    top: rel ? rel.split('/')[0] : '', dur: +t['.dur'] || 0, w, h, year,
    vc: t.vc || '', ac: t.ac || '', fps: +t['.fps'] || 0, artist: t.artist || '', album: t.album || '', tt: t.title || '',
    lc: name.toLowerCase(), poster: '', hid: false,
  };
}
function resLabel(it) {
  const { w, h } = it;
  if (!w) return '';
  if (h >= 2000 || w >= 3800) return '4K';
  if (h >= 1400 || w >= 2500) return '2K';
  if (h >= 1000 || w >= 1900) return '1080P';
  if (h >= 700 || w >= 1260) return '720P';
  return 'SD';
}
const thumb = it => it.kind === 'v' ? (it.poster || it.url) + '?th=jf3' : it.kind === 'i' ? it.url + '?th=jf3' : '';

class AuthErr extends Error {}
async function ls(dirp) {
  const r = await fetch('/' + enc(dirp) + '/?ls', { credentials: 'same-origin', cache: 'no-store' });
  if (r.status === 403 || r.status === 401) throw new AuthErr('auth');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  if (!(r.headers.get('content-type') || '').includes('json')) throw new AuthErr('auth');
  return r.json();
}
function fromLs(dirp, e) {
  const href = e.href.split('?')[0];
  let nm; try { nm = decodeURIComponent(href); } catch (x) { nm = href; }
  return mk(dirp + '/' + nm, '/' + enc(dirp) + '/' + href, e.sz, e.ts, e.tags);
}
async function crawl() {
  const out = [], queue = [ROOT]; let seen = 0;
  const work = async () => {
    while (queue.length && seen < 500) {
      const d = queue.shift(); seen++;
      try {
        const j = await ls(d);
        for (const x of j.dirs || []) { try { queue.push(d + '/' + decodeURIComponent(x.href.replace(/\/$/, ''))); } catch (e) { /* skip */ } }
        for (const x of j.files || []) out.push(fromLs(d, x));
      } catch (e) { if (e instanceof AuthErr) throw e; }
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  return out;
}
async function loadLib() {
  let items = null;
  try {
    const r = await fetch('/' + ROOT + '/?srch', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ q: 'name like *', n: 200000 }) });
    if (r.ok) {
      const j = await r.json(); items = [];
      for (const h of j.hits || []) {
        let p; try { p = decodeURIComponent(h.rp); } catch (e) { continue; }
        if (p.startsWith(ROOT + '/')) items.push(mk(p, '/' + h.rp, h.sz, h.ts, h.tags));
      }
    }
  } catch (e) { /* fall through to crawling */ }
  S.indexing = !items;
  if (!items) items = await crawl();

  // local artwork: "<video name>.jpg", "<video name>-poster.jpg", or poster/cover/folder.jpg next to a lone video
  const imgs = new Map(), vcount = new Map();
  for (const it of items) {
    if (it.kind === 'i') imgs.set(it.dir + '/' + it.base.toLowerCase(), it);
    else if (it.kind === 'v') vcount.set(it.dir, (vcount.get(it.dir) || 0) + 1);
  }
  for (const it of items) {
    if (it.kind !== 'v') continue;
    const b = it.dir + '/' + it.base.toLowerCase();
    let im = imgs.get(b) || imgs.get(b + '-poster') || imgs.get(b + '.poster') || imgs.get(b + '-thumb');
    if (!im && vcount.get(it.dir) === 1) im = imgs.get(it.dir + '/poster') || imgs.get(it.dir + '/cover') || imgs.get(it.dir + '/folder');
    if (im) { it.poster = im.url; im.hid = true; }
  }
  S.items = items;
  S.map = new Map(items.map(i => [i.p, i]));
  S.shows = SHOWS.find(items); S.showOf = new Map();
  for (const sh of S.shows) for (const i of sh.items) S.showOf.set(i.p, sh);
  S.tops = Array.from(new Set(items.map(i => i.top).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'zh'));
}
function under(dirp, max) {
  const pre = dirp + '/', out = [];
  for (const it of S.items) {
    if ((it.kind === 'v' || (it.kind === 'i' && !it.hid)) && it.p.startsWith(pre)) { out.push(it); if (out.length >= max) break; }
  }
  return out;
}

/* ---------- series: one card for all episodes, found by folder and file names (no online lookup) ---------- */
// In folders for series ("电视剧", "综艺", "动漫", "TV"…) the videos of one folder belong together. Elsewhere, so that films are
// never lumped together, only names with a clear episode number (S01E02, EP02, 第2集) are grouped.
// The headset app (Shows.kt) uses the same rules. Older Safari has no lookbehind: the expressions are made at run time, and without them nothing is grouped.
const SHOWS = (() => {
  const R = (s, f) => new RegExp(s, f || '');
  const NUM = '[0-9一二三四五六七八九十百零两]+', r = String.raw;
  let X;
  try {
    X = {
      top: R(r`剧(?!场)|综艺|动漫|动画|番|纪录|\b(?:tv|series|shows?|anime|variety|documentar(?:y|ies))\b`, 'i'),
      film: R(r`^(?:电影|剧场版|movies?|films?)$`, 'i'),
      se: R(r`(?<![a-z0-9])s(\d{1,2})[ ._-]*ep?(\d{1,4})(?!\d)`, 'i'),
      sx: R(r`(?<![a-z0-9])(\d{1,2})x(\d{2,3})(?![a-z0-9])`, 'i'),
      ep: R(r`(?<![a-z0-9])(?:ep[ ._-]?(\d{1,4})|e(\d{2,4}))(?![a-z0-9])`, 'i'),
      cn: R(r`第\s*(${NUM})\s*[集话話期回]`),
      cnAll: R(r`^第\s*(${NUM})\s*[集话話期回]$`),
      weak: [R(r`^\s*(\d{1,3})(?=[\s._\-\]】、]|$)`), R(r`[\[【](\d{1,3})(?:v\d|\s*end)?[\]】]`, 'i'), R(r`\s-\s(\d{1,3})(?!\d|[a-zA-Z])`), R(r`(?<![\d.])(\d{1,3})\s*$`)],
      date: R(r`(?<!\d)(20\d{2})[-._]?(0[1-9]|1[0-2])[-._]?(0[1-9]|[12]\d|3[01])(?!\d)`),
      season: R(r`(?<![a-z0-9])(?:s|season[ ._-]*)(\d{1,2})(?![a-z0-9])|第\s*(${NUM})\s*季`, 'i'),
      sub: R(r`^(?:s\d{1,2}|season[ ._-]*\d+|第.{1,3}[季期集]|specials?|sps?|extras?|ova|oad|正片|花絮.*|番外.*|特典.*|彩蛋.*|加更.*|(?:19|20)\d{2}年?|\d{1,2})$`, 'i'),
      cut: R(r`(?<=.)(?:[\[【(（]|[ ._-]s\d{1,2}(?![a-z])|[ ._-]season[ ._-]*\d|第\s*${NUM}\s*季|[ ._-](?:19|20)\d{2}(?!\d)|(?<!\d)\d{3,4}[pi](?![a-z])|全\s*${NUM}\s*[集期]|[ ._-](?:4k|web-?dl|web-?rip|blu-?ray|hdtv|complete)(?![a-z]))`, 'i'),
      tech: R(r`[ ._\-\[【(（]*(?<![a-z0-9])(?:\d{3,4}[pi]|4k|web-?dl|web-?rip|blu-?ray|hdtv)(?![a-z0-9])`, 'i'),
      year: R(r`(?<!\d)((?:19|20)\d{2})(?!\d|[pi])`, 'g'),
      lead: R(r`^\s*[\[【]([^\]】]*)[\]】]\s*[._-]*`),
      cjk: R(r`[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]`),
      two: R(r`^([^a-zA-Z]*[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af][^a-zA-Z]*?)[ ·-]+[a-zA-Z]{2,}.*$`),
      word: R(r`[\p{L}\p{N}]`, 'u'),
    };
  } catch (e) { return { find: () => [], natural: (a, b) => a.localeCompare(b, 'zh', { numeric: true }) }; }

  function number(s) {
    if (/^\d+$/.test(s)) return +s;
    let total = 0, cur = 0;
    for (const c of s) {
      if (c === '百') { total += Math.max(cur, 1) * 100; cur = 0; } else if (c === '十') { total += Math.max(cur, 1) * 10; cur = 0; }
      else if (c === '两') cur = 2; else if (c !== '零') cur = /\d/.test(c) ? cur * 10 + +c : '一二三四五六七八九'.indexOf(c) + 1;
    }
    return total + cur;
  }
  const strip = s => s.replace(/[._\s]+/g, ' ').replace(/^[ \-–|｜:：]+|[ \-–|｜:：]+$/g, '');
  const before = (s, re) => { const m = re.exec(s); return m ? s.slice(0, m.index) : s; };
  const tidy = s => strip(before(s, X.tech));             // dots to spaces, and nothing from the first technical tag on
  // "善意的竞争[全16集].Friendly.Rivalry.S01.2025.1080p" -> "善意的竞争"
  function clean(name) {
    let s = name, m; const tags = [];
    while ((m = X.lead.exec(s))) { tags.push(m[1]); s = s.slice(m[0].length); }
    const rest = before(s, X.cut);
    // the name itself may be in brackets: "[组名][剧名][01]", "[剧名] English Name"
    const inTags = tags.filter(t => X.cjk.test(t) && !/字幕|组|\./.test(t)).pop();
    s = !X.word.test(rest) ? inTags || (tags.length > 1 ? tags[1] : tags[0]) || name : inTags && !X.cjk.test(rest) ? inTags : rest;
    s = strip(s);
    m = X.two.exec(s); if (m) s = m[1].replace(/^[ \-·]+|[ \-·]+$/g, '');
    return s || name;
  }
  function strong(b) {
    let m;
    if ((m = X.se.exec(b))) return { season: +m[1], ep: +m[2], at: m.index };
    if ((m = X.cn.exec(b))) return { season: null, ep: number(m[1]), at: m.index, named: true };
    if ((m = X.ep.exec(b))) return { season: null, ep: +(m[1] || m[2]), at: m.index };
    if ((m = X.sx.exec(b))) return { season: +m[1], ep: +m[2], at: m.index };
    return null;
  }
  const seasonIn = s => { const m = X.season.exec(s || ''); return m ? number(m[1] || m[2]) : null; };
  const prefix = (b, m) => { const p = m ? b.slice(0, m.at) : ''; return X.word.test(p) ? clean(p) : null; };
  // numbers inside a name compare as numbers, and 上 / 中 / 下 in this order
  function natural(a, b) {
    let i = 0, j = 0;
    const D = /\d/, run = (s, k) => /^\d+/.exec(s.slice(k))[0];
    while (i < a.length && j < b.length) {
      if (D.test(a[i]) && D.test(b[j])) {
        const x = run(a, i), y = run(b, j), p = x.replace(/^0+/, ''), q = y.replace(/^0+/, '');
        const c = p.length - q.length || (p < q ? -1 : p > q ? 1 : 0);
        if (c) return c;
        i += x.length; j += y.length;
      } else {
        const x = '上中下'.indexOf(a[i]), y = '上中下'.indexOf(b[j]), c = x >= 0 && y >= 0 ? x - y : a.charCodeAt(i) - b.charCodeAt(j);
        if (c) return c;
        i++; j++;
      }
    }
    return (a.length - i) - (b.length - j);
  }
  function groupBy(l, f) { const m = new Map(); for (const x of l) { const k = f(x); if (m.has(k)) m.get(k).push(x); else m.set(k, [x]); } return m; }

  function locate(it, mixed) {
    const base = it.base, m = strong(base), rel = it.rel.split('/').slice(1);   // without the top folder
    let n = rel.length;
    while (n > 1 && X.sub.test(rel[n - 1])) n--;
    const dn = n ? rel[n - 1] : null, own = prefix(base, m);
    const byDir = dn != null && !mixed && !X.film.test(dn) && (X.top.test(it.top) || (!!m && own == null));
    const title = byDir ? clean(dn) : own;
    if (title == null) return null;
    const sub = rel.slice(n), last = sub[sub.length - 1];
    const season = [m && m.season, ...sub.slice().reverse().map(seasonIn), seasonIn(dn), seasonIn(base)].find(x => x != null);
    // subfolders that say something other than the season become a group of their own
    const part = last && seasonIn(last) == null && last !== '正片' && !X.cnAll.test(last) ? last : null;
    let ep = m ? m.ep : null;
    if (ep == null && byDir) for (const re of X.weak) { const w = re.exec(base); if (w) { ep = +w[1]; break; } }
    const d = X.date.exec(base), named = byDir ? dn : base;
    let label = null;                                       // its own name where the number alone does not say it: "第1期上 某某来了"
    if (m && m.named) label = tidy(base.slice(m.at));
    else if (ep == null) { const b = base.trim(); label = tidy(b.toLowerCase().startsWith(title.toLowerCase()) ? b.slice(title.length) : b) || tidy(base); }
    const y = Array.from(named.matchAll(X.year)).find(q => q.index > 0);
    return { it, title, byDir, dir: byDir ? [ROOT, it.top].concat(rel.slice(0, n)).join('/') : null, year: y ? +y[1] : 0,
      seasoned: seasonIn(named) != null || !!(m && m.season != null), ep: { it, season: season == null ? 1 : season, part, ep, date: d ? +(d[1] + d[2] + d[3]) : 0, label } };
  }

  function find(items) {
    const vids = items.filter(i => i.kind === 'v'), mixed = new Set();
    // a folder such as "国产" that holds files of several series is a category, not a series
    for (const [dir, l] of groupBy(vids, i => i.dir)) {
      const names = new Map();
      for (const i of l) { const p = prefix(i.base, strong(i.base)); if (p) names.set(p.toLowerCase(), (names.get(p.toLowerCase()) || 0) + 1); }
      const dt = clean(dir.slice(dir.lastIndexOf('/') + 1)).toLowerCase();
      if (Array.from(names.values()).filter(n => n >= 2).length >= 2 && !Array.from(names.keys()).some(k => k.includes(dt) || dt.includes(k))) mixed.add(dir);
    }
    const found = vids.map(i => locate(i, mixed.has(i.dir))).filter(Boolean), keyOf = f => f.it.top + '/' + f.title.toLowerCase();
    // the same name with different years and no season number: a remake, not another season
    const years = new Map();
    for (const [k, l] of groupBy(found.filter(f => !f.seasoned && f.year), keyOf)) years.set(k, new Set(l.map(f => f.year)).size);
    const art = groupBy(items.filter(i => i.kind === 'i' && /^(poster|cover|folder)$/i.test(i.base)), i => i.dir);
    const out = [], num = (a, b) => a === b ? 0 : a - b;
    for (const [key, l] of groupBy(found, f => { const k = keyOf(f); return years.get(k) > 1 && !f.seasoned && f.year ? k + '/' + f.year : k; })) {
      if (l.length < 2) continue;
      const eps = l.map(f => f.ep).sort((a, b) => !!a.part - !!b.part || num(a.season || Infinity, b.season || Infinity) || natural(a.part || '', b.part || '')
        || num(a.ep == null ? Infinity : a.ep, b.ep == null ? Infinity : b.ep) || a.date - b.date || natural(a.it.lc, b.it.lc));
      const pd = l.map(f => f.dir).filter(Boolean).concat(l[0].dir ? eps.map(e => e.it.dir) : []).find(d => art.has(d));
      const cover = pd ? art.get(pd)[0] : null; if (cover) cover.hid = true;
      const its = eps.map(e => e.it), remake = l[0].year && key.endsWith('/' + l[0].year);
      out.push({ show: true, key, title: remake ? `${l[0].title} (${l[0].year})` : l[0].title, eps, items: its, cover,
        ts: Math.max(...its.map(i => i.ts)), sz: its.reduce((n, i) => n + i.sz, 0), dur: its.reduce((n, i) => n + i.dur, 0),
        year: (its.find(i => i.year) || { year: 0 }).year, parts: new Set(eps.map(partOf)).size });
    }
    return out;
  }
  return { find, natural, clean, number };
})();
const partOf = e => e.part || 's' + e.season;
const showOf = it => S.showOf.get(it.p);
const T = s => I18N.t(s);
const partName = e => e.part || T(e.season ? `第 ${e.season} 季` : '特别篇');
const epName = e => e.label || (e.ep != null ? T(`第 ${e.ep} 集`) : e.it.title);
const epFull = (sh, e) => (sh.parts > 1 ? partName(e) + ' ' : '') + epName(e);
const epOf = (sh, p) => sh.eps.find(e => e.it.p === p);
const fullName = it => { const sh = showOf(it); return sh ? sh.title + ' ' + epFull(sh, epOf(sh, it.p)) : it.title; };
const lastEp = sh => sh.eps.reduce((b, e) => getPos(e.it.p) && (!b || ST.pos[e.it.p].ts > ST.pos[b.it.p].ts) ? e : b, null);
// what to play next: the episode watched last, or the one after it when that was finished
function nextEp(sh) { const e = lastEp(sh); return !e ? sh.eps[0] : getPos(e.it.p).done ? sh.eps[sh.eps.indexOf(e) + 1] || e : e; }
// one card per series. While searching: its name finds the series, words that are only in a file name find that episode
function grouped(list) {
  const out = [], seen = new Set(), ts = S.q.toLowerCase().split(/\s+/);
  for (const it of list) {
    const sh = it.kind === 'v' && showOf(it);
    if (!sh || (S.q && !ts.every(t => sh.title.toLowerCase().includes(t)) && !sh.items.every(matchQ))) out.push(it);
    else if (!seen.has(sh)) { seen.add(sh); out.push(sh); }
  }
  return out;
}

/* ---------- file fingerprints: follow a file through renames and moves ---------- */
// SHA-256 in plain JS: crypto.subtle is unavailable on plain-http LAN addresses.
const SHA_K = (() => {
  const k = [], frac = x => ((x - Math.floor(x)) * 4294967296) >>> 0;
  for (let n = 2; k.length < 64; n++) { let pr = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { pr = false; break; } if (pr) k.push(frac(Math.cbrt(n))); }
  return new Uint32Array(k);
})();
function sha256(d) {
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const l = d.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n), dv = new DataView(m.buffer), w = new Uint32Array(64);
  m.set(d); m[l] = 0x80; dv.setUint32(n - 8, Math.floor(l / 0x20000000)); dv.setUint32(n - 4, (l << 3) >>> 0);
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + w[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10))) >>> 0; }
    let a = H[0], b = H[1], c = H[2], e0 = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) {
      const t1 = (h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) >>> 0;
      const t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (e0 + t1) >>> 0; e0 = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += e0; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return Array.from(H, x => x.toString(16).padStart(8, '0')).join('');
}
// Fingerprint = exact byte size + SHA-256 over the first, middle and last 64 KB (whole file when small).
const FP_CHUNK = 65536, FPC = lsGet('wall.fp', {});
async function fingerprint(it) {
  if (!it || !it.sz) return '';
  const key = it.p + '|' + it.sz + '|' + it.ts;
  if (FPC[key]) return FPC[key];
  const sz = it.sz, C = FP_CHUNK, mid = Math.floor(sz / 2) - C / 2;
  const ranges = sz <= C * 3 ? [[0, sz - 1]] : [[0, C - 1], [mid, mid + C - 1], [sz - C, sz - 1]];
  const parts = []; let total = 0;
  for (const [a, b] of ranges) {
    const r = await fetch(it.url, { credentials: 'same-origin', headers: { Range: 'bytes=' + a + '-' + b } });
    if (r.status !== 206 && !(r.status === 200 && ranges.length === 1)) { try { r.body && r.body.cancel(); } catch (e) { /* ignore */ } return ''; }
    const buf = new Uint8Array(await r.arrayBuffer());
    if (buf.length !== b - a + 1) return '';
    parts.push(buf); total += buf.length;
  }
  const all = new Uint8Array(total); let o = 0; for (const x of parts) { all.set(x, o); o += x.length; }
  const id = sz.toString(36) + '-' + sha256(all).slice(0, 32);
  const keys = Object.keys(FPC); if (keys.length > 4000) for (const k of keys.slice(0, 1000)) delete FPC[k];
  FPC[key] = id; lsSet('wall.fp', FPC);
  return id;
}
const idQueue = []; let idBusy = false;
function queueId(p) { if (!idQueue.includes(p)) idQueue.push(p); if (!idBusy) idWork(); }
async function idWork() {
  idBusy = true;
  while (idQueue.length) {
    const p = idQueue.shift(), it = S.map.get(p);
    if (!it) continue;
    let id = ''; try { id = await fingerprint(it); } catch (e) { /* offline or file gone */ }
    if (!id) continue;
    let ch = false;
    for (const k of ['fav', 'pos']) { const r = ST[k][p]; if (r && (r.id !== id || r.sz !== it.sz)) { r.id = id; r.sz = it.sz; r.ts += 1; ch = true; } }
    if (ch) stateDirty();
    const d = $('#drawer'); if (d && !d.hidden && d.dataset.p === p) showInfo(it);
  }
  idBusy = false;
}
function backfillIds() {
  let n = 0;
  for (const k of ['fav', 'pos']) for (const p in ST[k]) { if (n >= 400) return; const r = ST[k][p]; if (recOn(k, r) && !r.id && S.map.has(p)) { queueId(p); n++; } }
}
// Records whose file is no longer at the saved path: find the same file elsewhere and move the record there.
let rematching = false;
async function rematch(quiet) {
  if (rematching || S.indexing || !S.items.length) return 0;
  rematching = true;
  let moved = 0;
  try {
    const orphans = new Map();
    for (const k of ['fav', 'pos']) for (const p in ST[k]) if (recOn(k, ST[k][p]) && !S.map.has(p)) orphans.set(p, 1);
    if (!orphans.size) return 0;
    const bySize = new Map(), byName = new Map();
    for (const it of S.items) {
      if (!bySize.has(it.sz)) bySize.set(it.sz, []); bySize.get(it.sz).push(it);
      if (!byName.has(it.lc)) byName.set(it.lc, []); byName.get(it.lc).push(it);
    }
    for (const p of orphans.keys()) {
      const recs = ['fav', 'pos'].map(k => ST[k][p]).filter(Boolean), id = (recs.find(r => r.id) || {}).id, sz = (recs.find(r => r.sz) || {}).sz;
      let target = null;
      if (id && sz) {
        for (const c of bySize.get(sz) || []) { let cid = ''; try { cid = await fingerprint(c); } catch (e) { /* skip */ } if (cid === id) { target = c; break; } }
      } else {
        // records saved before fingerprints existed: same file name, and same size or same duration, with exactly one candidate
        const nm = p.slice(p.lastIndexOf('/') + 1).toLowerCase(), pr = ST.pos[p];
        const cs = (byName.get(nm) || []).filter(c => sz ? c.sz === sz : !!(pr && pr.d && c.dur && Math.abs(c.dur - pr.d) <= 1));
        if (cs.length === 1) target = cs[0];
      }
      if (!target) continue;
      const now = Date.now(); let did = false;
      for (const k of ['fav', 'pos']) {
        const r = ST[k][p]; if (!recOn(k, r)) continue;
        const ex = ST[k][target.p];
        if (!recOn(k, ex) || ex.ts < r.ts) { ST[k][target.p] = Object.assign({}, r, { ts: now, sz: target.sz }); if (!r.id) queueId(target.p); did = true; }
        ST[k][p] = k === 'fav' ? { on: 0, ts: now } : { t: 0, d: 0, done: 0, ts: now };
      }
      if (did) moved++;
    }
    if (moved) { stateDirty(); render(); if (!quiet) toast('已为 ' + moved + ' 个改名或移动过的文件找回播放记录'); }
  } finally { rematching = false; }
  return moved;
}
function afterLib() { backfillIds(); rematch().catch(() => {}); }

function exportState() {
  const n = { fav: 0, pos: 0 }, out = { app: 'yingyinku', v: 1, exported: new Date().toISOString(), fav: {}, pos: {} };
  for (const k of ['fav', 'pos']) for (const p in ST[k]) if (recOn(k, ST[k][p])) { out[k][p] = ST[k][p]; n[k]++; }
  const d = new Date(), stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = (LANG === 'en' ? 'media-wall-history-' : '影音库-播放记录-') + stamp + '.json';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('已导出 ' + n.pos + ' 条播放记录、' + n.fav + ' 个收藏');
}
async function importState(file) {
  let j;
  try { j = JSON.parse(await file.text()); } catch (e) { return toast('导入失败：这不是有效的播放记录文件', true); }
  if (!j || typeof j !== 'object' || (typeof j.fav !== 'object' && typeof j.pos !== 'object')) return toast('导入失败：文件里没有播放记录', true);
  const total = Object.keys(j.pos || {}).length + Object.keys(j.fav || {}).length;
  const n = mergeState(j);
  stateDirty();
  const m = await rematch(true).catch(() => 0);
  backfillIds(); render();
  toast('共 ' + total + ' 条，导入 ' + n + ' 条' + (total - n ? '，其余 ' + (total - n) + ' 条无效或比本机的旧，已跳过' : '') + (m ? '；有 ' + m + ' 个文件的记录自动匹配到了新位置' : ''));
}

/* ---------- toasts ---------- */
function toast(msg, err) {
  const el = document.createElement('div');
  el.className = 'toast' + (err ? ' err' : ''); el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), err ? 5000 : 2600);
}

/* ---------- login ---------- */
let loginFails = 0;
function showLogin() {
  $('#boot').hidden = true; $('#app').hidden = true;
  const el = $('#login'); el.hidden = false;
  el.innerHTML = `
    <div class="aur"><i></i><i></i><i></i></div><div class="grid"></div>${langBtn('langb onlogin')}
    <form class="lcard" autocomplete="on">
      <div class="logo">${PLAY}</div>
      <h1>影音库</h1>
      <p>输入访问密码，进入你的私人影音墙</p>
      <div class="field">${ico('lock')}
        <input id="lpw" type="password" name="password" placeholder="访问密码" autocomplete="current-password" autofocus required>
        <button type="button" class="eye" data-act="eye" title="显示密码">${ico('eye')}</button>
      </div>
      <div class="lerr" id="lerr"></div>
      <button class="btn-main" type="submit">进 入</button>
      <div class="lfoot">文件服务由 copyparty 提供</div>
    </form>`;
  const form = $('form', el), pw = $('#lpw'), err = $('#lerr'), btn = $('.btn-main', el);
  setTimeout(() => pw.focus(), 50);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!pw.value || btn.disabled) return;
    btn.disabled = true; err.textContent = '';
    try {
      const fd = new FormData(); fd.append('act', 'login'); fd.append('cppwd', pw.value);
      await fetch('/', { method: 'POST', body: fd, credentials: 'same-origin' });
      const j = await ls(ROOT);
      el.hidden = true; el.innerHTML = '';
      startApp(j);
    } catch (x) {
      btn.disabled = false;
      if (x instanceof AuthErr) {
        loginFails++;
        err.textContent = '密码不正确' + (loginFails >= 3 ? '（连续输错多次会被服务器暂时封禁）' : '');
        form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
        pw.select();
      } else err.textContent = '无法连接服务器，请稍后再试';
    }
  });
}
async function logout() {
  WM.closeAll(); await pushState();
  try { const fd = new FormData(); fd.append('act', 'logout'); await fetch('/', { method: 'POST', body: fd, credentials: 'same-origin' }); } catch (e) { /* ignore */ }
  location.hash = ''; location.reload();
}

/* ---------- shell ---------- */
const NAV = [['home', '首页', 'home'], ['videos', '视频', 'film'], ['images', '图片', 'image'], ['music', '音乐', 'music'], ['fav', '收藏', 'heart'], ['files', '文件夹', 'folder'], ['hub', '互传', 'send']];
function renderSide() {
  const n = { videos: 0, images: 0, music: 0, fav: 0 };
  for (const it of S.items) {
    if (it.kind === 'v') { if (!showOf(it)) n.videos++; } else if (it.kind === 'i' && !it.hid) n.images++; else if (it.kind === 'a') n.music++;
    if (isFav(it.p)) n.fav++;
  }
  n.videos += S.shows.length; n.hub = HUB.unread;
  const cur = S.view === 'search' ? '' : S.view === 'show' ? 'videos' : S.view;
  $('#side').innerHTML = `
    <div class="brand"><div class="logo">${PLAY}</div>影音库</div>
    ${NAV.map(([k, l, i]) => `<a class="nav${cur === k && !(k === 'files' && S.dir) ? ' on' : ''}" href="#/${k}">${ico(i)}<span>${l}</span>${n[k] != null && n[k] ? `<span class="n${k === 'hub' ? ' hot' : ''}">${n[k]}</span>` : ''}</a>`).join('')}
    ${S.tops.length ? `<div class="sep"></div><div class="lab">目录</div><div class="tops">${S.tops.map(t => `<a class="nav${S.view === 'files' && (S.dir === t || S.dir.startsWith(t + '/')) ? ' on' : ''}" href="#/files/${enc(t)}">${ico('folder')}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t)}</span></a>`).join('')}</div>` : ''}
    <div class="grow"></div>
    <div class="who"><div class="av">${esc((S.user || '?').slice(0, 1).toUpperCase())}</div><div class="nm" data-nt>${esc(S.user)}</div><button class="icb" data-act="logout" title="退出登录">${ico('out')}</button></div>`;
}
function renderTop() {
  $('#top').innerHTML = `
    <div class="search">${ico('search')}<input id="q" type="search" placeholder="搜索影片、图片、音乐…" autocomplete="off" spellcheck="false"><button class="icb clr" data-act="clrq" title="清除" hidden>${ico('x')}</button></div>
    <div class="sp"></div>
    ${langBtn('langb')}
    <button class="icb" data-act="reload" title="重新扫描媒体库">${ico('refresh')}</button>
    <button class="icb" data-act="settings" title="设置">${ico('gear')}</button>`;
  const q = $('#q'); let t = 0;
  q.addEventListener('input', () => {
    S.q = q.value.trim(); $('.clr', $('#top')).hidden = !q.value;
    clearTimeout(t); t = setTimeout(() => {
      if (S.q && !['videos', 'images', 'music', 'search'].includes(S.view)) go('#/search');
      else if (!S.q && S.view === 'search') go('#/home');
      else render();
    }, 160);
  });
}
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route() {
  if (PWIN) return;
  const h = decodeURI(location.hash.replace(/^#\/?/, '')) || 'home';
  const i = h.indexOf('/');
  let v = i < 0 ? h : h.slice(0, i), rest = i < 0 ? '' : h.slice(i + 1);
  if (!['home', 'videos', 'images', 'music', 'fav', 'files', 'search', 'hub', 'show'].includes(v)) v = 'home';
  try { rest = decodeURIComponent(rest); } catch (e) { /* keep */ }
  if (v === 'search' && !S.q) v = 'home';
  const changed = v !== S.view || rest !== (v === 'show' ? S.show : S.dir);
  if (changed) { S.selMode = false; S.sel.clear(); }
  S.view = v; S.dir = v === 'files' ? rest.replace(/\/+$/, '') : ''; S.show = v === 'show' ? rest : '';
  closePop(); closeDrawer();
  render();
  if (changed) scrollTo(0, 0);
}
addEventListener('hashchange', route);
addEventListener('scroll', () => $('#top').classList.toggle('sc', scrollY > 8), { passive: true });

let gridIO = null;
function render() {
  if (gridIO) { gridIO.disconnect(); gridIO = null; }
  hoverStop();
  renderSide(); applyLook();
  const v = $('#view');
  v.classList.toggle('selecting', S.selMode && S.view === 'files');
  ({ home: viewHome, videos: () => viewWall('v'), images: () => viewWall('i'), music: () => viewWall('a'), fav: viewFav, files: viewFiles, search: viewSearch, hub: viewHub, show: viewShow }[S.view] || viewHome)(v);
}

/* ---------- cards ---------- */
const IMG = (src, alt) => `<img loading="lazy" decoding="async" src="${esc(src)}" alt="${esc(alt || '')}" onload="this.classList.add('ld')" onerror="this.remove()">`;
function vcard(it, opt) {
  const pc = pct(it), st = stOf(it), rl = resLabel(it), fav = isFav(it.p), x = getPos(it.p);
  const sh = opt === 'ep' || opt === 'cont' ? showOf(it) : null, e = sh && epOf(sh, it.p);
  const name = !sh ? it.title : opt === 'ep' ? epName(e) : fullName(it);
  const sub = opt === 'ep' ? it.title : opt === 'cont' && x && x.d ? '剩余 ' + fmtLong(Math.max(0, x.d - x.t))
    : [it.year || '', it.rel || '', fmtSize(it.sz)].filter(Boolean).join(' · ');
  return `<article class="card v${fav ? ' isfav' : ''}${opt ? ' fix' : ''}" data-p="${esc(it.p)}" data-k="v" data-o="${opt || ''}">
    <div class="thumb"><div class="ph">${esc(it.ext)}</div>${IMG(thumb(it), it.title)}
      ${rl ? `<span class="bd res${rl === '4K' ? ' k4' : ''}">${rl}</span>` : ''}
      ${st === 2 ? `<span class="bd done">${ico('check')}已看完</span>` : ''}
      ${it.dur ? `<span class="bd dur">${fmtDur(it.dur)}</span>` : ''}
      ${st === 1 ? `<div class="prog"><i style="width:${pc.toFixed(1)}%"></i></div>` : ''}
      <div class="ov"><b>${PLAY}</b></div>
      <div class="cb"><button class="bw" data-act="newwin" title="在新的浏览器窗口中播放">${ico('ext')}</button><button class="bi" data-act="info" title="详情">${ico('info')}</button><button class="bf" data-act="fav" title="${fav ? '取消收藏' : '收藏'}">${ico('heart')}</button></div>
    </div>
    <div class="meta"><div class="t" title="${esc(it.name)}">${esc(name)}</div><div class="s"${opt === 'cont' ? '' : ' data-nt'}>${esc(sub)}</div></div>
  </article>`;
}
const showThumb = sh => sh.cover ? sh.cover.url + '?th=jf3' : thumb(sh.items[0]);
const showHash = sh => '#/show/' + enc(sh.key);
function scard(sh, opt) {
  const l = lastEp(sh), done = sh.items.every(i => stOf(i) === 2), n = T(`共 ${sh.items.length} 集`);
  const sub = [sh.year || '', l ? T('看到') + ' ' + epFull(sh, l) : '', sh.items[0].top].filter(Boolean).join(' · ');
  return `<article class="card show${opt ? ' fix' : ''}" data-show="${esc(sh.key)}" data-o="${opt || ''}">
    <div class="thumb"><div class="ph">${ico('film')}</div>${IMG(showThumb(sh), sh.title)}
      ${done ? `<span class="bd done">${ico('check')}已看完</span>` : ''}
      <span class="bd dur" data-nt>${n}</span></div>
    <div class="meta"><div class="t" title="${esc(sh.title)}">${esc(sh.title)}</div><div class="s" data-nt>${esc(sub)}</div></div>
  </article>`;
}
const entry = (x, opt) => x.show ? scard(x, opt) : vcard(x, opt);
function icard(it) {
  const fav = isFav(it.p);
  return `<article class="card im${fav ? ' isfav' : ''}" data-p="${esc(it.p)}" data-k="i">
    <div class="thumb"><div class="ph">${esc(it.ext)}</div>${IMG(thumb(it), it.name)}
      <div class="cb"><button class="bi" data-act="info" title="详情">${ico('info')}</button><button class="bf" data-act="fav" title="${fav ? '取消收藏' : '收藏'}">${ico('heart')}</button></div>
    </div>
    <div class="meta"><div class="t">${esc(it.name)}</div></div>
  </article>`;
}
function frow(it) {
  const fav = isFav(it.p), au = it.kind === 'a';
  const sub = au ? [it.artist, it.album, it.dur ? fmtDur(it.dur) : ''].filter(Boolean).join(' · ') : it.rel;
  return `<div class="frow" data-p="${esc(it.p)}" data-k="${it.kind}">
    <div class="fx${au ? ' au' : ''}">${au ? ico('music') : esc(it.ext || '文件')}</div>
    <div class="fn"><div>${esc(au && it.tt ? it.tt : it.name)}</div><small>${esc(sub || (au ? it.rel : ''))}</small></div>
    <div class="fz">${fmtSize(it.sz)}</div>
    <button class="icb${fav ? ' fav-on' : ''}" data-act="fav" title="${fav ? '取消收藏' : '收藏'}">${ico('heart')}</button>
    <button class="icb" data-act="info" title="详情">${ico('info')}</button>
  </div>`;
}
function dcard(dirp, name, nfiles) {
  const th = under(dirp, 4), rel = dirp.slice(ROOT.length + 1);
  return `<article class="card dir fix" data-dir="${esc(rel)}">
    <div class="thumb">${th.length ? `<div class="mos n${th.length}">${th.map(t => `<img loading="lazy" decoding="async" src="${esc(thumb(t))}" alt="" onerror="this.style.visibility='hidden'">`).join('')}</div>` : `<div class="ph">${ico('folder')}</div>`}
      <span class="fic">${ico('folder')}${nfiles != null ? nfiles + ' 项' : ''}</span></div>
    <div class="meta"><div class="t">${esc(name)}</div></div>
  </article>`;
}
const cardOf = (it, opt) => it.kind === 'v' ? vcard(it, opt) : it.kind === 'i' ? icard(it) : frow(it);
function patchCards(p) {
  const it = S.map.get(p); if (!it) return;
  for (const el of $$('[data-p]', $('#view'))) {
    if (el.dataset.p !== p) continue;
    if (el.classList.contains('frow')) el.outerHTML = frow(it);
    else if (el.dataset.k === 'v') el.outerHTML = vcard(it, el.dataset.o);
    else if (el.dataset.k === 'i') el.outerHTML = icard(it);
  }
  const sh = showOf(it); if (!sh) return;
  for (const el of $$('[data-show]', $('#view'))) if (el.dataset.show === sh.key) el.outerHTML = scard(sh, el.dataset.o);
  const b = $('#shplay'); if (b && S.show === sh.key) b.outerHTML = showPlay(sh);
}
function fillGrid(el, list, fn) {
  el.innerHTML = ''; let n = 0;
  const sen = document.createElement('div'); sen.style.height = '1px';
  el.after(sen);
  const more = () => {
    const part = list.slice(n, n + PAGE); n += part.length;
    el.insertAdjacentHTML('beforeend', part.map(fn).join(''));
    if (n >= list.length) { io.disconnect(); sen.remove(); } else { io.unobserve(sen); io.observe(sen); }
  };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { rootMargin: '900px' });
  gridIO = io;
  more();
}
const empty = (icon, a, b) => `<div class="empty"><div>${ico(icon)}<b>${esc(a)}</b>${esc(b || '')}</div></div>`;
const rowHtml = (cards, sq) => `<div class="rowwrap"><button class="ar l" data-act="rowl">${ico('chevl')}</button><div class="row${sq ? ' sq' : ''}">${cards}</div><button class="ar r" data-act="rowr">${ico('chev')}</button></div>`;
const matchQ = it => { if (!S.q) return true; const ts = S.q.toLowerCase().split(/\s+/); return ts.every(t => it.lc.includes(t) || it.rel.toLowerCase().includes(t)); };
const noteIdx = () => S.indexing ? `<div class="note">${ico('clock')}服务器正在建立媒体索引，暂时只显示部分内容；稍后点右上角的刷新按钮即可看到全部。</div>` : '';

/* ---------- home ---------- */
function viewHome(v) {
  const vids = S.items.filter(i => i.kind === 'v');
  // of a series only the episode watched last
  const seen = new Set(), cont = vids.filter(i => stOf(i) === 1).sort((a, b) => ST.pos[b.p].ts - ST.pos[a.p].ts)
    .filter(i => { const sh = showOf(i); if (!sh) return true; if (seen.has(sh)) return false; seen.add(sh); return true; });
  const recent = grouped(vids).sort((a, b) => b.ts - a.ts).slice(0, 24);
  const favs = S.items.filter(i => isFav(i.p) && i.kind !== 'o').sort((a, b) => ST.fav[b.p].ts - ST.fav[a.p].ts).slice(0, 24);
  const imgs = S.items.filter(i => i.kind === 'i' && !i.hid).sort((a, b) => b.ts - a.ts).slice(0, 24);
  const first = cont[0] || recent[0], hero = first && first.show ? nextEp(first).it : first, hs = hero && showOf(hero);
  let h = noteIdx();
  if (hero) {
    const x = getPos(hero.p), rl = resLabel(hero), isC = stOf(hero) === 1;
    const pic = isC || !hs ? thumb(hero) : showThumb(hs);
    h += `<section class="hero" data-hero="${esc(hero.p)}">
      <div class="bg" style="background-image:url('${esc(pic.replace(/'/g, '%27'))}')"></div>
      <img class="pic" src="${esc(pic)}" alt="" onerror="this.remove()">
      <div class="in">
        <span class="tag">${isC ? ico('clock') + '继续观看' : '最新入库'}</span>
        <h1>${esc(hs ? hs.title : hero.title)}</h1>
        <div class="m">${hs ? `<span class="nt">${esc(epFull(hs, epOf(hs, hero.p)))}</span>` : ''}${hero.year ? `<span>${hero.year}</span>` : ''}${rl ? `<span class="q">${rl}</span>` : ''}${hero.dur ? `<span>${fmtLong(hero.dur)}</span>` : ''}${hero.rel ? `<span class="nt">${esc(hero.rel)}</span>` : ''}</div>
        ${isC ? `<div class="hp"><i style="width:${pct(hero).toFixed(1)}%"></i></div>` : ''}
        <div class="acts">
          <button class="btn pri" data-act="play" data-p="${esc(hero.p)}">${ico('playo', 'f')}${isC ? '从 ' + fmtDur(x.t) + ' 继续' : '播放'}</button>
          ${hs ? `<a class="btn" href="${esc(showHash(hs))}">${ico('film')}全部剧集</a>` : ''}
          <button class="btn" data-act="info" data-p="${esc(hero.p)}">${ico('info')}详情</button>
          <button class="btn sq${isFav(hero.p) ? ' on' : ''}" data-act="fav" data-p="${esc(hero.p)}" title="收藏">${ico('heart')}</button>
        </div>
      </div></section>`;
  }
  const sec = (title, n, link) => `<h2 class="sec">${title}${n ? `<span class="cnt">${n}</span>` : ''}${link ? `<a class="more" href="${link}">全部${ico('chev')}</a>` : ''}</h2>`;
  if (cont.length) h += sec('继续观看', cont.length) + rowHtml(cont.slice(0, 24).map(i => vcard(i, 'cont')).join(''));
  if (recent.length) h += sec('最近添加', 0, '#/videos') + rowHtml(recent.map(i => entry(i, 'row')).join(''));
  if (favs.length) h += sec('我的收藏', 0, '#/fav') + rowHtml(favs.map(i => i.kind === 'v' ? vcard(i, 'row') : i.kind === 'i' ? icard(i) : '').join(''));
  if (S.tops.length) h += sec('目录', 0, '#/files') + rowHtml(S.tops.map(t => dcard(ROOT + '/' + t, t)).join(''));
  if (imgs.length) h += sec('最新图片', 0, '#/images') + rowHtml(imgs.map(icard).join(''), true);
  if (!S.items.length) h += empty('film', '媒体库是空的', '把视频、图片或音乐放进共享文件夹，再点右上角的刷新');
  else if (!hero && !imgs.length) h += `<div class="ptitle"><h1>欢迎</h1></div>` + empty('folder', '没有找到视频或图片', '可以在“文件夹”里浏览全部文件');
  v.innerHTML = h;
}

/* ---------- wall with filters ---------- */
const FD = {
  top: { l: '目录', g: i => i.top || '（根目录）' },
  res: { l: '清晰度', g: i => resLabel(i) || '未知', order: ['4K', '2K', '1080P', '720P', 'SD', '未知'] },
  len: { l: '时长', g: i => !i.dur ? '未知' : i.dur < 600 ? '10 分钟以内' : i.dur < 3600 ? '10–60 分钟' : '1 小时以上', order: ['10 分钟以内', '10–60 分钟', '1 小时以上', '未知'] },
  year: { l: '年份', g: i => i.year ? String(i.year) : '未知', desc: true },
  ext: { l: '格式', g: i => (i.ext || '无').toUpperCase() },
  st: { l: '观看状态', g: i => ['未观看', '观看中', '已看完'][stOf(i)], order: ['未观看', '观看中', '已看完'] },
};
const KF = { v: ['top', 'res', 'len', 'year', 'ext', 'st'], i: ['top', 'ext'], a: ['top', 'ext'] };
const seenTs = x => x.show ? Math.max(...x.items.map(seenTs)) : (ST.pos[x.p] || {}).ts || 0;
const SORTS = {
  new: ['最近添加', (a, b) => b.ts - a.ts], old: ['最早添加', (a, b) => a.ts - b.ts],
  name: ['名称', (a, b) => a.title.localeCompare(b.title, 'zh', { numeric: true })],
  size: ['文件大小', (a, b) => b.sz - a.sz], dur: ['时长', (a, b) => b.dur - a.dur],
  seen: ['最近观看', (a, b) => seenTs(b) - seenTs(a)],
};
const KS = { v: ['new', 'old', 'name', 'size', 'dur', 'seen'], i: ['new', 'old', 'name', 'size'], a: ['name', 'new', 'size', 'dur'] };
const KN = { v: ['视频', 'film', '部'], i: ['图片', 'image', '张'], a: ['音乐', 'music', '首'] };
const fof = k => (S.f[k] = S.f[k] || { fav: false });
function wallList(k) {
  const f = fof(k);
  let l = S.items.filter(i => i.kind === k && !i.hid && matchQ(i) && (!f.fav || isFav(i.p)));
  for (const fk of KF[k]) { const set = f[fk]; if (set && set.size) l = l.filter(i => set.has(FD[fk].g(i))); }
  const sk = S.sort[k] || KS[k][0];
  return (k === 'v' ? grouped(l) : l).sort(SORTS[sk][1]);
}
function viewWall(k) {
  const v = $('#view'), f = fof(k), list = wallList(k), sk = S.sort[k] || KS[k][0];
  const total = S.items.filter(i => i.kind === k && !i.hid && !(k === 'v' && showOf(i))).length + (k === 'v' ? S.shows.length : 0);
  const nact = KF[k].reduce((n, fk) => n + (f[fk] ? f[fk].size : 0), 0) + (f.fav ? 1 : 0);
  S.cur = list.filter(i => !i.show);
  v.innerHTML = `${noteIdx()}
    <div class="ptitle"><h1>${KN[k][0]}</h1><span>${list.length === total ? total : list.length + ' / ' + total} ${KN[k][2]}</span></div>
    <div class="bar">
      ${KF[k].map(fk => { const n = f[fk] ? f[fk].size : 0; return `<button class="chip${n ? ' on' : ''}" data-act="filter" data-k="${k}" data-fk="${fk}">${FD[fk].l}${n ? ` <b${fk === 'top' ? ' data-nt' : ''}>${n === 1 ? esc(Array.from(f[fk])[0]) : n}</b>` : ''}${ico('down')}</button>`; }).join('')}
      <button class="chip${f.fav ? ' on' : ''}" data-act="favonly" data-k="${k}">${ico('heart')}只看收藏</button>
      ${nact ? `<button class="chip" data-act="clearf" data-k="${k}">${ico('x')}清除筛选</button>` : ''}
      <div class="sp"></div>
      <button class="chip" data-act="sort" data-k="${k}">${ico('sort')}${SORTS[sk][0]}</button>
      ${k === 'v' ? `<div class="seg"><button data-act="shape" data-v="0" class="${SET.poster ? '' : 'on'}">横版</button><button data-act="shape" data-v="1" class="${SET.poster ? 'on' : ''}">海报</button></div>` : ''}
      ${k !== 'a' ? `<label class="rng" title="卡片大小">${ico('tile')}<input type="range" id="csz" min="150" max="400" step="10" value="${SET.card}"></label>` : ''}
    </div>
    ${list.length ? (k === 'a' ? '<div class="flist" id="grid"></div>' : `<div class="grid${k === 'i' ? ' sq' : ''}" id="grid"></div>`)
      : empty(KN[k][1], total ? '没有符合条件的' + KN[k][0] : '还没有' + KN[k][0], total ? '试试调整筛选条件或搜索词' : '')}`;
  if (list.length) fillGrid($('#grid'), list, k === 'v' ? i => entry(i) : k === 'i' ? icard : frow);
  const r = $('#csz'); if (r) r.addEventListener('input', () => { SET.card = +r.value; applyLook(); saveSet(); });
}
function applyLook() {
  document.documentElement.style.setProperty('--card', (innerWidth <= 760 ? Math.min(SET.card, 170) : SET.card * clamp(innerWidth / 1700, 1, 1.6)) * (SET.poster && S.view === 'videos' ? .72 : 1) + 'px');
  document.documentElement.style.setProperty('--ar', SET.poster ? '2 / 3' : '16 / 9');
}
function filterPop(anchor, k, fk) {
  const d = FD[fk], f = fof(k);
  openPop(anchor, () => {
    const cnt = new Map(), had = new Set();
    for (const i of S.items) if (i.kind === k && !i.hid) {
      const g = d.g(i), sh = showOf(i), id = sh && g + '\n' + sh.key;       // a series counts once
      if (id) { if (had.has(id)) continue; had.add(id); }
      cnt.set(g, (cnt.get(g) || 0) + 1);
    }
    let keys = Array.from(cnt.keys());
    if (d.order) keys.sort((a, b) => d.order.indexOf(a) - d.order.indexOf(b));
    else keys.sort((a, b) => a === '未知' ? 1 : b === '未知' ? -1 : d.desc ? b.localeCompare(a) : a.localeCompare(b, 'zh', { numeric: true }));
    const set = f[fk] || new Set();
    return `<div class="ph">${d.l}（可多选）</div>` + keys.map(x => `<button class="${set.has(x) ? 'on' : ''}" data-v="${esc(x)}"><span class="ck">${ico('check')}</span><span class="lb"${fk === 'top' && x !== '（根目录）' ? ' data-nt' : ''}>${esc(x)}</span><span class="n">${cnt.get(x)}</span></button>`).join('');
  }, b => {
    const set = f[fk] = f[fk] || new Set(), x = b.dataset.v;
    if (set.has(x)) set.delete(x); else set.add(x);
    render(); return $(`[data-act="filter"][data-fk="${fk}"]`);
  });
}

/* ---------- favourites / search / files ---------- */
function groupHtml(list, ctxName) {
  const vs = list.filter(i => i.kind === 'v' || i.show), is = list.filter(i => i.kind === 'i'), as = list.filter(i => i.kind === 'a'), os = list.filter(i => i.kind === 'o');
  let h = '';
  if (vs.length) h += `<h2 class="sec">视频<span class="cnt">${vs.length}</span></h2><div class="grid">${vs.slice(0, 300).map(i => entry(i)).join('')}</div>`;
  if (is.length) h += `<h2 class="sec">图片<span class="cnt">${is.length}</span></h2><div class="grid sq">${is.slice(0, 400).map(icard).join('')}</div>`;
  if (as.length) h += `<h2 class="sec">音乐<span class="cnt">${as.length}</span></h2><div class="flist">${as.slice(0, 300).map(frow).join('')}</div>`;
  if (os.length) h += `<h2 class="sec">${ctxName || '其他文件'}<span class="cnt">${os.length}</span></h2><div class="flist">${os.slice(0, 300).map(frow).join('')}</div>`;
  return h;
}
function viewFav(v) {
  const l = S.items.filter(i => isFav(i.p)).sort((a, b) => ST.fav[b.p].ts - ST.fav[a.p].ts);
  v.innerHTML = `<div class="ptitle"><h1>收藏</h1><span>${l.length} 项</span></div>` +
    (l.length ? groupHtml(l) : empty('heart', '还没有收藏', '把鼠标移到任意卡片上，点心形按钮即可收藏'));
}
function viewSearch(v) {
  const l = grouped(S.items.filter(i => !i.hid && matchQ(i))).sort((a, b) => b.ts - a.ts);
  v.innerHTML = `<div class="ptitle"><h1>搜索</h1><span>“${esc(S.q)}” · ${l.length} 个结果</span></div>` +
    (l.length ? groupHtml(l) : empty('search', '没有找到相关内容', '换个关键词试试'));
}
/* ---------- one series: play or resume, choose a season, all episodes ---------- */
function showPlay(sh) {
  const e = nextEp(sh), go = sh.items.some(i => getPos(i.p));
  return `<button class="btn acc" id="shplay" data-act="play" data-p="${esc(e.it.p)}">${ico('playo', 'f')}<span data-nt>${esc(T(go ? '继续播放' : '播放') + ' ' + epFull(sh, e))}</span></button>`;
}
function viewShow(v) {
  const sh = S.shows.find(x => x.key === S.show);
  const crumbs = `<nav class="crumbs"><a href="#/videos">视频</a>${sh ? ico('chev') + `<a href="${esc(showHash(sh))}">${esc(sh.title)}</a>` : ''}</nav>`;
  if (!sh) { v.innerHTML = noteIdx() + crumbs + empty('film', '找不到这部剧', '它可能已被移动或删除'); return; }
  const parts = new Map(); for (const e of sh.eps) { const k = partOf(e); if (parts.has(k)) parts.get(k).push(e); else parts.set(k, [e]); }
  const cur = parts.has(S.part[sh.key]) ? S.part[sh.key] : (S.part[sh.key] = partOf(nextEp(sh)));
  v.innerHTML = `${noteIdx()}${crumbs}
    <div class="ptitle"><h1 data-nt>${esc(sh.title)}</h1><span>共 ${sh.items.length} 集</span>${sh.year ? `<span>${sh.year}</span>` : ''}</div>
    <div class="bar shbar">${showPlay(sh)}${parts.size > 1 ? Array.from(parts).map(([k, l]) => `<button class="chip${k === cur ? ' on' : ''}" data-act="part" data-v="${esc(k)}"><span data-nt>${esc(partName(l[0]))}</span></button>`).join('') : ''}</div>
    <div class="grid" id="grid"></div>`;
  fillGrid($('#grid'), parts.get(cur), e => vcard(e.it, 'ep'));
}
let filesTok = 0;
async function viewFiles(v) {
  const tok = ++filesTok, dirp = S.dir ? ROOT + '/' + S.dir : ROOT, parts = S.dir ? S.dir.split('/') : [];
  const crumbs = `<nav class="crumbs"><a href="#/files">全部文件</a>${parts.map((p, i) => ico('chev') + `<a href="#/files/${enc(parts.slice(0, i + 1).join('/'))}">${esc(p)}</a>`).join('')}</nav>`;
  if (!$('.crumbs', v)) v.innerHTML = crumbs + '<div class="empty"><div class="spin"></div></div>';
  let j;
  try { j = await ls(dirp); } catch (e) {
    if (tok !== filesTok || S.view !== 'files') return;
    if (e instanceof AuthErr) return showLogin();
    v.innerHTML = crumbs + empty('folder', '无法打开这个文件夹', '它可能已被移动或删除'); return;
  }
  if (tok !== filesTok || S.view !== 'files') return;
  S.perms = j.perms || S.perms;
  const dirs = (j.dirs || []).map(d => { let n = d.href.replace(/\/$/, ''); try { n = decodeURIComponent(n); } catch (e) { /* keep */ } return { n, c: d.tags && d.tags['.files'] }; })
    .filter(d => !d.n.startsWith('.')).sort((a, b) => a.n.localeCompare(b.n, 'zh', { numeric: true }));
  const files = (j.files || []).map(e => { const t = fromLs(dirp, e); const ex = S.map.get(t.p); if (ex) return ex; S.map.set(t.p, t); return t; })
    .filter(i => !i.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name, 'zh', { numeric: true }));
  S.dirPerms = j.perms || [];
  if (!S.dir) S.roots = dirs.map(d => d.n);
  const canW = S.dirPerms.includes('write'), canM = S.dirPerms.includes('move'), canD = S.dirPerms.includes('delete');
  S.curDirs = dirs.map(d => d.n); S.curFiles = files;
  for (const k of Array.from(S.sel)) { const q = k.slice(2); if (k[0] === 'f' ? !files.some(f => f.p === q) : !dirs.some(d => dirp + '/' + d.n === q)) S.sel.delete(k); }
  const n = S.sel.size, one = n === 1;
  const bar = S.selMode ? `<div class="bar selbar">
      <b>已选 ${n} 项</b>
      <button class="chip" data-act="selall">${ico('sel')}${n && n === dirs.length + files.length ? '取消全选' : '全选'}</button>
      ${canM ? `<button class="chip" data-act="fm-rename"${one ? '' : ' disabled'}>${ico('edit')}重命名</button><button class="chip" data-act="fm-move"${n ? '' : ' disabled'}>${ico('move')}移动到</button>` : ''}
      <button class="chip" data-act="fm-copy"${n ? '' : ' disabled'}>${ico('copy')}复制到</button>
      <button class="chip" data-act="fm-dl"${n ? '' : ' disabled'}>${ico('dl')}下载</button>
      <button class="chip" data-act="fm-share"${n ? '' : ' disabled'}>${ico('link')}分享</button>
      ${canD ? `<button class="chip danger" data-act="fm-del"${n ? '' : ' disabled'}>${ico('trash')}删除</button>` : ''}
      <div class="sp"></div><button class="chip on" data-act="selmode">${ico('check')}完成</button>
    </div>` : `<div class="bar">
      <span style="color:var(--fg3)">${dirs.length ? dirs.length + ' 个文件夹' : ''}${dirs.length && files.length ? '，' : ''}${files.length ? files.length + ' 个文件' : ''}</span><div class="sp"></div>
      ${canW ? `<button class="chip" data-act="mkdir">${ico('plus')}新建文件夹</button><button class="chip" data-act="upload">${ico('up')}上传</button>` : ''}
      ${dirs.length + files.length ? `<button class="chip" data-act="selmode">${ico('sel')}多选管理</button>` : ''}
      ${S.dir ? `<a class="chip" href="/${enc(dirp)}/?zip" download>${ico('zip')}打包下载</a>` : `<button class="chip" data-act="libs">${ico('folder')}媒体目录</button>`}
      <a class="chip" href="/${enc(dirp)}/" target="_blank" rel="noopener">${ico('ext')}经典界面</a>
    </div>`;
  v.innerHTML = crumbs + bar +
    (dirs.length || !S.dir ? `<div class="grid">${dirs.map(d => dcard(dirp + '/' + d.n, d.n, d.c)).join('')}${!S.dir ? `<article class="card addlib fix" data-act="libs"><div class="thumb"><div class="ph">${ico('plus')}</div></div><div class="meta"><div class="t">添加媒体目录</div></div></article>` : ''}</div>` : '') +
    (files.length ? groupHtml(files, '其他文件') : '') +
    (!dirs.length && !files.length && S.dir ? empty('folder', '这个文件夹是空的', canW ? '把文件拖到这里，或点“上传”' : '') : '');
  v.classList.toggle('selecting', S.selMode);
  paintSel();
}
function paintSel() {
  const v = $('#view');
  for (const el of $$('[data-p]', v)) el.classList.toggle('sel', S.sel.has('f:' + el.dataset.p));
  for (const el of $$('[data-dir]', v)) el.classList.toggle('sel', S.sel.has('d:' + ROOT + '/' + el.dataset.dir));
}

/* ---------- modals ---------- */
function modal(html, onClose) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="mbox">${html}</div>`;
  m.close = v => { if (!m.isConnected) return; m.remove(); if (onClose) onClose(v); };
  m.addEventListener('mousedown', e => { if (e.target === m) m.close(null); });
  document.body.appendChild(m);
  return m;
}
function askText(title, value, okLabel, hint) {
  return new Promise(res => {
    const m = modal(`<h3>${esc(title)}</h3><input class="minp" type="text" value="${esc(value || '')}" spellcheck="false" autocomplete="off">${hint ? `<p class="mhint">${esc(hint)}</p>` : ''}
      <div class="macts"><button class="btn sm" data-m="cancel">取消</button><button class="btn sm acc" data-m="ok">${esc(okLabel)}</button></div>`, res);
    const i = $('.minp', m);
    setTimeout(() => { i.focus(); const d = (value || '').lastIndexOf('.'); i.setSelectionRange(0, d > 0 ? d : i.value.length); }, 30);
    i.addEventListener('keydown', e => { if (e.key === 'Enter') m.close(i.value.trim()); });
    m.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) m.close(b.dataset.m === 'ok' ? i.value.trim() : null); });
  });
}
function askConfirm(title, text, okLabel) {
  return new Promise(res => {
    const m = modal(`<h3>${esc(title)}</h3><p class="mhint" style="margin-top:0">${esc(text)}</p>
      <div class="macts"><button class="btn sm" data-m="cancel">取消</button><button class="btn sm danger arm" data-m="ok">${esc(okLabel)}</button></div>`, v => res(!!v));
    m.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) m.close(b.dataset.m === 'ok'); });
  });
}
function pickFolder(title, start, okLabel) {
  return new Promise(res => {
    let cur = start || ROOT, tok = 0;
    const m = modal(`<h3>${esc(title)}</h3><nav class="crumbs pfc"></nav><div class="pfl"></div>
      <div class="macts"><button class="btn sm" data-m="cancel">取消</button><button class="btn sm acc" data-m="ok" disabled>${esc(okLabel)}</button></div>`, res);
    const load = async () => {
      const t = ++tok, parts = cur.split('/');
      $('.pfc', m).innerHTML = parts.map((p, i) => (i ? ico('chev') : '') + `<a href="#" data-go="${esc(parts.slice(0, i + 1).join('/'))}">${i ? esc(p) : '全部文件'}</a>`).join('');
      $('.pfl', m).innerHTML = '<div class="empty" style="padding:30px"><div class="spin"></div></div>';
      let j; try { j = await ls(cur); } catch (e) { if (t === tok) $('.pfl', m).innerHTML = '<p class="mhint">无法打开这个文件夹</p>'; return; }
      if (t !== tok) return;
      const ds = (j.dirs || []).map(d => { let n = d.href.replace(/\/$/, ''); try { n = decodeURIComponent(n); } catch (e) { /* keep */ } return n; }).filter(n => !n.startsWith('.')).sort((a, b) => a.localeCompare(b, 'zh', { numeric: true }));
      const w = (j.perms || []).includes('write');
      $('.pfl', m).innerHTML = (ds.length ? ds.map(n => `<button class="pfr" data-go="${esc(cur + '/' + n)}">${ico('folder')}<span>${esc(n)}</span>${ico('chev')}</button>`).join('') : '<p class="mhint">这里没有子文件夹</p>') + (w ? '' : '<p class="mhint">这一层不能存放文件，请进入下面的某个目录。</p>');
      $('[data-m="ok"]', m).disabled = !w;
    };
    m.addEventListener('click', e => {
      const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); cur = g.dataset.go; load(); return; }
      const b = e.target.closest('[data-m]'); if (b && !b.disabled) m.close(b.dataset.m === 'ok' ? cur : null);
    });
    load();
  });
}
function showLibs() {
  const m = modal(`<h3>媒体目录</h3>
    <p class="mhint" style="margin-top:0">影音库会扫描下面这些目录里的全部文件：</p>
    <div class="pfl">${(S.roots.length ? S.roots : ['（共享文件夹本身）']).map(n => `<div class="pfr" style="cursor:default">${ico('folder')}<span${S.roots.length ? '' : ' class="tr"'}>${esc(n)}</span></div>`).join('')}</div>
    <p class="mhint"><b>添加或移除目录</b>在管理页面里操作。管理页面只能在运行服务的那台电脑上打开：双击 <b>Copyparty</b> 图标，或者在那台电脑上点下面的按钮。</p>
    <p class="mhint">其他设备打不开管理页面——否则任何知道密码的人都能把那台电脑上的私人文件夹共享出来。</p>
    <div class="macts"><a class="btn sm" href="http://127.0.0.1:3924/" target="_blank" rel="noopener">打开管理页面（仅本机）</a><button class="btn sm acc" data-m="ok">知道了</button></div>`);
  m.addEventListener('click', e => { if (e.target.closest('[data-m]')) m.close(null); });
}

/* ---------- file management ---------- */
const vurl = p => '/' + enc(p);
async function apiPost(url, body) {
  const r = await fetch(url, { method: 'POST', credentials: 'same-origin', body });
  if (!r.ok) {
    let t = ''; try { t = (await r.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140); } catch (e) { /* ignore */ }
    throw new Error(r.status === 403 ? '没有权限执行这个操作' : (t || 'HTTP ' + r.status));
  }
}
function moveRecs(oldP, newP) {
  const now = Date.now(); let ch = false;
  for (const k of ['fav', 'pos']) for (const key of Object.keys(ST[k])) {
    if (key !== oldP && !key.startsWith(oldP + '/')) continue;
    const r = ST[k][key]; if (!recOn(k, r)) continue;
    ST[k][newP + key.slice(oldP.length)] = Object.assign({}, r, { ts: now });
    ST[k][key] = k === 'fav' ? { on: 0, ts: now } : { t: 0, d: 0, done: 0, ts: now };
    ch = true;
  }
  if (ch) stateDirty();
}
let opT = 0;
function afterOp() { S.sel.clear(); closeDrawer(); render(); clearTimeout(opT); opT = setTimeout(() => reload(true), 900); }
const selTargets = () => Array.from(S.sel).map(k => { const p = k.slice(2); return { p, name: p.slice(p.lastIndexOf('/') + 1), isDir: k[0] === 'd' }; });
const tgtOf = (p, isDir) => ({ p, name: p.slice(p.lastIndexOf('/') + 1), isDir: !!isDir });
async function opMkdir() {
  const nm = await askText('新建文件夹', '', '创建'); if (!nm) return;
  if (/[\/\\]/.test(nm)) return toast('名称不能包含斜杠', true);
  try { const fd = new FormData(); fd.append('act', 'mkdir'); fd.append('name', nm); await apiPost(vurl(S.dir ? ROOT + '/' + S.dir : ROOT) + '/', fd); toast('已创建 ' + nm); afterOp(); }
  catch (e) { toast('创建失败：' + e.message, true); }
}
async function opRename(t) {
  const nn = await askText('重命名', t.name, '重命名'); if (!nn || nn === t.name) return;
  if (/[\/\\]/.test(nn)) return toast('名称不能包含斜杠', true);
  const dst = t.p.slice(0, t.p.lastIndexOf('/') + 1) + nn;
  try { await apiPost(vurl(t.p) + '?move=' + vurl(dst)); moveRecs(t.p, dst); const w = WM.wins.find(x => x.item.p === t.p); if (w) WM.close(w); toast('已重命名为 ' + nn); afterOp(); }
  catch (e) { toast('重命名失败：' + e.message, true); }
}
async function opMoveCopy(ts, copy) {
  if (!ts.length) return;
  const here = ts[0].p.slice(0, ts[0].p.lastIndexOf('/'));
  const dir = await pickFolder((copy ? '复制' : '移动') + (ts.length > 1 ? ' ' + ts.length + ' 项' : '「' + ts[0].name + '」') + '到…', here, copy ? '复制到这里' : '移动到这里');
  if (!dir) return;
  let ok = 0; const errs = [];
  for (const t of ts) {
    const dst = dir + '/' + t.name;
    if (dst === t.p) { if (!copy) continue; errs.push(t.name + '：已经在这个文件夹里'); continue; }
    if (t.isDir && (dir === t.p || dir.startsWith(t.p + '/'))) { errs.push(t.name + '：不能放进它自己里面'); continue; }
    try {
      await apiPost(vurl(t.p) + (copy ? '?copy=' : '?move=') + vurl(dst));
      if (!copy) { moveRecs(t.p, dst); WM.wins.filter(x => x.item.p === t.p || x.item.p.startsWith(t.p + '/')).forEach(x => WM.close(x)); }
      ok++;
    } catch (e) { errs.push(t.name + '：' + e.message); }
  }
  if (ok) toast((copy ? '已复制 ' : '已移动 ') + ok + ' 项');
  if (errs.length) toast(errs.slice(0, 3).join('；') + (errs.length > 3 ? ' 等 ' + errs.length + ' 项失败' : ''), true);
  afterOp();
}
async function opDelete(ts) {
  if (!ts.length) return;
  const nd = ts.filter(t => t.isDir).length;
  if (!await askConfirm('删除确认', '将永久删除' + (ts.length === 1 ? '「' + ts[0].name + '」' : ' ' + ts.length + ' 项') + (nd ? '（其中文件夹会连同里面的全部内容一起删除）' : '') + '。此操作无法撤销。', '删除')) return;
  let ok = 0; const errs = [];
  for (const t of ts) {
    try {
      await apiPost(vurl(t.p) + '?delete');
      WM.wins.filter(x => x.item.p === t.p || x.item.p.startsWith(t.p + '/')).forEach(x => WM.close(x));
      S.items = S.items.filter(x => x.p !== t.p && !x.p.startsWith(t.p + '/')); S.map.delete(t.p); ok++;
    } catch (e) { errs.push(t.name + '：' + e.message); }
  }
  if (ok) toast('已删除 ' + ok + ' 项');
  if (errs.length) toast(errs.slice(0, 3).join('；'), true);
  afterOp();
}
// Share links: copyparty serves the chosen files at /share/<key>/ to anyone who has the link, no login needed.
function copyText(txt, input) {
  const ok = () => toast('链接已复制');
  try { input.focus(); input.select(); if (document.execCommand('copy')) return ok(); } catch (e) { /* fall through */ }
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt).then(ok, () => toast('请手动复制链接'));
  toast('请手动复制链接');
}
function opShare(ts) {
  if (!ts.length) return;
  const dirs = ts.filter(t => t.isDir), parent = p => p.slice(0, p.lastIndexOf('/'));
  if (dirs.length && ts.length > 1) return toast('一次只能分享一个文件夹，或者同一文件夹里的若干文件', true);
  if (ts.some(t => parent(t.p) !== parent(ts[0].p))) return toast('一次分享的文件必须在同一个文件夹里', true);
  const what = ts.length === 1 ? '「' + ts[0].name + '」' : ' ' + ts.length + ' 个文件';
  let exp = 1440;
  const opts = [[60, '1 小时'], [1440, '1 天'], [10080, '7 天'], [0, '永久']];
  const m = modal(`<h3>生成分享链接</h3>
    <p class="mhint" style="margin-top:0">为${esc(what)}生成一个链接。拿到链接的人不需要密码就能打开，但只能看到被分享的内容。</p>
    <p class="mhint" style="margin-bottom:8px">有效期</p>
    <div class="seg shexp">${opts.map(o => `<button data-e="${o[0]}" class="${o[0] === exp ? 'on' : ''}">${o[1]}</button>`).join('')}</div>
    <div class="macts"><button class="btn sm" data-m="cancel">取消</button><button class="btn sm acc" data-m="ok">生成链接</button></div>`);
  m.addEventListener('click', async e => {
    const x = e.target.closest('[data-e]');
    if (x) { exp = +x.dataset.e; $$('.shexp button', m).forEach(b => b.classList.toggle('on', b === x)); return; }
    const c = e.target.closest('[data-m]'); if (!c) return;
    if (c.dataset.m === 'copy') return copyText($('.minp', m).value, $('.minp', m));
    if (c.dataset.m !== 'ok') return m.close(null);
    c.disabled = true;
    const key = Array.from({ length: 12 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
    try {
      const r = await fetch('/?share', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: key, vp: ts.map(t => '/' + t.p + (t.isDir ? '/' : '')), pw: '', exp: exp ? String(exp) : '', perms: ['read'] }) });
      const txt = await r.text();
      const url = (/created share:\s*(\S+)/.exec(txt) || [])[1];
      if (!r.ok || !url) throw new Error(/sharing must be disabled/.test(txt) ? '服务器没有开启分享功能' : /server busy/.test(txt) ? '服务器正在建立索引，请稍后再试' : r.status === 403 ? '没有权限执行这个操作' : txt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'HTTP ' + r.status);
      $('.mbox', m).innerHTML = `<h3>分享链接已生成</h3>
        <input class="minp" type="text" readonly value="${esc(url)}">
        <p class="mhint">${exp ? '这个链接将在' + esc(opts.find(o => o[0] === exp)[1]) + '后失效。' : '这个链接长期有效，直到你撤销它。'}它只在能访问到这台服务器的网络里有效（通常是同一个 Wi-Fi 或局域网）。</p>
        <p class="mhint"><a href="/?shares" target="_blank" rel="noopener" style="color:#ffb27a">查看和撤销已有的分享链接 →</a></p>
        <div class="macts"><button class="btn sm" data-m="cancel">关闭</button><button class="btn sm acc" data-m="copy">复制链接</button></div>`;
      setTimeout(() => { const i = $('.minp', m); if (i) i.select(); }, 30);
    } catch (er) { c.disabled = false; toast('生成失败：' + er.message, true); }
  });
}
function opDownload(ts) {
  ts.forEach((t, i) => setTimeout(() => {
    const a = document.createElement('a'); a.href = t.isDir ? vurl(t.p) + '/?zip' : vurl(t.p); a.download = t.isDir ? t.name + '.zip' : t.name;
    document.body.appendChild(a); a.click(); a.remove();
  }, i * 450));
  if (ts.length > 1) toast('正在下载 ' + ts.length + ' 项，浏览器可能会询问是否允许下载多个文件');
}
function ctxMenu(x, y, t, it) {
  closePop();
  const el = document.createElement('div'); el.className = 'pop';
  const inFiles = S.view === 'files', canM = !inFiles || S.dirPerms.includes('move'), canD = !inFiles || S.dirPerms.includes('delete');
  const b = (k, ic, l, cls) => `<button data-c="${k}"${cls ? ` class="${cls}"` : ''}>${ico(ic)}<span class="lb">${l}</span></button>`;
  el.innerHTML = `<div class="ph" data-nt>${esc(t.name)}</div>` + b('open', t.isDir ? 'folder' : 'playo', '打开') + (it ? b('info', 'info', '详情') + b('fav', 'heart', isFav(it.p) ? '取消收藏' : '收藏') : '') +
    b('dl', t.isDir ? 'zip' : 'dl', t.isDir ? '打包下载' : '下载') + b('share', 'link', '分享链接…') + '<div class="sep"></div>' +
    (canM ? b('rename', 'edit', '重命名') + b('move', 'move', '移动到…') : '') + b('copy', 'copy', '复制到…') + (!t.isDir ? b('reveal', 'folder', '打开所在文件夹') : '') +
    (canD ? '<div class="sep"></div>' + b('del', 'trash', '删除', 'dng') : '');
  document.body.appendChild(el);
  el.style.left = clamp(x + scrollX, scrollX + 8, scrollX + innerWidth - el.offsetWidth - 8) + 'px';
  el.style.top = clamp(y + scrollY, scrollY + 8, scrollY + innerHeight - el.offsetHeight - 8) + 'px';
  pop = { el, anchor: null };
  el.addEventListener('click', e => {
    const k = (e.target.closest('button') || {}).dataset; if (!k) return; closePop();
    const c = k.c;
    if (c === 'open') { if (t.isDir) go('#/files/' + enc(t.p.slice(ROOT.length + 1))); else if (it) openItem(it, null); }
    else if (c === 'info') showInfo(it); else if (c === 'fav') toggleFav(it.p); else if (c === 'dl') opDownload([t]); else if (c === 'share') opShare([t]);
    else if (c === 'rename') opRename(t); else if (c === 'move') opMoveCopy([t], false); else if (c === 'copy') opMoveCopy([t], true);
    else if (c === 'reveal') go('#/files/' + enc(it.rel)); else if (c === 'del') opDelete([t]);
  });
}
document.addEventListener('contextmenu', e => {
  if (e.target.closest('.win,.pop,.modal,input')) return;
  const v = $('#view'), c = e.target.closest('[data-p]'), d = e.target.closest('[data-dir]');
  if (c && v.contains(c)) { const it = S.map.get(c.dataset.p); if (it) { e.preventDefault(); ctxMenu(e.clientX, e.clientY, tgtOf(it.p, false), it); } }
  else if (d && v.contains(d) && S.view === 'files') { e.preventDefault(); ctxMenu(e.clientX, e.clientY, tgtOf(ROOT + '/' + d.dataset.dir, true), null); }
});
// drag files from the desktop onto the folder view to upload them
let dragN = 0;
const canDrop = e => S.view === 'files' && S.dirPerms.includes('write') && e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
document.addEventListener('dragenter', e => { if (!canDrop(e)) return; e.preventDefault(); dragN++; $('#view').classList.add('dropping'); });
document.addEventListener('dragover', e => { if (canDrop(e)) e.preventDefault(); });
document.addEventListener('dragleave', e => { if (!canDrop(e)) return; if (--dragN <= 0) { dragN = 0; $('#view').classList.remove('dropping'); } });
document.addEventListener('drop', e => { if (!canDrop(e)) return; e.preventDefault(); dragN = 0; $('#view').classList.remove('dropping'); const fs = Array.from(e.dataTransfer.files).filter(f => f.size || f.type); if (fs.length) uploadFiles(fs); else toast('不支持直接拖入文件夹，请拖入文件', true); });

/* ---------- popovers ---------- */
let pop = null;
function closePop() { if (pop) { pop.el.remove(); pop = null; } }
function openPop(anchor, build, onPick) {
  const same = pop && pop.anchor === anchor;
  closePop(); if (same || !anchor) return;
  const el = document.createElement('div'); el.className = 'pop'; el.innerHTML = build();
  document.body.appendChild(el);
  const place = a => {
    const r = a.getBoundingClientRect();
    el.style.top = r.bottom + scrollY + 6 + 'px';
    el.style.left = clamp(r.left + scrollX, 8, scrollX + innerWidth - el.offsetWidth - 8) + 'px';
  };
  place(anchor);
  pop = { el, anchor };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const na = onPick(b);
    if (na === false) return closePop();
    if (na && na.isConnected) { pop.anchor = na; place(na); }
    el.innerHTML = build();
  });
}
document.addEventListener('pointerdown', e => { if (pop && !pop.el.contains(e.target) && !e.target.closest('[data-act="filter"],[data-act="sort"],[data-act="settings"]')) closePop(); }, true);

function settingsPop(anchor) {
  const tg = (k, l) => `<button class="${SET[k] ? 'on' : ''}" data-s="${k}"><span class="lb">${l}</span><span class="tg"></span></button>`;
  openPop(anchor, () => `<div class="ph">播放</div>
    ${tg('solo', '只让当前窗口出声')}${tg('auto', '自动播放下一集')}${tg('hover', '鼠标悬停时预览')}
    <div class="sep"></div>
    <div class="ph">播放记录</div>
    <button data-s="export">${ico('dl')}<span class="lb">导出播放记录和收藏</span></button>
    <button data-s="import">${ico('up')}<span class="lb">导入播放记录和收藏</span></button>
    <button data-s="clear">${ico('clock')}<span class="lb">清除观看记录</span></button>
    <div class="sep"></div>
    <button data-s="libs">${ico('folder')}<span class="lb">媒体目录（添加 / 移除）</span></button>
    <a href="http://127.0.0.1:3924/" target="_blank" rel="noopener"><button type="button" data-s="classic">${ico('gear')}<span class="lb">服务管理（仅本机）</span></button></a>
    <a href="/?shares" target="_blank" rel="noopener"><button type="button" data-s="classic">${ico('link')}<span class="lb">管理分享链接</span></button></a>
    <a href="/${ROOT}/" target="_blank" rel="noopener"><button type="button" data-s="classic">${ico('ext')}<span class="lb">经典界面（上传 / 管理）</span></button></a>
    <button data-s="logout">${ico('out')}<span class="lb">退出登录</span></button>`,
  b => {
    const k = b.dataset.s;
    if (k === 'logout') { logout(); return false; }
    if (k === 'classic') return false;
    if (k === 'export') { exportState(); return false; }
    if (k === 'libs') { showLibs(); return false; }
    if (k === 'import') { $('#impfile').click(); return false; }
    if (k === 'clear') {
      const now = Date.now(); for (const p in ST.pos) ST.pos[p] = { t: 0, d: 0, done: 0, ts: now };
      stateDirty(); render(); toast('观看记录已清除'); return false;
    }
    SET[k] = !SET[k]; saveSet(); WM.dock();
  });
}

/* ---------- drawer ---------- */
function closeDrawer() { const d = $('#drawer'); if (!d.hidden) { d.hidden = true; d.innerHTML = ''; } }
function showInfo(it) {
  const d = $('#drawer'), x = getPos(it.p), st = stOf(it), rl = resLabel(it), th = thumb(it);
  const rows = [['文件名', it.name], ['位置', '/' + (it.rel || '')], ['大小', fmtSize(it.sz)], ['修改时间', fmtDate(it.ts)],
    ['时长', it.dur ? fmtLong(it.dur) + '（' + fmtDur(it.dur) + '）' : ''], ['分辨率', it.w ? it.w + ' × ' + it.h : ''], ['视频编码', it.vc.toUpperCase()], ['音频编码', it.ac.toUpperCase()],
    ['帧率', it.fps ? (Math.round(it.fps * 100) / 100) + ' fps' : ''], ['标题', it.tt], ['艺术家', it.artist], ['专辑', it.album],
    ['文件指纹', ((ST.pos[it.p] || {}).id || (ST.fav[it.p] || {}).id || '').replace(/^[^-]*-/, '').slice(0, 16)]].filter(r => r[1]);
  const playable = it.kind !== 'o';
  d.innerHTML = `<aside class="dpanel">
    ${th ? `<div class="dimg"><img src="${esc(th)}" alt="" onerror="this.parentNode.style.display='none'"></div>` : '<div style="height:70px"></div>'}
    <button class="icb dx" data-act="closedrawer" title="关闭">${ico('x')}</button>
    <div class="din">
      <h2>${esc(it.title)}</h2>
      <div class="tags">${[it.year, rl, it.ext.toUpperCase(), it.dur ? fmtDur(it.dur) : '', st === 2 ? '已看完' : ''].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('')}</div>
      ${st === 1 ? `<div class="pg"><div class="pb"><i style="width:${pct(it).toFixed(1)}%"></i></div><small>已看到 ${fmtDur(x.t)}${x.d ? '，剩余 ' + fmtLong(x.d - x.t) : ''}</small></div>` : ''}
      <div class="acts">
        ${playable ? `<button class="btn acc" data-act="play" data-p="${esc(it.p)}">${ico('playo', 'f')}${it.kind === 'i' ? '查看' : st === 1 ? '继续播放' : '播放'}</button>` : ''}
        ${it.kind === 'v' && st ? `<button class="btn" data-act="restart" data-p="${esc(it.p)}">从头播放</button>` : ''}
        <button class="btn sq${isFav(it.p) ? ' on' : ''}" data-act="fav" data-p="${esc(it.p)}" title="收藏">${ico('heart')}</button>
        <a class="btn sq" href="${esc(it.url)}" download="${esc(it.name)}" title="下载">${ico('dl')}</a>
        <button class="btn sq" data-act="share" data-p="${esc(it.p)}" title="生成分享链接">${ico('link')}</button>
        <button class="btn sq" data-act="reveal" data-p="${esc(it.p)}" title="打开所在文件夹">${ico('folder')}</button>
        <button class="btn sq" data-act="ren" data-p="${esc(it.p)}" title="重命名">${ico('edit')}</button>
        <button class="btn sq" data-act="mv" data-p="${esc(it.p)}" title="移动到…">${ico('move')}</button>
        <button class="btn sq danger" data-act="del" data-p="${esc(it.p)}" title="删除文件">${ico('trash')}</button>
      </div>
      <dl class="kv">${rows.map(r => `<dt>${r[0]}</dt><dd${['文件名', '位置', '标题', '艺术家', '专辑'].includes(r[0]) ? ' data-nt' : ''}>${esc(r[1])}</dd>`).join('')}</dl>
    </div></aside>`;
  d.hidden = false; d.dataset.p = it.p;
}
$('#drawer').addEventListener('click', e => { if (e.target === e.currentTarget) closeDrawer(); });

/* ---------- hover preview ---------- */
const hv = { card: null, t: 0, v: null };
function hoverStop() {
  clearTimeout(hv.t); hv.card = null;
  if (hv.v) { const v = hv.v; hv.v = null; try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { /* ignore */ } v.remove(); }
}
if (canHover) document.addEventListener('mouseover', e => {
  const c = e.target.closest && e.target.closest('.card.v');
  if (c === hv.card) return;
  hoverStop();
  if (!c || !SET.hover || WM.dragging) return;
  hv.card = c;
  hv.t = setTimeout(() => {
    const it = S.map.get(c.dataset.p), box = $('.thumb', c); if (!it || !box || !c.isConnected) return;
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.disablePictureInPicture = true;
    v.addEventListener('loadedmetadata', () => { const x = getPos(it.p); try { v.currentTime = x && !x.done && x.t > 5 ? x.t : (v.duration || 0) * .12; } catch (er) { /* ignore */ } v.play().catch(() => {}); });
    v.addEventListener('playing', () => v.classList.add('on'));
    v.addEventListener('error', () => { if (hv.v === v) hoverStop(); });
    v.src = it.url; hv.v = v; box.appendChild(v);
  }, 750);
});

/* ---------- floating window manager ---------- */
const stage = $('#stage');
const SIZES = [['1/4', .25], ['1/2', .5], ['3/4', .75]];     // share of the page area
const RATES = [2, 1.5, 1.25, 1, .75, .5];
const PWIN = /^#\/play\//.test(location.hash);              // this browser window is a stand-alone player
const PIP = !!document.pictureInPictureEnabled;
const WM = {
  wins: [], z: 10, act: null, seq: 0, dragging: false, saved: null,
  vp() { return { w: stage.clientWidth || innerWidth, h: stage.clientHeight || innerHeight }; },
  isFs() { return (document.fullscreenElement || document.webkitFullscreenElement) === stage; },

  open(it, ctx, restart, at) {
    const ex = this.wins.find(w => w.item.p === it.p);
    if (ex) { this.focus(ex); if (restart && ex.media) { ex.media.currentTime = 0; ex.media.play().catch(() => {}); } return ex; }
    const el = document.createElement('div'); el.className = 'win';
    el.innerHTML = `<div class="wbody"></div><div class="wshield"></div><div class="mlab" data-nt></div>
      <button class="wnav l" data-w="prev" title="上一个">${ico('chevl')}</button><button class="wnav r" data-w="next" title="下一个">${ico('chev')}</button>
      <div class="wbar"><span class="wt"></span>
        <div class="wtr">
          <div class="wsz">${SIZES.map(([l, f]) => `<button data-w="size" data-f="${f}" title="缩放到页面的 ${l}">${l}</button>`).join('')}<button class="wsm" data-w="max" title="铺满页面 / 还原">1</button></div>
          <div class="wbs">
            <button class="opt noav" data-w="prev" title="上一个">${ico('chevl')}</button><button class="opt noav" data-w="next" title="下一个">${ico('chev')}</button>
            <button class="opt" data-w="info" title="详情">${ico('info')}</button>
            <button class="wnw" data-w="newwin" title="在新的浏览器窗口中播放">${ico('ext')}</button>
            <button class="wmn" data-w="mini" title="缩小到右侧">${ico('mini')}</button><button class="wmx" data-w="max" title="铺满页面 / 还原">${ico('max')}</button>
            <button data-w="fs" title="全屏">${ico('fs')}</button><button class="x" data-w="close" title="关闭">${ico('x')}</button>
          </div>
        </div>
      </div>
      <div class="wtopc"><button class="wgrab" title="按住拖动窗口">${ico('grab')}</button><button class="wmemo" data-w="memo">${ico('memo')}</button></div>
      <button class="wsnd" data-w="unsil">${ico('mute')}<span>点击打开声音</span></button>
      <div class="wspin"><div class="spin"></div></div>
      <div class="wctl">
        <div class="wseek"><div class="tr"><i class="bf"></i><i class="pl"></i></div><b class="kn"></b><span class="tip" data-nt></span></div>
        <div class="wrow">
          <button data-w="pp" title="播放 / 暂停"></button>
          <button data-w="bk" title="快退 10 秒">${ico('back10')}</button><button data-w="fw" title="快进 10 秒">${ico('fwd10')}</button>
          <button class="opt" data-w="prev" title="上一个">${ico('chevl')}</button><button class="opt" data-w="next" title="下一个">${ico('chev')}</button>
          <button data-w="mute" title="静音 / 取消静音"></button><input class="wvol" type="range" min="0" max="1" step="0.02" title="音量">
          <span class="wtime" data-nt></span><span class="sp"></span>
          <button class="rt" data-w="rate" title="播放速度">1×</button>
          <button class="opt wpip" data-w="pip" title="画中画">${ico('pip')}</button>
        </div>
        <div class="wrates" hidden>${RATES.map(r => `<button data-w="setrate" data-r="${r}">${r}×</button>`).join('')}</div>
      </div>${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => `<div class="rs ${d}" data-d="${d}"></div>`).join('')}`;
    const w = { id: ++this.seq, el, body: $('.wbody', el), item: it, ctx: ctx && ctx.length ? ctx : [it], mode: 'n', back: null, ar: 16 / 9, sized: false, media: null, r: null, lastSave: 0, rate: 1, vol: 1, memo: 0, run: 0, lastT: 0 };
    stage.appendChild(el); this.wins.push(w);
    this.bind(w);
    this.load(w, it, restart, at);
    const v = this.vp();
    if (PWIN) { w.mode = 'max'; w.r = { x: 0, y: 0, w: v.w, h: v.h }; this.apply(w); }
    else if (this.isFs()) this.tile();
    else if (v.w < 760) { w.r = this.fit(w.ar, { x: 6, y: 56 + (this.wins.length - 1) % 5 * 30, w: v.w - 12, h: v.h * .5 }, true); this.apply(w); }
    else { w.r = this.normalRect(w); this.apply(w); }
    this.focus(w); this.dock();
    return w;
  },
  normalRect(w) {
    const v = this.vp(), ar = w.ar, off = ((this.wins.indexOf(w) + 6) % 6) * 28 - 56;
    if (w.item.kind === 'a') return { x: (v.w - 560) / 2 + off, y: Math.max(8, v.h - 400 + off / 2), w: 560, h: 250 };
    const W = Math.min(v.w * .74, 1280, v.h * .78 * ar), H = W / ar;
    return { x: (v.w - W) / 2 + off, y: Math.max(8, (v.h - H) / 2 - 20 + off), w: W, h: H };
  },
  fit(ar, box, top) {
    let W = box.w, H = W / ar; if (H > box.h) { H = box.h; W = H * ar; }
    return { x: box.x + (box.w - W) / 2, y: top ? box.y : box.y + (box.h - H) / 2, w: W, h: H };
  },
  apply(w, anim) {
    const s = w.el.style, r = w.r;
    w.el.classList.toggle('anim', !!anim);
    s.left = Math.round(r.x) + 'px'; s.top = Math.round(r.y) + 'px'; s.width = Math.round(r.w) + 'px'; s.height = Math.round(r.h) + 'px';
    w.el.classList.toggle('max', w.mode === 'max');
    const mini = w.mode === 'mini'; w.el.classList.toggle('mini', mini);
    this.ui(w);
    if (mini && w.zoom > 1) { w.zoom = 1; w.pan = { x: 0, y: 0 }; this.zoomApply(w); }
  },

  // size of the on-screen controls: --b is the edge of one button
  ui(w) {
    const W = w.el.clientWidth, H = w.el.clientHeight, c = w.el.classList; if (!W || w.mode === 'mini') return;
    const tiny = W < 330, compact = W < 480, v = w.item.kind === 'v';
    c.toggle('narrow', tiny); c.toggle('compact', compact); c.toggle('wide', W >= 860);
    const b = v ? (W / 2 - 28) / ((tiny ? 2 : compact ? 4 : 5) + 1) : W / (tiny ? 5 : compact ? 7 : 10);
    w.el.style.setProperty('--b', Math.round(clamp(Math.min(b, H / 5), 26, innerWidth >= 1900 ? 64 : 56)) + 'px');
    // the bottom row has its own room, so on a phone its buttons can be larger than those in the title bar
    const b2 = (W - (tiny ? 60 : 130)) / (tiny ? 4 : compact ? 5 : 8.4);
    w.el.style.setProperty('--c', Math.round(clamp(Math.min(b2, H / 4.5), 26, innerWidth >= 1900 ? 64 : 56)) + 'px');
    $$('.wsz button', w.el).forEach(x => x.classList.toggle('on', x.dataset.w === 'max' ? w.mode === 'max' && !PWIN : w.mode === 'n' && +x.dataset.f === w.szf));
  },
  wake(w, ms) {
    const c = w.el.classList; c.add('ui'); clearTimeout(w.uiT);
    w.uiT = setTimeout(() => {
      if (w.seeking || !$('.wrates', w.el).hidden || (canHover && $('.wctl:hover, .wbs:hover, .wsz:hover', w.el))) return this.wake(w);
      c.remove('ui');
    }, ms || 2800);
  },
  tick(w) {
    const m = w.media; if (!m) return;
    const d = isFinite(m.duration) ? m.duration : 0, t = m.currentTime, el = w.el, f = d ? clamp(t / d * 100, 0, 100) : 0;
    $('.wseek .pl', el).style.width = f + '%'; $('.wseek .kn', el).style.left = f + '%';
    let b = 0; for (let i = 0; i < m.buffered.length; i++) if (m.buffered.start(i) <= t + .5) b = Math.max(b, m.buffered.end(i));
    $('.wseek .bf', el).style.width = (d ? clamp(b / d * 100, 0, 100) : 0) + '%';
    const tx = fmtDur(t) + ' / ' + fmtDur(d), te = $('.wtime', el); if (te.textContent !== tx) te.textContent = tx;
  },
  btns(w) {
    const m = w.media; if (!m) return;
    const set = (a, n) => { const b = $(`[data-w="${a}"]`, w.el); if (b.dataset.i !== n) { b.dataset.i = n; b.innerHTML = ico(n); } };
    w.el.classList.toggle('idle0', m.paused);
    set('pp', m.paused ? 'playo' : 'pause'); set('mute', m.muted || !m.volume ? 'mute' : 'vol');
    $('.wvol', w.el).value = m.muted ? 0 : m.volume;
    $('[data-w="rate"]', w.el).textContent = (w.rate || 1) + '×';
    $$('.wrates button', w.el).forEach(b => b.classList.toggle('on', +b.dataset.r === (w.rate || 1)));
    const mb = $('.wmemo', w.el); mb.title = w.memo ? '回到记忆点 ' + fmtDur(w.memo) : '回到记忆点（还没有记录）'; mb.classList.toggle('off', !w.memo);
  },
  play(w) {
    const m = w.media, p = m && m.play();
    if (p && p.catch) p.catch(e => {
      // a fresh browser window may only start on its own without sound
      if (PWIN && e && e.name === 'NotAllowedError' && w.media === m && !m.muted) { m.muted = true; w.el.classList.add('nosnd'); m.play().catch(() => {}); }
    });
  },
  unsilence(w) { w.el.classList.remove('nosnd'); if (w.media) w.media.muted = false; },
  pp(w) { const m = w.media; if (!m) return; if (m.paused) this.play(w); else m.pause(); },
  skip(w, d) { const m = w.media; if (!m) return; m.currentTime = clamp(m.currentTime + d, 0, m.duration || 1e9); w.lastT = m.currentTime; this.tick(w); },
  // the remembered position is where this video was last really being watched: the saved position when it
  // was opened, or the place that was left by a jump after at least ten seconds of playback
  leave(w) { const m = w.media; if (m && w.item.kind === 'v' && w.run >= 10 && m.currentTime > 5) w.memo = m.currentTime; w.run = 0; this.btns(w); },
  toMemo(w) {
    const m = w.media; if (!m) return;
    if (!w.memo) { this.wtoast(w, '这个视频还没有记忆点'); return; }
    m.currentTime = w.memo; w.run = 0; this.wtoast(w, '已回到记忆点 ' + fmtDur(w.memo)); this.play(w); this.tick(w);
  },
  // resize to a share of the page (or, in a stand-alone player window, of the screen)
  sizeTo(w, f) {
    const k = Math.sqrt(f);
    if (PWIN) { sizeWindow(w.ar, k); return; }
    if (this.isFs() || document.fullscreenElement) return;
    const v = this.vp(), o = w.mode === 'n' ? w.r : { x: 0, y: 0, w: v.w, h: v.h }, r = this.fit(w.ar, { x: 0, y: 0, w: v.w * k, h: v.h * k });
    r.x = clamp(o.x + o.w / 2 - r.w / 2, 0, v.w - r.w); r.y = clamp(o.y + o.h / 2 - r.h / 2, 0, v.h - r.h);
    w.mode = 'n'; w.szf = f; w.sized = true; w.r = r; this.apply(w, true); this.minis();
  },
  dockH() { const d = $('.dock', stage); return (d ? d.offsetHeight : 60) + (innerWidth <= 760 ? 70 : 18) + 6; },

  load(w, it, restart, at) {
    this.save(w);
    const wasMuted = w.media ? w.media.muted : false;
    if (w.media) { try { w.media.pause(); w.media.removeAttribute('src'); w.media.load(); } catch (e) { /* ignore */ } }
    w.item = it; w.media = null; w.zoom = 1; w.pan = { x: 0, y: 0 };
    $('.wt', w.el).textContent = $('.mlab', w.el).textContent = fullName(it);
    w.body.className = 'wbody'; w.body.innerHTML = '';
    $$('.werr,.wtoast', w.el).forEach(e => e.remove());
    w.el.classList.remove('bad', 'buf', 'nosnd'); if (PWIN) document.title = fullName(it);
    const i = w.ctx.findIndex(c => c.p === it.p);
    $$('[data-w="prev"]', w.el).forEach(b => { b.disabled = i <= 0; }); $$('[data-w="next"]', w.el).forEach(b => { b.disabled = i < 0 || i >= w.ctx.length - 1; });
    w.el.classList.toggle('isimg', it.kind === 'i'); w.el.classList.toggle('isvid', it.kind === 'v'); w.el.classList.toggle('isaud', it.kind === 'a');
    const px = getPos(it.p); w.memo = it.kind === 'v' && px && !px.done && px.t > 5 ? px.t : 0; w.run = 0; w.lastT = 0;
    const refit = () => {
      if (w.mode === 'max' || this.isFs()) return;
      if (w.mode === 'mini') return this.minis();
      if (!w.r) return;
      const cx = w.r.x + w.r.w / 2, cy = w.r.y + w.r.h / 2, v = this.vp();
      let W = w.r.w, H = W / w.ar; const mh = v.h - this.dockH(); if (H > mh) { H = mh; W = H * w.ar; }
      w.r = { x: cx - W / 2, y: clamp(cy - H / 2, 0, Math.max(0, v.h - H)), w: W, h: H }; this.apply(w, true);
    };
    if (it.kind === 'v' || it.kind === 'a') {
      const m = document.createElement(it.kind === 'v' ? 'video' : 'audio');
      m.autoplay = true; m.preload = 'auto'; m.defaultPlaybackRate = m.playbackRate = w.rate; m.volume = w.vol; m.muted = wasMuted;
      if (it.kind === 'v') { m.playsInline = true; m.setAttribute('playsinline', ''); if (it.poster) m.poster = it.poster + '?th=jf3'; }
      w.media = m;
      m.addEventListener('loadedmetadata', () => {
        if (it.kind === 'v' && m.videoWidth && m.videoHeight) { w.ar = m.videoWidth / m.videoHeight; refit(); }
        const x = getPos(it.p);
        if (at > 0) { try { m.currentTime = Math.min(at, (m.duration || 1e9) - 1); } catch (e) { /* ignore */ } }
        else if (!restart && it.kind === 'v' && x && !x.done && x.t > 5 && (!m.duration || x.t < m.duration - 8)) {
          try { m.currentTime = x.t; } catch (e) { /* ignore */ }
          this.wtoast(w, '已从 ' + fmtDur(x.t) + ' 继续播放', '从头播放', () => { this.leave(w); m.currentTime = 0; m.play().catch(() => {}); });
        }
        this.tick(w);
      });
      const on = (evs, fn) => evs.split(' ').forEach(n => m.addEventListener(n, () => { if (w.media === m) fn(); }));
      on('timeupdate', () => { const t = m.currentTime, dt = t - w.lastT; if (!m.paused && !m.seeking && dt > 0 && dt < 3) w.run += dt; w.lastT = t; });
      on('timeupdate progress durationchange seeked', () => { if (w.mode !== 'mini') this.tick(w); });
      on('play pause volumechange ratechange loadedmetadata', () => this.btns(w));
      on('waiting', () => w.el.classList.add('buf')); on('playing canplay seeked pause error', () => w.el.classList.remove('buf'));
      on('play', () => this.wake(w));
      m.addEventListener('timeupdate', () => { const n = Date.now(); if (n - w.lastSave > 4000) this.save(w); });
      m.addEventListener('pause', () => { this.save(w); w.el.classList.add('idle0'); this.dock(); });
      m.addEventListener('play', () => { w.el.classList.remove('idle0'); this.dock(); });
      m.addEventListener('ended', () => {
        if (it.kind === 'v') { setPos(it.p, 0, m.duration, true); patchCards(it.p); }
        const nx = w.ctx[w.ctx.findIndex(c => c.p === it.p) + 1];
        if (nx && nx.kind === it.kind && (it.kind === 'a' || (SET.auto && (nx.dir === it.dir || (showOf(it) && showOf(it) === showOf(nx))))) && !this.wins.some(o => o.item.p === nx.p)) this.load(w, nx);
      });
      m.addEventListener('error', () => this.err(w));
      if (it.kind === 'a') {
        w.body.classList.add('au');
        w.body.innerHTML = `<div class="ad"><div class="ai">${ico('music')}</div><div data-nt><b>${esc(it.tt || it.title)}</b><small>${esc([it.artist, it.album].filter(Boolean).join(' · ') || it.rel)}</small></div></div>`;
      }
      m.src = it.url; w.body.appendChild(m);
      this.btns(w); this.tick(w); this.ui(w); this.play(w);
    } else {
      const im = document.createElement('img'); im.className = 'pv'; im.alt = it.name; im.draggable = false;
      // picture windows keep one shape whatever the picture's own proportions are
      if (w.ar !== 3 / 2) { w.ar = 3 / 2; refit(); }
      im.addEventListener('error', () => this.err(w));
      im.src = it.url; w.body.appendChild(im); w.img = im;
    }
  },
  save(w) {
    const m = w.media, it = w.item;
    if (!m || it.kind !== 'v' || !m.duration || !isFinite(m.duration) || m.readyState < 1) return;
    w.lastSave = Date.now();
    const t = m.currentTime, d = m.duration;
    if (t < 3 && !getPos(it.p)) return;
    setPos(it.p, t, d, t / d > .95 || d - t < 6);
  },
  saveAll() { this.wins.forEach(w => this.save(w)); },
  err(w) {
    if ($('.werr', w.el)) return;
    const it = w.item, e = document.createElement('div'); e.className = 'werr';
    e.innerHTML = `<div><b>浏览器无法播放这个文件</b><p><span data-nt>${esc(it.name)}</span><br>${it.kind === 'i' ? '浏览器不支持这种图片格式。' : '浏览器不支持它的封装或编码格式（常见于 HEVC、AC3/DTS 音轨、AVI、RMVB 等）。可以下载后用本地播放器打开，或复制链接到 IINA / VLC / Infuse 中播放。'}</p>
      <div class="acts"><a class="btn sm acc" href="${esc(it.url)}" download="${esc(it.name)}">${ico('dl')}下载</a><button class="btn sm" data-w="copy">复制链接</button></div></div>`;
    w.el.appendChild(e); w.el.classList.add('bad');
  },
  wtoast(w, msg, btn, fn) {
    $$('.wtoast', w.el).forEach(e => e.remove());
    const t = document.createElement('div'); t.className = 'wtoast';
    t.innerHTML = `<span>${esc(msg)}</span>${btn ? `<button>${esc(btn)}</button>` : ''}`;
    if (btn) $('button', t).addEventListener('click', e => { e.stopPropagation(); fn(); t.remove(); });
    w.el.appendChild(t); setTimeout(() => t.remove(), 7000);
  },

  focus(w) {
    if (!w) return;
    w.el.style.zIndex = ++this.z;
    this.wins.forEach(o => o.el.classList.toggle('act', o === w));
    this.act = w;
    if (SET.solo && w.media) this.wins.forEach(o => { if (o.media) o.media.muted = o !== w; });
  },
  step(w, d) { const i = w.ctx.findIndex(c => c.p === w.item.p), nx = w.ctx[i + d]; if (nx) { this.load(w, nx); patchCards(w.item.p); } },
  close(w) {
    this.save(w);
    if (PWIN) { pushState(true); window.close(); return; }
    clearTimeout(w.uiT); if (w.ro) w.ro.disconnect();
    if (w.media) { try { w.media.pause(); w.media.removeAttribute('src'); w.media.load(); } catch (e) { /* ignore */ } }
    if (document.fullscreenElement === w.el) document.exitFullscreen().catch(() => {});
    w.el.remove(); this.wins.splice(this.wins.indexOf(w), 1);
    if (this.act === w) { this.act = null; const top = this.wins.slice().sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]; if (top) this.focus(top); }
    if (!this.wins.length && this.isFs()) this.exitFs();
    else if (this.isFs()) this.tile(); else this.minis();
    this.dock(); patchCards(w.item.p);
    if (!this.wins.length && S.view === 'home') render();
  },
  closeAll() { this.wins.slice().forEach(w => this.close(w)); },

  toggleMini(w) {
    if (this.isFs() || PWIN) return;
    if (w.mode === 'mini') { w.mode = 'n'; w.r = this.clampR(w.back || this.normalRect(w)); this.apply(w, true); this.minis(); return; }
    if (w.mode === 'n') w.back = Object.assign({}, w.r);
    w.mode = 'mini'; this.minis();
  },
  // shrunk windows: one column on the right edge; the page makes room for it, and the
  // windows near the pointer grow like a dock (cy = pointer position, undefined = at rest)
  minis(cy) {
    const v = this.vp(), ms = this.wins.filter(w => w.mode === 'mini'), n = ms.length;
    let strip = $('.ministrip', stage);
    const small = v.w < 760, gap = 8, mr = small ? 6 : 10;
    const top = small ? 58 : 66, avail = Math.max(120, v.h - top - (small ? 136 : 20));
    const hs = ms.map(w => w.item.kind === 'a' ? 9 / 16 : clamp(1 / w.ar, .45, 1.5)), sum = hs.reduce((a, b) => a + b, 0);
    let bw = small ? 64 : 108;
    if (n && bw * sum + gap * (n - 1) > avail) bw = Math.max(24, (avail - gap * (n - 1)) / sum);
    const key = n ? Math.round(bw + mr * 2) : 0;
    if (this.miniW !== key) {
      this.miniW = key;
      document.body.classList.toggle('hasmini', !!n);
      document.documentElement.style.setProperty('--mini', key + 'px');
    }
    if (!n) { if (strip) strip.remove(); this.mag = false; stage.classList.remove('mag'); return; }
    if (!strip) { strip = document.createElement('div'); strip.className = 'ministrip'; stage.appendChild(strip); }
    const h0 = hs.map(x => x * bw), total = h0.reduce((a, b) => a + b, 0) + gap * (n - 1), y0 = top + (avail - total) / 2;
    const mag = cy != null; this.mag = mag; stage.classList.toggle('mag', mag);
    let sc = h0.map(() => 1), shift = 0, maxS = 1;
    if (mag) {
      maxS = Math.max(1, Math.min(small ? 1.8 : 2.4, v.w * .6 / bw, v.h * .5 / Math.max.apply(null, h0)));
      const R = Math.max(150, (total / n) * 2.4); let y = y0;
      sc = h0.map(h => { const d = Math.abs(cy - (y + h / 2)); y += h + gap; return d < R ? 1 + (maxS - 1) * (.5 + .5 * Math.cos(Math.PI * d / R)) : 1; });
      // keep the spot under the pointer under the pointer while everything grows
      const c = clamp(cy, y0, y0 + total); let a = y0, b = y0, at = null;
      for (let k = 0; k < n && at == null; k++) {
        const H = h0[k] * sc[k];
        if (c <= a + h0[k]) at = b + (c - a) / h0[k] * H;
        else if (k === n - 1 || c <= a + h0[k] + gap) at = b + H + (c - a - h0[k]);
        a += h0[k] + gap; b += H + gap;
      }
      shift = c - at;
    }
    let y = y0 + shift;
    ms.forEach((w, k) => {
      const W = bw * sc[k], H = h0[k] * sc[k], box = { x: v.w - mr - W, y, w: W, h: H };
      const r = w.item.kind === 'a' ? box : this.fit(w.ar, box); r.x = box.x + box.w - r.w;
      w.r = r; this.apply(w, true); y += H + gap;
    });
    const sw = bw * maxS + mr + 14, st = strip.style;
    st.left = Math.round(v.w - (mag ? sw : bw + mr + 8)) + 'px'; st.top = Math.round(Math.min(y0 + shift, y0) - 10) + 'px';
    st.width = Math.round(mag ? sw : bw + mr + 8) + 'px'; st.height = Math.round(Math.max(y - gap, y0 + total) - Math.min(y0 + shift, y0) + 20) + 'px';
  },
  toggleMax(w) {
    if (PWIN) { sizeWindow(0, 1); return; }
    if (this.isFs()) return;
    if (w.mode === 'max') { w.mode = 'n'; w.r = this.clampR(w.back || this.normalRect(w)); this.apply(w, true); return; }
    if (w.mode === 'n') w.back = Object.assign({}, w.r);
    const v = this.vp(); w.mode = 'max'; w.r = { x: 0, y: 0, w: v.w, h: v.h }; this.apply(w, true); this.focus(w); this.minis();
  },
  fsWin(w) {
    const d = document, cur = d.fullscreenElement || d.webkitFullscreenElement;
    if (cur === w.el) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    const rq = w.el.requestFullscreen || w.el.webkitRequestFullscreen;
    if (rq) { const p = rq.call(w.el); if (p && p.catch) p.catch(() => {}); }
    else if (w.media && w.media.webkitEnterFullscreen) w.media.webkitEnterFullscreen();
    else toast('这个浏览器不支持全屏', true);
  },
  clampR(r) {
    const v = this.vp(); r = Object.assign({}, r);
    if (r.w > v.w) { r.h *= v.w / r.w; r.w = v.w; }
    if (r.h > v.h) { r.w *= v.h / r.h; r.h = v.h; }
    r.x = clamp(r.x, 80 - r.w, v.w - 80); r.y = clamp(r.y, 0, Math.max(0, v.h - 44));
    return r;
  },
  tile() {
    const ws = this.wins, n = ws.length; if (!n) return;
    const v = this.vp(), fs = this.isFs(), pad = fs ? 0 : 10, gap = fs ? 2 : 10;
    const area = { x: pad, y: pad, w: v.w - pad * 2, h: v.h - pad * 2 - (fs ? 0 : this.dockH()) };
    let best = 1, bs = 0;
    for (let c = 1; c <= n; c++) {
      const r = Math.ceil(n / c), cw = (area.w - gap * (c - 1)) / c, ch = (area.h - gap * (r - 1)) / r, s = Math.min(cw, ch * 16 / 9);
      if (s > bs) { bs = s; best = c; }
    }
    const cols = best, rows = Math.ceil(n / cols);
    const tw = Math.min((area.w - gap * (cols - 1)) / cols, ((area.h - gap * (rows - 1)) / rows) * 16 / 9), th = tw * 9 / 16;
    const oy = (area.h - (rows * th + (rows - 1) * gap)) / 2;
    ws.forEach((w, i) => {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - cols * (rows - 1) : cols, col = i % cols;
      const ox = (area.w - (inRow * tw + (inRow - 1) * gap)) / 2;
      const box = { x: area.x + ox + col * (tw + gap), y: area.y + oy + row * (th + gap), w: tw, h: th };
      w.mode = 'n'; w.sized = true; w.szf = 0;
      w.r = w.item.kind === 'a' ? this.fit(560 / 250, box) : this.fit(w.ar, box);
      this.apply(w, true);
    });
    this.minis();
  },
  allMini() { if (this.isFs()) return; this.wins.forEach(w => { if (w.mode !== 'mini') { if (w.mode === 'n') w.back = Object.assign({}, w.r); w.mode = 'mini'; } }); this.minis(); },
  stageFs() {
    if (this.isFs()) return this.exitFs();
    const rq = stage.requestFullscreen || stage.webkitRequestFullscreen;
    if (!rq) { this.tile(); toast('这个浏览器不支持多窗口全屏，已改为平铺'); return; }
    this.saved = this.wins.map(w => ({ w, r: Object.assign({}, w.r), mode: w.mode }));
    const p = rq.call(stage); if (p && p.catch) p.catch(() => { this.saved = null; this.tile(); });
  },
  exitFs() { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); },
  onFs() {
    const on = this.isFs();
    stage.classList.toggle('fs', on);
    if (on) setTimeout(() => this.tile(), 60);
    else if (this.saved) {
      this.saved.forEach(s => { if (this.wins.includes(s.w)) { s.w.mode = s.mode; s.w.r = this.clampR(s.r); this.apply(s.w, true); } });
      this.saved = null; this.minis();
    }
    this.dock();
  },
  toggleAll() {
    const ms = this.wins.filter(w => w.media), anyPlaying = ms.some(w => !w.media.paused);
    ms.forEach(w => { if (anyPlaying) w.media.pause(); else w.media.play().catch(() => {}); });
  },
  dock() {
    let d = $('.dock', stage);
    if (PWIN) return;
    if (!this.wins.length) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('div'); d.className = 'dock'; stage.appendChild(d); }
    const ms = this.wins.filter(w => w.media), playing = ms.some(w => !w.media.paused), fs = this.isFs();
    d.innerHTML = `<span class="cn">${this.wins.length} 个窗口</span>
      <button data-dk="tile" title="平铺所有窗口">${ico('tile')}<span>平铺</span></button>
      <button data-dk="mini" title="全部缩小到右侧"${fs ? ' disabled style="opacity:.3"' : ''}>${ico('mini')}<span>全部缩小</span></button>
      <button data-dk="fs" class="${fs ? 'on' : ''}" title="所有窗口一起全屏播放">${ico('fs')}<span>${fs ? '退出全屏' : '多窗口全屏'}</span></button>
      <i class="dv"></i>
      <button data-dk="solo" class="${SET.solo ? 'on' : ''}" title="${SET.solo ? '当前：只有选中的窗口出声（点击切换为全部出声）' : '当前：所有窗口同时出声（点击切换）'}">${ico('vol')}<span>${SET.solo ? '单窗口出声' : '全部出声'}</span></button>
      ${ms.length ? `<button data-dk="pp" title="全部播放 / 暂停">${ico(playing ? 'pause' : 'playo')}<span>${playing ? '全部暂停' : '全部播放'}</span></button>` : ''}
      <i class="dv"></i>
      <button data-dk="close" class="x" title="关闭所有窗口">${ico('x')}</button>`;
  },

  bind(w) {
    const el = w.el;
    // selecting a window may switch its sound on; remember what the mute button showed before that
    el.addEventListener('pointerdown', e => { w.mb = w.media ? w.media.muted : null; w.pt = e.pointerType; this.focus(w); }, true);
    if (window.ResizeObserver) { w.ro = new ResizeObserver(() => this.ui(w)); w.ro.observe(el); }
    el.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && w.item.kind === 'v') this.wake(w); });
    el.addEventListener('focusin', () => this.wake(w));
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !w.seeking) this.wake(w, 400); });
    w.body.addEventListener('click', e => {
      if (w.item.kind !== 'v' || e.target !== w.media) return;
      const rm = $('.wrates', el);
      if (!rm.hidden) { rm.hidden = true; return; }
      if (el.classList.contains('nosnd')) return this.unsilence(w);
      if (w.pt === 'touch') { if (el.classList.contains('ui')) { clearTimeout(w.uiT); el.classList.remove('ui'); } else this.wake(w, 4000); return; }
      this.pp(w);
    });
    w.body.addEventListener('dblclick', e => { if (w.item.kind === 'v' && e.target === w.media && w.pt !== 'touch') this.fsWin(w); });
    const vol = $('.wvol', el);
    vol.addEventListener('input', () => { if (!w.media) return; el.classList.remove('nosnd'); w.vol = +vol.value; w.media.volume = w.vol; w.media.muted = !w.vol; });
    vol.addEventListener('change', () => vol.blur());
    if (!PIP) $('.wpip', el).remove();
    const sk = $('.wseek', el), tip = $('.tip', sk);
    const skAt = e => { const b = $('.tr', sk).getBoundingClientRect(); return clamp((e.clientX - b.left) / (b.width || 1), 0, 1); };
    const skTip = f => { tip.style.left = f * 100 + '%'; tip.textContent = fmtDur(f * (w.media && w.media.duration || 0)); };
    sk.addEventListener('pointermove', e => {
      const m = w.media; if (!m || !m.duration) return;
      const f = skAt(e); skTip(f);
      if (w.seeking) { w.skf = f; $('.pl', sk).style.width = $('.kn', sk).style.left = f * 100 + '%'; if (!m.seeking) m.currentTime = f * m.duration; }
    });
    sk.addEventListener('pointerdown', e => {
      const m = w.media; if (e.button !== 0 || !m || !m.duration || !isFinite(m.duration)) return;
      e.preventDefault(); try { sk.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ }
      this.leave(w); w.seeking = true; sk.classList.add('on'); w.skf = skAt(e); skTip(w.skf); m.currentTime = w.skf * m.duration;
    });
    const skEnd = () => { if (!w.seeking) return; w.seeking = false; sk.classList.remove('on'); const m = w.media; if (m && m.duration) { m.currentTime = w.skf * m.duration; w.lastT = m.currentTime; this.tick(w); } this.wake(w); };
    sk.addEventListener('pointerup', skEnd); sk.addEventListener('pointercancel', skEnd);
    el.addEventListener('click', e => {
      if (w.mode === 'mini') { e.stopPropagation(); this.toggleMini(w); this.focus(w); return; }
      const b = e.target.closest('[data-w]'); if (!b) return;
      e.stopPropagation();
      if (e.detail) b.blur();
      const a = b.dataset.w, m = w.media, rm = $('.wrates', el);
      if (a !== 'rate') rm.hidden = true;
      if (w.item.kind !== 'i') this.wake(w);
      if (a === 'pp') this.pp(w); else if (a === 'bk') this.skip(w, -10); else if (a === 'fw') this.skip(w, 10);
      else if (a === 'mute') { const was = e.detail && w.mb != null ? w.mb : m.muted || !m.volume; w.mb = null; el.classList.remove('nosnd'); if (was && !m.volume) m.volume = w.vol = 1; m.muted = !was; }
      else if (a === 'rate') rm.hidden = !rm.hidden;
      else if (a === 'setrate') { w.rate = +b.dataset.r; m.defaultPlaybackRate = m.playbackRate = w.rate; this.btns(w); }
      else if (a === 'pip') { (document.pictureInPictureElement === m ? document.exitPictureInPicture() : m.requestPictureInPicture()).catch(() => {}); }
      else if (a === 'memo') this.toMemo(w);
      else if (a === 'size') this.sizeTo(w, +b.dataset.f);
      else if (a === 'unsil') this.unsilence(w);
      else if (a === 'newwin') { this.save(w); const t = m ? m.currentTime : 0; if (openWindow(w.item, t) && m) m.pause(); }
      else if (a === 'close') this.close(w); else if (a === 'mini') this.toggleMini(w); else if (a === 'max') this.toggleMax(w);
      else if (a === 'fs') this.fsWin(w); else if (a === 'prev') this.step(w, -1); else if (a === 'next') this.step(w, 1);
      else if (a === 'info') { if (document.fullscreenElement) this.exitFs(); showInfo(w.item); }
      else if (a === 'copy') { const u = location.origin + w.item.url; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast('链接已复制'), () => toast(u)); }
    });
    const bar = $('.wbar', el);
    bar.addEventListener('dblclick', e => { if (!e.target.closest('button')) this.toggleMax(w); });
    const startMove = e => {
      if (PWIN || this.isFs() || document.fullscreenElement === el) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY; let moved = false, r0 = Object.assign({}, w.r);
      const tgt = e.currentTarget; try { tgt.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ }
      const mv = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        if (!moved) { moved = true; this.dragging = true; el.classList.add('drag'); el.classList.remove('anim'); if (w.mode === 'mini') w.mode = 'n';
          // a window that fills the page shrinks back to its own size under the pointer
          if (w.mode === 'max') { const k = w.back || this.normalRect(w); w.mode = 'n'; w.r = { x: sx - k.w / 2, y: Math.max(0, sy - 24), w: k.w, h: k.h }; r0 = Object.assign({}, w.r); this.apply(w); } }
        const v = this.vp();
        w.r.x = clamp(r0.x + dx, 80 - r0.w, v.w - 80); w.r.y = clamp(r0.y + dy, 0, v.h - 44);
        el.style.left = Math.round(w.r.x) + 'px'; el.style.top = Math.round(w.r.y) + 'px';
      };
      const up = () => { tgt.removeEventListener('pointermove', mv); tgt.removeEventListener('pointerup', up); tgt.removeEventListener('pointercancel', up); el.classList.remove('drag'); this.dragging = false; w.endMove = null; if (moved) w.justDragged = Date.now(); };
      w.endMove = up;
      tgt.addEventListener('pointermove', mv); tgt.addEventListener('pointerup', up); tgt.addEventListener('pointercancel', up);
    };
    $('.wgrab', el).addEventListener('pointerdown', e => { if (e.button === 0) startMove(e); });
    bar.addEventListener('pointerdown', e => { if (!e.target.closest('button') && e.button === 0) startMove(e); });

    // images: one finger or the mouse drags the window (pans when zoomed in), two fingers pinch,
    // the wheel zooms at the pointer, double-click toggles zoom
    const pts = new Map(); let pinch = null, panning = false, swipe = null;
    const mid = () => { const a = Array.from(pts.values()); return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1 }; };
    w.body.addEventListener('pointerdown', e => {
      if (!w.img || e.target !== w.img || e.button !== 0 || pts.size >= 2) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { if (w.endMove) w.endMove(); e.preventDefault(); panning = false; if (swipe) { swipe = null; w.img.style.transform = ''; } pinch = mid(); try { w.body.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } return; }
      if (w.zoom <= 1 && e.pointerType === 'touch' && w.mode !== 'mini') {
        // a finger on the picture swipes to the previous / next one; the title bar still moves the window
        e.preventDefault(); swipe = { x: e.clientX, y: e.clientY, on: false };
        try { w.body.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ }
        return;
      }
      if (w.zoom <= 1) return startMove(e);
      e.preventDefault(); panning = true;
      try { w.body.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ }
    });
    w.body.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2 && pinch) {
        const m = mid(); w.pan.x += m.x - pinch.x; w.pan.y += m.y - pinch.y;
        this.zoomTo(w, w.zoom * m.d / pinch.d, m.x, m.y); pinch = m;
      } else if (swipe) {
        const sx = e.clientX - swipe.x, sy = e.clientY - swipe.y;
        if (!swipe.on && Math.abs(sx) > 8 && Math.abs(sx) > Math.abs(sy)) swipe.on = true;
        if (swipe.on) { w.img.style.transition = ''; w.img.style.transform = `translateX(${sx * .7}px)`; }
      } else if (panning) { w.pan.x += dx; w.pan.y += dy; this.zoomApply(w); }
    });
    const pend = e => {
      if (!pts.delete(e.pointerId)) return;
      if (swipe) {
        const sx = e.clientX - swipe.x, sy = e.clientY - swipe.y, go = swipe.on && e.type === 'pointerup' && Math.abs(sx) > Math.max(45, Math.abs(sy) * 1.3);
        const i = w.ctx.findIndex(c => c.p === w.item.p), nx = go ? w.ctx[i + (sx < 0 ? 1 : -1)] : null, im = w.img;
        swipe = null;
        if (nx) this.step(w, sx < 0 ? 1 : -1);
        else if (im) { im.style.transition = 'transform .18s'; im.style.transform = ''; setTimeout(() => { im.style.transition = ''; }, 200); }
        return;
      }
      if (pinch) { pinch = null; if (w.zoom < 1.04) { w.zoom = 1; w.pan = { x: 0, y: 0 }; this.zoomApply(w); } }
      panning = pts.size === 1 && w.zoom > 1;
    };
    w.body.addEventListener('pointerup', pend); w.body.addEventListener('pointercancel', pend);
    w.body.addEventListener('wheel', e => {
      if (!w.img) return; e.preventDefault();
      const f = e.ctrlKey ? Math.exp(-e.deltaY * .012) : (e.deltaY < 0 ? 1.15 : 1 / 1.15);
      this.zoomTo(w, w.zoom * f, e.clientX, e.clientY);
    }, { passive: false });
    w.body.addEventListener('dblclick', e => { if (!w.img || e.target !== w.img) return; if (w.zoom > 1) { w.zoom = 1; w.pan = { x: 0, y: 0 }; this.zoomApply(w); } else this.zoomTo(w, 2.5, e.clientX, e.clientY); });

    $$('.rs', el).forEach(h => h.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      const d = h.dataset.d, sx = e.clientX, sy = e.clientY, r0 = Object.assign({}, w.r);
      const lock = w.item.kind !== 'a' ? w.ar : 0, minW = w.item.kind === 'a' ? 320 : 200, minH = w.item.kind === 'a' ? 190 : 112;
      try { h.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } el.classList.add('drag'); el.classList.remove('anim'); this.dragging = true;
      if (w.mode === 'mini') w.mode = 'n';
      const mv = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        let W = r0.w, H = r0.h;
        if (d.includes('e')) W = r0.w + dx; if (d.includes('w')) W = r0.w - dx;
        if (d.includes('s')) H = r0.h + dy; if (d.includes('n')) H = r0.h - dy;
        W = Math.max(minW, W); H = Math.max(minH, H);
        if (lock) { if (d === 'n' || d === 's') W = H * lock; else H = W / lock; if (W < minW) { W = minW; H = W / lock; } }
        let x = d.includes('w') ? r0.x + r0.w - W : r0.x, y = d.includes('n') ? r0.y + r0.h - H : r0.y;
        if (lock && (d === 'n' || d === 's')) x = r0.x + (r0.w - W) / 2;
        w.r = { x, y, w: W, h: H }; w.sized = true; w.szf = 0; this.apply(w);
      };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); el.classList.remove('drag'); this.dragging = false; };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    }));
  },
  // zoom so that the part of the picture under (px, py) stays there
  zoomTo(w, z, px, py) {
    const b = w.body.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const qx = (px - cx - w.pan.x) / w.zoom, qy = (py - cy - w.pan.y) / w.zoom;
    w.zoom = clamp(z, 1, 10);
    w.pan = w.zoom === 1 ? { x: 0, y: 0 } : { x: px - cx - w.zoom * qx, y: py - cy - w.zoom * qy };
    this.zoomApply(w);
  },
  zoomApply(w) {
    if (!w.img) return;
    if (w.zoom <= 1) { w.img.style.transform = ''; return; }
    const mx = (w.zoom - 1) * w.body.clientWidth / 2, my = (w.zoom - 1) * w.body.clientHeight / 2;
    w.pan.x = clamp(w.pan.x, -mx, mx); w.pan.y = clamp(w.pan.y, -my, my);
    w.img.style.transform = `translate(${w.pan.x}px, ${w.pan.y}px) scale(${w.zoom})`;
  },
};
stage.addEventListener('click', e => {
  const b = e.target.closest('[data-dk]'); if (!b) return;
  const a = b.dataset.dk;
  if (a === 'tile') WM.tile(); else if (a === 'mini') WM.allMini(); else if (a === 'fs') WM.stageFs();
  else if (a === 'solo') { SET.solo = !SET.solo; saveSet(); if (SET.solo && WM.act) WM.focus(WM.act); else if (!SET.solo) WM.wins.forEach(w => { if (w.media) w.media.muted = false; }); toast(SET.solo ? '只有选中的窗口出声' : '所有窗口同时出声'); }
  else if (a === 'pp') WM.toggleAll(); else if (a === 'close') WM.closeAll();
  WM.dock();
});
let wakeT = 0;
stage.addEventListener('pointermove', () => { if (!stage.classList.contains('fs')) return; stage.classList.add('wake'); clearTimeout(wakeT); wakeT = setTimeout(() => stage.classList.remove('wake'), 2500); });
let magY = null, magT = 0;
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || WM.dragging) return;
  const over = e.target && e.target.closest && e.target.closest('.win.mini, .ministrip');
  if (!over && !WM.mag) return;
  magY = over ? e.clientY : null;
  if (!magT) magT = requestAnimationFrame(() => { magT = 0; WM.minis(magY == null ? undefined : magY); });
});
document.addEventListener('pointerleave', () => { if (WM.mag) WM.minis(); });
document.addEventListener('fullscreenchange', () => WM.onFs());
document.addEventListener('webkitfullscreenchange', () => WM.onFs());
let rzT = 0;
addEventListener('resize', () => {
  clearTimeout(rzT); rzT = setTimeout(() => {
    applyLook();
    if (WM.isFs()) return WM.tile();
    const v = WM.vp();
    WM.wins.forEach(w => { if (w.mode === 'max') w.r = { x: 0, y: 0, w: v.w, h: v.h }; else if (w.mode === 'n') w.r = WM.clampR(w.r); WM.apply(w); });
    WM.minis();
  }, 120);
});

/* ---------- stand-alone player: the same player in a browser window of its own ---------- */
function openWindow(it, t) {
  const sw = screen.availWidth, sh = screen.availHeight, ar = it.w && it.h ? it.w / it.h : 16 / 9, r = WM.fit(ar, { x: 0, y: 0, w: Math.min(1440, sw * .8), h: sh * .8 });
  const u = location.origin + location.pathname + '#/play/' + Math.floor(t || 0) + '/' + enc(it.p.slice(ROOT.length + 1));
  // "popup" makes it a separate browser window instead of a tab
  const x = window.open(u, '_blank', `popup=yes,width=${Math.round(r.w)},height=${Math.round(r.h)},left=${Math.round((screen.availLeft || 0) + (sw - r.w) / 2)},top=${Math.round((screen.availTop || 0) + (sh - r.h) / 2)}`);
  if (!x) toast('浏览器拦截了新窗口，请允许本站弹出窗口', true);
  return x;
}
function sizeWindow(ar, k) {
  const sw = screen.availWidth, sh = screen.availHeight, dw = outerWidth - innerWidth, dh = outerHeight - innerHeight;
  const r = k < 1 && ar ? WM.fit(ar, { x: 0, y: 0, w: sw * k - dw, h: sh * k - dh }) : { w: sw - dw, h: sh - dh };
  try { resizeTo(Math.round(r.w + dw), Math.round(r.h + dh)); moveTo(Math.round((screen.availLeft || 0) + (sw - r.w - dw) / 2), Math.round((screen.availTop || 0) + (sh - r.h - dh) / 2)); } catch (e) { /* not allowed in this browser */ }
}
function playPage() {
  document.body.classList.add('pwin');
  const h = location.hash.replace(/^#\/play\//, ''), i = h.indexOf('/'); let rel = h.slice(i + 1);
  try { rel = decodeURIComponent(rel); } catch (e) { /* keep */ }
  const it = S.map.get(ROOT + '/' + rel);
  if (!it) { $('#boot').hidden = false; $('#boot').innerHTML = '<div class="empty"><div><b>找不到这个视频</b><span>它可能已被移动或删除，或者服务器还在建立索引</span></div></div>'; return; }
  const sh = showOf(it), ctx = sh ? sh.items : S.items.filter(x => x.kind === it.kind && x.dir === it.dir && !x.hid).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  WM.open(it, ctx, false, +h.slice(0, i) || 0);
}

/* ---------- actions ---------- */
function ctxOf(el, it) {
  const sh = it.kind === 'v' && S.view !== 'fav' && S.view !== 'files' && showOf(it);
  if (sh) return sh.items;                                  // previous / next step through the series
  if (!el) return [it];
  const box = el.closest('.row,.grid,.flist');
  if (!box) return [it];
  const l = $$('[data-p]', box).map(x => S.map.get(x.dataset.p)).filter(x => x && x.kind === it.kind);
  if (S.cur && (S.view === 'videos' || S.view === 'images' || S.view === 'music') && S.cur.length > l.length && S.cur.includes(it)) return S.cur;
  return l.length ? l : [it];
}
function openItem(it, el, restart) {
  if (it.kind === 'o') { window.open(it.url, '_blank', 'noopener'); return; }
  hoverStop();
  WM.open(it, ctxOf(el, it), restart);
}
function toggleFav(p) {
  const on = !isFav(p); setFav(p, on);
  toast(on ? '已加入收藏' : '已取消收藏');
  if (S.view === 'fav' || (S.view === 'home')) render(); else { patchCards(p); renderSide(); }
  const d = $('#drawer'); if (!d.hidden && d.dataset.p === p) showInfo(S.map.get(p));
}
async function reload(quiet) {
  const b = $('[data-act="reload"]'); if (b) b.style.animation = 'spin .8s linear infinite';
  try { await Promise.all([loadLib(), pullState()]); render(); afterLib(); if (!quiet) toast('媒体库已刷新，共 ' + S.items.length + ' 个文件'); }
  catch (e) { if (e instanceof AuthErr) showLogin(); else toast('刷新失败，请检查网络', true); }
  if (b) b.style.animation = '';
  if (S.indexing) { clearTimeout(idxT); idxT = setTimeout(() => reload(true), 20000); }
}
let idxT = 0;
function uploadFiles(files) {
  const dirp = S.dir ? ROOT + '/' + S.dir : ROOT, list = Array.from(files); if (!list.length) return;
  const bar = document.createElement('div'); bar.className = 'upbar'; bar.innerHTML = '<div></div><div class="pb"><i style="width:0"></i></div>';
  document.body.appendChild(bar);
  let i = 0, fail = 0;
  const next = () => {
    if (i >= list.length) {
      bar.remove(); toast(fail ? `上传完成，${fail} 个失败` : `已上传 ${list.length} 个文件`, !!fail);
      if (S.view === 'files') render(); setTimeout(() => reload(true), 1500); return;
    }
    const f = list[i++], x = new XMLHttpRequest();
    bar.firstChild.textContent = `正在上传 ${i} / ${list.length}：${f.name}`;
    x.open('PUT', '/' + enc(dirp) + '/' + encodeURIComponent(f.name));
    x.upload.onprogress = e => { if (e.lengthComputable) $('i', bar).style.width = (e.loaded / e.total * 100).toFixed(1) + '%'; };
    x.onload = () => { if (x.status >= 300) fail++; next(); };
    x.onerror = () => { fail++; next(); };
    x.send(f);
  };
  next();
}
$('#upfile').addEventListener('change', e => { uploadFiles(e.target.files); e.target.value = ''; });
$('#impfile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importState(f); });

document.addEventListener('click', e => {
  if (S.selMode && S.view === 'files' && !e.target.closest('.bar,.crumbs,.pop,.modal,.win,.dock,#side,#top,#drawer')) {
    const c = e.target.closest('[data-p]'), d = e.target.closest('[data-dir]'), v = $('#view');
    const k = c && v.contains(c) ? 'f:' + c.dataset.p : d && v.contains(d) ? 'd:' + ROOT + '/' + d.dataset.dir : '';
    if (k) { e.preventDefault(); if (S.sel.has(k)) S.sel.delete(k); else S.sel.add(k); render(); return; }
  }
  const a = e.target.closest('[data-act]');
  if (a) {
    const act = a.dataset.act, holder = a.dataset.p ? a : a.closest('[data-p]'), p = holder && holder.dataset.p, it = p && S.map.get(p);
    if (act === 'eye') { const i = $('#lpw'); i.type = i.type === 'password' ? 'text' : 'password'; i.focus(); return; }
    if (act === 'lang') { switchLang(); return; }
    e.preventDefault();
    if (act === 'fav' && p) toggleFav(p);
    else if (act === 'info' && it) showInfo(it);
    else if (act === 'newwin' && it) openWindow(it);
    else if (act === 'play' && it) { closeDrawer(); openItem(it, holder.closest('.card,.frow')); }
    else if (act === 'restart' && it) { closeDrawer(); openItem(it, null, true); }
    else if (act === 'reveal' && it) { closeDrawer(); go('#/files/' + enc(it.rel)); }
    else if (act === 'del' && it) opDelete([tgtOf(it.p)]);
    else if (act === 'closedrawer') closeDrawer();
    else if (act === 'filter') filterPop(a, a.dataset.k, a.dataset.fk);
    else if (act === 'favonly') { const f = fof(a.dataset.k); f.fav = !f.fav; render(); }
    else if (act === 'clearf') { S.f[a.dataset.k] = { fav: false }; render(); }
    else if (act === 'sort') { const k = a.dataset.k; openPop(a, () => '<div class="ph">排序方式</div>' + KS[k].map(s => `<button class="${(S.sort[k] || KS[k][0]) === s ? 'on' : ''}" data-v="${s}"><span class="lb">${SORTS[s][0]}</span>${(S.sort[k] || KS[k][0]) === s ? ico('check') : ''}</button>`).join(''), b => { S.sort[k] = b.dataset.v; render(); return false; }); }
    else if (act === 'part') { S.part[S.show] = a.dataset.v; render(); }
    else if (act === 'shape') { SET.poster = a.dataset.v === '1'; saveSet(); applyLook(); render(); }
    else if (act === 'settings') settingsPop(a);
    else if (act === 'reload') reload();
    else if (act === 'logout') logout();
    else if (act === 'upload') $('#upfile').click();
    else if (act.startsWith('hub-')) HUB.act(act, a);
    else if (act === 'mkdir') opMkdir();
    else if (act === 'libs') showLibs();
    else if (act === 'selmode') { S.selMode = !S.selMode; S.sel.clear(); render(); }
    else if (act === 'selall') { const dirp = S.dir ? ROOT + '/' + S.dir : ROOT, all = (S.curDirs || []).length + (S.curFiles || []).length; if (S.sel.size === all) S.sel.clear(); else { (S.curDirs || []).forEach(n => S.sel.add('d:' + dirp + '/' + n)); (S.curFiles || []).forEach(f => S.sel.add('f:' + f.p)); } render(); }
    else if (act === 'fm-rename') { const t = selTargets()[0]; if (t) opRename(t); }
    else if (act === 'fm-move') opMoveCopy(selTargets(), false);
    else if (act === 'fm-copy') opMoveCopy(selTargets(), true);
    else if (act === 'fm-dl') opDownload(selTargets());
    else if (act === 'fm-share') opShare(selTargets());
    else if (act === 'share' && it) opShare([tgtOf(it.p)]);
    else if (act === 'fm-del') opDelete(selTargets());
    else if (act === 'ren' && it) opRename(tgtOf(it.p));
    else if (act === 'mv' && it) opMoveCopy([tgtOf(it.p)], false);
    else if (act === 'clrq') { const q = $('#q'); q.value = ''; q.dispatchEvent(new Event('input')); q.focus(); }
    else if (act === 'rowl' || act === 'rowr') { const r = $('.row', a.parentNode); r.scrollBy({ left: (act === 'rowl' ? -1 : 1) * r.clientWidth * .85, behavior: 'smooth' }); }
    return;
  }
  if (e.target.closest('a,button,input,.pop,.win,.dock,.modal')) return;
  const d = e.target.closest('[data-dir]');
  if (d) { go('#/files/' + enc(d.dataset.dir)); return; }
  const s = e.target.closest('[data-show]');
  if (s) { go('#/show/' + enc(s.dataset.show)); return; }
  const c = e.target.closest('[data-p]');
  if (c && $('#view').contains(c)) { const it = S.map.get(c.dataset.p); if (it) openItem(it, c); }
});
document.addEventListener('keydown', e => {
  const tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable);
  if (e.key === 'Escape') { const md = $('.modal'); if (md) md.close(null); else if (pop) closePop(); else if (!$('#drawer').hidden) closeDrawer(); else if (typing && tg.id === 'q') tg.blur(); return; }
  if (typing || e.metaKey || e.ctrlKey || e.altKey || ($('#app').hidden && !PWIN) || $('.modal')) return;
  if (e.key === '/') { e.preventDefault(); const q = $('#q'); if (q) q.focus(); return; }
  const w = WM.act, m = w && w.media;
  if (!m || tg === m) return;
  if (e.key === ' ') { if (tg && tg.tagName === 'BUTTON') return; e.preventDefault(); WM.pp(w); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); WM.skip(w, 10); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); WM.skip(w, -10); }
  else if (e.key === 'm' || e.key === 'M') m.muted = !m.muted;
  else if (e.key === 'f' || e.key === 'F') WM.fsWin(w);
});

/* ---------- hub: devices, sending between them, the shared board ---------- */
// Everything is kept as plain files in the state volume, so copyparty needs no extra setup:
//   hub/dev/<id>.json   one per browser, rewritten every 20 s while its page is visible (= online)
//   hub/msg/<id>.json   one per post or transfer; "to" is "all" (shared board) or a device id
//   hub/files/<id>/     the files attached to that record
const HUB_URL = '/.wallstate/hub/';
const hreq = (p, o) => fetch(HUB_URL + p, Object.assign({ credentials: 'same-origin', cache: 'no-store' }, o));
const hrand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
function guessDev() {
  const u = navigator.userAgent, touchMac = /Macintosh/.test(u) && navigator.maxTouchPoints > 1;
  const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || touchMac ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Device';
  const br = /Edg\//.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : '';
  const kind = os === 'iPhone' || (os === 'Android' && /Mobile/.test(u)) ? 'phone' : os === 'iPad' || os === 'Android' ? 'tablet' : 'pc';
  return { name: os + (br ? ' · ' + br : ''), kind };
}
// The page is usually opened over plain http in the LAN, where navigator.clipboard does not exist: copy through a hidden field first.
function copyStr(txt, okMsg) {
  const done = ok => toast(ok ? (okMsg || '已复制') : '复制失败，请手动选中文字复制', !ok);
  const legacy = () => {
    const a = document.createElement('textarea'); a.value = txt; a.setAttribute('readonly', '');
    a.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;font-size:16px';
    document.body.appendChild(a); a.focus(); a.select(); a.setSelectionRange(0, txt.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* not allowed */ }
    a.remove(); return ok;
  };
  if (legacy()) return done(true);
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(() => done(true), () => done(false));
  else done(false);
}
const hubLink = s => s.split(/(https?:\/\/[^\s<>"']+)/).map((p, i) => i % 2 ? `<a href="${esc(p)}" target="_blank" rel="noopener noreferrer">${esc(p)}</a>` : esc(p)).join('');
const HUB = {
  me: null, ok: null, started: false, polling: false, busy: false, devs: [], msgs: [], vis: [], now: 0, mc: new Map(), dc: new Map(),
  to: 'all', tab: 'all', files: [], draft: '', hide: false, seen: lsGet('wall.hubseen', 0) || 0, mark: 0, told: new Set(), open: new Set(), unread: 0, last: {},
  init() {
    let me = lsGet('wall.dev', null);
    if (!me || !/^[a-z0-9]{10}$/.test(me.id || '') || !me.name) { me = Object.assign({ id: hrand(10) }, guessDev()); lsSet('wall.dev', me); }
    HUB.me = me;
  },
  start() {
    if (HUB.started) return; HUB.started = true;
    HUB.beat().then(() => HUB.poll());
    setInterval(() => { if (!document.hidden) HUB.beat(); }, 20000);
    const loop = () => setTimeout(async () => { if (!document.hidden) await HUB.poll(); loop(); }, S.view === 'hub' ? 4000 : 15000);
    loop();
    document.addEventListener('visibilitychange', () => { if (document.hidden) HUB.beat(true); else HUB.beat().then(() => HUB.poll()); });
    addEventListener('pagehide', () => HUB.beat(true));
  },
  async beat(off) {
    if (HUB.ok === false) return;
    const m = HUB.me, b = { id: m.id, name: m.name, kind: m.kind }; if (off) b.off = 1;
    try {
      const r = await hreq('dev/' + m.id + '.json', { method: 'PUT', keepalive: !!off, headers: { Replace: '1', 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
      if (r.status === 401 || r.status === 403) HUB.ok = false;
    } catch (e) { /* offline */ }
  },
  async ls(dir) {
    const r = await hreq(dir + '/?ls');
    const now = Date.parse(r.headers.get('date') || '') / 1000 || Date.now() / 1000;   // the server's clock: devices' own clocks may differ
    if (r.status === 404) return { now, files: [] };
    if (r.status === 401 || r.status === 403 || (r.ok && !(r.headers.get('content-type') || '').includes('json'))) throw new AuthErr('auth');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return { now, files: (await r.json()).files || [] };
  },
  clean(j, id) {
    if (!j || typeof j !== 'object' || !j.from || !/^[a-z0-9]{10}$/.test(j.from.id || '') || typeof j.to !== 'string') return null;
    const k = x => ['pc', 'phone', 'tablet'].includes(x) ? x : 'pc';
    const files = (Array.isArray(j.files) ? j.files : []).filter(f => f && typeof f.n === 'string' && f.n && !/[\/\\]/.test(f.n)).slice(0, 200).map(f => ({ n: f.n, sz: +f.sz || 0 }));
    const text = typeof j.text === 'string' ? j.text.slice(0, 20000) : '';
    if (!text && !files.length) return null;
    return { id, from: { id: j.from.id, name: String(j.from.name || '').slice(0, 40) || j.from.id, kind: k(j.from.kind) }, to: j.to, toName: String(j.toName || '').slice(0, 40), text, hide: !!j.hide, files };
  },
  async poll() {
    if (HUB.ok === false || HUB.polling) return;
    HUB.polling = true;
    try {
      const [d, m] = await Promise.all([HUB.ls('dev'), HUB.ls('msg')]);
      const now = HUB.now = d.now, devs = [];
      await Promise.all(d.files.map(async f => {
        const id = f.href.split('?')[0].replace(/\.json$/, '');
        if (!/^[a-z0-9]{10}$/.test(id) || id === HUB.me.id) return;
        if (now - f.ts > 30 * 86400) { hreq('dev/' + id + '.json?delete', { method: 'POST' }).catch(() => {}); return; }   // not seen for a month
        let c = HUB.dc.get(id);
        if (!c || c.sz !== f.sz || now - c.at > 60) {
          try {
            const j = await (await hreq('dev/' + id + '.json')).json();
            c = { sz: f.sz, at: now, name: String(j.name || '').slice(0, 40) || id, kind: ['pc', 'phone', 'tablet'].includes(j.kind) ? j.kind : 'pc', off: !!j.off };
            HUB.dc.set(id, c);
          } catch (e) { if (!c) return; }
        }
        devs.push({ id, name: c.name, kind: c.kind, ts: f.ts, on: !c.off && now - f.ts < 50 });
      }));
      const mf = m.files.map(f => ({ id: f.href.split('?')[0].replace(/\.json$/, ''), ts: f.ts })).filter(f => /^[a-z0-9]{8,24}$/.test(f.id))
        .sort((a, b) => b.ts - a.ts || (a.id < b.id ? 1 : -1)).slice(0, 200);
      const got = await Promise.all(mf.map(async f => {
        let c = HUB.mc.get(f.id);
        if (!c) {
          try { c = HUB.clean(await (await hreq('msg/' + f.id + '.json')).json(), f.id); if (c) HUB.mc.set(f.id, c); }
          catch (e) { /* still being written: next round */ }
        }
        return c ? Object.assign({ ts: f.ts }, c) : null;
      }));
      const live = new Set(mf.map(f => f.id));
      for (const k of HUB.mc.keys()) if (!live.has(k)) HUB.mc.delete(k);
      HUB.devs = devs.sort((a, b) => (b.on - a.on) || (b.ts - a.ts));
      HUB.msgs = got.filter(Boolean);
      HUB.ok = true;
    } catch (e) { if (e instanceof AuthErr) HUB.ok = false; }
    HUB.polling = false;
    HUB.after();
  },
  after() {
    const me = HUB.me.id, mine = x => x.from.id === me;
    HUB.vis = HUB.msgs.filter(x => x.to === 'all' || x.to === me || mine(x));
    const fresh = HUB.vis.filter(x => !mine(x) && x.ts > HUB.seen), viewing = S.view === 'hub' && !document.hidden;
    const direct = fresh.filter(x => x.to === me && !HUB.told.has(x.id));
    if (direct.length && !viewing) {
      direct.forEach(x => HUB.told.add(x.id));
      HUB.notice(direct.length === 1 ? '「' + direct[0].from.name + '」发来了新内容' : '收到 ' + direct.length + ' 条新内容');
    }
    if (viewing && fresh.length) { HUB.seen = Math.max.apply(null, fresh.map(x => x.ts)); lsSet('wall.hubseen', HUB.seen); }
    const n = viewing ? 0 : fresh.length;
    if (n !== HUB.unread) { HUB.unread = n; renderSide(); }
    if (S.view === 'hub') HUB.paint();
  },
  notice(msg) {
    const el = document.createElement('button'); el.className = 'toast hnote';
    el.innerHTML = ico('send') + '<span data-nt></span><b>查看</b>'; $('span', el).textContent = I18N.t(msg);
    el.onclick = () => { el.remove(); HUB.tab = 'in'; go('#/hub'); };
    $('#toasts').appendChild(el); setTimeout(() => el.remove(), 12000);
  },
  ago(ts) {
    const s = Math.max(0, HUB.now - ts);
    return s < 90 ? '刚刚' : s < 3600 ? Math.round(s / 60) + ' 分钟前' : s < 86400 ? Math.round(s / 3600) + ' 小时前' : s < 86400 * 30 ? Math.round(s / 86400) + ' 天前' : fmtDate(ts);
  },
  put(id, html) { const el = $('#' + id); if (el && HUB.last[id] !== html) { HUB.last[id] = html; el.innerHTML = html; } },
  paint() {
    if (!$('#hubfeed')) return;
    const me = HUB.me.id, dv = HUB.devs;
    if (HUB.to !== 'all' && !dv.some(d => d.id === HUB.to)) HUB.to = 'all';
    const tgt = (id, icon, name, st, on, nt, x) => `<div class="hdev${HUB.to === id ? ' sel' : ''}${on ? ' on' : ''}" data-act="hub-to" data-id="${id}" role="button" tabindex="0"><span class="hav">${ico(icon)}</span><span class="hn"><b${nt ? ' data-nt' : ''}>${esc(name)}</b><i>${st}</i></span>${x || ''}</div>`;
    const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
    HUB.put('hubdevs', tgt('all', 'globe', '公共中心', '所有设备都能看到', true) +
      dv.map(d => tgt(d.id, d.kind, d.name, d.on ? '在线' : HUB.ago(d.ts) + '在线', d.on, true, d.on ? '' : `<button class="icb hx" data-act="hub-forget" data-id="${d.id}" title="${esc(I18N.t('从列表里移除'))}">${ico('x')}</button>`)).join('') +
      (dv.length ? '' : `<div class="hhint">${ico('info')}<span>${local ? '在手机、平板或另一台电脑的浏览器里打开这台电脑的局域网地址（管理页面上有）并登录，它就会自动出现在这里。' : `在手机、平板或另一台电脑的浏览器里打开 <b data-nt>${esc(location.origin)}</b> 并登录，它就会自动出现在这里。`}</span>${local ? '' : '<button class="btn sm" data-act="hub-addr">复制地址</button>'}</div>`));
    const sb = $('#hubsend'), td = dv.find(d => d.id === HUB.to);
    if (sb) { const l = td ? '发给 ' + td.name : '发布到公共中心'; if (sb.dataset.l !== l) { sb.dataset.l = l; sb.textContent = I18N.t(l); } }
    const inbox = HUB.vis.filter(x => x.to === me && x.from.id !== me), nin = inbox.filter(x => x.ts > HUB.mark).length;
    HUB.put('hubtabs', [['all', '全部'], ['pub', '公共中心'], ['in', '发给我的'], ['out', '我发出的']].map(([k, l]) => `<button class="${HUB.tab === k ? 'on' : ''}" data-act="hub-tab" data-v="${k}">${l}${k === 'in' && nin ? `<em>${nin}</em>` : ''}</button>`).join(''));
    const list = HUB.vis.filter(x => HUB.tab === 'pub' ? x.to === 'all' : HUB.tab === 'in' ? x.to === me && x.from.id !== me : HUB.tab === 'out' ? x.from.id === me : true);
    const tip = esc(I18N.t('复制这一行'));
    HUB.put('hubfeed', list.length ? list.map(x => {
      const mine = x.from.id === me, lines = x.text.split('\n'), multi = lines.filter(l => l.trim()).length > 1 && lines.length <= 40, masked = x.hide && !HUB.open.has(x.id);
      const toDev = dv.find(d => d.id === x.to);
      const dest = x.to === 'all' ? `${ico('globe')}公共中心` : x.to === me ? `${ico('chev')}发给本设备` : `${ico('chev')}发给 <span data-nt>${esc(toDev ? toDev.name : x.toName || x.to)}</span>`;
      const body = !x.text ? '' : masked ? `<div class="htx mask">${ico('lock')}内容已隐藏，点眼睛按钮显示；不显示也可以直接复制</div>`
        : multi ? `<div class="htx" data-nt>${lines.map((l, i) => l.trim() ? `<div class="hl"><span>${hubLink(l)}</span><button class="icb" data-act="hub-copyl" data-i="${i}" title="${tip}">${ico('copy')}</button></div>` : '<div class="hl e"></div>').join('')}</div>`
          : `<div class="htx" data-nt>${hubLink(x.text)}</div>`;
      const base = HUB_URL + 'files/' + x.id + '/';
      const fs = x.files.length ? `<div class="hfs">${x.files.map(f => {
        const u = base + encodeURIComponent(f.n), ext = f.n.slice(f.n.lastIndexOf('.') + 1).toLowerCase(), img = IX.has(ext);
        return `<a class="hf" href="${esc(u)}?dl" download="${esc(f.n)}" title="下载">${img ? `<img loading="lazy" src="${esc(u)}?th=jf" alt="" onerror="this.remove()">` : ico('file')}<span class="fn" data-nt>${esc(f.n)}</span><span class="fz">${fmtSize(f.sz)}</span>${ico('dl')}</a>`;
      }).join('')}${x.files.length > 1 ? `<a class="hf zip" href="${base}?zip" download="files.zip">${ico('zip')}<span class="fn">打包下载</span></a>` : ''}</div>` : '';
      return `<div class="hmsg${mine ? ' mine' : ''}${!mine && x.ts > HUB.mark ? ' new' : ''}${x.to !== 'all' ? ' direct' : ''}" data-id="${x.id}">
        <div class="hh"><span class="hav">${ico(x.from.kind)}</span><b${mine ? '' : ' data-nt'}>${mine ? '本设备' : esc(x.from.name)}</b><span class="hd">${dest}</span><span class="ht">${HUB.ago(x.ts)}</span><span class="sp"></span>
          ${x.text ? `<button class="btn sm" data-act="hub-copy">${ico('copy')}复制</button>` : ''}${x.hide && x.text ? `<button class="icb${masked ? '' : ' on'}" data-act="hub-eye" title="显示 / 隐藏内容">${ico('eye')}</button>` : ''}<button class="icb" data-act="hub-del" title="删除">${ico('trash')}</button></div>
        ${body}${fs}</div>`;
    }).join('') : empty('send', '这里还没有内容', '在上面输入文字或添加文件，发到公共中心或某台设备'));
    const total = HUB.msgs.reduce((a, x) => a + x.files.reduce((b, f) => b + f.sz, 0), 0);
    HUB.put('hubfoot', HUB.msgs.length ? `<span>共 ${HUB.msgs.length} 条，文件占用 ${fmtSize(total)}</span><span>内容保存在运行服务的那台电脑上，登录过的设备都能看到</span>` : '');
  },
  paintAtt() {
    const el = $('#hubatt'); if (!el) return;
    el.innerHTML = HUB.files.map((f, i) => `<span class="hat">${ico('file')}<span class="fn" data-nt>${esc(f.name)}</span><span class="fz">${fmtSize(f.size)}</span><button class="icb" data-act="hub-rm" data-i="${i}" title="移除">${ico('x')}</button></span>`).join('');
  },
  add(fl) { for (const f of Array.from(fl || [])) if (HUB.files.length < 200) HUB.files.push(f); HUB.paintAtt(); },
  upload(id, f, i, n, bar) {
    return new Promise((res, rej) => {
      const x = new XMLHttpRequest();
      bar.firstChild.textContent = `正在上传 ${i} / ${n}：${f.name}`; $('i', bar).style.width = '0';
      x.open('PUT', HUB_URL + 'files/' + id + '/' + encodeURIComponent(f.name));
      x.upload.onprogress = e => { if (e.lengthComputable) $('i', bar).style.width = (e.loaded / e.total * 100).toFixed(1) + '%'; };
      x.onload = () => x.status < 300 ? res() : rej(new Error(x.status === 403 ? '没有权限执行这个操作' : 'HTTP ' + x.status));
      x.onerror = () => rej(new Error('网络中断'));
      x.send(f);
    });
  },
  async send() {
    if (HUB.busy) return;
    const tx = $('#hubtx'), text = (tx ? tx.value : HUB.draft).replace(/\r\n?/g, '\n').replace(/\s+$/, ''), files = HUB.files.slice();
    if (!text.trim() && !files.length) { toast('先输入文字或添加文件', true); if (tx) tx.focus(); return; }
    const id = Date.now().toString(36) + hrand(5), td = HUB.devs.find(d => d.id === HUB.to), to = td ? td.id : 'all', sb = $('#hubsend');
    HUB.busy = true; if (sb) sb.disabled = true;
    let bar = null;
    try {
      let stored = [];
      if (files.length) {
        bar = document.createElement('div'); bar.className = 'upbar'; bar.innerHTML = '<div></div><div class="pb"><i style="width:0"></i></div>'; document.body.appendChild(bar);
        for (let i = 0; i < files.length; i++) await HUB.upload(id, files[i], i + 1, files.length, bar);
        // the server may have adjusted a name (same name twice, characters the disk refuses): record what is really there
        stored = (await HUB.ls('files/' + id)).files.map(f => { const h = f.href.split('?')[0]; let n; try { n = decodeURIComponent(h); } catch (e) { n = h; } return { n, sz: f.sz }; });
        if (!stored.length) throw new Error('文件没有保存下来');
      }
      const rec = { v: 1, from: HUB.me, to, toName: td ? td.name : '', text, hide: HUB.hide && !!text, files: stored };
      const r = await hreq('msg/' + id + '.json', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec) });
      if (!r.ok) throw new Error(r.status === 403 ? '没有权限执行这个操作' : 'HTTP ' + r.status);
      HUB.files = []; HUB.draft = ''; if (tx) tx.value = ''; HUB.paintAtt();
      HUB.hide = false; const hk = $('#hubcomp .hk'); if (hk) hk.classList.remove('on');   // hiding applies to one message, so the next one is not hidden by surprise
      toast(td ? '已发给 ' + td.name : '已发布到公共中心');
    } catch (e) {
      if (files.length) hreq('files/' + id + '?delete', { method: 'POST' }).catch(() => {});
      toast('发送失败：' + e.message, true);
    }
    if (bar) bar.remove();
    HUB.busy = false; if (sb) sb.disabled = false;
    HUB.poll();
  },
  async act(act, a) {
    const box = a.closest('.hmsg'), x = box && HUB.msgs.find(m => m.id === box.dataset.id);
    if (act === 'hub-to') { HUB.to = a.dataset.id; HUB.paint(); const t = $('#hubtx'); if (t && canHover) t.focus(); }
    else if (act === 'hub-tab') { HUB.tab = a.dataset.v; HUB.paint(); }
    else if (act === 'hub-pick') $('#hubfile').click();
    else if (act === 'hub-rm') { HUB.files.splice(+a.dataset.i, 1); HUB.paintAtt(); }
    else if (act === 'hub-hide') { HUB.hide = !HUB.hide; a.classList.toggle('on', HUB.hide); }
    else if (act === 'hub-send') HUB.send();
    else if (act === 'hub-addr') copyStr(location.origin + '/', '地址已复制');
    else if (act === 'hub-copy' && x) copyStr(x.text);
    else if (act === 'hub-copyl' && x) copyStr((x.text.split('\n')[+a.dataset.i] || '').trim());
    else if (act === 'hub-eye' && x) { if (HUB.open.has(x.id)) HUB.open.delete(x.id); else HUB.open.add(x.id); HUB.paint(); }
    else if (act === 'hub-forget') { HUB.dc.delete(a.dataset.id); HUB.devs = HUB.devs.filter(d => d.id !== a.dataset.id); HUB.paint(); hreq('dev/' + a.dataset.id + '.json?delete', { method: 'POST' }).catch(() => {}); }
    else if (act === 'hub-rename') {
      const n = await askText('本设备的名称', HUB.me.name, '保存', '其他设备在“互传”里看到的就是这个名称。');
      if (n) { HUB.me.name = n.slice(0, 40); lsSet('wall.dev', HUB.me); HUB.beat(); render(); }
    } else if (act === 'hub-del' && x) {
      if (!await askConfirm('删除确认', '将删除这条内容' + (x.files.length ? '和它的 ' + x.files.length + ' 个文件' : '') + '，所有设备上都会消失。此操作无法撤销。', '删除')) return;
      try {
        if (x.files.length) { const r = await hreq('files/' + x.id + '?delete', { method: 'POST' }); if (!r.ok && r.status !== 404) throw new Error('HTTP ' + r.status); }
        await apiPost(HUB_URL + 'msg/' + x.id + '.json?delete');
        HUB.mc.delete(x.id); HUB.msgs = HUB.msgs.filter(m => m.id !== x.id); HUB.after(); toast('已删除');
      } catch (e) { toast('删除失败：' + e.message, true); }
    }
  },
};
HUB.init();
function viewHub(v) {
  HUB.mark = HUB.seen; HUB.last = {};
  const head = '<div class="ptitle"><h1>互传</h1><span>在自己的设备之间传文字和文件，或发布到公共中心</span></div>';
  if (HUB.ok === false) { v.innerHTML = head + empty('send', '这里暂时用不了', '服务器的配置里需要一个可写的 /.wallstate 目录'); return; }
  v.innerHTML = `<div class="hub">${head}
    <div class="hme">${ico(HUB.me.kind)}<span>本设备</span><b data-nt>${esc(HUB.me.name)}</b><button class="icb" data-act="hub-rename" title="修改本设备的名称">${ico('edit')}</button></div>
    <h2 class="sec">发到哪里</h2>
    <div class="hdevs" id="hubdevs"></div>
    <div class="hcomp" id="hubcomp">
      <textarea id="hubtx" rows="3" maxlength="20000" spellcheck="false"></textarea>
      <div class="hatts" id="hubatt"></div>
      <div class="hca"><button class="btn sm" data-act="hub-pick">${ico('plus')}添加文件</button><button class="btn sm hk${HUB.hide ? ' on' : ''}" data-act="hub-hide" title="发出后默认不显示文字，点眼睛按钮才显示，适合账号这类信息">${ico('lock')}隐藏内容</button><span class="sp"></span><button class="btn sm acc" data-act="hub-send" id="hubsend">发送</button></div>
      <input type="file" id="hubfile" multiple hidden>
    </div>
    <div class="htabs" id="hubtabs"></div>
    <div class="hfeed" id="hubfeed"></div>
    <div class="hfoot" id="hubfoot"></div></div>`;
  const tx = $('#hubtx'), comp = $('#hubcomp');
  tx.placeholder = I18N.t('输入要共享的文字；也可以把文件拖进来，或直接粘贴截图');
  tx.value = HUB.draft;
  tx.addEventListener('input', () => { HUB.draft = tx.value; });
  tx.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); HUB.send(); } });
  tx.addEventListener('paste', e => { const f = e.clipboardData && e.clipboardData.files; if (f && f.length) { e.preventDefault(); HUB.add(f); } });
  comp.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')) { e.preventDefault(); comp.classList.add('drop'); } });
  comp.addEventListener('dragleave', e => { if (!comp.contains(e.relatedTarget)) comp.classList.remove('drop'); });
  comp.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); comp.classList.remove('drop'); HUB.add(e.dataTransfer.files); });
  $('#hubfile').addEventListener('change', e => { HUB.add(e.target.files); e.target.value = ''; });
  HUB.paintAtt(); HUB.after(); HUB.poll();
}

/* ---------- boot ---------- */
async function startApp(j) {
  S.user = j.acct || ''; S.perms = j.perms || [];
  $('#boot').hidden = false;
  try { await Promise.all([loadLib(), pullState()]); }
  catch (e) { if (e instanceof AuthErr) return showLogin(); }
  $('#boot').hidden = true;
  if (PWIN) return playPage();
  $('#app').hidden = false;
  renderTop(); applyLook(); route(); afterLib(); HUB.start();
  if (S.indexing) idxT = setTimeout(() => reload(true), 20000);
}
(async () => {
  try { startApp(await ls(ROOT)); }
  catch (e) {
    if (e instanceof AuthErr) showLogin();
    else { $('#boot').innerHTML = '<div class="empty"><div><b>无法连接服务器</b>请确认服务已启动，然后刷新页面</div></div>'; }
  }
})();
})();
