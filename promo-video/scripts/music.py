"""Original score and sound effects, made from plain oscillators and noise, so there is nothing to license.
Usage: python music.py <output folder>. Needs numpy and soundfile.

120 bpm: a beat is half a second and all scenes start on one (0, 5, 10, 15, 20, 24, 27, 34 s)."""
import sys
import numpy as np
import soundfile as sf

SR = 48000
rng = np.random.default_rng(7)
out = sys.argv[1]
DUR = 40.0


def T(length):
    return np.arange(int(length * SR)) / SR


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def band(x, low=None, high=None):
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.ones(len(f))
    if high:
        g = g / np.sqrt(1 + (f / high) ** 6)
    if low:
        g = g * np.sqrt((f / low) ** 6 / (1 + (f / low) ** 6))
    return np.fft.irfft(X * (g[:, None] if x.ndim == 2 else g), len(x), axis=0)


def noise(length, low, high):
    return band(rng.normal(size=int(length * SR)), low, high)


def fade(y, a=0.004, r=0.03):
    t = np.arange(len(y)) / SR
    return y * np.minimum(1, t / a) * np.minimum(1, (len(y) / SR - t) / r)


# Instruments
def kalimba(m, length=1.8):
    t, f = T(length), hz(m)
    return fade(np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 24))


def bell(m, length=2.4):
    t, f = T(length), hz(m)
    return fade(sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 2.2), (2, 0.5, 3), (3.01, 0.22, 5), (4.2, 0.1, 9))))


def strings(m, length=0.24):
    """A short pluck with a brighter edge"""
    t, f = T(length), hz(m)
    y = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 9))
    return fade(band(y, None, 2600) * np.exp(-t * 11), 0.003)


def bass(m, length=0.42):
    t, f = T(length), hz(m)
    return fade(np.tanh(1.5 * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t))) * np.exp(-t * 3), 0.006, 0.06)


def pad(notes, length, attack=0.8):
    t = T(length)
    y = np.zeros((len(t), 2))
    for m in notes:
        for d, side in ((-0.05, 0), (0.06, 1), (0.01, 0), (-0.01, 1)):
            f = hz(m + d)
            y[:, side] += sum(np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6)) / k**1.8 for k in (1, 2, 3))
    return y * (np.minimum(1, t / attack) * np.minimum(1, (length - t) / 1.0))[:, None] / len(notes) / 2


def kick():
    t = T(0.32)
    return fade(np.sin(2 * np.pi * (48 * t + 5.5 * (1 - np.exp(-t * 32)))) * np.exp(-t * 11), 0.002)


def clap():
    t = T(0.2)
    return noise(0.2, 900, 5200) * (np.exp(-t * 34) + 0.6 * np.exp(-np.abs(t - 0.012) * 260))


def shaker(length=0.06):
    t = T(length)
    return fade(noise(length, 6000, 13000) * np.exp(-t * 60), 0.006, 0.01)


mix = np.zeros((int(DUR * SR), 2))
drums = np.zeros_like(mix)


def add(y, at, gain=1.0, pan=0.0, to=None):
    to = mix if to is None else to
    i = int(at * SR)
    if y.ndim == 1:
        y = np.stack([y * np.sqrt((1 - pan) / 2), y * np.sqrt((1 + pan) / 2)], 1)
    y = y[: max(0, len(to) - i)]
    to[i : i + len(y)] += y * gain


# 0 to 5 s: night. A small, curious question that never gets its answer
add(pad([50, 57, 62, 65], 5.6), 0, 0.34)
for m, at in ((74, 0.5), (77, 1.0), (76, 1.5), (69, 2.5), (72, 3.0), (74, 3.5), (77, 4.5)):
    add(kalimba(m), at, 0.26, 0.3 * np.sin(m))

# 5 to 10 s: too much at once. The pulse doubles, notes rub against each other, everything climbs
add(pad([46, 53, 58, 62], 2.9, 0.4), 5, 0.34)
add(pad([45, 52, 57, 61, 64], 2.7, 0.4), 7.5, 0.40)
t = 5.0
while t < 9.75:
    late = t >= 7.5
    n = int(round((t - 5) * 4))
    add(strings(([58, 65, 62, 64] if not late else [57, 64, 61, 67])[n % 4] + (12 if n % 8 > 5 else 0)), t, 0.16 + 0.03 * (t - 5), 0.5 * (-1) ** n)
    add(shaker(0.03), t, 0.10 + 0.03 * (t - 5), 0.2, drums)
    if n % 2 == 0:
        add(bass(34 if not late else 33, 0.3), t, 0.20 + 0.02 * (t - 5))
    t += 0.25
r = T(1.5)
add(fade(noise(1.5, 700, 6000) * (r / 1.5) ** 2.6, 0.01, 0.02), 8.45, 0.30, 0, drums)  # the breath before the sunrise

# 10 to 34 s: day. D major, two seconds a chord, one more layer with each scene
CHORDS = [[50, 57, 62, 66], [45, 57, 61, 64], [47, 54, 62, 66], [43, 55, 59, 62]]
ROOTS = [38, 33, 35, 31]
TUNE = {0: [(0, 78), (0.75, 76), (1.0, 74), (1.5, 81)], 1: [(0, 76), (0.75, 74), (1.0, 73), (1.5, 69)], 2: [(0, 74), (0.75, 73), (1.0, 74), (1.5, 78)], 3: [(0, 79), (0.75, 78), (1.0, 74), (1.5, 76)]}
sun = T(1.8)
add(fade(noise(1.8, 2500, 12000) * np.exp(-sun * 2.6), 0.003, 0.2), 10, 0.14, 0, drums)
add(np.sin(2 * np.pi * (40 * sun + 3 * (1 - np.exp(-sun * 18)))) * np.exp(-sun * 3), 10, 0.5, 0, drums)
for b in range(12):
    at, c = 10 + b * 2, b % 4
    if b == 11:
        c = 0  # stays home on the summit
    chord = CHORDS[c]
    add(pad(chord, 2.9, 0.25 if b == 0 else 0.5), at, 0.34)
    for k in range(8):
        add(kalimba(chord[[0, 2, 1, 3, 2, 3, 1, 2][k]] + 12), at + k * 0.25, 0.15 if k % 4 == 0 else 0.10, 0.45 * (-1) ** k)
    for k, off in enumerate((0, 0.75, 1.0, 1.75)):
        add(bass(ROOTS[c] + (12 if k == 3 else 0)), at + off, 0.30 if at >= 14 else 0.22)
    for k in range(4):
        beat = at + k * 0.5
        if at >= 12:
            add(kick(), beat, 0.46 if k % 2 == 0 else 0.30, 0, drums)
        if at >= 14 and k % 2 == 1:
            add(clap(), beat, 0.13, 0.1, drums)
        if at >= 14:
            add(shaker(), beat, 0.09, -0.3, drums)
            add(shaker(), beat + 0.25, 0.17, 0.3, drums)
    if at >= 16 or b == 0:
        for off, m in TUNE[c]:
            add(bell(m), at + off, 0.13 if at < 24 else 0.17, 0.15)
            if at >= 28:
                add(bell(m + 12), at + off, 0.05, -0.3)

# 34 to 40 s: home. The night's question comes back and is answered
add(pad([38, 50, 57, 62, 66, 69], 6, 0.3), 34, 0.44)
add(kick(), 34, 0.5, 0, drums)
add(bass(38, 1.6), 34, 0.34)
for m, at in ((74, 34.5), (78, 35.0), (76, 35.5), (81, 36.0), (86, 36.5), (81, 37.5), (86, 38.0)):
    add(bell(m, 3), at, 0.17, 0.2 * np.sin(m))
    add(kalimba(m - 12), at, 0.13, -0.2)

wet = np.zeros_like(mix)
for d, g in ((0.029, 0.26), (0.047, 0.24), (0.083, 0.2), (0.127, 0.16), (0.191, 0.12), (0.277, 0.08), (0.375, 0.10)):
    n = int(d * SR)
    wet[n:] += mix[:-n, ::-1] * g
total = band(mix + wet, 28, 9000) + drums
t = np.arange(len(total)) / SR
total *= (np.minimum(1, t / 0.15) * np.minimum(1, (DUR - t) / 1.8))[:, None]
total = np.tanh(total / np.abs(total).max() * 1.7)
sf.write(f'{out}/music.wav', total / np.abs(total).max() * 0.8, SR, subtype='PCM_16')


# Sound effects, tuned to the key of the music
def save(name, y, peak=0.6):
    sf.write(f'{out}/{name}.wav', y / np.abs(y).max() * peak, SR, subtype='PCM_16')


def place(length, parts):
    y = np.zeros(int(length * SR))
    for part, at, gain in parts:
        i = int(at * SR)
        part = part[: len(y) - i]
        y[i : i + len(part)] += part * gain
    return y


def tap(f, decay=160, body=0.5):
    x = T(0.08)
    return fade(np.sin(2 * np.pi * f * x) * np.exp(-x * decay) * body + noise(0.08, 1200, 7000) * np.exp(-x * 380) * 0.5, 0.001)


for i, m in enumerate((74, 77, 81, 86, 89), 1):  # words and stops popping up
    x = T(0.2)
    f = hz(m)
    save(f'pop{i}', fade(np.sin(2 * np.pi * (f * x - f * 0.35 * np.exp(-x * 45) / 45)) * np.exp(-x * 24)), 0.5)
for i, m in enumerate((65, 64, 61), 1):  # question marks: each one slides up like a "huh?"
    x = T(0.26)
    f = hz(m)
    save(f'huh{i}', fade(np.sin(2 * np.pi * (f * x + f * 1.1 * x**2)) * np.sin(np.pi * x / 0.26)), 0.5)
save('keys', place(1.1, [(tap(rng.uniform(1700, 2300), 210), at + rng.uniform(0, 0.02), rng.uniform(0.6, 1)) for at in (0, 0.11, 0.2, 0.34, 0.43, 0.58, 0.66, 0.75, 0.93)]), 0.8)
save('click', place(0.16, [(tap(1500), 0, 1), (tap(2100), 0.07, 0.55)]), 0.95)
x = T(0.62)
save('whoosh', fade(noise(0.62, 250, 2200) * np.sin(np.pi * (x / 0.62) ** 0.8) ** 2), 0.95)
x = T(0.42)
save('slide', fade(noise(0.42, 900, 5200) * np.sin(np.pi * x / 0.42) ** 1.6 * (0.75 + 0.25 * np.sin(2 * np.pi * 23 * x))), 0.95)
x = T(0.22)
save('card', place(0.24, [(fade(np.sin(2 * np.pi * (120 * x + 2 * (1 - np.exp(-x * 40)))) * np.exp(-x * 26)), 0, 1), (noise(0.22, 1000, 5000) * np.exp(-x * 55), 0, 0.6)]), 0.55)
save('scroll', place(0.95, [(tap(900 + 40 * k, 260, 0.8), 0.95 * (k / 11) ** 1.35, 0.9 - 0.05 * k) for k in range(11)]), 0.7)
save('steps', place(1.0, [(fade(np.sin(2 * np.pi * (170 + 25 * (k % 2)) * T(0.09)) * np.exp(-T(0.09) * 55)) + noise(0.09, 500, 2600) * np.exp(-T(0.09) * 75) * 0.7, k * 0.2, 1) for k in range(4)]), 0.5)
x = T(0.7)
save('pencil', fade(noise(0.7, 2200, 7500) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 5 * x))) * np.sin(np.pi * x / 0.7) ** 0.6, 0.02, 0.1), 0.7)
save('step1', bell(78, 1.4), 0.5)
save('step2', place(1.8, [(bell(78, 1.6), 0, 1), (bell(81, 1.6), 0.09, 1)]), 0.5)
save('success', place(3, [(bell(m, 2.6), k * 0.085, 1) for k, m in enumerate((74, 78, 81, 86, 90))] + [(fade(noise(1.4, 7000, 14000) * np.exp(-T(1.4) * 4)), 0.3, 0.12)]), 0.6)
save('logo', place(3, [(bell(m, 2.8), k * 0.03, 1) for k, m in enumerate((74, 81, 86, 90))]), 0.55)
