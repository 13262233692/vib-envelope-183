import requests

r = requests.post('http://127.0.0.1:5001/api/upload', files={'file': open(r'd:\SOLO-5\vib-envelope-183\test_vibration.csv', 'rb')})
print('上传:', r.status_code)

for window_type in ['none', 'hann', 'hamming', 'blackman']:
    print(f'\n=== {window_type.upper()} 窗 ===')
    r = requests.post('http://127.0.0.1:5001/api/analyze', json={
        'filename': 'test_vibration.csv',
        'timeCol': 0,
        'accelCol': 1,
        'rpm': 1800,
        'bearingParams': {'ballCount': 9, 'ballDiameter': 7.94, 'pitchDiameter': 33.5, 'contactAngle': 0},
        'filterParams': {'lowFreq': 500, 'highFreq': 4000, 'order': 4},
        'window': window_type
    })
    d = r.json()
    print('特征频率:', d['characteristicFreqs'])
    print('匹配峰值数量:', len(d['matchedPeaks']))
    print('峰值列表:')
    for p in d['matchedPeaks']:
        print('  %s%dx: %.2fHz, 幅值=%.6f' % (p['type'], p['harmonic'], p['freq'], p['magnitude']))
    print('评估:', d['faultAssessment'])
