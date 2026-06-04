import numpy as np
from scipy import signal
from scipy.fft import fft, fftfreq


def compute_characteristic_frequencies(rpm, ball_count, ball_diameter, pitch_diameter, contact_angle):
    theta = np.radians(contact_angle)
    fr = rpm / 60.0
    d_ratio = ball_diameter / pitch_diameter

    bpfi = (ball_count / 2.0) * fr * (1.0 + d_ratio * np.cos(theta))
    bpfo = (ball_count / 2.0) * fr * (1.0 - d_ratio * np.cos(theta))
    bsf = (pitch_diameter / (2.0 * ball_diameter)) * fr * (1.0 - d_ratio**2 * np.cos(theta)**2)
    ftf = (1.0 / 2.0) * fr * (1.0 - d_ratio * np.cos(theta))

    return {
        'bpfi': round(bpfi, 2),
        'bpfo': round(bpfo, 2),
        'bsf': round(bsf, 2),
        'ftf': round(ftf, 2)
    }


def bandpass_filter(data, low_freq, high_freq, sample_rate, order=4):
    nyquist = sample_rate / 2.0
    low_norm = low_freq / nyquist
    high_norm = high_freq / nyquist
    low_norm = max(low_norm, 0.001)
    high_norm = min(high_norm, 0.999)
    b, a = signal.butter(order, [low_norm, high_norm], btype='band')
    filtered = signal.filtfilt(b, a, data)
    return filtered


def compute_envelope(data):
    analytic_signal = signal.hilbert(data)
    envelope = np.abs(analytic_signal)
    return envelope


def compute_envelope_spectrum(envelope, sample_rate, window='hann'):
    n = len(envelope)

    envelope_detrended = envelope - np.mean(envelope)

    if window and window != 'none' and window != 'rectangular':
        if window == 'hann':
            win = np.hanning(n)
        elif window == 'hamming':
            win = np.hamming(n)
        elif window == 'blackman':
            win = np.blackman(n)
        elif window == 'bartlett':
            win = np.bartlett(n)
        else:
            win = np.hanning(n)

        envelope_windowed = envelope_detrended * win
        amplitude_correction = 1.0 / np.mean(win)
    else:
        envelope_windowed = envelope_detrended
        amplitude_correction = 1.0

    yf = fft(envelope_windowed)
    xf = fftfreq(n, 1.0 / sample_rate)
    positive = xf > 0
    freqs = xf[positive]
    magnitudes = 2.0 / n * np.abs(yf[positive]) * amplitude_correction
    return freqs, magnitudes


def find_matched_peaks(freqs, magnitudes, char_freqs, max_harmonic=5, tolerance_pct=3.0):
    matched = []
    peak_threshold = np.max(magnitudes) * 0.05
    peak_indices, _ = signal.find_peaks(magnitudes, height=peak_threshold, distance=5)

    for fault_type, base_freq in char_freqs.items():
        for h in range(1, max_harmonic + 1):
            target_freq = base_freq * h
            tolerance = target_freq * tolerance_pct / 100.0
            best_idx = None
            best_dist = float('inf')
            for idx in peak_indices:
                dist = abs(freqs[idx] - target_freq)
                if dist < tolerance and dist < best_dist:
                    best_dist = dist
                    best_idx = idx
            if best_idx is not None:
                matched.append({
                    'freq': round(float(freqs[best_idx]), 2),
                    'magnitude': round(float(magnitudes[best_idx]), 6),
                    'type': fault_type,
                    'harmonic': h
                })

    matched.sort(key=lambda x: x['freq'])
    return matched


def assess_fault_severity(matched_peaks, char_freqs, magnitudes):
    max_mag = np.max(magnitudes) if len(magnitudes) > 0 else 1.0
    assessment = {}

    for fault_type in ['bpfi', 'bpfo', 'bsf', 'ftf']:
        peaks = [p for p in matched_peaks if p['type'] == fault_type]
        if len(peaks) == 0:
            assessment[f'{fault_type}Severity'] = 'normal'
        else:
            max_peak_mag = max(p['magnitude'] for p in peaks)
            ratio = max_peak_mag / max_mag
            harmonic_count = len(peaks)
            if ratio > 0.5 and harmonic_count >= 3:
                assessment[f'{fault_type}Severity'] = 'danger'
            elif ratio > 0.2 or harmonic_count >= 2:
                assessment[f'{fault_type}Severity'] = 'warning'
            else:
                assessment[f'{fault_type}Severity'] = 'normal'

    return assessment


def downsample_for_display(data, max_points=2000):
    if len(data) <= max_points:
        return data
    indices = np.linspace(0, len(data) - 1, max_points, dtype=int)
    return data[indices]


def compute_orbital_trajectory(x_signal, y_signal, max_points=2000):
    x_ds = downsample_for_display(x_signal, max_points)
    y_ds = downsample_for_display(y_signal, max_points)
    x_mean = np.mean(x_ds)
    y_mean = np.mean(y_ds)
    return {
        'x': (x_ds - x_mean).tolist(),
        'y': (y_ds - y_mean).tolist(),
        'meanX': float(x_mean),
        'meanY': float(y_mean),
    }


def fit_ellipse(x, y):
    x = np.array(x)
    y = np.array(y)
    x_mean = np.mean(x)
    y_mean = np.mean(y)
    x_centered = x - x_mean
    y_centered = y - y_mean

    cov = np.cov(x_centered, y_centered)
    eigenvalues, eigenvectors = np.linalg.eig(cov)

    order = np.argsort(eigenvalues)[::-1]
    eigenvalues = eigenvalues[order]
    eigenvectors = eigenvectors[:, order]

    major_axis = 2 * np.sqrt(eigenvalues[0])
    minor_axis = 2 * np.sqrt(eigenvalues[1])

    angle = np.arctan2(eigenvectors[1, 0], eigenvectors[0, 0])
    angle_deg = np.degrees(angle)

    axis_ratio = minor_axis / major_axis if major_axis > 0 else 1.0

    theta = np.linspace(0, 2 * np.pi, 100)
    ellipse_rot = np.array([
        major_axis * np.cos(theta),
        minor_axis * np.sin(theta)
    ])
    rot_matrix = np.array([
        [np.cos(angle), -np.sin(angle)],
        [np.sin(angle), np.cos(angle)]
    ])
    ellipse_xy = rot_matrix @ ellipse_rot
    ellipse_x = ellipse_xy[0, :] + x_mean
    ellipse_y = ellipse_xy[1, :] + y_mean

    return {
        'centerX': float(x_mean),
        'centerY': float(y_mean),
        'majorAxis': float(major_axis),
        'minorAxis': float(minor_axis),
        'axisRatio': float(axis_ratio),
        'angle': float(angle_deg),
        'ellipseX': ellipse_x.tolist(),
        'ellipseY': ellipse_y.tolist(),
    }


def extract_synchronous_component(signal_data, sample_rate, target_freq, bandwidth=2.0):
    n = len(signal_data)
    yf = fft(signal_data - np.mean(signal_data))
    xf = fftfreq(n, 1.0 / sample_rate)

    mask = (xf >= target_freq - bandwidth) & (xf <= target_freq + bandwidth)
    mask_negative = (xf >= -target_freq - bandwidth) & (xf <= -target_freq + bandwidth)

    yf_filtered = np.zeros_like(yf)
    yf_filtered[mask] = yf[mask]
    yf_filtered[mask_negative] = yf[mask_negative]

    filtered = np.fft.ifft(yf_filtered).real
    amplitude = np.max(np.abs(filtered))
    return filtered, amplitude


def analyze_rotor_faults(x_signal, y_signal, sample_rate, rpm):
    fr = rpm / 60.0
    results = {}

    x_mean_removed = x_signal - np.mean(x_signal)
    y_mean_removed = y_signal - np.mean(y_signal)

    _, amp_1x_x = extract_synchronous_component(x_mean_removed, sample_rate, fr)
    _, amp_1x_y = extract_synchronous_component(y_mean_removed, sample_rate, fr)
    amp_1x = np.sqrt(amp_1x_x**2 + amp_1x_y**2)

    _, amp_2x_x = extract_synchronous_component(x_mean_removed, sample_rate, 2 * fr)
    _, amp_2x_y = extract_synchronous_component(y_mean_removed, sample_rate, 2 * fr)
    amp_2x = np.sqrt(amp_2x_x**2 + amp_2x_y**2)

    _, amp_3x_x = extract_synchronous_component(x_mean_removed, sample_rate, 3 * fr)
    _, amp_3x_y = extract_synchronous_component(y_mean_removed, sample_rate, 3 * fr)
    amp_3x = np.sqrt(amp_3x_x**2 + amp_3x_y**2)

    overall_rms = np.sqrt(np.mean(x_mean_removed**2 + y_mean_removed**2))

    results['rotatingFreq'] = round(fr, 2)
    results['amplitude1x'] = round(float(amp_1x), 6)
    results['amplitude2x'] = round(float(amp_2x), 6)
    results['amplitude3x'] = round(float(amp_3x), 6)
    results['overallRms'] = round(float(overall_rms), 6)
    results['ratio_1x_overall'] = round(float(amp_1x / overall_rms) if overall_rms > 0 else 0, 3)
    results['ratio_2x_1x'] = round(float(amp_2x / amp_1x) if amp_1x > 0 else 0, 3)

    orbital = compute_orbital_trajectory(x_signal, y_signal, 2000)
    ellipse = fit_ellipse(orbital['x'], orbital['y'])
    results['orbitalTrajectory'] = orbital
    results['ellipseFit'] = ellipse

    phase_diff_x = np.angle(signal.hilbert(x_mean_removed))
    phase_diff_y = np.angle(signal.hilbert(y_mean_removed))
    results['avgPhaseDiff'] = round(float(np.mean(np.unwrap(phase_diff_x - phase_diff_y))), 3)

    return results


def assess_rotor_fault_severity(rotor_analysis):
    amp_1x = rotor_analysis['amplitude1x']
    amp_2x = rotor_analysis['amplitude2x']
    ratio_2x_1x = rotor_analysis['ratio_2x_1x']
    ratio_1x_overall = rotor_analysis['ratio_1x_overall']
    axis_ratio = rotor_analysis['ellipseFit']['axisRatio']
    angle = abs(rotor_analysis['ellipseFit']['angle'])

    assessment = {}

    if ratio_1x_overall > 0.6 and axis_ratio > 0.8:
        assessment['imbalanceSeverity'] = 'danger'
    elif ratio_1x_overall > 0.4 and axis_ratio > 0.7:
        assessment['imbalanceSeverity'] = 'warning'
    elif amp_1x > 0.1 and ratio_1x_overall > 0.2:
        assessment['imbalanceSeverity'] = 'warning'
    else:
        assessment['imbalanceSeverity'] = 'normal'

    if ratio_2x_1x > 0.5 and axis_ratio < 0.5 and (angle > 30 and angle < 60 or angle > 120 and angle < 150):
        assessment['misalignmentSeverity'] = 'danger'
    elif ratio_2x_1x > 0.3 and axis_ratio < 0.7:
        assessment['misalignmentSeverity'] = 'warning'
    elif amp_2x > 0.05 and ratio_2x_1x > 0.2:
        assessment['misalignmentSeverity'] = 'warning'
    else:
        assessment['misalignmentSeverity'] = 'normal'

    if amp_1x > 0.1 and amp_2x > 0.1 and axis_ratio < 0.6:
        assessment['loosenessSeverity'] = 'warning'
    else:
        assessment['loosenessSeverity'] = 'normal'

    assessment['rotorSummary'] = {
        'dominantComponent': '1x' if amp_1x > amp_2x else ('2x' if amp_2x > rotor_analysis['amplitude3x'] else '3x'),
        'orbitShape': 'circular' if axis_ratio > 0.8 else ('elliptical' if axis_ratio > 0.4 else 'flat'),
        'likelyFault': []
    }

    if assessment['imbalanceSeverity'] in ['warning', 'danger']:
        assessment['rotorSummary']['likelyFault'].append('不平衡')
    if assessment['misalignmentSeverity'] in ['warning', 'danger']:
        assessment['rotorSummary']['likelyFault'].append('不对中')
    if assessment['loosenessSeverity'] in ['warning', 'danger']:
        assessment['rotorSummary']['likelyFault'].append('松动')

    return assessment


def compute_channel_correlation(x_signal, y_signal, sample_rate):
    x_norm = (x_signal - np.mean(x_signal)) / (np.std(x_signal) + 1e-10)
    y_norm = (y_signal - np.mean(y_signal)) / (np.std(y_signal) + 1e-10)
    correlation = np.correlate(x_norm, y_norm, mode='full') / len(x_norm)
    max_corr = np.max(np.abs(correlation))
    lag_indices = np.arange(-len(x_norm) + 1, len(x_norm))
    max_lag = lag_indices[np.argmax(np.abs(correlation))]
    time_lag = max_lag / sample_rate

    return {
        'correlationCoeff': round(float(np.corrcoef(x_signal, y_signal)[0, 1]), 4),
        'maxCrossCorrelation': round(float(max_corr), 4),
        'timeLagMs': round(float(time_lag * 1000), 3),
    }
