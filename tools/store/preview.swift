// App Store app preview converter (iPad 13": 1600 x 1200, H.264, constant 30 fps, silent stereo AAC 256 kbps).
//   preview info   <in.mp4>
//   preview frames <in.mp4> <out dir> <every seconds>       stills as PNG, landscape
//   preview motion <in.mp4> <every seconds>               how much each frame changes (finds stuck stretches)
//   preview make   <in.mp4> <out.mp4> <start s> <end s> [music.wav|-] [still.png from s to s]
//     start and end may be comma lists ("3.8,10.8" "7.8,17.5"): those stretches of the take, joined in order (cuts
//     between activities).
//     music from tools/store/music.py (else silence). The still (a screenshot of the same screen, landscape) covers a
//     stretch where the simulator stopped redrawing mid-animation; it fades in over 0.3 s, so the screen looks as the
//     app really draws it.
//   preview story  <in.mp4> <out.mp4> <plan.json> [music.wav|-]
//     a storyboarded video: shots of the take shown in a rounded frame on a background, a caption above each, soft
//     crossfades between shots and an end card. The plan (made by tools/store/story.py):
//     { "background": png, "mask": png (white where the frame shows), "frame": [x, y, w, h], "fade": s,
//       "shots": [{ "from": s, "to": s, "caption": png, "zoom": [start, end] }], "end": { "image": png, "seconds": s } }
//     Images are the video's size (1600 x 1200 unless PREVIEW_SIZE) and drawn top-left first, as in an image editor.
import AVFoundation
import CoreImage
import Foundation
import ImageIO
import UniformTypeIdentifiers

// PREVIEW_SIZE="w,h" for another device: the iPhone 6.9" preview is 1920,886 (docs/ASO.md "App preview video: iPhone").
let size = (ProcessInfo.processInfo.environment["PREVIEW_SIZE"] ?? "1600,1200").split(separator: ",").compactMap { Int($0) }
let W = size[0], H = size[1], FPS: Int32 = 30
let args = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: args[2]))
let track = asset.tracks(withMediaType: .video)[0]
let duration = CMTimeGetSeconds(asset.duration)
let ci = CIContext()

/// The recording is the iPad's native portrait frame; the app is in landscape, so turn it a quarter turn. Which way
/// depends on how the simulator is turned: PREVIEW_TURN=left for the other way (check a frame with `frames` first).
let turn: CGImagePropertyOrientation = ProcessInfo.processInfo.environment["PREVIEW_TURN"] == "left" ? .left : .right
func landscape(_ img: CIImage) -> CIImage {
  var out = img.transformed(by: track.preferredTransform)
  if out.extent.height > out.extent.width { out = out.oriented(turn) }
  return out.transformed(by: CGAffineTransform(translationX: -out.extent.minX, y: -out.extent.minY))
}

func fitted(_ img: CIImage) -> CIImage {
  let l = landscape(img)
  let s = CGAffineTransform(scaleX: CGFloat(W) / l.extent.width, y: CGFloat(H) / l.extent.height)
  return l.transformed(by: s)
}

/// Reads frames in order and returns the latest frame at or before each requested time.
final class Frames {
  let reader: AVAssetReader
  let out: AVAssetReaderTrackOutput
  var current: CMSampleBuffer?
  var next: CMSampleBuffer?
  /// `from`: start reading near this time of the take (a shot's start), so each shot needs no decoding from 0.
  /// `take`: another recording to read instead of the command line's (story plans can mix takes).
  init(from: Double = 0, take: String? = nil) {
    let a = take.map { AVURLAsset(url: URL(fileURLWithPath: $0)) } ?? asset
    reader = try! AVAssetReader(asset: a)
    if from > 0 { reader.timeRange = CMTimeRange(start: CMTime(seconds: from, preferredTimescale: 600), end: a.duration) }
    out = AVAssetReaderTrackOutput(track: a.tracks(withMediaType: .video)[0], outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
    reader.add(out)
    reader.startReading()
    current = out.copyNextSampleBuffer()
    next = out.copyNextSampleBuffer()
  }
  func at(_ t: Double) -> CIImage {
    while let n = next, CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(n)) <= t {
      current = n
      next = out.copyNextSampleBuffer()
    }
    let cur = CIImage(cvPixelBuffer: CMSampleBufferGetImageBuffer(current!)!)
    // The simulator's recorder drops frames while the screen is busy (confetti), so motion hitches. Across a short gap
    // blend towards the next frame instead of holding the last one. Longer gaps are a still screen: keep those as is.
    guard blend, let n = next else { return cur }
    let t0 = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(current!))
    let gap = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(n)) - t0
    guard gap > 1.5 / Double(FPS), gap <= 0.4 else { return cur }
    return faded(CIImage(cvPixelBuffer: CMSampleBufferGetImageBuffer(n)!), (t - t0) / gap).composited(over: cur)
  }
  /// Blend across short gaps (`story` only: `make` keeps the recording's frames exactly).
  var blend = false
}

func writePNG(_ img: CIImage, _ path: String) {
  let cg = ci.createCGImage(img, from: img.extent)!
  let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, cg, nil)
  CGImageDestinationFinalize(dest)
}

struct Plan: Decodable {
  /// `take`: this shot comes from another recording than the one on the command line (same device and size).
  /// `crop`: [x, y, w, h] as shares of the landscape take (top left origin), shown instead of the whole screen; its
  /// pixel shape must match the frame's (the vertical social clips show just the picture, big).
  struct Shot: Decodable { let from: Double; let to: Double; let caption: String; let zoom: [Double]?; let take: String?; let crop: [Double]? }
  struct End: Decodable { let image: String; let seconds: Double }
  let background: String, mask: String, frame: [Double], fade: Double, shots: [Shot], end: End
}

func image(_ path: String) -> CIImage { CIImage(contentsOf: URL(fileURLWithPath: path))! }

/// An image with its opacity scaled by a (0…1).
func faded(_ img: CIImage, _ a: Double) -> CIImage {
  img.applyingFilter("CIColorMatrix", parameters: ["inputAVector": CIVector(x: 0, y: 0, z: 0, w: CGFloat(a))])
}

/// Writes video frames from `frame(i)` and the music (or silence) to an App Store preview file.
func write(_ out: String, total: Int, music path: String?, frame: @escaping (Int) -> CIImage) {
  let url = URL(fileURLWithPath: out)
  try? FileManager.default.removeItem(at: url)
  let writer = try! AVAssetWriter(outputURL: url, fileType: .mp4)
  let vIn = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 12_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
                                      AVVideoExpectedSourceFrameRateKey: FPS, AVVideoMaxKeyFrameIntervalKey: FPS],
  ])
  let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: vIn, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
  ])
  let aIn = AVAssetWriterInput(mediaType: .audio, outputSettings: [
    AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 256_000,
  ])
  vIn.expectsMediaDataInRealTime = false
  aIn.expectsMediaDataInRealTime = false
  writer.add(vIn)
  writer.add(aIn)
  writer.startWriting()
  writer.startSession(atSourceTime: .zero)
  var asbd = AudioStreamBasicDescription(mSampleRate: 48000, mFormatID: kAudioFormatLinearPCM,
                                         mFormatFlags: kAudioFormatFlagIsSignedInteger | kAudioFormatFlagIsPacked,
                                         mBytesPerPacket: 4, mFramesPerPacket: 1, mBytesPerFrame: 4, mChannelsPerFrame: 2, mBitsPerChannel: 16, mReserved: 0)
  var afmt: CMAudioFormatDescription?
  CMAudioFormatDescriptionCreate(allocator: nil, asbd: &asbd, layoutSize: 0, layout: nil, magicCookieSize: 0, magicCookie: nil, extensions: nil, formatDescriptionOut: &afmt)
  let group = DispatchGroup()
  // Each input pulls its own data when ready, so neither waits on the other (one shared loop deadlocked).
  var i = 0
  group.enter()
  vIn.requestMediaDataWhenReady(on: DispatchQueue(label: "video")) {
    while vIn.isReadyForMoreMediaData {
      if i >= total {
        vIn.markAsFinished()
        group.leave()
        return
      }
      var pb: CVPixelBuffer?
      CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
      ci.render(frame(i), to: pb!)
      adaptor.append(pb!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: FPS))
      i += 1
    }
  }
  var audioT = 0.0
  let length = Double(total) / Double(FPS)
  // Music, when given: its PCM samples are encoded to AAC by the writer, trimmed to the video's length.
  var music: AVAssetReaderTrackOutput?
  if let path, path != "-" {
    let m = AVURLAsset(url: URL(fileURLWithPath: path))
    let r = try! AVAssetReader(asset: m)
    r.timeRange = CMTimeRange(start: .zero, duration: CMTime(seconds: length, preferredTimescale: 48000))
    let o = AVAssetReaderTrackOutput(track: m.tracks(withMediaType: .audio)[0], outputSettings: [
      AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false,
      AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2,
    ])
    r.add(o)
    r.startReading()
    music = o
  }
  group.enter()
  aIn.requestMediaDataWhenReady(on: DispatchQueue(label: "audio")) {
    while aIn.isReadyForMoreMediaData {
      if let o = music {
        if let sb = o.copyNextSampleBuffer() { aIn.append(sb); continue }
        aIn.markAsFinished()
        group.leave()
        return
      }
      if audioT >= length {
        aIn.markAsFinished()
        group.leave()
        return
      }
      aIn.append(silence(at: audioT, frames: 1024, format: afmt!))
      audioT += 1024.0 / 48000.0
    }
  }
  group.wait()
  let done = DispatchSemaphore(value: 0)
  writer.finishWriting { done.signal() }
  done.wait()
  print(writer.status == .completed ? "wrote \(out): \(String(format: "%.2f", length)) s" : "failed: \(String(describing: writer.error))")
}

func silence(at t: Double, frames: Int, format: CMAudioFormatDescription) -> CMSampleBuffer {
  let bytes = frames * 2 * 2
  var block: CMBlockBuffer?
  CMBlockBufferCreateWithMemoryBlock(allocator: nil, memoryBlock: nil, blockLength: bytes, blockAllocator: nil, customBlockSource: nil,
                                     offsetToData: 0, dataLength: bytes, flags: kCMBlockBufferAssureMemoryNowFlag, blockBufferOut: &block)
  CMBlockBufferFillDataBytes(with: 0, blockBuffer: block!, offsetIntoDestination: 0, dataLength: bytes)
  var sb: CMSampleBuffer?
  CMAudioSampleBufferCreateReadyWithPacketDescriptions(allocator: nil, dataBuffer: block!, formatDescription: format, sampleCount: frames,
                                                       presentationTimeStamp: CMTime(seconds: t, preferredTimescale: 48000),
                                                       packetDescriptions: nil, sampleBufferOut: &sb)
  return sb!
}

switch args[1] {
case "info":
  print(String(format: "duration %.2f s, size %@, transform %@", duration, "\(track.naturalSize)", "\(track.preferredTransform)"))
case "frames":
  let dir = args[3], every = Double(args[4])!
  let f = Frames()
  var t = 0.0
  while t < duration {
    writePNG(fitted(f.at(t)), String(format: "%@/f%05.1f.png", dir, t))
    t += every
  }
case "motion":
  // How much the picture changes every `every` seconds (mean difference, 0-255), without writing any images: a run of
  // zeros where something should be moving is a stuck stretch.
  let every = Double(args[3])!
  let f = Frames()
  var prev: [UInt8]?
  var t = 0.0
  var line: [String] = []
  while t < duration {
    let img = fitted(f.at(t)).transformed(by: CGAffineTransform(scaleX: 0.1, y: 0.1))
    var px = [UInt8](repeating: 0, count: 160 * 120 * 4)
    ci.render(img, toBitmap: &px, rowBytes: 160 * 4, bounds: CGRect(x: 0, y: 0, width: 160, height: 120), format: .RGBA8, colorSpace: nil)
    if let p = prev { line.append(String(format: "%.1f:%.2f", t, Double(zip(p, px).reduce(0) { $0 + abs(Int($1.0) - Int($1.1)) }) / Double(px.count))) }
    prev = px
    t += every
  }
  print(line.joined(separator: " "))
case "make":
  let starts = args[4].split(separator: ",").map { Double($0)! }
  let ends = args[5].split(separator: ",").map { min(Double($0)!, duration) }
  precondition(starts.count == ends.count, "as many starts as ends")
  let pieces = zip(starts, ends).map { (from: $0, frames: Int(($1 - $0) * Double(FPS))) }
  /// The take's time for output frame i: through each stretch in turn.
  func source(_ i: Int) -> Double {
    var k = i
    for p in pieces {
      if k < p.frames { return p.from + Double(k) / Double(FPS) }
      k -= p.frames
    }
    return ends.last!
  }
  let f = Frames()
  let total = pieces.reduce(0) { $0 + $1.frames }
  var still: (image: CIImage, from: Double, to: Double)?
  if args.count > 9 {
    let img = CIImage(contentsOf: URL(fileURLWithPath: args[7]))!
    let fit = img.transformed(by: CGAffineTransform(scaleX: CGFloat(W) / img.extent.width, y: CGFloat(H) / img.extent.height))
    still = (fit, Double(args[8])!, Double(args[9])!)
  }
  /// The frame at source time t: the recording, or the still faded over it inside the still's stretch.
  func frame(_ t: Double) -> CIImage {
    let rec = fitted(f.at(t))
    guard let s = still, t >= s.from, t < s.to else { return rec }
    let a = min(1, (t - s.from) / 0.3)
    let faded = s.image.applyingFilter("CIColorMatrix", parameters: ["inputAVector": CIVector(x: 0, y: 0, z: 0, w: a)])
    return faded.composited(over: rec)
  }
  write(args[3], total: total, music: args.count > 6 ? args[6] : nil) { frame(source($0)) }
case "story":
  let plan = try! JSONDecoder().decode(Plan.self, from: Data(contentsOf: URL(fileURLWithPath: args[4])))
  let fade = plan.fade
  let background = image(plan.background), mask = image(plan.mask), end = image(plan.end.image)
  let (fx, fy, fw, fh) = (plan.frame[0], plan.frame[1], plan.frame[2], plan.frame[3])
  // Shots follow each other, each fading in over the last `fade` seconds of the one before; the end card likewise.
  var starts: [Double] = []
  var t = 0.0
  for s in plan.shots {
    starts.append(t)
    t += s.to - s.from - fade
  }
  let endStart = t
  let total = Int((endStart + plan.end.seconds) * Double(FPS))
  let readers = plan.shots.map { shot in
    let f = Frames(from: shot.from, take: shot.take)
    f.blend = true
    return f
  }
  let captions = plan.shots.map { image($0.caption) }
  let ease = { (x: Double) in x * x * (3 - 2 * x) }
  /// Shot k's picture at its own time u: the take, zoomed about its centre, placed in the frame.
  func footage(_ k: Int, _ u: Double) -> CIImage {
    let s = plan.shots[k]
    var img: CIImage
    if let c = s.crop {
      let l = landscape(readers[k].at(s.from + u))
      let lw = Double(l.extent.width), lh = Double(l.extent.height)
      let r = CGRect(x: c[0] * lw, y: lh - (c[1] + c[3]) * lh, width: c[2] * lw, height: c[3] * lh)
      img = l.cropped(to: r).transformed(by: CGAffineTransform(translationX: -r.minX, y: -r.minY)
        .concatenating(CGAffineTransform(scaleX: CGFloat(W) / r.width, y: CGFloat(H) / r.height)))
    } else {
      img = fitted(readers[k].at(s.from + u))
    }
    if let z = s.zoom {
      let scale = z[0] + (z[1] - z[0]) * ease(min(1, max(0, u / (s.to - s.from))))
      img = img.transformed(by: CGAffineTransform(translationX: -CGFloat(W) / 2, y: -CGFloat(H) / 2)
        .concatenating(CGAffineTransform(scaleX: scale, y: scale))
        .concatenating(CGAffineTransform(translationX: CGFloat(W) / 2, y: CGFloat(H) / 2)))
        .cropped(to: CGRect(x: 0, y: 0, width: W, height: H))
    }
    return img.transformed(by: CGAffineTransform(scaleX: fw / Double(W), y: fh / Double(H))
      .concatenating(CGAffineTransform(translationX: fx, y: Double(H) - fy - fh)))
  }
  func frame(_ i: Int) -> CIImage {
    let now = Double(i) / Double(FPS)
    var shotLayer: CIImage?
    var captionLayer: CIImage?
    for k in plan.shots.indices where now >= starts[k] && now < starts[k] + plan.shots[k].to - plan.shots[k].from {
      let a = k == 0 ? 1 : min(1, (now - starts[k]) / fade)
      let pic = footage(k, now - starts[k])
      shotLayer = shotLayer.map { faded(pic, a).composited(over: $0) } ?? pic
      // Captions don't blend into each other: the old one fades out in the first half, the new one in in the second.
      // A shot that keeps the caption before it (the same picture) shows it steady.
      let same = k > 0 && plan.shots[k].caption == plan.shots[k - 1].caption
      captionLayer = same ? captions[k] : captionLayer.map { faded(captions[k], max(0, 2 * a - 1)).composited(over: faded($0, max(0, 1 - 2 * a))) } ?? captions[k]
    }
    var out = background
    if let pic = shotLayer {
      out = pic.applyingFilter("CIBlendWithMask", parameters: [kCIInputBackgroundImageKey: background, kCIInputMaskImageKey: mask])
    }
    if let c = captionLayer { out = c.composited(over: out) }
    if now >= endStart { out = faded(end, min(1, (now - endStart) / fade)).composited(over: out) }
    return out.cropped(to: CGRect(x: 0, y: 0, width: W, height: H))
  }
  write(args[3], total: total, music: args.count > 5 ? args[5] : nil) { frame($0) }
default:
  print("usage: preview info|frames|make|story …")
}
