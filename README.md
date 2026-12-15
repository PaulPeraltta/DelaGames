# Mil Razones

Juego multijugador en vivo de palabras y trivia (6, 12 o 16 rondas) pensado para proyectar en pantalla grande mientras los participantes responden desde el celular.

## Uso local (misma red Wi-Fi)

Requiere **Python 3** (no necesita instalar paquetes adicionales).

1. En Windows, hacé doble clic en `Iniciar_juego.bat` (o ejecutá `python mil_razones.py`).
2. Se abrirá automáticamente la pantalla de **anfitrión** en el navegador y la consola mostrará:
   - Las URLs locales para que los celulares ingresen (o escaneen el código QR).
   - El enlace de anfitrión (`http://127.0.0.1:8765/?host=...`) por si necesitás volver a abrirlo.
3. Mantené abierta la ventana de consola durante todo el juego.

## Despliegue online (Railway)

El repositorio incluye `Procfile` (`web: python mil_razones.py`) y `requirements.txt`.

### Variables de entorno opcionales

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `PORT` | Puerto donde escucha el servidor HTTP. | `8765` |
| `HOST_KEY` | Clave fija para acceder como anfitrión (`/?host=<clave>`). Muy recomendada en producción para que la sesión no venza al reiniciar el servicio. | Aleatoria en cada inicio |
| `PUBLIC_URL` | URL pública base (por ejemplo `https://juego.ejemplo.com`). | Usa `RAILWAY_PUBLIC_DOMAIN` si existe |
| `RAILWAY_PUBLIC_DOMAIN` | Dominio asignado automáticamente por Railway. | *(vacío)* |

## Estructura

- `mil_razones.py`: servidor HTTP (`ThreadingHTTPServer`), lógica del juego y aplicación web embebida.
- `Iniciar_juego.bat`: lanzador rápido para Windows.
- `logo.png`: logo mostrado en el encabezado.
- `qrcode/`: copia embebida de `qrcode` para generar los códigos QR en SVG sin dependencias externas.
- `Procfile` / `requirements.txt`: configuración de despliegue en Railway.
