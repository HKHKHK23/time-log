# 时间记录 Time Log

放在手机主屏幕上的个人时间记录程序。点一下开始记一件事，点下一件事时上一件自动结束。没有账号，没有服务器，记录只在你自己的设备里。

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

- 只做记录和统计，不做提醒和排行榜。首屏可以放一个会跟着记录变化的鱼缸，它不用另外打卡，也不催你，不想要就在设置里关掉。
- 不联网也能用；不依赖任何账号或 AI 服务，它们都失效了程序也照常能用。
- 想让 AI 分析时，由你自己把记录复制出去；除非你自己开了 Notion 同步，程序不会发送任何东西。

## 功能

- 计时：点项目开始，点下一个自动切换。它是用来记一整天的，所以没有「结束」按钮：做下一件事时点它，上一件就结束，睡前点「睡觉」。中间一条色带是一整天：亮色是记下的，浅色是还没到的安排，竖线是现在。
- 忘了切换：同一件事明显记得太久时，按当天安排和平时的习惯推出一条时间线，可以逐行改，点一下补上，也可以撤销。点之前不改任何记录。
- 只看安排：在「设置」里关掉「计时」，今天页就只按钟点显示安排。
- 状态：学习类的事结束时记它对精力和开心的影响（1 到 10）。起点自动接上一段结束时的水平，往上或往下拖到这一段结束时的水平，比如精力 4→6；不动就是没变化。起点和终点都可以自己改：拖两端的圆点，或从任意位置重新拖一段。可以加一句备注，都可以跳过，也可以在设置里关掉。
- 记录：按天查看，点日期可以直接跳到任意一天；点一段修改它的时间、项目和备注，点「未记录」的空档补录。
- 统计：按日、周、月、自选的时间段或全部，按项目和大类汇总；每个项目平均让精力和开心升了多少、降了多少。
- 项目：名称、颜色、大类都能在「设置」里改。一天从 05:00 算到次日 05:00，熬夜算在前一天。
- 导出：把选定时间段的记录整理成文字，可以逐段，也可以每天一行（时间段很长时用），复制或存成文本、CSV 文件；在「设置」里备份成 JSON、从备份恢复。
- 同步：可选，把记录自动写进你自己的 Notion 数据库，免费，装法见 [sync/README.md](sync/README.md)。默认关闭，关着时程序不发任何请求。
- 鱼缸：可选。首屏顶部一条小窗，平时是静止的图；开始当天的必做时换水，做完记上一项，点「睡觉」熄灯，满 30 分钟的运动自动增氧。撤销会一起退回，漏了不清零。点开是完整的鱼缸。接了自己的安排时默认开着，其他人默认关，在「设置」的「今天页」里开关。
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

在「统计」里选好范围（日、周、月、全部，或用「自选」定起止日期），点最下面的「导出」：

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

项目名称在程序的「设置」里改，不用改代码。想改默认项目，改 index.html 里的 DEFAULT_ITEMS。

## 代码

- index.html：全部程序，一个文件，没有依赖，没有构建步骤。
- tank/index.html：鱼缸，单独一个网页，打不开时不影响记录。里面带了 three.js（MIT）。
- sw.js：离线缓存和自动更新。
- manifest.webmanifest 和两个图标：添加到主屏幕时用。
- sync/：可选的 Notion 同步转发脚本和装法。
- tests/check.py：发布前的自动检查，用法写在文件开头。

本地运行：在仓库目录执行 python -m http.server，然后打开 http://localhost:8000 。

发现问题或有想法，可以在 Issues 里提。

## 许可

MIT，见 LICENSE。可以自由使用、修改和再发布。

## English

A personal time tracker that lives on your phone's home screen. Tap an activity to start; tapping the next one ends the previous one. When a stretch ends you can record what it did to your energy and mood: on a 1–10 slider, drag from the level you started at to the level you ended at, and add a note. Totals by day, week, month or any date range, with the average change in energy and mood per activity; edit or backfill entries; export to CSV or JSON; copy any range as plain text, or save it as a file, for any AI assistant.

All records stay in the browser storage of your own device and nothing is uploaded, so people who use the same URL never see each other's data. It works offline and updates itself the next time it is opened. Used on iPhone so far; Android is untested. The screenshots show demo data.

To keep your own copy, fork this repository and enable GitHub Pages on the main branch. There is no build step: index.html is the whole app.

License: MIT.

## 图标

界面图标来自 [Lucide](https://lucide.dev)，ISC 许可：Copyright (c) Lucide Icons and Contributors；其中一部分来自 Feather，MIT 许可：Copyright (c) 2013-present Cole Bemis。全文见 LICENSE-lucide.txt。
