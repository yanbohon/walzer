// One-line help for every control (sound parameter) of src/pattern/controls.ts, keyed by
// canonical name; aliases come from the library's own control table. Rows are
// `name | value | what it does`. Written for Walzer's control set;
// tests/help.test.ts checks that every control has a row.

export interface ControlHelp {
  name: string;
  /** The value it takes: a unit, a range or an example. */
  value: string;
  info: string;
  section: string;
}

const SECTIONS: [string, string][] = [
  [
    "声源",
    `
s | "bd sd" | 音色：合成器（sawtooth、supersaw）、采样组（bd、gm_piano）或Walzer预设；"bd:3"还会选中第3个采样。
n | "0 2 4" | 选择采样组中的第几个采样（bd:n）；在.scale()之后表示音阶级数，配合.chord()时按编号选取和弦音。
bank | "name" | 给音色加上音色库前缀：s("bd").bank("name")会播放你加载的采样映射中的name_bd。鼓机音色包为可选音色包：samples('github:geikha/tidal-drum-machines')（未公布许可证；请勿用于发布）。
note | "c4 e4" 或 60 | 音高，用音名（c4为中央C）或MIDI编号表示。
freq | Hz | 以赫兹表示的音高；优先于note。
octave | number | 仅为让粘贴的代码能运行而接受；Walzer的音符不使用它。
midinote | MIDI | 绝对MIDI音符。
up | semitones | 以半音计的音符偏移的旧名称。
unison | voices | supersaw叠加的声部数（默认5）。
detune | semitones | supersaw叠加声部在音高上的展开程度。
spread | 0–1 | 叠加声部的立体声宽度：0为单声道，1为完全分开。
pw | 0–1 | 脉冲波的脉宽：0为方波，越大越窄。
pwrate | Hz | 脉宽摆动的速度。
pwsweep | 0–1 | 脉宽摆动的深度。
noise | 0–1 | 向合成器的振荡器中混入噪声。
density | ≥ 0 | crackle合成器发出咔嗒声的频度。
partials | [1, 0.5, 0.25] | 各谐波的电平，基频在前；用于构建user波形。
phases | [0, 0.25] | 各谐波的起始相位。
byteBeatExpression | "t*(t>>8)" | bytebeat合成器播放的公式。
byteBeatStartTime | seconds | bytebeat计数器的起点。
source | 函数 | 自定义Web Audio节点；Walzer不支持。
`,
  ],
  [
    "ZzFX合成器",
    `
zrand | 0–1 | ZzFX：音色的随机变化。
curve | 1–3 | ZzFX：振荡器的形状。
slide | ± | 音高向上或向下滑动（ZzFX；也是SuperDirt合成器参数）。
deltaSlide | ± | ZzFX：滑音本身的变化量。
zmod | ≥ 0 | ZzFX：调频速度。
zcrush | 0–1 | ZzFX：比特压缩。
zdelay | ≥ 0 | ZzFX：内置的小型延迟。
pitchJump | ± | ZzFX：在pitchJumpTime之后的音高跳变。
pitchJumpTime | seconds | ZzFX：音高跳变发生的时间。
lfo | ≥ 0 | ZzFX：以此速率重复滑音和音高跳变（也是SuperDirt合成器参数）。
znoise | ≥ 0 | ZzFX：噪声量。
zzfx | [ … ] | 以一个列表给出所有ZzFX参数。
`,
  ],
  [
    "波表",
    `
wt | 0–1 | 播放wt_波表的哪一帧。
wtphaserand | 0–1 | 波表起始相位的随机程度。
warp | 0–1 | 波表波形的扭曲程度。
warpmode | "fold" | 扭曲算法（asym、bendp、sync、fold、pwm等）。
wtenv | 0–1 | 波表位置包络的深度。
warpenv | 0–1 | 扭曲包络的深度。
wtattack | seconds | 波表位置包络的起音。
wtdecay | seconds | 波表位置包络的衰减。
wtsustain | 0–1 | 波表位置包络的延音。
wtrelease | seconds | 波表位置包络的释音。
warpattack | seconds | 扭曲包络的起音。
warpdecay | seconds | 扭曲包络的衰减。
warpsustain | 0–1 | 扭曲包络的延音。
warprelease | seconds | 扭曲包络的释音。
wtrate | Hz | 波表位置LFO的速度。
wtsync | cycles | 波表位置LFO的循环长度，以周期计。
wtdepth | 0–1 | 波表位置LFO的深度。
wtshape | 索引 | 波表位置LFO的波形。
wtskew | 0–1 | 波表位置LFO的偏斜。
wtdc | offset | 波表位置LFO的偏移。
warprate | Hz | 扭曲LFO的速度。
warpsync | cycles | 扭曲LFO的循环长度，以周期计。
warpdepth | 0–1 | 扭曲LFO的深度。
warpshape | 索引 | 扭曲LFO的波形。
warpskew | 0–1 | 扭曲LFO的偏斜。
warpdc | offset | 扭曲LFO的偏移。
`,
  ],
  [
    "电平与包络",
    `
gain | 0–1.5 | 每个音符的电平（默认0.8），作用于滤波器之前；时间线滑块编辑的就是它。
velocity | 0–1 | 与gain相乘；表示音符演奏的力度。
postgain | ≥ 0 | 音符经过所有效果后的电平；时间线用它实现模式化的增益。
amp | ≥ 0 | 线性电平（默认0.4）。
attack | seconds | 音符达到满电平所需的时间。
decay | seconds | 从满电平降到延音电平的时间。
sustain | 0–1 | 音符结束前保持的电平。
release | seconds | 音符结束后淡出的时间。
hold | seconds | 起音与释音之间保持的时间。
compressor | dB | 作用于每个音符的压缩器，从此阈值开始压缩（−100–0）。
compressorRatio | 1–20 | 压缩器对超出阈值部分的压缩强度。
compressorKnee | dB | 压缩器介入的柔和程度。
compressorAttack | seconds | 压缩器的反应速度。
compressorRelease | seconds | 压缩器的释放速度。
transient | "-1:1" | 起音与延音的强调程度，各为−1–1。
overgain | | 为兼容粘贴的代码而接受；无效果。
overshape | | 为兼容粘贴的代码而接受；无效果。
busgain | ≥ 0 | 发送到音频总线的电平。
bus | number | 将音符发送到指定编号的总线。
`,
  ],
  [
    "音高",
    `
speed | ratio | 采样播放速度：2为高八度且快一倍，−1为倒放。
unit | "r" "c" "s" | speed的解读方式：速率、以周期计（speed 1正好填满一个周期）或以秒计。
accelerate | ± | 音符播放时音高向上或向下滑动。
penv | semitones | 音高包络的深度；负值向下扫。
pattack | seconds | 音高包络的起音。
pdecay | seconds | 音高包络的衰减。
psustain | 0–1 | 音高包络的延音电平。
prelease | seconds | 音高包络的释音。
pcurve | 0 或 1 | 音高包络曲线：0为线性，1为指数（更有冲击力，适合底鼓）。
panchor | 0–1 | 音高包络围绕音符的位置。
vib | Hz | 颤音速度。
vibmod | semitones | 颤音深度，在音符上下摆动（默认0.5）。
stretch | ≥ −4 | 改变音高而不改变速度。
ctranspose | semitones | SuperDirt音符模型：半音移调；忽略。
mtranspose | steps | SuperDirt音符模型：调式移调；忽略。
harmonic | number | SuperDirt音符模型：谐波编号；忽略。
stepsPerOctave | number | SuperDirt音符模型：每八度的级数；忽略。
octaveR | number | SuperDirt音符模型：八度比率；忽略。
degree | number | SuperDirt音符模型：音阶级数；忽略。
semitone | semitones | SuperDirt合成器参数（supersaw第二声部的音程）。
`,
  ],
  [
    "滤波器",
    `
cutoff | Hz | 低通滤波器：去除高于此频率的高频。
resonance | 0–50 | 低通共振：截止频率处的峰值，单位dB。
hcutoff | Hz | 高通滤波器：去除低于此频率的低频。
hresonance | 0–50 | 高通共振，截止频率处的dB值。
bandf | Hz | 带通滤波器：保留此频率附近的频率。
bandq | ≥ 0 | 带通宽度：越大越窄。
ftype | "12db" "ladder" "24db" | 低通滤波器的类型。
drive | ≥ 0 | ladder滤波器内部的过载。
fanchor | 0–1 | 滤波器包络的扫动方向：0为从截止频率向上，1为向下扫到截止频率。
lpenv | octaves | 低通包络的深度，以高于截止频率的八度数计。
lpattack | seconds | 低通包络的起音。
lpdecay | seconds | 低通包络的衰减。
lpsustain | 0–1 | 低通包络的延音。
lprelease | seconds | 低通包络的释音。
hpenv | octaves | 高通包络的深度。
hpattack | seconds | 高通包络的起音。
hpdecay | seconds | 高通包络的衰减。
hpsustain | 0–1 | 高通包络的延音。
hprelease | seconds | 高通包络的释音。
bpenv | octaves | 带通包络的深度。
bpattack | seconds | 带通包络的起音。
bpdecay | seconds | 带通包络的衰减。
bpsustain | 0–1 | 带通包络的延音。
bprelease | seconds | 带通包络的释音。
lprate | Hz | 低通LFO的速度。
lpsync | cycles | 低通LFO的循环长度，以周期计。
lpdepth | depth | 低通LFO的深度。
lpdepthfrequency | Hz | 以赫兹计的低通LFO深度。
lpshape | 索引 | 低通LFO的波形。
lpskew | 0–1 | 低通LFO的偏斜。
lpdc | offset | 低通LFO的偏移。
hprate | Hz | 高通LFO的速度。
hpsync | cycles | 高通LFO的循环长度，以周期计。
hpdepth | depth | 高通LFO的深度。
hpdepthfrequency | Hz | 以赫兹计的高通LFO深度。
hpshape | 索引 | 高通LFO的波形。
hpskew | 0–1 | 高通LFO的偏斜。
hpdc | offset | 高通LFO的偏移。
bprate | Hz | 带通LFO的速度。
bpsync | cycles | 带通LFO的循环长度，以周期计。
bpdepth | depth | 带通LFO的深度。
bpdepthfrequency | Hz | 以赫兹计的带通LFO深度。
bpshape | 索引 | 带通LFO的波形。
bpskew | 0–1 | 带通LFO的偏斜。
bpdc | offset | 带通LFO的偏移。
vowel | "a e i o u" | 共振峰滤波器，让声音发出元音。
djf | 0–1 | DJ滤波器：低于0.5为逐渐关闭的低通，高于0.5为逐渐打开的高通。
lbrick | 0–1 | SuperDirt频谱砖墙低通。
hbrick | 0–1 | SuperDirt频谱砖墙高通。
`,
  ],
  [
    "失真",
    `
crush | 位数 1–16 | 比特压缩器：位数越少越刺耳。
coarse | ≥ 1 | 伪降采样：每n个采样点只保留一个。
shape | 0–1 | 波形整形：把较弱的部分推向满电平。
distort | 0–10 | 波形整形失真。
distortvol | ≥ 0 | distort之后的电平。
distorttype | "soft" | 失真曲线：scurve、soft、hard、cubic、diode、asym、fold、sinefold、chebyshev。
triode | ≥ 0 | SuperDirt：类电子管失真。
krush | 0–1 | SuperDirt：带自身滤波器的颗粒感失真。
kcutoff | Hz | krush滤波器的截止频率。
squiz | ≥ 1 | SuperDirt：通过挤压波形片段提高音高；可试2、4、8。
waveloss | 0–100 | SuperDirt：丢弃此百分比的波形片段。
mode | "below" | 和弦排列模式：below、above、duck或root。
octer | 0–1 | SuperDirt八度效果器：叠加高八度。
octersub | 0–1 | SuperDirt八度效果器：叠加低八度。
octersubsub | 0–1 | SuperDirt八度效果器：叠加低两个八度。
`,
  ],
  [
    "调制",
    `
phaserrate | Hz | 移相器速度；设置后即开启移相器。
phaserdepth | 0–1 | 移相器对声音的染色强度。
phasercenter | Hz | 移相器扫频的中心频率。
phasersweep | Hz | 移相器扫频的宽度。
tremolo | Hz | 震音速度：电平随之摆动。
tremolosync | cycles | 以周期计的震音速度。
tremolodepth | 0–1 | 震音深度。
tremoloskew | 0–1 | 使震音波形弯曲。
tremolophase | cycles | 震音的相位。
tremoloshape | "sine" | 震音波形：tri、square、sine、saw、ramp。
ring | 0–1 | 环形调制量。
ringf | Hz | 环形调制器的频率。
ringdf | Hz | 环形调制器频率在音符内的滑动。
fshift | factor | 移频器：将每个分音移动fshift × fshiftnote Hz。
fshiftnote | Hz | 移频器的步长。
fshiftphase | radians | 移频器的相位。
chorus | 0–1 | 合唱效果的混合量。
leslie | 0–1 | 旋转扬声器效果。
lrate | Hz | 旋转扬声器速度：约6.7为快，0.7为慢。
lsize | meters | 旋转扬声器箱体尺寸。
comb | 0–1 | SuperDirt频谱梳状滤波器。
smear | 0–1 | SuperDirt频谱涂抹。
scram | 0–1 | SuperDirt频谱打乱。
binshift | 0–1 | SuperDirt频谱频段移位。
real | −1–1 | SuperDirt频谱映射，实部。
imag | −1–1 | SuperDirt频谱映射，虚部。
enhance | 0–1 | SuperDirt频谱增强器。
freeze | 0 或 1 | SuperDirt：冻结频谱。
xsdelay | 0–1 | SuperDirt频谱延迟。
tsdelay | 0–1 | SuperDirt频谱延迟。
`,
  ],
  [
    "FM",
    `
fmi | ≥ 0 | 调频量：越大越明亮、越有金属感。
fmh | ratio | 调制器的频率比；整数比听起来更和谐。
fmattack | seconds | FM包络的起音。
fmdecay | seconds | FM包络的衰减。
fmsustain | 0–1 | FM包络的延音。
fmrelease | seconds | FM包络的释音。
fmenv | "lin" "exp" | FM包络的形状。
fmwave | "sine" | 调制器的波形。
fmvelocity | | 为兼容粘贴的代码而接受；无已记录的效果。
`,
  ],
  [
    "采样",
    `
begin | 0–1 | 从采样中途开始播放。
end | 0–1 | 在采样结尾之前停止。
loop | 0 或 1 | 在音符持续期间循环播放采样。
loopBegin | 0–1 | 循环的起点。
loopEnd | 0–1 | 循环的终点。
cut | 组号 | 同组中的新声音会切断正在发声的声音（如闭镲切断开镲）。
clip | factor | 音符长度相对于其步的比例；也会截断比这更长的采样。
duration | cycles | 以周期为单位设置音符长度。
`,
  ],
  [
    "延迟与混响",
    `
orbit | number | 音符加入哪条效果总线；同一orbit上的音轨共享延迟和混响。
dry | 0–1 | orbit中干声的电平。
delay | 0–1 | 发送到orbit回声的量；".5:.25:.8"还可同时设置时间和反馈。
delaytime | seconds | 回声之间的间隔时间。
delayfeedback | 0–1 | 每次回声返回的比例。
delaysync | cycles | 以周期计的回声间隔。
lock | 0 或 1 | 设为1时，delaytime以周期计。
room | 0–1 | 发送到orbit混响的量；".5:4"还可同时设置大小。
roomsize | 0–10 | 混响长度，大约以秒计。
roomfade | seconds | 混响尾音渐入的缓慢程度。
roomlp | Hz | 混响尾音起始处的低通。
roomdim | Hz | 混响尾音逐渐趋向的低通。
roompredelay | seconds | 混响开始前的延迟。
roomseed | number | 生成混响的随机种子。
roomtype | "generated" | 混响类型：generated（衰减的噪声）或algorithmic。
ir | "name:2" | 用作混响脉冲响应的采样。
irbegin | 0–1 | 从脉冲采样的何处开始。
irspeed | ratio | 脉冲采样的播放速率。
duckorbit | orbit编号 | 每当此音符开始时压低指定的orbit（侧链）。Walzer的.duck(amount, release)会随底鼓压低音量。
duckdepth | 0–1 | 被压低的orbit下降的幅度。
duckattack | seconds | 被压低的orbit恢复的速度。
duckonset | seconds | 被压低的orbit下降的速度。
`,
  ],
  [
    "立体声",
    `
pan | 0–1 | 立体声位置：0为左，0.5为中，1为右。
panspan | | SuperDirt多声道声像；忽略。
pansplay | | SuperDirt多声道声像；忽略。
panwidth | | SuperDirt多声道声像；忽略。
panorient | | SuperDirt多声道声像；忽略。
channel | | 输出声道；忽略（Walzer以立体声播放）。
channels | | 输出声道；忽略（Walzer以立体声播放）。
`,
  ],
  [
    "速度与定时",
    `
cps | 周期/秒 | 以控制参数形式设置的速度。
nudge | seconds | 移动音符的起始时间。
`,
  ],
  [
    "和弦",
    `
chord | "<Am7 D7 G^7>" | 和弦符号；.voicing()将其转为音符，或用n()按编号选取音符。
dictionary | "ireal" | 和弦排列风格：ireal（开放排列，四声部）、ireal-ext（五声部）、lefthand（无根音）、triads、guidetones、legacy（密集排列）。
anchor | "c5" | 和弦排列所靠近的音符（默认c5）；用模式指定时它会成为顶部旋律线。
offset | steps | 在该风格的和弦排列中向上移动这么多个位置。
octaves | number | 和弦排列的范围，以八度计。
`,
  ],
  [
    "忽略（MIDI与可视化）",
    `
midichan | | MIDI输出；忽略。
midicmd | | MIDI输出；忽略。
midiport | | MIDI输出；忽略。
midimap | | MIDI输出；忽略。
midibend | | MIDI输出；忽略。
miditouch | | MIDI输出；忽略。
ccn | | MIDI控制器编号；忽略。
ccv | | MIDI控制器值；忽略。
ctlNum | | MIDI控制器；忽略。
nrpnn | | MIDI NRPN；忽略。
nrpv | | MIDI NRPN值；忽略。
progNum | | MIDI音色切换；忽略。
polyTouch | | MIDI触后；忽略。
sysexid | | MIDI sysex；忽略。
sysexdata | | MIDI sysex；忽略。
songPtr | | MIDI歌曲位置；忽略。
expression | | MIDI表情控制；忽略。
sustainpedal | | MIDI延音踏板；忽略。
color | | 事件的显示颜色；忽略。
label | | 用于可视化的标签；忽略。
activeLabel | | 用于可视化的标签；忽略。
analyze | | 可视化分析器；忽略。
fft | | 可视化分析器；忽略。
uid | | 元数据；忽略。
val | | 元数据；忽略。
frameRate | | 可视化；忽略。
frames | | 可视化；忽略。
hours | | 时钟输入；忽略。
minutes | | 时钟输入；忽略。
seconds | | 时钟输入；忽略。
`,
  ],
  [
    "Walzer",
    `
gate | factor | Walzer：音符长度相对于其步的比例，与clip相同。
fadeTime | seconds | Walzer：淡出时间。
fadeInTime | seconds | Walzer：淡入时间。
rate | ratio | SuperDirt合成器参数（supersaw等合成器的LFO速率）。
voice | 0–1 | SuperDirt合成器参数（supersaw的失谐、superchip的声部）。
intensity | 0–1 | Walzer：强度达到此值时该音轨加入。
`,
  ],
  [
    "一次设置多个控制参数",
    `
adsr | ".01:.2:.5:.3" | 用一个值同时设置起音、衰减、延音和释音。
ad | ".01:.2" | 设置起音和衰减。
ar | ".01:.3" | 设置起音和释音。
ds | ".2:.5" | 设置衰减和延音。
soft | "amount:level" | 使用soft曲线的distort。
hard | "amount:level" | 使用hard曲线的distort。
cubic | "amount:level" | 使用cubic曲线的distort。
diode | "amount:level" | 使用diode曲线的distort。
asym | "amount:level" | 使用非对称曲线的distort。
fold | "amount:level" | 使用波形折叠曲线的distort。
sinefold | "amount:level" | 使用正弦折叠曲线的distort。
chebyshev | "amount:level" | 使用Chebyshev曲线的distort。
`,
  ],
];

function parse(): ControlHelp[] {
  const out: ControlHelp[] = [];
  for (const [section, table] of SECTIONS)
    for (const line of table.trim().split("\n")) {
      const [name = "", value = "", ...info] = line.split("|");
      out.push({
        name: name.trim(),
        value: value.trim(),
        info: info.join("|").trim(),
        section,
      });
    }
  return out;
}

export const CONTROL_HELP: readonly ControlHelp[] = parse();
