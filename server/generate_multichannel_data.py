import numpy as np

np.random.seed(42)

fs = 12000
duration = 2.0
t = np.arange(0, duration, 1.0 / fs)
rpm = 1800
fr = rpm / 60.0

amp_1x = 2.5
amp_2x = 1.2

phase_diff = np.pi / 3

noise_level = 0.3

phase_x = 0.2 * np.sin(2 * np.pi * fr * t + np.random.rand() * 2 * np.pi)
phase_y = 0.2 * np.sin(2 * np.pi * fr * t + np.random.rand() * 2 * np.pi + phase_diff)

x_signal = (
    amp_1x * np.sin(2 * np.pi * fr * t)
    + amp_2x * np.sin(2 * np.pi * 2 * fr * t + phase_diff)
    + noise_level * np.random.randn(len(t))
    + phase_x
)

y_signal = (
    0.8 * amp_1x * np.sin(2 * np.pi * fr * t + phase_diff)
    + 1.5 * amp_2x * np.sin(2 * np.pi * 2 * fr * t)
    + noise_level * np.random.randn(len(t))
    + phase_y
)

data = np.column_stack([t, x_signal, y_signal])

header = "Time(s),Horizontal(g),Vertical(g)"

np.savetxt(
    r"d:\SOLO-5\vib-envelope-183\test_multichannel.csv",
    data,
    delimiter=",",
    header=header,
    comments="",
    fmt="%.8f,%.6f,%.6f",
)

print(f"Generated multichannel test CSV created")
print(f"fs = %d Hz, duration = %.1fs, fr = %.2f Hz" % (fs, duration, fr))
print(f"1x amplitude (不平衡分量: x=%.3f, y=%.3f" % (amp_1x, 0.8 * amp_1x))
print(f"2x amplitude (不对中分量): x=%.3f, y=%.3f" % (amp_2x, 1.5 * amp_2x))
print(f"Phase difference between 2x components: %.1f deg" % np.degrees(phase_diff))
print(f"Expected orbit shape: elliptical (imbalance + misalignment)")
