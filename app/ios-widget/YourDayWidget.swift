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

/// The Your Day lines: name, headline, the short reason and the best hour.
struct YourDayBlock: View {
    let y: YDay
    let name: String
    let title: String
    let n: Now
    let t: Theme
    var body: some View {
        let lg = n.lang, hi = lg == .hi
        VStack(alignment: .leading, spacing: 0) {
            Eyebrow(text: L(title, lg) + " · " + (name.isEmpty ? L("My Chart", lg) : name), t: t)
            Text(hi ? y.headline_hi : y.headline).font(serif(17, .bold)).foregroundStyle(t.quality(ydQuality(y.verdict)))
                .lineLimit(2).minimumScaleFactor(0.75).padding(.top, 4)
            Text(hi ? y.brief_hi : y.brief).font(serif(11.5)).foregroundStyle(t.text).lineLimit(2).padding(.top, 2)
            Spacer(minLength: 4)
            Text(L("Your Best Hour", lg)).font(serif(10)).foregroundStyle(t.muted)
            Text(y.best.map { n.clock.span($0.start, $0.end) } ?? L("None today", lg))
                .font(serif(14, .bold)).foregroundStyle(t.gold).lineLimit(1).minimumScaleFactor(0.8)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

struct NoChart: View {
    let lang: WLang
    let t: Theme
    var body: some View {
        Text(L("Choose your chart in the app: tap the star beside it in Saved", lang))
            .font(serif(12.5)).foregroundStyle(t.muted).multilineTextAlignment(.center)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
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
        return HStack(alignment: .top, spacing: 11) {
            VStack(alignment: .leading, spacing: 0) {
                Eyebrow(text: L("Right Now", lg), t: t)
                Spacer(minLength: 4)
                Text(L("Hora", lg)).font(serif(10)).foregroundStyle(t.muted)
                Text(h?.lord ?? "–").font(serif(18, .bold)).foregroundStyle(t.title).lineLimit(1)
                Text(h.map { until(n.clock, $0.end, lg) } ?? "").font(serif(10.5)).foregroundStyle(t.muted).lineLimit(1)
                Spacer(minLength: 4)
                Text(L("Choghadiya", lg)).font(serif(10)).foregroundStyle(t.muted)
                Text(c?.name ?? "–").font(serif(16, .bold)).foregroundStyle(t.quality(c?.quality)).lineLimit(1)
                Text(c.map { until(n.clock, $0.end, lg) } ?? "").font(serif(10.5)).foregroundStyle(t.muted).lineLimit(1)
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            Rectangle().fill(t.rule).frame(width: 1)
            mine(n, t).frame(maxWidth: .infinity).layoutPriority(1)
        }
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
