import numpy as np

np.random.seed(42)

fs = 12000
duration = 2.0
t = np.arange(0, duration, 1.0 / fs)
rpm = 1800
fr = rpm / 60.0

ball_count = 9
ball_diameter = 7.94
pitch_diameter = 33.5
contact_angle = 0.0
theta = np.radians(contact_angle)
d_ratio = ball_diameter / pitch_diameter

bpfi = (ball_count / 2.0) * fr * (1.0 + d_ratio * np.cos(theta))
bpfo = (ball_count / 2.0) * fr * (1.0 - d_ratio * np.cos(theta))

signal = np.random.randn(len(t)) * 0.5

for h in range(1, 4):
    signal += 0.8 / h * np.sin(2 * np.pi * bpfi * h * t + np.random.rand() * np.pi)

for h in range(1, 3):
    signal += 0.4 / h * np.sin(2 * np.pi * bpfo * h * t + np.random.rand() * np.pi)

signal += 2.0 * np.sin(2 * np.pi * 50 * t)
signal += 1.0 * np.sin(2 * np.pi * 150 * t)

carrier = np.sin(2 * np.pi * 3000 * t)
modulated = carrier * (1 + 0.3 * np.sin(2 * np.pi * bpfi * t))
signal += modulated * 1.5

data = np.column_stack([t, signal])
header = "Time(s),Acceleration(g)"
np.savetxt('test_vibration.csv', data, delimiter=',', header=header, comments='', fmt='%.8f,%.6f')
print(f"Generated test CSV: fs={fs}Hz, duration={duration}s, BPFI={bpfi:.2f}Hz, BPFO={bpfo:.2f}Hz")
print(f"Total samples: {len(t)}")
