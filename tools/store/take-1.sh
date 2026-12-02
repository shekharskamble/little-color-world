#!/bin/zsh
# App preview video 1, "One picture, start to finish" (docs/ASO.md "App preview videos"). Shots: Home; the theme
# picker scrolled and Unicorns picked; unicorn-03 coloured at a child's pace; confetti; back to the theme grid with the
# picture saved. Calm pacing: every action gets a beat, every result is held before the next.
# Recorded on the iPad (9th generation) simulator, 2160 x 1620, 4:3 like the 13" but with 40% fewer pixels: on the 13"
# simulator the confetti stutters on camera. Needs a Release build of the app (debug builds stutter too), fresh on
# Home; unicorn-03 seeded with only its tiny parts coloured; `swiftc -O tools/store/tap.swift -o /tmp/tap`; and
# SIM_SCREEN, where the Simulator shows the iPad's screen (the window's AXGroup: System Events, "UI elements").
export SIM_SCREEN=${SIM_SCREEN:-564,136,688,516} SIM_DEVICE=2160,1620
T=${TAP:-/tmp/tap}
pg() { python3 -c "print(round(50+$1*1.568), round(335+$2*1.568))"; }
# The rainbow and glitter tabs and the colour strip's slots (device pixels).
TAB_RAINBOW=(1984 1344); TAB_GLITTER=(1984 1120)
slot() { python3 -c "print(1786, round(390 + $1 * 148.5))"; }
osascript -e 'tell application "Simulator" to activate'; sleep 0.6; $T tap 1080 30
sleep 4.5                                                       # shot 1: Home
$T tap 344 680; sleep 2.4                                       # Color: the theme picker
$T drag 1300 1080 1350 1080 700; sleep 0.9                      # a slow look down the themes
$T drag 1300 1080 700 1080 1350; sleep 0.8                      # and back up
$T tap 458 830; sleep 2.0                                       # Unicorns
$T tap 1740 420; sleep 2.2                                      # shot 3: the winged unicorn
$T tap $TAB_RAINBOW; sleep 0.8; $T tap $(slot 3); sleep 0.8    # the candy blend
$T tap $(pg 380 475); sleep 1.0; $T tap $(pg 303 603); sleep 0.8; $T tap $(pg 536 609); sleep 1.0   # body, legs
$T tap $(slot 0); sleep 0.8                                     # the rainbow
$T tap $(pg 310 131); sleep 0.8; $T tap $(pg 443 368); sleep 0.8; $T tap $(pg 791 566); sleep 0.8; $T tap $(pg 712 571); sleep 1.0   # mane, tail
$T tap $(slot 6); sleep 0.8; $T tap $(pg 845 192); sleep 1.0   # a sunny lemonade background
$T tap $TAB_GLITTER; sleep 0.8; $T tap $(slot 3); sleep 0.8    # coral glitter
$T tap $(pg 533 206); sleep 0.8; $T tap $(pg 599 252); sleep 0.8; $T tap $(pg 549 346)   # wings: the last part
sleep 4.0                                                       # shot 4: confetti
$T tap 134 136; sleep 4.0                                       # shot 5: back to the grid, the picture saved
