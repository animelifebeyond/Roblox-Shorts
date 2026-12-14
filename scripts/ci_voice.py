"""Free text-to-speech narration for the GitHub render (edge-tts, no account or key needed).
usage: python scripts/ci_voice.py <script.txt> <out.wav> [--voice en-US-GuyNeural] [--rate +20%]
Writes a 48 kHz mono wav. The reference narrator is fast (about 188 words per minute), so the default rate is +20%."""
import sys, asyncio, subprocess, tempfile, os
import edge_tts, imageio_ffmpeg

a = sys.argv[1:]
src, out = a[0], a[1]
voice = a[a.index("--voice") + 1] if "--voice" in a else "en-US-GuyNeural"
rate = a[a.index("--rate") + 1] if "--rate" in a else "+20%"
text = " ".join(open(src, encoding="utf-8").read().split())
mp3 = tempfile.mktemp(suffix=".mp3")
asyncio.run(edge_tts.Communicate(text, voice, rate=rate).save(mp3))
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", "-i", mp3, "-ac", "1", "-ar", "48000", out], check=True)
os.remove(mp3)
print(f"wrote {out} ({voice}, rate {rate})")
