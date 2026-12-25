#!/bin/zsh
# iPhone app preview video (docs/ASO.md "App preview video: iPhone 6.9""; owner 2026-12-25: one video, the features and
# how many pictures there are). Shots: Home; the themes scrolled; the Sail Dino (dino-03) finished tap by tap with its
# confetti; Color by Number (the Rocket); Magic Reveal (the first picture); Dot to Dot (the balloon).
# Set-up: the iPhone 16 Pro Max simulator (2868 x 1320 in landscape) with a local Release build made with
# EXPO_PUBLIC_STORE_CAPTURE=1 (the plain meadow, whatever the date), Reduce Motion off, the app fresh on Home; dino-03
# seeded with everything but its head, body and three sail stripes (and no NEW badges); `swiftc -O tools/store/tap.swift
# -o /tmp/tap`; SIM_SCREEN where the Simulator shows the phone's screen (the window's AXGroup, System Events).
# Points are device pixels, read off screenshots of each screen.
export SIM_SCREEN=${SIM_SCREEN:-736,130,761,350} SIM_DEVICE=2868,1320
T=${TAP:-/tmp/tap}
WIN=${SIM_WINDOW:-16 Pro Max}
osascript -e 'tell application "Simulator" to activate' \
  -e "tell application \"System Events\" to tell process \"Simulator\" to perform action \"AXRaise\" of (first window whose name contains \"$WIN\")" >/dev/null
sleep 0.6
back() { $T tap 288 104; sleep 1.3; }
# PART=2 starts at Magic Reveal, from Home (when the first part was kept from an earlier take).
if [ "${PART:-1}" = 1 ]; then
sleep 4.0                                                         # shot 1: Home
$T tap 637 446; sleep 2.2                                         # shot 2: Color, the themes
$T drag 1600 1434 1100 1434 420; sleep 1.0                        # a slow look down the themes
$T drag 1600 1434 420 1434 1100; sleep 0.9                        # and back up
$T tap 728 1000; sleep 2.0                                        # Dinosaurs
$T tap 2140 420; sleep 2.4                                        # shot 3: the Sail Dino
$T tap 2350 1000; sleep 0.8; $T tap 1446 220; sleep 1.0           # orange stripe
$T tap 2350 570; sleep 0.8; $T tap 1602 654; sleep 1.0            # coral stripe
$T tap 2350 713; sleep 0.8; $T tap 1328 171; sleep 1.0            # salmon stripe
$T drag 900 2350 1180 2350 260; sleep 0.7                         # down the paints to the greens
$T drag 900 2350 1180 2350 260; sleep 1.0
$T tap 2350 1100; sleep 0.8; $T tap 1041 274; sleep 1.0           # grass green: the head
$T tap 1402 1012; sleep 4.5                                       # the body, the last part: shot 4, confetti
back; back; back                                                  # to Home
$T tap 1163 446; sleep 2.0                                        # Color by Number
$T tap 728 420; sleep 2.4                                         # shot 5: the Rocket, 1 picked
$T tap 1352 714; sleep 1.0                                        # 1: the body
$T tap 2544 384; sleep 0.8; $T tap 1300 184; sleep 0.6; $T tap 1040 768; sleep 0.6; $T tap 1574 768; sleep 1.0   # 2
$T tap 2360 570; sleep 0.8; $T tap 1286 848; sleep 0.6; $T tap 1314 992; sleep 1.0   # 3
$T tap 2544 570; sleep 0.8; $T tap 1320 1144; sleep 1.0          # 4
$T tap 2452 756; sleep 0.8; $T tap 1826 350; sleep 3.5           # 5: the sky, done: the finished pair pops up
$T tap 1432 896; sleep 1.5                                        # its tick: back to the list
back                                                              # to Home
fi
$T tap 1689 446; sleep 2.0                                        # Magic Reveal
$T tap 728 420; sleep 2.4                                         # shot 6: rub the hamster out
$T drag 3600 1040 120 2000 120 2000 280 1040 280 1040 440 2000 440 2000 600 1040 600 1040 760 2000 760 2000 920 1040 920 1040 1080 2000 1080 2000 1180 1040 1180; sleep 3.5
back; back                                                        # to Home
$T tap 2231 446; sleep 2.0                                        # Dot to Dot
$T tap 1432 426; sleep 2.4                                        # shot 7: the balloon
$T drag 3400 1462 332 1676 380 1734 484 1730 588 1604 782 1572 972 1464 972 1436 794 1300 560 1322 430 1462 332; sleep 4.0
