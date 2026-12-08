// Day Clock widget (NavGraha 1.2, 8 Dec 2026): a real 12-hour clock face.
// The hour and minute hands show the actual time (one timeline entry a minute). Around the face, the next 12 hours:
// outer ring = Choghadiyas (good, neutral, bad), inner ring = Horas by planet, outer edge = Abhijit, Rahu Kaal,
// Yamaganda and Gulika; a soft gold glow inside = daylight still to come. All times come from /api/widget.
import SwiftUI
import WidgetKit

// ---------------------------------------------------------------- timeline: one entry a minute, on the minute
struct ClockProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), data: nil, place: .newDelhi) }

    func snapshot(for configuration: PlaceIntent, in context: Context) async -> Entry {
        let p = configuration.place ?? .newDelhi
        return Entry(date: Date(), data: await Feed.load(p, configuration.language), place: p,
                     style: configuration.background, lang: configuration.language)
    }

    func timeline(for configuration: PlaceIntent, in context: Context) async -> Timeline<Entry> {
        let p = configuration.place ?? .newDelhi
        let now = Date()
        guard let data = await Feed.load(p, configuration.language) else {
            return Timeline(entries: [Entry(date: now, data: nil, place: p, style: configuration.background, lang: configuration.language)],
                            policy: .after(now.addingTimeInterval(900)))
        }
        let m0 = (now.timeIntervalSince1970 / 60).rounded(.down) * 60
        var entries: [Entry] = []
        for i in 0..<120 {
            let d = i == 0 ? now : Date(timeIntervalSince1970: m0 + Double(i) * 60)
            entries.append(Entry(date: d, data: data, place: p, style: configuration.background, lang: configuration.language))
        }
        return Timeline(entries: entries, policy: .after(Date(timeIntervalSince1970: m0 + 120 * 60)))
    }
}

// ---------------------------------------------------------------- colours
let CK_QUALITY: [String: UInt32] = ["best": 0x4FB37A, "good": 0x86C99A, "neutral": 0xB9AE8E, "bad": 0xE07C69]
let CK_PLANET: [String: UInt32] = [
    "Sun": 0xD9A441, "Moon": 0xAEB8CC, "Mars": 0xC4685A, "Mercury": 0x6FA97E, "Jupiter": 0xE3BC68, "Venus": 0xE6CFE0, "Saturn": 0x7D8AAE,
    "सूर्य": 0xD9A441, "चंद्र": 0xAEB8CC, "मंगल": 0xC4685A, "बुध": 0x6FA97E, "गुरु": 0xE3BC68, "शुक्र": 0xE6CFE0, "शनि": 0x7D8AAE]
func ckMeaning(_ q: String?, _ lang: WLang) -> String {
    switch q {
    case "best": return L("Good for everything", lang)
    case "good": return L("Auspicious", lang)
    case "neutral": return L("Good for travel", lang)
    default: return L("Better to wait", lang)
    }
}

// ---------------------------------------------------------------- the face
struct ClockFace: View {
    let n: Now
    let size: CGFloat
    var horaRing = true
    var marks = true
    var plain = false           // lock screen: no navy face, no glow

    var body: some View {
        let c = n.clock
        let start = n.at
        let end = start.addingTimeInterval(12 * 3600)
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = c.tz
        let x = cal.dateComponents([.hour, .minute, .second], from: start)
        let h12 = Double((x.hour ?? 0) % 12) + Double(x.minute ?? 0) / 60 + Double(x.second ?? 0) / 3600
        let mins = Double(x.minute ?? 0) + Double(x.second ?? 0) / 60
        // angle (radians, clockwise from 12) of any moment in the next 12 hours
        let angle: (Date) -> Double = { d in (h12 + d.timeIntervalSince(start) / 3600) / 12 * 2 * Double.pi }
        let R = size / 2
        let ctr = CGPoint(x: R, y: R)

        func band(_ r1: CGFloat, _ r2: CGFloat, _ a: Date?, _ b: Date?) -> Path? {
            guard let a = a, let b = b else { return nil }
            let from = max(a, start), to = min(b, end)
            guard to.timeIntervalSince(from) > 60 else { return nil }
            let t1 = angle(from), t2 = angle(to)
            let steps = max(2, Int((t2 - t1) / 0.04))
            var p = Path()
            for i in 0...steps {
                let t = t1 + (t2 - t1) * Double(i) / Double(steps)
                let pt = CGPoint(x: ctr.x + r2 * CGFloat(sin(t)), y: ctr.y - r2 * CGFloat(cos(t)))
                if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
            }
            for i in stride(from: steps, through: 0, by: -1) {
                let t = t1 + (t2 - t1) * Double(i) / Double(steps)
                p.addLine(to: CGPoint(x: ctr.x + r1 * CGFloat(sin(t)), y: ctr.y - r1 * CGFloat(cos(t))))
            }
            p.closeSubpath()
            return p
        }
        func point(_ r: CGFloat, _ t: Double) -> CGPoint { CGPoint(x: ctr.x + r * CGFloat(sin(t)), y: ctr.y - r * CGFloat(cos(t))) }

        let days = n.data.days
        let chogs = days.flatMap { $0.choghadiya.day + $0.choghadiya.night }
        let horas = days.flatMap { $0.horas.day + $0.horas.night }
        var wins: [(Win, UInt32)] = []
        for d in days {
            if let w = d.abhijit { wins.append((w, 0xE3BC68)) }
            if let w = d.rahu_kaal { wins.append((w, 0xE07C69)) }
            if let w = d.yamaganda { wins.append((w, 0xD9A070)) }
            if let w = d.gulika { wins.append((w, 0xA99A8A)) }
        }
        let sunsetToday = c.d(n.day.sunset)

        return ZStack {
            if !plain {
                Circle().fill(RadialGradient(colors: [Color(hex: 0x3D4D74), Color(hex: 0x18203A)], center: UnitPoint(x: 0.5, y: 0.38),
                                             startRadius: 0, endRadius: R * 1.4))
                Circle().strokeBorder(Color(hex: 0xE3BC68, 0.55), lineWidth: max(1, size / 170))
                if let ss = sunsetToday, ss > start, let p = band(0, R * 0.62, start, ss) { p.fill(Color(hex: 0xE3BC68, 0.10)) }
            }
            ForEach(Array(chogs.enumerated()), id: \.offset) { _, ch in
                let a = c.d(ch.start), b = c.d(ch.end)
                let on = (a ?? .distantFuture) <= start && start < (b ?? .distantPast)
                if let p = band(R * (on ? 0.76 : 0.77), R * (on ? 0.88 : 0.87), a, b) {
                    p.fill(Color(hex: CK_QUALITY[ch.quality ?? "neutral"] ?? 0xB9AE8E, on ? 1 : 0.62))
                }
            }
            if horaRing {
                ForEach(Array(horas.enumerated()), id: \.offset) { _, h in
                    let a = c.d(h.start), b = c.d(h.end)
                    let on = (a ?? .distantFuture) <= start && start < (b ?? .distantPast)
                    if let p = band(R * 0.63, R * 0.73, a, b) { p.fill(Color(hex: CK_PLANET[h.lord] ?? 0x9AA0B0, on ? 1 : 0.5)) }
                }
            }
            if marks {
                ForEach(Array(wins.enumerated()), id: \.offset) { _, w in
                    if let p = band(R * 0.91, R * 0.95, c.d(w.0.start), c.d(w.0.end)) { p.fill(Color(hex: w.1)) }
                }
            }
            // twelve hour ticks, the quarters a little longer
            ForEach(0..<12, id: \.self) { i in
                let t = Double(i) / 12 * 2 * Double.pi
                Path { p in p.move(to: point(R * 0.97, t)); p.addLine(to: point(R * (i % 3 == 0 ? 0.90 : 0.93), t)) }
                    .stroke(Color(hex: 0xF4EEE2, i % 3 == 0 ? 0.9 : 0.5), lineWidth: max(1, size / (i % 3 == 0 ? 100 : 180)))
            }
            // hands at the real time
            Path { p in p.move(to: ctr); p.addLine(to: point(R * 0.44, h12 / 12 * 2 * Double.pi)) }
                .stroke(Color(hex: 0xE3BC68), style: StrokeStyle(lineWidth: max(2.5, size / 36), lineCap: .round))
            Path { p in p.move(to: ctr); p.addLine(to: point(R * 0.70, mins / 60 * 2 * Double.pi)) }
                .stroke(Color(hex: 0xF4EEE2), style: StrokeStyle(lineWidth: max(1.6, size / 66), lineCap: .round))
            Circle().fill(Color(hex: 0xE3BC68)).frame(width: size / 20, height: size / 20)
        }
        .frame(width: size, height: size)
    }
}

// ---------------------------------------------------------------- the widget's views
struct ClockView: View {
    let entry: Entry
    @Environment(\.colorScheme) var scheme
    @Environment(\.widgetFamily) var family

    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if let n = entry.now {
                let ch = n.chog.0, ho = n.hora.0
                let left = ch.flatMap { n.clock.d($0.end) }.map { max(0, Int($0.timeIntervalSince(n.at) / 60)) }
                let leftText = left.map { $0 >= 60 ? "\($0 / 60) h \($0 % 60) \(L("min", n.lang))" : "\($0) \(L("min", n.lang))" } ?? ""
                switch family {
                case .accessoryCircular:
                    ClockFace(n: n, size: 58, horaRing: false, marks: false, plain: true)
                case .systemMedium:
                    HStack(spacing: 14) {
                        ClockFace(n: n, size: 136)
                        VStack(alignment: .leading, spacing: 5) {
                            Eyebrow(text: "\(L("Now", n.lang)) · \(entry.place.label.components(separatedBy: ",").first ?? "")", t: t)
                            VStack(alignment: .leading, spacing: 0) {
                                Text(ch?.name ?? "–").font(serif(22, .bold))
                                    .foregroundStyle(Color(hex: CK_QUALITY[ch?.quality ?? "neutral"] ?? 0xB9AE8E)).lineLimit(1).minimumScaleFactor(0.7)
                                Text("\(ckMeaning(ch?.quality, n.lang)) · \(leftText) \(L("left", n.lang))").font(serif(12)).foregroundStyle(t.muted)
                                    .lineLimit(1).minimumScaleFactor(0.75)
                            }
                            HStack(spacing: 5) {
                                Circle().fill(Color(hex: CK_PLANET[ho?.lord ?? ""] ?? 0x9AA0B0)).frame(width: 8, height: 8)
                                (Text("\(L("Hora", n.lang)) ").foregroundStyle(t.muted) + Text(ho?.lord ?? "–").bold().foregroundStyle(t.title)
                                    + Text(" · \(until(n.clock, ho?.end, n.lang))").foregroundStyle(t.muted))
                                    .font(serif(13)).lineLimit(1).minimumScaleFactor(0.75)
                            }
                            Rectangle().fill(t.rule).frame(height: 1)
                            if let w = n.day.abhijit, let e = n.clock.d(w.end), e > n.at {
                                (Text(L("Abhijit", n.lang)).bold().foregroundStyle(t.gold) + Text(" " + n.clock.span(w.start, w.end)).foregroundStyle(t.text))
                                    .font(serif(13)).lineLimit(1).minimumScaleFactor(0.75)
                            } else if let c2 = n.chog.1 {   // after Abhijit: the next Choghadiya
                                (Text(L("Next", n.lang) + " ").foregroundStyle(t.muted)
                                    + Text(c2.name).bold().foregroundStyle(Color(hex: CK_QUALITY[c2.quality ?? "neutral"] ?? 0xB9AE8E))
                                    + Text(" " + n.clock.span(c2.start, c2.end)).foregroundStyle(t.text))
                                    .font(serif(13)).lineLimit(1).minimumScaleFactor(0.75)
                            }
                            if let w = n.day.rahu_kaal, let e = n.clock.d(w.end), e > n.at {
                                (Text(L("Rahu Kaal", n.lang)).bold().foregroundStyle(t.bad) + Text(" " + n.clock.span(w.start, w.end)).foregroundStyle(t.text))
                                    .font(serif(13)).lineLimit(1).minimumScaleFactor(0.75)
                            } else if let h2 = n.hora.1 {   // after Rahu Kaal: the next Hora
                                (Text(L("Next Hora", n.lang) + " ").foregroundStyle(t.muted) + Text(h2.lord).bold().foregroundStyle(t.title)
                                    + Text(" " + n.clock.span(h2.start, h2.end)).foregroundStyle(t.text))
                                    .font(serif(13)).lineLimit(1).minimumScaleFactor(0.75)
                            }
                        }.frame(maxWidth: .infinity, alignment: .leading)
                    }
                default:
                    VStack(spacing: 4) {
                        ClockFace(n: n, size: 108)
                        (Text(ch?.name ?? "–").bold().foregroundStyle(Color(hex: CK_QUALITY[ch?.quality ?? "neutral"] ?? 0xB9AE8E))
                            + Text(" · \(leftText)").foregroundStyle(t.muted)).font(serif(13)).lineLimit(1).minimumScaleFactor(0.7)
                        (Text("\(L("Hora", n.lang)) ").foregroundStyle(t.muted) + Text(ho?.lord ?? "–").bold().foregroundStyle(t.title))
                            .font(serif(12)).lineLimit(1).minimumScaleFactor(0.7)
                    }.frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            } else { Waiting(t: t, lang: entry.lang) }
        }.containerBackground(for: .widget) {
            if family == .accessoryCircular { AccessoryWidgetBackground() } else { CardBackground(style: entry.style) }
        }
    }
}

struct DayClockWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "DayClock", intent: PlaceIntent.self, provider: ClockProvider()) { ClockView(entry: $0) }
            .configurationDisplayName("Day Clock")
            .description("A clock with the next 12 hours around it: Choghadiya, Hora, Abhijit and Rahu Kaal.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}
