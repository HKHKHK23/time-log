# 时间记录 Time Log

放在手机主屏幕上的个人时间记录程序。点一下开始记一件事，点下一件事时上一件自动结束。没有账号，没有服务器，记录只在你自己的设备里。

在线使用：https://hkhkhk23.github.io/time-log/

## 功能

- 点一下开始，点下一个自动切换。
- 每段结束时用滑动条记精力和开心（1 到 5），可以加一句备注，都可以跳过。
- 修改和补录；按日、周、月统计，按项目和大类汇总。
- 项目和大类可以在「设置」里自己改。一天从 05:00 算到次日 05:00，熬夜算在前一天。
- 一键把一段记录整理成文字，贴给任何 AI 分析；也可以导出 CSV 和 JSON，从 JSON 恢复。
- 断网可用。有新版时打开一次就自动更新。浅色、深色跟随系统。

## 数据存在哪

- 记录只存在你自己这台设备的浏览器里，不上传到任何服务器。这个网站只提供程序本身。
- 别人打开同一个网址，看到的是他自己的记录，看不到你的；你也看不到别人的。
- 换手机或清除网站数据会丢记录。请定期在「设置」里导出备份（JSON），之后可以导回。

## 怎么用（iPhone）

1. 用 Safari 打开上面的网址。
2. 点分享按钮，选「添加到主屏幕」。
3. 以后只从主屏幕图标打开。主屏幕图标和浏览器标签页里的记录是分开存的。

目前只在 iPhone 上实际用过，Android 没有测试。

## 把记录给 AI 看

在「统计」里选好范围，点「复制这段记录」，粘贴到 ChatGPT、Claude 或别的 AI 的对话里。也可以在「设置」里导出 CSV，列为 date、start、end、minutes、item、group、energy、happy、note、running。

## 想要一份自己的

1. 在 GitHub 上 Fork 这个仓库。
2. 到你那份仓库的 Settings → Pages，Branch 选 main，保存。
3. 等几分钟，网址是 https://你的用户名.github.io/time-log/ 。

项目名称在程序的「设置」里改，不用改代码。想改默认项目，改 index.html 里的 DEFAULT_ITEMS。

## 代码

- index.html：全部程序，一个文件，没有依赖，没有构建步骤。
- sw.js：离线缓存和自动更新。
- manifest.webmanifest 和两个图标：添加到主屏幕时用。

本地运行：在仓库目录执行 python -m http.server，然后打开 http://localhost:8000 。

## 许可

MIT，见 LICENSE。可以自由使用、修改和再发布。

## English

A personal time tracker that lives on your phone's home screen. Tap an activity to start; tapping the next one ends the previous one. When a stretch ends you can rate energy and mood on a slider and add a note. Day, week and month totals; export to CSV or JSON; copy a range as plain text for any AI assistant.

All records stay in the browser storage of your own device and nothing is uploaded, so people who use the same URL never see each other's data. It works offline and updates itself the next time it is opened. Used on iPhone so far; Android is untested.

To keep your own copy, fork this repository and enable GitHub Pages on the main branch. There is no build step: index.html is the whole app.

License: MIT.
