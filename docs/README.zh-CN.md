<p align="center"><img src="../web/assets/mark.svg" width="88" alt=""></p>

<h1 align="center">观微 · Undersay</h1>

<p align="center"><b>实时听懂没说出口的那部分情绪。</b><br>
表情、动作、语气和说的话一起看，全部在你自己的 Mac 上运行。</p>

<p align="center">
  <a href="../README.md"><img src="https://img.shields.io/badge/English-14171a?style=flat-square" alt="English"></a>
  <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-ff6a4d?style=flat-square" alt="简体中文"></a>
  <a href="README.ja.md"><img src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-14171a?style=flat-square" alt="日本語"></a>
  <a href="README.ko.md"><img src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-14171a?style=flat-square" alt="한국어"></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-14171a?style=flat-square" alt="Español"></a>
</p>

<p align="center">
  <a href="https://github.com/UniCAE/StreamingEmotion/stargazers"><img src="https://img.shields.io/github/stars/UniCAE/StreamingEmotion?style=flat-square&color=ff6a4d" alt="Stars"></a>
  <a href="https://github.com/UniCAE/StreamingEmotion/actions/workflows/tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/UniCAE/StreamingEmotion/tests.yml?style=flat-square&label=tests" alt="Tests"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-2f64bd?style=flat-square" alt="License"></a>
  <a href="#start"><img src="https://img.shields.io/badge/platform-macOS%20%C2%B7%20Apple%20Silicon-14171a?style=flat-square&logo=apple" alt="Platform"></a>
  <a href="#start"><img src="https://img.shields.io/badge/python-3.12%2B-3776ab?style=flat-square&logo=python&logoColor=white" alt="Python"></a>
  <a href="../CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-17803d?style=flat-square" alt="PRs welcome"></a>
</p>

<p align="center">
  <a href="#demo">示例</a> ·
  <a href="#start">快速开始</a> ·
  <a href="#how">工作原理</a> ·
  <a href="#numbers">实测数据</a> ·
  <a href="#cloud">云端模型</a> ·
  <a href="../CONTRIBUTING.md">参与贡献</a>
</p>

<p align="center"><img src="images/demo.zh-CN.webp" width="100%" alt="观微正在分析一段电影。右侧整块颜色显示当前情绪，下方四张卡片是表情、动作、语气和对话。"></p>
<p align="center"><sub>真实录屏，原速播放。片段选自《谜中谜》（1963）。</sub></p>

“你可真是帮了大忙了”，可以是感谢，也可以是抱怨。字一样，差别在前面发生了什么、怎么说的、说的时候是什么表情。观微把这些放在一起看，告诉你**流露了哪种情绪、为什么、是从哪里看出来的**。

## 特点

- 🎭 **四路信号，一个结论。** 表情、动作、语气、语言先分别判断，再合在一起。每个情绪词都标出依据来自哪一路。
- 🗣️ **听得出话里有话。** 反话、委婉的拒绝、藏起来的失望，都根据前后对话来判断，没有关键词表。
- 🤫 **不说话也能看。** 嘴角往下、叹一口气、摇摇头、摆摆手指，就够了。
- ⚡ **实时。** 在 M4 Max 上，每帧画面约 13 毫秒，每句话约三分之一秒。
- 🔒 **默认全部在本机。** 画面、声音、文字都不离开电脑，不用注册，也不用 API Key。
- 🔍 **拿不准会直说。** 判断明确时整块上色，线索弱时颜色变浅，并写上“可能”。
- 🌈 **不限于固定几类。** 可以同时给出几个贴切的词，并标在情绪轮上，看愉快程度和激动程度。
- 🌏 **中文和英文。** 语音和界面都支持。

<a id="demo"></a>

## 看看效果

| | |
|:-:|:-:|
| <img src="images/hurt.webp" alt="你们都欺负我"><br><sub>你们都欺负我</sub> | <img src="images/lonely.webp" alt="每晚一个人走回去"><br><sub>每晚一个人走回去</sub> |
| <img src="images/afraid.webp" alt="我害怕，但先开个玩笑"><br><sub>我害怕，但先开个玩笑</sub> | <img src="images/heartbroken.webp" alt="你伤了我的心"><br><sub>你伤了我的心</sub> |

仓库自带十段示例，从一眼就能看出来的，到要仔细听的。在首页点一段就能看，也可以拖入自己的视频，或者打开摄像头。

| 片段 | 看点 | 时长 | 来源 |
|:--|:--|--:|:--|
| [你伤了我的心](../web/demos/heart.mp4) | 脸、声音和话都在用力 | 13.5 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [求您别把她带走](../web/demos/beg.mp4) | 一句比一句急，从讲道理到恳求 | 41 s | [《断肠记》1941](https://commons.wikimedia.org/wiki/File:Penny_Serenade_(1941)_by_George_Stevens.webm) · 美国公有领域 |
| [你们都欺负我](../web/demos/bullied.mp4) | 从慌乱到委屈，再到顶回去 | 37.5 s | [《谜中谜》1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 美国公有领域 |
| [承认你怕我的手](../web/demos/robot.mp4) | 嘴上说没事，后来改了口 | 24 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [想挨一拳吗](../web/demos/punch.mp4) | 话是狠话，两个人各怕各的 | 33.5 s | [《谜中谜》1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 美国公有领域 |
| [你也骗了我](../web/demos/lied.mp4) | 电话两头，一个在解释，一个已经不信了 | 37 s | [《谜中谜》1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 美国公有领域 |
| [答应我别说谎](../web/demos/tears.mp4) | 眼泪还没干，话已经很轻 | 28 s | [《谜中谜》1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 美国公有领域 |
| [每晚一个人走回去](../web/demos/alone.mp4) | 停顿和呼吸比话多 | 31.5 s | [GOLDFISH 2016, Christina Xing](https://commons.wikimedia.org/wiki/File:GOLDFISH_(2016)_-_Short_Film.webm) · CC BY 4.0 |
| [你真好，好得讨厌](../web/demos/loathsome.mp4) | 夸人的话，听着像在骂 | 42 s | [《女友礼拜五》1940](https://commons.wikimedia.org/wiki/File:His_Girl_Friday.webm) · 美国公有领域 |
| [我害怕，但先开个玩笑](../web/demos/joke.mp4) | 她说完害怕，马上换成玩笑 | 33.5 s | [《谜中谜》1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 美国公有领域 |

<a id="start"></a>

## 快速开始

需要一台 Apple 芯片的 Mac、Python 3.12 以上、Node.js 20 以上、Google Chrome，以及约 4 GB 磁盘空间。

```bash
git clone https://github.com/UniCAE/StreamingEmotion.git
cd StreamingEmotion
./scripts/setup.sh
./Start.command
```

`setup.sh` 会建好虚拟环境、安装依赖，并从各模型的官方地址下载**约 2.9 GB 模型**，每个文件都核对固定的 SHA-256。之后 `Start.command` 会在 Chrome 里打开 `http://127.0.0.1:8825`。

<details>
<summary><b>会下载哪些模型</b></summary>

<br>

| 模型 | 用途 | 大小 | 来源 |
|:--|:--|--:|:--|
| Qwen3-4B-Instruct，4-bit | 理解句子 | 2.3 GB | [mlx-community](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit) |
| emotion2vec+ base | 语气里的情绪 | 373 MB | [pankotaro](https://huggingface.co/pankotaro/emotion2vec-plus-base-onnx) |
| X-ASR 流式识别 | 中英文转写 | 134 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| 3D-Speaker ERes2Net | 区分说话人 | 40 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| MediaPipe 人脸、手、姿态 | 关键点 | 17 MB | [Google](https://ai.google.dev/edge/mediapipe/solutions/guide) |
| MobileFaceNet 表情 | 面部表情 | 5 MB | [OpenCV Zoo](https://huggingface.co/opencv/facial_expression_recognition) |

仓库里不存放任何模型权重。叹气和笑声用的是 macOS 自带的声音分类，装有 Xcode 命令行工具时由安装脚本编译。

</details>

<details>
<summary><b>Linux 和 Windows</b></summary>

<br>

目前只在 Apple 芯片上开发和测试过。本地语言模型依赖 MLX，叹气和笑声识别依赖 macOS。没有它们时，语言这一路只认明确的情绪词，或者在你填入 Key 后使用云端模型。欢迎反馈和提交代码。

</details>

<details>
<summary><b>另外五段中文老电影</b></summary>

<br>

示例列表里还有《乌鸦与麻雀》（1949）和《小城之春》（1948）的五个片段。它们在中国已进入公有领域，在其他地区则不一定，所以没有放进仓库。如果你所在的地区可以使用，运行下面的命令会下载影片并剪好，需要 `ffmpeg`，过程中临时下载约 3 GB。

```bash
.venv/bin/python scripts/demos.py
```

</details>

<a id="how"></a>

## 工作原理

```mermaid
flowchart LR
  V([画面]) --> F[表情<br/>关键点、表情模型]
  V --> B[动作<br/>姿态、手、头]
  A([声音]) --> T[语气<br/>音高、语速、emotion2vec+]
  A --> N[叹气、笑声]
  A --> S[实时转写<br/>区分说话人]
  S --> L[语言<br/>Qwen3-4B + 前文]
  F & B & T & N & L --> C{{合并}}
  C --> R([情绪、原因、依据])
```

- **视觉部分在浏览器里运行，**放在 Web Worker 中，画面不用等模型。语音和语言由本机的一个 Python 小服务处理。
- **先看事情，再看情绪。** 语言模型先判断这件事对说话人是好是坏，再判断真正想说什么，最后才给出情绪。坏事配上夸奖，就是反话，这是从事实看出来的，不靠措辞。
- **动作看的是节奏。** 连续几次幅度和时长接近的摆动才算摇头，往旁边看一眼不算。
- **过期的结果直接丢弃。** 慢的计算都是异步的，不会标到错误的时刻上。
- **信号只能互相印证，不能凭空得出结论。** 只有一路弱信号时写“可能”。话和表情对不上时，会直接告诉你。

<a id="numbers"></a>

## 实测数据

在 Apple M4 Max、48 GB 内存上测得。

| | 中位数 | 95 分位 |
|:--|--:|--:|
| 一帧画面，全部视觉模型 | 12.7 ms | 24.4 ms |
| 一句话连同前文，本地模型 | 332 ms | 502 ms |

只看语言这一路，用 120 句为本项目编写、开发时没有用来调整的中英文对话：

| 正面、负面或平静 | 情绪大类 | 反话查准率 | 反话查全率 |
|:-:|:-:|:-:|:-:|
| 80.0% | 77.5% | 86.7% | 54.2% |

这套题规模小，而且只有文字，适合用来检查改动有没有变差，不能当作基准测试。观微说是反话时多半没错，但仍有将近一半的反话没听出来。你可以自己跑一遍：

```bash
.venv/bin/python scripts/evaluate.py tests/data/heldout.json --show
```

<a id="cloud"></a>

## 使用云端模型

语言这一路可以请 OpenAI 或 Anthropic 再判断一次。打开**设置**，选厂商，填入 Key 就行。本地结果照样马上显示，云端回复到了再更新。

发出去的只有这句话和前面最多六句的文字，不包含画面和声音。Key 存在本机的 `.keys.json` 里，只有你能读。这项功能默认关闭，用的是你自己的额度。

## 使用结果

**更多 → 导出记录**会把每句话和每个无声的瞬间存成 JSON：

```json
{
  "start": 2.33, "end": 4.48, "who": "S2", "text": "You broke my heart",
  "language": { "manner": "direct", "outcome": "bad", "point": "..." },
  "audio": { "rate": 1.8, "hz": 291, "gain": -6 },
  "tags": [{
    "label": "破碎", "family": "sad", "valence": -0.6, "arousal": -0.34,
    "signals": [{ "channel": "language", "text": "..." }]
  }]
}
```

也可以把整个页面录成视频，或者逐帧回放任意一句话和它的依据。观微运行时，可以用命令行处理一个文件：

```bash
node scripts/offline.mjs web/demos/heart.mp4 my-review
```

## 使用前请了解

观微描述的是**流露出来的情绪，不等于一个人真正的感受**。转写错误、几个人同时说话、背景音乐、光线差、侧脸，都会让判断出错。每个人、每种文化的表达方式也不一样。

请不要用它筛选求职者、评价学生或员工、测谎或做诊断。录制和分析别人之前，请先征得同意。包括欧盟在内的一些地区，法律限制在工作场所和学校使用情绪识别。

## 开发

```bash
npm test                        # 信号处理和合并，不需要模型
.venv/bin/python -m pytest -q   # 本机服务
npm run test:ui                 # 在 Chrome 里跑真实页面，需要 ffmpeg
```

```
app/       本机服务：转写、语气、说话人、语言、云端厂商
web/       界面和全部视觉部分，原生 JavaScript，无需构建
scripts/   安装、示例、评测、批量处理
tests/     单元、服务和浏览器测试
```

最需要帮助的地方：Linux 和 Windows、更多语言，以及能复现的误判。详见 [CONTRIBUTING.md](../CONTRIBUTING.md)。

## 引用

```bibtex
@software{undersay2026,
  title  = {Undersay: Real-Time Multimodal Emotion Analysis on a Personal Computer},
  author = {Fei, Hao},
  year   = {2026},
  url    = {https://github.com/UniCAE/StreamingEmotion}
}
```

同一团队的工作：[Awesome-Affective-Computing](https://github.com/UniCAE/Awesome-Affective-Computing)，跨模态情感计算综述。

## 许可与致谢

代码使用 [Apache-2.0](../LICENSE) 许可。模型和示例片段各自的条款见 [THIRD_PARTY.md](../THIRD_PARTY.md)。

本项目使用了 [Qwen3](https://github.com/QwenLM/Qwen3)、[emotion2vec](https://github.com/ddlBoJack/emotion2vec)、[sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)、[X-ASR](https://github.com/Gilgamesh-J/X-ASR)、[3D-Speaker](https://github.com/modelscope/3D-Speaker)、[MediaPipe](https://github.com/google-ai-edge/mediapipe)、[OpenCV Zoo](https://github.com/opencv/opencv_zoo) 和 [MLX](https://github.com/ml-explore/mlx)。逐帧回放的想法来自 [micro-expression-hud](https://github.com/xuwan8740-source/micro-expression-hud)。

<p align="center"><a href="https://star-history.com/#UniCAE/StreamingEmotion&Date"><img src="https://api.star-history.com/svg?repos=UniCAE/StreamingEmotion&type=Date" width="600" alt="Star 历史"></a></p>
