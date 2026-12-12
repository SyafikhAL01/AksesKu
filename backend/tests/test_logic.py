import asyncio

from app.core.schemas import FrameMessage
from app.logic.filter_ulang import RepeatFilter
from app.logic.kalimat_id import susun_kalimat
from app.logic.label_id import LABEL_ID
from app.logic.posisi_jarak import Box, jarak, posisi
from app.logic.prioritas_bahaya import is_danger, urutkan
from app.ws.tunanetra import LatestFrameSlot
from app.ws.tunarungu import trim_overlap


def mk(label, pos, dist, conf, danger):
    return {"label": label, "position": pos, "distance": dist, "confidence": conf, "danger": danger}


def test_posisi():
    assert posisi(Box(0, 0, 100, 100), 640) == "kiri"
    assert posisi(Box(270, 0, 370, 100), 640) == "tengah"
    assert posisi(Box(500, 0, 600, 100), 640) == "kanan"


def test_jarak():
    assert jarak(Box(0, 0, 300, 300), 640, 480) == "dekat"
    assert jarak(Box(0, 0, 150, 150), 640, 480) == "sedang"
    assert jarak(Box(0, 0, 50, 50), 640, 480) == "jauh"


def test_bahaya_dan_urutan():
    assert is_danger("motorcycle", "kiri", "dekat")
    assert is_danger("chair", "tengah", "dekat")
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
