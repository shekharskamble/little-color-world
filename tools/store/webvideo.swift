// Re-encodes an App Store preview video small enough for the website (site/media): H.264 at a fixed size and bitrate,
// AAC audio, fast-start. avconvert's presets keep a near-source bitrate (~19 MB for 30 s), too heavy for a web page.
//
// Usage: swift tools/store/webvideo.swift <in.mp4> <out.mp4> [width=960] [kbps=1600]
import AVFoundation

let args = CommandLine.arguments
guard args.count >= 3 else { print("usage: webvideo <in> <out> [width] [kbps]"); exit(2) }
let src = URL(fileURLWithPath: args[1]), dst = URL(fileURLWithPath: args[2])
let width = args.count > 3 ? Int(args[3])! : 960
let kbps = args.count > 4 ? Int(args[4])! : 1600
try? FileManager.default.removeItem(at: dst)

let asset = AVURLAsset(url: src)
let vTrack = asset.tracks(withMediaType: .video)[0]
let aTrack = asset.tracks(withMediaType: .audio).first
let size = vTrack.naturalSize
let height = Int((Double(width) * Double(size.height) / Double(size.width) / 2).rounded()) * 2

let reader = try AVAssetReader(asset: asset)
let vOut = AVAssetReaderTrackOutput(track: vTrack, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
reader.add(vOut)
var aOut: AVAssetReaderTrackOutput?
if let a = aTrack {
  let o = AVAssetReaderTrackOutput(track: a, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM])
  reader.add(o)
  aOut = o
}

let writer = try AVAssetWriter(outputURL: dst, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let vIn = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264,
  AVVideoWidthKey: width,
  AVVideoHeightKey: height,
  AVVideoScalingModeKey: AVVideoScalingModeResizeAspect,
  AVVideoCompressionPropertiesKey: [
    AVVideoAverageBitRateKey: kbps * 1000,
    AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
    AVVideoMaxKeyFrameIntervalKey: 60,
  ],
])
vIn.expectsMediaDataInRealTime = false
writer.add(vIn)
var aIn: AVAssetWriterInput?
if aOut != nil {
  let i = AVAssetWriterInput(mediaType: .audio, outputSettings: [
    AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 96000,
  ])
  writer.add(i)
  aIn = i
}

reader.startReading()
writer.startWriting()
writer.startSession(atSourceTime: .zero)

let group = DispatchGroup()
func pump(_ input: AVAssetWriterInput, _ output: AVAssetReaderTrackOutput, _ label: String) {
  group.enter()
  input.requestMediaDataWhenReady(on: DispatchQueue(label: label)) {
    while input.isReadyForMoreMediaData {
      if let buf = output.copyNextSampleBuffer() {
        input.append(buf)
      } else {
        input.markAsFinished()
        group.leave()
        return
      }
    }
  }
}
pump(vIn, vOut, "video")
if let i = aIn, let o = aOut { pump(i, o, "audio") }
group.wait()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
if writer.status != .completed { print("failed: \(String(describing: writer.error))"); exit(1) }
let bytes = (try FileManager.default.attributesOfItem(atPath: dst.path)[.size] as? Int) ?? 0
print(String(format: "%@ %dx%d %.1f MB", dst.lastPathComponent, width, height, Double(bytes) / 1e6))
