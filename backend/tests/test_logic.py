import asyncio

from app.core.schemas import FrameMessage
from app.logic.deteksi_nama import is_user_called
from app.logic.filter_ulang import RepeatFilter
from app.logic.kalimat_id import ringkas_sekitar, susun_kalimat
from app.logic.label_id import LABEL_ID
from app.logic.pelacak_pembicara import SessionSpeakerTracker
from app.logic.posisi_jarak import Box, jarak, perkiraan_meter, posisi
from app.logic.prioritas_bahaya import is_danger, urutkan
from app.ws.tunanetra import LatestFrameSlot
from app.ws.tunarungu import trim_overlap


def mk(label, pos, dist, conf, danger):
    return {"label": label, "position": pos, "distance": dist, "confidence": conf, "danger": danger}


def test_posisi():
    assert posisi(Box(0, 0, 100, 100), 640) == "kiri"
    assert posisi(Box(270, 0, 370, 100), 640) == "tengah"
    assert posisi(Box(500, 0, 600, 100), 640) == "kanan"


def test_jarak_dan_meter():
    assert jarak(Box(0, 0, 300, 300), 640, 480) == "dekat"
    assert jarak(Box(0, 0, 150, 150), 640, 480) == "sedang"
    assert jarak(Box(0, 0, 50, 50), 640, 480) == "jauh"
    assert perkiraan_meter(Box(0, 0, 300, 300), 640, 480) == 1.0
    assert perkiraan_meter(Box(0, 0, 150, 150), 640, 480) == 3.0
    assert perkiraan_meter(Box(0, 0, 20, 20), 640, 480) is None  # di luar jangkauan > 5 m


def test_bahaya_dan_urutan():
    assert is_danger("motorcycle", "kiri", "dekat")
    assert is_danger("chair", "tengah", "dekat")
    assert not is_danger("cup", "tengah", "dekat")
    assert not is_danger("laptop", "tengah", "dekat")
    assert not is_danger("chair", "kiri", "dekat")
    assert not is_danger("car", "kiri", "jauh")
    hasil = urutkan([mk("chair", "kanan", "jauh", 0.9, False), mk("motorcycle", "kiri", "dekat", 0.87, True)])
    assert hasil[0]["label"] == "motorcycle"
    assert susun_kalimat(hasil) == "Awas, ada motor di kiri, dekat. Juga ada kursi di kanan, jauh."


def test_filter_ulang():
    t = [0.0]
    f = RepeatFilter(clock=lambda: t[0])
    a = [mk("motorcycle", "kiri", "dekat", 0.87, True)]
    assert len(f.apply(a)) == 1
    t[0] = 1
    assert f.apply(a) == []
    t[0] = 2
    assert f.apply([mk("motorcycle", "kiri", "sedang", 0.8, True)]) != []
    t[0] = 2.5
    assert f.apply([]) == []
    t[0] = 6
    assert len(f.apply([mk("motorcycle", "kiri", "sedang", 0.8, True)])) == 1


def test_label_lengkap():
    assert len(LABEL_ID) == 80


def test_frame_dropper_keeps_only_latest():
    async def run():
        slot = LatestFrameSlot()
        for seq in (1, 2, 3):
            slot.put(FrameMessage(type="frame", seq=seq, w=320, h=240, data="abc"))
        taken = await slot.take()
        assert taken is not None
        assert taken.seq == 3
        assert slot.dropped == 2

    asyncio.run(run())


def test_trim_overlap():
    assert trim_overlap("baik kita mulai", "kita mulai dari bab satu") == "dari bab satu"
    assert trim_overlap("halo semua", "selamat pagi") == "selamat pagi"


def test_speaker_tracker_clusters_and_inherits():
    tracker = SessionSpeakerTracker(cluster_threshold=0.8, min_segment_s=0.8)
    assert tracker.assign([1.0, 0.0, 0.0], 2.0) == "Pembicara 1"
    assert tracker.assign([0.99, 0.05, 0.0], 2.0) == "Pembicara 1"
    assert tracker.assign([0.0, 1.0, 0.0], 2.0) == "Pembicara 2"
    # segmen pendek (< 0.8s) mewarisi pembicara sebelumnya
    assert tracker.assign([1.0, 0.0, 0.0], 0.4) == "Pembicara 2"


def test_speaker_tracker_matches_registered():
    tracker = SessionSpeakerTracker(
        match_threshold=0.70,
        registered=[("sp-1", "Pak Bambang", [1.0, 0.0, 0.0])],
    )
    label, sp_id = tracker.assign_with_id([0.95, 0.1, 0.0], 2.0)
    assert label == "Pak Bambang"
    assert sp_id == "sp-1"


def test_ringkas_sekitar():
    assert "Belum ada objek" in ringkas_sekitar([])
    hasil = ringkas_sekitar([mk("chair", "kanan", "jauh", 0.9, False), mk("motorcycle", "kiri", "dekat", 0.87, True)])
    assert "2 objek utama" in hasil
    assert "bahaya" in hasil


def test_is_user_called():
    assert is_user_called("Halo, Maulana tolong lihat ini", "Maulana Syafikh") is True
    assert is_user_called("Halo Maulana, silakan masuk", "Maulana Syafikh") is False
    assert is_user_called("Maulana Syafikh silakan maju!", "Maulana Syafikh") is True
    assert is_user_called("Awas ada kebakaran di lantai dua", "Budi") is True
    assert is_user_called("Selamat pagi semuanya", "Budi") is False
