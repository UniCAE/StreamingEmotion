"""Cut the example clips from their original sources into web/demos.

The list, with source pages and licences, is web/demos/list.json. Ten clips come with the
repository, setup.sh cuts two more, and the page hides whatever is missing. Wikimedia refuses many
small requests, so each film is fetched once, whole, and removed after cutting (about 3 GB
in total, one film at a time). Clips that exist are kept; pass ids to cut those again.
    python scripts/demos.py [--films DIR] [id ...]     DIR keeps the films for next time
"""
import json
import re
import subprocess
import sys
import tempfile
import time
from itertools import groupby
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "web/demos"
(ROOT.parents[1] / ".cache").mkdir(exist_ok=True)
FF = ["ffmpeg", "-v", "error", "-y"]


def fetch(url, folder):
    path = folder / re.sub(r"[^\w.-]", "_", url.rsplit("/", 1)[1])[-80:]
    if not path.is_file():
        part = path.with_suffix(".part")
        subprocess.run(["curl", "-fL", "--progress-bar", "-A", "demo-video-finder/1.0", "-o", str(part), url], check=True)
        part.rename(path)
        if "wikimedia" in url:
            time.sleep(15)
    return path


def bars(path, start, seconds):
    """Black borders shrink the face the detector sees, so find and drop them."""
    log = subprocess.run(["ffmpeg", "-ss", str(start), "-t", str(seconds), "-i", str(path), "-vf", "cropdetect=28:2:0",
                          "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
    found = re.findall(r"crop=(\d+:\d+:\d+:\d+)", log)
    return f"crop={found[-1]}," if found else ""


def cut(clip, film):
    target, start, seconds = ROOT / f'{clip["id"]}.mp4', clip["cut"]["at"], clip["seconds"]
    crop = bars(film, start, seconds) if clip["cut"].get("crop") else ""
    subprocess.run([*FF, "-ss", str(start), "-t", str(seconds), "-i", str(film),
                    "-vf", crop + "scale='trunc(min(1280,iw)/2)*2':-2,format=yuv420p",
                    "-af", f"afade=t=in:d=0.08,afade=t=out:st={seconds - .15}:d=0.15",
                    "-c:v", "libx264", "-crf", "24", "-preset", "slow", "-c:a", "aac", "-b:a", "160k", "-ac", "2",
                    "-movflags", "+faststart", str(target)], check=True)
    subprocess.run([*FF, "-ss", str(clip.get("cover", seconds / 3)), "-i", str(target), "-frames:v", "1",
                    "-vf", "scale=640:-2", "-q:v", "4", str(target.with_suffix(".jpg"))], check=True)


args = sys.argv[1:]
keep = Path(args.pop(args.index("--films") + 1)) if "--films" in args else None
wanted = [a for a in args if not a.startswith("--")]
clips = [c for c in json.loads((ROOT / "list.json").read_text())
         if c["id"] in wanted or not wanted and not (ROOT / f'{c["id"]}.mp4').is_file()]
with tempfile.TemporaryDirectory(dir=ROOT.parents[1] / ".cache") as scratch:
    for url, group in groupby(sorted(clips, key=lambda c: c["cut"]["url"]), key=lambda c: c["cut"]["url"]):
        try:
            film = fetch(url, keep or Path(scratch))
        except subprocess.CalledProcessError:
            print("Could not fetch " + url + "\nThe server may be limiting requests. Try again in ten minutes.", flush=True)
            continue
        for clip in group:
            cut(clip, film)
            print(clip["id"], clip["title"]["en"], flush=True)
        if not keep:
            film.unlink()
