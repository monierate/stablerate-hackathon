import Foundation
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers
// Lifts the subject out of a photo with Apple Vision (macOS 14+). See docs/banner-guide.md.
// usage: cutout <in.jpg> <out.png>  (transparent background, cropped to the subject)
let a = CommandLine.arguments
let url = URL(fileURLWithPath: a[1])
guard let src = CGImageSourceCreateWithURL(url as CFURL, nil), let cg = CGImageSourceCreateImageAtIndex(src, 0, nil) else { print("bad image"); exit(1) }
let req = VNGenerateForegroundInstanceMaskRequest()
let h = VNImageRequestHandler(cgImage: cg, options: [:])
try h.perform([req])
guard let obs = req.results?.first else { print("no subject"); exit(2) }
let pb = try obs.generateMaskedImage(ofInstances: obs.allInstances, from: h, croppedToInstancesExtent: true)
let ci = CIImage(cvPixelBuffer: pb)
let ctx = CIContext()
try ctx.writePNGRepresentation(of: ci, to: URL(fileURLWithPath: a[2]), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print("ok", Int(ci.extent.width), Int(ci.extent.height), "instances", obs.allInstances.count)
