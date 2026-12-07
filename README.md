# 四级练习计时器 / CET-4 Practice Timer

一个面向大学英语四级备考的 Windows 桌面计时器，常驻置顶、无边框、米白/黑/红配色。

**当前版本：v1.0.0**

## 界面预览

<table>
  <tr>
    <td><img src="docs/screenshots/practice.png" width="360" alt="练习模式"></td>
    <td><img src="docs/screenshots/focus.png" width="360" alt="专注视图"></td>
  </tr>
  <tr>
    <td align="center">练习模式：四项正计时、拖动排序、总计时开关</td>
    <td align="center">开始计时后的专注视图</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/reading-settings.png" width="360" alt="阅读精练设置"></td>
    <td><img src="docs/screenshots/reading-midpoint.png" width="360" alt="换篇提醒"></td>
  </tr>
  <tr>
    <td align="center">阅读精练设置：超时长红字与翻译时间提示</td>
    <td align="center">仔细阅读 10 分钟换篇提醒</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/simulation.png" width="360" alt="考场模拟"></td>
    <td><img src="docs/screenshots/simulation-glass.png" width="360" alt="考场模拟发卷提示"></td>
  </tr>
  <tr>
    <td align="center">考场模拟：8:55—11:20，各段开始时间</td>
    <td align="center">玻璃模糊 + 5 秒考场提示</td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/screenshots/guide.png" width="360" alt="首次使用引导"><br>首次进入每个模式时的分步高亮引导</td>
  </tr>
</table>

## 下载与安装

在 [Releases](../../releases) 下载 `CET4-Practice-Timer-win32-x64.zip`，解压到任意盘符或目录即可使用，无需安装。首次运行会生成使用引导。

> **不要下载 Release 里的 “Source code (zip / tar.gz)”**：那是 GitHub 为 tag 自动生成的源码快照，不能直接运行。请下载附件 `CET4-Practice-Timer-win32-x64.zip`。

如果 Windows 提示未知发布者，选择「更多信息 → 仍要运行」。应用不联网、不收集数据。

## 三种模式

### 考试模式

按四级流程拆分：写作 30 分钟、听力 25 分钟、收答题卡一 5 分钟、阅读 40 分钟、翻译 30 分钟。

- 每部分倒计时，到点自动进入下一部分，短促响铃并抖动窗口。
- 顶部显示整场总剩余；剩 30 分钟时提醒。
- 可暂停、继续、重置或手动跳到下一部分。

### 考场模拟版

在考试模式右上角打开「考场模拟」，会按真实时间轴从 **08:55 模拟到 11:20**：

- 08:55 发卷，玻璃模糊提示浏览试题；
- 09:00 响铃开始写作；
- 09:35 提醒还有五分钟开始听力；
- 09:40 响铃、抖动，开始听力；
- 10:05 收答题卡一，提示浏览阅读；
- 10:10 开始阅读；
- 10:50 开始翻译；
- 11:05 最后 15 分钟提醒；
- 11:15 最后 5 分钟检查答题卡；
- 11:20 考试结束。

模拟界面的大时钟显示「考场时间」，下方显示当前部分剩余时间。

### 练习模式

包含写作、听力、阅读理解、翻译四项，可任意修改时长。

- 正计时，最后 30% 数字变红、整块背景渐红，超时抖动直到暂停。
- 总剩余 = 所有计时项之和；右上角「总计时」开关可以关闭。
- 可拖动排序、点击先做某一项，也可点「全流程」自动逐项计时。

### 阅读精练

默认 40 分钟阅读预算：仔细阅读（两篇）20 + 长篇 15 + 选词 5。

- 仔细阅读默认两篇合并，10:00 提醒换篇；设置里可切换为两篇单篇分别计时。
- 可拖动排序、点击先做某一项、全流程自动计时。
- 阅读总时长超过 40 分钟会提示占用翻译时间；超过 55 分钟会强制提示翻译不足 15 分钟的风险。
- 可勾选「保持此设置，不再提醒」，之后只在设置底部显示超时信息，也可恢复弹窗。

## 专注视图

任意模式开始计时后，时间会平滑放大，其他界面收起，只保留时间、当前计时项和一个低调的暂停按钮。暂停后恢复完整界面。

## 快捷键

| 按键 | 功能 |
| --- | --- |
| `Space` / `S` | 开始 / 暂停 |
| `R` | 重置 |
| `N` | 下一项 / 下一部分 |
| `1`–`5` | 选择模块 |
| `Esc` | 关闭弹窗 / 设置 |

## 数据与安装位置

- 便携版没有固定安装位置，解压到任意目录即可，由用户自行选择放在哪个盘。
- 数据默认保存在 `%APPDATA%\四级练习计时器\`。
- 设置 → 数据与安装 → 更改数据保存位置，可以改到任意有权限的目录（重启生效，会复制现有设置）。

## 开发

```bash
npm install
npm start
npm test
npm run pack
```

需要 Node.js 18+。打包使用 `@electron/packager`；如果无法访问 GitHub，可通过 `CET4_ELECTRON_ZIP_DIR` 指向本地 Electron 压缩包目录。

## 许可证

[MIT](LICENSE)
