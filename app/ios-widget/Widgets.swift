// NavGraha widgets: the views and the widget list. Glass cards (7 Dec 2026): cream in light mode, navy and brass in dark mode.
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
    var title: Color { dark ? Color(hex: 0xFFF8EC) : Color(hex: 0x2E3A56) }
    var label: Color { dark ? Color(hex: 0xEDC26C) : Color(hex: 0x7A5A20) }
    var muted: Color { dark ? Color(hex: 0xC5CBD8) : Color(hex: 0x5B544A) }
    var text: Color { dark ? Color(hex: 0xF7F2E9) : Color(hex: 0x2F2B26) }
    var rule: Color { dark ? Color.white.opacity(0.12) : Color(hex: 0xEAE2D0) }
    var good: Color { dark ? Color(hex: 0x9BE3B4) : Color(hex: 0x2E6B47) }
    var bad: Color { dark ? Color(hex: 0xFFB09F) : Color(hex: 0x9A3A2C) }
    var pill: Color { dark ? Color(hex: 0xEDC26C, 0.18) : Color(hex: 0xA97C2F, 0.12) }
    // glass panes (7 Dec 2026)
    var pane: Color { dark ? Color.white.opacity(0.07) : Color.white.opacity(0.55) }
    var paneEdge: Color { dark ? Color.white.opacity(0.10) : Color(hex: 0xA08246, 0.16) }
    var track: Color { dark ? Color.white.opacity(0.16) : Color(hex: 0x2F2B26, 0.10) }
    var gold: Color { dark ? Color(hex: 0xEDC26C) : Color(hex: 0x9A6F1E) }
    func quality(_ q: String?) -> Color { q == "good" ? good : q == "bad" ? bad : title }
}

/// EB Garamond, the app's typeface (bundled with the widgets, Arcchit 22 Dec 2026). Bold uses the SemiBold cut, as the app's headings do.
func serif(_ size: CGFloat, _ w: Font.Weight = .regular) -> Font {
    let name: String
    switch w {
    case .medium: name = "EBGaramond-Medium"
    case .semibold, .bold: name = "EBGaramond-SemiBold"
    case .heavy, .black: name = "EBGaramond-Bold"
    default: name = "EBGaramond-Regular"
    }
    return .custom(name, size: size)
}

struct CardBackground: View {
    var style: BgStyle = .card
    @Environment(\.colorScheme) var scheme
    var body: some View {
        if style != .card {
            Color.clear
        } else {
            // glass card (7 Dec 2026; dark mode deepened, "A · Deep navy", 9 Dec 2026): a tinted panel, a soft shine from the top left and a fine light edge
            let dark = scheme == .dark
            ZStack {
                // glass for every widget (Arcchit, 22 Dec 2026): a more see-through tint, a brighter sheen and edge
                LinearGradient(colors: dark ? [Color(hex: 0x1F2944, 0.80), Color(hex: 0x0B0F1D, 0.72)] : [Color(hex: 0xFFFEF9, 0.78), Color(hex: 0xF6EEDE, 0.66)],
                               startPoint: .topLeading, endPoint: .bottomTrailing)
                LinearGradient(colors: [Color.white.opacity(dark ? 0.10 : 0.75), .clear], startPoint: .topLeading, endPoint: .center)
                ContainerRelativeShape().strokeBorder(Color.white.opacity(dark ? 0.16 : 0.95), lineWidth: 1)
            }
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

extension View {
    /// A frosted inner card, as on the glass widgets.
    func glassPane(_ t: Theme, h: CGFloat = 9, v: CGFloat = 7, r: CGFloat = 14) -> some View {
        self.padding(.horizontal, h).padding(.vertical, v)
            .background(RoundedRectangle(cornerRadius: r).fill(t.pane))
            .overlay(RoundedRectangle(cornerRadius: r).strokeBorder(t.paneEdge, lineWidth: 1))
    }
}

func until(_ c: Clock, _ s: String?, _ lang: WLang = .en) -> String { lang == .hi ? c.dayTag(s) + c.hm(s) + " तक" : "to " + c.dayTag(s) + c.hm(s) }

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
            Text(n.tithi?.name.components(separatedBy: " ").first ?? "").font(serif(12)).foregroundStyle(t.muted).padding(.top, 4)
            Text(n.tithiShort).font(serif(21, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.7)
            (Text("\(n.nakshatra?.name ?? "") ").font(serif(13)).foregroundStyle(t.text)
                + Text(until(n.clock, n.nakshatra?.end, n.lang)).font(serif(12)).foregroundStyle(t.muted)).lineLimit(1).minimumScaleFactor(0.8)
            // spacing fix (22 Dec 2026): Yoga and Karana as two tiles that fill the middle, sunrise and sunset in a pane below
            HStack(spacing: 6) {
                limbTile(L("Yoga", n.lang), n.yoga?.name ?? "–", t)
                limbTile(L("Karana", n.lang), n.karana?.name ?? "–", t)
            }.frame(maxHeight: .infinity).padding(.top, 7)
            HStack {
                Text("↑ " + n.clock.hm(n.day.sunrise)).foregroundStyle(t.gold)
                Spacer()
                Text("↓ " + n.clock.hm(n.day.sunset)).foregroundStyle(t.muted)
            }.font(serif(12.5, .semibold)).lineLimit(1).minimumScaleFactor(0.8).glassPane(t, h: 9, v: 5, r: 11).padding(.top, 6)
        }
    }

    func limbTile(_ k: String, _ v: String, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(k.uppercased()).font(serif(8.5, .semibold)).tracking(0.6).foregroundStyle(t.muted).lineLimit(1)
            Text(v).font(serif(14, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.7)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).glassPane(t, h: 9, v: 4, r: 11)
    }

    func medium(_ n: Now, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Eyebrow(text: "\(n.longDateLine) · \(entry.place.short)", t: t)
                Spacer()
                Text(n.day.month_purnimanta ?? "").font(serif(11)).foregroundStyle(t.muted)
            }
            HStack(alignment: .top, spacing: 7) {
                VStack(alignment: .leading, spacing: 2) {
                    (Text((n.tithi?.name ?? "") + " ").font(serif(14.5, .bold)).foregroundStyle(t.title)
                        + Text(until(n.clock, n.tithi?.end, n.lang)).font(serif(11)).foregroundStyle(t.muted))
                        .lineLimit(1).minimumScaleFactor(0.7)
                    limb(L("Nakshatra", n.lang), n.nakshatra, n, t)
                    limb(L("Yoga", n.lang), n.yoga, n, t)
                    limb(L("Karana", n.lang), n.karana, n, t)
                }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).glassPane(t)
                Grid(alignment: .leading, horizontalSpacing: 8, verticalSpacing: 4) {
                    GridRow { stat(L("Sunrise", n.lang), n.clock.hm(n.day.sunrise), t); stat(L("Sunset", n.lang), n.clock.hm(n.day.sunset), t) }
                    GridRow { stat(L("Moonrise", n.lang), n.clock.hm(n.day.moonrise), t); stat(L("Moonset", n.lang), n.clock.hm(n.day.moonset), t) }
                }.frame(maxHeight: .infinity, alignment: .top).glassPane(t)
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

    func row(_ k: String, _ v: String, _ t: Theme, _ size: CGFloat = 13) -> some View {
        (Text(k + " ").font(serif(size, .semibold)).foregroundStyle(t.label) + Text(v).font(serif(size)).foregroundStyle(t.text))
            .lineLimit(1).minimumScaleFactor(0.8)
    }
    // one limb of the Panchang with the time it ends: "Yoga Sukarma to 8:06 am"
    func limb(_ k: String, _ s: Span?, _ n: Now, _ t: Theme) -> some View {
        (Text(k + " ").font(serif(11.5, .semibold)).foregroundStyle(t.label) + Text((s?.name ?? "") + " ").font(serif(11.5)).foregroundStyle(t.text)
            + Text(until(n.clock, s?.end, n.lang)).font(serif(10.5)).foregroundStyle(t.muted))
            .lineLimit(1).minimumScaleFactor(0.75)
    }
    func stat(_ k: String, _ v: String, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(k.uppercased()).font(serif(9)).tracking(0.8).foregroundStyle(t.muted)
            Text(v).font(serif(14, .bold)).foregroundStyle(t.text).lineLimit(1).minimumScaleFactor(0.8)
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
            // spacing fix (22 Dec 2026): two panes that share the height; the countdown on the label line, as on Android
            compact(L("Hora", n.lang), h?.lord ?? "–", t.title, t.gold, h?.start, h?.end,
                    n.subHora.map { Text(L("Sub-hora", n.lang) + " ").foregroundStyle(t.muted) + Text($0.lord).bold().foregroundStyle(t.title)
                        + Text(" · " + (n.lang == .hi ? n.clock.hm(h?.end) + " तक" : "ends " + n.clock.hm(h?.end))).foregroundStyle(t.muted) }
                    ?? Text(n.lang == .hi ? n.clock.hm(h?.end) + " तक" : "ends " + n.clock.hm(h?.end)).foregroundStyle(t.muted), n, t).padding(.top, 6)
            compact(L("Choghadiya", n.lang), c?.name ?? "–", t.quality(c?.quality), t.quality(c?.quality), c?.start, c?.end,
                    n.chog.1.map { Text(n.lang == .hi ? "अगला " : "Next ").foregroundStyle(t.muted) + Text($0.name).bold().foregroundStyle(t.quality($0.quality))
                        + Text(" · " + n.clock.hm($0.start)).foregroundStyle(t.muted) }
                    ?? Text(n.lang == .hi ? n.clock.hm(c?.end) + " तक" : "ends " + n.clock.hm(c?.end)).foregroundStyle(t.muted), n, t).padding(.top, 5)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    func medium(_ n: Now, _ t: Theme) -> some View {
        let (h, h2) = n.hora, (c, c2) = n.chog
        return VStack(alignment: .leading, spacing: 5) {
            HStack {
                Eyebrow(text: "\(L("Right now", n.lang)) · \(n.clock.hm(entry.date))", t: t)
                Spacer()
                Eyebrow(text: entry.place.short, t: t).opacity(0.85)
            }
            HStack(alignment: .top, spacing: 7) {
                VStack(alignment: .leading, spacing: 0) {
                    // the sub-hora sits on the name line, so the medium widget keeps its room (iPad, 15 Dec 2026)
                    live(L("Hora", n.lang), h?.lord ?? "–", t.title, t.gold, h?.start, h?.end, n, t, size: 17, trailing: subTag(n, t))
                    nextLine(h2.map { ($0.lord, $0.start, $0.end) }, t.title, n, t)
                }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).glassPane(t, v: 6)
                VStack(alignment: .leading, spacing: 0) {
                    live(L("Choghadiya", n.lang), c?.name ?? "–", t.quality(c?.quality), t.quality(c?.quality), c?.start, c?.end, n, t, size: 17)
                    nextLine(c2.map { ($0.name, $0.start, $0.end) }, t.quality(c2?.quality), n, t)
                }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).glassPane(t, v: 6)
            }
            HStack(spacing: 7) {
                if let a = n.day.abhijit { strip(L("Abhijit", n.lang), n.clock.span(a.start, a.end), t.good, t) }
                if let r = n.day.rahu_kaal { strip(L("Rahu Kaal", n.lang), n.clock.span(r.start, r.end), t.bad, t) }
            }
        }
    }

    /// Name, a bar that fills as the period runs and a live countdown to its end (both update by themselves).
    @ViewBuilder
    func live(_ k: String, _ name: String, _ col: Color, _ bar: Color, _ start: String?, _ end: String?, _ n: Now, _ t: Theme, size: CGFloat, trailing: Text? = nil) -> some View {
        Text(k).font(serif(10)).tracking(0.4).foregroundStyle(t.muted)
        HStack(alignment: .firstTextBaseline, spacing: 4) {
            Text(name).font(serif(size, .bold)).foregroundStyle(col).lineLimit(1).minimumScaleFactor(0.75).layoutPriority(1)
            if let trailing {
                Spacer(minLength: 0)
                trailing.lineLimit(1).minimumScaleFactor(0.7)
            }
        }
        if let a = n.clock.d(start), let b = n.clock.d(end), b > a {
            ProgressView(timerInterval: a...b, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
                .progressViewStyle(.linear).tint(bar).padding(.top, 3)
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                (Text(timerInterval: entry.date...max(entry.date, b), countsDown: true) + Text(n.lang == .hi ? " शेष" : " left"))
                    .font(serif(11, .bold)).foregroundStyle(bar).monospacedDigit().lineLimit(1)
                Spacer(minLength: 0)
                Text(n.lang == .hi ? n.clock.hm(end) + " तक" : "ends " + n.clock.hm(end)).font(serif(10)).foregroundStyle(t.muted)
                    .lineLimit(1).minimumScaleFactor(0.8).layoutPriority(1)
            }.padding(.top, 3)
        }
    }

    /// The small widget's pane (spacing fix, 22 Dec 2026): label and live countdown, the name, the bar, one more line.
    func compact(_ k: String, _ name: String, _ col: Color, _ bar: Color, _ start: String?, _ end: String?, _ foot: Text,
                 _ n: Now, _ t: Theme) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                Text(k).font(serif(9.5)).foregroundStyle(t.muted).lineLimit(1)
                Spacer(minLength: 2)
                if let b = n.clock.d(end) {
                    (Text(timerInterval: entry.date...max(entry.date, b), countsDown: true) + Text(n.lang == .hi ? " शेष" : " left"))
                        .font(serif(9.5, .bold)).foregroundStyle(bar).monospacedDigit().lineLimit(1)
                }
            }
            Text(name).font(serif(17, .bold)).foregroundStyle(col).lineLimit(1).minimumScaleFactor(0.75)
            if let a = n.clock.d(start), let b = n.clock.d(end), b > a {
                ProgressView(timerInterval: a...b, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
                    .progressViewStyle(.linear).tint(bar).padding(.vertical, 2)
            }
            foot.font(serif(9.5)).lineLimit(1).minimumScaleFactor(0.75)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).glassPane(t, h: 9, v: 3, r: 12)
    }

    /// "Sub-hora Moon to 9:57 am": the sub-hora running inside the hora (Arcchit, 15 Dec 2026)
    @ViewBuilder
    func subLine(_ n: Now, _ t: Theme) -> some View {
        if let s = n.subHora {
            (Text(L("Sub-hora", n.lang) + " ").font(serif(9.5)).foregroundStyle(t.muted)
                + Text(s.lord).font(serif(11, .bold)).foregroundStyle(t.title)
                + Text(" " + (n.lang == .hi ? n.clock.hm(s.end) + " तक" : "to " + n.clock.hm(s.end))).font(serif(10)).foregroundStyle(t.muted))
                .lineLimit(1).minimumScaleFactor(0.75).padding(.top, 3)
        }
    }

    /// The short sub-hora tag beside the hora's name in the medium widget: "Sub Sun to 11:54 am"
    func subTag(_ n: Now, _ t: Theme) -> Text? {
        guard let s = n.subHora else { return nil }
        return Text((n.lang == .hi ? "उप " : "Sub ")).font(serif(9)).foregroundStyle(t.muted)
            + Text(s.lord).font(serif(10.5, .bold)).foregroundStyle(t.title)
            + Text(" " + (n.lang == .hi ? n.clock.hm(s.end) + " तक" : "to " + n.clock.hm(s.end))).font(serif(9.5)).foregroundStyle(t.muted)
    }

    @ViewBuilder
    func nextLine(_ x: (String, String, String)?, _ col: Color, _ n: Now, _ t: Theme) -> some View {
        if let x {
            Rectangle().fill(t.rule).frame(height: 1).padding(.top, 4)
            (Text((n.lang == .hi ? "अगला" : "NEXT") + "  ").font(serif(8.5)).foregroundStyle(t.muted)
                + Text(x.0).font(serif(11, .bold)).foregroundStyle(col)
                + Text(" · " + n.clock.span(x.1, x.2)).font(serif(11)).foregroundStyle(t.text))
                .lineLimit(1).minimumScaleFactor(0.8).padding(.top, 4)
        }
    }

    func strip(_ k: String, _ v: String, _ col: Color, _ t: Theme) -> some View {
        (Text(k + " ").font(serif(11, .bold)).foregroundStyle(col) + Text(v).font(serif(11)).foregroundStyle(t.text))
            .lineLimit(1).minimumScaleFactor(0.8)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassPane(t, h: 8, v: 4, r: 11)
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
                .font(serif(16, .bold)).foregroundStyle(t.title).lineLimit(2).minimumScaleFactor(0.75)
                .frame(maxWidth: .infinity, alignment: .leading).glassPane(t)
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
                VStack(alignment: .leading, spacing: 1) {
                    Text(fs[0].name).font(serif(14, .bold)).foregroundStyle(t.text).lineLimit(2).minimumScaleFactor(0.8)
                    Text((fs.count > 1 ? "\(L("and", n.lang)) \(fs[1].name) · " : "") + n.when(u.date)).font(serif(11)).foregroundStyle(t.muted).lineLimit(2)
                }.frame(maxWidth: .infinity, alignment: .leading).glassPane(t, h: 8, v: 6, r: 12)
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
                        Text(n.pakshaLetter).font(serif(11, .semibold))
                        Text(n.tithiNumber.map { String($0) } ?? "–").font(serif(22, .semibold))
                    }
                default:
                    VStack(alignment: .leading, spacing: 1) {
                        Text(n.tithi?.name ?? "").font(serif(15, .semibold)).lineLimit(1).minimumScaleFactor(0.8)
                        Text("\(n.nakshatra?.name ?? "") \(until(n.clock, n.nakshatra?.end, n.lang))").lineLimit(1)
                        if let r = n.day.rahu_kaal { Text("\(L("Rahu Kaal", n.lang)) \(n.clock.hm(r.start))").lineLimit(1) }
                    }.font(serif(13)).frame(maxWidth: .infinity, alignment: .leading)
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
                    Text(L("HORA", n.lang)).font(serif(9, .semibold))
                    Text(n.hora.0?.lord ?? "–").font(serif(14, .semibold)).minimumScaleFactor(0.6).lineLimit(1)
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
    var birdName: String { entry.bird != .unset ? entry.bird.rawValue : (entry.data?.pakshi?.bird ?? "") }   // else My Chart's bird
    @Environment(\.colorScheme) var scheme
    @Environment(\.widgetFamily) var family
    var body: some View {
        let t = Theme(scheme, entry.style), lg = entry.lang
        Group {
            if entry.bird == .unset && entry.data?.pakshi == nil {
                VStack(alignment: .leading, spacing: 6) {
                    Eyebrow(text: L("Pancha Pakshi", lg), t: t)
                    Text(L("Choose your birth bird in Edit Widget", lg)).font(serif(14)).foregroundStyle(t.muted)
                }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            } else if let n = entry.now, let p = n.pakshi {
                if family == .accessoryRectangular {
                    VStack(alignment: .leading, spacing: 1) {
                        Text("\(L(birdName, lg)) · \(L(p.0, lg))").font(serif(15, .semibold)).lineLimit(1)
                        Text(until(n.clock, p.1, lg)).lineLimit(1)
                        Text("\(L(p.2, lg)) · \(L(p.3, lg))").lineLimit(1)
                    }.font(serif(13)).frame(maxWidth: .infinity, alignment: .leading)
                } else {
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(alignment: .firstTextBaseline) {
                            Eyebrow(text: L(birdName, lg), t: t)   // the bird alone: "Pancha Pakshi · Peacock" was cut off on the iPad's small widget
                            Spacer(minLength: 4)
                            Text(L("Pancha Pakshi", lg)).font(serif(9.5)).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.7)
                        }
                        // spacing fix (22 Dec 2026): the main activity's pane fills the middle
                        VStack(alignment: .leading, spacing: 0) {
                            Text(L("Now", lg)).font(serif(10)).foregroundStyle(t.muted)
                            Text(L(p.0, lg)).font(serif(26, .bold)).foregroundStyle(pakshiColour(p.0, t)).lineLimit(1).minimumScaleFactor(0.6)
                            Text(until(n.clock, p.1, lg)).font(serif(11)).foregroundStyle(t.muted)
                        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).glassPane(t, h: 9, v: 6, r: 12).padding(.top, 6)
                        Color.clear.frame(height: 6)
                        VStack(alignment: .leading, spacing: 0) {
                            Text(L("Sub-period", lg)).font(serif(10)).foregroundStyle(t.muted)
                            (Text(L(p.2, lg)).font(serif(14, .bold)).foregroundStyle(t.title)
                                + Text(" · " + L(p.3, lg)).font(serif(13)).foregroundStyle(pakshiColour(p.3, t))).lineLimit(1).minimumScaleFactor(0.8)
                            Text(until(n.clock, p.4, lg)).font(serif(11)).foregroundStyle(t.muted)
                        }.frame(maxWidth: .infinity, alignment: .leading).glassPane(t, h: 9, v: 6, r: 12)
                    }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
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
            .description("Tithi, nakshatra, yoga, karana, sunrise and sunset.")
            .supportedFamilies([.systemSmall])          // the wide size removed (Arcchit, 22 Dec 2026)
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
        // Festivals (merged into the small Moon widget) and Coming Up removed (Arcchit, 22 Dec 2026)
        LockWidget()
        LockHoraWidget()
        PakshiWidget()
        YourDayWidget()
        ForYouWidget()
        DayClockWidget()
        HoraTilesWidget()
        MoonWidget()
    }
}
