"""backend/app/services/ocr.py -- Pembacaan teks cetak lokal (TN-10, Rilis 2).

Catatan [Manusia] (PRD 8.3): tim memilih antara Tesseract (pytesseract) atau EasyOCR
berdasarkan uji kecepatan di laptop server. Implementasi ini melakukan import lazy agar
CI dan backend tetap berjalan bila paket OCR belum diinstal.
"""


def read_text(jpeg_bytes: bytes) -> str:
    """Membaca teks cetak berbahasa Indonesia/Inggris dari frame JPEG di memori."""
    if not jpeg_bytes:
        return ""
    import cv2
    import numpy as np

    img = cv2.imdecode(np.frombuffer(jpeg_bytes, np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        return ""

    # Coba pytesseract terlebih dulu jika terpasang; bila tidak, coba easyocr
    try:
        import pytesseract

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        return pytesseract.image_to_string(gray, lang="ind+eng").strip()
    except ImportError:
        pass

    try:
        import easyocr

        reader = easyocr.Reader(["id", "en"], gpu=False)
        results = reader.readtext(img, detail=0)
        return " ".join(r.strip() for r in results if r.strip())
    except ImportError:
        return ""
