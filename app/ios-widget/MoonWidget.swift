// Moon, Tithi and Nakshatra (NavGraha 1.3.2; mock of 16 Dec 2026, Arcchit: "course group wording", third button
// "Purnima / Amavasya"). The Moon drawn as it is lit, the tithi with its group and time left, and the nakshatra with
// its lord, deity and the course group's lines (Lecture 2 of "Panchanga: The Five Limbs of Time", sent by the feed).
// Buttons step between today, tomorrow and the next Purnima or Amavasya; after 20 minutes the widget returns to today.
import AppIntents
import SwiftUI
import WidgetKit

// ---------------------------------------------------------------- which page the buttons chose
enum MoonPage {
    private static let key = "moon.page", atKey = "moon.pageAt"
    static let hold: TimeInterval = 20 * 60
    static func get() -> (Int, Date) {
        (UserDefaults.standard.integer(forKey: key), Date(timeIntervalSince1970: UserDefaults.standard.double(forKey: atKey)))
    }
    static func set(_ p: Int) {
        UserDefaults.standard.set(p, forKey: key)
        UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: atKey)
    }
}

struct MoonPageIntent: AppIntent {
    static var title: LocalizedStringResource = "Moon Widget Page"
    static var isDiscoverable = false
    @Parameter(title: "Page") var page: Int
    init() {}
    init(_ p: Int) { page = p }
    func perform() async throws -> some IntentResult {
        MoonPage.set(max(0, min(2, page)))
        return .result()
    }
}

struct MoonProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), data: nil, place: .newDelhi) }
    func snapshot(for configuration: PlaceIntent, in context: Context) async -> Entry {
        await Provider().snapshot(for: configuration, in: context)
    }
    func timeline(for configuration: PlaceIntent, in context: Context) async -> Timeline<Entry> {
        let t = await Provider().timeline(for: configuration, in: context)
        let (p, at) = MoonPage.get()
        let back = at.addingTimeInterval(MoonPage.hold)
        var entries = t.entries.map { e -> Entry in var x = e; x.page = e.date < back ? p : 0; return x }
        // the moment the widget goes back to today
        if p != 0, back > Date(), let first = t.entries.first {
            var x = first; x.page = 0
            entries.append(Entry(date: back, data: x.data, place: x.place, style: x.style, lang: x.lang))
            entries.sort { $0.date < $1.date }
        }
        return Timeline(entries: entries, policy: t.policy)
    }
}

// ---------------------------------------------------------------- what one page shows
struct MoonFacts {
    let label: String              // "Today", "Tomorrow", "Purnima · Wed 23 Dec"
    let tithi: Span
    let paksha: String             // "Shukla" / "Krishna" (or Hindi)
    let index: Int                 // 0 = Shukla Pratipada … 14 = Purnima … 29 = Amavasya
    let elongation: Double         // degrees, Moon from Sun
    let progress: Double?          // share of the tithi gone (today only)
    let nakshatra: Span?

    var lit: Int { Int(((1 - cos(elongation * .pi / 180)) / 2 * 100).rounded()) }
    var shortName: String { tithi.name.components(separatedBy: " ").last ?? tithi.name }
}

extension Now {
    /// 0-based tithi index from its name (Shukla Pratipada 0 … Purnima 14, Krishna Pratipada 15 … Amavasya 29).
    static func tithiIndex(_ name: String) -> Int {
        let hi = ["प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पंचमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी"]
        let en = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami",
                  "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"]
        if name.contains("Purnima") || name.contains("पूर्णिमा") { return 14 }
        if name.contains("Amavasya") || name.contains("अमावस्या") { return 29 }
        let k = name.hasPrefix("Krishna") || name.hasPrefix("कृष्ण")
        let n = (en.firstIndex { name.hasSuffix($0) } ?? hi.firstIndex { name.hasSuffix($0) } ?? 0)
        return (k ? 15 : 0) + n
    }

    func moonFacts(_ page: Int) -> MoonFacts? {
        let hi = lang == .hi
        if page == 2, let l = data.lunar?.first, !l.tithi.isEmpty {
            let t = l.tithi[min(l.focus ?? 0, l.tithi.count - 1)]
            let full = l.kind == "Purnima"
            let name = hi ? (full ? "पूर्णिमा" : "अमावस्या") : l.kind
            return MoonFacts(label: name + " · " + when(l.date), tithi: t, paksha: hi ? (full ? "शुक्ल" : "कृष्ण") : (full ? "Shukla" : "Krishna"),
                             index: full ? 14 : 29, elongation: full ? 180 : 0, progress: nil, nakshatra: l.nakshatra.first)
        }
        var at = self.at
        if page == 1, let nd = nextDay, let s = clock.d(nd.sunrise) { at = s.addingTimeInterval(60) }
        let n = page == 1 ? Now(data, at, lang) : self
        guard let t = n.tithi else { return nil }
        let i = Now.tithiIndex(t.name)
        var f = 0.5
        if let a = clock.d(t.start), let b = clock.d(t.end), b > a { f = min(1, max(0, at.timeIntervalSince(a) / b.timeIntervalSince(a))) }
        let k = i >= 15
        return MoonFacts(label: page == 1 ? L("Tomorrow", lang) : L("Today", lang), tithi: t,
                         paksha: hi ? (k ? "कृष्ण" : "शुक्ल") : (k ? "Krishna" : "Shukla"), index: i,
                         elongation: (Double(i) + f) * 12, progress: page == 0 ? f : nil, nakshatra: n.nakshatra)
    }
    /// The next Purnima (Shukla) or Amavasya (Krishna): "Purnima, Wed 23 Dec"
    func pakshaEnd(_ krishna: Bool) -> String? {
        guard let l = data.lunar?.first(where: { $0.kind == (krishna ? "Amavasya" : "Purnima") }) else { return nil }
        let f = DateFormatter(); f.locale = locale; f.timeZone = clock.tz; f.dateFormat = "EEE d MMM"
        let name = lang == .hi ? (krishna ? "अमावस्या" : "पूर्णिमा") : l.kind
        return clock.d(l.date + "T12:00").map { name + ", " + f.string(from: $0) }
    }
}

// ---------------------------------------------------------------- the Moon, lit as it is
/// The lit part of the disc: the bright limb on one side and the terminator (an ellipse) on the other.
struct LitShape: Shape {
    let elongation: Double          // 0 new, 180 full, 360 new again; waxing is lit on the right
    func path(in rect: CGRect) -> Path {
        let r = min(rect.width, rect.height) / 2, c = CGPoint(x: rect.midX, y: rect.midY)
        var e = elongation.truncatingRemainder(dividingBy: 360); if e < 0 { e += 360 }
        let waxing = e <= 180, k = CGFloat(cos(e * .pi / 180)), side: CGFloat = waxing ? 1 : -1
        var p = Path()
        let steps = 48
        for i in 0...steps {                                   // the bright limb, top to bottom
            let t = -CGFloat.pi / 2 + CGFloat.pi * CGFloat(i) / CGFloat(steps)
            let pt = CGPoint(x: c.x + side * r * cos(t), y: c.y + r * sin(t))
            if i == 0 { p.move(to: pt) } else { p.addLine(to: pt) }
        }
        for i in stride(from: steps, through: 0, by: -1) {     // the terminator, bottom to top
            let t = -CGFloat.pi / 2 + CGFloat.pi * CGFloat(i) / CGFloat(steps)
            p.addLine(to: CGPoint(x: c.x + side * r * k * cos(t), y: c.y + r * sin(t)))
        }
        p.closeSubpath()
        return p
    }
}

struct MoonDisc: View {
    let elongation: Double
    var dark: Bool = false
    var plain: Bool = false         // lock screen: no colours, the system tints it

    var body: some View {
        ZStack {
            Circle().fill(plain ? Color.white.opacity(0.18) : (dark ? Color(hex: 0x2A3557) : Color(hex: 0xD9D2C3)))
            if plain {
                LitShape(elongation: elongation).fill(Color.white)
            } else {
                LitShape(elongation: elongation)
                    .fill(LinearGradient(colors: [Color(hex: 0xFFF6DC), Color(hex: 0xE8C987)], startPoint: .topLeading, endPoint: .bottomTrailing))
                GeometryReader { g in
                    let r = min(g.size.width, g.size.height) / 2
                    ZStack {                                   // a few soft maria
                        Circle().fill(Color(hex: 0xC9A964, 0.35)).frame(width: r * 0.34, height: r * 0.34).offset(x: r * 0.28, y: -r * 0.22)
                        Circle().fill(Color(hex: 0xC9A964, 0.28)).frame(width: r * 0.22, height: r * 0.22).offset(x: r * 0.42, y: r * 0.25)
                        Circle().fill(Color(hex: 0xC9A964, 0.25)).frame(width: r * 0.18, height: r * 0.18).offset(x: -r * 0.3, y: r * 0.32)
                        Circle().fill(Color(hex: 0xC9A964, 0.22)).frame(width: r * 0.26, height: r * 0.26).offset(x: -r * 0.36, y: -r * 0.3)
                    }.frame(width: g.size.width, height: g.size.height)
                }.mask(LitShape(elongation: elongation))
                Circle().strokeBorder(dark ? Color.white.opacity(0.14) : Color(hex: 0xB9A983, 0.5), lineWidth: 1)
            }
        }.aspectRatio(1, contentMode: .fit)
            .shadow(color: plain ? .clear : Color(hex: 0xFFECBE, dark ? 0.45 : 0.3), radius: 14)   // moonlight (glass look)
    }
}

// ---------------------------------------------------------------- views
struct MoonView: View {
    let entry: Entry
    @Environment(\.widgetFamily) var family
    @Environment(\.colorScheme) var scheme

    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if let n = entry.now, let m = n.moonFacts(family == .systemSmall || family.isAccessory ? 0 : entry.page) {
                switch family {
                case .accessoryCircular: MoonDisc(elongation: m.elongation, plain: true).padding(6)
                case .accessoryRectangular: lockRect(n, m)
                case .systemLarge: large(n, m, t)
                case .systemMedium: medium(n, m, t)
                default: small(n, m, t)
                }
            } else if family.isAccessory { Text("NavGraha") } else { Waiting(t: t, lang: entry.lang) }
        }.containerBackground(for: .widget) {
            switch family {
            case .accessoryCircular: AccessoryWidgetBackground()
            case .accessoryInline, .accessoryRectangular: Color.clear
            default: GlassBackground(style: entry.style)
            }
        }
    }

    private var hi: Bool { entry.lang == .hi }
    private func w(_ en: String, _ h: String) -> String { hi ? h : en }

    func chip(_ s: String?, _ t: Theme, warn: Bool = false) -> some View {
        Text((s ?? "").uppercased()).font(serif(8.5, .semibold)).tracking(0.9)
            .foregroundStyle(warn ? t.bad : t.label).lineLimit(1)
            .padding(.horizontal, 6).padding(.vertical, 2)
            .background(Capsule().fill(warn ? t.bad.opacity(0.13) : t.pill))
    }
    func isHarsh(_ g: String?) -> Bool { ["Fierce", "Sharp", "उग्र", "तीक्ष्ण"].contains(g ?? "") }

    func small(_ n: Now, _ m: MoonFacts, _ t: Theme) -> some View {
        // spacing fix (22 Dec 2026): a bigger Moon, when the Tithi and Nakshatra end, the festival strip right below
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 0) {
                    Eyebrow(text: w("Tithi", "तिथि"), t: t)
                    Text(m.shortName).font(serif(17, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.7).padding(.top, 2)
                    Text("\(m.paksha) · \(m.lit)% " + w("lit", "प्रकाशित")).font(serif(10)).foregroundStyle(t.muted).lineLimit(1)
                    Text(until(n.clock, m.tithi.end, n.lang)).font(serif(10)).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.8)
                }
                Spacer(minLength: 4)
                MoonDisc(elongation: m.elongation, dark: t.dark).frame(width: 56, height: 56)
            }
            Rectangle().fill(t.rule).frame(height: 1).padding(.vertical, 4)
            VStack(alignment: .leading, spacing: 1) {
                Text(w("NAKSHATRA", "नक्षत्र")).font(serif(9, .semibold)).tracking(0.9).foregroundStyle(t.label)
                Text(m.nakshatra?.name ?? "").font(serif(18, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.7)
                Text(((m.nakshatra?.lord).map { w("Lord ", "स्वामी ") + $0 + " · " } ?? "") + until(n.clock, m.nakshatra?.end, n.lang))
                    .font(serif(10)).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.75)
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            festivalStrip(n, t).padding(.top, 4)
        }.padding(12)
    }

    /// The next festival or vrat, today's first (merged from the Festivals widget, Arcchit 22 Dec 2026).
    @ViewBuilder func festivalStrip(_ n: Now, _ t: Theme) -> some View {
        if let u = n.upcoming.first, !u.festivals.isEmpty {
            let f = u.festivals.first { $0.major ?? false } ?? u.festivals[0]
            let more = u.festivals.count - 1
            HStack(spacing: 6) {
                Text("✦").font(.system(size: 11)).foregroundStyle(t.gold)
                VStack(alignment: .leading, spacing: 0) {
                    Text(n.when(u.date).uppercased()).font(.system(size: 8.5, weight: .semibold)).tracking(0.5).foregroundStyle(t.muted).lineLimit(1)
                    Text(f.name + (more > 0 ? w(" +\(more) more", " +\(more) और") : "")).font(serif(12, .bold)).foregroundStyle(t.title)
                        .lineLimit(1).minimumScaleFactor(0.8)
                }
                Spacer(minLength: 0)
            }.glassPane(t, h: 8, v: 3, r: 11)
        }
    }

    func stepper(_ n: Now) -> some View {
        HStack(spacing: 5) {
            ForEach([-1, 1], id: \.self) { d in
                Button(intent: MoonPageIntent((entry.page + d + 3) % 3)) {
                    Image(systemName: d < 0 ? "chevron.left" : "chevron.right").font(.system(size: 10, weight: .semibold))
                        .frame(width: 24, height: 24).background(Circle().fill(Theme(scheme, entry.style).pill))
                        .foregroundStyle(Theme(scheme, entry.style).label)
                }.buttonStyle(.plain)
            }
        }
    }

    func tithiBlock(_ n: Now, _ m: MoonFacts, _ t: Theme, big: Bool) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(w("TITHI · \(m.paksha.uppercased()) PAKSHA", "तिथि · \(m.paksha) पक्ष")).font(serif(9, .semibold)).tracking(0.9).foregroundStyle(t.label).lineLimit(1)
            HStack(spacing: 6) {
                Text(m.shortName).font(serif(big ? 25 : 21, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.7)
                if let g = m.tithi.group { chip(g, t) }
            }
            Text(until(n.clock, m.tithi.end, n.lang)).font(serif(11.5)).foregroundStyle(t.muted).lineLimit(1)
        }
    }

    func medium(_ n: Now, _ m: MoonFacts, _ t: Theme) -> some View {
        HStack(spacing: 14) {
            VStack(spacing: 6) {
                MoonDisc(elongation: m.elongation, dark: t.dark).frame(width: 112, height: 112)
                Text("\(m.lit)% " + w("lit", "प्रकाशित")).font(serif(11)).foregroundStyle(t.muted)
            }
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .top) {
                    tithiBlock(n, m, t, big: false)
                    Spacer(minLength: 2)
                    stepper(n)
                }
                if let p = m.progress {
                    ProgressView(value: p).progressViewStyle(.linear).tint(t.gold).padding(.top, 5)
                } else {
                    Text(m.label).font(serif(11, .semibold)).foregroundStyle(t.label).padding(.top, 3)
                }
                noteView(m, t, lines: 2).padding(.top, 6)
                Spacer(minLength: 4)
                Text(w("NAKSHATRA", "नक्षत्र")).font(serif(9, .semibold)).tracking(0.9).foregroundStyle(t.label)
                Text(m.nakshatra?.name ?? "").font(serif(21, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.6)
                Text(((m.nakshatra?.lord).map { w("Lord ", "स्वामी ") + $0 + " · " } ?? "") + until(n.clock, m.nakshatra?.end, n.lang))
                    .font(serif(11)).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.8)
            }
        }.padding(14)
    }

    func large(_ n: Now, _ m: MoonFacts, _ t: Theme) -> some View {
        let k = m.index >= 15, pos = m.index % 15
        let nk = m.nakshatra
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 14) {
                MoonDisc(elongation: m.elongation, dark: t.dark).frame(width: 104, height: 104)
                VStack(alignment: .leading, spacing: 3) {
                    tithiBlock(n, m, t, big: true)
                    Text("\(m.lit)% " + w("lit", "प्रकाशित") + (m.progress == nil ? " · " + m.label : ""))
                        .font(serif(11.5).italic()).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.8)
                }
            }
            // where the paksha stands: 15 dots from Pratipada to Purnima (or Amavasya)
            HStack(spacing: 5) {
                ForEach(0..<15, id: \.self) { i in
                    Circle().fill(i < pos ? t.gold : (i == pos ? t.title : t.track))
                        .frame(width: i == pos ? 11 : 7, height: i == pos ? 11 : 7)
                }
            }.padding(.top, 12)
            HStack {
                Text(w("Pratipada", "प्रतिपदा")).font(serif(10)).foregroundStyle(t.muted)
                Spacer()
                Text(n.pakshaEnd(k) ?? "").font(serif(10)).foregroundStyle(t.muted)
            }.padding(.top, 3)
            Rectangle().fill(t.rule).frame(height: 1).padding(.vertical, 9)
            HStack(alignment: .top, spacing: 10) {
                Text("✦").font(.system(size: 18)).foregroundStyle(t.gold)
                    .frame(width: 40, height: 40).background(Circle().strokeBorder(t.gold.opacity(0.6), lineWidth: 1))
                VStack(alignment: .leading, spacing: 1) {
                    Text(w("NAKSHATRA OF THE DAY", "दिन का नक्षत्र")).font(serif(9, .semibold)).tracking(0.9).foregroundStyle(t.label)
                    Text(nk?.name ?? "").font(serif(25, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.6)
                    Text([nk?.lord.map { w("Lord ", "स्वामी ") + $0 }, nk?.deity.map { w("Deity ", "देवता ") + $0 }, until(n.clock, nk?.end, n.lang)]
                            .compactMap { $0 }.joined(separator: " · "))
                        .font(serif(11)).foregroundStyle(t.muted).lineLimit(2).minimumScaleFactor(0.8)
                }
            }
            noteView(m, t, lines: 3).padding(.top, 8)
            Spacer(minLength: 6)
            HStack(spacing: 6) {
                pageButton(0, L("Today", n.lang), t)
                pageButton(1, L("Tomorrow", n.lang), t)
                pageButton(2, n.data.lunar?.first.map { hi ? ($0.kind == "Purnima" ? "पूर्णिमा" : "अमावस्या") : $0.kind } ?? w("Purnima", "पूर्णिमा"), t)
            }
        }.padding(15)
    }

    /// The nakshatra's course line on a glass pill: "FIERCE  Good for …; keep … for another day."
    @ViewBuilder
    func noteView(_ m: MoonFacts, _ t: Theme, lines: Int) -> some View {
        if let nk = m.nakshatra, let g = nk.group, let good = nk.good, let avoid = nk.avoid {
            (Text(g.uppercased()).font(serif(8.5, .semibold)).foregroundStyle(isHarsh(g) ? t.bad : t.label)
                + Text("  " + (hi ? "\(good) के लिए शुभ; \(avoid) किसी और दिन के लिए रखें।" : "Good for \(good); keep \(avoid) for another day."))
                    .font(serif(11.5)).foregroundStyle(t.text))
                .lineLimit(lines).minimumScaleFactor(0.8).fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 9).padding(.vertical, 6).glassTile(t, r: 12)
        }
    }

    func pageButton(_ p: Int, _ label: String, _ t: Theme) -> some View {
        let on = entry.page == p
        return Button(intent: MoonPageIntent(p)) {
            Text(label).font(serif(12.5, .semibold)).lineLimit(1).minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity).padding(.vertical, 7)
                .foregroundStyle(on ? (t.dark ? Color(hex: 0x1F2944) : .white) : t.text)
                .background(Capsule().fill(on ? AnyShapeStyle(t.dark ? t.gold : t.title)
                    : AnyShapeStyle(LinearGradient(colors: t.dark ? [Color.white.opacity(0.14), Color.white.opacity(0.05)] : [Color.white.opacity(0.95), Color.white.opacity(0.7)], startPoint: .top, endPoint: .bottom))))
                .overlay(Capsule().strokeBorder(on ? .clear : Color.white.opacity(t.dark ? 0.18 : 0.9), lineWidth: 1))
        }.buttonStyle(.plain)
    }

    func lockRect(_ n: Now, _ m: MoonFacts) -> some View {
        HStack(spacing: 8) {
            MoonDisc(elongation: m.elongation, plain: true).frame(width: 38, height: 38)
            VStack(alignment: .leading, spacing: 0) {
                Text("\(m.paksha) \(m.shortName)").font(.system(size: 15, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7)
                Text(m.nakshatra?.name ?? "").font(.system(size: 13)).lineLimit(1).minimumScaleFactor(0.7)
                Text("\(m.lit)% " + w("lit", "प्रकाशित")).font(.system(size: 11)).opacity(0.8)
            }
            Spacer(minLength: 0)
        }
    }
}

extension WidgetFamily {
    var isAccessory: Bool { self == .accessoryCircular || self == .accessoryRectangular || self == .accessoryInline }
}

struct MoonWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "MoonTithiNakshatra", intent: PlaceIntent.self, provider: MoonProvider()) { MoonView(entry: $0) }
            .configurationDisplayName("Moon, Tithi and Nakshatra")
            .description("The Moon as it is lit, the tithi and the nakshatra, with what the nakshatra favours. Step to tomorrow or the next Purnima or Amavasya.")
            // no inline line above the clock: "Tithi and Nakshatra" already shows it (Arcchit, 17 Dec 2026)
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])   // large removed (Arcchit, 22 Dec 2026)
    }
}
