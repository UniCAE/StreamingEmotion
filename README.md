<p align="center"><img src="web/assets/mark.svg" width="88" alt=""></p>

<h1 align="center">Undersay · 观微</h1>

<p align="center"><b>Real-time emotion analysis that catches what people mean but do not say.</b><br>
Face, gesture, tone of voice and words, read together, live, on your own Mac.</p>

<p align="center">
  <a href="README.md"><img src="https://img.shields.io/badge/English-ff6a4d?style=flat-square" alt="English"></a>
  <a href="docs/README.zh-CN.md"><img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-14171a?style=flat-square" alt="简体中文"></a>
  <a href="docs/README.ja.md"><img src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-14171a?style=flat-square" alt="日本語"></a>
  <a href="docs/README.ko.md"><img src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-14171a?style=flat-square" alt="한국어"></a>
  <a href="docs/README.es.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-14171a?style=flat-square" alt="Español"></a>
</p>

<p align="center">
  <a href="https://github.com/UniCAE/StreamingEmotion/stargazers"><img src="https://img.shields.io/github/stars/UniCAE/StreamingEmotion?style=flat-square&color=ff6a4d" alt="Stars"></a>
  <a href="https://github.com/UniCAE/StreamingEmotion/actions/workflows/tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/UniCAE/StreamingEmotion/tests.yml?style=flat-square&label=tests" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-2f64bd?style=flat-square" alt="License"></a>
  <a href="#quick-start"><img src="https://img.shields.io/badge/platform-macOS%20%C2%B7%20Apple%20Silicon-14171a?style=flat-square&logo=apple" alt="Platform"></a>
  <a href="#quick-start"><img src="https://img.shields.io/badge/python-3.12%2B-3776ab?style=flat-square&logo=python&logoColor=white" alt="Python"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-17803d?style=flat-square" alt="PRs welcome"></a>
</p>

<p align="center">
  <a href="#see-it-work">Demo</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#numbers">Numbers</a> ·
  <a href="#use-a-cloud-model">Cloud models</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center"><img src="docs/images/demo.webp" width="100%" alt="Undersay analysing a film scene. The current emotion fills a coloured block on the right, and four cards below show the face, the body, the voice and the conversation."></p>
<p align="center"><sub>Real screen recording at normal speed. Scene from <i>Charade</i> (1963).</sub></p>

"Great, you've been a huge help" can be thanks or a complaint. The words are the same. The difference is in what happened before, how it was said, and what the face was doing. Undersay reads all of it at once and tells you **which feeling, why, and which signal gave it away**.

## Highlights

- 🎭 **Four signals, one answer.** Face, gesture, voice and language are read separately, then combined. Every label shows the signals behind it.
- 🗣️ **Reads between the lines.** Sarcasm, polite refusal and hidden disappointment are judged from the conversation so far, not from a keyword list.
- 🤫 **Works in silence.** A pulled-down mouth, a sigh, a shaken head or a wagging finger is enough.
- ⚡ **Live.** About 13 ms per video frame and a third of a second per sentence on an M4 Max.
- 🔒 **Local by default.** Video, sound and text stay on your machine. No account, no API key.
- 🔍 **Shows its doubt.** A clear reading fills the block with colour. A weak one stays pale and says "Maybe".
- 🌈 **Open vocabulary.** Several precise words at once instead of six fixed classes, placed on a wheel of pleasantness and energy.
- 🌏 **Chinese and English,** for both speech and interface.

## See it work

| | |
|:-:|:-:|
| <img src="docs/images/hurt.webp" alt="Everybody's bullying me"><br><sub>"Everybody's bullying me"</sub> | <img src="docs/images/lonely.webp" alt="Walking home alone"><br><sub>Walking home alone</sub> |
| <img src="docs/images/afraid.webp" alt="Any minute now we could be assassinated"><br><sub>"Any minute now we could be assassinated"</sub> | <img src="docs/images/heartbroken.webp" alt="You broke my heart"><br><sub>"You broke my heart"</sub> |

Ten clips come with the repository, from the obvious to the easily missed. Click one on the start page, drop in your own video, or turn on the camera.

| Clip | Watch for | Length | Source |
|:--|:--|--:|:--|
| [You broke my heart](web/demos/heart.mp4) | Face, voice and words all push the same way | 13.5 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [Please don't take her away](web/demos/beg.mp4) | Each line more desperate, from reasoning to begging | 41 s | [Penny Serenade, 1941](https://commons.wikimedia.org/wiki/File:Penny_Serenade_(1941)_by_George_Stevens.webm) · Public domain in the US |
| [Everybody's bullying me](web/demos/bullied.mp4) | Panic, then hurt, then she snaps back | 37.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Public domain in the US |
| [Admit my hand scares you](web/demos/robot.mp4) | He denies it, then gives in | 24 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [How about a punch in the nose?](web/demos/punch.mp4) | Tough talk from two worried people | 33.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Public domain in the US |
| [You lied to me too](web/demos/lied.mp4) | One explains, the other has stopped believing | 37 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Public domain in the US |
| [Promise you will never lie](web/demos/tears.mp4) | Tears still wet, voice very quiet | 28 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Public domain in the US |
| [Walking home alone](web/demos/alone.mp4) | More pauses and breaths than words | 31.5 s | [GOLDFISH 2016, Christina Xing](https://commons.wikimedia.org/wiki/File:GOLDFISH_(2016)_-_Short_Film.webm) · CC BY 4.0 |
| [Wonderful, in a loathsome way](web/demos/loathsome.mp4) | It sounds like praise and is not | 42 s | [His Girl Friday, 1940](https://commons.wikimedia.org/wiki/File:His_Girl_Friday.webm) · Public domain in the US |
| [Scared, so she jokes](web/demos/joke.mp4) | She admits fear, then covers it with a joke | 33.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Public domain in the US |

## Quick start

You need a Mac with Apple Silicon, Python 3.12 or later, Node.js 20 or later, Google Chrome, and about 4 GB of free disk space.

```bash
git clone https://github.com/UniCAE/StreamingEmotion.git
cd StreamingEmotion
./scripts/setup.sh
./Start.command
```

`setup.sh` creates a virtual environment, installs the packages and downloads **about 2.9 GB of models** from their official sources, checking each file against a fixed SHA-256. `Start.command` then opens `http://127.0.0.1:8825` in Chrome.

<details>
<summary><b>What gets downloaded</b></summary>

<br>

| Model | Used for | Size | Source |
|:--|:--|--:|:--|
| Qwen3-4B-Instruct, 4-bit | understanding the sentence | 2.3 GB | [mlx-community](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit) |
| emotion2vec+ base | emotion in the voice | 373 MB | [pankotaro](https://huggingface.co/pankotaro/emotion2vec-plus-base-onnx) |
| X-ASR streaming | Chinese and English transcription | 134 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| 3D-Speaker ERes2Net | telling speakers apart | 40 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| MediaPipe face, hand, pose | landmarks | 17 MB | [Google](https://ai.google.dev/edge/mediapipe/solutions/guide) |
| MobileFaceNet expression | facial expression | 5 MB | [OpenCV Zoo](https://huggingface.co/opencv/facial_expression_recognition) |

No weights are stored in this repository. Sighs and laughter use the sound classifier built into macOS, which the setup script compiles when the Xcode command line tools are present.

</details>

<details>
<summary><b>Linux and Windows</b></summary>

<br>

Undersay is developed and tested on Apple Silicon only. The local language model needs MLX, and sighs and laughter need macOS. Without them the language channel relies on explicit emotion words, or on a cloud model if you add a key. Reports and pull requests are welcome.

</details>

<details>
<summary><b>Five more scenes, in Chinese</b></summary>

<br>

The list also knows five scenes from *Crows and Sparrows* (1949) and *Spring in a Small Town* (1948). They are public domain in China but possibly not where you live, so they are not in this repository. If you may use them, this fetches the films and cuts the scenes. It needs `ffmpeg` and about 3 GB of temporary download.

```bash
.venv/bin/python scripts/demos.py
```

</details>

## How it works

```mermaid
flowchart LR
  V([Video]) --> F[Face<br/>landmarks, expression]
  V --> B[Body<br/>pose, hands, head]
  A([Sound]) --> T[Voice<br/>pitch, pace, emotion2vec+]
  A --> N[Sighs, laughter]
  A --> S[Live transcript,<br/>speakers]
  S --> L[Language<br/>Qwen3-4B + earlier turns]
  F & B & T & N & L --> C{{Combine}}
  C --> R([Feeling, reason, evidence])
```

- **Vision runs in the browser,** in Web Workers, so the picture never waits for a model. Speech and language run in a small local Python service.
- **Facts first, then feeling.** The language model decides whether things went well or badly for the speaker, then what they are getting at, then the emotion. Praise for something bad comes out as sarcasm because of the facts, not the wording.
- **Gestures are rhythm.** A head shake is several swings of similar size and length. A glance to the side is not.
- **Late results are dropped.** Slow work is asynchronous and never shown against the wrong moment.
- **Signals support, they do not invent.** One weak signal alone stays a "Maybe". When words and face disagree, you see that they do.

## Numbers

Measured on an Apple M4 Max with 48 GB of memory.

| | Median | 95th percentile |
|:--|--:|--:|
| One video frame, all vision models | 12.7 ms | 24.4 ms |
| One sentence with its context, local model | 332 ms | 502 ms |

Language only, on 120 Chinese and English lines written for this project and kept apart from development:

| Positive, negative or neutral | Emotion family | Sarcasm precision | Sarcasm recall |
|:-:|:-:|:-:|:-:|
| 80.0% | 77.5% | 86.7% | 54.2% |

The set is small and covers text alone, so treat it as a regression check and not as a benchmark. When Undersay says sarcasm it is usually right, but it still misses almost half. Run it yourself:

```bash
.venv/bin/python scripts/evaluate.py tests/data/heldout.json --show
```

## Use a cloud model

The language channel can use OpenAI or Anthropic for a second opinion. Open **Settings**, choose the vendor and paste your key. The local reading still appears at once and is updated when the answer arrives.

Only the text of the sentence and up to six lines before it are sent, never video or sound. The key stays in `.keys.json` on your machine, readable only by you. This is off by default and uses your own quota.

## Use the results

**More → Export record** saves every sentence and silent moment as JSON:

```json
{
  "start": 2.33, "end": 4.48, "who": "S2", "text": "You broke my heart",
  "language": { "manner": "direct", "outcome": "bad", "point": "..." },
  "audio": { "rate": 1.8, "hz": 291, "gain": -6 },
  "tags": [{
    "label": "broken", "family": "sad", "valence": -0.6, "arousal": -0.34,
    "signals": [{ "channel": "language", "text": "..." }]
  }]
}
```

You can also record the page as a video, or replay any sentence frame by frame with its evidence. With Undersay running, this processes a file from the command line:

```bash
node scripts/offline.mjs web/demos/heart.mp4 my-review
```

## Please keep in mind

Undersay describes **what is expressed, not what someone truly feels**. Transcription errors, people talking over each other, music, poor light and faces in profile lead to wrong readings, and people and cultures express themselves differently.

Do not use it to screen job candidates, grade students or staff, detect lies or diagnose anyone. Ask people before you record or analyse them. In some places, including the EU, emotion recognition at work and in schools is restricted by law.

## Development

```bash
npm test                        # signals and fusion, no models needed
.venv/bin/python -m pytest -q   # local service
npm run test:ui                 # the real page in Chrome, needs ffmpeg
```

```
app/       local service: transcription, voice, speakers, language, vendors
web/       interface and all vision, plain JavaScript, no build step
scripts/   setup, clips, evaluation, batch processing
tests/     unit, service and browser tests
```

Good places to help: Linux and Windows, more languages, and wrong readings you can reproduce. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Citation

```bibtex
@software{undersay2026,
  title  = {Undersay: Real-Time Multimodal Emotion Analysis on a Personal Computer},
  author = {Fei, Hao},
  year   = {2026},
  url    = {https://github.com/UniCAE/StreamingEmotion}
}
```

From the same group: [Awesome-Affective-Computing](https://github.com/UniCAE/Awesome-Affective-Computing), a survey of cross-modal affective computing.

## Licence and thanks

Code: [Apache-2.0](LICENSE). Models and clips keep their own terms, listed in [THIRD_PARTY.md](THIRD_PARTY.md).

Built on [Qwen3](https://github.com/QwenLM/Qwen3), [emotion2vec](https://github.com/ddlBoJack/emotion2vec), [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), [X-ASR](https://github.com/Gilgamesh-J/X-ASR), [3D-Speaker](https://github.com/modelscope/3D-Speaker), [MediaPipe](https://github.com/google-ai-edge/mediapipe), [OpenCV Zoo](https://github.com/opencv/opencv_zoo) and [MLX](https://github.com/ml-explore/mlx). The replay view was inspired by [micro-expression-hud](https://github.com/xuwan8740-source/micro-expression-hud).

<p align="center"><a href="https://star-history.com/#UniCAE/StreamingEmotion&Date"><img src="https://api.star-history.com/svg?repos=UniCAE/StreamingEmotion&type=Date" width="600" alt="Star history"></a></p>
