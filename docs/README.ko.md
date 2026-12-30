<p align="center"><img src="../web/assets/mark.svg" width="88" alt=""></p>

<h1 align="center">Undersay · 观微</h1>

<p align="center"><b>말로 하지 않은 감정까지 실시간으로 읽습니다.</b><br>
표정, 몸짓, 목소리, 말을 함께 읽고, 모든 처리를 내 Mac에서 합니다.</p>

<p align="center">
  <a href="../README.md"><img src="https://img.shields.io/badge/English-14171a?style=flat-square" alt="English"></a>
  <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-14171a?style=flat-square" alt="简体中文"></a>
  <a href="README.ja.md"><img src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-14171a?style=flat-square" alt="日本語"></a>
  <a href="README.ko.md"><img src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-ff6a4d?style=flat-square" alt="한국어"></a>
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
  <a href="#demo">데모</a> ·
  <a href="#start">빠른 시작</a> ·
  <a href="#how">작동 방식</a> ·
  <a href="#numbers">측정 결과</a> ·
  <a href="#cloud">클라우드 모델</a> ·
  <a href="../CONTRIBUTING.md">기여하기</a>
</p>

<p align="center"><img src="images/demo.webp" width="100%" alt="Undersay가 영화 장면을 분석하는 화면"></p>
<p align="center"><sub>실제 화면을 원래 속도로 녹화했습니다. 장면은 《샤레이드》(1963)입니다.</sub></p>

"정말 큰 도움이 됐네"는 감사일 수도, 불평일 수도 있습니다. 말은 같습니다. 차이는 그 전에 무슨 일이 있었는지, 어떻게 말했는지, 그때 표정이 어땠는지에 있습니다. Undersay는 이를 한꺼번에 읽고 **어떤 감정인지, 왜 그런지, 어떤 신호에서 드러났는지** 알려 줍니다.

## 특징

- 🎭 **네 가지 신호, 하나의 결론.** 표정, 몸짓, 목소리, 말을 따로 읽은 뒤 합칩니다. 모든 감정어에 근거가 표시됩니다.
- 🗣️ **행간을 읽습니다.** 비꼬는 말, 완곡한 거절, 숨긴 실망을 키워드 목록이 아니라 대화의 흐름으로 판단합니다.
- 🤫 **말이 없어도 됩니다.** 처진 입꼬리, 한숨, 고개 젓기, 손가락 흔들기면 충분합니다.
- ⚡ **실시간.** M4 Max에서 영상 한 프레임에 약 13밀리초, 한 문장에 약 0.3초가 걸립니다.
- 🔒 **기본은 모두 로컬.** 영상, 소리, 글이 컴퓨터 밖으로 나가지 않습니다. 계정도 API 키도 필요 없습니다.
- 🔍 **확신이 없으면 그렇게 보여 줍니다.** 분명한 판단은 블록 전체를 색으로 채우고, 약한 판단은 옅은 색과 "Maybe"로 표시합니다.
- 🌈 **정해진 분류에 갇히지 않습니다.** 알맞은 감정어를 여러 개 제시하고, 유쾌함과 활력을 나타내는 원 위에 놓습니다.
- 🌏 **중국어와 영어 지원.** 음성과 화면 모두 해당합니다. 한국어 음성과 화면은 아직 지원하지 않습니다.

<a id="demo"></a>

## 데모

| | |
|:-:|:-:|
| <img src="images/hurt.webp" alt="당황하고, 상처받고, 끝내 맞받아친다"><br><sub>당황하고, 상처받고, 끝내 맞받아친다</sub> | <img src="images/lonely.webp" alt="말보다 멈춤과 숨소리가 많다"><br><sub>말보다 멈춤과 숨소리가 많다</sub> |
| <img src="images/afraid.webp" alt="무섭다고 말하고는 곧 농담으로 덮는다"><br><sub>무섭다고 말하고는 곧 농담으로 덮는다</sub> | <img src="images/heartbroken.webp" alt="얼굴, 목소리, 말이 모두 강하다"><br><sub>얼굴, 목소리, 말이 모두 강하다</sub> |

한눈에 보이는 것부터 귀 기울여야 알 수 있는 것까지 클립 10개가 들어 있습니다. 시작 화면에서 고르거나, 내 영상을 넣거나, 카메라를 켜세요.

| 클립 | 볼 점 | 길이 | 출처 |
|:--|:--|--:|:--|
| [You broke my heart](../web/demos/heart.mp4) | 얼굴, 목소리, 말이 모두 강하다 | 13.5 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [Please don't take her away](../web/demos/beg.mp4) | 한마디씩 더 절박해지며 설득이 애원으로 바뀐다 | 41 s | [Penny Serenade, 1941](https://commons.wikimedia.org/wiki/File:Penny_Serenade_(1941)_by_George_Stevens.webm) · 미국 퍼블릭 도메인 |
| [Everybody's bullying me](../web/demos/bullied.mp4) | 당황하고, 상처받고, 끝내 맞받아친다 | 37.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 미국 퍼블릭 도메인 |
| [Admit my hand scares you](../web/demos/robot.mp4) | 부인하다가 결국 인정한다 | 24 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [How about a punch in the nose?](../web/demos/punch.mp4) | 센 척하는 두 사람 모두 불안하다 | 33.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 미국 퍼블릭 도메인 |
| [You lied to me too](../web/demos/lied.mp4) | 한 사람은 설명하고, 다른 사람은 이미 믿지 않는다 | 37 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 미국 퍼블릭 도메인 |
| [Promise you will never lie](../web/demos/tears.mp4) | 눈물은 마르지 않았고 목소리는 아주 조용하다 | 28 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 미국 퍼블릭 도메인 |
| [Walking home alone](../web/demos/alone.mp4) | 말보다 멈춤과 숨소리가 많다 | 31.5 s | [GOLDFISH 2016, Christina Xing](https://commons.wikimedia.org/wiki/File:GOLDFISH_(2016)_-_Short_Film.webm) · CC BY 4.0 |
| [Wonderful, in a loathsome way](../web/demos/loathsome.mp4) | 칭찬처럼 들리지만 아니다 | 42 s | [His Girl Friday, 1940](https://commons.wikimedia.org/wiki/File:His_Girl_Friday.webm) · 미국 퍼블릭 도메인 |
| [Scared, so she jokes](../web/demos/joke.mp4) | 무섭다고 말하고는 곧 농담으로 덮는다 | 33.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · 미국 퍼블릭 도메인 |

<a id="start"></a>

## 빠른 시작

Apple Silicon Mac, Python 3.12 이상, Node.js 20 이상, Google Chrome, 약 4GB의 여유 공간이 필요합니다.

```bash
git clone https://github.com/UniCAE/StreamingEmotion.git
cd StreamingEmotion
./scripts/setup.sh
./Start.command
```

`setup.sh`는 가상 환경을 만들고 패키지를 설치한 뒤 **약 2.9GB의 모델**을 공식 배포처에서 내려받습니다. 모든 파일은 고정된 SHA-256으로 확인합니다. 그다음 `Start.command`가 Chrome에서 `http://127.0.0.1:8825`를 엽니다.

<details>
<summary><b>내려받는 모델</b></summary>

<br>

| 모델 | 용도 | 크기 | 출처 |
|:--|:--|--:|:--|
| Qwen3-4B-Instruct, 4-bit | 문장 이해 | 2.3 GB | [mlx-community](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit) |
| emotion2vec+ base | 목소리의 감정 | 373 MB | [pankotaro](https://huggingface.co/pankotaro/emotion2vec-plus-base-onnx) |
| X-ASR streaming | 중국어와 영어 받아쓰기 | 134 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| 3D-Speaker ERes2Net | 화자 구분 | 40 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| MediaPipe face, hand, pose | 특징점 | 17 MB | [Google](https://ai.google.dev/edge/mediapipe/solutions/guide) |
| MobileFaceNet expression | 표정 | 5 MB | [OpenCV Zoo](https://huggingface.co/opencv/facial_expression_recognition) |

이 저장소에는 모델 가중치가 없습니다. 한숨과 웃음은 macOS에 내장된 소리 분류기를 쓰며, Xcode 명령줄 도구가 있으면 설치 중에 컴파일합니다.

</details>

<details>
<summary><b>Linux와 Windows</b></summary>

<br>

Apple Silicon에서만 개발하고 시험했습니다. 로컬 언어 모델은 MLX가, 한숨과 웃음 인식은 macOS가 필요합니다. 이들이 없으면 말 분석은 분명한 감정어나, 키를 넣은 클라우드 모델에 의존합니다. 제보와 풀 리퀘스트를 환영합니다.

</details>

<details>
<summary><b>중국어 장면 5개 더</b></summary>

<br>

목록에는 《까마귀와 참새》(1949)와 《작은 마을의 봄》(1948)의 장면 5개도 있습니다. 중국에서는 퍼블릭 도메인이지만 다른 지역에서는 아닐 수 있어 저장소에 넣지 않았습니다. 사용할 수 있는 지역이라면 아래 명령으로 영화를 받아 장면을 자를 수 있습니다. `ffmpeg`가 필요하고, 임시로 약 3GB를 내려받습니다.

```bash
.venv/bin/python scripts/demos.py
```

</details>

<a id="how"></a>

## 작동 방식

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

- **영상 처리는 브라우저에서 합니다.** Web Worker에서 돌아가므로 화면이 모델을 기다리지 않습니다. 음성과 언어는 내 컴퓨터의 작은 Python 서비스가 맡습니다.
- **사실이 먼저, 감정은 그다음.** 언어 모델은 말하는 사람에게 좋은 일인지 나쁜 일인지 먼저 정하고, 진짜 하려는 말을 짚은 뒤 감정을 고릅니다. 나쁜 일을 칭찬하면 표현이 아니라 사실 때문에 비꼬는 말로 판단합니다.
- **몸짓은 리듬으로 봅니다.** 폭과 길이가 비슷한 흔들림이 이어져야 고개를 젓는 것입니다. 옆을 한 번 본 것은 세지 않습니다.
- **늦은 결과는 버립니다.** 느린 작업은 비동기로 처리하며, 엉뚱한 순간에 결과를 붙이지 않습니다.
- **신호는 서로 뒷받침할 뿐, 결론을 지어내지 않습니다.** 약한 신호 하나뿐이면 "Maybe"로 둡니다. 말과 표정이 어긋나면 그대로 알려 줍니다.

<a id="numbers"></a>

## 측정 결과

메모리 48GB의 Apple M4 Max에서 측정했습니다.

| | 중앙값 | 95백분위 |
|:--|--:|--:|
| 영상 한 프레임, 모든 영상 모델 | 12.7 ms | 24.4 ms |
| 한 문장과 앞선 대화, 로컬 모델 | 332 ms | 502 ms |

말만 평가한 결과입니다. 이 프로젝트를 위해 쓰고 개발 중 조정에는 쓰지 않은 중국어와 영어 120문장을 사용했습니다.

| 긍정·부정·중립 | 감정 대분류 | 비꼼 정밀도 | 비꼼 재현율 |
|:-:|:-:|:-:|:-:|
| 80.0% | 77.5% | 86.7% | 54.2% |

규모가 작고 글만 다루므로 벤치마크가 아니라 변경으로 나빠지지 않았는지 확인하는 용도입니다. 비꼬는 말이라고 하면 대체로 맞지만, 비꼬는 말의 절반 가까이는 놓칩니다. 직접 실행해 보세요.

```bash
.venv/bin/python scripts/evaluate.py tests/data/heldout.json --show
```

<a id="cloud"></a>

## 클라우드 모델 사용

말 분석은 OpenAI나 Anthropic에 한 번 더 물어볼 수 있습니다. **Settings**에서 업체를 고르고 키를 붙여 넣으세요. 로컬 결과가 바로 나오고, 답이 오면 갱신됩니다.

보내는 것은 그 문장과 앞선 최대 6문장의 글뿐이며, 영상과 소리는 보내지 않습니다. 키는 내 컴퓨터의 `.keys.json`에 저장되고 본인만 읽을 수 있습니다. 기본은 꺼짐이며, 본인의 사용량을 씁니다.

## 결과 활용

**More → Export record**는 모든 문장과 말 없는 순간을 JSON으로 저장합니다.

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

화면 전체를 영상으로 녹화하거나, 원하는 문장을 근거와 함께 한 프레임씩 다시 볼 수도 있습니다. Undersay가 실행 중이면 명령줄에서 파일을 처리할 수 있습니다.

```bash
node scripts/offline.mjs web/demos/heart.mp4 my-review
```

## 사용 전에

Undersay가 보여 주는 것은 **겉으로 드러난 감정이지, 그 사람의 진짜 마음이 아닙니다**. 받아쓰기 오류, 겹치는 말소리, 음악, 어두운 조명, 옆얼굴은 잘못된 판단으로 이어집니다. 표현 방식은 사람과 문화마다 다릅니다.

채용 심사, 학생이나 직원 평가, 거짓말 탐지, 진단에 쓰지 마세요. 녹화하거나 분석하기 전에 상대의 동의를 받으세요. EU를 비롯한 일부 지역은 직장과 학교에서의 감정 인식을 법으로 제한합니다.

## 개발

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

특히 도움이 필요한 부분은 Linux와 Windows 지원, 더 많은 언어, 재현할 수 있는 오판 제보입니다. [CONTRIBUTING.md](../CONTRIBUTING.md)를 참고하세요.

## 인용

```bibtex
@software{undersay2026,
  title  = {Undersay: Real-Time Multimodal Emotion Analysis on a Personal Computer},
  author = {Fei, Hao},
  year   = {2026},
  url    = {https://github.com/UniCAE/StreamingEmotion}
}
```

같은 연구팀의 [Awesome-Affective-Computing](https://github.com/UniCAE/Awesome-Affective-Computing)은 크로스모달 감성 컴퓨팅 서베이입니다.

## 라이선스와 감사

코드는 [Apache-2.0](../LICENSE)입니다. 모델과 클립의 조건은 [THIRD_PARTY.md](../THIRD_PARTY.md)에 있습니다.

사용한 프로젝트: [Qwen3](https://github.com/QwenLM/Qwen3), [emotion2vec](https://github.com/ddlBoJack/emotion2vec), [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), [X-ASR](https://github.com/Gilgamesh-J/X-ASR), [3D-Speaker](https://github.com/modelscope/3D-Speaker), [MediaPipe](https://github.com/google-ai-edge/mediapipe), [OpenCV Zoo](https://github.com/opencv/opencv_zoo), [MLX](https://github.com/ml-explore/mlx). 프레임별 다시 보기는 [micro-expression-hud](https://github.com/xuwan8740-source/micro-expression-hud)에서 영감을 받았습니다.

<p align="center"><a href="https://star-history.com/#UniCAE/StreamingEmotion&Date"><img src="https://api.star-history.com/svg?repos=UniCAE/StreamingEmotion&type=Date" width="600" alt="Star history"></a></p>
