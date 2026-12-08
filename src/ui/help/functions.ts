// One-line help for every pattern function of the language (src/pattern/index.ts and the
// methods the evaluator adds). The editor shows it on hover and in completions; the unit
// test tests/help.test.ts checks that every exported function has an entry here or in
// controls.ts, or is listed in INTERNAL.
//
// Rows are `name alias alias | arguments | what it does`. Written for Walzer's pattern
// library (docs/API.md).

/** Where a function can be written. */
export type Form =
  /** A method on patterns and a global that takes the pattern last. */
  | "both"
  /** Only as a global: constructors, song-level calls. */
  | "global"
  /** Only as a method (`.p("name")`). */
  | "method"
  /** A ready-made pattern used without parentheses: `sine`, `rand`. */
  | "value";

export interface FunctionHelp {
  name: string;
  aliases: string[];
  /** Arguments as written after the name, `(factor)`; empty for values. */
  args: string;
  info: string;
  section: string;
  form: Form;
}

const SECTIONS: [string, Form, string][] = [
  [
    "构建模式",
    "global",
    `
seq fastcat sequence | (a, b, …) | 在一个周期内依次播放各项，如 "a b c"。
cat slowcat | (a, b, …) | 每个周期播放一项，轮流进行，如 "<a b c>"。
stack polyrhythm pr | (a, b, …) | 同时播放各项，如 "a, b"。
timecat timeCat | ([weight, a], [weight, b], …) | 按权重把一个周期分给各项：timecat([3, a], [1, b]) 让 a 占四分之三。
stepcat s_cat | (a, b, …) | 同 timecat，但每个模式按其步数加权。
arrange | ([cycles, a], [cycles, b], …) | 每段播放其指定的周期数，然后从头重新开始编排。
polymeter pm | (a, b, …) | 对齐长度不同的模式的步，以共同的速率每次走一步。
polymeterSteps | (steps, [a, b, …]) | 以每周期 steps 步的速率播放每组步。
pure | (value) | 每个周期一个事件，承载该值。
silence | | 完全没有事件；一条什么也不播放的音轨。
run | (n) | 在一个周期内依次给出数字 0 到 n−1。
binary | (n) | 把 n 的各个二进制位作为 1 和 0 的步，高位在前。
binaryN | (n, bits) | 把 n 的低 bits 位（默认 16 位）作为 1 和 0 的步。
steady | (value) | 始终保持该值的连续模式。
signal | (t => value) | 根据以周期为单位的时间计算出的连续模式。
seqPLoop | ([from, to, pattern], …) | 在给定的周期区间内播放各模式，到最后一个结束点后重复。
sequenceP | ([a, b, …]) | 事件的值是所有模式在该时刻的值组成的列表。
stackLeft | (a, b, …) | 叠放步数不同的模式，按开头对齐。
stackRight | (a, b, …) | 叠放步数不同的模式，按结尾对齐。
stackCentre | (a, b, …) | 叠放步数不同的模式，彼此居中对齐。
mini m | ("a b c") | 把迷你记法字符串读作模式；双引号字符串本身就已经是模式。
`,
  ],
  [
    "信号",
    "value",
    `
sine | | 每个周期从 0 升到 1 再回落的正弦波；用 .range(lo, hi) 缩放。
cosine | | 提前四分之一周期的 sine：从最高点开始。
saw | | 每个周期从 0 上升到 1。
isaw | | 每个周期从 1 下降到 0。
tri | | 每个周期从 0 升到 1 再降回。
itri | | 每个周期从 1 降到 0 再升回。
square | | 每个周期前半为 0，后半为 1。
sine2 | | 范围为 −1 到 1 的 sine。
cosine2 | | 范围为 −1 到 1 的 cosine。
saw2 | | 范围为 −1 到 1 的 saw。
isaw2 | | 范围为 1 到 −1 的 isaw。
tri2 | | 范围为 −1 到 1 的 tri。
itri2 | | 范围为 1 到 −1 的 itri。
square2 | | 范围为 −1 到 1 的 square。
rand | | 每一时刻取 0 到 1 的随机数（有种子：同一首歌曲每次播放都相同）。
rand2 | | 每一时刻取 −1 到 1 的随机数。
brand | | 随机的 true 或 false，两者机会均等。
perlin | | 0 到 1 之间的平滑随机变化，每个周期一个新目标值。
berlin | | 随机斜坡：每个周期内上升到一个新的随机高度。
time | | 当前时间（以周期计），为数字。
mouseX mousex | | 始终为 0：Walzer 没有指针输入。
mouseY mousey | | 始终为 0：Walzer 没有指针输入。
`,
  ],
  [
    "信号",
    "global",
    `
irand | (n) | 每一时刻取 0 到 n−1 的随机整数。
brandBy | (probability) | 以该概率随机为 true，否则为 false。
perlinWith | (pattern) | 沿模式的值而非时间变化的 perlin 噪声。
berlinWith | (pattern) | 沿模式的值而非时间变化的 berlin 噪声。
`,
  ],
  [
    "时间",
    "both",
    `
fast density | (factor) | 加快播放：在一个周期内播放 factor 个周期的模式；factor 为模式时速度随时间变化。
slow sparsity | (factor) | 放慢播放：模式的一个周期占用 factor 个周期。
hurry | (factor) | 等同 fast(factor)，同时采样也按同一倍数加快播放（音调升高）。
early | (cycles) | 把模式提前这么多个周期。
late | (cycles) | 把模式推后这么多个周期。
ply | (n) | 把每个事件在其自身时长内重复 n 次。
rev | () | 反转每个周期。
palindrome | () | 隔一个周期交替正向和反向播放。
iter | (n) | 每个周期的起点在模式中再往后移 n 分之一，循环绕回。
iterBack iterback | (n) | 反方向的 iter。
swingBy | (amount, n) | 把每个周期分成 n 片，并把每片的后半延迟 amount 个半片。
swing | (n) | 即 swingBy(1/3, n)：每周期 n 片的三连音摇摆。
inside | (n, fn) | 在缩小 n 倍的时间尺度上应用 fn，作用于每个周期的每 n 分之一内。
outside | (n, fn) | 在放大 n 倍的时间尺度上应用 fn，跨越 n 个周期。
compress | (from, to) | 把每个周期压缩到周期中 from–to 的部分；其余部分静音。
zoom zoomArc zoomarc | (from, to) | 只播放每个周期中 from–to 的部分，拉伸填满整个周期。
focus | (from, to) | 同 zoom，但模式跨周期继续运行，而不是每次重新开始。
linger | (fraction) | 重复每个周期开头的 fraction 部分以填满周期；负值则取自结尾。
fastGap fastgap | (factor) | 把每个周期压缩到前 1/factor，其余部分静音。
segment seg | (n) | 每个周期对模式取值 n 次；把信号变成 n 个事件。
ribbon rib | (offset, cycles) | 从第 offset 个周期开始，循环播放模式的 cycles 个周期。
repeatCycles | (n) | 每个周期播放 n 遍后再继续。
brak | () | 每隔一个周期压缩到其后半并偏移四分之一：碎拍式的踉跄感。
press | () | 每个事件从其时隙的一半处开始，结束点不变。
pressBy | (fraction) | 每个事件推迟其时长的 fraction 再开始，结束点不变。
cpm | (cyclesPerMinute) | 按每分钟这么多个周期的速度播放这个模式。
playWithin | (from, to) | 只在每个周期的 from–to 内播放模式。
`,
  ],
  [
    "结构",
    "both",
    `
struct | ("x ~ x x") | 采用给定模式的节奏；每个 true 步播放本模式在该时刻的值。
mask | ("1 0 1 1") | 只保留落在遮罩 true 步上的事件；节奏仍是本模式的。
euclid | (pulses, steps) | 欧几里得节奏：把 pulses 个脉冲尽可能均匀地分布在 steps 步上。
euclidRot euclidrot | (pulses, steps, rotation) | 旋转若干步的 euclid；等同于 "x(3,8,2)"。
euclidLegato | (pulses, steps) | 每次击打都延续到下一次的 euclid。
euclidLegatoRot | (pulses, steps, rotation) | 旋转若干步的 euclidLegato。
euclidish eish | (pulses, steps, groove) | 从欧几里得节奏（groove 0）渐变到等距击打（groove 1）。
bjorklund | (pulses, steps) | 欧几里得分布本身，为 true 和 false 的列表。
beat | ("0,7,10", steps) | 在每周期 steps 步中所列的步位置上击打。
invert inv | () | 把 true 变成 false，false 变成 true。
keepif | (bools) | 保留起点处布尔模式为 true 的事件。
filter | (hap => test) | 保留通过测试的事件。
filterWhen | (time => test) | 保留起始时间通过测试的事件。
filterValues | (value => test) | 保留值通过测试的事件。
`,
  ],
  [
    "条件",
    "both",
    `
firstOf every | (n, fn) | 每 n 个周期中的第一个周期应用 fn。
lastOf | (n, fn) | 每 n 个周期中的最后一个周期应用 fn。
when | ("0 1", fn) | 在布尔模式为 true 处应用 fn。
whenCycle | (cycle => test, fn) | 对编号通过测试的周期应用 fn。
within | (from, to, fn) | 对每个周期中 from–to 的部分应用 fn。
chunk slowChunk slowchunk | (n, fn) | 对周期的 n 分之一应用 fn，每个周期往后移一份。
chunkBack chunkback | (n, fn) | 同 chunk，但每个周期往前移一份。
fastChunk fastchunk | (n, fn) | 同 chunk，但模式本身继续往下播放，而不是重复。
chunkInto chunkinto | (n, fn) | 类似 fastChunk：随着模式继续播放，fn 依次经过 n 个部分。
chunkBackInto chunkbackinto | (n, fn) | 反向的 chunkInto，从最后一部分开始。
sometimesBy | (probability, fn) | 以该概率对每个事件应用 fn（有种子）。
sometimes | (fn) | 对约一半的事件应用 fn。
often | (fn) | 对约四分之三的事件应用 fn。
rarely | (fn) | 对约四分之一的事件应用 fn。
almostAlways | (fn) | 对约十分之九的事件应用 fn。
almostNever | (fn) | 对约十分之一的事件应用 fn。
always | (fn) | 总是应用 fn。
never | (fn) | 从不应用 fn：模式按原样播放。
someCyclesBy | (probability, fn) | 以该概率对整个周期应用 fn。
someCycles | (fn) | 对约一半的周期应用 fn。
degradeBy | (probability) | 以该概率丢弃每个事件（有种子）。
degrade | () | 丢弃约一半的事件。
undegradeBy | (probability) | 只保留 degradeBy 在 1 − probability 时会丢弃的事件。
undegrade | () | 保留 degrade 丢弃的那一半事件。
`,
  ],
  [
    "随机",
    "global",
    `
choose chooseOut | (a, b, …) | 每一时刻随机取其中一个值；用 segment 或 struct 赋予节奏。
chooseWith chooseInWith | (selector, [a, b, …]) | 用 0–1 的模式而非随机来从这些值中挑选。
chooseIn | (a, b, …) | 同 choose，但选中的模式保留自身节奏。
wchoose | ([value, weight], …) | 带权重的 choose，部分值出现的可能更大。
chooseCycles randcat | (a, b, …) | 每个周期随机选出其中一个模式。
wchooseCycles wrandcat | ([pattern, weight], …) | 带权重的 chooseCycles。
randrun | (n) | 以随机顺序给出数字 0 到 n−1，每个周期换一种顺序。
permutation | (n) | 一个周期内 0 到 n−1 的随机排列。
`,
  ],
  [
    "随机",
    "both",
    `
shuffle | (n) | 以随机顺序播放每个周期的 n 个部分，每部分一次。
scramble | (n) | 用随机部分填充周期的 n 个部分，允许重复。
`,
  ],
  [
    "叠加",
    "both",
    `
superimpose | (fn, …) | 播放模式本身，并为每个函数播放一份修改后的副本。
layer | (fn, …) | 只播放修改后的副本，每个函数一份。
off | (time, fn) | 添加一份推后 time（以周期计）并经 fn 修改的副本。
echo | (count, time, feedback) | count 个副本，每个推后 time 并按 feedback 减弱音量。
stut | (count, feedback, time) | 最后两个参数互换的 echo（旧写法）。
echoWith echowith stutWith stutwith | (count, time, (p, i) => …) | count 个副本，每个推后 time，并各自经函数按其序号修改。
jux | (fn) | 左声道播放模式，右声道播放修改后的副本。
juxBy juxby | (width, fn) | 立体声宽度更窄（0–1）的 jux。
apply | (fn) | 对模式应用该函数：x.apply(fn) 即 fn(x)。
id | () | 原样返回模式。
`,
  ],
  [
    "运算",
    "both",
    `
add | (amount) | 加到每个值上；可用于音符名（"c3".add(7)）和单个控制参数（add(note(12))）。
sub | (amount) | 从每个值中减去。
mul | (factor) | 每个值乘以该倍数。
div | (divisor) | 每个值除以该除数。
mod | (n) | 除以 n 的余数，永不为负。
pow | (exponent) | 每个值取该次幂。
band | (n) | 按位与运算。
bor | (n) | 按位或运算。
bxor | (n) | 按位异或运算。
blshift | (n) | 二进制位左移。
brshift | (n) | 二进制位右移。
lt | (n) | 值小于 n 处为 true。
gt | (n) | 值大于 n 处为 true。
lte | (n) | 值不超过 n 处为 true。
gte | (n) | 值不小于 n 处为 true。
eq | (n) | 值等于 n 处为 true。
ne | (n) | 值不等于 n 处为 true。
eqt | (n) | 两个值同为 true 或同为 false 处为 true。
net | (n) | 一个值为 true、另一个为 false 处为 true。
and | (other) | 若第一个值为 false 则取它，否则取第二个。
or | (other) | 若第一个值为 true 则取它，否则取第二个。
set | (values) | 替换值；对于控制参数，以新值为准。
keep | (values) | 保留值；只添加对方独有的控制参数。
func | (fns) | 应用另一个模式中的函数值。
range | (low, high) | 把 0–1 映射到 low–high；用于 sine 等信号。
rangex | (low, high) | 把 0–1 按指数映射到 low–high；适合频率。
range2 | (low, high) | 把 −1–1 映射到 low–high。
toBipolar | () | 把 0–1 映射到 −1–1。
fromBipolar | () | 把 −1–1 映射到 0–1。
floor | () | 每个值向下取整。
ceil | () | 每个值向上取整。
round | () | 每个值四舍五入到最接近的整数。
`,
  ],
  [
    "运算",
    "method",
    `
in | (values) | 用于运算符之后（.add.in(…)）：节奏来自左侧，与默认相同。
out | (values) | 用于运算符之后（.add.out(…)）：节奏来自右侧模式。
mix | (values) | 用于运算符之后（.add.mix(…)）：取两侧重叠处的事件。
squeezeout | (values) | 用于运算符之后：右侧每个事件容纳左侧的一整个周期。
poly | (values) | 用于运算符之后：右侧模式按左侧的步速前进。
`,
  ],
  [
    "和声",
    "both",
    `
scale | ("C4:minor") | 把数字变成音阶中的音符：0 为主音，在七声音阶中 7 高一个八度。
scaleTranspose scaleTrans strans | (steps) | 沿音阶把音符移动 steps 级。
transpose trans | (semitones) | 按半音移动音符，或按音程名移动，如 "3m"。
voicing | () | 把和弦符号变成音符，紧凑排列在锚音（默认 c5）之下。
rootNotes | (octave) | 在该八度播放每个和弦的根音（或斜线后的音）。
arp | ("0 2 1") | 按序号逐个播放每个和弦中的音符。
arpWith | (haps => hap) | 用函数从每个和弦的音符中挑选。
`,
  ],
  [
    "和声",
    "global",
    `
midiToFreq | (midi) | MIDI 音符的频率（Hz）：69 为 440 Hz。
noteToMidi | ("c4") | 音符名对应的 MIDI 编号：c4 为 60。
`,
  ],
  [
    "采样",
    "both",
    `
chop | (n) | 把每个采样切成 n 段，依次播放。
striate | (n) | 把周期播放 n 遍；每遍播放每个采样中更靠后的一段。
slice | (n, "0 3 2") | 把每个采样切成 n 片，按给定节奏播放给定的切片。
splice | (n, "0 3 2") | 同 slice，但每片加速或减速以填满其步。
loopAt loopat | (cycles) | 拉伸采样（并放慢模式），使其持续这么多个周期。
loopAtCps loopatcps | (cycles, cps) | 指定速度（每秒周期数）下的 loopAt。
fit | () | 加速或减速每个采样，使其填满所在事件。
bite | (n, "0 2 1") | 把每个周期切成 n 部分，按给定顺序播放。
scrub | ("0 .25 .5") | 从给定位置播放每个采样，就像用手拨动磁带。
`,
  ],
  [
    "选择模式",
    "both",
    `
pick | ([a, b, …]) | 对每个序号（或名称）事件，在其中播放选中的模式。
pickmod | ([a, b, …]) | 序号在列表中循环绕回的 pick。
pickOut | ([a, b, …]) | 保持所选模式自身事件完整的 pick。
pickmodOut | ([a, b, …]) | 序号循环绕回的 pickOut。
pickRestart | ([a, b, …]) | 同 pick，但每个序号处所选模式都从头开始。
pickmodRestart | ([a, b, …]) | 序号循环绕回的 pickRestart。
pickReset | ([a, b, …]) | 同 pick，但每个序号处所选模式重新开始其当前周期。
pickmodReset | ([a, b, …]) | 序号循环绕回的 pickReset。
inhabit pickSqueeze | ([a, b, …]) | 把所选模式的一整个周期压缩进每个序号事件。
inhabitmod pickmodSqueeze | ([a, b, …]) | 序号循环绕回的 inhabit。
squeeze | ([a, b, …]) | 类似 inhabit：每个序号事件容纳其模式的完整一个周期。
pickF | ("0 1", [fn, fn]) | 对每个序号事件，对模式应用所选的函数。
pickmodF | ("0 1", [fn, fn]) | 序号循环绕回的 pickF。
xfade | (a, amount, b) | 按 amount（0–1）在两个模式间交叉淡化。
reset | ("x ~ x@2") | 在触发模式的每个 true 步处，重新开始模式的当前周期。
restart | ("x ~ x@2") | 在触发模式的每个 true 步处，从第 0 个周期重新开始模式。
`,
  ],
  [
    "歌曲",
    "global",
    `
song | ({ title, bpm, bars, seed, loop, master }, { kick, 0.5: { lead } }) | Walzer：歌曲设置，以及可选的、按强度分组的具名音轨。
setcps setCps | (cyclesPerSecond) | 以每秒周期（小节）数设置速度；0.5 即 120 bpm。
setcpm setCpm | (cyclesPerMinute) | 以每分钟周期（小节）数设置速度：setcpm(120 / 4) 即 120 bpm。
samples | ("github:user/repo", { overwrite }) | 加载采样包：GitHub 仓库、采样映射 URL 或 { name: url } 映射。其音色会替换 Walzer 自带的同名音色；使用 { overwrite: false } 时只添加 Walzer 没有的名称，这是 Dirt-Samples 和鼓机包的默认行为。
soundAlias | (sound, alias) | 给音色起第二个名字。
aliasBank | (bank, alias) | 给鼓机音色库起第二个名字。
all | (p => p.room(0.3)) | 对每条音轨应用该函数。
each | (p => p.gain(0.5)) | 在 all() 的函数之前，对每条音轨应用该函数。
hush | () | 静音其之前写下的所有内容。
register | ("name", (args, p) => p) | 添加自定义函数，可作为方法和全局函数使用。
setMaxPolyphony | (voices) | 限制同时发声的音符数量上限。
setGainCurve | (gain => gain) | 应用于每个事件增益的函数。
`,
  ],
  [
    "音轨",
    "method",
    `
p q | ("name") | 把模式变成以此命名的音轨，如 name: pattern。
play | () | 把模式变成未命名的音轨，如 $: pattern。
during | ("0-8 16-24") | Walzer：只在循环中的这些小节播放该音轨（从 0 起，不含结束小节）；时间线会编辑它。
intensity | (level) | Walzer：当游戏或应用把强度提升到该级别（0–1）时，该音轨加入。
duck | (amount, release) | Walzer：在底鼓下按 amount 压低该音轨，并在 release 秒内恢复。
reverb | (send, { size, lowpass }) | Walzer：混响发送，带房间大小（秒）和尾音低通滤波。
gate | (factor) | Walzer：音符长度相对其步的比例，与 clip 相同。
hush | () | 静音此模式。
fmap withValue | (value => …) | 用函数改变每个值。
log logValues | () | 调试输出；此处忽略。
`,
  ],
];

/**
 * Methods and globals that pasted code may call but that make no sound in Walzer
 * (visuals, MIDI, OSC). They are accepted and do nothing.
 */
export const IGNORED =
  `pianoroll _pianoroll punchcard _punchcard scope _scope tscope _tscope fscope _fscope spiral _spiral pitchwheel _pitchwheel spectrum _spectrum wordfall _wordfall colour color markcss drawLine onTrigger onTriggerTime onPaint draw midi midin osc mqtt serial hydra csound csoundm speak tag withLoc stripContext setContext initHydra loadCsound loadOrc hsl hsla backgroundImage cleanupUi cleanupDraw input gamepad keyDown sysex slider setVoicingRange defaultmidimap midimaps`.split(
    " ",
  );

/**
 * Exports of src/pattern/index.ts that are library plumbing, not called from songs: the
 * classes behind patterns, parsers and tables the evaluator and the score compiler use.
 */
export const INTERNAL = new Set(
  `CONTROLS DECIMAL_TOLERANCE Fraction Hap MiniNotationError Pattern State TimeSpan WALZER_QUALITIES addMethods applyControl applyDuring applyFn canonicalControl checkMini chordNotes chordVoicings combineContexts compressSpan focusSpan zoomSpan controlFunctions controlNames controlValue control curry define eventLength fraction fromDecimal gcdFraction lcmFraction getPatternCps setPatternCps getScale scaleNames scaleDegree inDuring isControlMap isFraction isNoteName isPattern literal literalText mergeControls setControls midiToNoteName miniWith parseChordSymbol parseDuring parseInterval parsePitch pitchName semitonesToInterval transposeNote patternify pureValue randomSignal randAt randsAt randAtTime degradeByWith undegradeByWith reify resetJoin voiceChord voiceChordSymbol voicingDictionaries withFrozenRandom euclidBools`.split(
    " ",
  ),
);

function parse(): FunctionHelp[] {
  const out: FunctionHelp[] = [];
  for (const [section, form, table] of SECTIONS)
    for (const line of table.trim().split("\n")) {
      const [names = "", args = "", ...info] = line.split("|");
      const [name = "", ...aliases] = names.trim().split(" ");
      out.push({
        name,
        aliases,
        args: args.trim(),
        info: info.join("|").trim(),
        section,
        form,
      });
    }
  return out;
}

export const FUNCTIONS: readonly FunctionHelp[] = parse();
