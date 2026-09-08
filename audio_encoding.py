"""Shared OmniVoice MP3 profile for generation, cleanup and device packaging."""
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

OMNIVOICE_MP3_OPTIONS = ("-map_metadata", "-1", "-ac", "1", "-ar", "24000",
                         "-codec:a", "libmp3lame", "-b:a", "32k")


def write_omnivoice_mp3(source: Path, target: Path, *, ffmpeg: str = "ffmpeg") -> bool:
    """Copy matching MP3s unchanged; atomically encode other inputs. Supports in-place use."""
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries",
        "stream=codec_name,bit_rate,sample_rate,channels", "-of", "json", str(source)
    ]))
    stream = next(iter(probe.get("streams", [])), {})
    matches = (stream.get("codec_name") == "mp3" and str(stream.get("bit_rate")) == "32000"
               and str(stream.get("sample_rate")) == "24000" and stream.get("channels") == 1)
    target.parent.mkdir(parents=True, exist_ok=True)
    if matches:
        if source.resolve() != target.resolve():
            shutil.copy2(source, target)
        return False
    with tempfile.TemporaryDirectory(prefix=".mp3-encoding-", dir=target.parent) as temporary:
        encoded = Path(temporary) / "audio.mp3"
        subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(source),
                        "-vn", *OMNIVOICE_MP3_OPTIONS, str(encoded)], check=True)
        if not encoded.is_file() or encoded.stat().st_size == 0:
            raise RuntimeError(f"MP3 encoding produced no audio for {source}")
        encoded.replace(target)
    return True
