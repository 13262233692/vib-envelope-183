import requests

r = requests.post(
    'http://127.0.0.1:5001/api/upload',
    files={'file': open(r'd:\SOLO-5\vib-envelope-183\test_multichannel.csv', 'rb')}
)
print('Upload status:', r.status_code)
upload_data = r.json()
print('Columns:', upload_data['columns'])
print('Rows:', upload_data['rowCount'])

print('\n=== Multichannel Analysis ===')
r = requests.post('http://127.0.0.1:5001/api/analyze', json={
    'filename': 'test_multichannel.csv',
    'timeCol': 0,
    'accelCol': 1,
    'horizontalCol': 1,
    'verticalCol': 2,
    'rpm': 1800,
    'bearingParams': {'ballCount': 9, 'ballDiameter': 7.94, 'pitchDiameter': 33.5, 'contactAngle': 0},
    'filterParams': {'lowFreq': 500, 'highFreq': 4000, 'order': 4},
    'window': 'hann'
})
d = r.json()

print('isMultiChannel:', d.get('isMultiChannel'))
print()

print('=== Rotor Analysis ===')
ra = d.get('rotorAnalysis', {})
print('Rotating freq:', ra.get('rotatingFreq'), 'Hz')
print('1x amplitude:', ra.get('amplitude1x'))
print('2x amplitude:', ra.get('amplitude2x'))
print('3x amplitude:', ra.get('amplitude3x'))
print('Overall RMS:', ra.get('overallRms'))
print('1x/overall ratio:', ra.get('ratio_1x_overall'))
print('2x/1x ratio:', ra.get('ratio_2x_1x'))
print()

print('=== Ellipse Fit ===')
ef = ra.get('ellipseFit', {})
print('Major axis:', ef.get('majorAxis'))
print('Minor axis:', ef.get('minorAxis'))
print('Axis ratio:', ef.get('axisRatio'))
print('Angle:', ef.get('angle'), 'deg')
print()

print('=== Rotor Assessment ===')
ras = d.get('rotorAssessment', {})
print('Imbalance severity:', ras.get('imbalanceSeverity'))
print('Misalignment severity:', ras.get('misalignmentSeverity'))
print('Looseness severity:', ras.get('loosenessSeverity'))
rs = ras.get('rotorSummary', {})
print('Dominant component:', rs.get('dominantComponent'))
print('Orbit shape:', rs.get('orbitShape'))
print('Likely faults:', rs.get('likelyFault'))
print()

print('=== Channel Correlation ===')
cc = d.get('channelCorrelation', {})
print('Correlation coefficient:', cc.get('correlationCoeff'))
print('Max cross-correlation:', cc.get('maxCrossCorrelation'))
print('Time lag:', cc.get('timeLagMs'), 'ms')

print()
print('=== Expected Diagnosis ===')
print('Data contains 1x (imbalance) and 2x (misalignment) components')
print('Expected: imbalance + misalignment warning or danger')
