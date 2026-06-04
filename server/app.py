import os
import sys
import csv
import tempfile
import json
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from signal_processing import (
    compute_characteristic_frequencies,
    bandpass_filter,
    compute_envelope,
    compute_envelope_spectrum,
    find_matched_peaks,
    assess_fault_severity,
    downsample_for_display,
    analyze_rotor_faults,
    assess_rotor_fault_severity,
    compute_channel_correlation,
)

app = Flask(__name__)
CORS(app)

UPLOAD_DIR = tempfile.mkdtemp()
uploaded_files = {}

BEARING_PRESETS = [
    {"name": "SKF 6205", "ballCount": 9, "ballDiameter": 7.94, "pitchDiameter": 33.5, "contactAngle": 0},
    {"name": "SKF 6206", "ballCount": 9, "ballDiameter": 9.52, "pitchDiameter": 38.5, "contactAngle": 0},
    {"name": "SKF 6208", "ballCount": 9, "ballDiameter": 11.9, "pitchDiameter": 46.0, "contactAngle": 0},
    {"name": "SKF 6308", "ballCount": 8, "ballDiameter": 13.0, "pitchDiameter": 52.0, "contactAngle": 0},
    {"name": "SKF 22220 E", "ballCount": 10, "ballDiameter": 14.288, "pitchDiameter": 72.0, "contactAngle": 15},
    {"name": "NTN NU205", "ballCount": 11, "ballDiameter": 7.5, "pitchDiameter": 39.0, "contactAngle": 0},
    {"name": "FAG 6210", "ballCount": 10, "ballDiameter": 9.52, "pitchDiameter": 52.0, "contactAngle": 0},
]


def parse_csv(filepath):
    with open(filepath, 'r', encoding='utf-8-sig') as f:
        reader = csv.reader(f)
        rows = list(reader)

    if not rows:
        return None

    has_header = False
    try:
        float(rows[0][0].strip())
    except ValueError:
        has_header = True

    columns = rows[0] if has_header else [f"Col_{i}" for i in range(len(rows[0]))]
    data_start = 1 if has_header else 0

    numeric_data = []
    for row in rows[data_start:]:
        try:
            numeric_row = [float(v.strip()) for v in row]
            numeric_data.append(numeric_row)
        except (ValueError, IndexError):
            continue

    return columns, numeric_data


@app.route('/api/bearing-presets', methods=['GET'])
def get_bearing_presets():
    return jsonify(BEARING_PRESETS)


@app.route('/api/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']
    if not file.filename.endswith('.csv'):
        return jsonify({'error': 'Only CSV files are supported'}), 400

    filename = file.filename
    filepath = os.path.join(UPLOAD_DIR, filename)
    file.save(filepath)

    result = parse_csv(filepath)
    if result is None:
        os.remove(filepath)
        return jsonify({'error': 'Failed to parse CSV'}), 400

    columns, numeric_data = result

    suggested_time_col = 0
    suggested_accel_col = 1 if len(columns) > 1 else 0

    sample_data = numeric_data[:100]
    sample_list = [list(map(float, row)) for row in sample_data]

    uploaded_files[filename] = filepath

    return jsonify({
        'filename': filename,
        'columns': columns,
        'rowCount': len(numeric_data),
        'sampleData': sample_list,
        'suggestedTimeCol': suggested_time_col,
        'suggestedAccelCol': suggested_accel_col,
    })


@app.route('/api/analyze', methods=['POST'])
def analyze():
    data = request.get_json()
    filename = data.get('filename')
    time_col = data.get('timeCol', 0)
    accel_col = data.get('accelCol', 1)
    horizontal_col = data.get('horizontalCol')
    vertical_col = data.get('verticalCol')
    rpm = data.get('rpm', 1800)
    bearing_params = data.get('bearingParams', {})
    filter_params = data.get('filterParams', {})
    window = data.get('window', 'hann')

    if filename not in uploaded_files:
        return jsonify({'error': 'File not found. Please upload again.'}), 400

    filepath = uploaded_files[filename]
    result = parse_csv(filepath)
    if result is None:
        return jsonify({'error': 'Failed to re-parse CSV'}), 500

    columns, numeric_data = result
    data_array = np.array(numeric_data)

    time_data = data_array[:, time_col]
    accel_data = data_array[:, accel_col]

    dt = np.mean(np.diff(time_data))
    sample_rate = 1.0 / dt

    ball_count = bearing_params.get('ballCount', 9)
    ball_diameter = bearing_params.get('ballDiameter', 7.94)
    pitch_diameter = bearing_params.get('pitchDiameter', 33.5)
    contact_angle = bearing_params.get('contactAngle', 0)

    char_freqs = compute_characteristic_frequencies(
        rpm, ball_count, ball_diameter, pitch_diameter, contact_angle
    )

    low_freq = filter_params.get('lowFreq', 500)
    high_freq = filter_params.get('highFreq', 4000)
    order = filter_params.get('order', 4)

    filtered_data = bandpass_filter(accel_data, low_freq, high_freq, sample_rate, order)
    envelope = compute_envelope(filtered_data)
    spec_freqs, spec_mags = compute_envelope_spectrum(envelope, sample_rate, window)

    matched = find_matched_peaks(spec_freqs, spec_mags, char_freqs)
    assessment = assess_fault_severity(matched, char_freqs, spec_mags)

    max_spectrum_freq = min(high_freq * 2, sample_rate / 2)
    spec_mask = spec_freqs <= max_spectrum_freq

    ds_original_t = downsample_for_display(time_data, 2000)
    ds_original_a = downsample_for_display(accel_data, 2000)
    ds_envelope_a = downsample_for_display(envelope, 2000)
    ds_filtered_a = downsample_for_display(filtered_data, 2000)
    ds_spec_f = spec_freqs[spec_mask]
    ds_spec_m = spec_mags[spec_mask]

    response = {
        'originalWaveform': {
            'time': ds_original_t.tolist(),
            'amplitude': ds_original_a.tolist(),
        },
        'filteredWaveform': {
            'time': ds_original_t.tolist(),
            'amplitude': ds_filtered_a.tolist(),
        },
        'envelopeWaveform': {
            'time': ds_original_t.tolist(),
            'amplitude': ds_envelope_a.tolist(),
        },
        'envelopeSpectrum': {
            'frequency': ds_spec_f.tolist(),
            'magnitude': ds_spec_m.tolist(),
        },
        'characteristicFreqs': char_freqs,
        'matchedPeaks': matched,
        'sampleRate': round(sample_rate, 2),
        'faultAssessment': assessment,
        'isMultiChannel': False,
    }

    if horizontal_col is not None and vertical_col is not None and horizontal_col >= 0 and vertical_col >= 0:
        try:
            h_data = data_array[:, horizontal_col]
            v_data = data_array[:, vertical_col]

            rotor_analysis = analyze_rotor_faults(h_data, v_data, sample_rate, rpm)
            rotor_assessment = assess_rotor_fault_severity(rotor_analysis)
            correlation = compute_channel_correlation(h_data, v_data, sample_rate)

            ds_h = downsample_for_display(h_data, 2000)
            ds_v = downsample_for_display(v_data, 2000)

            response['isMultiChannel'] = True
            response['horizontalWaveform'] = {
                'time': ds_original_t.tolist(),
                'amplitude': ds_h.tolist(),
            }
            response['verticalWaveform'] = {
                'time': ds_original_t.tolist(),
                'amplitude': ds_v.tolist(),
            }
            response['rotorAnalysis'] = rotor_analysis
            response['rotorAssessment'] = rotor_assessment
            response['channelCorrelation'] = correlation
        except Exception as e:
            response['multiChannelError'] = str(e)

    return jsonify(response)


if __name__ == '__main__':
    app.run(debug=False, port=5001, use_reloader=False)
