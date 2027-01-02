"""The website (littlecolorworld.app) in every language the app speaks: one template, one text table per language.

Writes site/index.html (English, U.S.) and site/<path>/index.html for the others, each with hreflang links to all the
rest, plus site/sitemap.xml and site/robots.txt. The screenshots on each page are web copies of that language's App
Store set (store/ios/ipad-13*/), written to site/media/<code>/ by `--media`.

The privacy policy (site/privacy.html) stays English only: it is a legal text.

The support email is not kept in this repo's scripts: it comes from the LCW_CONTACT_EMAIL environment variable.

All translations are drafts by Claude (2026-12-07) and get the same native-speaker check as the App Store listings
(docs/ASO_LOCALIZED.md). Publish a language's page only once the app version that speaks it is live.

Usage: LCW_CONTACT_EMAIL=<support address> python3 tools/site/build.py [--media] [--out <dir>]
  --media  also make the web screenshots (needs Pillow)
  --out    write the pages somewhere else (a preview); the default is site/
"""
from __future__ import annotations

import datetime
import html
import json
import os
import sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SITE = os.path.join(ROOT, 'site')
BASE = 'https://littlecolorworld.app/'
# Live since 2026-12-14 (Apple ID 6830079007). The App Store picks the visitor's own country and language.
APP_STORE_URL = 'https://apps.apple.com/app/id6830079007'
# The download button carries an App Store Connect campaign (ct=website) so Apple counts the site's downloads.
# Counted by Apple (docs/MARKETING.md "Campaign links").
STORE_BUTTON_URL = 'https://apps.apple.com/app/apple-store/id6830079007?pt=117507802&ct=website&mt=8'

# Cloudflare Web Analytics: counts visits without cookies (owner 2026-12-28, docs/ASO.md "Website visitor numbers").
# The token is public by design. The same line is in site/privacy.html, which this script does not write.
ANALYTICS = '''<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "43269438d0ef4a1380095ecf205d5138"}'></script>'''

# Social profiles for the "Follow along" section and the footer (owner 2026-12-27). Fill in each handle without the @;
# a profile with no handle is left out, and the section only shows once at least one is set. Logos: Simple Icons (CC0,
# simpleicons.org), inlined so they load nothing from other sites. (key, name, brand colour, URL format, path)
HANDLES = {'tiktok': 'littlecolorworld.app', 'instagram': 'littlecolorworldapp', 'youtube': 'LittleColorWorldApp', 'pinterest': 'littlecolorworldapp', 'x': 'littlecolorwld'}
SOCIAL = [
    ('tiktok', 'TikTok', '#000000', 'https://www.tiktok.com/@{h}', 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'),
    ('instagram', 'Instagram', '#E4405F', 'https://www.instagram.com/{h}/', 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077'),
    ('youtube', 'YouTube', '#FF0000', 'https://www.youtube.com/@{h}', 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'),
    ('pinterest', 'Pinterest', '#BD081C', 'https://www.pinterest.com/{h}/', 'M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z'),
    ('x', 'X', '#000000', 'https://x.com/{h}', 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'),
]

# App Store reviews, word for word as the parents wrote them (owner 2026-12-29). Only add real ones, never edit or
# translate the words: on the other languages' pages they stay in English and the line above says so.
# (stars, title, text, name, date)
REVIEWS = [
    (5, 'Excellent app for kids!', 'Finally an app with no ads, purchases or subscription! This is such a fun app for kids! Wonderful variety of colouring pics and also many other activities which kept my kid engaged and entertained for a long time. The activities are creative, interactive, and enjoyable while also helping develop their creativity, imagination, and learning skills. A great app for little ones. Highly recommended!', 'shala14', '2026-12-28'),
    (5, 'Exactly what I’ve been looking for', 'One time download, no additional or hidden fees. My kids are loving it! Thanks for developing this.', 'Timodej', '2026-12-26'),
]

def socials() -> list:
    """The profiles that have a handle: (name, colour, url, handle, svg path)."""
    return [(name, colour, url.format(h=HANDLES[key]), HANDLES[key], path) for key, name, colour, url, path in SOCIAL if HANDLES[key]]

def logo(colour: str, path: str, size: int) -> str:
    return f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" aria-hidden="true" focusable="false"><path fill="{colour}" d="{path}"/></svg>'

# (code, hreflang, folder on the site, store screenshot folder, name in its own language)
LANGS = [
    ('en', 'en', '', 'ipad-13', 'English'),
    ('es', 'es', 'es/', 'ipad-13-es-MX', 'Español'),
    ('de', 'de', 'de/', 'ipad-13-de-DE', 'Deutsch'),
    ('fr', 'fr', 'fr/', 'ipad-13-fr-FR', 'Français'),
    ('pt', 'pt-BR', 'pt-br/', 'ipad-13-pt-BR', 'Português'),
    ('ja', 'ja', 'ja/', 'ipad-13-ja', '日本語'),
    ('ko', 'ko', 'ko/', 'ipad-13-ko', '한국어'),
    ('zh', 'zh-Hant', 'zh-hant/', 'ipad-13-zh-Hant', '繁體中文'),
]
SHOTS = ['01-eight-activities', '02-for-parents', '03-tap-to-color', '04-library', '05-color-by-number',
         '06-magic-reveal', '07-dot-to-dot', '08-puzzles', '09-memory', '10-trace']
# The gallery's screenshots, in the order of each language's `alts` (the store order changed for 1.1; the page keeps
# colouring first and tracing with the drawing activities).
GALLERY = ['03-tap-to-color', '04-library', '05-color-by-number', '06-magic-reveal', '07-dot-to-dot', '10-trace',
           '08-puzzles', '09-memory']
LANG_SHORT = {'en': 'EN', 'es': 'ES', 'de': 'DE', 'fr': 'FR', 'pt': 'PT', 'ja': '日本語', 'ko': '한국어', 'zh': '中文'}
TITLE_COLORS = ['#EF4F4F', '#F7A531', '#F5C518', '#6CC04A', '#4AA3EE', '#9A6FE0', '#F2709C']
EMOJI = ['🎨', '✏️', '🔢', '✨', '⭐', '🌑', '🧩', '🃏']

T: dict[str, dict] = {}

T['en'] = {
    'title': 'Little Color World: Coloring for Toddlers on iPhone and iPad',
    'description': '8 playful activities for ages 2 to 5 on iPhone and iPad: color, trace, color by number, magic reveal, dot to dot, shadow match, puzzles and memory pairs. No ads, no subscriptions, no in-app purchases.',
    'og_title': 'Little Color World: Coloring for Toddlers',
    'og_description': '8 playful activities and 600+ pictures for ages 2 to 5 on iPhone and iPad. Free, with no ads, no subscriptions and nothing to unlock.',
    'icon_alt': 'Little Color World app icon',
    'lead': '8 playful activities and 600+ pictures for ages 2 to 5, on iPhone and iPad.<br />Free, with everything included.',
    'store': 'Download on the App Store',
    'promises': ['No ads', 'No subscriptions', 'No in-app purchases', 'No data collected', 'Works offline'],
    'act_h': '8 activities in one app',
    'acts': [
        ('Color', 'Tap a part and it fills with color. No lines to stay inside, no way to get it wrong.'),
        ('Trace', 'Follow a dotted line with a finger. A friendly arrow shows where to start.'),
        ('Color by Number', 'Pick a paint and its parts glow softly, so even non-readers can match.'),
        ('Magic Reveal', 'Rub a blank page with a finger and a bright picture appears, like magic.'),
        ('Dot to Dot', 'Join the numbered dots: 1, 2, 3… and the picture fades in, ready to color.'),
        ('Shadow Match', 'Drag each picture onto its shadow. A first puzzle for shapes.'),
        ('Picture Puzzle', 'Put a picture back together from 4, 6 or 9 big pieces that snap into place.'),
        ('Memory Pairs', 'Turn over two cards at a time and find the pictures that match.'),
    ],
    'look_h': 'Take a look',
    'alts': ['Tapping a part of a dinosaur fills it with color', 'The picture library with themes like Animals, Dinosaurs and Space',
             'Color by Number with a numbered picture and matching paints', 'Magic Reveal: rubbing uncovers a hidden picture',
             'Dot to Dot: joining numbered dots', 'Tracing a dotted outline with a finger', 'Picture Puzzle with big pieces',
             'Memory Pairs card game'],
    'themes_h': '600+ pictures in 18 themes',
    'themes_sub': 'Big, friendly drawings with chunky outlines that are easy to tap. New pictures arrive in free updates.',
    'themes': ['Halloween', 'Animals', 'Dinosaurs', 'Unicorns', 'Insects', 'Sea Animals', 'Space', 'Christmas', 'Monsters',
               'Vehicles', 'Food', 'Flowers', 'Buildings', 'Birds', 'Construction', 'Music', 'School', 'Baby Clothes'],
    'parents_h': 'Made for little ones, trusted by parents',
    'checks': [
        ('No ads, ever.', 'Nothing pops up and nothing tries to sell.'),
        ('Everything included.', 'Free: no subscriptions, no in-app purchases, nothing locked.'),
        ('No data collected.', 'The app has no accounts, no tracking, no analytics.'),
        ('Works fully offline.', 'Perfect for car trips and flights.'),
        ('No wrong answers.', 'No timers, no scores, no failing. Every finished picture ends with confetti.'),
        ('Grown-up gate.', 'Settings and links out of the app sit behind a sum only grown-ups can answer.'),
        ('Saves their work.', 'Unfinished pictures are kept, and favorites can be saved to Photos.'),
    ],
    'parents_alt': 'Made for parents: no ads, no in-app purchases, no data collected',
    'reviews_h': 'What parents say',
    'reviews_sub': 'Reviews from the App Store',
    'kids_h': 'Made by little artists',
    'kids_sub': 'Pictures colored in the app and shared by their parents',
    'kids_alt': 'A picture colored by a child in Little Color World',
    'nav': ['Activities', 'Parents', 'Help'],
    'download': 'Download',
    'kick_parents': 'For parents',
    'kick_kids': 'For little ones',
    'kids_row_h': 'Calm, gentle and all theirs',
    'follow_h': 'Follow along',
    'follow_sub': 'New pictures, tips and short clips from the app',
    'help_h': 'Need help?',
    'help_p': 'Questions, ideas or something not working? Send an email and you will get a reply, usually within two working days.',
    'faq_h': 'Questions parents ask',
    'faq': [
        ('How do we save a picture?', 'Tap the pink camera button at the top of the picture, then tap the big green tick. The picture is saved to the Photos app on your iPhone or iPad.'),
        ("Saving says it can't reach Photos. What do I do?", 'Photos access was turned off. Open the Settings app, tap <strong>Little Color World</strong>, then <strong>Photos</strong>, and choose <strong>Add Photos Only</strong>. The app can only add pictures; it can never see the photos already on your device.'),
        ("Will my child's pictures be lost if we close the app?", 'No. Every picture is saved on the device as your child colors, so they can carry on later. Deleting the app also deletes these pictures, so save favorites to Photos first.'),
        ('Can my child undo a mistake?', 'Yes. The orange arrow undoes the last change and the purple arrow brings it back. The eraser clears paint from one part of the picture.'),
        ('Can we turn the music or sounds off?', "Yes. The music button at the top of the home screen turns the music off. For more, tap the gear, answer the grown-ups question, and switch off Music or Button sounds. Silent mode turns all sound off too."),
        ('Which languages does it speak?', "English, Spanish, German, French, Portuguese, Japanese, Korean and Traditional Chinese. It follows your iPhone or iPad's language; to choose another one just for this app, open the Settings app, tap <strong>Little Color World</strong>, then <strong>Language</strong>."),
        ('Does it need the internet?', 'No. Everything works offline, so it is ready for car trips and flights. When the device is online, the app quietly checks for new pictures as it opens. It sends nothing about you or your child.'),
        ('Why does the app show a picture of a device turning?', 'Little Color World is made to be held sideways. Turn your iPhone or iPad to landscape and coloring carries on where it left off.'),
        ('Which devices does it work on?', 'iPhone with iOS 16.4 or later, and iPad with iPadOS 16.4 or later. Get it once and it works on both.'),
    ],
    'made_by': 'Little Color World is made by Shekhar Kamble',
    'help': 'Help',
    'privacy': 'Privacy policy',
    'privacy_note': '',
    'languages': 'Languages',
}

T['es'] = {
    'title': 'Little Color World: Dibujos para colorear para niños en iPhone y iPad',
    'description': '8 actividades divertidas para niños de 2 a 5 años en iPhone y iPad: colorear, repasar, colorear por números, imagen mágica, unir los puntos, sombras, rompecabezas y parejas. Sin anuncios, sin suscripciones, sin compras dentro de la app.',
    'og_title': 'Little Color World: Colorear para niños pequeños',
    'og_description': '8 actividades y más de 600 dibujos para niños de 2 a 5 años en iPhone y iPad. Gratis, sin anuncios, sin suscripciones y nada que desbloquear.',
    'icon_alt': 'Ícono de la app Little Color World',
    'lead': '8 actividades divertidas y más de 600 dibujos para niños de 2 a 5 años, en iPhone y iPad.<br />Gratis, con todo incluido.',
    'store': 'Descárgala en el App Store',
    'promises': ['Sin anuncios', 'Sin suscripciones', 'Sin compras en la app', 'Sin recopilar datos', 'Funciona sin conexión'],
    'act_h': '8 actividades en una app',
    'acts': [
        ('Colorear', 'Toca una parte y se llena de color. Sin líneas que respetar y sin forma de equivocarse.'),
        ('Repasar', 'Sigue una línea punteada con el dedo. Una flecha amable muestra dónde empezar.'),
        ('Colorear por números', 'Elige una pintura y sus partes brillan suavemente, así incluso quienes no leen pueden emparejar.'),
        ('Imagen mágica', 'Frota una página en blanco con el dedo y aparece un dibujo lleno de color, como por arte de magia.'),
        ('Unir los puntos', 'Une los puntos numerados: 1, 2, 3… y el dibujo aparece, listo para colorear.'),
        ('Sombras', 'Arrastra cada dibujo hasta su sombra. Un primer rompecabezas de formas.'),
        ('Rompecabezas', 'Arma un dibujo con 4, 6 o 9 piezas grandes que encajan solas.'),
        ('Parejas', 'Voltea dos cartas a la vez y encuentra los dibujos iguales.'),
    ],
    'look_h': 'Échale un vistazo',
    'alts': ['Al tocar una parte del dinosaurio se llena de color', 'La colección de dibujos con temas como Animales, Dinosaurios y Espacio',
             'Colorear por números con un dibujo numerado y pinturas que coinciden', 'Imagen mágica: al frotar aparece un dibujo escondido',
             'Unir los puntos: uniendo puntos numerados', 'Repasando un contorno punteado con el dedo', 'Rompecabezas con piezas grandes',
             'Juego de parejas con cartas'],
    'themes_h': 'Más de 600 dibujos en 18 temas',
    'themes_sub': 'Dibujos grandes y amables con contornos gruesos, fáciles de tocar. Llegan dibujos nuevos en actualizaciones gratuitas.',
    'themes': ['Halloween', 'Animales', 'Dinosaurios', 'Unicornios', 'Insectos', 'Animales marinos', 'Espacio', 'Navidad', 'Monstruos',
               'Vehículos', 'Comida', 'Flores', 'Edificios', 'Aves', 'Construcción', 'Música', 'Escuela', 'Ropa de bebé'],
    'parents_h': 'Para los más pequeños, con la confianza de los padres',
    'checks': [
        ('Sin anuncios, nunca.', 'No aparece nada y nada intenta venderte.'),
        ('Todo incluido.', 'Gratis: sin suscripciones, sin compras dentro de la app, nada bloqueado.'),
        ('Sin recopilar datos.', 'La app no tiene cuentas, ni rastreo, ni analíticas.'),
        ('Funciona sin conexión.', 'Perfecta para viajes en coche y en avión.'),
        ('Sin respuestas equivocadas.', 'Sin cronómetros, sin puntos, sin perder. Cada dibujo terminado acaba con confeti.'),
        ('Control para adultos.', 'Los ajustes y los enlaces fuera de la app están detrás de una suma que solo un adulto puede resolver.'),
        ('Guarda sus obras.', 'Los dibujos sin terminar se conservan y los favoritos se pueden guardar en Fotos.'),
    ],
    'parents_alt': 'Pensada para los padres: sin anuncios, sin compras en la app, sin recopilar datos',
    'reviews_h': 'Lo que dicen los padres',
    'reviews_sub': 'Reseñas del App Store, en inglés',
    'kids_h': 'Hechos por pequeños artistas',
    'kids_sub': 'Dibujos coloreados en la app y compartidos por sus padres',
    'kids_alt': 'Un dibujo coloreado por un niño en Little Color World',
    'nav': ['Actividades', 'Familias', 'Ayuda'],
    'download': 'Descargar',
    'kick_parents': 'Para las familias',
    'kick_kids': 'Para los peques',
    'kids_row_h': 'Tranquila, amable y toda suya',
    'follow_h': 'Síguenos',
    'follow_sub': 'Dibujos nuevos, ideas y videos cortos de la app',
    'help_h': '¿Necesitas ayuda?',
    'help_p': '¿Preguntas, ideas o algo que no funciona? Escribe un correo y recibirás respuesta, normalmente en dos días hábiles (en inglés o en español con ayuda de un traductor).',
    'faq_h': 'Preguntas de los padres',
    'faq': [
        ('¿Cómo guardamos un dibujo?', 'Toca el botón rosa de la cámara arriba del dibujo y luego la palomita verde grande. El dibujo se guarda en la app Fotos de tu iPhone o iPad.'),
        ('Al guardar dice que no puede acceder a Fotos. ¿Qué hago?', 'El acceso a Fotos está desactivado. Abre la app Ajustes, toca <strong>Little Color World</strong>, luego <strong>Fotos</strong>, y elige <strong>Solo agregar fotos</strong>. La app solo puede agregar dibujos; nunca puede ver las fotos de tu dispositivo.'),
        ('¿Se pierden los dibujos si cerramos la app?', 'No. Cada dibujo se guarda en el dispositivo mientras tu hijo colorea, así puede seguir después. Si borras la app también se borran estos dibujos, así que guarda antes los favoritos en Fotos.'),
        ('¿Mi hijo puede deshacer un error?', 'Sí. La flecha naranja deshace el último cambio y la morada lo recupera. El borrador quita la pintura de una parte del dibujo.'),
        ('¿Se puede apagar la música o los sonidos?', 'Sí. El botón de música arriba en la pantalla de inicio apaga la música. Para más opciones, toca el engrane, responde la pregunta para adultos y apaga Música o Sonidos de botones. El modo silencio también apaga todo el sonido.'),
        ('¿En qué idiomas está?', 'Español, inglés, alemán, francés, portugués, japonés, coreano y chino tradicional. Sigue el idioma de tu iPhone o iPad; para elegir otro solo para esta app, abre Ajustes, toca <strong>Little Color World</strong> y luego <strong>Idioma</strong>.'),
        ('¿Necesita internet?', 'No. Todo funciona sin conexión, así que está lista para viajes en coche y en avión. Cuando el dispositivo tiene conexión, la app busca dibujos nuevos al abrirse, sin enviar nada sobre ti ni sobre tu hijo.'),
        ('¿Por qué la app muestra un dispositivo que gira?', 'Little Color World está hecha para usarse de lado. Gira tu iPhone o iPad en horizontal y el dibujo sigue donde se quedó.'),
        ('¿En qué dispositivos funciona?', 'iPhone con iOS 16.4 o posterior, y iPad con iPadOS 16.4 o posterior. La descargas una vez y funciona en los dos.'),
    ],
    'made_by': 'Little Color World es creada por Shekhar Kamble',
    'help': 'Ayuda',
    'privacy': 'Política de privacidad',
    'privacy_note': ' (en inglés)',
    'languages': 'Idiomas',
}

T['de'] = {
    'title': 'Little Color World: Malbuch-App für Kleinkinder auf iPhone und iPad',
    'description': '8 fröhliche Spiele für Kinder von 2 bis 5 Jahren auf iPhone und iPad: Ausmalen, Nachspuren, Malen nach Zahlen, Zauberbild, Punkte verbinden, Schattenspiel, Puzzle und Paare finden. Keine Werbung, kein Abo, keine In-App-Käufe.',
    'og_title': 'Little Color World: Ausmalen für Kleinkinder',
    'og_description': '8 fröhliche Spiele und über 600 Bilder für Kinder von 2 bis 5 auf iPhone und iPad. Kostenlos, ohne Werbung, ohne Abo, nichts freizuschalten.',
    'icon_alt': 'App-Symbol von Little Color World',
    'lead': '8 fröhliche Spiele und über 600 Bilder für Kinder von 2 bis 5 Jahren, auf iPhone und iPad.<br />Kostenlos, und alles ist dabei.',
    'store': 'Laden im App Store',
    'promises': ['Keine Werbung', 'Kein Abo', 'Keine In-App-Käufe', 'Keine Datenerfassung', 'Funktioniert offline'],
    'act_h': '8 Spiele in einer App',
    'acts': [
        ('Ausmalen', 'Tippe auf eine Fläche und sie füllt sich mit Farbe. Kein Übermalen, nichts kann falsch sein.'),
        ('Nachspuren', 'Mit dem Finger einer gepunkteten Linie folgen. Ein freundlicher Pfeil zeigt, wo es losgeht.'),
        ('Malen nach Zahlen', 'Eine Farbe wählen und ihre Flächen leuchten sanft auf, so klappt es auch ohne Lesen.'),
        ('Zauberbild', 'Mit dem Finger über ein leeres Blatt reiben, und ein buntes Bild erscheint wie von Zauberhand.'),
        ('Punkte verbinden', 'Die nummerierten Punkte verbinden: 1, 2, 3 … und das Bild erscheint, bereit zum Ausmalen.'),
        ('Schattenspiel', 'Jedes Bild auf seinen Schatten ziehen. Ein erstes Formen-Puzzle.'),
        ('Bilder-Puzzle', 'Ein Bild aus 4, 6 oder 9 großen Teilen zusammensetzen, die von selbst einrasten.'),
        ('Paare finden', 'Immer zwei Karten umdrehen und die gleichen Bilder finden.'),
    ],
    'look_h': 'Schau mal rein',
    'alts': ['Tippen auf einen Teil des Dinosauriers füllt ihn mit Farbe', 'Die Bildersammlung mit Themen wie Tiere, Dinosaurier und Weltraum',
             'Malen nach Zahlen mit nummeriertem Bild und passenden Farben', 'Zauberbild: Reiben deckt ein verstecktes Bild auf',
             'Punkte verbinden: nummerierte Punkte werden verbunden', 'Eine gepunktete Linie mit dem Finger nachspuren', 'Bilder-Puzzle mit großen Teilen',
             'Paare finden mit Karten'],
    'themes_h': 'Über 600 Bilder in 18 Themen',
    'themes_sub': 'Große, freundliche Bilder mit dicken Linien, leicht zu treffen. Neue Bilder kommen mit kostenlosen Updates.',
    'themes': ['Halloween', 'Tiere', 'Dinosaurier', 'Einhörner', 'Insekten', 'Meerestiere', 'Weltraum', 'Weihnachten', 'Monster',
               'Fahrzeuge', 'Essen', 'Blumen', 'Gebäude', 'Vögel', 'Baustelle', 'Musik', 'Schule', 'Babykleidung'],
    'parents_h': 'Für die Kleinsten, mit gutem Gefühl für Eltern',
    'checks': [
        ('Keine Werbung, niemals.', 'Nichts springt auf, nichts will etwas verkaufen.'),
        ('Alles dabei.', 'Kostenlos: kein Abo, keine In-App-Käufe, nichts gesperrt.'),
        ('Keine Datenerfassung.', 'In der App: kein Konto, kein Tracking, keine Analyse.'),
        ('Komplett offline.', 'Ideal für Autofahrten und Flüge.'),
        ('Kein Richtig oder Falsch.', 'Keine Zeitlimits, keine Punkte, kein Verlieren. Jedes fertige Bild endet mit Konfetti.'),
        ('Elternsperre.', 'Einstellungen und Links aus der App heraus sind durch eine Rechenaufgabe für Erwachsene geschützt.'),
        ('Bilder bleiben erhalten.', 'Angefangene Bilder werden gespeichert, Lieblingsbilder lassen sich in Fotos sichern.'),
    ],
    'parents_alt': 'Für Eltern gemacht: keine Werbung, keine In-App-Käufe, keine Datenerfassung',
    'reviews_h': 'Das sagen Eltern',
    'reviews_sub': 'Rezensionen aus dem App Store, auf Englisch',
    'kids_h': 'Von kleinen Künstlern',
    'kids_sub': 'In der App ausgemalt und von ihren Eltern geteilt',
    'kids_alt': 'Ein Bild, das ein Kind in Little Color World ausgemalt hat',
    'nav': ['Spiele', 'Eltern', 'Hilfe'],
    'download': 'Laden',
    'kick_parents': 'Für Eltern',
    'kick_kids': 'Für die Kleinen',
    'kids_row_h': 'Ruhig, sanft und ganz für sie',
    'follow_h': 'Folge uns',
    'follow_sub': 'Neue Bilder, Tipps und kurze Clips aus der App',
    'help_h': 'Brauchst du Hilfe?',
    'help_p': 'Fragen, Ideen oder klappt etwas nicht? Schreib eine E-Mail; die Antwort kommt meist innerhalb von zwei Werktagen (auf Englisch oder mit Übersetzungshilfe auf Deutsch).',
    'faq_h': 'Häufige Fragen von Eltern',
    'faq': [
        ('Wie sichern wir ein Bild?', 'Tippe oben auf die rosa Kamerataste und dann auf den großen grünen Haken. Das Bild wird in der Fotos-App deines iPhones oder iPads gesichert.'),
        ('Beim Sichern heißt es, Fotos sei nicht erreichbar. Was tun?', 'Der Zugriff auf Fotos ist ausgeschaltet. Öffne die Einstellungen-App, tippe auf <strong>Little Color World</strong>, dann auf <strong>Fotos</strong>, und wähle <strong>Nur Fotos hinzufügen</strong>. Die App kann nur Bilder hinzufügen und sieht nie die Fotos auf deinem Gerät.'),
        ('Gehen die Bilder verloren, wenn wir die App schließen?', 'Nein. Jedes Bild wird beim Malen auf dem Gerät gespeichert, so kann dein Kind später weitermachen. Wird die App gelöscht, sind auch diese Bilder weg; sichere Lieblingsbilder also vorher in Fotos.'),
        ('Kann mein Kind einen Fehler rückgängig machen?', 'Ja. Der orange Pfeil nimmt die letzte Änderung zurück, der lila Pfeil holt sie wieder. Der Radiergummi entfernt die Farbe von einer Fläche.'),
        ('Kann man Musik und Töne ausschalten?', 'Ja. Die Musiktaste oben auf dem Startbildschirm schaltet die Musik aus. Für mehr tippe auf das Zahnrad, beantworte die Frage für Erwachsene und schalte Musik oder Tasten-Töne aus. Auch der Stummmodus schaltet alle Töne aus.'),
        ('In welchen Sprachen gibt es die App?', 'Deutsch, Englisch, Spanisch, Französisch, Portugiesisch, Japanisch, Koreanisch und traditionelles Chinesisch. Sie folgt der Sprache deines iPhones oder iPads; für eine andere Sprache nur für diese App öffne die Einstellungen, tippe auf <strong>Little Color World</strong> und dann auf <strong>Sprache</strong>.'),
        ('Braucht die App Internet?', 'Nein. Alles funktioniert offline, ideal für Autofahrten und Flüge. Ist das Gerät online, schaut die App beim Öffnen nach neuen Bildern. Dabei sendet sie nichts über Sie oder Ihr Kind.'),
        ('Warum zeigt die App ein sich drehendes Gerät?', 'Little Color World ist fürs Querformat gemacht. Dreh dein iPhone oder iPad quer, und es geht genau dort weiter.'),
        ('Auf welchen Geräten läuft die App?', 'iPhone mit iOS 16.4 oder neuer und iPad mit iPadOS 16.4 oder neuer. Einmal laden, auf beiden spielen.'),
    ],
    'made_by': 'Little Color World wird von Shekhar Kamble entwickelt',
    'help': 'Hilfe',
    'privacy': 'Datenschutzerklärung',
    'privacy_note': ' (auf Englisch)',
    'languages': 'Sprachen',
}

T['fr'] = {
    'title': 'Little Color World : coloriage pour les tout-petits sur iPhone et iPad',
    'description': '8 activités joyeuses pour les 2 à 5 ans sur iPhone et iPad : coloriage, tracer, coloriage magique, image magique, relier les points, jeu des ombres, puzzles et jeu des paires. Sans pub, sans abonnement, sans achat intégré.',
    'og_title': 'Little Color World : coloriage pour les tout-petits',
    'og_description': '8 activités et plus de 600 images pour les 2 à 5 ans sur iPhone et iPad. Gratuit, sans pub, sans abonnement, rien à débloquer.',
    'icon_alt': 'Icône de l’app Little Color World',
    'lead': '8 activités joyeuses et plus de 600 images pour les 2 à 5 ans, sur iPhone et iPad.<br />Gratuit, et tout est inclus.',
    'store': 'Télécharger dans l’App Store',
    'promises': ['Sans pub', 'Sans abonnement', 'Sans achat intégré', 'Aucune donnée collectée', 'Fonctionne hors ligne'],
    'act_h': '8 activités dans une seule app',
    'acts': [
        ('Coloriage', 'Touche une zone et elle se remplit de couleur. Pas de dépassement, pas d’erreur possible.'),
        ('Tracer', 'Suis une ligne pointillée du doigt. Une petite flèche montre où commencer.'),
        ('Coloriage magique', 'Choisis une couleur et ses zones s’illuminent doucement : même sans savoir lire, on s’y retrouve.'),
        ('Image magique', 'Frotte une page blanche du doigt et une image colorée apparaît, comme par magie.'),
        ('Relier les points', 'Relie les points numérotés : 1, 2, 3… et l’image apparaît, prête à colorier.'),
        ('Jeu des ombres', 'Fais glisser chaque image sur son ombre. Un premier puzzle de formes.'),
        ('Puzzle', 'Reconstitue une image avec 4, 6 ou 9 grosses pièces qui s’emboîtent toutes seules.'),
        ('Jeu des paires', 'Retourne deux cartes à la fois et trouve les images identiques.'),
    ],
    'look_h': 'Un aperçu',
    'alts': ['Toucher une partie du dinosaure la remplit de couleur', 'La collection d’images avec des thèmes comme Animaux, Dinosaures et Espace',
             'Coloriage magique avec une image numérotée et les couleurs correspondantes', 'Image magique : frotter révèle une image cachée',
             'Relier les points numérotés', 'Tracer un contour pointillé du doigt', 'Puzzle avec de grosses pièces', 'Jeu des paires avec des cartes'],
    'themes_h': 'Plus de 600 images en 18 thèmes',
    'themes_sub': 'De grands dessins sympathiques aux contours épais, faciles à toucher. De nouvelles images arrivent avec les mises à jour gratuites.',
    'themes': ['Halloween', 'Animaux', 'Dinosaures', 'Licornes', 'Insectes', 'Animaux marins', 'Espace', 'Noël', 'Monstres',
               'Véhicules', 'Nourriture', 'Fleurs', 'Bâtiments', 'Oiseaux', 'Chantier', 'Musique', 'École', 'Vêtements de bébé'],
    'parents_h': 'Pour les tout-petits, en toute confiance pour les parents',
    'checks': [
        ('Aucune pub, jamais.', 'Rien ne s’affiche par surprise, rien n’essaie de vendre.'),
        ('Tout est inclus.', 'Gratuit : ni abonnement ni achat intégré, rien de verrouillé.'),
        ('Aucune donnée collectée.', 'Dans l’app : pas de compte, pas de pistage, pas de statistiques.'),
        ('Entièrement hors ligne.', 'Idéal en voiture et en avion.'),
        ('Pas de mauvaise réponse.', 'Pas de chrono, pas de score, pas d’échec. Chaque dessin terminé se finit en confettis.'),
        ('Contrôle parental.', 'Les réglages et les liens vers l’extérieur sont protégés par un calcul que seuls les adultes peuvent faire.'),
        ('Leurs dessins sont gardés.', 'Les dessins en cours sont conservés et les plus beaux peuvent être enregistrés dans Photos.'),
    ],
    'parents_alt': 'Pensé pour les parents : sans pub, sans achat intégré, aucune donnée collectée',
    'reviews_h': 'Ce que disent les parents',
    'reviews_sub': 'Avis de l’App Store, en anglais',
    'kids_h': 'Par de petits artistes',
    'kids_sub': 'Coloriés dans l’app et partagés par leurs parents',
    'kids_alt': 'Un dessin colorié par un enfant dans Little Color World',
    'nav': ['Activités', 'Parents', 'Aide'],
    'download': 'Télécharger',
    'kick_parents': 'Pour les parents',
    'kick_kids': 'Pour les petits',
    'kids_row_h': 'Calme, douce et rien qu’à eux',
    'follow_h': 'Suivez-nous',
    'follow_sub': 'Nouveaux dessins, astuces et petites vidéos de l’app',
    'help_h': 'Besoin d’aide ?',
    'help_p': 'Une question, une idée ou quelque chose qui ne marche pas ? Envoyez un e-mail : vous aurez une réponse, en général sous deux jours ouvrés (en anglais, ou en français avec l’aide d’un traducteur).',
    'faq_h': 'Les questions des parents',
    'faq': [
        ('Comment enregistrer un dessin ?', 'Touchez le bouton rose de l’appareil photo en haut du dessin, puis la grande coche verte. Le dessin est enregistré dans l’app Photos de votre iPhone ou iPad.'),
        ('L’enregistrement dit qu’il n’a pas accès à Photos. Que faire ?', 'L’accès à Photos est désactivé. Ouvrez l’app Réglages, touchez <strong>Little Color World</strong>, puis <strong>Photos</strong>, et choisissez <strong>Ajouter des photos uniquement</strong>. L’app peut seulement ajouter des images ; elle ne voit jamais les photos de votre appareil.'),
        ('Les dessins sont-ils perdus si on ferme l’app ?', 'Non. Chaque dessin est enregistré sur l’appareil pendant que votre enfant colorie, il peut donc continuer plus tard. Supprimer l’app supprime aussi ces dessins : enregistrez d’abord les plus beaux dans Photos.'),
        ('Mon enfant peut-il annuler une erreur ?', 'Oui. La flèche orange annule la dernière action et la flèche violette la rétablit. La gomme efface la couleur d’une zone.'),
        ('Peut-on couper la musique ou les sons ?', 'Oui. Le bouton musique en haut de l’écran d’accueil coupe la musique. Pour plus d’options, touchez la roue dentée, répondez à la question pour les adultes et désactivez Musique ou Sons des boutons. Le mode silencieux coupe aussi tous les sons.'),
        ('En quelles langues est l’app ?', 'Français, anglais, espagnol, allemand, portugais, japonais, coréen et chinois traditionnel. Elle suit la langue de votre iPhone ou iPad ; pour en choisir une autre pour cette app seulement, ouvrez Réglages, touchez <strong>Little Color World</strong>, puis <strong>Langue</strong>.'),
        ('Faut-il Internet ?', 'Non. Tout fonctionne hors ligne, idéal en voiture et en avion. Quand l’appareil est connecté, l’app vérifie à l’ouverture s’il y a de nouveaux dessins, sans rien envoyer sur vous ni sur votre enfant.'),
        ('Pourquoi l’app montre-t-elle un appareil qui tourne ?', 'Little Color World se tient à l’horizontale. Tournez votre iPhone ou iPad et le coloriage reprend là où il s’était arrêté.'),
        ('Sur quels appareils fonctionne-t-elle ?', 'iPhone avec iOS 16.4 ou ultérieur, et iPad avec iPadOS 16.4 ou ultérieur. Téléchargée une fois, elle marche sur les deux.'),
    ],
    'made_by': 'Little Color World est créée par Shekhar Kamble',
    'help': 'Aide',
    'privacy': 'Politique de confidentialité',
    'privacy_note': ' (en anglais)',
    'languages': 'Langues',
}

T['pt'] = {
    'title': 'Little Color World: desenhos para colorir para crianças no iPhone e iPad',
    'description': '8 atividades divertidas para crianças de 2 a 5 anos no iPhone e iPad: colorir, cobrir o traço, colorir por números, imagem mágica, ligue os pontos, jogo das sombras, quebra-cabeça e jogo da memória. Sem anúncios, sem assinatura, sem compras no app.',
    'og_title': 'Little Color World: colorir para os pequenos',
    'og_description': '8 atividades e mais de 600 desenhos para crianças de 2 a 5 anos no iPhone e iPad. Grátis, sem anúncios, sem assinatura, nada para desbloquear.',
    'icon_alt': 'Ícone do app Little Color World',
    'lead': '8 atividades divertidas e mais de 600 desenhos para crianças de 2 a 5 anos, no iPhone e iPad.<br />Grátis, com tudo incluído.',
    'store': 'Baixar na App Store',
    'promises': ['Sem anúncios', 'Sem assinatura', 'Sem compras no app', 'Nenhum dado coletado', 'Funciona offline'],
    'act_h': '8 atividades em um app',
    'acts': [
        ('Colorir', 'Toque em uma parte e ela se enche de cor. Sem sair da linha, sem errar.'),
        ('Cobrir o traço', 'Siga uma linha pontilhada com o dedo. Uma setinha mostra onde começar.'),
        ('Colorir por números', 'Escolha uma tinta e as partes dela brilham suavemente, então até quem não lê consegue combinar.'),
        ('Imagem mágica', 'Esfregue uma página em branco com o dedo e um desenho colorido aparece, como mágica.'),
        ('Ligue os pontos', 'Ligue os pontos numerados: 1, 2, 3… e o desenho aparece, pronto para colorir.'),
        ('Jogo das sombras', 'Arraste cada desenho até a sua sombra. Um primeiro quebra-cabeça de formas.'),
        ('Quebra-cabeça', 'Monte um desenho com 4, 6 ou 9 peças grandes que se encaixam sozinhas.'),
        ('Jogo da memória', 'Vire duas cartas de cada vez e encontre os desenhos iguais.'),
    ],
    'look_h': 'Dê uma olhada',
    'alts': ['Tocar em uma parte do dinossauro enche de cor', 'A coleção de desenhos com temas como Animais, Dinossauros e Espaço',
             'Colorir por números com um desenho numerado e as tintas certas', 'Imagem mágica: esfregar revela um desenho escondido',
             'Ligue os pontos numerados', 'Cobrindo um contorno pontilhado com o dedo', 'Quebra-cabeça com peças grandes', 'Jogo da memória com cartas'],
    'themes_h': 'Mais de 600 desenhos em 18 temas',
    'themes_sub': 'Desenhos grandes e simpáticos com contornos grossos, fáceis de tocar. Desenhos novos chegam em atualizações gratuitas.',
    'themes': ['Halloween', 'Animais', 'Dinossauros', 'Unicórnios', 'Insetos', 'Animais marinhos', 'Espaço', 'Natal', 'Monstros',
               'Veículos', 'Comida', 'Flores', 'Construções', 'Pássaros', 'Obras', 'Música', 'Escola', 'Roupas de bebê'],
    'parents_h': 'Feito para os pequenos, com a confiança dos pais',
    'checks': [
        ('Sem anúncios, nunca.', 'Nada aparece de surpresa e nada tenta vender.'),
        ('Tudo incluído.', 'Grátis: sem assinatura, sem compras no app, nada bloqueado.'),
        ('Nenhum dado coletado.', 'No app: sem conta, sem rastreamento, sem estatísticas.'),
        ('Funciona totalmente offline.', 'Perfeito para viagens de carro e de avião.'),
        ('Sem resposta errada.', 'Sem cronômetro, sem pontos, sem perder. Todo desenho pronto termina com confete.'),
        ('Controle para adultos.', 'Os ajustes e os links para fora do app ficam atrás de uma conta que só adultos sabem resolver.'),
        ('Guarda os desenhos.', 'Os desenhos não terminados ficam salvos, e os favoritos podem ir para Fotos.'),
    ],
    'parents_alt': 'Feito para os pais: sem anúncios, sem compras no app, nenhum dado coletado',
    'reviews_h': 'O que dizem os pais',
    'reviews_sub': 'Avaliações da App Store, em inglês',
    'kids_h': 'Feitos por pequenos artistas',
    'kids_sub': 'Desenhos coloridos no app e compartilhados pelos pais',
    'kids_alt': 'Um desenho colorido por uma criança no Little Color World',
    'nav': ['Atividades', 'Pais', 'Ajuda'],
    'download': 'Baixar',
    'kick_parents': 'Para os pais',
    'kick_kids': 'Para os pequenos',
    'kids_row_h': 'Calmo, gentil e todo deles',
    'follow_h': 'Acompanhe',
    'follow_sub': 'Desenhos novos, dicas e vídeos curtos do app',
    'help_h': 'Precisa de ajuda?',
    'help_p': 'Dúvidas, ideias ou algo que não funciona? Mande um e-mail e você terá resposta, geralmente em até dois dias úteis (em inglês, ou em português com ajuda de um tradutor).',
    'faq_h': 'Perguntas dos pais',
    'faq': [
        ('Como salvamos um desenho?', 'Toque no botão rosa da câmera no alto do desenho e depois no grande visto verde. O desenho é salvo no app Fotos do seu iPhone ou iPad.'),
        ('Ao salvar, diz que não acessa as Fotos. O que fazer?', 'O acesso às Fotos está desligado. Abra o app Ajustes, toque em <strong>Little Color World</strong>, depois em <strong>Fotos</strong>, e escolha <strong>Adicionar Apenas Fotos</strong>. O app só consegue adicionar desenhos; nunca vê as fotos do seu aparelho.'),
        ('Os desenhos se perdem se fecharmos o app?', 'Não. Cada desenho é salvo no aparelho enquanto a criança pinta, então ela pode continuar depois. Apagar o app também apaga esses desenhos; salve os favoritos em Fotos antes.'),
        ('A criança pode desfazer um erro?', 'Sim. A seta laranja desfaz a última mudança e a roxa traz de volta. A borracha tira a tinta de uma parte do desenho.'),
        ('Dá para desligar a música ou os sons?', 'Sim. O botão de música no alto da tela inicial desliga a música. Para mais opções, toque na engrenagem, responda à pergunta para adultos e desligue Música ou Sons dos botões. O modo silencioso também desliga todos os sons.'),
        ('Em quais idiomas está o app?', 'Português, inglês, espanhol, alemão, francês, japonês, coreano e chinês tradicional. Ele segue o idioma do seu iPhone ou iPad; para escolher outro só para este app, abra Ajustes, toque em <strong>Little Color World</strong> e depois em <strong>Idioma</strong>.'),
        ('Precisa de internet?', 'Não. Tudo funciona offline, pronto para viagens de carro e de avião. Quando o aparelho está conectado, o app procura desenhos novos ao abrir, sem enviar nada sobre você ou seu filho.'),
        ('Por que o app mostra um aparelho girando?', 'O Little Color World é feito para usar na horizontal. Gire o iPhone ou iPad e a pintura continua de onde parou.'),
        ('Em quais aparelhos funciona?', 'iPhone com iOS 16.4 ou posterior, e iPad com iPadOS 16.4 ou posterior. Baixe uma vez e use nos dois.'),
    ],
    'made_by': 'Little Color World é feito por Shekhar Kamble',
    'help': 'Ajuda',
    'privacy': 'Política de privacidade',
    'privacy_note': ' (em inglês)',
    'languages': 'Idiomas',
}

T['ja'] = {
    'title': 'Little Color World：幼児向けぬりえアプリ（iPhone・iPad）',
    'description': '2〜5歳向けのiPhone・iPadアプリ。ぬりえ、なぞりがき、すうじぬりえ、まほうのえ、てんつなぎ、かげあわせ、パズル、ペアさがしの8つのあそび。広告なし、サブスクなし、アプリ内課金なし。',
    'og_title': 'Little Color World：幼児向けぬりえ',
    'og_description': '2〜5歳向けの8つのあそびと、600まい以上の絵。無料で、広告なし・サブスクなし・追加購入なし。',
    'icon_alt': 'Little Color World のアプリアイコン',
    'lead': '2〜5歳のための8つのあそびと、600まい以上の絵。iPhone と iPad で遊べます。<br />無料で、すべてが入っています。',
    'store': 'App Store からダウンロード',
    'promises': ['広告なし', 'サブスクなし', 'アプリ内課金なし', 'データ収集なし', 'オフラインで使える'],
    'act_h': '8つのあそびが1つに',
    'acts': [
        ('ぬりえ', 'タップするとその部分に色がつきます。はみ出しも、失敗もありません。'),
        ('なぞりがき', '点線を指でなぞります。やさしい矢印がスタート地点を教えてくれます。'),
        ('すうじぬりえ', '色をえらぶと、その色の場所がふんわり光るので、字が読めなくてもできます。'),
        ('まほうのえ', '白いページを指でこすると、カラフルな絵がまほうのようにあらわれます。'),
        ('てんつなぎ', '番号の点を1、2、3…とつなぐと、絵があらわれて、ぬりえができます。'),
        ('かげあわせ', '絵をそのかげまでドラッグ。はじめての形あわせパズルです。'),
        ('パズル', '4・6・9まいの大きなピースで絵を完成。ピースはぴたっとはまります。'),
        ('ペアさがし', 'カードを2まいずつめくって、おなじ絵をさがします。'),
    ],
    'look_h': 'アプリの画面',
    'alts': ['恐竜の一部をタップすると色がつく', 'どうぶつ、きょうりゅう、うちゅうなどのテーマがある絵のコレクション',
             '番号つきの絵と同じ色の絵の具で遊ぶすうじぬりえ', 'まほうのえ：こすると、かくれた絵があらわれる',
             'てんつなぎ：番号の点をつなぐ', '点線の輪郭を指でなぞる', '大きなピースのパズル', 'カードのペアさがし'],
    'themes_h': '18のテーマ、600まい以上の絵',
    'themes_sub': '太い線の大きくてやさしい絵で、タップしやすくなっています。新しい絵は無料アップデートで追加されます。',
    'themes': ['ハロウィン', 'どうぶつ', 'きょうりゅう', 'ユニコーン', 'むし', 'うみの いきもの', 'うちゅう', 'クリスマス', 'モンスター',
               'のりもの', 'たべもの', 'おはな', 'たてもの', 'とり', 'こうじの くるま', 'おんがく', 'がっこう', 'ベビーふく'],
    'parents_h': '小さな子どものために、保護者も安心',
    'checks': [
        ('広告は一切なし。', '何も飛び出さず、何も売りこみません。'),
        ('すべて入っています。', '無料。サブスクなし、アプリ内課金なし、ロックされたものもありません。'),
        ('データ収集なし。', 'アプリにはアカウントも、トラッキングも、分析ツールもありません。'),
        ('完全オフライン。', '車や飛行機での移動中にもぴったり。'),
        ('まちがいはありません。', '時間制限も点数も失敗もなし。絵ができると紙ふぶきでお祝いします。'),
        ('保護者用ロック。', '設定と外部へのリンクは、おとなにしか解けない計算問題で守られています。'),
        ('作品を保存。', 'とちゅうの絵は保存され、お気に入りは写真に保存できます。'),
    ],
    'parents_alt': '保護者のために：広告なし、アプリ内課金なし、データ収集なし',
    'reviews_h': '保護者の声',
    'reviews_sub': 'App Storeのレビュー（英語）',
    'kids_h': 'ちいさなアーティストの作品',
    'kids_sub': 'アプリでぬって、保護者の方がシェアしてくれた絵',
    'kids_alt': 'Little Color Worldで子どもがぬった絵',
    'nav': ['あそび', '保護者の方へ', 'サポート'],
    'download': 'ダウンロード',
    'kick_parents': '保護者の方へ',
    'kick_kids': '小さな子に',
    'kids_row_h': 'おだやかで、やさしく、その子だけのもの',
    'follow_h': 'フォローしてね',
    'follow_sub': '新しいぬりえ、ヒント、アプリの短い動画',
    'help_h': 'お困りですか？',
    'help_p': 'ご質問、ご意見、うまく動かないことがあればメールでお知らせください。通常2営業日以内にお返事します（英語、または翻訳ツールを使った日本語でのお返事になります）。',
    'faq_h': '保護者の方からのよくある質問',
    'faq': [
        ('絵を保存するには？', '絵の上にあるピンクのカメラボタンをタップし、大きな緑のチェックをタップします。iPhone や iPad の「写真」アプリに保存されます。'),
        ('保存すると「写真」にアクセスできないと表示されます。', '「写真」へのアクセスがオフになっています。「設定」アプリを開き、<strong>Little Color World</strong>、<strong>写真</strong> の順にタップして <strong>写真の追加のみ</strong> を選んでください。アプリは絵を追加できるだけで、端末の写真を見ることはありません。'),
        ('アプリを閉じると絵は消えますか？', 'いいえ。ぬっているあいだ、絵は端末に保存されるので、あとから続きができます。アプリを削除すると絵も消えるので、お気に入りは先に「写真」に保存してください。'),
        ('まちがえたら元に戻せますか？', 'はい。オレンジの矢印で直前の操作を取り消し、紫の矢印でやり直せます。けしゴムで一部分の色を消せます。'),
        ('音楽や効果音は消せますか？', 'はい。ホーム画面の上にある音楽ボタンで音楽を止められます。さらに、歯車をタップしておとな向けの問題に答えると、「音楽」と「ボタンの音」をオフにできます。消音モードでもすべての音が止まります。'),
        ('何語に対応していますか？', '日本語、英語、スペイン語、ドイツ語、フランス語、ポルトガル語、韓国語、繁体字中国語です。iPhone や iPad の言語にあわせて表示されます。このアプリだけ別の言語にするには、「設定」アプリで <strong>Little Color World</strong>、<strong>言語</strong> の順にタップしてください。'),
        ('インターネットは必要ですか？', 'いいえ。すべてオフラインで使えるので、移動中にもぴったりです。端末がオンラインのときは、アプリを開いたときに新しい絵がないか確認します。お子さまやご家族の情報は何も送りません。'),
        ('端末が回転する絵が出るのはなぜ？', 'Little Color World は横向きで使うアプリです。iPhone や iPad を横向きにすると、続きから遊べます。'),
        ('対応機種は？', 'iOS 16.4 以降の iPhone と、iPadOS 16.4 以降の iPad。一度入手すれば両方で使えます。'),
    ],
    'made_by': 'Little Color World の開発：Shekhar Kamble',
    'help': 'サポート',
    'privacy': 'プライバシーポリシー',
    'privacy_note': '（英語）',
    'languages': '言語',
}

T['ko'] = {
    'title': 'Little Color World: 유아용 색칠놀이 앱 (iPhone·iPad)',
    'description': '2~5세를 위한 iPhone·iPad 앱. 색칠하기, 따라 그리기, 숫자 색칠, 마법 그림, 점 잇기, 그림자 맞추기, 퍼즐, 짝 맞추기까지 8가지 놀이. 광고 없음, 구독 없음, 앱 내 구매 없음.',
    'og_title': 'Little Color World: 유아용 색칠놀이',
    'og_description': '2~5세를 위한 8가지 놀이와 600장이 넘는 그림. 무료이고 광고도, 구독도, 추가 구매도 없어요.',
    'icon_alt': 'Little Color World 앱 아이콘',
    'lead': '2~5세를 위한 8가지 놀이와 600장이 넘는 그림, iPhone과 iPad에서 즐겨요.<br />무료이고 모든 것이 포함돼요.',
    'store': 'App Store에서 다운로드',
    'promises': ['광고 없음', '구독 없음', '앱 내 구매 없음', '데이터 수집 없음', '오프라인 사용'],
    'act_h': '앱 하나에 8가지 놀이',
    'acts': [
        ('색칠하기', '한 곳을 누르면 색이 채워져요. 선 밖으로 나갈 걱정도, 틀릴 일도 없어요.'),
        ('따라 그리기', '점선을 손가락으로 따라가요. 친절한 화살표가 시작할 곳을 알려 줘요.'),
        ('숫자 색칠', '색을 고르면 그 자리가 은은하게 빛나서, 글을 몰라도 맞출 수 있어요.'),
        ('마법 그림', '하얀 종이를 손가락으로 문지르면 알록달록한 그림이 마법처럼 나타나요.'),
        ('점 잇기', '번호 점을 1, 2, 3… 이으면 그림이 나타나고, 바로 색칠할 수 있어요.'),
        ('그림자 맞추기', '그림을 그림자 위로 끌어다 놓아요. 첫 모양 퍼즐이에요.'),
        ('퍼즐', '4, 6, 9조각의 큰 조각으로 그림을 완성해요. 조각이 쏙 맞춰져요.'),
        ('짝 맞추기', '카드를 두 장씩 뒤집어 같은 그림을 찾아요.'),
    ],
    'look_h': '미리 보기',
    'alts': ['공룡의 한 부분을 누르면 색이 채워져요', '동물, 공룡, 우주 같은 주제가 있는 그림 모음', '번호 그림과 같은 색 물감으로 하는 숫자 색칠',
             '마법 그림: 문지르면 숨은 그림이 나타나요', '점 잇기: 번호 점을 이어요', '점선 윤곽을 손가락으로 따라 그리기', '큰 조각 퍼즐', '카드 짝 맞추기'],
    'themes_h': '18가지 주제, 600장이 넘는 그림',
    'themes_sub': '굵은 선의 크고 친근한 그림이라 누르기 쉬워요. 새 그림은 무료 업데이트로 추가돼요.',
    'themes': ['핼러윈', '동물', '공룡', '유니콘', '곤충', '바다 동물', '우주', '크리스마스', '몬스터',
               '탈것', '음식', '꽃', '건물', '새', '공사장', '음악', '학교', '아기 옷'],
    'parents_h': '아이를 위해, 부모님도 안심',
    'checks': [
        ('광고는 절대 없어요.', '갑자기 뜨는 것도, 무언가를 팔려는 것도 없어요.'),
        ('모두 포함.', '무료예요. 구독도, 앱 내 구매도, 잠긴 것도 없어요.'),
        ('데이터 수집 없음.', '앱에는 계정도, 추적도, 분석 도구도 없어요.'),
        ('완전한 오프라인.', '자동차나 비행기 여행에 딱이에요.'),
        ('틀린 답은 없어요.', '시간 제한도, 점수도, 실패도 없어요. 그림을 완성하면 색종이가 쏟아져요.'),
        ('보호자 잠금.', '설정과 외부 링크는 어른만 풀 수 있는 계산 문제로 보호돼요.'),
        ('작품을 저장해요.', '그리던 그림은 남아 있고, 마음에 드는 그림은 사진에 저장할 수 있어요.'),
    ],
    'parents_alt': '부모님을 위해: 광고 없음, 앱 내 구매 없음, 데이터 수집 없음',
    'reviews_h': '부모님들의 후기',
    'reviews_sub': 'App Store 리뷰 (영어)',
    'kids_h': '꼬마 화가들의 작품',
    'kids_sub': '앱에서 색칠하고 부모님이 보내 준 그림',
    'kids_alt': 'Little Color World에서 아이가 색칠한 그림',
    'nav': ['놀이', '부모님께', '도움말'],
    'download': '다운로드',
    'kick_parents': '부모님께',
    'kick_kids': '아이에게',
    'kids_row_h': '차분하고 다정한, 아이만의 공간',
    'follow_h': '팔로우하기',
    'follow_sub': '새 그림, 팁, 앱의 짧은 영상',
    'help_h': '도움이 필요하신가요?',
    'help_p': '질문이나 아이디어가 있거나 잘 안 되는 것이 있다면 이메일을 보내 주세요. 보통 영업일 기준 2일 안에 답장을 드려요 (영어, 또는 번역기를 이용한 한국어로 답장해요).',
    'faq_h': '부모님들이 자주 묻는 질문',
    'faq': [
        ('그림은 어떻게 저장하나요?', '그림 위쪽의 분홍색 카메라 버튼을 누른 다음 큰 초록색 체크를 누르세요. iPhone이나 iPad의 사진 앱에 저장돼요.'),
        ('저장하려는데 사진에 접근할 수 없다고 나와요.', '사진 접근이 꺼져 있어요. 설정 앱을 열고 <strong>Little Color World</strong>, <strong>사진</strong>을 차례로 누른 뒤 <strong>사진 추가만</strong>을 고르세요. 앱은 그림을 추가만 할 수 있고, 기기의 사진은 절대 보지 않아요.'),
        ('앱을 닫으면 그림이 사라지나요?', '아니요. 색칠하는 동안 그림이 기기에 저장되니 나중에 이어서 할 수 있어요. 앱을 지우면 그림도 지워지니, 마음에 드는 그림은 먼저 사진에 저장하세요.'),
        ('아이가 실수를 되돌릴 수 있나요?', '네. 주황색 화살표는 마지막 동작을 취소하고, 보라색 화살표는 다시 되돌려요. 지우개로 한 부분의 색을 지울 수 있어요.'),
        ('음악이나 효과음을 끌 수 있나요?', '네. 홈 화면 위쪽의 음악 버튼으로 음악을 끌 수 있어요. 더 많은 설정은 톱니바퀴를 누르고 어른용 문제를 푼 뒤 음악이나 버튼 소리를 끄세요. 무음 모드에서도 모든 소리가 꺼져요.'),
        ('어떤 언어를 지원하나요?', '한국어, 영어, 스페인어, 독일어, 프랑스어, 포르투갈어, 일본어, 번체 중국어예요. iPhone이나 iPad의 언어를 따르고, 이 앱만 다른 언어로 쓰려면 설정 앱에서 <strong>Little Color World</strong>, <strong>언어</strong>를 차례로 누르세요.'),
        ('인터넷이 필요한가요?', '아니요. 모두 오프라인으로 돼서 여행 중에도 딱이에요. 기기가 온라인일 때는 앱을 열 때 새 그림이 있는지 확인해요. 아이나 가족에 대한 정보는 아무것도 보내지 않아요.'),
        ('왜 앱에 기기가 돌아가는 그림이 나오나요?', 'Little Color World는 가로로 들고 쓰는 앱이에요. iPhone이나 iPad를 가로로 돌리면 하던 곳에서 이어져요.'),
        ('어떤 기기에서 쓸 수 있나요?', 'iOS 16.4 이상의 iPhone과 iPadOS 16.4 이상의 iPad. 한 번 받으면 둘 다에서 쓸 수 있어요.'),
    ],
    'made_by': 'Little Color World 개발: Shekhar Kamble',
    'help': '도움말',
    'privacy': '개인정보 처리방침',
    'privacy_note': ' (영어)',
    'languages': '언어',
}

T['zh'] = {
    'title': 'Little Color World：幼兒著色畫 App（iPhone・iPad）',
    'description': '專為 2 到 5 歲設計的 iPhone 與 iPad App：著色、描描看、數字著色、魔法圖畫、連點成畫、影子配對、拼圖和翻牌配對，共 8 種遊戲。沒有廣告、沒有訂閱、沒有 App 內購買。',
    'og_title': 'Little Color World：幼兒著色畫',
    'og_description': '為 2 到 5 歲孩子準備的 8 種遊戲和 600 多張圖畫。免費：沒有廣告、沒有訂閱、不用解鎖。',
    'icon_alt': 'Little Color World App 圖示',
    'lead': '為 2 到 5 歲孩子準備的 8 種遊戲和 600 多張圖畫，iPhone 和 iPad 都能玩。<br />免費，全部內容都包含在內。',
    'store': '在 App Store 下載',
    'promises': ['沒有廣告', '沒有訂閱', '沒有 App 內購買', '不收集資料', '可離線使用'],
    'act_h': '一個 App，8 種遊戲',
    'acts': [
        ('著色', '點一下，那個區塊就填滿顏色。不會塗出線，也不會塗錯。'),
        ('描描看', '用手指沿著虛線描。親切的箭頭會告訴你從哪裡開始。'),
        ('數字著色', '選一個顏色，對應的區塊就會輕輕發亮，不識字也能配對。'),
        ('魔法圖畫', '用手指擦一擦白紙，彩色的圖畫就像魔法一樣出現。'),
        ('連點成畫', '依照 1、2、3… 把點連起來，圖畫就會出現，馬上可以著色。'),
        ('影子配對', '把每張圖拖到它的影子上。孩子的第一個形狀拼圖。'),
        ('拼圖', '用 4、6 或 9 片大拼圖拼回一張圖，拼圖片會自動卡好。'),
        ('翻牌配對', '一次翻兩張卡片，找出一樣的圖。'),
    ],
    'look_h': '看看畫面',
    'alts': ['點一下恐龍的一部分就填滿顏色', '有動物、恐龍、太空等主題的圖畫收藏', '用編號圖畫和相同顏色進行的數字著色',
             '魔法圖畫：擦一擦就出現隱藏的圖', '連點成畫：把編號的點連起來', '用手指描虛線輪廓', '大片拼圖', '翻牌配對遊戲'],
    'themes_h': '18 個主題、600 多張圖畫',
    'themes_sub': '線條粗、尺寸大又可愛的圖畫，很容易點選。新圖畫會透過免費更新加入。',
    'themes': ['萬聖節', '動物', '恐龍', '獨角獸', '昆蟲', '海洋動物', '太空', '聖誕節', '小怪獸',
               '交通工具', '食物', '花朵', '建築', '鳥類', '工程車', '音樂', '學校', '寶寶衣服'],
    'parents_h': '為小小孩設計，讓家長安心',
    'checks': [
        ('永遠沒有廣告。', '不會跳出任何東西，也不會推銷。'),
        ('全部都包含。', '免費：沒有訂閱、沒有 App 內購買、沒有鎖住的內容。'),
        ('不收集任何資料。', 'App 裡沒有帳號、沒有追蹤、沒有分析工具。'),
        ('完全離線。', '開車或搭飛機時都很適合。'),
        ('沒有錯誤答案。', '沒有計時、沒有分數、不會失敗。每完成一張圖都有彩帶慶祝。'),
        ('家長鎖。', '設定和外部連結都由只有大人會算的算術題保護。'),
        ('保存作品。', '沒畫完的圖會保留，喜歡的作品可以存到照片。'),
    ],
    'parents_alt': '為家長設計：沒有廣告、沒有 App 內購買、不收集資料',
    'reviews_h': '家長怎麼說',
    'reviews_sub': 'App Store 評論（英文）',
    'kids_h': '小小畫家的作品',
    'kids_sub': '在 App 裡塗色、由家長分享的圖',
    'kids_alt': '孩子在 Little Color World 裡塗色的圖',
    'nav': ['活動', '給家長', '說明'],
    'download': '下載',
    'kick_parents': '給家長',
    'kick_kids': '給小朋友',
    'kids_row_h': '安靜、溫柔，完全屬於孩子',
    'follow_h': '追蹤我們',
    'follow_sub': '新圖案、小提示和 App 短片',
    'help_h': '需要幫忙嗎？',
    'help_p': '有問題、想法，或有東西不正常嗎？請寄電子郵件給我們，通常會在兩個工作天內回覆（以英文，或藉助翻譯工具以中文回覆）。',
    'faq_h': '家長常見問題',
    'faq': [
        ('怎麼儲存一張畫？', '點圖畫上方的粉紅色相機按鈕，再點大大的綠色勾勾。圖畫會存到 iPhone 或 iPad 的「照片」App。'),
        ('儲存時說無法取用照片，怎麼辦？', '照片權限已關閉。打開「設定」App，依序點 <strong>Little Color World</strong>、<strong>照片</strong>，選擇 <strong>僅限加入照片</strong>。App 只能加入圖畫，永遠看不到裝置上的照片。'),
        ('關掉 App 後圖畫會不見嗎？', '不會。孩子著色時，圖畫會存在裝置上，之後可以繼續。刪除 App 也會刪除這些圖畫，所以請先把喜歡的作品存到照片。'),
        ('孩子可以復原錯誤嗎？', '可以。橘色箭頭會復原上一步，紫色箭頭可以重做。橡皮擦可以清除某個區塊的顏色。'),
        ('可以關掉音樂或音效嗎？', '可以。主畫面上方的音樂按鈕可以關掉音樂。更多設定請點齒輪，回答給大人的問題，再關閉「音樂」或「按鈕音效」。靜音模式也會關閉所有聲音。'),
        ('支援哪些語言？', '繁體中文、英文、西班牙文、德文、法文、葡萄牙文、日文和韓文。App 會跟隨 iPhone 或 iPad 的語言；若只想讓這個 App 使用其他語言，請打開「設定」，依序點 <strong>Little Color World</strong>、<strong>語言</strong>。'),
        ('需要網路嗎？', '不需要。全部都能離線使用，外出時也很方便。裝置連上網路時，App 開啟後會檢查有沒有新圖畫，不會傳送任何關於您或孩子的資料。'),
        ('為什麼 App 會出現裝置轉動的圖？', 'Little Color World 要橫著拿。把 iPhone 或 iPad 轉成橫向，就能從剛才的地方繼續。'),
        ('支援哪些裝置？', '使用 iOS 16.4 或更新版本的 iPhone，以及 iPadOS 16.4 或更新版本的 iPad。下載一次，兩種裝置都能用。'),
    ],
    'made_by': 'Little Color World 由 Shekhar Kamble 製作',
    'help': '說明',
    'privacy': '隱私權政策',
    'privacy_note': '（英文）',
    'languages': '語言',
}

def e(s: str) -> str:
    return html.escape(s, quote=True)

def alternates() -> str:
    lines = [f'    <link rel="alternate" hreflang="{hl}" href="{BASE}{folder}" />' for _, hl, folder, _, _ in LANGS]
    lines.append(f'    <link rel="alternate" hreflang="x-default" href="{BASE}" />')
    return '\n'.join(lines)

def structured_data(t: dict, code: str, folder: str) -> str:
    """The app described for search engines (schema.org MobileApplication), with its App Store link. No price or rating."""
    data = {
        '@context': 'https://schema.org',
        '@type': 'MobileApplication',
        'name': 'Little Color World',
        'description': t['description'],
        'operatingSystem': 'iOS 16.4 or later, iPadOS 16.4 or later',
        'applicationCategory': 'EducationalApplication',
        'contentRating': '4+',
        'inLanguage': [hl for _, hl, _, _, _ in LANGS],
        'audience': {'@type': 'PeopleAudience', 'suggestedMinAge': 2, 'suggestedMaxAge': 5},
        'image': f'{BASE}media/{code}/01-eight-activities.jpg',
        'url': f'{BASE}{folder}',
        'author': {'@type': 'Person', 'name': 'Shekhar Kamble'},
        'downloadUrl': APP_STORE_URL,
        'installUrl': APP_STORE_URL,
    }
    return json.dumps(data, ensure_ascii=False, indent=2).replace('\n', '\n    ')

def page(code: str, hl: str, folder: str, email: str) -> str:
    t = T[code]
    up = '../' if folder else ''
    media = f'{up}media/{code}/'
    # The app's Home title (src/ui/RainbowTitle.tsx): its seven letter colours, counted on across the spaces.
    letters = [c for c in 'Little Color World' if c != ' ']
    h1 = ' '.join(''.join(f'<span style="color:{TITLE_COLORS[(sum(len(w) for w in words[:k]) + j) % 7]}">{c}</span>'
                          for j, c in enumerate(word))
                  for words in ['Little Color World'.split()] for k, word in enumerate(words))
    # "Take a look" (owner 2027-01-03, after littlelinesapp.com): one screenshot at a time, with its
    # activity's name and line beside it, moving on as the page scrolls (site/backdrop.js). Without the script, or with
    # Reduce Motion, the steps simply stack.
    story_text = [(EMOJI[0], t['acts'][0]), ('📚', (t['themes_h'], t['themes_sub'])), (EMOJI[2], t['acts'][2]),
                  (EMOJI[3], t['acts'][3]), (EMOJI[4], t['acts'][4]), (EMOJI[1], t['acts'][1]), (EMOJI[6], t['acts'][6]),
                  (EMOJI[7], t['acts'][7])]
    assert len(story_text) == len(GALLERY) == len(t['alts'])
    # The theme names, in words, under the pictures step (the themes section was folded in here, owner 2027-01-03).
    sep = '、' if code in ('ja', 'zh') else ', '
    theme_line = f'<p class="theme-names">{e(sep.join(t["themes"]))}</p>'
    gallery = '\n'.join(
        f'''          <li class="story-step">
            <div class="story-words"><h3><span aria-hidden="true">{emo}</span> {e(name)}</h3><p>{e(line)}</p>{theme_line if i == 1 else ''}</div>
            <div class="story-frame"><img src="{media}{GALLERY[i]}.jpg" alt="{e(t['alts'][i])}" width="1100" height="825" loading="lazy" /></div>
          </li>'''
        for i, (emo, (name, line)) in enumerate(story_text))
    # Two slowly drifting rows (owner 2027-01-03), each its pictures twice so the loop is seamless; the copies are hidden
    # from screen readers and, with Reduce Motion, from view (style.css .kids-strip).
    dup_attr = ' class="dup" aria-hidden="true"'
    alt = e(t['kids_alt'])

    def kid_row(nums: list) -> str:
        cards = []
        for dup in (False, True):
            for n in nums:
                cards.append(f'            <li{dup_attr if dup else ""}><img src="{up}media/ugc/{n:02d}.jpg" alt="{"" if dup else alt}" '
                             f'width="600" height="450" loading="lazy" /></li>')
        return '\n'.join(cards)
    half = (len(UGC) + 1) // 2
    nl = '\n'
    kids = (f'        <div class="kids-strip">{nl}          <ul class="kids-track">{nl}{kid_row(list(range(1, half + 1)))}{nl}'
            f'          </ul>{nl}        </div>{nl}'
            f'        <div class="kids-strip reverse">{nl}          <ul class="kids-track">{nl}{kid_row(list(range(half + 1, len(UGC) + 1)))}{nl}'
            f'          </ul>{nl}        </div>')
    # The parents' reasons as two feature rows (owner 2027-01-03, after littlelinesapp.com): the grown-up promises, then
    # how it feels for the child.
    checks_a = '\n'.join(f'              <li><b>{e(b)}</b> {e(r)}</li>' for b, r in t['checks'][:4])
    checks_b = '\n'.join(f'              <li><b>{e(b)}</b> {e(r)}</li>' for b, r in t['checks'][4:])
    current = ' aria-current="page"'
    lang_items = '\n'.join(
        f'          <li><a href="{up}{f}" hreflang="{h}" lang="{h}"{current if c == code else ""}>{e(name)}</a></li>'
        for c, h, f, _, name in LANGS)
    faq = '\n'.join(f'        <details>\n          <summary>{e(q)}</summary>\n          <p>{a}</p>\n        </details>' for q, a in t['faq'])
    promises = '\n'.join(f'          <li>{e(p)}</li>' for p in t['promises'])
    langs = ' · '.join(
        f'<a href="{up}{f}" hreflang="{h}" lang="{h}">{e(name)}</a>' if c != code else f'<b lang="{h}">{e(name)}</b>'
        for c, h, f, _, name in LANGS)
    reviews = '\n'.join(
        f'          <li>\n            <span class="stars" role="img" aria-label="{stars}/5">{"★" * stars}</span>\n'
        f'            <h3>{e(title)}</h3>\n            <blockquote>{e(text)}</blockquote>\n'
        f'            <p class="by">{e(name)} · <time datetime="{date}">{datetime.date.fromisoformat(date):%B %Y}</time></p>\n          </li>'
        for stars, title, text, name, date in REVIEWS)
    # "Follow along": a tile per profile (logo, name, handle) above Help, and the logos again in the footer.
    profiles = socials()
    follow = footer_social = ''
    if profiles:
        tiles = '\n'.join(
            f'          <li><a href="{e(url)}" rel="me noopener" target="_blank">{logo(colour, path, 40)}'
            f'<span><b>{e(name)}</b>@{e(handle)}</span></a></li>'
            for name, colour, url, handle, path in profiles)
        follow = (f'      <section class="block follow">\n        <h2>{e(t["follow_h"])}</h2>\n'
                  f'        <p class="sub">{e(t["follow_sub"])}</p>\n        <ul class="socials">\n{tiles}\n        </ul>\n      </section>\n')
        icons = ' '.join(
            f'<a href="{e(url)}" rel="me noopener" target="_blank" aria-label="{e(name)} @{e(handle)}">{logo(colour, path, 26)}</a>'
            for name, colour, url, handle, path in profiles)
        footer_social = f'        <p class="social-icons">{icons}</p>'
    return f'''<!doctype html>
<!-- Generated by tools/site/build.py: edit the script, not this file. -->
<html lang="{hl}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{e(t['title'])}</title>
    <meta name="description" content="{e(t['description'])}" />
    <link rel="canonical" href="{BASE}{folder}" />
{alternates()}
    <meta property="og:type" content="website" />
    <meta property="og:title" content="{e(t['og_title'])}" />
    <meta property="og:description" content="{e(t['og_description'])}" />
    <meta property="og:image" content="{BASE}media/{code}/01-eight-activities.jpg" />
    <meta property="og:url" content="{BASE}{folder}" />
    <meta property="og:locale" content="{hl.replace('-', '_')}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="p:domain_verify" content="b64c3b7931f4e6340e3fc756d1004677" />
    <link rel="icon" href="{up}icon.png" />
    <link rel="apple-touch-icon" href="{up}icon.png" />
    <link rel="stylesheet" href="{up}style.css" />
    <script type="application/ld+json">
    {structured_data(t, code, folder)}
    </script>
  </head>
  <body>
    <nav class="topbar">
      <a class="brand" href="#top"><img src="{up}icon.png" alt="" width="36" height="36" /><span>Little Color World</span></a>
      <ul class="links">
        <li><a href="#look">{e(t['nav'][0])}</a></li>
        <li><a href="#parents">{e(t['nav'][1])}</a></li>
        <li><a href="#help">{e(t['nav'][2])}</a></li>
      </ul>
      <details class="lang-menu">
        <summary aria-label="{e(t['languages'])}">{e(LANG_SHORT[code])}</summary>
        <ul>
{lang_items}
        </ul>
      </details>
      <a class="download" href="{e(STORE_BUTTON_URL)}">{e(t['download'])}</a>
    </nav>
    <main class="wide" id="top">
      <header class="hero">
        <div class="hero-words">
          <img class="app-icon" src="{up}icon.png" alt="{e(t['icon_alt'])}" width="96" height="96" />
          <h1 aria-label="Little Color World">{h1}</h1>
          <p class="lead">{t['lead']}</p>
          <a class="store-button" href="{e(STORE_BUTTON_URL)}">{e(t['store'])}</a>
          <ul class="promises">
{promises}
          </ul>
        </div>
        <div class="devices">
          <div class="device ipad"><img src="{media}hero-ipad.jpg" alt="{e(t['alts'][0])}" width="1100" height="803" /></div>
          <div class="device iphone"><img src="{media}hero-iphone.jpg" alt="{e(t['alts'][1])}" width="760" height="350" /></div>
          <div class="device iphone two"><img src="{media}hero-iphone2.jpg" alt="{e(t['alts'][2])}" width="760" height="350" /></div>
        </div>
      </header>

      <section class="block">
        <h2>{e(t['reviews_h'])}</h2>
        <p class="sub">{e(t['reviews_sub'])}</p>
        <ul class="reviews" lang="en">
{reviews}
        </ul>
      </section>

      <section class="block">
        <h2>{e(t['kids_h'])}</h2>
        <p class="sub">{e(t['kids_sub'])}</p>
{kids}
      </section>

      <section class="block" id="look">
        <h2>{e(t['look_h'])}</h2>
        <div class="story">
          <ol class="story-steps">
{gallery}
          </ol>
          <div class="story-dots" aria-hidden="true"></div>
        </div>
      </section>

      <section class="block features" id="parents">
        <div class="feature">
          <div class="feature-words">
            <p class="kicker">{e(t['kick_parents'])}</p>
            <h2>{e(t['parents_h'])}</h2>
            <ul class="checks">
{checks_a}
            </ul>
          </div>
          <div class="feature-shot"><img src="{media}02-for-parents.jpg" alt="{e(t['parents_alt'])}" width="1100" height="825" loading="lazy" /></div>
        </div>
        <div class="feature flip">
          <div class="feature-words">
            <p class="kicker kids">{e(t['kick_kids'])}</p>
            <h2>{e(t['kids_row_h'])}</h2>
            <ul class="checks">
{checks_b}
            </ul>
          </div>
          <div class="feature-shot"><img src="{media}01-eight-activities.jpg" alt="{e(t['act_h'])}" width="1100" height="825" loading="lazy" /></div>
        </div>
      </section>

{follow}
      <section class="block" id="help">
        <h2>{e(t['help_h'])}</h2>
        <p>{e(t['help_p'])}</p>
        <a class="button" href="mailto:{e(email)}?subject=Little%20Color%20World%20support">{e(email)}</a>

        <h2 class="faq-title">{e(t['faq_h'])}</h2>
{faq}
      </section>

      <footer>
        <p>{e(t['made_by'])} · <a href="#help">{e(t['help'])}</a> · <a href="{up}privacy.html">{e(t['privacy'])}</a>{e(t['privacy_note'])}</p>
{footer_social}
        <p class="langs" aria-label="{e(t['languages'])}">{langs}</p>
      </footer>
    </main>
    <script src="{up}backdrop.js" defer></script>
    {ANALYTICS}
  </body>
</html>
'''

def sitemap() -> str:
    alts = '\n'.join(f'    <xhtml:link rel="alternate" hreflang="{hl}" href="{BASE}{f}" />' for _, hl, f, _, _ in LANGS)
    alts += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{BASE}" />'
    urls = '\n'.join(f'  <url>\n    <loc>{BASE}{f}</loc>\n{alts}\n  </url>' for _, _, f, _, _ in LANGS)
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
{urls}
  <url>
    <loc>{BASE}privacy.html</loc>
  </url>
</urlset>
'''

# Pictures parents sent in, colored in the app (owner 2027-01-03: every parent said yes to sharing). The originals stay
# in store/ugc/ (git-ignored); `--ugc` writes small copies with no photo data to site/media/ugc/01.jpg, 02.jpg, ...
# Rules: only pictures from the app's camera button, never a child's face, name, age or school.
UGC = [
    '12857b62-8144-483a-891f-09981d310d07.JPG', '65f2e91d-0bdc-45bd-b490-00e7491491c1.JPG',
    'a27d9f29-2a24-4ea0-8489-be2576323f25.JPG', 'little-color-world-1793714411390.PNG',
    'little-color-world-1793714641336.PNG', 'little-color-world-1793715856427.PNG',
    'little-color-world-1793719863244.PNG', 'little-color-world-1793801922347.PNG',
    'little-color-world-1793889567058.PNG', 'little-color-world-1793890633551.PNG',
    'little-color-world-1794197755159.PNG', 'little-color-world-1795940590737.PNG',
    '72c0ec84-6dd1-423e-a614-995751600a37.JPG', '8915f600-0515-4561-8c40-5ca5e3bbd446.JPG',
    'little-color-world-1793714937559.PNG', 'little-color-world-1793715065892.PNG',
    'little-color-world-1793801535491.PNG', 'little-color-world-1794107116262.PNG',
    'little-color-world-1795788773165.PNG', 'little-color-world-1795789652148.PNG',
]

def ugc_media() -> None:
    """Web copies (600 × 450 JPEG, no metadata) of the parents' pictures in UGC."""
    from PIL import Image, ImageOps

    out = os.path.join(SITE, 'media', 'ugc')
    os.makedirs(out, exist_ok=True)
    for i, name in enumerate(UGC, 1):
        img = ImageOps.exif_transpose(Image.open(os.path.join(ROOT, 'store', 'ugc', name))).convert('RGB')
        img = ImageOps.fit(img, (600, 450), Image.LANCZOS)
        # A fresh image, so nothing from the original file (EXIF, location, ICC notes) is carried over.
        clean = Image.new('RGB', img.size)
        clean.paste(img)
        clean.save(os.path.join(out, f'{i:02d}.jpg'), quality=82, optimize=True, progressive=True)
    print(f'media/ugc: {len(UGC)} pictures')

def media() -> None:
    """Web copies (1100 × 825 JPEG) of each language's App Store screenshots."""
    from PIL import Image

    for code, _, _, store, _ in LANGS:
        out = os.path.join(SITE, 'media', code)
        os.makedirs(out, exist_ok=True)
        for name in SHOTS:
            img = Image.open(os.path.join(ROOT, 'store', 'ios', store, f'{name}.png')).convert('RGB')
            img.resize((1100, 825), Image.LANCZOS).save(os.path.join(out, f'{name}.jpg'), quality=82, optimize=True, progressive=True)
        print(f'media/{code}: {len(SHOTS)} screenshots')

# The hero's devices (owner 2027-01-03, after littlelinesapp.com): the app's own screens, cut from inside the device
# frames of each language's store screenshots and set in CSS frames. The frames sit in the same place in every
# language (measured 2027-01-03): iPad 13" screen (300, 494)-(2452, 2064), iPhone 6.9" screen (395, 290)-(2473, 1246).
HERO_IPAD = ('03-tap-to-color', (300, 494, 2452, 2064))
HERO_IPHONE = ('04-library', (395, 290, 2473, 1246))
HERO_IPHONE2 = ('05-color-by-number', (395, 290, 2473, 1246))


def hero_media() -> None:
    """Web copies of the hero's iPad and iPhone screens, per language."""
    from PIL import Image

    for code, _, _, store, _ in LANGS:
        out = os.path.join(SITE, 'media', code)
        phone = store.replace('ipad-13', 'iphone-69')
        for kind, folder, (name, box), width in (('ipad', store, HERO_IPAD, 1100), ('iphone', phone, HERO_IPHONE, 760),
                                                 ('iphone2', phone, HERO_IPHONE2, 760)):
            img = Image.open(os.path.join(ROOT, 'store', 'ios', folder, f'{name}.png')).convert('RGB').crop(box)
            img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
            img.save(os.path.join(out, f'hero-{kind}.jpg'), quality=84, optimize=True, progressive=True)
        print(f'media/{code}: hero-ipad.jpg, hero-iphone.jpg, hero-iphone2.jpg')


def backdrop() -> str:
    """site/backdrop.js: the Sunny Meadow drawing (tools/site/backdrop.template.js) with the app's seasons
    (content/seasons/*.json), keeping only the date windows that have not ended yet."""
    import datetime
    import glob
    import json

    day = datetime.date.today().isoformat()
    seasons = []
    for path in sorted(glob.glob(os.path.join(ROOT, 'content', 'seasons', '*.json'))):
        with open(path, encoding='utf-8') as fh:
            d = json.load(fh)
        dates = [w for w in d['dates'] if w['to'] >= day]
        if not dates:
            continue
        art = [{k: a[k] for k in ('viewBox', 'shapes', 'at', 'x', 'y', 'size', 'behind') if k in a} for a in d['art']]
        seasons.append({'id': d['id'], 'dates': dates, 'sky': d['sky'], 'hills': d['hills'],
                        'hillLine': d.get('hillLine'), 'keep': d['keep'], 'art': art,
                        'titleArt': d.get('titleArt')})
    with open(os.path.join(ROOT, 'tools', 'site', 'backdrop.template.js'), encoding='utf-8') as fh:
        js = fh.read()
    return js.replace('/*SEASONS*/ []', json.dumps(seasons, separators=(',', ':')), 1)

def check() -> None:
    en = T['en']
    for code, t in T.items():
        assert set(t) == set(en), (code, set(en) ^ set(t))
        for k, v in en.items():
            if isinstance(v, list):
                assert len(t[k]) == len(v), (code, k)

if __name__ == '__main__':
    check()
    contact = os.environ.get('LCW_CONTACT_EMAIL', '').strip()
    if '@' not in contact:
        sys.exit('Set LCW_CONTACT_EMAIL to the support address shown on the site.')
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else SITE
    if '--media' in sys.argv:
        media()
    if '--ugc' in sys.argv:
        ugc_media()
    if '--hero' in sys.argv:
        hero_media()
    for code, hl, folder, _, _ in LANGS:
        path = os.path.join(out, folder, 'index.html')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(page(code, hl, folder, contact))
        print(f'{folder or "/"}index.html')
    with open(os.path.join(out, 'backdrop.js'), 'w', encoding='utf-8') as f:
        f.write(backdrop())
    print('backdrop.js')
    with open(os.path.join(out, 'sitemap.xml'), 'w', encoding='utf-8') as f:
        f.write(sitemap())
    with open(os.path.join(out, 'robots.txt'), 'w', encoding='utf-8') as f:
        f.write(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n')
    print('sitemap.xml, robots.txt')
