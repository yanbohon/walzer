// Full Throttle：Vibe42 三十秒像素科技发布片的配乐，128 BPM × 16 小节，只播一遍。
// 移植自 yanbohon/movie8 的 audio/music（theme.py 的和声与动机、score.py 的编排）。
// 0–2 深夜前奏 · 2 追城 · 3 车厢 · 4–7 主律动与芯片主旋律（6 进隧道，7 日出）
// 8–9 铺垫 · 10–13 落拍，主旋律高八度 · 14–15 logo：F# 大三和弦与钟琴「声音 logo」。
import { chord, n, note, rand, s, saw, setcpm, song, stack } from "walzerjs";

setcpm(128 / 4);
const comp = { threshold: -14, ratio: 2.6, attack: 0.01, release: 0.16 };
const master = { gain: 1.15, ceiling: -1, compressor: comp };

// 和声：每小节一个和弦，第 13 小节后半换 E，片尾停在 F# 大三和弦（♭VI–♭VII–I）。
const changes = "<F#m!3 E F#m D A E D E A E F#m [D E] F# F#>";
// 隧道：第 6 小节第 2 拍起整曲低通闷住，第 7 小节冲出隧道全开。
const tunnel = "<16000!6 [16000 700@3] 16000!9>";

// 主旋律动机（16 分音符为单位，3-3-2 切分）：第 4–7 小节芯片音色，第 10–13 小节高八度。
const motif = `[c#5@3 c#5@3 e5@2 a5@3 g#5@3 e5@2] [f#5@6 e5@2 b4@8]
  [c#5@3 c#5@3 e5@2 a5@3 b5@3 c#6@2] [b5@6 a5@2 g#5@8]`;
const motifHigh = `[c#6@3 c#6@3 e6@2 a6@3 g#6@3 e6@2] [f#6@6 e6@2 b5@8]
  [c#6@3 c#6@3 e6@2 a6@3 b6@3 c#7@2] [b6@6 a6@2 g#6@8]`;

// 前奏：F#m(add9) 暗色滤波 pad 慢慢打开，第 3 小节换 E(add9) 闷在车厢里。
const intro = note(`<[f#3,c#4,g#4,a4]!3 [e3,b3,f#4,g#4] ~!12>`)
  .s("sawtooth").unison(3).detune(0.12).spread(0.6).adsr(".9:.3:1:.35")
  .lpf("<420 700 1300 900>").lpq(2).gain(0.34).room(0.4)
  .during("0-4");

// 钟表般的 16 分轻打，最后一拍渐弱让出底鼓。
const tick = s("hh*16").hpf(7000).speed(1.6).clip(0.3)
  .velocity("<[1 .5 .7 .5]*4 [[1 .5 .7 .5]*3 .7 .5 .35 .2]>").gain(0.32)
  .pan(0.62).during("0-2");

// sub 心跳：第 0 小节半小节一次，第 1 小节每拍一次，越来越紧。
const heart = note("<[f#1 f#1 ~@6]*2 [f#1 f#1 ~@2]*4>").s("sine")
  .penv(7).pdecay(0.05).adsr(".003:.22:0:.1")
  .shape(0.2).gain(0.9).during("0-2");

// 底鼓：第 2 小节四踩，车厢里抽掉，主律动四踩，第 8 小节半速，第 9 小节让给军鼓滚奏。
const kicks = "<~!2 x*4 ~ x*4!4 [x ~ x ~] ~ x*4!4 [x ~ ~ ~] ~>";
const kick = stack(
  s("bd").struct(kicks).shape(0.3).gain(0.95),
  note("f#1").struct(kicks).s("sine").penv(30).pdecay(0.04)
    .adsr(".001:.2:0:.05").shape(0.25).gain(0.7),
).lpf(tunnel);

// 拍手：主律动 2、4 拍；第 12 小节只留第 4 拍，第 13 小节回到 2、4 拍。
const clap = stack(
  s(`<~!4 [~ cp ~ cp]!4 ~!2 [~ cp ~ cp]!2 [~ ~ ~ cp] [~ cp ~ cp] ~!2>`)
    .gain(0.62),
  s(`<~!4 [~ sd ~ sd]!4 ~!2 [~ sd ~ sd]!2 [~ ~ ~ sd] [~ sd ~ sd] ~!2>`)
    .hpf(400).gain(0.3),
).room(0.25).lpf(tunnel);

// 镲片：闭镲 16 分、反拍开镲。
const hats = stack(
  s("hh*16").velocity("[1 .45 .7 .5]*4").hpf(5000).gain(0.5)
    .pan(rand.range(0.4, 0.62)),
  s("[~ oh]*4").cut(1).hpf(3000).gain(0.4),
).lpf(tunnel).during("2-3 4-9 10-14");

// 军鼓滚奏：车厢里 8 分 → 16 分 → 32 分；铺垫段再滚一遍，落拍前留半拍空白；最后吸进 logo。
const roll = s(`<~!3 [~ ~ sd*2 [sd*4 sd*8]] ~!4 sd*8 [sd*8 [sd*12@3 ~]]
  ~!3 [~ ~ sd*4 sd*8] ~!2>`).velocity(saw.range(0.35, 1)).hpf(180)
  .gain(0.55).room(0.3);

// 吊镲：追城、第一个大重拍、隧道、日出、两记齐奏砸字、落拍、太空段、logo。
const crash = s("<~!2 cr ~ cr ~ cr cr ~ [~ ~ cr cr] cr ~ cr cr cr ~>")
  .hpf(300).gain(0.55).room(0.35);

// 大重拍与落拍、logo 的 sub drop：从和弦根音往下潜一个八度。
const drop = note("<~!4 f#2 ~!5 a2 ~!3 f#2 ~>").s("sine").penv(-12)
  .pdecay(1.2).adsr(".004:2.2:0:.4").shape(0.3).gain(0.75);

// 噪声铺垫：车厢里吸进第一个重拍，第 8–9 小节两小节上升，第 13 小节吸进 logo。
const riser = stack(
  s("<~!3 [~@3 white] ~!4 white [white@7 ~] ~!3 [~@2 white@2] ~!2>")
    .attack("<0!3 .45 0!4 1.8 1.6 0!3 .9 0!2>").sustain(1).release(0.02).hpf(2500)
    .gain(0.16),
  note("<~!8 e3 [e4@7 ~] ~!6>").s("sawtooth").penv(12).pattack(1.8)
    .adsr("1.2:0:1:.02").lpf(3000).gain(0.12),
).lpf(tunnel);

// 低音：sub 在反拍 8 分，三角波 8 分八度跳；第 9 小节三角波 16 分，落拍前收住。
const sub = note(`<~!2 [~ f#1]*4 [~ e1]*4 [~ f#1]*4 [~ d1]*4 [~ a1]*4
  [~ e1]*4 [~ d1]*4 ~ [~ a1]*4 [~ e1]*4 [~ f#1]*4 [[~ d1]*2 [~ e1]*2] ~!2>`)
  .s("sine").adsr(".004:.1:.8:.03").clip(0.92).shape(0.15).gain(0.75)
  .lpf(tunnel).duck(0.35, 0.12);
const tri = note(`<~!2 [f#2 f#3]*4 [e2 e3]*4 [f#2 f#3]*4 [d2 d3]*4
  [a2 a3]*4 [e2 e3]*4 [d2 d3]*4 [[e2 e3]*4 ~] [a2 a3]*4 [e2 e3]*4
  [f#2 f#3]*4 [[d2 d3]*2 [e2 e3]*2] ~!2>`).s("triangle").crush(4)
  .adsr(".002:.12:.4:.03").clip(0.8).gain(0.4)
  .lpf("<16000!3 600 16000!2 [16000 700@3] 16000!9>").duck(0.3, 0.12);

// 琶音：16 分脉冲波，追城和铺垫在低处往上爬，主律动和落拍在高处闪烁。
const arpLow = n(`<~!2 [0 1 2 3 4 5 4 3]*2!2 ~!4 [0 1 2 3 4 5 6 7]*2
  [[0 1 2 3 4 5 6 7] ~] ~!6>`).chord(changes).dict("triads").mode("root")
  .anchor("f#4").voicing().s("pulse").pw(0.75).adsr(".002:.085:0:.02")
  .gain(0.3).pan(rand.range(0.32, 0.68))
  .lpf("<16000!3 1200 16000!12>");
const arpHigh = n(`<~!4 [0 1 2 3 4 5 4 3]*2!4 ~!2 [0 1 2 3 4 5 4 3]*2!4
  ~!2>`).chord(changes).dict("triads").mode("root").anchor("f#5")
  .voicing().s("pulse").pw(0.75).adsr(".002:.07:0:.02").gain(0.2)
  .pan(rand.range(0.25, 0.75)).lpf(tunnel).delay(0.18).delaysync(3 / 16)
  .delayfb(0.3);

// 和弦：主律动的柔和 pad，日出的 E 大三和弦，铺垫的 supersaw 渐开，太空段的宽 pad。
const pad = chord(changes).voicing().s("sawtooth").unison(3).detune(0.1)
  .spread(0.7).adsr(".02:.3:.8:.2").lpf(tunnel).lpq(1).gain(0.2)
  .room(0.35).during("4-7");
const sunrise = note("<~!7 [e3,b3,e4,g#4,b4] ~!8>").s("supersaw").unison(7)
  .detune(0.2).spread(0.9).adsr(".004:.9:.55:.3").lpf(6000).gain(0.3)
  .room(0.5);
const build = note("<~!8 [d3,a3,d4,f#4] [[e3,b3,e4,g#4]@7 ~] ~!6>")
  .s("supersaw").unison(7).detune(0.18).spread(0.9).adsr(".08:2:.9:.05")
  .lpf("<600!9 2400 600!6>").lpenv(2.5).lpattack(1.8).gain(0.26);
const space = chord(changes).voicing().s("supersaw").unison(7).detune(0.25)
  .spread(1).adsr(".25:.5:.85:.15").lpf(2600).chorus(0.3).gain(0.22)
  .room(0.6).during("12-14");

// 砸字齐奏（第 9 小节第 3、4 拍）和落拍按动机节奏砸的 supersaw 和弦。
const stabs = chord(changes).voicing().struct(`<~!9 [~ ~ x x]
  [x@3 x@3 x@2 x@3 x@3 x@2] [x@6 x@2 x@8] ~!4>`).s("supersaw").unison(7)
  .detune(0.2).spread(0.9).adsr(".003:.18:.62:.12").clip(0.86).lpf(5000)
  .gain(0.32).room(0.3);

// 主旋律：第一次是 25% 脉冲波芯片音色，第二次高八度换 supersaw，叠一层脉冲波。
const chip = note(`<~!4 ${motif} ~!8>`).s("pulse").pw(0.5)
  .adsr(".004:.1:.75:.08").vib("6:0.08").lpf(tunnel).gain(0.36)
  .delay(0.2).delaysync(3 / 16).delayfb(0.3).room(0.25);
const lead = stack(
  note(`<~!10 ${motifHigh} ~!2>`).s("supersaw").unison(5).detune(0.15)
    .spread(0.6).adsr(".005:.2:.8:.15").lpf(7000).gain(0.3),
  note(`<~!10 ${motifHigh} ~!2>`).s("pulse").pw(0.5).adsr(".004:.1:.7:.1")
    .gain(0.14),
).delay(0.22).delaysync(3 / 16).delayfb(0.35).room(0.35);

// 钟琴：日出的上行闪光、全城亮起的琶音瀑布，片尾「声音 logo」A#5 A#5 C#6 → F#6。
const bells = note(`<~!7 [e6 g#6 b6 e7 ~@12] ~!3
  [[e6 g#6 b6 e7 g#6 b6 e7 g#7 b6 e7 g#7 b7]@3 ~] ~!2
  [~@8 a#5@3 a#5@3 c#6@2] f#6>`).s("bell").gain(0.42).pan(0.58)
  .delay(0.25).delaysync(3 / 16).delayfb(0.35).room(0.55);

// logo：F# 大三和弦的延音和弦，落在主和弦上自然衰减。
const logo = note("<~!14 [f#2,f#3,c#4,f#4,a#4,c#5] ~>").s("supersaw")
  .unison(7).detune(0.2).spread(1).adsr(".004:1.2:.6:2.5").clip(2)
  .lpf(5200).gain(0.32).room(0.6);

export default song({ title: "Full Throttle", bars: 16, seed: 42, loop: false,
  tail: 4, master }, {
  intro,
  tick,
  heart,
  kick,
  clap,
  hats,
  roll,
  crash,
  drop,
  riser,
  sub,
  tri,
  arpLow,
  arpHigh,
  pad,
  sunrise,
  build,
  space,
  stabs,
  chip,
  lead,
  bells,
  logo,
});
