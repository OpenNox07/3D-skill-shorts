#!/usr/bin/env python3
"""Exact gated-RMS audio mixer for 3D-skill-shorts (Audio-Short Route).

Locks the music bed to 50 % (-6.0 dB) of the voice's gated RMS level and
caps SFX at <= 50 % (-6.0 dB) gated RMS with peaks capped at 0.7x the voice peak.
No ducking or dynamic compression is applied — only linear scaling so the
voice/music/SFX ratio stays exact across the entire short.

Usage:
  python mix.py <voice.mp3|wav> <music.wav> <sfx.wav> [--out mix_raw.wav]
                [--music-ratio 0.5] [--sfx-ratio 0.5] [--sfx-peak-ratio 0.7]
"""
import argparse
import os
import subprocess
import sys
import wave
import numpy as np

SR = 48000


def load_mono(path: str, sr: int = SR) -> np.ndarray:
    if not os.path.exists(path):
        raise SystemExit(f"Missing audio file: {path}")
    cmd = [
        "ffmpeg", "-v", "error", "-i", path,
        "-ac", "1", "-ar", str(sr), "-f", "f32le", "-",
    ]
    res = subprocess.run(cmd, capture_output=True)
    if res.returncode != 0:
        raise SystemExit(f"ffmpeg failed on {path}: {res.stderr.decode(errors='ignore')}")
    return np.frombuffer(res.stdout, dtype=np.float32).copy()


def gated_rms(sig: np.ndarray, sr: int = SR, win_ms: float = 50.0, rel_db: float = -24.0) -> float:
    """Compute RMS over active frames above an energy gate relative to peak frame."""
    if sig.size == 0:
        return 0.0
    win = max(1, int(sr * win_ms / 1000.0))
    n = (sig.size // win) * win
    if n == 0:
        return float(np.sqrt(np.mean(sig ** 2)))
    frames = sig[:n].reshape(-1, win)
    rms_f = np.sqrt(np.mean(frames ** 2, axis=1))
    peak_rms = float(np.max(rms_f))
    if peak_rms <= 1e-9:
        return 0.0
    # Absolute floor (-60 dBFS) prevents noise-only stems from inflating the gate
    gate = max(1e-3, peak_rms * (10.0 ** (rel_db / 20.0)))
    active = frames[rms_f >= gate]
    if active.size == 0:
        return float(np.sqrt(np.mean(sig ** 2)))
    return float(np.sqrt(np.mean(active ** 2)))


def to_db(ratio: float) -> str:
    if ratio <= 1e-9:
        return "-inf dB"
    return f"{20.0 * np.log10(ratio):+.2f} dB"


def fit_length(sig: np.ndarray, target_n: int) -> np.ndarray:
    out = np.zeros(target_n, dtype=np.float32)
    n = min(target_n, sig.size)
    out[:n] = sig[:n]
    return out


def save_wav(path: str, sig: np.ndarray, sr: int = SR) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    pcm = (np.clip(sig, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def main() -> None:
    ap = argparse.ArgumentParser(description="Exact gated-RMS mixer (no ducking/compression).")
    ap.add_argument("voice", help="Voiceover file (mp3/wav/m4a)")
    ap.add_argument("music", help="Music stem (wav)")
    ap.add_argument("sfx", help="SFX stem (wav)")
    ap.add_argument("--out", default="mix_raw.wav", help="Output mixed WAV (default: mix_raw.wav)")
    ap.add_argument("--music-ratio", type=float, default=0.5, help="Music gated RMS ratio vs voice (default: 0.5 = -6.0 dB)")
    ap.add_argument("--sfx-ratio", type=float, default=0.5, help="Max SFX gated RMS ratio vs voice (default: 0.5 = -6.0 dB)")
    ap.add_argument("--sfx-peak-ratio", type=float, default=0.7, help="Max SFX peak ratio vs voice peak (default: 0.7)")
    args = ap.parse_args()

    voice = load_mono(args.voice)
    if voice.size == 0:
        raise SystemExit("Voiceover is empty.")
    n = voice.size
    music = fit_length(load_mono(args.music), n)
    sfx = fit_length(load_mono(args.sfx), n)

    v_rms = gated_rms(voice)
    v_peak = float(np.max(np.abs(voice)))
    if v_rms <= 1e-9 or v_peak <= 1e-9:
        raise SystemExit("Voiceover appears silent.")

    # Scale music linearly to exact target ratio of voice gated RMS
    m_rms = gated_rms(music)
    m_gain = (v_rms * args.music_ratio / m_rms) if m_rms > 1e-9 else 0.0
    music_scaled = music * m_gain

    # Scale SFX linearly to stay <= target RMS ratio AND <= target peak ratio
    s_rms = gated_rms(sfx)
    s_peak = float(np.max(np.abs(sfx)))
    s_gain = 0.0
    if s_rms > 1e-9 and s_peak > 1e-9:
        s_gain = min(v_rms * args.sfx_ratio / s_rms, v_peak * args.sfx_peak_ratio / s_peak)
    sfx_scaled = sfx * s_gain

    # Sum with one linear safety gain so nothing clips before finish.sh loudness norm
    mix = voice + music_scaled + sfx_scaled
    fade = min(n, int(0.03 * SR))
    if fade > 0:
        mix[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)

    mix_peak = float(np.max(np.abs(mix)))
    headroom_gain = (0.98 / mix_peak) if mix_peak > 0.98 else 1.0
    mix *= headroom_gain

    save_wav(args.out, mix)

    # Report measured ratios (invariance check: single linear gain preserves ratios)
    m_out_rms = gated_rms(music_scaled)
    s_out_rms = gated_rms(sfx_scaled)
    s_out_peak = float(np.max(np.abs(sfx_scaled)))
    print(f"wrote {args.out} ({n / SR:.2f} s, {SR} Hz mono)")
    print(f"  voice : gated RMS {to_db(v_rms):>8} | peak {to_db(v_peak):>8}")
    print(f"  music : {to_db(m_out_rms / v_rms):>8} vs voice ({(m_out_rms / v_rms) * 100:.1f} %, target {args.music_ratio * 100:.1f} %)")
    print(f"  sfx   : {to_db(s_out_rms / v_rms):>8} vs voice ({(s_out_rms / v_rms) * 100:.1f} %) | peak {s_out_peak / v_peak:.2f}x voice peak (cap {args.sfx_peak_ratio:.2f}x)")
    if headroom_gain < 1.0:
        print(f"  linear safety gain: {to_db(headroom_gain)} (no compression/ducking)")


if __name__ == "__main__":
    main()
