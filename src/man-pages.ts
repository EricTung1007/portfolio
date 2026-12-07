// Manual pages for the footer shell. Pure data and formatting: no state, no side effects.
// Every sentence describes what the command does today. Update a page with its command.
// Egg commands that Tab already completes have a page. Hidden files and secrets do not.
type Lang = 'en' | 'zh';
type Text = {sum: string; use: string; desc: string[]; ex: string[]};
type Page = {en: Text; zh: Text; see: string[]};

const P: Record<string, Page> = {
  man: {
    en: {sum: 'read a manual page', use: 'man <command>\nman portfolio', desc: ['Show how one shell command works.', '"man portfolio" lists the everyday pages.', 'Tab completes page names.'], ex: ['man grep', 'man shell']},
    zh: {sum: '閱讀手冊頁', use: 'man <指令>\nman portfolio', desc: ['說明一個 shell 指令怎麼用。', '"man portfolio" 列出常用頁面。', '按 Tab 可補全頁面名稱。'], ex: ['man grep', 'man shell']},
    see: ['shell', 'portfolio'],
  },
  shell: {
    en: {sum: 'the footer terminal', use: 'press : or click the prompt', desc: ['The shell is read-only. No command changes a file.', 'On the AI page, the prompt takes both: a command runs here, other text goes to the AI. The : key does not work there.', 'Tab completes a name. Tab again lists the choices.', 'Up and Down recall earlier commands.', 'Ctrl+R searches them. Press it again for older ones.', 'Esc leaves the prompt and closes the log.', 'Join commands with | (cat, ls, grep, wc and diff).'], ex: ['cat experience | grep AI | wc -l']},
    zh: {sum: '頁尾終端機', use: '按 : 或點擊提示符', desc: ['這個 shell 唯讀，沒有指令會改檔案。', '在 AI 頁面，輸入列兩者都收：指令在這裡執行，其他文字交給 AI。該頁不能用 : 鍵。', 'Tab 補全名稱。再按一次列出選項。', '上、下鍵叫出之前的指令。', 'Ctrl+R 搜尋歷史，再按一次找更早的。', 'Esc 離開輸入列，並收合輸出。', '用 | 串接指令（cat、ls、grep、wc、diff）。'], ex: ['cat experience | grep AI | wc -l']},
    see: ['man', 'cat', 'grep'],
  },
  rss: {
    en: {sum: 'subscribe to the weekly articles', use: 'rss', desc: ['Print the RSS feed addresses and link to the feed.', 'The feed lists every released article, newest first.', 'The Chinese feed (feed.zh.xml) uses a translation when one exists.'], ex: ['rss']},
    zh: {sum: '訂閱週刊文章', use: 'rss', desc: ['印出 RSS 摘要網址，並附上摘要連結。', '摘要依日期列出所有已發布文章，新的在前。', '中文摘要（feed.zh.xml）有翻譯時用翻譯。'], ex: ['rss']},
    see: ['ls', 'cat'],
  },
  haptics: {
    en: {sum: 'feel the ball turn like a safe dial', use: 'haptics\nhaptics on\nhaptics off', desc: ['Scrolling, dragging and the arrow keys turn the ball like a safe dial. It clicks every 60 px of scroll, marks every 300 px and sets a zero every 1800 px. The page ends meet a stop.', 'Phones that can vibrate (Android with Chrome or Firefox) feel each click. Chrome needs one tap on the page first. iOS Safari and desktop browsers cannot vibrate, so the rail needle clicks on screen.', '"haptics" shows the state. "haptics off" stops the vibration and keeps the needle.'], ex: ['haptics', 'haptics off']},
    zh: {sum: '像保險箱轉盤一樣感覺球轉動', use: 'haptics\nhaptics on\nhaptics off', desc: ['捲動、拖曳和方向鍵會像保險箱轉盤一樣轉動球。每捲 60 px 一個刻痕，每 300 px 一個記號，每 1800 px 一個零點。到頁面頂端或底端有擋點。', '能震動的手機（Android 的 Chrome 或 Firefox）會感覺到每個刻痕。Chrome 需要先點一下頁面。iOS Safari 與桌面瀏覽器不能震動，轉盤指針會在畫面上點動。', '"haptics" 顯示狀態。"haptics off" 停止震動，指針仍會點動。'], ex: ['haptics', 'haptics off']},
    see: ['instrument', 'disassemble'],
  },
  whoami: {
    en: {sum: 'print the owner of this site', use: 'whoami', desc: ['Print the name and the tagline from the public profile.'], ex: ['whoami']},
    zh: {sum: '顯示本站主人', use: 'whoami', desc: ['印出公開簡介中的名字與標語。'], ex: ['whoami']},
    see: ['cat'],
  },
  pwd: {
    en: {sum: 'print the current folder', use: 'pwd', desc: ['Print the folder that cd last chose. The start is ~.'], ex: ['cd weekly', 'pwd']},
    zh: {sum: '顯示目前資料夾', use: 'pwd', desc: ['印出 cd 最後選的資料夾。起點是 ~。'], ex: ['cd weekly', 'pwd']},
    see: ['cd', 'ls'],
  },
  cd: {
    en: {sum: 'change the current folder', use: 'cd [folder]', desc: ['Folders: projects, experience, research, weekly.', '"cd" alone, or "cd ~", goes home. "cd .." goes up.', 'The folders are names in this site, not files on your computer.'], ex: ['cd research', 'ls']},
    zh: {sum: '切換資料夾', use: 'cd [資料夾]', desc: ['資料夾：projects、experience、research、weekly。', '單獨輸入 cd 或 cd ~ 會回到 ~。cd .. 回上一層。', '這些資料夾是本站內的名稱，不是你電腦上的檔案。'], ex: ['cd research', 'ls']},
    see: ['ls', 'pwd', 'tree'],
  },
  ls: {
    en: {sum: 'list the files in a folder', use: 'ls [-a] [folder]', desc: ['List the files in the current folder, or in the one you name.', '-a also shows names that start with a dot.'], ex: ['ls', 'ls -a', 'ls weekly']},
    zh: {sum: '列出資料夾內的檔案', use: 'ls [-a] [資料夾]', desc: ['列出目前資料夾，或你指定的資料夾。', '-a 也會顯示以點開頭的名稱。'], ex: ['ls', 'ls -a', 'ls weekly']},
    see: ['tree', 'cat', 'find'],
  },
  tree: {
    en: {sum: 'draw the folder as a tree', use: 'tree', desc: ['Show the files of the current folder as a tree.'], ex: ['tree']},
    zh: {sum: '以樹狀圖顯示資料夾', use: 'tree', desc: ['用樹狀圖顯示目前資料夾的檔案。'], ex: ['tree']},
    see: ['ls', 'cd'],
  },
  cat: {
    en: {sum: 'print a file', use: 'cat <file>', desc: ['Print a record. Use Tab to find the names.', 'A folder name (cat projects) prints one line for each record.', 'profile.en and profile.zh hold the whole public profile.', 'cat CV.pdf links to the CV.'], ex: ['cat projects', 'cat profile.en | grep -i nurse', 'cat CV.pdf']},
    zh: {sum: '印出檔案', use: 'cat <檔案>', desc: ['印出一筆紀錄。用 Tab 找名稱。', '輸入資料夾名稱（cat projects）會每筆印一行。', 'profile.en 與 profile.zh 是完整的公開簡介。', 'cat CV.pdf 會附上履歷連結。'], ex: ['cat projects', 'cat profile.en | grep -i nurse', 'cat CV.pdf']},
    see: ['ls', 'grep', 'wc'],
  },
  grep: {
    en: {sum: 'search for text', use: 'grep [-i] [-n] <text> [file]', desc: ['Print the lines that contain the text.', 'The search ignores upper and lower case.', '-n adds line numbers.', 'After a pipe, leave out the file.'], ex: ['grep AI experience', 'cat weekly | grep -n gpu']},
    zh: {sum: '搜尋文字', use: 'grep [-i] [-n] <文字> [檔案]', desc: ['印出含有該文字的行。', '搜尋不分大小寫。', '-n 加上行號。', '接在 | 後面時，不需要檔案。'], ex: ['grep AI experience', 'cat weekly | grep -n gpu']},
    see: ['cat', 'wc'],
  },
  wc: {
    en: {sum: 'count lines', use: 'wc -l [file]', desc: ['Print the number of lines.', 'After a pipe, leave out the file.'], ex: ['wc -l projects', 'cat experience | grep AI | wc -l']},
    zh: {sum: '計算行數', use: 'wc -l [檔案]', desc: ['印出行數。', '接在 | 後面時，不需要檔案。'], ex: ['wc -l projects', 'cat experience | grep AI | wc -l']},
    see: ['grep', 'cat'],
  },
  diff: {
    en: {sum: 'compare two files', use: 'diff <file1> <file2>', desc: ['Print the lines that differ.', '"-" marks a line only in file1. "+" marks a line only in file2.'], ex: ['diff profile.en profile.zh']},
    zh: {sum: '比較兩個檔案', use: 'diff <檔案1> <檔案2>', desc: ['印出不同的行。', '"-" 表示只在檔案 1，"+" 表示只在檔案 2。'], ex: ['diff profile.en profile.zh']},
    see: ['cat', 'checksum'],
  },
  checksum: {
    en: {sum: 'print a checksum of a file', use: 'checksum <file>', desc: ['Print the FNV-1a hash of the file text.', 'It shows that two copies are equal. It is not a security feature.'], ex: ['checksum profile.en']},
    zh: {sum: '顯示檔案的校驗碼', use: 'checksum <檔案>', desc: ['印出檔案文字的 FNV-1a 雜湊值。', '用來確認兩份內容相同，不是安全機制。'], ex: ['checksum profile.en']},
    see: ['diff', 'cat'],
  },
  find: {
    en: {sum: 'find names that start with a dot', use: "find . -name '.*'", desc: ['This is the only form that works.', 'It lists the names that start with a dot.'], ex: ["find . -name '.*'"]},
    zh: {sum: '尋找以點開頭的名稱', use: "find . -name '.*'", desc: ['只支援這一種寫法。', '它會列出以點開頭的名稱。'], ex: ["find . -name '.*'"]},
    see: ['ls', 'eggs'],
  },
  eggs: {
    en: {sum: 'the discovery list', use: 'ls .eggs\ncat .eggs/<id>', desc: ['ls .eggs shows how many you found.', 'A name stays hidden until you find it.', 'cat .eggs/<id> on a hidden entry shows a warning first.', 'Add --spoiler to read it anyway. Reading does not count as finding.', 'forget clears the list on this device.'], ex: ['ls .eggs']},
    zh: {sum: '發現清單', use: 'ls .eggs\ncat .eggs/<編號>', desc: ['ls .eggs 顯示你找到幾個。', '名稱在你發現之前保持隱藏。', '對隱藏項目用 cat .eggs/<編號> 會先顯示警告。', '加上 --spoiler 可直接閱讀。閱讀不算發現。', 'forget 會清除這台裝置上的清單。'], ex: ['ls .eggs']},
    see: ['forget', 'find'],
  },
  uptime: {
    en: {sum: 'time since this page opened', use: 'uptime', desc: ['Print how long this page session has run.'], ex: ['uptime']},
    zh: {sum: '本頁已開啟多久', use: 'uptime', desc: ['印出本頁工作階段已執行的時間。'], ex: ['uptime']},
    see: ['date'],
  },
  date: {
    en: {sum: 'print the date and time', use: 'date', desc: ['Print the date and time on your device.'], ex: ['date']},
    zh: {sum: '顯示日期與時間', use: 'date', desc: ['印出你裝置上的日期與時間。'], ex: ['date']},
    see: ['uptime'],
  },
  fortune: {
    en: {sum: 'ask the eight ball', use: 'fortune', desc: ['Print one answer from the eight ball.'], ex: ['fortune']},
    zh: {sum: '問八號球', use: 'fortune', desc: ['印出八號球的一個答案。'], ex: ['fortune']},
    see: ['moon'],
  },
  moon: {
    en: {sum: 'print the moon phase', use: 'moon', desc: ['Print the moon phase for now and how much of it is lit.', 'The value is calculated. It is an approximation.'], ex: ['moon']},
    zh: {sum: '顯示月相', use: 'moon', desc: ['印出現在的月相與亮面比例。', '數值為計算而得，屬近似值。'], ex: ['moon']},
    see: ['date', 'gravity'],
  },
  clear: {
    en: {sum: 'clear the output', use: 'clear', desc: ['Remove the shell output from the log.', 'It does not remove your command history (Up key).'], ex: ['clear']},
    zh: {sum: '清除輸出', use: 'clear', desc: ['清除記錄中的 shell 輸出。', '不會清除指令歷史（上鍵）。'], ex: ['clear']},
    see: ['exit', 'forget'],
  },
  exit: {
    en: {sum: 'leave the shell', use: 'exit', desc: ['Clear the output, go back to ~ and leave the prompt.'], ex: ['exit']},
    zh: {sum: '離開 shell', use: 'exit', desc: ['清除輸出、回到 ~，並離開輸入列。'], ex: ['exit']},
    see: ['clear'],
  },
  reboot: {
    en: {sum: 'run the start-up check again', use: 'reboot', desc: ['Play the boot sequence again.'], ex: ['reboot']},
    zh: {sum: '重新執行開機自檢', use: 'reboot', desc: ['重新播放開機畫面。'], ex: ['reboot']},
    see: ['exit'],
  },
  forget: {
    en: {sum: 'clear what this site remembers', use: 'forget\nforget --confirm', desc: ['"forget" shows what it would clear.', '"forget --confirm" clears your visit, reading, eight-ball and discovery history on this device.', 'It keeps the pool save, the command history and your language and theme.'], ex: ['forget --confirm']},
    zh: {sum: '清除本站的記憶', use: 'forget\nforget --confirm', desc: ['"forget" 說明會清除什麼。', '"forget --confirm" 清除這台裝置上的造訪、閱讀、八號球與發現紀錄。', '保留撞球存檔、指令歷史，以及語言與主題設定。'], ex: ['forget --confirm']},
    see: ['eggs', 'git'],
  },
  git: {
    en: {sum: 'inspect where the profile came from', use: 'git blame\ngit diff --since-last-visit', desc: ['"git blame" shows the source of each public profile record.', '"git diff --since-last-visit" links to the GitHub comparison between the revision you saw last time and this one.', 'It says so when nothing changed.'], ex: ['git blame']},
    zh: {sum: '查看簡介的來源', use: 'git blame\ngit diff --since-last-visit', desc: ['"git blame" 顯示每筆公開簡介的來源。', '"git diff --since-last-visit" 連到 GitHub 上你上次看到的版本與目前版本的比較。', '沒有變動時會直接說明。'], ex: ['git blame']},
    see: ['time-travel', 'forget'],
  },
  'time-travel': {
    en: {sum: 'open the build history', use: 'time travel', desc: ['Open the list of past builds of this site.', 'Each entry is a real earlier version that you can run.'], ex: ['time travel']},
    zh: {sum: '開啟建置歷史', use: 'time travel', desc: ['開啟本站過去建置版本的清單。', '每一筆都是真實的舊版本，可以執行。'], ex: ['time travel']},
    see: ['git'],
  },
  gravity: {
    en: {sum: 'change gravity for the page', use: 'gravity enabled|moon|zero|reverse|australia|reset', desc: ['enabled: the page falls at 9.81 m/s².', 'moon: 1.62. zero: no gravity. reverse (or aus): g = -9.81, things fall up.', 'reset (or off): every piece returns to its place.'], ex: ['gravity moon', 'gravity reset']},
    zh: {sum: '改變頁面的重力', use: 'gravity enabled|moon|zero|reverse|australia|reset', desc: ['enabled：頁面以 9.81 m/s² 掉落。', 'moon：1.62。zero：無重力。reverse（或 aus）：g = -9.81，東西往上掉。', 'reset（或 off）：每個元件回到原位。'], ex: ['gravity moon', 'gravity reset']},
    see: ['moon', 'reboot'],
  },
  pong: {en: {sum: 'play ASCII Pong', use: 'pong', desc: ['Drag a paddle or use W/S and arrow keys. Toggle a second player. Escape returns the ball.'], ex: ['pong']}, zh: {sum: '玩 ASCII 乒乓球', use: 'pong', desc: ['拖曳球拍或用 W/S 與方向鍵，可切換雙人模式。Esc 還原球體。'], ex: ['pong']}, see: ['instrument', 'disassemble']},
  pendulum: {en: {sum: 'experiment with a pendulum', use: 'pendulum', desc: ['Drag the suspended oracle. Change length and signed gravity; inspect energy. Escape restores the oracle.'], ex: ['pendulum']}, zh: {sum: '實驗單擺', use: 'pendulum', desc: ['拖曳懸掛的球，調整擺長與重力，觀察能量。Esc 還原球體。'], ex: ['pendulum']}, see: ['instrument', 'disassemble']},
  minerva: {en: {sum: 'inspect the local research machine', use: 'minerva\nminerva --documents\nminerva -d', desc: ['Rotate, zoom, pause or step a simulated local research pipeline. No model runs in this scene.'], ex: ['minerva']}, zh: {sum: '探索本地研究機械', use: 'minerva\nminerva --documents\nminerva -d', desc: ['旋轉、縮放、暫停或逐步觀察模擬研究管線。場景不執行模型。'], ex: ['minerva']}, see: ['instrument', 'disassemble']},
  ouroboros: {en: {sum: 'inspect recursive experimentation', use: 'ouroboros\nouroboros --documents\nouroboros -d', desc: ['Watch candidate mutations, validation, holdout audit, commits and rollbacks in a toy simulation. Pause, step or inspect a candidate.'], ex: ['ouroboros']}, zh: {sum: '探索遞迴實驗', use: 'ouroboros\nouroboros --documents\nouroboros -d', desc: ['觀察玩具模擬中的候選變異、驗證、保留集稽核、提交與回滾。可暫停、逐步及檢視候選。'], ex: ['ouroboros']}, see: ['instrument', 'disassemble']},
  billiards: {
    en: {sum: 'play pool with the eight ball', use: 'billiards\npool', desc: ['Zoom into the eight ball and play on a pool table.', 'Play the computer, or two players on one device.', 'Esc leaves the table.'], ex: ['pool']},
    zh: {sum: '用八號球打撞球', use: 'billiards\npool', desc: ['鏡頭拉近八號球，在撞球桌上玩。', '可對電腦，或同一裝置雙人對打。', 'Esc 離開球桌。'], ex: ['pool']},
    see: ['disassemble', 'fortune'],
  },
  disassemble: {
    en: {sum: 'take the eight ball apart', use: 'disassemble', desc: ['Open the eight ball. Inside is the die that answers: twenty faces, twenty answers.', 'The die shows the answer the ball gave you last. Roll it with [roll] or Space, and the face it lands on is a real reading. The shell reads the same one.', 'Esc closes it and the ball returns.'], ex: ['disassemble']},
    zh: {sum: '拆開八號球', use: 'disassemble', desc: ['打開八號球。裡面是回答問題的骰子：二十個面，二十個答案。', '骰子會顯示球上一次給你的答案。按 [擲骰] 或空白鍵擲骰，停下的面就是一次真正的答案，shell 讀到的也是同一個。', 'Esc 關閉，球會回來。'], ex: ['disassemble']},
    see: ['billiards', 'instrument'],
  },
  sbar: {
    en: {sum: 'open a structured handover', use: 'sbar', desc: ['Open the SBAR dialog: Situation, Background, Assessment, Recommendation.'], ex: ['sbar']},
    zh: {sum: '開啟結構化交班', use: 'sbar', desc: ['開啟 SBAR 對話框：情況、背景、評估、建議。'], ex: ['sbar']},
    see: ['whoami'],
  },
  instrument: {
    en: {sum: 'read the eight ball instruments', use: 'instrument', desc: ['Show the angle and the turn rate of the ball as it is now, read from the ball itself. A ring marks the sphere and an arrow shows where its face is moving.', 'The ball can be behind the text. Scroll or drag and the numbers follow. Esc or the same command again turns it off.'], ex: ['instrument']},
    zh: {sum: '讀取八號球儀表', use: 'instrument', desc: ['顯示球目前的角度與轉速，數字直接取自這顆球。圓環標出球體，箭頭指出球面正往哪裡移動。', '球在文字後面也可以讀。捲動或拖曳，數字會跟著變。Esc 或再輸入一次指令即可關閉。'], ex: ['instrument']},
    see: ['disassemble', 'fortune'],
  },
};

// '' means the index page.
const ALIASES: Record<string, string> = {portfolio: '', help: '', pool: 'billiards', 'time travel': 'time-travel', time: 'time-travel', 'git blame': 'git', 'git diff': 'git', '.eggs': 'eggs', 'ls .eggs': 'eggs'};
/** Pages in the index. Egg commands have pages but are not listed. */
const EVERYDAY = ['man', 'shell', 'rss', 'whoami', 'pwd', 'cd', 'ls', 'tree', 'cat', 'grep', 'wc', 'diff', 'checksum', 'find', 'eggs', 'uptime', 'date', 'fortune', 'haptics', 'clear', 'exit', 'forget'];
/** Every page name, for Tab completion. */
export const manPageNames = Object.keys(P);
/** True for a topic that has a page, so the AI route can tell "man ls" from a question. */
export const hasManPage = (topic: string) => manPage(topic, 'en') !== null;

const HEAD: Record<Lang, [string, string, string, string, string]> = {en: ['NAME', 'SYNOPSIS', 'DESCRIPTION', 'EXAMPLES', 'SEE ALSO'], zh: ['名稱', '用法', '說明', '範例', '另見']};
const indent = (s: string) => s.split('\n').map(l => '  ' + l).join('\n');

export function manIndex(lang: Lang): string {
  const zh = lang === 'zh';
  return [
    'portfolio(7) · eric.exe ' + (zh ? '手冊' : 'manual'),
    '',
    zh ? '用 man <名稱> 閱讀一頁。' : 'Read a page with man <name>.',
    '',
    EVERYDAY.map(n => n.padEnd(10) + P[n][lang].sum).join('\n'),
    '',
    zh ? '按 Tab 會列出更多指令，它們也有手冊頁。' : 'Tab lists more commands. They have pages too.',
  ].join('\n');
}

export function manPage(topic: string, lang: Lang): string | null {
  const key = topic.trim().toLowerCase().replace(/^1 /, '').replace(/\s+/g, ' ');
  const name = Object.prototype.hasOwnProperty.call(ALIASES, key) ? ALIASES[key] : key;
  if (name === '') return manIndex(lang);
  const page = Object.prototype.hasOwnProperty.call(P, name) ? P[name] : undefined;
  if (!page) return null;
  const t = page[lang], [h1, h2, h3, h4, h5] = HEAD[lang];
  return [name + '(1) · eric.exe ' + (lang === 'zh' ? '手冊' : 'manual'), '', h1, indent(name + ' - ' + t.sum), h2, indent(t.use), h3, indent(t.desc.join('\n')), h4, indent(t.ex.join('\n')), h5, indent(page.see.join(', '))].join('\n');
}
