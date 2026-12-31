# 时间记录 Time Log

放在手机主屏幕上的个人时间记录程序。点一下开始记一件事，点下一件事时，点一下「结束上一件，开始这件」就换过去。没有账号，没有服务器，记录只在你自己的设备里。

在线使用：https://hkhkhk23.github.io/time-log/

<p>
<img src="screenshot-timer.png" width="24%" alt="今天页">
<img src="screenshot-checkin.png" width="24%" alt="忘了切换时推出的时间线">
<img src="screenshot-stats.png" width="24%" alt="统计页">
<img src="screenshot-log.png" width="24%" alt="记录页">
</p>

截图里是演示数据。

## 为什么做这个

想知道一天的时间到底花在哪了，但不想注册账号，不想把记录交给别人的服务器，也不想每次记录都要填一堆东西。所以这个程序只保留最少的操作：点一下。

几个取舍：

- 只做记录和统计，不做排行榜。首屏可以放一个会跟着记录变化的鱼缸，它不用另外打卡，也不催你，不想要就在设置里关掉。
- 不联网也能用；不依赖任何账号或 AI 服务，它们都失效了程序也照常能用。
- 想让 AI 分析时，由你自己把记录复制出去；除非你自己开了 Notion 同步，程序不会发送任何东西。

## 功能

- 计时与按顺序推进：首屏只留一个大按钮，正在记写「结束」，没在记写「开始」（没有必做时写「选一件开始」，夜里做完写「睡觉」）。其余安排和常用临时项目收进底部的「换一件」弹层；在「换一件」右上角点「整理」，可以查看每件的做法全文、标记「做过了」「不做」、把「今天处理过的」放回，或用「一句话改安排」调整。
- 推荐的先后：到时间的约定、该睡觉、起床流程、到点的这一餐，其余照安排的顺序。过了点的吃饭（下一餐前 90 分钟；没有下一餐就是开始后 4 小时）和起床流程（中午以后、开始或睡醒满 3 小时）不再推荐，也不替他勾，放在「整理」里等他自己点「做了」。
- 结束不弹窗：普通结束当场保存，首屏出现「刚结束」卡，可直接点左边改这一段、点右边「撤销」退回继续记；学习类与支线在卡内直接拖精力、开心滑杆（松手即存，不碰则留空），满 3 小时睡觉结束在卡内填起床精力；只有时间明显异常时才弹窗确认。
- 杂事只有一个按钮：点一下记「杂事」；按住它，小类（洗漱、家务采购）在手指上方排成一列，上下拖到哪个，松手就记哪个；拖回「不记」松手，什么都不记。合计里仍算杂事。
- 接了自己的安排时，首屏从现在起分两条时间轴：左边是今天的安排，右边是别的事，都能直接点，不用按顺序。正在记的时候点另一件，手上这件照常计时，底部弹出一条：「结束这件，开始那件」，或者「前面记错了，整段改成那件」（10 分钟内可以撤销）；点错了，点旁边空白处就收起。
- 忘了切换：同一件事明显记得太久时，按当天安排和平时的习惯推出一条时间线，可以逐行改，点一下补上，也可以撤销。点之前不改任何记录。
- 看得到后面的事：正在做一件事时，首屏下方照先后列出今天还没做的全部安排和每件要做什么，点一行就换过去做。
- 到点提醒结束：一件事做得比平时久四分之一，锁屏上弹一条「做完了吗？」，点开选做完了还是还在做，不会自己结束；隔一阵再提醒一次就停，晚上 11 点到早上 9 点不弹。第一次由你在 App 里点「打开提醒」，可在「设置」里关。提醒里写着下一件是什么；事情结束 15 分钟还没开始新的，也提醒一次。锁屏上的字写在手机里，不经过服务器。
- 歇一会儿：没在做事时点「选一件」，选 10、20 或 30 分钟，到点锁屏提醒，点开就能开始下一件，或再歇 10 分钟。要先打开提醒。
- 打开材料：安排的做法里提到「打开这一行」、PDF 或链接时，这件事下面有「打开材料」，点一下打开它在 Notion 里的那一页。
- 忘了点结束：手环记到运动、或手机连着刷视频满 10 分钟，而手上这件早过了平时该结束的时候，就在那一刻替你结束，标「推断」，点开那一段可以改回去；没有依据时打开会问几点结束的，先按平时用时摆好一个时间，不记得就直接点它，同样标「推断」。
- 只看安排：在「设置」→「数据和其他」里关掉「计时」，今天页就只按钟点显示安排。
- 回顾：原「记录」和「统计」合成「回顾」标签，顶上切换「日｜周｜月」，共用同一个日期导航。「日」视图包含时间轴、学习/睡觉/娱乐三项总时长、当天逐段记录（新的在上，点一段修改，点 5 分钟以上空当补录）、时间分配与精力开心变化；「周」「月」展示每日柱状图、时间轴与汇总；自选日期范围和全部时间统计在「设置」→「数据和其他」中打开。
- 改这一段：右上角点「完成」保存；默认只露出做的事、开始、结束（或结束这一段）、「精力、开心、备注」折叠行和「删除这一段」，点折叠行在原地展开滑杆与备注。
- 设置：从「回顾」右上角齿轮进入，首页只放常用的几个开关和「项目」「背景」「数据和其他」；备份、从备份恢复、自动快照、同步到 Notion、导出、自选/全部统计、计时开关和已存记录收纳在「数据和其他」中。
- 导出：在「设置」→「数据和其他」点「导出」（或在自选/全部范围页点「导出」），把选定时间段的记录整理成文字（每一段或每天一行），复制或存成文本、CSV 文件；也可备份成 JSON 或从备份恢复。超过 7 天没备份且无近期同步时，「回顾」页顶部会提醒。
- 同步：可选，把记录自动写进你自己的 Notion 数据库，免费，装法见 [sync/README.md](sync/README.md)。默认关闭，关着时程序不发任何请求。
- 鱼缸：可选。首屏上方的大画面，「今天」开着就一直动；开始当天的必做时换水，做完记上一项，点「睡觉」熄灯，满 30 分钟的运动自动增氧。撤销会一起退回，漏了不清零。点哪里哪里有反应：点水里落鱼食，点鱼它窜开，点宝箱开盖。接了自己的安排时默认开着，其他人默认关，在「设置」里开关。背景跟着正在做的事换：专业课是逆流（河里那个人只在做事时往前走，做完一件身边多一点光），其他学习是避难所，运动和做饭吃饭是雪山，娱乐是大海，杂事和睡觉是鱼缸；暂停和接着做不换。按住画面约半秒可以自己挑一个，管到开始下一件事；「小屋」例外，挑了会一直留着，小人自己跟着你在做的事走（运动时去健身房），点一下换视角。「避难所」里：学习加固围墙，实验室项目修发电机，运动找物资，杂事收拾菜地；停久了灯会暗，来的丧尸多一些，但守得住；漏了不清零。显示别的背景时鱼缸照样记账。
- 其他：断网可用；有新版时打开一次自动更新；浅色、深色跟随系统。

## 怎么用（iPhone）

1. 用 Safari 打开 https://hkhkhk23.github.io/time-log/ 。
2. 点分享按钮，选「添加到主屏幕」。
3. 以后只从主屏幕图标打开。

目前只在 iPhone 上实际用过，Android 没有测试。

## 数据存在哪

- 记录只存在你自己这台设备的浏览器里，不上传到任何服务器。这个网站只提供程序本身。
- 别人打开同一个网址，看到的是他自己的记录，看不到你的；你也看不到别人的。
- 主屏幕图标和浏览器标签页里的记录是分开存的。
- 浏览器给每个网站的这类存储有上限（常见是几 MB）。按每天十几段算，够用几年；「设置」里能看到已经存了多少。
- 换手机或清除网站数据会丢记录。请定期在「设置」里导出备份（JSON），换设备后在同一页导入。超过 7 天没备份，计时页会提醒。

## 把记录给 AI 看

在「回顾」里选好范围（日、周、月；或在「设置」→「数据和其他」里选「按自选日期统计」「全部时间统计」），再在「设置」→「数据和其他」点「导出」（自选/全部页底部也可直接点「导出」）：

- 「每一段」：每段的起止时间、项目、时长、精力和开心的变化、备注。
- 「每天一行」：每天各项的时长和当天精力、开心的平均变化。范围里超过 300 段时默认用这个。
- 下面一行显示这段文字有多少字。复制到剪贴板本身没有实际的长度限制，限制在接收的那一边：对话框能贴多少、AI 一次能读多少，各家不同。字数很多时，点「文本文件」或「CSV 文件」存成文件，再作为附件发给 AI。

CSV 的列为 date、start、end、minutes、item、group、energy_from、energy_to、energy_change、happy_from、happy_to、happy_change、note、running。要全部记录的 CSV，范围选「全部」再导出。

1.5 及更早的版本每段只记一个 1 到 5 的数。升级后这些数乘以 2，当作结束时的水平保留，没有开始时的水平，也就不计入变化。

## 想要一份自己的

直接用上面的网址就行，数据本来就不共享。想自己改代码或自己托管：

1. 在 GitHub 上 Fork 这个仓库。
2. 到你那份仓库的 Settings → Pages，Branch 选 main，保存。
3. 等几分钟，网址是 https://你的用户名.github.io/time-log/ 。

项目名称在程序的「设置」里改，不用改代码。

### 让你的 AI 来改

仓库里带了一个小 MCP，接上以后直接跟 AI 说就行，比如「名字改成我的一天，加一个吉他，去掉驾照，运动时用大海做背景」。它会先在你电脑上打开给你看，你说可以才发布。装法见 [mcp/README.md](mcp/README.md)。

想让 AI 排你每天的安排，见 [sync/README.md](sync/README.md)。

## 代码

- index.html：全部程序，一个文件，没有依赖，没有构建步骤。
- tank/index.html：鱼缸，单独一个网页，打不开时不影响记录。里面带了 three.js（MIT）。
- shelter/index.html：避难所，可以换上的另一种背景。它不存进度，每次从 tt.v1 推算出墙、物资和天数，只读记录。由 shelter/src 里的 build.py 合成，不要手改。
- sw.js：离线缓存和自动更新。
- manifest.webmanifest 和两个图标：添加到主屏幕时用。
- sync/：可选的 Notion 同步转发脚本和装法，也能接「今天的安排」。
- mcp/：可选，让你的 AI 改你自己那一份。
- tests/check.py：发布前的自动检查，用法写在文件开头。

本地运行：在仓库目录执行 python -m http.server，然后打开 http://localhost:8000 。

发现问题或有想法，可以在 Issues 里提。

## 许可

MIT，见 LICENSE。可以自由使用、修改和再发布。

## English

A personal time tracker that lives on your phone's home screen. Tap an activity to start; tapping the next one ends the previous one. When a stretch ends you can record what it did to your energy and mood: on a 1–10 slider, drag from the level you started at to the level you ended at, and add a note. Totals by day, week, month or any date range, with the average change in energy and mood per activity; edit or backfill entries; export to CSV or JSON; copy any range as plain text, or save it as a file, for any AI assistant.

All records stay in the browser storage of your own device and nothing is uploaded, so people who use the same URL never see each other's data. It works offline and updates itself the next time it is opened. Used on iPhone so far; Android is untested. The screenshots show demo data.

To keep your own copy, fork this repository and enable GitHub Pages on the main branch. A small MCP server in mcp/ lets your own AI rename the app, change its categories and pick backgrounds in your copy. There is no build step: index.html is the whole app.

License: MIT.

## 图标

界面图标来自 [Lucide](https://lucide.dev)，ISC 许可：Copyright (c) Lucide Icons and Contributors；其中一部分来自 Feather，MIT 许可：Copyright (c) 2013-present Cole Bemis。全文见 LICENSE-lucide.txt。
