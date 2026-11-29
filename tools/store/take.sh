#!/bin/zsh
# The App Store preview take: one pass through six activities (docs/ASO.md "App preview video").
# Needs: the app open on Home in the 13" simulator, `swiftc -O tools/store/tap.swift -o /tmp/tap`, Python with numpy,
# Pillow and scipy (PY=...), and SIM_SCREEN set to where the simulator shows the iPad screen (found by test taps).
D=314596B3-7A36-4F7E-A88B-4EB46D6B1CE8
export SIM_SCREEN=${SIM_SCREEN:-591,123,800,600}
T=${TAP:-/tmp/tap}; PY=${PY:-python3}; F=$(dirname $0)/find.py
pg() { python3 -c "print(round(48+$1*2.148), round(307+$2*2.148))"; }
front() { osascript -e 'tell application "Simulator" to activate'; sleep 0.6; $T tap 1376 60; sleep 0.3; }
go() { xcrun simctl openurl $D "littlecolorworld:///$1"; sleep $2; front; }
front
sleep 1.2
$T tap 344 671; sleep 2.2                                   # Home -> Color: the theme picker
go color/monster-15 1.6
$T tap 2380 1276; sleep .3; $T tap $(pg 519 554); sleep .7    # orange body
$T tap 2574 1610; sleep .4; $T tap 2380 390; sleep .3; $T tap $(pg 154 301); sleep .4; $T tap $(pg 876 303); sleep .7   # rainbow wings
$T tap 2574 1470; sleep .4; $T tap 2380 990; sleep .3; $T tap $(pg 153 614); sleep 1.4  # hearts background
go reveal/reveal-bug-ladybug 1.4
$T drag 2600 725 485 2062 485 2062 696 725 696 725 908 2062 908 2062 1120 725 1120 725 1332 2062 1332 2062 1543 725 1543 725 1755 2062 1755; sleep 2.2                                 # rub: the ladybug appears, confetti
go dots/dots-rocket 1.4
$T drag 2600 1352 462 1597 738 1652 1061 1778 1227 1755 1400 1557 1392 1573 1605 1415 1811 1226 1684 1147 1345 997 1400 974 1219 1092 1061 1139 738 1352 462; sleep 2.4                                # dot to dot: the rocket fades in
go "puzzle/puzzle-animal-11?demo=3" 1.4
xcrun simctl io $D screenshot ${TMPDIR:-/tmp}/lcw-p.png >/dev/null 2>&1; P=($($PY $F piece ${TMPDIR:-/tmp}/lcw-p.png))
$T drag 700 $P[1] $P[2] 1032 1371; sleep 2.2                  # last puzzle piece snaps in
go "pairs?demo=3" 1.4
xcrun simctl io $D screenshot ${TMPDIR:-/tmp}/lcw-c.png >/dev/null 2>&1; C=($($PY $F cards ${TMPDIR:-/tmp}/lcw-c.png))
$T tap $C[1] $C[2]; sleep .6; $T tap $C[3] $C[4]; sleep 2.6     # the last pair: confetti
