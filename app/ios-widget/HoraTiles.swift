// Horas Ahead (NavGraha 1.3.2, design "E2 Tiles", chosen by Arcchit on 16 Dec 2026).
// The hora running now as a coloured tile with a countdown ring, and the horas after it as cards in their planets'
// colours. Tapping a card sets a one-off alert for the moment that hora begins (tap again to cancel); the alert is an
// ordinary notification scheduled on the phone, so it needs no server. If NavGraha may not send notifications yet,
// the cards open the app, which asks once (navgraha://alerts).
import AppIntents
import SwiftUI
import UIKit
import UserNotifications
import WidgetKit

// ---------------------------------------------------------------- the seven planets: glyph, colours, both languages
enum Planet {
    static let fromHindi = ["सूर्य": "Sun", "चंद्र": "Moon", "मंगल": "Mars", "बुध": "Mercury", "गुरु": "Jupiter", "शुक्र": "Venus", "शनि": "Saturn"]
    static let toHindi = ["Sun": "सूर्य", "Moon": "चंद्र", "Mars": "मंगल", "Mercury": "बुध", "Jupiter": "गुरु", "Venus": "शुक्र", "Saturn": "शनि"]
    /// The English name, whichever language the feed is in.
    static func key(_ lord: String) -> String { fromHindi[lord] ?? lord }
    /// The astronomical symbol, forced to text style so iOS does not draw ♀ and ♂ as emoji.
    static func glyph(_ lord: String) -> String {
        let g = ["Sun": "☉", "Moon": "☽", "Mars": "♂", "Mercury": "☿", "Jupiter": "♃", "Venus": "♀", "Saturn": "♄"][key(lord)] ?? "•"
        return g + "\u{FE0E}"
    }
    static func colour(_ lord: String) -> Color {
        Color(hex: ["Sun": 0xD86A2C, "Moon": 0x5B86C2, "Mars": 0xC23B2C, "Mercury": 0x3E8F4E, "Jupiter": 0xC98E22,
                    "Venus": 0xC2427E, "Saturn": 0x4C5BB0][key(lord)] ?? 0x9A6F1E)
    }
    /// The card behind an upcoming hora: a pale wash of the planet's colour (deeper in dark mode).
    static func soft(_ lord: String, _ dark: Bool) -> Color {
        if dark { return colour(lord).opacity(0.22) }
        return Color(hex: ["Sun": 0xFBE3D2, "Moon": 0xDDE7F5, "Mars": 0xF7DAD5, "Mercury": 0xDCEEDF, "Jupiter": 0xF7E8C8,
                           "Venus": 0xF6DCE8, "Saturn": 0xDEE1F4][key(lord)] ?? 0xF2EBDD)
    }
}

extension Now {
    /// The hora running now and the ones after it, running on past sunrise into the next day of the feed.
    func horasAhead(_ count: Int) -> [Hora] {
        var all: [Hora] = []
        for i in dayIndex..<data.days.count { all += data.days[i].horas.day + data.days[i].horas.night }
        guard let i = all.firstIndex(where: { (clock.d($0.end) ?? .distantPast) > at }) else { return [] }
        return Array(all[i..<min(all.count, i + count)])
    }
}

// ---------------------------------------------------------------- alerts set from the widget
enum HoraAlerts {
    private static let key = "hora.alerts"            // the start times ("yyyy-MM-ddTHH:mm") with an alert pending
    static func all() -> Set<String> { Set(UserDefaults.standard.stringArray(forKey: key) ?? []) }
    static func save(_ s: Set<String>) { UserDefaults.standard.set(Array(s), forKey: key) }
    /// Alerts still to come (past ones dropped).
    static func pending(_ c: Clock) -> Set<String> {
        let now = Date()
        let s = all().filter { (c.d($0) ?? .distantPast) > now }
        if s.count != all().count { save(s) }
        return s
    }
    static func canNotify() async -> Bool {
        let s = await UNUserNotificationCenter.current().notificationSettings().authorizationStatus
        return s == .authorized || s == .provisional || s == .ephemeral
    }
}

struct HoraAlertIntent: AppIntent {
    static var title: LocalizedStringResource = "Hora Alert"
    static var description = IntentDescription("Be alerted when a hora begins, or cancel that alert.")
    static var isDiscoverable = false

    @Parameter(title: "Planet") var lord: String
    @Parameter(title: "Start") var start: String
    @Parameter(title: "End") var end: String
    @Parameter(title: "Time Zone") var timezone: String
    @Parameter(title: "Place") var place: String
    @Parameter(title: "Language") var language: String

    init() {}
    init(_ h: Hora, timezone: String, place: String, language: WLang) {
        self.lord = h.lord; self.start = h.start; self.end = h.end
        self.timezone = timezone; self.place = place; self.language = language.rawValue
    }

    func perform() async throws -> some IntentResult {
        let centre = UNUserNotificationCenter.current()
        let id = "hora." + String(start.prefix(16))
        var on = HoraAlerts.all()
        if on.contains(String(start.prefix(16))) {
            centre.removePendingNotificationRequests(withIdentifiers: [id])
            on.remove(String(start.prefix(16)))
        } else {
            guard await HoraAlerts.canNotify() else { return .result() }
            let c = Clock(timezone)
            guard let when = c.d(start), when.timeIntervalSinceNow > 5 else { return .result() }
            let hi = language == "hi"
            Clock.hindi = hi
            let name = hi ? (Planet.toHindi[Planet.key(lord)] ?? lord) : Planet.key(lord)
            let content = UNMutableNotificationContent()
            content.title = "\(Planet.glyph(lord)) " + (hi ? "\(name) होरा आरंभ" : "\(name) Hora begins")
            content.body = hi ? "\(c.span(start, end)) · \(place)" : "\(name) hora, \(c.span(start, end)) · \(place)"
            content.sound = .default
            content.threadIdentifier = "hora"
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: when.timeIntervalSinceNow, repeats: false)
            try? await centre.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
            on.insert(String(start.prefix(16)))
        }
        HoraAlerts.save(on)
        return .result()
    }
}

// ---------------------------------------------------------------- timeline: the usual one, plus the alert state
struct HoraProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), data: nil, place: .newDelhi) }
    func snapshot(for configuration: PlaceIntent, in context: Context) async -> Entry {
        var e = await Provider().snapshot(for: configuration, in: context)
        e.canNotify = await HoraAlerts.canNotify()
        return e
    }
    func timeline(for configuration: PlaceIntent, in context: Context) async -> Timeline<Entry> {
        let t = await Provider().timeline(for: configuration, in: context)
        let ok = await HoraAlerts.canNotify()
        return Timeline(entries: t.entries.map { var e = $0; e.canNotify = ok; return e }, policy: t.policy)
    }
}

// ---------------------------------------------------------------- glass (1.3.2, Arcchit 17 Dec 2026)
/// The widget card as glass: a deep tint, a sheen from the top left and a bright hairline edge.
struct GlassBackground: View {
    var style: BgStyle = .card
    @Environment(\.colorScheme) var scheme
    var body: some View {
        if style != .card { Color.clear } else {
            let dark = scheme == .dark
            ZStack {
                LinearGradient(colors: dark ? [Color(hex: 0x252E52), Color(hex: 0x0E1222)] : [Color(hex: 0xFFFDF6), Color(hex: 0xF3EADA)],
                               startPoint: .topLeading, endPoint: .bottomTrailing)
                LinearGradient(colors: [Color.white.opacity(dark ? 0.16 : 0.7), .clear], startPoint: .topLeading, endPoint: UnitPoint(x: 0.45, y: 0.45))
                RadialGradient(colors: [Color(hex: 0xE3BC68, dark ? 0.10 : 0.08), .clear], center: .bottomTrailing, startRadius: 0, endRadius: 220)
                ContainerRelativeShape().strokeBorder(Color.white.opacity(dark ? 0.2 : 0.85), lineWidth: 1)
            }
        }
    }
}

extension View {
    /// A glass tile: lighter at the top, with a fine bright edge.
    func glassTile(_ t: Theme, r: CGFloat = 16) -> some View {
        self.background(RoundedRectangle(cornerRadius: r).fill(LinearGradient(colors: t.dark ? [Color.white.opacity(0.15), Color.white.opacity(0.05)] : [Color.white.opacity(0.97), Color.white.opacity(0.7)], startPoint: .top, endPoint: .bottom)))
            .overlay(RoundedRectangle(cornerRadius: r).strokeBorder(Color.white.opacity(t.dark ? 0.16 : 0.9), lineWidth: 1))
    }
}

/// A planet's glyph on a softly glowing disc of its colour.
struct GlyphDisc: View {
    let lord: String
    var size: CGFloat = 34
    var dark = true
    var body: some View {
        let c = Planet.colour(lord)
        Text(Planet.glyph(lord)).font(.system(size: size * 0.5)).foregroundStyle(dark ? c.mix(.white, 0.25) : c)
            .frame(width: size, height: size)
            .background(Circle().fill(c.opacity(dark ? 0.28 : 0.18)).shadow(color: c.opacity(0.55), radius: size * 0.28))
    }
}

extension Color {
    func mix(_ o: Color, _ k: Double) -> Color {
        let a = UIColor(self).cgColor.components ?? [0, 0, 0, 1], b = UIColor(o).cgColor.components ?? [1, 1, 1, 1]
        func at(_ x: [CGFloat], _ i: Int) -> Double { Double(x.count > 2 ? x[i] : x[0]) }
        return Color(.sRGB, red: at(a, 0) * (1 - k) + at(b, 0) * k, green: at(a, 1) * (1 - k) + at(b, 1) * k, blue: at(a, 2) * (1 - k) + at(b, 2) * k)
    }
}

// ---------------------------------------------------------------- views
struct HoraTilesView: View {
    let entry: Entry
    @Environment(\.widgetFamily) var family
    @Environment(\.colorScheme) var scheme

    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if let n = entry.now, let cur = n.horasAhead(1).first {
                switch family {
                case .accessoryRectangular: lockRect(n, cur)
                case .accessoryCircular: lockCircle(n, cur)
                case .accessoryInline: lockInline(n, cur)
                case .systemLarge: large(n, cur, t)
                case .systemMedium: medium(n, cur, t)
                default: small(n, cur, t)
                }
            } else if family == .accessoryInline || family == .accessoryCircular || family == .accessoryRectangular {
                Text("NavGraha")
            } else { Waiting(t: t, lang: entry.lang).padding(14) }
        }
        .widgetURL(entry.canNotify ? nil : URL(string: "navgraha://alerts"))
        .containerBackground(for: .widget) {
            switch family {
            case .accessoryCircular: AccessoryWidgetBackground()
            case .accessoryInline, .accessoryRectangular: Color.clear
            default: GlassBackground(style: entry.style)
            }
        }
    }

    private var hi: Bool { entry.lang == .hi }
    private func w(_ en: String, _ hiText: String) -> String { hi ? hiText : en }
    /// "गुरु होरा" under the English name; nothing extra in Hindi (the name is already Hindi).
    private func hindiLine(_ lord: String) -> String? { hi ? nil : (Planet.toHindi[Planet.key(lord)].map { $0 + " होरा" }) }
    private func alerts(_ n: Now) -> Set<String> { HoraAlerts.pending(n.clock) }

    // the hora now: a tile in the planet's colour, with a ring that empties as the hora runs
    @ViewBuilder
    func hero(_ n: Now, _ h: Hora, big: Bool = false, compact: Bool = false) -> some View {
        let col = Planet.colour(h.lord)
        ZStack(alignment: .topLeading) {
            RoundedRectangle(cornerRadius: big ? 20 : 17)
                .fill(LinearGradient(colors: [col.mix(.white, 0.08), col.mix(.black, 0.22)], startPoint: .topLeading, endPoint: .bottomTrailing))
            RoundedRectangle(cornerRadius: big ? 20 : 17)
                .fill(LinearGradient(colors: [Color.white.opacity(0.28), .clear], startPoint: .topLeading, endPoint: UnitPoint(x: 0.5, y: 0.45)))
            RoundedRectangle(cornerRadius: big ? 20 : 17).strokeBorder(Color.white.opacity(0.25), lineWidth: 1)
            VStack(alignment: .leading, spacing: 0) {
                Text(big ? w("HORA NOW · ", "अभी की होरा · ") + n.clock.hm(entry.date).uppercased() : w("NOW", "अभी"))
                    .font(serif(9.5, .semibold)).tracking(1.1).foregroundStyle(.white.opacity(0.85)).lineLimit(1)
                if compact {
                    HStack(alignment: .firstTextBaseline, spacing: 5) {
                        Text(Planet.glyph(h.lord)).font(.system(size: 24))
                        Text(h.lord).font(serif(19, .bold)).lineLimit(1).minimumScaleFactor(0.7)
                    }.padding(.top, 2)
                    Text(until(n.clock, h.end, n.lang)).font(serif(11.5)).opacity(0.9).lineLimit(1)
                } else if big {
                    HStack(alignment: .center, spacing: 10) {
                        Text(Planet.glyph(h.lord)).font(.system(size: 50))
                        VStack(alignment: .leading, spacing: 0) {
                            Text(hi ? h.lord + " होरा" : h.lord + " Hora").font(serif(26, .bold)).lineLimit(1).minimumScaleFactor(0.7)
                            if let l = hindiLine(h.lord) { Text(l).font(.system(size: 15)).opacity(0.88) }
                        }
                    }.padding(.top, 6)
                    Spacer(minLength: 4)
                    Text(n.clock.span(h.start, h.end)).font(serif(13)).opacity(0.92)
                } else {
                    Text(Planet.glyph(h.lord)).font(.system(size: 42)).padding(.top, 2)
                    Spacer(minLength: 2)
                    Text(h.lord).font(serif(24, .bold)).lineLimit(1).minimumScaleFactor(0.7)
                    if let l = hindiLine(h.lord) { Text(l).font(.system(size: 12.5)).opacity(0.88) }
                    Text(until(n.clock, h.end, n.lang)).font(serif(11.5)).opacity(0.9).lineLimit(1).padding(.top, 4)
                }
            }.foregroundStyle(.white).padding(.horizontal, big ? 15 : 11).padding(.vertical, big ? 13 : 10)
            ring(n, h, size: big ? 54 : compact ? 34 : 38)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topTrailing).padding(big ? 12 : 9)
        }
    }

    @ViewBuilder
    func ring(_ n: Now, _ h: Hora, size: CGFloat) -> some View {
        if let a = n.clock.d(h.start), let b = n.clock.d(h.end), b > a {
            ZStack {
                ProgressView(timerInterval: a...b, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
                    .progressViewStyle(.circular).tint(.white)
                Text(timerInterval: entry.date...max(entry.date, b), countsDown: true, showsHours: false)
                    .font(serif(size > 45 ? 12 : 9.5, .bold)).monospacedDigit().multilineTextAlignment(.center)
                    .foregroundStyle(.white).frame(width: size - 8).minimumScaleFactor(0.6).lineLimit(1)
            }.frame(width: size, height: size)
        }
    }

    // an upcoming hora: tap to be alerted when it begins (or, without permission, open the app to allow alerts)
    @ViewBuilder
    func card<V: View>(_ n: Now, _ h: Hora, _ t: Theme, @ViewBuilder _ content: () -> V) -> some View {
        let on = alerts(n).contains(String(h.start.prefix(16)))
        let col = Planet.colour(h.lord)
        let face = content()
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .glassTile(t)
            .overlay(alignment: .bottom) { Rectangle().fill(col).frame(height: 3) }
            .clipShape(RoundedRectangle(cornerRadius: 16))
            .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(on ? col : .clear, lineWidth: 2))
            .overlay(alignment: .topTrailing) {
                if on { Image(systemName: "bell.fill").font(.system(size: 9.5)).foregroundStyle(col).padding(6) }
            }
        if entry.canNotify {
            Button(intent: HoraAlertIntent(h, timezone: n.data.timezone, place: entry.place.short, language: entry.lang)) { face }
                .buttonStyle(.plain)
        } else {
            Link(destination: URL(string: "navgraha://alerts")!) { face }
        }
    }

    func cardBody(_ n: Now, _ h: Hora, _ t: Theme, glyph: CGFloat = 18, name: CGFloat = 12.5, hindi: Bool = false) -> some View {
        VStack(spacing: 2) {
            GlyphDisc(lord: h.lord, size: glyph * 1.9, dark: t.dark).padding(.bottom, 2)
            Text(h.lord).font(serif(name, .bold)).foregroundStyle(t.text).lineLimit(1).minimumScaleFactor(0.7)
            if hindi, !self.hi, let x = Planet.toHindi[Planet.key(h.lord)] { Text(x).font(.system(size: 10.5)).foregroundStyle(t.muted) }
            Text(n.clock.dayTag(h.start) + n.clock.hm(h.start)).font(serif(10.5)).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.7)
        }.padding(.horizontal, 2)
    }

    /// "tap to set an alert", or the first alert already set: "Venus alert at 2:35 am"
    func hint(_ n: Now, _ list: [Hora], _ t: Theme) -> Text {
        if !entry.canNotify { return Text(w("tap to allow alerts", "अलर्ट चालू करने हेतु टैप करें")).font(serif(10.5)).foregroundStyle(t.muted) }
        let set = alerts(n)
        if let h = list.first(where: { set.contains(String($0.start.prefix(16))) }) {
            return Text(hi ? "\(h.lord) अलर्ट \(n.clock.hm(h.start))" : "\(h.lord) alert at \(n.clock.hm(h.start))")
                .font(serif(10.5, .bold)).foregroundStyle(Planet.colour(h.lord))
        }
        return Text(w("tap to set an alert", "अलर्ट हेतु टैप करें")).font(serif(10.5)).foregroundStyle(t.muted)
    }

    func header(_ n: Now, _ list: [Hora], _ t: Theme) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Text(L("Coming up", n.lang).uppercased()).font(serif(9.5, .semibold)).tracking(1).foregroundStyle(t.label).lineLimit(1)
            Spacer(minLength: 4)
            hint(n, list, t).lineLimit(1).minimumScaleFactor(0.75)
        }.padding(.horizontal, 3)
    }

    // ------------------------------------------------ home screen sizes
    func small(_ n: Now, _ cur: Hora, _ t: Theme) -> some View {
        let next = Array(n.horasAhead(3).dropFirst())
        return VStack(spacing: 6) {
            hero(n, cur, compact: true)
            HStack(spacing: 5) {
                ForEach(next, id: \.start) { h in
                    card(n, h, t) {
                        HStack(spacing: 5) {
                            GlyphDisc(lord: h.lord, size: 28, dark: t.dark)
                            VStack(alignment: .leading, spacing: 0) {
                                Text(h.lord).font(serif(12, .semibold)).foregroundStyle(t.text).lineLimit(1).minimumScaleFactor(0.7)
                                Text(n.clock.hm(h.start)).font(serif(10)).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.7)
                            }
                        }.padding(.horizontal, 6)
                    }
                }
            }.frame(height: 52)
        }.padding(8)
    }

    func medium(_ n: Now, _ cur: Hora, _ t: Theme) -> some View {
        let next = Array(n.horasAhead(5).dropFirst())
        return HStack(spacing: 8) {
            hero(n, cur).frame(width: 128)
            VStack(spacing: 6) {
                header(n, next, t).padding(.top, 3)
                HStack(spacing: 5) {
                    ForEach(next, id: \.start) { h in card(n, h, t) { cardBody(n, h, t, glyph: 19, name: 14, hindi: true) } }
                }
            }
        }.padding(10)
    }

    func large(_ n: Now, _ cur: Hora, _ t: Theme) -> some View {
        let next = Array(n.horasAhead(7).dropFirst())
        let cols = [GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6)]
        return VStack(spacing: 8) {
            hero(n, cur, big: true).frame(height: 150)
            header(n, next, t)
            LazyVGrid(columns: cols, spacing: 6) {
                ForEach(next, id: \.start) { h in card(n, h, t) { cardBody(n, h, t, glyph: 20, name: 13.5, hindi: true) }.frame(height: 86) }
            }
            Spacer(minLength: 0)
        }.padding(10)
    }

    // ------------------------------------------------ lock screen (drawn in the system's tint)
    func lockRect(_ n: Now, _ cur: Hora) -> some View {
        let next = Array(n.horasAhead(4).dropFirst())
        return HStack(spacing: 4) {
            VStack(spacing: 0) {
                Text(Planet.glyph(cur.lord)).font(.system(size: 20))
                if let b = n.clock.d(cur.end) {
                    Text(timerInterval: entry.date...max(entry.date, b), countsDown: true, showsHours: false)
                        .font(.system(size: 11, weight: .semibold)).monospacedDigit().multilineTextAlignment(.center).lineLimit(1).minimumScaleFactor(0.6)
                }
            }.frame(width: 52).frame(maxHeight: .infinity)
                .background(RoundedRectangle(cornerRadius: 11).fill(.white.opacity(0.28)))
            ForEach(next, id: \.start) { h in
                VStack(spacing: 1) {
                    Text(Planet.glyph(h.lord)).font(.system(size: 14))
                    Text(n.clock.hm(h.start).replacingOccurrences(of: " am", with: "a").replacingOccurrences(of: " pm", with: "p"))
                        .font(.system(size: 10)).lineLimit(1).minimumScaleFactor(0.6)
                }.frame(maxWidth: .infinity, maxHeight: .infinity)
                    .background(RoundedRectangle(cornerRadius: 9).fill(.white.opacity(0.12)))
            }
        }
    }

    func lockCircle(_ n: Now, _ cur: Hora) -> some View {
        Group {
            if let a = n.clock.d(cur.start), let b = n.clock.d(cur.end), b > a {
                ProgressView(timerInterval: a...b, countsDown: true) { EmptyView() } currentValueLabel: {
                    Text(Planet.glyph(cur.lord)).font(.system(size: 20))
                }.progressViewStyle(.circular)
            } else { Text(Planet.glyph(cur.lord)).font(.system(size: 22)) }
        }
    }

    func lockInline(_ n: Now, _ cur: Hora) -> some View {
        let nx = n.horasAhead(2).dropFirst().first
        return Text("\(Planet.glyph(cur.lord)) \(cur.lord)" + (nx.map { " · \(Planet.glyph($0.lord)) \($0.lord) \(n.clock.hm($0.start))" } ?? ""))
    }
}

struct HoraTilesWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "HorasAhead", intent: PlaceIntent.self, provider: HoraProvider()) { HoraTilesView(entry: $0) }
            .configurationDisplayName("Horas Ahead")
            .description("The hora now and the ones after it. Tap a hora to be alerted when it begins.")
            .supportedFamilies([.systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])   // small and large removed (Arcchit, 22 Dec 2026)
            .contentMarginsDisabled()
    }
}
