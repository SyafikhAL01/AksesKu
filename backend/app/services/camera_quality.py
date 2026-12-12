"""backend/app/services/camera_quality.py -- Deteksi kondisi kamera gelap, buram, tertutup (TN-13)."""


def check_quality(
    jpeg_bytes: bytes,
    brightness_min: float = 40.0,
    blur_var_min: float = 60.0,
    covered_std_max: float = 8.0,
) -> tuple[str, str] | None:
    """Mengembalikan (notice_code, message_id) bila bermasalah, atau None bila kamera baik."""
    if not jpeg_bytes:
        return None
    import cv2
    import numpy as np

    img = cv2.imdecode(np.frombuffer(jpeg_bytes, np.uint8), cv2.IMREAD_GRAYSCALE)
    if img is None:
        return None

    std = float(np.std(img))
    if std < covered_std_max:
        return ("covered", "Kamera tampaknya tertutup.")

    mean_brightness = float(np.mean(img))
    if mean_brightness < brightness_min:
        return ("low_light", "Kamera terlalu gelap.")

    lap_var = float(cv2.Laplacian(img, cv2.CV_64F).var())
    if lap_var < blur_var_min:
        return ("blurry", "Gambar buram, tahan ponsel lebih stabil.")

    return None
