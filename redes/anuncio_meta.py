# Versiones para anuncios de los reels de novedades: sin el «Actualiza Yococino» del final (eso es para quien ya
# la tiene). Se corta el vídeo y la voz antes del cierre y se añade un cierre «Descárgala gratis · 7 días de prueba».
# Uso: python3 redes/anuncio_meta.py   (necesita /tmp/<nombre>-mudo.mp4 de video_novedades.py)
import subprocess, sys
from pathlib import Path
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
import video_novedades as V

CORTE = {'semana': 19.6, 'actividad': 20.5}   # empieza el cierre (y la voz dice «Actualiza…»)
CIERRE = 3.2

def cierre_anuncio(nombre):
    f = V.cierre('Descárgala\ngratis', 'Prueba 7 días sin compromiso')
    tarjeta = Path(f'/tmp/{nombre}-cierre-anuncio.mp4')
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{V.W}x{V.H}', '-r', str(V.FPS), '-i', '-',
                          '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', str(tarjeta)], stdin=subprocess.PIPE)
    for i in range(round(CIERRE * V.FPS)):
        t = i / V.FPS
        fr = f(t, CIERRE).convert('RGB')
        k = min(1.0, t / 0.18)
        if k < 1:
            fr = Image.blend(Image.new('RGB', (V.W, V.H), V.CREMA), fr, k)
        p.stdin.write(fr.tobytes())
    p.stdin.close(); p.wait()
    return tarjeta

for nombre, corte in CORTE.items():
    tarjeta = cierre_anuncio(nombre)
    mudo = Path(f'/tmp/{nombre}-mudo.mp4')
    total = corte + CIERRE
    voz = V.CLIPS / f'{nombre}-leda.wav'
    musica = V.CLIPS / 'nsqc-musica.mp3'
    salida = V.SALIDA / f'anuncio-{nombre}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mudo), '-i', str(tarjeta), '-i', str(voz), '-stream_loop', '-1', '-i', str(musica), '-filter_complex',
                    f"[0:v]trim=0:{corte},setpts=PTS-STARTPTS[a];[1:v]setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1:a=0[v];"
                    f"[2:a]atrim=0:{corte - 0.15:.2f},afade=out:st={corte - 0.45:.2f}:d=0.3,volume=0.8,adeclip,adeclick=w=55:o=75:t=2,highpass=f=80,lowpass=f=10000,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,aresample=48000,pan=stereo|c0=c0|c1=c0,apad[vz];"
                    f"[3:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.10,afade=in:d=0.6,afade=out:st={total - 1.2:.2f}:d=1.2[mu];"
                    f"[vz][mu]amix=inputs=2:duration=longest:normalize=0,volume=1.5,alimiter=limit=0.84:attack=3:release=60,atrim=0:{total:.2f}[au]",
                    '-map', '[v]', '-map', '[au]', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k',
                    '-movflags', '+faststart', '-t', f'{total:.2f}', str(salida)], check=True)
    print(salida)
