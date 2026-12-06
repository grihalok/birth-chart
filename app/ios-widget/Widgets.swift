// NavGraha widgets: the views and the widget list. Light mode uses the app's cream cards, dark mode navy and brass.
import SwiftUI
import WidgetKit

extension Color {
    init(hex: UInt32, _ a: Double = 1) {
        self.init(.sRGB, red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255, opacity: a)
    }
}

struct Theme {
    let dark: Bool
    // clear backgrounds: light text uses the dark-mode colours, dark text the light-mode ones
    init(_ s: ColorScheme, _ style: BgStyle = .card) {
        switch style {
        case .clearLight: dark = true
        case .clearDark: dark = false
        case .card: dark = s == .dark
        }
    }
    var title: Color { dark ? Color(hex: 0xF3EBDD) : Color(hex: 0x2E3A56) }
    var label: Color { dark ? Color(hex: 0xD9AE5C) : Color(hex: 0x7A5A20) }
    var muted: Color { dark ? Color(hex: 0xAEB4C4) : Color(hex: 0x5B544A) }
    var text: Color { dark ? Color(hex: 0xECE6DA) : Color(hex: 0x2F2B26) }
    var rule: Color { dark ? Color.white.opacity(0.14) : Color(hex: 0xEAE2D0) }
    var good: Color { dark ? Color(hex: 0x86CFA0) : Color(hex: 0x2E6B47) }
    var bad: Color { dark ? Color(hex: 0xF0A090) : Color(hex: 0x9A3A2C) }
    var pill: Color { dark ? Color(hex: 0xD9AE5C, 0.18) : Color(hex: 0xA97C2F, 0.12) }
    func quality(_ q: String?) -> Color { q == "good" ? good : q == "bad" ? bad : title }
}

func serif(_ size: CGFloat, _ w: Font.Weight = .regular) -> Font { .system(size: size, weight: w, design: .serif) }

struct CardBackground: View {
    var style: BgStyle = .card
    @Environment(\.colorScheme) var scheme
    var body: some View {
        if style != .card {
            Color.clear
        } else if scheme == .dark {
            LinearGradient(colors: [Color(hex: 0x2E3A56), Color(hex: 0x1F2738)], startPoint: .topLeading, endPoint: .bottomTrailing)
        } else {
            Color(hex: 0xFFFEF9)
        }
    }
}

struct Eyebrow: View {
    let text: String
    let t: Theme
    var body: some View {
        Text(text.uppercased()).font(serif(11, .semibold)).tracking(0.9).foregroundStyle(t.label).lineLimit(1).minimumScaleFactor(0.8)
    }
}

struct Waiting: View {
    let t: Theme
    var lang: WLang = .en
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Eyebrow(text: "NavGraha", t: t)
            Spacer()
            Text(L("Connecting to the Panchang…", lang)).font(serif(15)).foregroundStyle(t.muted)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

func until(_ c: Clock, _ s: String?, _ lang: WLang = .en) -> String { lang == .hi ? c.hm(s) + " तक" : "to " + c.hm(s) }

// ---------------------------------------------------------------- Today's Panchang
struct TodayView: View {
    let entry: Entry
    @Environment(\.widgetFamily) var family
    @Environment(\.colorScheme) var scheme
    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if let n = entry.now {
                if family == .systemMedium { medium(n, t) } else { small(n, t) }
            } else { Waiting(t: t, lang: entry.lang) }
        }.containerBackground(for: .widget) { CardBackground(style: entry.style) }
    }

    func small(_ n: Now, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Eyebrow(text: n.dateLine, t: t)
            Spacer(minLength: 4)
            Text(n.tithi?.name.components(separatedBy: " ").first ?? "").font(serif(13)).foregroundStyle(t.muted)
            Text(n.tithiShort).font(serif(23, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.7)
            Text("\(n.nakshatra?.name ?? "") ").font(serif(14)).foregroundStyle(t.text)
                + Text(until(n.clock, n.nakshatra?.end, n.lang)).font(serif(13)).foregroundStyle(t.muted)
            Spacer(minLength: 4)
            Rectangle().fill(t.rule).frame(height: 1)
            HStack {
                Text("↑ " + n.clock.hm(n.day.sunrise))
                Spacer()
                Text("↓ " + n.clock.hm(n.day.sunset))
            }.font(serif(14, .semibold)).foregroundStyle(t.text).padding(.top, 5)
        }
    }

    func medium(_ n: Now, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Eyebrow(text: "\(n.longDateLine) · \(entry.place.short)", t: t)
                Spacer()
                Text(n.day.month_purnimanta ?? "").font(serif(11)).foregroundStyle(t.muted)
            }
            HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 3) {
                    Text(n.tithi?.name ?? "").font(serif(18, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.7)
                    row(L("Nakshatra", n.lang), "\(n.nakshatra?.name ?? "") \(until(n.clock, n.nakshatra?.end, n.lang))", t)
                    row(L("Yoga", n.lang), n.yoga?.name ?? "", t)
                }.frame(maxWidth: .infinity, alignment: .leading)
                Rectangle().fill(t.rule).frame(width: 1)
                Grid(alignment: .leading, horizontalSpacing: 10, verticalSpacing: 4) {
                    GridRow { stat(L("Sunrise", n.lang), n.clock.hm(n.day.sunrise), t); stat(L("Sunset", n.lang), n.clock.hm(n.day.sunset), t) }
                    GridRow { stat(L("Moonrise", n.lang), n.clock.hm(n.day.moonrise), t); stat(L("Moonset", n.lang), n.clock.hm(n.day.moonset), t) }
                }
            }
            Spacer(minLength: 0)
            if let f = n.day.festivals, !f.isEmpty {
                HStack(spacing: 5) {
                    ForEach(f.prefix(2), id: \.name) { x in
                        Text(x.name).font(serif(12, .semibold)).foregroundStyle(t.label).lineLimit(1)
                            .padding(.horizontal, 8).padding(.vertical, 2).background(Capsule().fill(t.pill))
                    }
                }
            }
        }
    }

    func row(_ k: String, _ v: String, _ t: Theme) -> some View {
        (Text(k + " ").font(serif(13, .semibold)).foregroundStyle(t.label) + Text(v).font(serif(13)).foregroundStyle(t.text))
            .lineLimit(1).minimumScaleFactor(0.8)
    }
    func stat(_ k: String, _ v: String, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(k.uppercased()).font(serif(9)).tracking(0.8).foregroundStyle(t.muted)
            Text(v).font(serif(16, .bold)).foregroundStyle(t.text)
        }
    }
}

// ---------------------------------------------------------------- Right Now
struct RightNowView: View {
    let entry: Entry
    @Environment(\.widgetFamily) var family
    @Environment(\.colorScheme) var scheme
    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if let n = entry.now {
                if family == .systemMedium { medium(n, t) } else { small(n, t) }
            } else { Waiting(t: t, lang: entry.lang) }
        }.containerBackground(for: .widget) { CardBackground(style: entry.style) }
    }

    func small(_ n: Now, _ t: Theme) -> some View {
        let (h, _) = n.hora, (c, _) = n.chog
        return VStack(alignment: .leading, spacing: 0) {
            Eyebrow(text: L("Now", n.lang) + " · " + n.clock.hm(entry.date), t: t)
            Spacer(minLength: 4)
            Text(L("Hora", n.lang)).font(serif(11)).foregroundStyle(t.muted)
            Text(h?.lord ?? "–").font(serif(21, .bold)).foregroundStyle(t.title)
            Text(until(n.clock, h?.end, n.lang)).font(serif(12)).foregroundStyle(t.muted)
            Spacer(minLength: 4)
            Text(L("Choghadiya", n.lang)).font(serif(11)).foregroundStyle(t.muted)
            (Text(c?.name ?? "–").font(serif(17, .bold)).foregroundStyle(t.quality(c?.quality))
                + Text("  " + until(n.clock, c?.end, n.lang)).font(serif(12)).foregroundStyle(t.muted)).lineLimit(1).minimumScaleFactor(0.8)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }

    func medium(_ n: Now, _ t: Theme) -> some View {
        let (h, h2) = n.hora, (c, c2) = n.chog
        return VStack(alignment: .leading, spacing: 8) {
            Eyebrow(text: "\(L("Right now", n.lang)) · \(n.clock.hm(entry.date)) · \(entry.place.short)", t: t)
            HStack(alignment: .top, spacing: 12) {
                block(L("Hora", n.lang), h?.lord ?? "–", t.title, until(n.clock, h?.end, n.lang) + (h2.map { ", \(L("then", n.lang)) \($0.lord)" } ?? ""), t)
                Rectangle().fill(t.rule).frame(width: 1)
                block(L("Choghadiya", n.lang), c?.name ?? "–", t.quality(c?.quality), until(n.clock, c?.end, n.lang) + (c2.map { ", \(L("then", n.lang)) \($0.name)" } ?? ""), t)
            }
            Spacer(minLength: 0)
            HStack(spacing: 6) {
                if let a = n.day.abhijit { strip(L("Abhijit", n.lang), "\(n.clock.hm(a.start))–\(n.clock.hm(a.end))", t.good, t) }
                if let r = n.day.rahu_kaal { strip(L("Rahu Kaal", n.lang), "\(n.clock.hm(r.start))–\(n.clock.hm(r.end))", t.bad, t) }
            }
        }
    }

    func block(_ k: String, _ v: String, _ col: Color, _ sub: String, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(k).font(serif(11)).foregroundStyle(t.muted)
            Text(v).font(serif(20, .bold)).foregroundStyle(col)
            Text(sub).font(serif(12)).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.8)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
    func strip(_ k: String, _ v: String, _ col: Color, _ t: Theme) -> some View {
        (Text(k + " ").font(serif(12, .bold)).foregroundStyle(col) + Text(v).font(serif(12)).foregroundStyle(t.text))
            .lineLimit(1).minimumScaleFactor(0.8)
            .padding(.horizontal, 8).padding(.vertical, 4).frame(maxWidth: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 9).fill(col.opacity(0.12)))
    }
}

// ---------------------------------------------------------------- Festivals (list) and Coming Up (countdown)
struct FestivalListView: View {
    let entry: Entry
    @Environment(\.colorScheme) var scheme
    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if let n = entry.now { content(n, t) } else { Waiting(t: t, lang: entry.lang) }
        }.containerBackground(for: .widget) { CardBackground(style: entry.style) }
    }
    func content(_ n: Now, _ t: Theme) -> some View {
        let up = n.upcoming
        let first = up.first
        let rest = Array(up.dropFirst().prefix(3))
        return VStack(alignment: .leading, spacing: 5) {
            Eyebrow(text: first.map { n.when($0.date) } ?? L("Festivals", n.lang), t: t)
            Text(first?.festivals.map { $0.name }.joined(separator: " · ") ?? L("None in the next weeks", n.lang))
                .font(serif(18, .bold)).foregroundStyle(t.title).lineLimit(2).minimumScaleFactor(0.75)
            Rectangle().fill(t.rule).frame(height: 1)
            ForEach(rest, id: \.date) { u in
                (Text(n.when(u.date) + " ").font(serif(12)).foregroundStyle(t.muted)
                    + Text(u.festivals.first?.name ?? "").font(serif(12.5)).foregroundStyle(t.text)).lineLimit(1)
            }
            Spacer(minLength: 0)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct CountdownView: View {
    let entry: Entry
    @Environment(\.colorScheme) var scheme
    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if let n = entry.now { content(n, t) } else { Waiting(t: t, lang: entry.lang) }
        }.containerBackground(for: .widget) { CardBackground(style: entry.style) }
    }
    func content(_ n: Now, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Eyebrow(text: L("Coming up", n.lang), t: t)
            Spacer(minLength: 2)
            if let m = n.nextMajor {
                let u = m.0, fs = m.1
                let d = n.daysUntil(u.date)
                if d == 0 {
                    Text(L("Today", n.lang)).font(serif(34, .bold)).foregroundStyle(t.title)
                } else {
                    HStack(alignment: .firstTextBaseline, spacing: 5) {
                        Text("\(d)").font(serif(46, .bold)).foregroundStyle(t.title)
                        Text(L(d == 1 ? "day" : "days", n.lang)).font(serif(15)).foregroundStyle(t.muted)
                    }
                }
                Spacer(minLength: 2)
                Text(fs[0].name).font(serif(16, .bold)).foregroundStyle(t.text).lineLimit(2).minimumScaleFactor(0.8)
                Text((fs.count > 1 ? "\(L("and", n.lang)) \(fs[1].name) · " : "") + n.when(u.date)).font(serif(12)).foregroundStyle(t.muted).lineLimit(2)
            } else {
                Text(L("No major festival in the next six weeks", n.lang)).font(serif(14)).foregroundStyle(t.muted)
            }
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

// ---------------------------------------------------------------- lock screen
struct LockView: View {
    let entry: Entry
    @Environment(\.widgetFamily) var family
    var body: some View {
        Group {
            if let n = entry.now {
                switch family {
                case .accessoryInline:
                    Text("\(n.tithiShort) · \(n.nakshatra?.name ?? "")")
                case .accessoryCircular:
                    VStack(spacing: -1) {
                        Text(n.pakshaLetter).font(.system(size: 11, weight: .semibold))
                        Text(n.tithiNumber.map { String($0) } ?? "–").font(.system(size: 22, weight: .semibold))
                    }
                default:
                    VStack(alignment: .leading, spacing: 1) {
                        Text(n.tithi?.name ?? "").font(.system(size: 15, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.8)
                        Text("\(n.nakshatra?.name ?? "") \(until(n.clock, n.nakshatra?.end, n.lang))").lineLimit(1)
                        if let r = n.day.rahu_kaal { Text("\(L("Rahu Kaal", n.lang)) \(n.clock.hm(r.start))").lineLimit(1) }
                    }.font(.system(size: 13)).frame(maxWidth: .infinity, alignment: .leading)
                }
            } else {
                Text("NavGraha")
            }
        }.containerBackground(for: .widget) {
            if family == .accessoryCircular { AccessoryWidgetBackground() } else { Color.clear }
        }
    }
}

struct LockHoraView: View {
    let entry: Entry
    var body: some View {
        Group {
            if let n = entry.now {
                VStack(spacing: 0) {
                    Text(L("HORA", n.lang)).font(.system(size: 9, weight: .semibold))
                    Text(n.hora.0?.lord ?? "–").font(.system(size: 14, weight: .semibold)).minimumScaleFactor(0.6).lineLimit(1)
                }
            } else { Text("–") }
        }.containerBackground(for: .widget) { AccessoryWidgetBackground() }
    }
}

// ---------------------------------------------------------------- Pancha Pakshi
func pakshiColour(_ a: String, _ t: Theme) -> Color {
    switch a {
    case "Ruling": return t.good
    case "Eating": return t.dark ? Color(hex: 0xB8D98A) : Color(hex: 0x4F7A2A)
    case "Walking": return t.label
    case "Sleeping": return t.muted
    case "Dying": return t.bad
    default: return t.title
    }
}

struct PakshiView: View {
    let entry: Entry
    @Environment(\.colorScheme) var scheme
    @Environment(\.widgetFamily) var family
    var body: some View {
        let t = Theme(scheme, entry.style), lg = entry.lang
        Group {
            if entry.bird == .unset {
                VStack(alignment: .leading, spacing: 6) {
                    Eyebrow(text: L("Pancha Pakshi", lg), t: t)
                    Text(L("Choose your birth bird in Edit Widget", lg)).font(serif(14)).foregroundStyle(t.muted)
                }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            } else if let n = entry.now, let p = n.pakshi {
                if family == .accessoryRectangular {
                    VStack(alignment: .leading, spacing: 1) {
                        Text("\(L(entry.bird.rawValue, lg)) · \(L(p.0, lg))").font(.system(size: 15, weight: .semibold)).lineLimit(1)
                        Text(until(n.clock, p.1, lg)).lineLimit(1)
                        Text("\(L(p.2, lg)) · \(L(p.3, lg))").lineLimit(1)
                    }.font(.system(size: 13)).frame(maxWidth: .infinity, alignment: .leading)
                } else {
                    VStack(alignment: .leading, spacing: 0) {
                        Eyebrow(text: "\(L("Pancha Pakshi", lg)) · \(L(entry.bird.rawValue, lg))", t: t)
                        Spacer(minLength: 4)
                        Text(L(p.0, lg)).font(serif(24, .bold)).foregroundStyle(pakshiColour(p.0, t)).lineLimit(1).minimumScaleFactor(0.7)
                        Text(until(n.clock, p.1, lg)).font(serif(12)).foregroundStyle(t.muted)
                        Spacer(minLength: 6)
                        Text(L("Sub-period", lg)).font(serif(11)).foregroundStyle(t.muted)
                        (Text(L(p.2, lg)).font(serif(15, .bold)).foregroundStyle(t.title)
                            + Text(" · " + L(p.3, lg)).font(serif(14)).foregroundStyle(pakshiColour(p.3, t))).lineLimit(1).minimumScaleFactor(0.8)
                        Text(until(n.clock, p.4, lg)).font(serif(12)).foregroundStyle(t.muted)
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }
            } else { Waiting(t: t, lang: lg) }
        }.containerBackground(for: .widget) {
            if family == .accessoryRectangular { Color.clear } else { CardBackground(style: entry.style) }
        }
    }
}

struct PakshiWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "PanchaPakshi", intent: PakshiIntent.self, provider: PakshiProvider()) { PakshiView(entry: $0) }
            .configurationDisplayName("Pancha Pakshi")
            .description("Your birth bird's activity and sub-period now.")
            .supportedFamilies([.systemSmall, .accessoryRectangular])
    }
}

// ---------------------------------------------------------------- the widget list
struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "TodayPanchang", intent: PlaceIntent.self, provider: Provider()) { TodayView(entry: $0) }
            .configurationDisplayName("Today's Panchang")
            .description("Tithi, nakshatra, yoga, sunrise and sunset.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct RightNowWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "RightNow", intent: PlaceIntent.self, provider: Provider()) { RightNowView(entry: $0) }
            .configurationDisplayName("Right Now")
            .description("The running Hora and Choghadiya, with Abhijit and Rahu Kaal.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct FestivalListWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "Festivals", intent: PlaceIntent.self, provider: Provider()) { FestivalListView(entry: $0) }
            .configurationDisplayName("Festivals")
            .description("Today's festival or vrat and the next few.")
            .supportedFamilies([.systemSmall])
    }
}

struct CountdownWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "FestivalCountdown", intent: PlaceIntent.self, provider: Provider()) { CountdownView(entry: $0) }
            .configurationDisplayName("Coming Up")
            .description("Days to the next major festival or Ekadashi.")
            .supportedFamilies([.systemSmall])
    }
}

struct LockWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "LockPanchang", intent: PlaceIntent.self, provider: Provider()) { LockView(entry: $0) }
            .configurationDisplayName("Tithi and Nakshatra")
            .description("Today's tithi and nakshatra on the lock screen.")
            .supportedFamilies([.accessoryInline, .accessoryRectangular, .accessoryCircular])
    }
}

struct LockHoraWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "LockHora", intent: PlaceIntent.self, provider: Provider()) { LockHoraView(entry: $0) }
            .configurationDisplayName("Hora")
            .description("The running Hora on the lock screen.")
            .supportedFamilies([.accessoryCircular])
    }
}

@main
struct NavGrahaWidgets: WidgetBundle {
    var body: some Widget {
        TodayWidget()
        RightNowWidget()
        FestivalListWidget()
        CountdownWidget()
        LockWidget()
        LockHoraWidget()
        PakshiWidget()
    }
}
