// Reads 16 kHz mono PCM on stdin and prints one JSON line per window with the
// human sounds macOS can already recognise. Nothing leaves this process.
import AVFoundation
import SoundAnalysis

let wanted = ["sigh", "gasp", "laughter", "giggling", "chuckle_chortle", "belly_laugh", "snicker",
              "crying_sobbing", "screaming", "shout", "yell", "breathing", "speech", "music", "singing",
              "cough", "sneeze", "whispering", "humming"]

final class Printer: NSObject, SNResultsObserving {
    func request(_ request: SNRequest, didProduce result: SNResult) {
        guard let r = result as? SNClassificationResult else { return }
        var row: [String: Double] = [:]
        for name in wanted {
            if let c = r.classification(forIdentifier: name), c.confidence > 0.02 {
                row[name] = (c.confidence * 1000).rounded() / 1000
            }
        }
        let line: [String: Any] = ["start": r.timeRange.start.seconds, "end": r.timeRange.end.seconds, "scores": row]
        if let data = try? JSONSerialization.data(withJSONObject: line) {
            FileHandle.standardOutput.write(data + Data([10]))
        }
    }
}

let window = CommandLine.arguments.count > 1 ? Double(CommandLine.arguments[1])! : 1.0
let format = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: 16000, channels: 1, interleaved: false)!
let analyzer = SNAudioStreamAnalyzer(format: format)
let request = try SNClassifySoundRequest(classifierIdentifier: .version1)
request.windowDuration = CMTime(seconds: window, preferredTimescale: 16000)
request.overlapFactor = 0.75
let printer = Printer()
try analyzer.add(request, withObserver: printer)

var position: AVAudioFramePosition = 0
var rest = Data()
while true {
    let data = FileHandle.standardInput.availableData
    if data.isEmpty { break }
    rest.append(data)
    let n = rest.count / 2
    if n == 0 { continue }
    let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(n))!
    buffer.frameLength = AVAudioFrameCount(n)
    rest.withUnsafeBytes { raw in
        for i in 0..<n {
            buffer.floatChannelData![0][i] = Float(Int16(littleEndian: raw.loadUnaligned(fromByteOffset: i * 2, as: Int16.self))) / 32768
        }
    }
    rest = Data(rest.suffix(rest.count - n * 2))
    analyzer.analyze(buffer, atAudioFramePosition: position)
    position += AVAudioFramePosition(n)
}
analyzer.completeAnalysis()
