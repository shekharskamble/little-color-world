"""App Store listings in every language (owner 2026-12-06): the source of truth for the localised product pages.

Writes docs/ASO_LOCALIZED.md, checking every App Store limit: name and subtitle 30 characters, promotional text 170,
description 4000, What's New 4000, and keywords 100 *bytes* (UTF-8: an accented letter is 2 bytes, a Japanese, Korean
or Chinese character 3). It fails if anything is over.

The English (U.S.) listing stays in docs/ASO.md. Every language here is a draft by Claude: a native speaker checks it
before it goes into App Store Connect (docs/ASO_LOCALIZED.md "Checklist").

Each update: write the new What's New in WHATS_NEW (English first, then each language), run, paste.

Usage: python3 tools/store/listings.py
"""
from __future__ import annotations

import os
import sys

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'docs', 'ASO_LOCALIZED.md')

# The screenshots' headline and line under it, in upload order (docs/ASO.md "Screenshots"). In a headline, *stars*
# mark the words drawn in the shot's accent colour (tools/store/compose.py); the rest is ink. Shot 10's line is its
# badges, split at " · ".
SHOT_FILES = [
    '01-eight-activities', '02-tap-to-color', '03-library', '04-color-by-number', '05-magic-reveal',
    '06-dot-to-dot', '07-trace', '08-puzzles', '09-memory', '10-for-parents',
]

L: dict[str, dict] = {}

# ---------------------------------------------------------------------------------------------------------------------
# English (U.K.) and English (Australia): the U.S. listing with British spelling and "colouring" searches.
UK_DESCRIPTION = """Eight playful activities, hundreds of pictures, and nothing else to buy. Little Color World is a calm, joyful creative world for little hands, made for ages 2 to 5.

Most apps for toddlers are free to download, then show ads, push a subscription or lock the best pictures. Little Color World is one small purchase that unlocks everything, forever: every activity, every picture and every new picture we add.

8 ACTIVITIES IN ONE APP

COLOUR
Tap a part of the picture and it fills with colour. No lines to stay inside and no way to get it wrong, so even the youngest artists feel proud of every picture.

TRACE
Follow a dotted line around a picture with a finger. A friendly green arrow shows where to start and leads the way. Then colour in the picture you traced.

COLOUR BY NUMBER
Each part shows a number; each paint has a number. Pick a paint and its parts glow softly, so children who can't read numbers yet can still match by colour.

MAGIC REVEAL
A picture hides under a blank page. Rub with a finger and it appears, bright and colourful, like magic.

DOT TO DOT
Join the numbered dots: 1, 2, 3... When the shape is closed, the picture fades in, ready to colour.

SHADOW MATCH
Drag each picture onto its shadow. A gentle first puzzle for shapes and matching.

PICTURE PUZZLE
Put a picture back together from 4, 6 or 9 big pieces that snap into place.

MEMORY PAIRS
Turn over two cards at a time and find the pictures that match.

HUNDREDS OF PICTURES IN 18 THEMES
Animals, Dinosaurs, Unicorns, Insects, Sea Animals, Birds, Space, Monsters, Vehicles, Construction, Buildings, Food, Flowers, Music, School, Baby Clothes, Christmas and Halloween. Big, friendly drawings with chunky outlines that are easy to tap. New pictures arrive in free updates.

PLAY THAT HELPS THEM GROW
Little fingers practise control by tapping, rubbing and tracing. Matching colours, shapes and shadows builds early thinking skills, and counting dots and numbers makes 1, 2, 3 part of the fun.

MAGICAL PAINTS AND TOOLS
• 69 bright colours
• Sparkly glitter
• 8 fun patterns: hearts, stars, stripes, dots and more
• 12 dreamy rainbow blends
• Paint bucket: one tap fills a whole part
• Brush in three sizes, with paint that stays inside the lines
• Pencil for small details
• Eraser, plus undo and redo

NO WRONG ANSWERS
No timers, no scores, no failing. A wrong colour still fills, a wrong move simply slides back, and every finished picture ends with stars and confetti.

SAVE THEIR MASTERPIECES
Tap the camera to save a picture to Photos. Unfinished pictures are saved automatically, so children can carry on later.

MADE FOR LITTLE ONES, TRUSTED BY PARENTS
• No ads, ever
• No subscriptions and no in-app purchases
• No accounts, no tracking, no data collected
• Works fully offline: perfect for car journeys and flights
• No reading needed
• Settings and links out of the app sit behind a grown-up gate

Designed for iPad."""

UK = {
    'name': 'Little Color World: Colouring',
    'subtitle': 'Toddler Games: Puzzle & Paint',
    # "colour" completes "colour by number" with "number"; "book"/"pages" complete "colouring book/pages".
    'keywords': 'book,pages,kids,baby,preschool,learning,colour,number,memory,matching,jigsaw,dot,unicorn,dinosaur',
    'promo': '8 activities in one: colour, trace, colour by number, magic reveal, dot to dot, shadow match, puzzles and memory. No ads, no subscriptions, no in-app purchases.',
    'description': UK_DESCRIPTION,
    'whats_new': "New for grown-ups: a Settings screen behind a grown-up gate, to turn the music and button sounds on or off. Soft menu music and playful button sounds. Choose how many cards in Memory Pairs and pictures in Shadow Match. Little Color World is now also in Spanish, German, French, Portuguese, Japanese, Korean and Chinese.",
    'shots': [
        ('*8 activities* in one app', 'Colour, trace, puzzles, memory games and more'),
        ('Tap to *colour!*', 'Hundreds of happy pictures for little hands'),
        ('A huge *picture library*', '18 themes, all included: dinosaurs, unicorns, space and more'),
        ('Colour *by number*', 'Matching paints glow, so no reading is needed'),
        ('*Magic* reveal', 'Rub to uncover a hidden picture'),
        ('*Dot* to *dot*', 'Join 1, 2, 3 to make a picture'),
        ('*Trace*, then colour', 'Follow the dotted line around each picture'),
        ('Picture *puzzles*', 'Big pieces that snap into place'),
        ('*Memory* & matching', 'Memory pairs and shadow match games'),
        ('Made for *ages 2 to 5*', 'No ads · No in-app purchases · No tracking · Works offline'),
    ],
}
L['English (U.K.)'] = {**UK, 'code': 'en-GB', 'note': 'U.K. and Ireland. Australia and New Zealand also search this listing.'}
L['English (Australia)'] = {**UK, 'code': 'en-AU', 'note': 'Australia and New Zealand show this one. Same text as the U.K.'}

# ---------------------------------------------------------------------------------------------------------------------
L['Spanish (Mexico)'] = {
    'code': 'es-MX',
    'note': 'Mexico and Latin America; the U.S. store searches it too. Replaces the draft in docs/ASO.md.',
    'name': 'Little Color World: Colorear',
    'subtitle': 'Dibujos para pintar para niños',
    # No word from the name or subtitle (colorear, dibujos, pintar, niños).
    'keywords': 'bebés,juegos,infantil,preescolar,colores,números,rompecabezas,memoria,puntos,unicornio,dinosaurio',
    'promo': '8 actividades en una: colorear, repasar, colorear por números, imagen mágica, unir puntos, sombras, rompecabezas y parejas. Sin anuncios ni suscripciones.',
    'description': """Ocho actividades divertidas, cientos de dibujos y nada más que comprar. Little Color World es un mundo creativo, tranquilo y alegre para manos pequeñas, hecho para niños de 2 a 5 años.

La mayoría de las apps para niños pequeños son gratis al descargarlas, pero luego muestran anuncios, piden una suscripción o bloquean los mejores dibujos. Little Color World es una sola compra pequeña que lo incluye todo: cada actividad, cada dibujo y cada dibujo nuevo que agreguemos.

8 ACTIVIDADES
• Colorear: toca una parte y se llena de color. Sin líneas que respetar y sin forma de equivocarse.
• Repasar: sigue con el dedo la línea punteada alrededor de un dibujo y luego coloréalo.
• Colorear por números: elige una pintura y sus partes brillan, así que no hace falta saber leer.
• Imagen mágica: frota con el dedo para descubrir un dibujo escondido.
• Unir los puntos: une 1, 2, 3… y mira cómo aparece el dibujo.
• Sombras: arrastra cada dibujo hasta su sombra.
• Rompecabezas: piezas grandes que encajan solas.
• Parejas: voltea dos cartas y encuentra las iguales.

CIENTOS DE DIBUJOS EN 18 TEMAS
Animales, dinosaurios, unicornios, insectos, animales marinos, aves, espacio, monstruos, vehículos, construcción, edificios, comida, flores, música, escuela, ropa de bebé, Navidad y Halloween. Llegan dibujos nuevos en actualizaciones gratuitas.

PINTURAS MÁGICAS
69 colores brillantes, brillantina, 8 estampados y 12 mezclas de arcoíris, con bote de pintura, pincel, lápiz, borrador, deshacer y rehacer.

SIN RESPUESTAS EQUIVOCADAS
Sin cronómetros, sin puntos, sin perder. Cada dibujo terminado acaba con estrellas y confeti. Guarda sus obras favoritas en Fotos con el botón de la cámara.

PARA LOS MÁS PEQUEÑOS, CON LA CONFIANZA DE LOS PADRES
• Sin anuncios, nunca
• Sin suscripciones ni compras dentro de la app
• Sin cuentas, sin rastreo, sin recopilar datos
• Funciona sin conexión
• No hace falta saber leer
• Los ajustes y los enlaces están protegidos con un control para adultos

Diseñada para iPad.""",
    'whats_new': 'Novedades para adultos: una pantalla de Ajustes protegida con un control para adultos, para encender o apagar la música y los sonidos de los botones. Música suave en los menús y sonidos alegres en los botones. Elige cuántas cartas en Parejas y cuántos dibujos en Sombras. ¡Y Little Color World ya está en español!',
    'shots': [
        ('*8 actividades* en una app', 'Colorear, repasar, rompecabezas, parejas y más'),
        ('¡Toca para *colorear!*', 'Cientos de dibujos alegres para manos pequeñas'),
        ('Una enorme *colección*', '18 temas incluidos: dinosaurios, unicornios, espacio y más'),
        ('Colorear *por números*', 'Las pinturas iguales brillan: no hace falta leer'),
        ('*Imagen* mágica', 'Frota para descubrir un dibujo escondido'),
        ('*Unir* los *puntos*', 'Une 1, 2, 3 para formar un dibujo'),
        ('*Repasa* y colorea', 'Sigue la línea punteada de cada dibujo'),
        ('*Rompecabezas*', 'Piezas grandes que encajan solas'),
        ('*Parejas* y sombras', 'Juegos de memoria y de encontrar la sombra'),
        ('Para niños *de 2 a 5 años*', 'Sin anuncios · Sin compras en la app · Sin rastreo · Sin conexión'),
    ],
}

# ---------------------------------------------------------------------------------------------------------------------
L['German'] = {
    'code': 'de-DE',
    'note': 'Germany, Austria, Switzerland. "Memory" is a registered trademark here, so it is never used; the game is "Paare finden".',
    'name': 'Little Color World: Ausmalen',
    'subtitle': 'Malbuch & Puzzle für Kinder',
    'keywords': 'ausmalbilder,malen,kleinkind,baby,spiele,lernspiele,zahlen,punkte,paare,einhorn,dinosaurier,kita,ab2',
    'promo': '8 Spiele in einer App: Ausmalen, Nachspuren, Malen nach Zahlen, Zauberbild, Punkte verbinden, Schatten, Puzzle und Paare. Ohne Werbung und ohne Abo.',
    'description': """Acht fröhliche Spiele, Hunderte Bilder und nichts mehr zu kaufen. Little Color World ist eine ruhige, bunte Kreativwelt für kleine Hände, gemacht für Kinder von 2 bis 5 Jahren.

Die meisten Apps für Kleinkinder sind kostenlos zum Laden, zeigen dann aber Werbung, wollen ein Abo oder sperren die schönsten Bilder. Little Color World ist ein einziger kleiner Kauf, und alles ist dabei: jedes Spiel, jedes Bild und jedes neue Bild, das wir hinzufügen.

8 SPIELE
• Ausmalen: Tippe auf eine Fläche und sie füllt sich mit Farbe. Kein Übermalen, kein Falsch.
• Nachspuren: Mit dem Finger der gepunkteten Linie um ein Bild folgen und es dann ausmalen.
• Malen nach Zahlen: Eine Farbe wählen und ihre Flächen leuchten auf, Lesen ist nicht nötig.
• Zauberbild: Mit dem Finger reiben und ein verstecktes Bild erscheint.
• Punkte verbinden: 1, 2, 3 … verbinden und zusehen, wie das Bild entsteht.
• Schattenspiel: Jedes Bild auf seinen Schatten ziehen.
• Puzzle: Große Teile, die von selbst einrasten.
• Paare finden: Zwei Karten umdrehen und die gleichen Bilder finden.

HUNDERTE BILDER IN 18 THEMEN
Tiere, Dinosaurier, Einhörner, Insekten, Meerestiere, Vögel, Weltraum, Monster, Fahrzeuge, Baustelle, Gebäude, Essen, Blumen, Musik, Schule, Babykleidung, Weihnachten und Halloween. Neue Bilder kommen mit kostenlosen Updates.

ZAUBERHAFTE FARBEN
69 leuchtende Farben, Glitzer, 8 Muster und 12 Regenbogen-Verläufe, mit Farbeimer, Pinsel, Buntstift, Radiergummi, Rückgängig und Wiederholen.

KEIN RICHTIG ODER FALSCH
Keine Zeitlimits, keine Punkte, kein Verlieren. Jedes fertige Bild endet mit Sternen und Konfetti. Lieblingsbilder mit der Kamerataste in Fotos sichern.

FÜR DIE KLEINSTEN, MIT GUTEM GEFÜHL FÜR ELTERN
• Keine Werbung, niemals
• Kein Abo, keine In-App-Käufe
• Kein Konto, kein Tracking, keine Datenerfassung
• Funktioniert komplett offline
• Kein Lesen nötig
• Einstellungen und Links sind durch eine Elternsperre geschützt

Für das iPad entwickelt.""",
    'whats_new': 'Neu für Eltern: Einstellungen hinter einer Elternsperre, um Musik und Tasten-Töne ein- oder auszuschalten. Sanfte Musik in den Menüs und fröhliche Töne bei jeder Taste. Wähle, wie viele Karten bei „Paare finden“ und wie viele Bilder beim Schattenspiel. Und Little Color World gibt es jetzt auch auf Deutsch!',
    'shots': [
        ('*8 Spiele* in einer App', 'Ausmalen, Nachspuren, Puzzle, Paare finden und mehr'),
        ('Tippen und *ausmalen!*', 'Hunderte fröhliche Bilder für kleine Hände'),
        ('Riesige *Bildersammlung*', '18 Themen inklusive: Dinosaurier, Einhörner, Weltraum und mehr'),
        ('Malen *nach Zahlen*', 'Passende Farben leuchten, Lesen ist nicht nötig'),
        ('*Zauber*bild', 'Reiben und ein verstecktes Bild entdecken'),
        ('Punkte *verbinden*', '1, 2, 3 verbinden, bis ein Bild entsteht'),
        ('*Nachspuren* und ausmalen', 'Der gepunkteten Linie um jedes Bild folgen'),
        ('Bilder-*Puzzle*', 'Große Teile, die von selbst einrasten'),
        ('*Paare* und Schatten', 'Paare finden und Bilder ihrem Schatten zuordnen'),
        ('Für Kinder *von 2 bis 5*', 'Keine Werbung · Keine In-App-Käufe · Kein Tracking · Offline'),
    ],
}

# ---------------------------------------------------------------------------------------------------------------------
L['French'] = {
    'code': 'fr-FR',
    'note': 'France, Belgium, Switzerland; also searched in Canada. In French, "coloriage magique" means colour by number. "Memory" is a trademark, so the game is "jeu des paires".',
    'name': 'Little Color World: Coloriage',
    'subtitle': 'Jeux pour enfants dès 2 ans',
    'keywords': 'dessin,colorier,bébé,maternelle,puzzle,magique,points,relier,paires,licorne,dinosaure,éducatif',
    'promo': '8 activités en une : coloriage, tracé, coloriage magique, image magique, points à relier, ombres, puzzles et paires. Sans pub ni abonnement.',
    'description': """Huit activités joyeuses, des centaines d’images, et rien d’autre à acheter. Little Color World est un univers créatif, calme et coloré pour les petites mains, conçu pour les enfants de 2 à 5 ans.

La plupart des apps pour tout-petits sont gratuites à télécharger, puis affichent des pubs, proposent un abonnement ou verrouillent les plus belles images. Little Color World, c’est un seul petit achat et tout est inclus : chaque activité, chaque image et chaque nouvelle image que nous ajoutons.

8 ACTIVITÉS
• Coloriage : touche une zone et elle se remplit de couleur. Pas de dépassement, pas d’erreur possible.
• Tracer : suis du doigt la ligne pointillée autour d’un dessin, puis colorie-le.
• Coloriage magique : choisis une couleur et ses zones s’illuminent, pas besoin de savoir lire.
• Image magique : frotte avec le doigt pour découvrir une image cachée.
• Relier les points : relie 1, 2, 3… et regarde l’image apparaître.
• Jeu des ombres : fais glisser chaque image sur son ombre.
• Puzzle : de grosses pièces qui s’emboîtent toutes seules.
• Jeu des paires : retourne deux cartes et trouve les images identiques.

DES CENTAINES D’IMAGES EN 18 THÈMES
Animaux, dinosaures, licornes, insectes, animaux marins, oiseaux, espace, monstres, véhicules, chantier, bâtiments, nourriture, fleurs, musique, école, vêtements de bébé, Noël et Halloween. De nouvelles images arrivent avec les mises à jour gratuites.

DES COULEURS MAGIQUES
69 couleurs vives, des paillettes, 8 motifs et 12 dégradés arc-en-ciel, avec pot de peinture, pinceau, crayon, gomme, annuler et rétablir.

PAS DE MAUVAISE RÉPONSE
Pas de chrono, pas de score, pas d’échec. Chaque dessin terminé se finit en étoiles et confettis. Enregistrez les plus beaux dans Photos avec le bouton appareil photo.

POUR LES TOUT-PETITS, EN TOUTE CONFIANCE POUR LES PARENTS
• Aucune pub, jamais
• Ni abonnement ni achat intégré
• Pas de compte, pas de pistage, aucune donnée collectée
• Fonctionne entièrement hors ligne
• Pas besoin de savoir lire
• Réglages et liens protégés par un contrôle parental

Conçu pour iPad.""",
    'whats_new': 'Nouveau pour les parents : des réglages protégés par un contrôle parental, pour activer ou couper la musique et les sons des boutons. Une douce musique dans les menus et des sons joyeux sur chaque bouton. Choisissez le nombre de cartes du jeu des paires et d’images du jeu des ombres. Et Little Color World parle maintenant français !',
    'shots': [
        ('*8 activités* en une seule app', 'Coloriage, tracé, puzzles, jeu des paires et plus'),
        ('Touche pour *colorier !*', 'Des centaines d’images joyeuses pour les petites mains'),
        ('Une immense *collection*', '18 thèmes inclus : dinosaures, licornes, espace et plus'),
        ('Coloriage *magique*', 'Les bonnes couleurs s’illuminent : pas besoin de lire'),
        ('*Image* magique', 'Frotte pour découvrir une image cachée'),
        ('*Relier* les *points*', 'Relie 1, 2, 3 pour faire apparaître le dessin'),
        ('*Trace*, puis colorie', 'Suis la ligne pointillée autour de chaque dessin'),
        ('*Puzzles*', 'De grosses pièces qui s’emboîtent toutes seules'),
        ('*Paires* et ombres', 'Jeu des paires et jeu des ombres'),
        ('Pour les *2 à 5 ans*', 'Sans pub · Sans achat intégré · Sans pistage · Hors ligne'),
    ],
}

# ---------------------------------------------------------------------------------------------------------------------
L['Portuguese (Brazil)'] = {
    'code': 'pt-BR',
    'note': 'Brazil; Portugal shows it too unless a Portuguese (Portugal) listing is added.',
    'name': 'Little Color World: Colorir',
    'subtitle': 'Desenhos e jogos para crianças',
    'keywords': 'pintar,livro,bebê,infantil,educativo,quebra-cabeça,memória,números,pontos,unicórnio,dinossauro',
    'promo': '8 atividades em uma: colorir, cobrir o traço, colorir por números, imagem mágica, ligue os pontos, sombras, quebra-cabeça e memória. Sem anúncios.',
    'description': """Oito atividades divertidas, centenas de desenhos e nada mais para comprar. Little Color World é um mundo criativo, calmo e alegre para mãos pequenas, feito para crianças de 2 a 5 anos.

A maioria dos apps para os pequenos é grátis para baixar, mas depois mostra anúncios, pede assinatura ou bloqueia os melhores desenhos. Little Color World é uma única compra pequena que inclui tudo: cada atividade, cada desenho e cada desenho novo que adicionarmos.

8 ATIVIDADES
• Colorir: toque em uma parte e ela se enche de cor. Sem sair da linha, sem errar.
• Cobrir o traço: siga com o dedo a linha pontilhada em volta do desenho e depois pinte.
• Colorir por números: escolha uma tinta e as partes dela brilham, sem precisar ler.
• Imagem mágica: esfregue com o dedo para descobrir um desenho escondido.
• Ligue os pontos: ligue 1, 2, 3… e veja o desenho aparecer.
• Jogo das sombras: arraste cada desenho até a sua sombra.
• Quebra-cabeça: peças grandes que se encaixam sozinhas.
• Jogo da memória: vire duas cartas e encontre os pares.

CENTENAS DE DESENHOS EM 18 TEMAS
Animais, dinossauros, unicórnios, insetos, animais marinhos, pássaros, espaço, monstros, veículos, obras, construções, comida, flores, música, escola, roupas de bebê, Natal e Halloween. Desenhos novos chegam em atualizações gratuitas.

TINTAS MÁGICAS
69 cores vivas, glitter, 8 estampas e 12 degradês de arco-íris, com balde de tinta, pincel, lápis, borracha, desfazer e refazer.

SEM RESPOSTA ERRADA
Sem cronômetro, sem pontos, sem perder. Todo desenho pronto termina com estrelas e confete. Salve os favoritos em Fotos com o botão da câmera.

FEITO PARA OS PEQUENOS, COM A CONFIANÇA DOS PAIS
• Sem anúncios, nunca
• Sem assinaturas e sem compras no app
• Sem conta, sem rastreamento, nenhum dado coletado
• Funciona totalmente offline
• Não precisa saber ler
• Ajustes e links protegidos por um controle para adultos

Feito para iPad.""",
    'whats_new': 'Novidades para os pais: Ajustes protegidos por um controle para adultos, para ligar ou desligar a música e os sons dos botões. Música suave nos menus e sons alegres nos botões. Escolha quantas cartas no jogo da memória e quantos desenhos no jogo das sombras. E o Little Color World agora fala português!',
    'shots': [
        ('*8 atividades* em um app', 'Colorir, cobrir o traço, quebra-cabeça, memória e mais'),
        ('Toque para *colorir!*', 'Centenas de desenhos alegres para mãos pequenas'),
        ('Uma enorme *coleção*', '18 temas inclusos: dinossauros, unicórnios, espaço e mais'),
        ('Colorir *por números*', 'As tintas certas brilham: não precisa ler'),
        ('*Imagem* mágica', 'Esfregue para descobrir um desenho escondido'),
        ('*Ligue* os *pontos*', 'Ligue 1, 2, 3 e forme um desenho'),
        ('*Cubra o traço* e pinte', 'Siga a linha pontilhada de cada desenho'),
        ('*Quebra-cabeças*', 'Peças grandes que se encaixam sozinhas'),
        ('*Memória* e sombras', 'Jogo da memória e jogo das sombras'),
        ('Para crianças *de 2 a 5 anos*', 'Sem anúncios · Sem compras no app · Sem rastreamento · Offline'),
    ],
}

# ---------------------------------------------------------------------------------------------------------------------
L['Japanese'] = {
    'code': 'ja',
    'note': 'Japan. Keywords are 3 bytes a character here, so about 30 characters fit.',
    'name': 'Little Color World: ぬりえ',
    'subtitle': '幼児の知育ゲーム・パズル',
    'keywords': '塗り絵,お絵かき,子ども,すうじ,点つなぎ,神経衰弱,恐竜,ユニコーン,2歳',
    'promo': 'ぬりえ、なぞりがき、すうじぬりえ、まほうのえ、てんつなぎ、かげあわせ、パズル、ペアさがしの8つのあそびが1つに。広告なし、サブスクなし、追加購入なし。',
    'description': """8つのあそびと、たくさんの絵。追加で買うものはありません。Little Color World は、小さな手のための、おだやかで楽しいおえかきの世界です。2〜5歳向け。

幼児向けアプリの多くは、無料でダウンロードできても、広告が出たり、サブスクを勧められたり、すてきな絵がロックされていたりします。Little Color World は一度の小さな購入ですべてが使えます。すべてのあそび、すべての絵、そしてこれから追加する新しい絵も。

8つのあそび
• ぬりえ：タップするとその部分に色がつきます。はみ出しも、失敗もありません。
• なぞりがき：絵のまわりの点線を指でなぞって、そのあとぬりえ。
• すうじぬりえ：色をえらぶと、その色の場所が光るので、数字が読めなくても大丈夫。
• まほうのえ：指でこすると、かくれた絵があらわれます。
• てんつなぎ：1、2、3…とつなぐと、絵がうかびあがります。
• かげあわせ：絵をそのかげまでドラッグ。
• パズル：大きなピースがぴたっとはまります。
• ペアさがし：カードを2まいめくって、おなじ絵をさがそう。

18のテーマ、たくさんの絵
どうぶつ、きょうりゅう、ユニコーン、むし、うみのいきもの、とり、うちゅう、モンスター、のりもの、こうじのくるま、たてもの、たべもの、おはな、おんがく、がっこう、ベビーふく、クリスマス、ハロウィン。新しい絵は無料アップデートで追加されます。

まほうの絵の具
69色、キラキラ、8つのもよう、12のにじ色。ペンキ、ふで、いろえんぴつ、けしゴム、取り消し・やり直しつき。

まちがいはありません
時間制限も、点数も、失敗もありません。絵ができると、星と紙ふぶきでお祝い。カメラボタンでお気に入りを写真に保存できます。

小さな子どものために、保護者も安心
• 広告は一切なし
• サブスクなし、アプリ内課金なし
• アカウントなし、トラッキングなし、データ収集なし
• オフラインで使えます
• 文字が読めなくても遊べます
• 設定と外部リンクは保護者用ロックつき

iPad 専用に設計。""",
    'whats_new': '保護者向けの「せってい」画面を追加しました（保護者用ロックつき）。音楽とボタンの音をオン・オフできます。メニューにやさしい音楽、ボタンに楽しい音がつきました。ペアさがしのカードの数、かげあわせの絵の数をえらべます。そして Little Color World が日本語に対応しました！',
    'shots': [
        ('*8つのあそび*が1つに', 'ぬりえ、なぞりがき、パズル、ペアさがし など'),
        ('タップして*ぬりえ！*', '小さな手にぴったりの、たくさんの楽しい絵'),
        ('*絵*がいっぱい', '18のテーマがすべて入っています'),
        ('すうじ*ぬりえ*', 'おなじ色が光るから、字が読めなくても大丈夫'),
        ('*まほう*のえ', 'こすると、かくれた絵があらわれる'),
        ('*てん*つなぎ', '1、2、3とつないで絵をつくろう'),
        ('*なぞって*、ぬろう', '点線にそって、絵のまわりをなぞろう'),
        ('えあわせ*パズル*', '大きなピースがぴたっとはまる'),
        ('*ペアさがし*＆かげあわせ', 'おなじ絵とかげを見つけよう'),
        ('*2〜5歳*のために', '広告なし・課金なし・トラッキングなし・オフライン'),
    ],
}

# ---------------------------------------------------------------------------------------------------------------------
L['Korean'] = {
    'code': 'ko',
    'note': 'South Korea. Keywords are 3 bytes a character here.',
    'name': 'Little Color World: 색칠공부',
    'subtitle': '유아 색칠놀이와 퍼즐 게임',
    'keywords': '컬러링,그림,어린이,아기,숫자,점잇기,짝맞추기,공룡,유니콘,교육',
    'promo': '색칠하기, 따라 그리기, 숫자 색칠, 마법 그림, 점 잇기, 그림자 맞추기, 퍼즐, 짝 맞추기까지 8가지 놀이를 한 번에. 광고 없음, 구독 없음, 추가 구매 없음.',
    'description': """8가지 놀이, 수백 장의 그림, 더 살 것은 없어요. Little Color World는 작은 손을 위한 차분하고 즐거운 창작 세상이에요. 2~5세 어린이를 위해 만들었어요.

유아용 앱은 대부분 무료로 받을 수 있지만, 광고를 보여 주거나 구독을 권하거나 좋은 그림을 잠가 두곤 해요. Little Color World는 한 번의 작은 구매로 모든 것을 쓸 수 있어요. 모든 놀이, 모든 그림, 앞으로 추가될 새 그림까지요.

8가지 놀이
• 색칠하기: 한 곳을 누르면 색이 채워져요. 선 밖으로 나갈 걱정도, 틀릴 일도 없어요.
• 따라 그리기: 그림 둘레의 점선을 손가락으로 따라 그린 뒤 색칠해요.
• 숫자 색칠: 색을 고르면 그 색 자리가 반짝여서, 숫자를 몰라도 할 수 있어요.
• 마법 그림: 손가락으로 문지르면 숨은 그림이 나타나요.
• 점 잇기: 1, 2, 3… 이으면 그림이 나타나요.
• 그림자 맞추기: 그림을 그림자 위로 끌어다 놓아요.
• 퍼즐: 큰 조각이 쏙 맞춰져요.
• 짝 맞추기: 카드 두 장을 뒤집어 같은 그림을 찾아요.

18가지 주제, 수백 장의 그림
동물, 공룡, 유니콘, 곤충, 바다 동물, 새, 우주, 몬스터, 탈것, 공사장, 건물, 음식, 꽃, 음악, 학교, 아기 옷, 크리스마스, 핼러윈. 새 그림은 무료 업데이트로 추가돼요.

마법 같은 물감
69가지 색, 반짝이, 무늬 8가지, 무지개 12가지. 페인트 통, 붓, 색연필, 지우개, 실행 취소와 다시 실행까지.

틀린 답은 없어요
시간 제한도, 점수도, 실패도 없어요. 그림을 완성하면 별과 색종이로 축하해요. 카메라 버튼으로 마음에 드는 그림을 사진에 저장할 수 있어요.

아이를 위해, 부모님도 안심
• 광고 없음
• 구독 없음, 앱 내 구매 없음
• 계정 없음, 추적 없음, 데이터 수집 없음
• 오프라인에서도 사용 가능
• 글을 몰라도 놀 수 있어요
• 설정과 외부 링크는 보호자 잠금으로 보호

iPad 전용으로 설계되었어요.""",
    'whats_new': '보호자 잠금으로 보호되는 설정 화면이 생겼어요. 음악과 버튼 소리를 켜고 끌 수 있어요. 메뉴에는 부드러운 음악이, 버튼에는 즐거운 소리가 나와요. 짝 맞추기의 카드 수와 그림자 맞추기의 그림 수를 고를 수 있어요. 그리고 이제 Little Color World를 한국어로 즐길 수 있어요!',
    'shots': [
        ('앱 하나에 *8가지 놀이*', '색칠하기, 따라 그리기, 퍼즐, 짝 맞추기 등'),
        ('톡 누르면 *색칠* 끝!', '작은 손을 위한 수백 장의 즐거운 그림'),
        ('엄청난 *그림 모음*', '공룡, 유니콘, 우주 등 18가지 주제 모두 포함'),
        ('숫자 *색칠*', '같은 색이 반짝여서 글을 몰라도 OK'),
        ('*마법* 그림', '문지르면 숨은 그림이 나타나요'),
        ('*점* 잇기', '1, 2, 3 이어서 그림을 완성해요'),
        ('*따라 그리고* 색칠해요', '그림 둘레의 점선을 따라가요'),
        ('그림 *퍼즐*', '큰 조각이 쏙쏙 맞춰져요'),
        ('*짝 맞추기* & 그림자', '같은 그림과 그림자를 찾아요'),
        ('*2~5세*를 위해', '광고 없음 · 앱 내 구매 없음 · 추적 없음 · 오프라인'),
    ],
}

# ---------------------------------------------------------------------------------------------------------------------
L['Chinese (Traditional)'] = {
    'code': 'zh-Hant',
    'note': 'Taiwan, Hong Kong, Macau. Not mainland China (it needs an ICP filing first). Keywords are 3 bytes a character.',
    'name': 'Little Color World: 著色畫',
    'subtitle': '幼兒著色遊戲與拼圖',
    'keywords': '塗色,畫畫,兒童,寶寶,數字,連連看,翻牌,記憶,恐龍,獨角獸,早教',
    'promo': '著色、描描看、數字著色、魔法圖畫、連點成畫、影子配對、拼圖和翻牌配對，8 種遊戲一次擁有。沒有廣告、沒有訂閱、不用另外購買。',
    'description': """8 種好玩的遊戲、數百張圖畫，不用再買任何東西。Little Color World 是為小小手設計的安靜又快樂的創作世界，適合 2 到 5 歲的孩子。

大部分幼兒 App 雖然可以免費下載，之後卻會出現廣告、推銷訂閱，或把最好的圖鎖起來。Little Color World 只要一次小小的購買，就能使用全部內容：每一種遊戲、每一張圖，以及之後新增的圖畫。

8 種遊戲
• 著色：點一下，那個區塊就填滿顏色。不會塗出線，也不會塗錯。
• 描描看：用手指沿著圖畫周圍的虛線描，再來著色。
• 數字著色：選一個顏色，對應的區塊就會發亮，不識數字也能玩。
• 魔法圖畫：用手指擦一擦，藏起來的圖就出現了。
• 連點成畫：依照 1、2、3… 連起來，看圖畫出現。
• 影子配對：把每張圖拖到它的影子上。
• 拼圖：大大的拼圖片會自動卡進去。
• 翻牌配對：一次翻兩張卡片，找出一樣的圖。

18 個主題、數百張圖畫
動物、恐龍、獨角獸、昆蟲、海洋動物、鳥類、太空、小怪獸、交通工具、工程車、建築、食物、花朵、音樂、學校、寶寶衣服、聖誕節和萬聖節。新圖畫會透過免費更新加入。

神奇的顏料
69 種鮮豔顏色、亮晶晶、8 種花紋和 12 種彩虹漸層，還有油漆桶、畫筆、色鉛筆、橡皮擦、復原和重做。

沒有錯誤答案
沒有計時、沒有分數、不會失敗。每完成一張圖，都有星星和彩帶慶祝。用相機按鈕把喜歡的作品存到照片。

為小小孩設計，讓家長安心
• 永遠沒有廣告
• 沒有訂閱，沒有 App 內購買
• 沒有帳號、沒有追蹤、不收集任何資料
• 完全離線也能玩
• 不需要識字
• 設定和外部連結都有家長鎖保護

專為 iPad 設計。""",
    'whats_new': '新增家長設定（有家長鎖保護），可以開關音樂和按鈕音效。選單有輕柔的音樂，按鈕有好玩的音效。翻牌配對可以選卡片數量，影子配對可以選圖片數量。Little Color World 現在也有繁體中文版了！',
    'shots': [
        ('一個 App，*8 種遊戲*', '著色、描描看、拼圖、翻牌配對等等'),
        ('點一下就*著色！*', '數百張快樂的圖畫，適合小小手'),
        ('*超多圖畫*任你選', '18 個主題全部包含：恐龍、獨角獸、太空等等'),
        ('數字*著色*', '相同顏色會發亮，不識字也能玩'),
        ('*魔法*圖畫', '擦一擦，找出藏起來的圖'),
        ('*連點*成畫', '連起 1、2、3，畫出一張圖'),
        ('*描一描*，再著色', '沿著每張圖的虛線描描看'),
        ('圖畫*拼圖*', '大大的拼圖片，一放就卡好'),
        ('*翻牌*與影子配對', '找出一樣的圖和對應的影子'),
        ('專為 *2 到 5 歲*設計', '無廣告 · 無 App 內購買 · 無追蹤 · 可離線'),
    ],
}

LIMITS = {'name': 30, 'subtitle': 30, 'promo': 170, 'description': 4000, 'whats_new': 4000}


def check() -> list[str]:
    errors = []
    for lang, d in L.items():
        for field, limit in LIMITS.items():
            if len(d[field]) > limit:
                errors.append(f'{lang} {field}: {len(d[field])} > {limit}')
        kb = len(d['keywords'].encode('utf-8'))
        if kb > 100:
            errors.append(f'{lang} keywords: {kb} bytes > 100')
        if ' ' in d['keywords'] or ', ' in d['keywords']:
            errors.append(f'{lang} keywords: no spaces after commas')
        if len(d['shots']) != len(SHOT_FILES):
            errors.append(f'{lang}: {len(d["shots"])} screenshot lines, need {len(SHOT_FILES)}')
    return errors


def render() -> str:
    out = [
        '# Localised App Store listings',
        '',
        'Generated by `python3 tools/store/listings.py` (edit the script, not this file). The English (U.S.) listing is in',
        'docs/ASO.md. Every count below is checked by the script.',
        '',
        '**Status (2026-12-06): drafts by Claude, every language waiting for a native speaker\'s check.** None of this goes',
        'into App Store Connect until it is checked. They go in with the next version after the one in review (a version',
        'in review cannot gain languages). The app itself speaks all of these languages from that version on (src/i18n).',
        '',
        '## Checklist per language',
        '1. A native speaker reads every field below and the app itself in that language (iPad Settings → Little Color',
        '   World → Language, or the whole iPad set to it). They check tone (warm, simple, for parents of toddlers), that',
        '   nothing promises more than the app does (guideline 2.3.1) and that no brand or other app is named (2.3.7).',
        '2. Fix the script, run it, then add the language in App Store Connect (App Information → Localizable',
        '   Information for name and subtitle; the version page for the rest) and paste.',
        '3. Screenshots: upload `store/ios/ipad-13-<code>/` (English (Australia) uses `ipad-13-en-GB`). The headlines below',
        '   are drawn into them, so a wording fix means re-composing them (docs/ASO.md "How the screenshots and video were made").',
        '',
        '| Language | Checked by | Date |',
        '|---|---|---|',
    ]
    out += [f'| {lang} (`{d["code"]}`) | | |' for lang, d in L.items()]
    for lang, d in L.items():
        out += ['', f'## {lang} (`{d["code"]}`)', '', d['note'], '',
                '| Field | Text | Length |', '|---|---|---|',
                f'| Name | `{d["name"]}` | {len(d["name"])}/30 |',
                f'| Subtitle | `{d["subtitle"]}` | {len(d["subtitle"])}/30 |',
                f'| Keywords | `{d["keywords"]}` | {len(d["keywords"].encode("utf-8"))}/100 bytes |',
                f'| Promotional text | `{d["promo"]}` | {len(d["promo"])}/170 |',
                '', f'### Description ({len(d["description"])}/4000)', '```', d['description'], '```',
                '', f'### What\'s New, next version ({len(d["whats_new"])}/4000)', '```', d['whats_new'], '```',
                '', '### Screenshot headlines', '', '| # | File | Headline | Line under it |', '|---|---|---|---|']
        out += [f'| {i + 1} | {SHOT_FILES[i]} | {h.replace("*", "")} | {s} |' for i, (h, s) in enumerate(d['shots'])]
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    errs = check()
    if errs:
        print('\n'.join(errs))
        sys.exit(1)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(render())
    for lang, d in L.items():
        print(f'{lang:24} name {len(d["name"]):2}  subtitle {len(d["subtitle"]):2}  keywords {len(d["keywords"].encode()):3}B  promo {len(d["promo"]):3}  description {len(d["description"]):4}')
    print(f'wrote {os.path.normpath(OUT)}')
