// Sends taps and drags to the iOS Simulator window, for recording the App Store preview video (docs/ASO.md).
// Build: swiftc -O tools/store/tap.swift -o /tmp/tap
// Coordinates are the device screenshot's pixels, landscape (SIM_DEVICE). The device screen's place on the
// Mac (points) comes from SIM_SCREEN="x,y,width,height", found once by test taps.
//   /tmp/tap tap <x> <y>
//   /tmp/tap drag <ms> <x1> <y1> <x2> <y2> [<x3> <y3> ...]   (finger down at the first point, through the rest, up)
//   /tmp/tap pinch <ms> <x1> <y1> <x2> <y2>   (a drag with Option held: the Simulator's two fingers, mirrored about
//                                            the screen centre; add SIM_PAN2=1 for Shift too, both fingers moving together)
//   /tmp/tap wait <ms>
// Needs Accessibility access for the app running it (System Settings > Privacy & Security > Accessibility).
import CoreGraphics
import Foundation

// The device's screenshot size, landscape: SIM_DEVICE="width,height" (default the iPad 13": 2752,2064).
let dev = (ProcessInfo.processInfo.environment["SIM_DEVICE"] ?? "2752,2064").split(separator: ",").compactMap { Double($0) }
let devW = dev[0], devH = dev[1]
let env = ProcessInfo.processInfo.environment["SIM_SCREEN"] ?? ""
let r = env.split(separator: ",").compactMap { Double($0) }
guard r.count == 4 else { print("set SIM_SCREEN=x,y,width,height"); exit(1) }

func point(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: r[0] + x / devW * r[2], y: r[1] + y / devH * r[3]) }
var held: CGEventFlags = []
func post(_ type: CGEventType, _ p: CGPoint) {
  guard let e = CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: p, mouseButton: .left) else { return }
  if !held.isEmpty { e.flags = held }
  e.post(tap: .cghidEventTap)
}
func sleepMs(_ ms: Double) { usleep(useconds_t(ms * 1000)) }

var args = Array(CommandLine.arguments.dropFirst())
let num = { (s: String) in Double(s) ?? 0 }
switch args.first {
case "tap":
  let p = point(num(args[1]), num(args[2]))
  post(.mouseMoved, p); sleepMs(30); post(.leftMouseDown, p); sleepMs(70); post(.leftMouseUp, p)
case "pinch":
  held = ProcessInfo.processInfo.environment["SIM_PAN2"] == "1" ? [.maskAlternate, .maskShift] : [.maskAlternate]
  // The Simulator shows its two fingers once it sees the modifier keys go down (58 = Option, 56 = Shift).
  for key: CGKeyCode in held.contains(.maskShift) ? [58, 56] : [58] {
    let e = CGEvent(keyboardEventSource: CGEventSource(stateID: .hidSystemState), virtualKey: key, keyDown: true)
    e?.flags = held
    e?.post(tap: .cghidEventTap)
  }
  sleepMs(150)
  args[0] = "drag"
  fallthrough
case "drag":
  let ms = num(args[1])
  var pts: [CGPoint] = []
  var i = 2
  while i + 1 < args.count { pts.append(point(num(args[i]), num(args[i + 1]))); i += 2 }
  guard let first = pts.first else { exit(1) }
  // Steps spread along the path so speed doesn't depend on segment lengths, easing in and out like a finger (a
  // scroll that ends slowly doesn't fling on).
  let ease = { (x: Double) in x * x * (3 - 2 * x) }
  var lengths: [Double] = [], total = 0.0
  for k in 1..<pts.count { let d = hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); lengths.append(d); total += d }
  let steps = max(2, Int(ms / 12))
  post(.mouseMoved, first); sleepMs(30); post(.leftMouseDown, first)
  // SIM_HOLD=<ms>: the finger stays still this long before it moves (a press and hold, then a drag).
  sleepMs(60 + (Double(ProcessInfo.processInfo.environment["SIM_HOLD"] ?? "") ?? 0))
  for s in 1...steps {
    var along = total * ease(Double(s) / Double(steps)), k = 0
    while k < lengths.count - 1 && along > lengths[k] { along -= lengths[k]; k += 1 }
    let t = lengths[k] == 0 ? 1 : min(1, along / lengths[k])
    let p = CGPoint(x: pts[k].x + (pts[k + 1].x - pts[k].x) * t, y: pts[k].y + (pts[k + 1].y - pts[k].y) * t)
    post(.leftMouseDragged, p); sleepMs(ms / Double(steps))
  }
  sleepMs(80); post(.leftMouseUp, pts.last!)
  // A pinch lets go of the modifier keys after the fingers lift.
  if !held.isEmpty {
    sleepMs(100)
    for key: CGKeyCode in [56, 58] {
      let e = CGEvent(keyboardEventSource: CGEventSource(stateID: .hidSystemState), virtualKey: key, keyDown: false)
      e?.flags = []
      e?.post(tap: .cghidEventTap)
    }
    // And a plain move, so the Simulator sees no modifier held (otherwise the next click is a two-finger touch).
    held = []
    sleepMs(50)
    post(.mouseMoved, pts.last!)
  }
case "wait":
  sleepMs(num(args[1]))
default:
  print("usage: tap tap|drag|wait …")
}
