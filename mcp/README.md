# 让你的 AI 来改

接上以后，跟你的 AI 说一句，它就能改你自己复制的这一份「时间记录」：App 名字、分类、颜色、做什么事配哪个背景。改完先在你电脑上打开给你看，你同意了才发布到你自己的网址。

需要 Node 18 或更新、git，和一个能接 MCP 的 AI（如 Claude Code、Claude 桌面版、Cursor）。不用装别的，不用密钥。

## 装法

1. 在 GitHub 上点 Fork，再到你那一份的 Settings → Pages，Branch 选 main，保存。
2. 克隆你那一份到电脑上：

   ```
   git clone https://github.com/你的用户名/time-log.git
   ```

3. 给 AI 加一条 MCP，路径换成你电脑上的完整路径。

   Claude Code：

   ```
   claude mcp add time-log -- node /完整路径/time-log/mcp/server.js
   ```

   其他用配置文件的：

   ```json
   {"mcpServers": {"time-log": {"command": "node", "args": ["/完整路径/time-log/mcp/server.js"]}}}
   ```

4. 跟 AI 说你想要什么。比如：

   > 看一下我的时间记录。名字改成「我的一天」，加一个学习类的「吉他」，不要「驾照」，运动时用大海做背景。先给我看，我说可以再发布。

## 能做什么

| 工具 | 做什么 |
| --- | --- |
| get_app | 看现状和能选什么 |
| set_name | 改 App 名字 |
| set_item、add_item、remove_item、order_items | 改、加、删、排分类 |
| set_background | 选做什么事配哪个背景 |
| reset | 全部改回原样 |
| check | 查错 |
| preview | 在本机打开看 |
| publish | 你同意后，提交并推送到你自己的仓库 |

## 要知道的

- 它看不到任何人的时间记录。记录在各人手机的浏览器里，不在这个文件夹。
- 它只写 index.html 里的 MINE 那一行、标题，和 manifest.webmanifest。
- 自带的分类能改名、换色、不显示，不能删，程序要用。
- 发布后手机上打开两次才是新的。你在手机「设置」里改过的分类，会被之后发布的分类换掉；记过的时间都还在。
- 推送用你电脑上已经登录好的 git，密码和密钥它不收也不存。
- 想改别的，比如界面，直接让 AI 改 index.html 就行，程序就这一个文件。

想让 AI 排你每天的安排，那是另一条路，见 [../sync/README.md](../sync/README.md)。
