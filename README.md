# 时间记录 Time Log

放在手机主屏幕上的个人时间记录程序。点一下开始记一件事，点下一件事时上一件自动结束。

网址：https://hkhkhk23.github.io/time-log/

## 数据存在哪

- 记录只存在你自己这台设备的浏览器里，不上传到任何服务器。这个网站只提供程序本身。
- 别人打开同一个网址，看到的是他自己的记录，看不到你的；你也看不到别人的。
- 换手机或清除网站数据会丢记录。请定期在「设置」里导出备份（JSON），之后可以导回。

## 怎么用（iPhone）

1. 用 Safari 打开上面的网址。
2. 点分享按钮，选「添加到主屏幕」。
3. 以后只从主屏幕图标打开。主屏幕图标和 Safari 标签页里的记录是分开存的。

## 功能

- 自定义项目和大类。一天从 05:00 算到次日 05:00。
- 每段结束时可以记精力、开心（1 到 5）和备注，都可以跳过。
- 修改、补录，按日、周、月统计。
- 导出 CSV 和 JSON，从 JSON 恢复。
- 断网可用，不依赖任何账号或 AI 服务。

## 把记录给 AI 看

在「统计」里选好范围，点「复制这段记录」，粘贴到 ChatGPT、Claude 或别的 AI 的对话里。也可以在「设置」里导出 CSV。

## 想要一份自己的

在 GitHub 上 Fork 这个仓库，到仓库的 Settings → Pages，把来源设为 main 分支，就得到你自己的网址。项目名称在程序的「设置」里改，不用改代码。

## English

A personal time tracker that lives on your phone's home screen. Tap an activity to start; tapping the next one ends the previous one. All records stay in the browser storage of your own device and nothing is uploaded, so people who use the same URL never see each other's data. It works offline. You can export CSV or JSON and restore from JSON. To keep your own copy, fork this repository and enable GitHub Pages on the main branch.
