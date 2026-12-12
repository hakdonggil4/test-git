import AppKit
import CoreGraphics
import Foundation

// Run from the project root. Preserve the original grid; output transparent,
// consistently framed result art without changing white details inside outlines.
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let source = root.appendingPathComponent("패들을 든 귀여운 동물 16종 격자 그림.png")
let codes = [
  "NDAS", "NDAQ", "NDRS", "NDRQ", "NCAS", "NCAQ", "NCRS", "NCRQ",
  "BDAS", "BDAQ", "BDRS", "BDRQ", "BCAS", "BCAQ", "BCRS", "BCRQ",
]
// Background pockets sealed by the paddle and the character's outline.
// Coordinates are per-cell and intentionally exclude white fur and eyes.
let backgroundPockets: [String: (Int, Int)] = [
  "NDAS": (140, 160), "NDAQ": (140, 155), "NDRS": (130, 160), "NDRQ": (120, 155),
  "NCAQ": (125, 160), "NCRQ": (110, 166), "BDAS": (133, 154), "BDAQ": (133, 155),
  "BDRS": (125, 155), "BDRQ": (108, 150), "BCAS": (140, 145), "BCRS": (123, 142),
  "BCRQ": (110, 148),
]
guard let sourceImage = NSImage(contentsOf: source),
      let image = sourceImage.cgImage(forProposedRect: nil, context: nil, hints: nil),
      image.width % 4 == 0, image.height % 4 == 0 else {
  fatalError("Cannot read the 4×4 source image")
}
let width = image.width / 4, height = image.height / 4
let colorSpace = CGColorSpaceCreateDeviceRGB()
let bitmapInfo = CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue

func context(_ width: Int, _ height: Int) -> CGContext {
  guard let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
                            bytesPerRow: width * 4, space: colorSpace, bitmapInfo: bitmapInfo) else {
    fatalError("Cannot create bitmap")
  }
  return ctx
}

for (index, code) in codes.enumerated() {
  let rect = CGRect(x: (index % 4) * width, y: (index / 4) * height, width: width, height: height)
  guard let cell = image.cropping(to: rect) else { fatalError("Cannot crop \(code)") }
  let ctx = context(width, height)
  ctx.setBlendMode(.copy)
  ctx.draw(cell, in: CGRect(x: 0, y: 0, width: width, height: height))
  let pixels = ctx.data!.bindMemory(to: UInt8.self, capacity: width * height * 4)
  var visited = [Bool](repeating: false, count: width * height)
  var queue = [Int]()
  func enqueue(_ x: Int, _ y: Int) {
    guard x >= 0, x < width, y >= 0, y < height else { return }
    let i = y * width + x, o = i * 4
    guard !visited[i] else { return }
    let r = Int(pixels[o]), g = Int(pixels[o + 1]), b = Int(pixels[o + 2])
    // The edge is black ink against near-white paper. Stop at dark ink and
    // colored artwork so enclosed white fur, eyes and ball details survive.
    guard min(r, g, b) >= 90, max(r, g, b) - min(r, g, b) <= 24 else { return }
    visited[i] = true
    queue.append(i)
  }
  for x in 0..<width { enqueue(x, 0); enqueue(x, height - 1) }
  for y in 0..<height { enqueue(0, y); enqueue(width - 1, y) }
  if let (x, y) = backgroundPockets[code] {
    let candidates = (-6...6).flatMap { dy in (-6...6).map { dx in (x + dx, y + dy, dx * dx + dy * dy) } }
      .sorted { $0.2 < $1.2 }
    guard let seed = candidates.first(where: { sx, sy, _ in
      guard sx >= 0, sx < width, sy >= 0, sy < height else { return false }
      let o = (sy * width + sx) * 4
      return pixels[o] > 220 && pixels[o + 1] > 220 && pixels[o + 2] > 220
    }) else {
      fatalError("Background pocket seed for \(code) is not white")
    }
    enqueue(seed.0, seed.1)
  }
  var cursor = 0
  while cursor < queue.count {
    let i = queue[cursor], x = i % width, y = i / width
    cursor += 1
    for dy in -1...1 { for dx in -1...1 where dx != 0 || dy != 0 { enqueue(x + dx, y + dy) } }
  }
  for i in queue {
    let o = i * 4
    let light = (Int(pixels[o]) + Int(pixels[o + 1]) + Int(pixels[o + 2])) / 3
    // Undo the white matte against the dark outline in premultiplied RGBA.
    // Near-white paper becomes fully transparent; intermediate shades retain
    // fractional coverage instead of a jagged hard threshold.
    let x = i % width, y = i / width
    var nearInk = false
    for dy in -2...2 { for dx in -2...2 {
      let nx = x + dx, ny = y + dy
      if nx >= 0, nx < width, ny >= 0, ny < height, !visited[ny * width + nx] {
        nearInk = true
      }
    } }
    let alpha = !nearInk || light >= 242 ? 0 : min(255, max(0, (242 - light) * 255 / 242))
    pixels[o] = 0; pixels[o + 1] = 0; pixels[o + 2] = 0; pixels[o + 3] = UInt8(alpha)
  }

  // The source grid has a few tiny marks from neighboring cells. Ignore only
  // isolated specks; retain any independently outlined substantial detail.
  var seen = [Bool](repeating: false, count: width * height)
  for start in 0..<(width * height) where !seen[start] && pixels[start * 4 + 3] > 16 {
    var component = [start], at = 0
    seen[start] = true
    while at < component.count {
      let i = component[at], x = i % width, y = i / width
      at += 1
      for dy in -1...1 { for dx in -1...1 where dx != 0 || dy != 0 {
        let nx = x + dx, ny = y + dy
        guard nx >= 0, nx < width, ny >= 0, ny < height else { continue }
        let n = ny * width + nx
        if !seen[n] && pixels[n * 4 + 3] > 16 { seen[n] = true; component.append(n) }
      } }
    }
    if component.count < 150 {
      for i in component { for channel in 0..<4 { pixels[i * 4 + channel] = 0 } }
    }
  }
  var minX = width, maxX = -1, minY = height, maxY = -1
  for y in 0..<height { for x in 0..<width where pixels[(y * width + x) * 4 + 3] > 16 {
    minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y)
  } }
  guard maxX >= minX, maxY >= minY, let cutout = ctx.makeImage() else { fatalError("Empty \(code)") }

  // Keep the same scale for all characters, centered and grounded in a shared
  // canvas. A small inset protects paddles and ears on every display surface.
  let canvasW = 512, canvasH = 384, inset = 16.0
  let scale = min((Double(canvasW) - inset * 2) / Double(width),
                  (Double(canvasH) - inset * 2) / Double(height))
  let out = context(canvasW, canvasH)
  out.interpolationQuality = .high
  let drawingW = Double(width) * scale, drawingH = Double(height) * scale
  let centerX = Double(minX + maxX + 1) / 2
  let x = Double(canvasW) / 2 - centerX * scale
  // Bitmap rows run top to bottom, while drawing coordinates run bottom up.
  let y = inset - Double(height - 1 - maxY) * scale
  out.draw(cutout, in: CGRect(x: x, y: y, width: drawingW, height: drawingH))
  guard let final = out.makeImage(),
        let png = NSBitmapImageRep(cgImage: final).representation(using: .png, properties: [:]) else {
    fatalError("Cannot encode \(code)")
  }
  try png.write(to: root.appendingPathComponent("assets/animals/\(code).png"), options: .atomic)
  print("\(code): ink \(maxX - minX + 1)×\(maxY - minY + 1)")
}
