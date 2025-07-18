// swift-tools-version:5.3

import Foundation
import PackageDescription

var sources = ["src/parser.c"]
if FileManager.default.fileExists(atPath: "src/scanner.c") {
    sources.append("src/scanner.c")
}

let package = Package(
    name: "TreeSitterDialogue",
    products: [
        .library(name: "TreeSitterDialogue", targets: ["TreeSitterDialogue"]),
    ],
    dependencies: [
        .package(url: "https://github.com/tree-sitter/swift-tree-sitter", from: "0.8.0"),
    ],
    targets: [
        .target(
            name: "TreeSitterDialogue",
            dependencies: [],
            path: ".",
            sources: sources,
            resources: [
                .copy("queries")
            ],
            publicHeadersPath: "bindings/swift",
            cSettings: [.headerSearchPath("src")]
        ),
        .testTarget(
            name: "TreeSitterDialogueTests",
            dependencies: [
                "SwiftTreeSitter",
                "TreeSitterDialogue",
            ],
            path: "bindings/swift/TreeSitterDialogueTests"
        )
    ],
    cLanguageStandard: .c11
)
