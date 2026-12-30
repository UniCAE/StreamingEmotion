<p align="center"><img src="../web/assets/mark.svg" width="88" alt=""></p>

<h1 align="center">Undersay · 观微</h1>

<p align="center"><b>Análisis de emociones en tiempo real que capta lo que se quiere decir y no se dice.</b><br>
Rostro, gestos, tono de voz y palabras, leídos a la vez, en directo y en tu propio Mac.</p>

<p align="center">
  <a href="../README.md"><img src="https://img.shields.io/badge/English-14171a?style=flat-square" alt="English"></a>
  <a href="README.zh-CN.md"><img src="https://img.shields.io/badge/%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-14171a?style=flat-square" alt="简体中文"></a>
  <a href="README.ja.md"><img src="https://img.shields.io/badge/%E6%97%A5%E6%9C%AC%E8%AA%9E-14171a?style=flat-square" alt="日本語"></a>
  <a href="README.ko.md"><img src="https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4-14171a?style=flat-square" alt="한국어"></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-ff6a4d?style=flat-square" alt="Español"></a>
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
  <a href="#demo">Demo</a> ·
  <a href="#start">Inicio rápido</a> ·
  <a href="#how">Cómo funciona</a> ·
  <a href="#numbers">Resultados</a> ·
  <a href="#cloud">Modelos en la nube</a> ·
  <a href="../CONTRIBUTING.md">Contribuir</a>
</p>

<p align="center"><img src="images/demo.webp" width="100%" alt="Undersay analizando una escena de película"></p>
<p align="center"><sub>Grabación real de la pantalla a velocidad normal. Escena de <i>Charada</i> (1963).</sub></p>

«Vaya, qué gran ayuda has sido» puede ser un agradecimiento o una queja. Las palabras son las mismas. La diferencia está en lo que pasó antes, en cómo se dijo y en lo que hacía la cara. Undersay lo lee todo a la vez y te dice **qué emoción es, por qué y qué señal la delató**.

## Características

- 🎭 **Cuatro señales, una respuesta.** Rostro, gestos, voz y lenguaje se leen por separado y después se combinan. Cada etiqueta muestra en qué se basa.
- 🗣️ **Lee entre líneas.** El sarcasmo, la negativa cortés y la decepción oculta se juzgan por la conversación, no con una lista de palabras clave.
- 🤫 **Funciona en silencio.** Basta con unos labios caídos, un suspiro, negar con la cabeza o mover el dedo.
- ⚡ **En directo.** Unos 13 ms por fotograma y un tercio de segundo por frase en un M4 Max.
- 🔒 **Local por defecto.** Vídeo, sonido y texto no salen de tu equipo. Sin cuenta ni clave de API.
- 🔍 **Muestra sus dudas.** Una lectura clara llena el bloque de color. Una débil queda pálida y dice «Maybe».
- 🌈 **Vocabulario abierto.** Varias palabras precisas a la vez en lugar de seis clases fijas, situadas en una rueda de agrado y energía.
- 🌏 **Chino e inglés,** tanto en la voz como en la interfaz. El español todavía no está disponible.

<a id="demo"></a>

## Demo

| | |
|:-:|:-:|
| <img src="images/hurt.webp" alt="Pánico, luego dolor, y al final contraataca"><br><sub>Pánico, luego dolor, y al final contraataca</sub> | <img src="images/lonely.webp" alt="Más pausas y respiraciones que palabras"><br><sub>Más pausas y respiraciones que palabras</sub> |
| <img src="images/afraid.webp" alt="Admite el miedo y lo tapa con una broma"><br><sub>Admite el miedo y lo tapa con una broma</sub> | <img src="images/heartbroken.webp" alt="Rostro, voz y palabras empujan en la misma dirección"><br><sub>Rostro, voz y palabras empujan en la misma dirección</sub> |

El repositorio incluye diez clips, de lo evidente a lo que casi pasa desapercibido. Elige uno en la página de inicio, arrastra tu propio vídeo o activa la cámara.

| Clip | En qué fijarse | Duración | Fuente |
|:--|:--|--:|:--|
| [You broke my heart](../web/demos/heart.mp4) | Rostro, voz y palabras empujan en la misma dirección | 13.5 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [Please don't take her away](../web/demos/beg.mp4) | Cada frase es más desesperada, de razonar a suplicar | 41 s | [Penny Serenade, 1941](https://commons.wikimedia.org/wiki/File:Penny_Serenade_(1941)_by_George_Stevens.webm) · Dominio público en EE. UU. |
| [Everybody's bullying me](../web/demos/bullied.mp4) | Pánico, luego dolor, y al final contraataca | 37.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Dominio público en EE. UU. |
| [Admit my hand scares you](../web/demos/robot.mp4) | Lo niega y después cede | 24 s | [Tears of Steel, Blender Foundation](https://commons.wikimedia.org/wiki/File:Tears_of_Steel_in_4k_-_Official_Blender_Foundation_release.webm) · CC BY 3.0 |
| [How about a punch in the nose?](../web/demos/punch.mp4) | Dos personas preocupadas que se hacen las duras | 33.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Dominio público en EE. UU. |
| [You lied to me too](../web/demos/lied.mp4) | Uno se explica, la otra ya no le cree | 37 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Dominio público en EE. UU. |
| [Promise you will never lie](../web/demos/tears.mp4) | Lágrimas aún frescas y una voz muy baja | 28 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Dominio público en EE. UU. |
| [Walking home alone](../web/demos/alone.mp4) | Más pausas y respiraciones que palabras | 31.5 s | [GOLDFISH 2016, Christina Xing](https://commons.wikimedia.org/wiki/File:GOLDFISH_(2016)_-_Short_Film.webm) · CC BY 4.0 |
| [Wonderful, in a loathsome way](../web/demos/loathsome.mp4) | Suena a elogio y no lo es | 42 s | [His Girl Friday, 1940](https://commons.wikimedia.org/wiki/File:His_Girl_Friday.webm) · Dominio público en EE. UU. |
| [Scared, so she jokes](../web/demos/joke.mp4) | Admite el miedo y lo tapa con una broma | 33.5 s | [Charade, 1963](https://commons.wikimedia.org/wiki/File:Charade_(Stanley_Donen,_1963).webm) · Dominio público en EE. UU. |

<a id="start"></a>

## Inicio rápido

Necesitas un Mac con Apple Silicon, Python 3.12 o posterior, Node.js 20 o posterior, Google Chrome y unos 4 GB de espacio libre.

```bash
git clone https://github.com/UniCAE/StreamingEmotion.git
cd StreamingEmotion
./scripts/setup.sh
./Start.command
```

`setup.sh` crea un entorno virtual, instala los paquetes y descarga **unos 2,9 GB de modelos** de sus fuentes oficiales, comprobando cada archivo con un SHA-256 fijo. Después, `Start.command` abre `http://127.0.0.1:8825` en Chrome.

<details>
<summary><b>Qué se descarga</b></summary>

<br>

| Modelo | Uso | Tamaño | Fuente |
|:--|:--|--:|:--|
| Qwen3-4B-Instruct, 4-bit | comprender la frase | 2.3 GB | [mlx-community](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit) |
| emotion2vec+ base | emoción en la voz | 373 MB | [pankotaro](https://huggingface.co/pankotaro/emotion2vec-plus-base-onnx) |
| X-ASR streaming | transcripción en chino e inglés | 134 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| 3D-Speaker ERes2Net | distinguir a los hablantes | 40 MB | [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) |
| MediaPipe face, hand, pose | puntos de referencia | 17 MB | [Google](https://ai.google.dev/edge/mediapipe/solutions/guide) |
| MobileFaceNet expression | expresión facial | 5 MB | [OpenCV Zoo](https://huggingface.co/opencv/facial_expression_recognition) |

Este repositorio no contiene pesos de modelos. Los suspiros y las risas usan el clasificador de sonido de macOS, que se compila durante la instalación si están las herramientas de línea de comandos de Xcode.

</details>

<details>
<summary><b>Linux y Windows</b></summary>

<br>

Undersay se desarrolla y se prueba solo en Apple Silicon. El modelo de lenguaje local necesita MLX, y los suspiros y las risas necesitan macOS. Sin ellos, el canal de lenguaje depende de palabras de emoción explícitas o de un modelo en la nube si añades una clave. Se agradecen informes y pull requests.

</details>

<details>
<summary><b>Cinco escenas más, en chino</b></summary>

<br>

La lista también incluye cinco escenas de *Cuervos y gorriones* (1949) y *Primavera en una pequeña ciudad* (1948). Son de dominio público en China, pero quizá no donde vives, así que no están en el repositorio. Si puedes usarlas, esta orden descarga las películas y corta las escenas. Necesita `ffmpeg` y unos 3 GB de descarga temporal.

```bash
.venv/bin/python scripts/demos.py
```

</details>

<a id="how"></a>

## Cómo funciona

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

- **La visión se ejecuta en el navegador,** en Web Workers, para que la imagen nunca espere a un modelo. La voz y el lenguaje corren en un pequeño servicio local de Python.
- **Primero los hechos, luego la emoción.** El modelo de lenguaje decide si las cosas fueron bien o mal para quien habla, después qué quiere decir y por último la emoción. Elogiar algo malo resulta sarcasmo por los hechos, no por las palabras.
- **Los gestos son ritmo.** Negar con la cabeza son varias oscilaciones de tamaño y duración parecidos. Una mirada a un lado no cuenta.
- **Los resultados tardíos se descartan.** El trabajo lento es asíncrono y nunca se asigna al momento equivocado.
- **Las señales apoyan, no inventan.** Una sola señal débil se queda en «Maybe». Cuando las palabras y el rostro no coinciden, te lo indica.

<a id="numbers"></a>

## Resultados

Medido en un Apple M4 Max con 48 GB de memoria.

| | Mediana | Percentil 95 |
|:--|--:|--:|
| Un fotograma, todos los modelos de visión | 12.7 ms | 24.4 ms |
| Una frase con su contexto, modelo local | 332 ms | 502 ms |

Solo lenguaje, con 120 frases en chino e inglés escritas para este proyecto y no usadas para ajustar el sistema:

| Positivo, negativo o neutro | Familia de emoción | Precisión en sarcasmo | Exhaustividad en sarcasmo |
|:-:|:-:|:-:|:-:|
| 80.0% | 77.5% | 86.7% | 54.2% |

El conjunto es pequeño y solo cubre texto, así que sirve para detectar regresiones y no como benchmark. Cuando Undersay dice sarcasmo suele acertar, pero todavía se le escapa casi la mitad. Puedes ejecutarlo tú:

```bash
.venv/bin/python scripts/evaluate.py tests/data/heldout.json --show
```

<a id="cloud"></a>

## Usar un modelo en la nube

El canal de lenguaje puede pedir una segunda opinión a OpenAI o Anthropic. Abre **Settings**, elige el proveedor y pega tu clave. La lectura local aparece al instante y se actualiza cuando llega la respuesta.

Solo se envía el texto de la frase y de hasta seis anteriores, nunca vídeo ni sonido. La clave se guarda en `.keys.json` en tu equipo y solo tú puedes leerla. Está desactivado por defecto y consume tu propia cuota.

## Usar los resultados

**More → Export record** guarda cada frase y cada momento en silencio como JSON:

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

También puedes grabar la página en vídeo o repasar cualquier frase fotograma a fotograma con sus indicios. Con Undersay en marcha, esto procesa un archivo desde la terminal:

```bash
node scripts/offline.mjs web/demos/heart.mp4 my-review
```

## Ten en cuenta

Undersay describe **lo que se expresa, no lo que alguien siente de verdad**. Los errores de transcripción, las voces superpuestas, la música, la mala luz y los rostros de perfil provocan lecturas equivocadas, y cada persona y cada cultura se expresa de forma distinta.

No lo uses para seleccionar candidatos, calificar a estudiantes o empleados, detectar mentiras ni diagnosticar a nadie. Pide permiso antes de grabar o analizar a alguien. En algunos lugares, como la UE, la ley restringe el reconocimiento de emociones en el trabajo y en las escuelas.

## Desarrollo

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

Dónde más ayuda hace falta: Linux y Windows, más idiomas y lecturas erróneas que se puedan reproducir. Consulta [CONTRIBUTING.md](../CONTRIBUTING.md).

## Cita

```bibtex
@software{undersay2026,
  title  = {Undersay: Real-Time Multimodal Emotion Analysis on a Personal Computer},
  author = {Fei, Hao},
  year   = {2026},
  url    = {https://github.com/UniCAE/StreamingEmotion}
}
```

Del mismo grupo: [Awesome-Affective-Computing](https://github.com/UniCAE/Awesome-Affective-Computing), un panorama de la computación afectiva intermodal.

## Licencia y agradecimientos

Código: [Apache-2.0](../LICENSE). Los modelos y los clips conservan sus propias condiciones, detalladas en [THIRD_PARTY.md](../THIRD_PARTY.md).

Creado con [Qwen3](https://github.com/QwenLM/Qwen3), [emotion2vec](https://github.com/ddlBoJack/emotion2vec), [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), [X-ASR](https://github.com/Gilgamesh-J/X-ASR), [3D-Speaker](https://github.com/modelscope/3D-Speaker), [MediaPipe](https://github.com/google-ai-edge/mediapipe), [OpenCV Zoo](https://github.com/opencv/opencv_zoo), [MLX](https://github.com/ml-explore/mlx). La vista fotograma a fotograma se inspiró en [micro-expression-hud](https://github.com/xuwan8740-source/micro-expression-hud).

<p align="center"><a href="https://star-history.com/#UniCAE/StreamingEmotion&Date"><img src="https://api.star-history.com/svg?repos=UniCAE/StreamingEmotion&type=Date" width="600" alt="Star history"></a></p>
