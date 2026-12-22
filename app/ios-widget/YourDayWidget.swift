// Your Day (small) and Right Now with For You (medium), 22 Dec 2026: the day read for the user's own chart.
// The chart comes from the app through the App Group (MyChart in Model.swift); the reading from the engine's feed.
import SwiftUI
import WidgetKit

extension Now {
    /// Your Day for the Vedic day running at this moment.
    var yourDay: YDay? {
        guard let ys = data.yourday, !ys.isEmpty else { return nil }
        return ys.first { y in
            guard let a = clock.d(y.sunrise), let b = clock.d(y.next_sunrise) else { return false }
            return at >= a && at < b
        } ?? (dayIndex <= 0 ? ys.first : nil)
    }
}

private func ydQuality(_ v: String) -> String? { v == "good" ? "good" : (v == "gently" || v == "quiet") ? "bad" : nil }
private let GOOD = Color(hex: 0x3F9A5E), BAD = Color(hex: 0xC25A42), MIXED = Color(hex: 0xC8902D), NAVY = Color(hex: 0x7D8BB0), MUTE = Color(hex: 0x9A948A)
private func natureColour(_ n: String?) -> Color { n == "favourable" ? GOOD : n == "unfavourable" ? BAD : MIXED }
private func birdColour(_ a: String) -> Color { a == "Ruling" || a == "Eating" ? GOOD : a == "Dying" ? BAD : a == "Walking" ? MIXED : MUTE }
private let SHORT: [String: (String, String)] = ["Sun": ("Su", "सू"), "Moon": ("Mo", "चं"), "Mars": ("Ma", "मं"), "Mercury": ("Me", "बु"),
    "Jupiter": ("Ju", "गु"), "Venus": ("Ve", "शु"), "Saturn": ("Sa", "श"), "Rahu": ("Ra", "रा"), "Ketu": ("Ke", "के")]
private func nth(_ n: Int, _ hi: Bool) -> String {
    if hi { return "\(n)वाँ" }
    let s = (11...13).contains(n % 100) ? "th" : n % 10 == 1 ? "st" : n % 10 == 2 ? "nd" : n % 10 == 3 ? "rd" : "th"
    return "\(n)\(s)"
}

/// One of the four glass tiles: a small label, a coloured dot and the value.
struct YDChip: View {
    let label: String
    let value: String
    let colour: Color
    let t: Theme
    var compact = false          // For You (medium), 22 Dec 2026: smaller, so the four tiles fit beside Right Now
    var body: some View {
        VStack(alignment: .leading, spacing: compact ? 0 : 1) {
            Text(label.uppercased()).font(serif(compact ? 7.5 : 8.5, .semibold)).tracking(0.6).foregroundStyle(t.muted).lineLimit(1)
            HStack(spacing: 4) {
                Circle().fill(colour).frame(width: compact ? 5 : 6, height: compact ? 5 : 6)
                Text(value).font(serif(compact ? 13 : 15, .bold)).foregroundStyle(t.title).lineLimit(1).minimumScaleFactor(0.7)
            }
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).glassPane(t, h: 8, v: compact ? 2 : 4, r: compact ? 10 : 11)
    }
}

/// Option A (Arcchit, 22 Dec 2026): the headline, the four tiles (Moon, Tara, Dasha, bird) and the best hour.
struct YourDayBlock: View {
    let y: YDay
    let name: String
    let title: String
    let n: Now
    let t: Theme
    func part(_ a: [YDay.Part]?) -> YDay.Part? {
        guard let a = a, !a.isEmpty else { return nil }
        return a.first { p in (n.clock.d(p.start) ?? .distantFuture) <= n.at && n.at < (n.clock.d(p.end) ?? .distantPast) } ?? a.first
    }
    /// The best hour as the day goes on (22 Dec 2026): coming, running (gold, "Best hour · now") or passed (tomorrow's).
    @ViewBuilder func bestLine(_ lg: WLang, _ hi: Bool) -> some View {
        let s = y.best.flatMap { n.clock.d($0.start) }, e = y.best.flatMap { n.clock.d($0.end) }
        if let b = y.best, let s, let e, n.at >= s, n.at < e {
            HStack(alignment: .firstTextBaseline) {
                Text(L("BEST HOUR · NOW", lg)).font(serif(9, .bold)).tracking(0.5).foregroundStyle(t.gold).lineLimit(1)
                Spacer(minLength: 4)
                Text(until(n.clock, b.end, lg)).font(serif(14, .bold)).foregroundStyle(t.gold).lineLimit(1).minimumScaleFactor(0.8)
            }.padding(.horizontal, 8).padding(.vertical, 4)
            .background(RoundedRectangle(cornerRadius: 11).fill(Color(hex: 0xE3BC68, 0.16)))
            .overlay(RoundedRectangle(cornerRadius: 11).strokeBorder(Color(hex: 0xEDC26C, 0.6), lineWidth: 1))
        } else {
            let passed = e.map { n.at >= $0 } ?? false
            let next = passed ? tomorrow?.best : nil
            let wide = title == "For You"
            HStack(alignment: .firstTextBaseline) {
                Text((passed && next != nil ? (wide ? L("Best", lg) + " · " + L("Tomorrow", lg) : L("Tomorrow", lg)) : L("Best", lg)).uppercased())
                    .font(serif(8.5, .bold)).tracking(0.6).foregroundStyle(t.muted).lineLimit(1)
                Spacer(minLength: 4)
                Text(y.best == nil ? L("None today", lg) : passed ? (next.map { n.clock.span($0.start, $0.end) } ?? L("Passed", lg))
                     : n.clock.span(y.best!.start, y.best!.end))
                    .font(serif(wide ? 13 : 14, .bold)).foregroundStyle(t.gold).lineLimit(1).minimumScaleFactor(0.8)
            }.glassPane(t, h: 8, v: wide ? 3 : 5, r: wide ? 10 : 11)
        }
    }
    var tomorrow: YDay? {
        guard let a = n.data.yourday, let i = a.firstIndex(where: { $0.date == y.date }), i + 1 < a.count else { return nil }
        return a[i + 1]
    }

    var body: some View {
        let lg = n.lang, hi = lg == .hi
        let m = part(y.moons), ta = part(y.taras), act = n.pakshi?.0 ?? ""
        let c = title == "For You"
        VStack(alignment: .leading, spacing: 0) {
            Eyebrow(text: L(title, lg) + " · " + (name.isEmpty ? L("My Chart", lg) : name), t: t)
            Text(hi ? y.headline_hi : y.headline).font(serif(c ? 15 : 16, .bold)).foregroundStyle(t.quality(ydQuality(y.verdict)))
                .lineLimit(1).minimumScaleFactor(0.75).padding(.top, c ? 2 : 3)
            VStack(spacing: 5) {      // spacing fix (22 Dec 2026): the tiles share the full height
                HStack(spacing: 5) {
                    YDChip(label: L("Moon", lg), value: nth(m?.house ?? y.moon_house ?? 0, hi), colour: natureColour(m?.nature), t: t, compact: c)
                    YDChip(label: L("Tara", lg), value: (hi ? ta?.tara_hi : ta?.tara) ?? "–", colour: natureColour(ta?.nature), t: t, compact: c)
                }
                HStack(spacing: 5) {
                    YDChip(label: L("Dasha", lg), value: y.dasha.map { "\(hi ? SHORT[$0.maha]?.1 ?? $0.maha : SHORT[$0.maha]?.0 ?? $0.maha) · \(hi ? SHORT[$0.antar]?.1 ?? $0.antar : SHORT[$0.antar]?.0 ?? $0.antar)" } ?? "–",
                           colour: NAVY, t: t, compact: c)
                    YDChip(label: L(y.bird ?? "", lg), value: act.isEmpty ? "–" : L(act, lg), colour: birdColour(act), t: t, compact: c)
                }
            }.padding(.top, c ? 5 : 6).frame(maxHeight: .infinity)
            bestLine(lg, hi).padding(.top, 5)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct NoChart: View {
    let lang: WLang
    let t: Theme
    var body: some View {
        VStack(spacing: 6) {
            Text(L("Choose your chart in the app: tap the star beside it in Saved", lang))
                .font(serif(12.5)).foregroundStyle(t.muted).multilineTextAlignment(.center)
        }.frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

struct YourDayView: View {
    let entry: Entry
    @Environment(\.colorScheme) var scheme
    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if entry.meName == nil { NoChart(lang: entry.lang, t: t) }
            else if let n = entry.now, let y = n.yourDay { YourDayBlock(y: y, name: entry.meName ?? "", title: "Your Day", n: n, t: t) }
            else { Waiting(t: t, lang: entry.lang) }
        }.containerBackground(for: .widget) { CardBackground(style: entry.style) }
    }
}

struct ForYouView: View {
    let entry: Entry
    @Environment(\.colorScheme) var scheme
    var body: some View {
        let t = Theme(scheme, entry.style)
        Group {
            if let n = entry.now { content(n, t) } else { Waiting(t: t, lang: entry.lang) }
        }.containerBackground(for: .widget) { CardBackground(style: entry.style) }
    }

    func content(_ n: Now, _ t: Theme) -> some View {
        let h = n.hora.0, c = n.chog.0, lg = n.lang
        return GeometryReader { g in HStack(alignment: .top, spacing: 11) {     // both eyebrows on one line, both halves end together
            VStack(alignment: .leading, spacing: 5) {
                Eyebrow(text: L("Right Now", lg) + " · " + n.clock.hm(n.at), t: t)
                livePane(L("Hora", lg), h?.lord ?? "–", t.title, t.gold, h?.start, h?.end,
                         n.subHora.map { L("Sub-hora", lg) + " " + $0.lord } ?? (n.hora.1.map { L("Next", lg) + " " + $0.lord } ?? ""), n, t, size: 14.5)
                livePane(L("Choghadiya", lg), c?.name ?? "–", t.quality(c?.quality), t.quality(c?.quality), c?.start, c?.end,
                         n.chog.1.map { L("Next", lg) + " " + $0.name } ?? "", n, t, size: 14)
            }.frame(width: max(0, (g.size.width - 11) * 0.42), alignment: .topLeading).frame(maxHeight: .infinity, alignment: .topLeading)
            mine(n, t).frame(maxWidth: .infinity, maxHeight: .infinity)   // the Right Now half keeps its width, chart or no chart
        }.frame(width: g.size.width, height: g.size.height, alignment: .topLeading) }
    }

    /// A glass pane with the name, a live bar, the time left (it counts down by itself) and one more line.
    func livePane(_ k: String, _ name: String, _ col: Color, _ bar: Color, _ start: String?, _ end: String?, _ foot: String,
                  _ n: Now, _ t: Theme, size: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                Text(k).font(serif(9.5)).foregroundStyle(t.muted).lineLimit(1).layoutPriority(1)
                if let b = n.clock.d(end) {          // a live timer takes all the width it is given: keep it to the right
                    (Text(timerInterval: entry.date...max(entry.date, b), countsDown: true) + Text(n.lang == .hi ? " शेष" : " left"))
                        .font(serif(9.5, .semibold)).foregroundStyle(bar).monospacedDigit().lineLimit(1)
                        .multilineTextAlignment(.trailing).frame(maxWidth: .infinity, alignment: .trailing)
                } else { Spacer(minLength: 2) }
            }
            Text(name).font(serif(size, .bold)).foregroundStyle(col).lineLimit(1).minimumScaleFactor(0.75)
            if let a = n.clock.d(start), let b = n.clock.d(end), b > a {
                ProgressView(timerInterval: a...b, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
                    .progressViewStyle(.linear).tint(bar).padding(.vertical, 1)
            }
            Text(foot).font(serif(9.5)).foregroundStyle(t.muted).lineLimit(1).minimumScaleFactor(0.8)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading).glassPane(t, h: 9, v: 3, r: 11)
    }

    @ViewBuilder func mine(_ n: Now, _ t: Theme) -> some View {
        if entry.meName == nil { NoChart(lang: n.lang, t: t) }
        else if let y = n.yourDay { YourDayBlock(y: y, name: entry.meName ?? "", title: "For You", n: n, t: t) }
        else { Waiting(t: t, lang: n.lang) }
    }
}

struct YourDayWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "YourDay", intent: PlaceIntent.self, provider: MeProvider()) { YourDayView(entry: $0) }
            .configurationDisplayName("Your Day")
            .description("The day read for your own chart, and your best hour. Choose your chart in the app's Saved list.")
            .supportedFamilies([.systemSmall])
    }
}

struct ForYouWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "ForYou", intent: PlaceIntent.self, provider: MeProvider()) { ForYouView(entry: $0) }
            .configurationDisplayName("Right Now and For You")
            .description("The running Hora and Choghadiya beside your own day and best hour.")
            .supportedFamilies([.systemMedium])
    }
}
