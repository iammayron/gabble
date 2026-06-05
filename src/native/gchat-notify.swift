#!/usr/bin/env swift

//
// gchat-notify — A small CLI that sends macOS notifications via
// UNUserNotificationCenter, supporting .timeSensitive interruption
// level to bypass Focus / Do Not Disturb.
//
// Usage:
//   gchat-notify --title "Name" --body "Message" [--time-sensitive] [--id "tag"]
//
// Build:
//   swiftc -o gchat-notify gchat-notify.swift -framework UserNotifications -framework Foundation
//

import Foundation
import UserNotifications

// ── Parse Arguments ────────────────────────────────────────────────────────

func getArg(_ flag: String) -> String? {
    guard let idx = CommandLine.arguments.firstIndex(of: flag),
          idx + 1 < CommandLine.arguments.count else { return nil }
    return CommandLine.arguments[idx + 1]
}

let title = getArg("--title") ?? "Google Chat"
let body = getArg("--body") ?? ""
let identifier = getArg("--id") ?? UUID().uuidString
let timeSensitive = CommandLine.arguments.contains("--time-sensitive")
let soundName = getArg("--sound")

// ── Send Notification ──────────────────────────────────────────────────────

let semaphore = DispatchSemaphore(value: 0)

let center = UNUserNotificationCenter.current()

// Request authorization (will prompt on first run, remembered after)
center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, error in
    if let error = error {
        fputs("Authorization error: \(error.localizedDescription)\n", stderr)
        exit(1)
    }

    guard granted else {
        fputs("Notification permission not granted\n", stderr)
        exit(1)
    }

    let content = UNMutableNotificationContent()
    content.title = title
    content.body = body

    // Set interruption level for DND bypass
    if #available(macOS 12.0, *) {
        if timeSensitive {
            content.interruptionLevel = .timeSensitive
        }
    }

    // Sound
    if let soundName = soundName {
        content.sound = UNNotificationSound(named: UNNotificationSoundName(rawValue: soundName))
    } else {
        content.sound = .default
    }

    // Thread identifier for grouping
    content.threadIdentifier = "google-chat"

    let request = UNNotificationRequest(
        identifier: identifier,
        content: content,
        trigger: nil // deliver immediately
    )

    center.add(request) { error in
        if let error = error {
            fputs("Failed to send notification: \(error.localizedDescription)\n", stderr)
            exit(1)
        }
        semaphore.signal()
    }
}

// Wait for async completion (timeout 5 seconds)
let result = semaphore.wait(timeout: .now() + 5)
if result == .timedOut {
    fputs("Notification timed out\n", stderr)
    exit(1)
}

exit(0)
