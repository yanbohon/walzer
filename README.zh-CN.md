<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/walzer.svg" />
    <img src="public/brand/walzer-black.svg" alt="Walzer" width="320" />
  </picture>
</p>

<p align="center">
  用几行 JavaScript 写歌，体积小到可以嵌入任何应用，<br />
  使用采样乐器和录音室效果，而不是简陋的 MIDI 合成器。
</p>

<p align="center">
  <a href="https://yanbohon.github.io/walzer/">打开中文版浏览器编辑器</a> ·
  <a href="README.md">English</a> ·
  <a href="https://github.com/DominikScholz/walzer">上游仓库</a>
</p>

> 这是 [DominikScholz/walzer](https://github.com/DominikScholz/walzer) 的简体中文汉化分支：编辑器界面和帮助提示已翻译为中文，功能与上游保持一致。上游自带的示例曲目已移除，内置曲目换成了移植自 [yanbohon/movie8](https://github.com/yanbohon/movie8) 的《Full Throttle》（Vibe42 三十秒像素科技发布片的配乐和音效，音效按原片 296 个画面事件逐条对位，`examples/full-throttle.music.js`）。

![Walzer 编辑器](docs/images/screenshot.png)

## 为什么选择 Walzer

Walzer 的目标是成为音频界的 three.js。它由两部分组成：

- **交互式编辑器**：在浏览器中由你（或 AI 智能体）编写歌曲，每次修改都能实时听到。
- **渲染库**：在你的应用中播放完成的歌曲——在浏览器中以 WASM 运行，或以 Rust crate、C 库的形式原生运行。

大多数需要音乐的应用，要么附带庞大的音频文件，要么用通用 General MIDI 合成器播放。Walzer 提供了第三种选择：一首歌就是一个短小的文本文件，由一个小巧的引擎（gzip 压缩后约 350 KB 的 WASM，外加你用到的采样）在运行时渲染，支持采样乐器、滤波器、混响和侧链混音。

Walzer **以 AI 为先**。它的设计假定许多音轨会由智能体编写：

- 一首歌就是几行 JavaScript，使用与 [Strudel](https://strudel.cc) 兼容的模式语言（[语言参考](docs/API.md)），模型已经很擅长编写这种语言。
- 错误会立即以清晰的信息和行号报出，例如 `Line 3: s(...).revreb is not a function`；合法的歌曲会编译成智能体可以读取和检查的 JSON 乐谱。
- `npm run render -- song.music.js --wasm` 可以在命令行中把歌曲渲染成 WAV 文件，智能体无需浏览器就能渲染自己的作品。
- 浏览器中的 WASM 引擎与原生引擎渲染出的音频完全一致，所以智能体检查的 WAV 就是你的应用实际播放的内容。

## 几行代码写一首歌

要在应用中编写和播放歌曲，请安装库：

```sh
npm install walzerjs
```

<!-- prettier-ignore -->
```js
import { chord, note, s, setcpm, song } from "walzerjs";

setcpm(104 / 4);

const kick = s("bd*4");
const bass = note("c2 ~ g1 ~").s("bass").gain(0.2).duck(0.4);
const keys = chord("<Cm7 Ab^7>").voicing().s("keys").gain(0.06).room(0.3)
  .during("2-4 6-8");

export default song({ title: "Eight bars", bars: 8 }, { kick, bass, 0.5: { keys } });
```

每个常量都是一条命名音轨，`song()` 导出一个可以无缝循环的八小节片段。`.during("2-4 6-8")` 指定音轨在循环中的哪些小节播放（从 0 开始计数，不含结束小节）。把 `keys` 放在 `0.5` 分组下，会让它在应用把强度（0 到 1）调到 0.5 以上时淡入，这样音乐就能跟随应用或游戏中发生的事情变化。

由于歌曲就是普通的 JavaScript，你可以直接导入它：`const player = await play(song)` 开始播放，`player.setIntensity(0.9)` 引入更高的声部层（[在应用中播放歌曲](docs/API.md#playing-a-song-in-an-app)）。在编辑器中，你还可以在 **模块** 风格和更简短的 **标签** 风格（`kick: s("bd*4")`）之间切换，两者播放效果相同（[标签还是模块](docs/API.md#labels-or-a-module)）。

## 模式语言

Walzer 使用基于周期的模式语言，与 [Strudel](https://strudel.cc) 兼容（Strudel 把 [Tidal Cycles](https://tidalcycles.org) 带到了 JavaScript）。字符串是迷你记法（`"bd*2 [~ sd]"`、`<c3 g2>`、`(3,8)`），参数可以模式化，`note`、`s`、`.fast`、`.every`、`.jux`、`.chord().voicing()`、`.lpf`、`.room` 等熟悉的函数都能使用。

Walzer 增加了应用内歌曲所需的功能：命名音轨、强度分层、小节窗口（`.during()`），以及带母带处理的歌曲设置。把 Strudel 代码粘贴进编辑器属于实验性附加功能，不作保证。

Walzer 是独立的 TypeScript 和 Rust 重新实现，不依赖 Strudel 运行时，原因有二：

- **许可证。** Strudel 使用 AGPL。Walzer 以 MIT 发布原创代码，并在库和编辑器中附带第三方声明（参见[许可说明](docs/LICENSING.md)）。因此，我们对兼容性工作执行严格的规则，参见 [CONTRIBUTING.md](CONTRIBUTING.md#strudel-and-tidal-cycles-compatibility)。
- **AI。** 我们尊重 Strudel [保持无 AI 的选择](https://codeberg.org/uzu/strudel/src/branch/main/POLICY.md#post-ai-humane-policy-for-live-coding-development)。我们希望通过 Walzer 提供一个对 AI 友好的替代方案，专为智能体写歌而打造，也欢迎 AI 辅助的贡献。

感谢 Tidal Cycles 和 Strudel 社区，特别是 Alex McLean 和 Felix Roos，开创了这种模式语言。

## 播放原理

歌曲会编译成可移植的 JSON **乐谱**：一个循环中的音符、音色和效果，其中不再包含任何 JavaScript。由一个小巧的 Rust 引擎来播放：

| 引擎                  | 运行环境                           | 适用场景                 |
| --------------------- | ---------------------------------- | ------------------------ |
| **Rust 引擎（WASM）** | 浏览器，运行在 AudioWorklet 中     | 编辑器、Web 应用和游戏   |
| **Rust 引擎**         | 原生：Rust crate、C 库或命令行工具 | 原生应用和游戏、WAV 渲染 |

两者是同一套 Rust 代码，渲染的音频完全相同，所以你在编辑器中听到的就是应用实际播放的。引擎会无缝重复循环，并把音符、回声和混响尾音带过循环接缝。

## 试一试

需要 Node.js 22.12 或更高版本。只有在修改引擎或使用原生引擎时才需要 Rust：仓库中已包含预构建的 WASM。

```sh
npm ci
npm run dev
```

打开 http://127.0.0.1:4173，选择内置曲目并按下 **播放**（或 Ctrl/Cmd+Enter）。修改会在下一小节生效，音乐不会中断。再次按播放可暂停，点击时间线可跳转到任意位置。

## 功能

- **模式：** 基于周期的迷你记法和与 Strudel 兼容的函数库（时间、结构、条件、叠加、运算和采样函数），用于调制的信号，以及随循环重复的带种子随机数。
- **和声：** 音阶、和弦符号（`"<G A Bm7 D/F#>"`），由 Walzer 自己的和弦排列规则配置（开放爵士排列、无根音左手、三和弦、引导音），以及按编号选取和弦音；写一次和弦进行，就能让和弦、贝斯和琶音跟随它。
- **音色：** 合成器（supersaw、脉冲波、FM、加法合成、噪声、ZzFX），默认鼓组 uzu-drumkit，采样三角钢琴、管弦打击乐和人声音节，按需加载 General MIDI 音色库和 VCSL 乐器；带包络的滤波器、失真、移相、延迟、混响和侧链闪避。
- **编辑器：** 高亮正在发声的音符、自动补全、每个模式的悬停帮助，以及可以拖动片段来改写代码的时间线。
- **嵌入：** 无缝循环、采样级精确调度、让声部层淡入淡出的强度控制，以及面向原生应用和游戏引擎的 C ABI（可选 [Firewheel](https://github.com/BillyDM/firewheel) 节点）。
- **沙箱：** 编辑器在无网络访问的沙箱中编译每首歌，所以你可以放心尝试别人发给你的代码。

## 命令行渲染

```sh
npm run render -- examples/full-throttle.music.js --wasm
```

这会把 WAV 文件写入 `artifacts/`。若要改用原生引擎，先运行一次 `npm run native:build`，然后去掉 `--wasm`。要把它嵌入应用或游戏，请参见[原生集成](docs/NATIVE.md)。

## 文档（英文）

- [语言参考](docs/API.md)：歌曲、迷你记法、函数、音色以及在应用中嵌入
- [编辑器](docs/EDITOR.md)：播放、实时编辑和时间线
- [原生集成](docs/NATIVE.md)：Rust API、C ABI 和 Firewheel
- [架构](docs/ARCHITECTURE.md)和[声音设计](docs/SOUND-DESIGN.md)

## 参与贡献

欢迎提交 issue 和 pull request。环境搭建和测试请参见 [CONTRIBUTING.md](CONTRIBUTING.md)。上游功能问题请提交到[原仓库](https://github.com/DominikScholz/walzer)。

## 许可证

Walzer 自身的代码、示例歌曲和音色采用 [MIT](LICENSE) 许可证。第三方代码、依赖和内置音色保留各自的许可证和声明；参见 [docs/LICENSING.md](docs/LICENSING.md) 和 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。
