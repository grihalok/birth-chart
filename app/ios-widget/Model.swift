// NavGraha home screen and lock screen widgets: data, place setting and timeline.
// The figures come from the same engine as the app (navgraha.grihalok.com/api/widget); nothing is worked out here
// except which period is running at a given moment.
import AppIntents
import Foundation
import SwiftUI
import WidgetKit

let API = "https://navgraha.grihalok.com"

// ---------------------------------------------------------------- data from /api/widget
struct Span: Codable {
    let name: String
    let end: String?
    // in the feed from 1.3.2 (the Moon widget); optional so an older cached feed still reads
    var start: String? = nil
    var lord: String? = nil
    var deity: String? = nil
    var group: String? = nil
    var good: String? = nil
    var avoid: String? = nil
}
/// The next Purnima or Amavasya (1.3.2): that day's tithis and nakshatras; focus = the Purnima/Amavasya tithi.
struct LunarDay: Codable { let kind: String; let date: String; let sunrise: String?; let focus: Int?; let tithi: [Span]; let nakshatra: [Span] }
struct Win: Codable { let start: String; let end: String }
struct SubHora: Codable { let lord: String; let start: String; let end: String }
struct Hora: Codable { let lord: String; let start: String; let end: String; let sub: [SubHora]? }   // sub: the 7 sub-horas (15 Dec 2026)
struct Chog: Codable { let name: String; let quality: String?; let start: String; let end: String }
struct Halves<T: Codable>: Codable { let day: [T]; let night: [T] }
struct Fest: Codable { let name: String; let kind: String?; let major: Bool? }
struct UpDay: Codable { let date: String; let festivals: [Fest] }

struct WDay: Codable {
    let date: String
    let weekday: String?
    let sunrise: String
    let sunset: String
    let next_sunrise: String
    let moonrise: String?
    let moonset: String?
    let tithi: [Span]
    let nakshatra: [Span]
    let yoga: [Span]
    let karana: [Span]?          // in the feed from 8 Dec 2026; optional so an older cached feed still reads
    let paksha: String?
    let month_amanta: String?
    let month_purnimanta: String?
    let moon_sign: String?
    let rahu_kaal: Win?
    let abhijit: Win?
    let yamaganda: Win?
    let gulika: Win?
    let horas: Halves<Hora>
    let choghadiya: Halves<Chog>
    let festivals: [Fest]?
}

struct PSub: Codable { let bird: String; let activity: String; let start: String; let end: String }
struct PYama: Codable { let activity: String; let start: String; let end: String; let subs: [PSub] }
struct PHalf: Codable { let yamas: [PYama] }
struct PDay: Codable { let day: PHalf; let night: PHalf }
struct PFeed: Codable { let bird: String; let days: [PDay] }

/// Your Day for the user's own chart (22 Dec 2026), in the feed when the app has shared My Chart.
struct YDay: Codable {
    let date: String
    let sunrise: String
    let next_sunrise: String?
    let verdict: String
    let headline: String
    let headline_hi: String
    let brief: String
    let brief_hi: String
    let best: Win?
    // the four tiles (Option A, 22 Dec 2026); optional so an older cached feed still reads
    struct Part: Codable { let start: String; let end: String; let nature: String; var house: Int? = nil; var tara: String? = nil; var tara_hi: String? = nil }
    struct Dasha: Codable { let maha: String; let antar: String }
    var moon_house: Int? = nil
    var taras: [Part]? = nil
    var moons: [Part]? = nil
    var dasha: Dasha? = nil
    var bird: String? = nil
}

struct WData: Codable {
    let timezone: String
    let days: [WDay]
    let upcoming: [UpDay]
    let pakshi: PFeed?
    var lunar: [LunarDay]? = nil
    var yourday: [YDay]? = nil
}

// ---------------------------------------------------------------- My Chart, shared by the app through the App Group (22 Dec 2026)
let APP_GROUP = "group.com.grihalok.app"
enum MyChart {
    /// ("date|time|zone|lat|lon", name), or nil when no chart is chosen in the app.
    static func read() -> (me: String, name: String)? {
        guard let s = UserDefaults(suiteName: APP_GROUP)?.string(forKey: "widget-me"), !s.isEmpty,
              let d = s.data(using: .utf8), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any],
              let me = o["me"] as? String, me.split(separator: "|").count == 5 else { return nil }
        return (me, (o["name"] as? String) ?? "")
    }
    /// Why no chart was read, in a few words, for the "choose your chart" message (22 Dec 2026).
    static func why() -> String {
        guard let g = UserDefaults(suiteName: APP_GROUP) else { return "Link: no shared space" }
        let s = g.string(forKey: "widget-me") ?? "", d = g.string(forKey: "widget-diag") ?? ""
        if s.isEmpty { return d.isEmpty ? "Link: the app has not reached the widgets" : "Link: " + d }
        return "Link: chart received but unreadable (\(s.split(separator: "|").count) parts)"
    }
}

// ---------------------------------------------------------------- the place, chosen in the widget's settings
struct PlaceEntity: AppEntity, Identifiable, Hashable {
    let id: String            // "lat|lon|timezone|label"
    let label: String
    let lat: Double
    let lon: Double
    let timezone: String

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Place"
    static var defaultQuery = PlaceQuery()
    var displayRepresentation: DisplayRepresentation { DisplayRepresentation(title: "\(label)") }
    var short: String { label.components(separatedBy: ",").first ?? label }

    init(label: String, lat: Double, lon: Double, timezone: String) {
        self.label = label; self.lat = lat; self.lon = lon; self.timezone = timezone
        self.id = "\(lat)|\(lon)|\(timezone)|\(label)"
    }
    init?(id: String) {
        let p = id.components(separatedBy: "|")
        guard p.count >= 4, let la = Double(p[0]), let lo = Double(p[1]) else { return nil }
        self.init(label: p[3...].joined(separator: "|"), lat: la, lon: lo, timezone: p[2])
    }
    // the app's own default place
    static let newDelhi = PlaceEntity(label: "New Delhi, Delhi, India", lat: 28.6139, lon: 77.209, timezone: "Asia/Kolkata")
}

struct PlaceHit: Codable { let label: String; let lat: Double; let lon: Double; let timezone: String }

struct PlaceQuery: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [PlaceEntity] { identifiers.compactMap { PlaceEntity(id: $0) } }
    func suggestedEntities() async throws -> [PlaceEntity] { [PlaceEntity.newDelhi] }
    func entities(matching string: String) async throws -> [PlaceEntity] {
        let q = string.trimmingCharacters(in: .whitespaces)
        guard q.count >= 2, let enc = q.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed),
              let url = URL(string: "\(API)/api/places?q=\(enc)&limit=12") else { return [] }
        let (data, _) = try await URLSession.shared.data(from: url)
        let hits = try JSONDecoder().decode([PlaceHit].self, from: data)
        return hits.map { PlaceEntity(label: $0.label, lat: $0.lat, lon: $0.lon, timezone: $0.timezone) }
    }
}

enum BgStyle: String, AppEnum {
    case card, clearLight, clearDark
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Background"
    static var caseDisplayRepresentations: [BgStyle: DisplayRepresentation] = [
        .card: "Card", .clearLight: "Clear, Light Text", .clearDark: "Clear, Dark Text"]
}

enum WLang: String, AppEnum {
    case en, hi
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Language"
    static var caseDisplayRepresentations: [WLang: DisplayRepresentation] = [.en: "English", .hi: "हिन्दी"]
}

enum WBird: String, AppEnum {
    case unset, Vulture, Owl, Crow, Cock, Peacock
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Bird"
    static var caseDisplayRepresentations: [WBird: DisplayRepresentation] = [
        .unset: "Not chosen", .Vulture: "Vulture", .Owl: "Owl", .Crow: "Crow", .Cock: "Cock", .Peacock: "Peacock"]
}

// the Pancha Pakshi widget: the same settings plus the birth bird (shown in the app's chart, Pancha Pakshi tab)
struct PakshiIntent: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Pancha Pakshi Settings"
    static var description = IntentDescription("Your birth bird, the town, and the widget's background.")
    @Parameter(title: "Birth Bird", default: .unset) var bird: WBird
    @Parameter(title: "Place") var place: PlaceEntity?
    @Parameter(title: "Background", default: .card) var background: BgStyle
    @Parameter(title: "Language", default: .en) var language: WLang
    init() {}
}

struct PlaceIntent: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Widget Settings"
    static var description = IntentDescription("The town the Panchang is worked out for, and the widget's background.")
    @Parameter(title: "Place") var place: PlaceEntity?
    @Parameter(title: "Background", default: .card) var background: BgStyle
    @Parameter(title: "Language", default: .en) var language: WLang
    init() {}
}

// ---------------------------------------------------------------- fetching, with a saved copy for when the phone is offline
enum Feed {
    static func load(_ p: PlaceEntity, _ lang: WLang = .en, bird: WBird = .unset, me: String = "") async -> WData? {
        let key = "feed.\(lang.rawValue).\(bird.rawValue).\(me).\(p.id)"
        var c = URLComponents(string: "\(API)/api/widget")!
        c.queryItems = [URLQueryItem(name: "lat", value: String(p.lat)), URLQueryItem(name: "lon", value: String(p.lon)),
                        URLQueryItem(name: "timezone", value: p.timezone), URLQueryItem(name: "lang", value: lang.rawValue)]
        if bird != .unset { c.queryItems?.append(URLQueryItem(name: "bird", value: bird.rawValue)) }
        if !me.isEmpty { c.queryItems?.append(URLQueryItem(name: "me", value: me)) }
        // which version asks (Step 4, 24 Dec 2026): the widget carries the app's version (App Store rule)
        let ver = (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "0"
        c.queryItems?.append(URLQueryItem(name: "app", value: "\(ver) ios widget"))
        if let url = c.url {
            do {
                let (data, resp) = try await URLSession.shared.data(from: url)
                if (resp as? HTTPURLResponse)?.statusCode == 200, let d = try? JSONDecoder().decode(WData.self, from: data) {
                    UserDefaults.standard.set(data, forKey: key)
                    return d
                }
            } catch {}
        }
        if let data = UserDefaults.standard.data(forKey: key) { return try? JSONDecoder().decode(WData.self, from: data) }
        return nil
    }
}

// ---------------------------------------------------------------- reading the data at a moment
struct Clock {
    let tz: TimeZone
    private let f: DateFormatter
    private let hmF: DateFormatter
    init(_ tzName: String) {
        tz = TimeZone(identifier: tzName) ?? .current
        f = DateFormatter(); f.locale = Locale(identifier: "en_GB"); f.timeZone = tz; f.dateFormat = "yyyy-MM-dd'T'HH:mm"
        hmF = DateFormatter(); hmF.locale = Locale(identifier: "en_GB"); hmF.timeZone = tz; hmF.dateFormat = "HH:mm"
    }
    func d(_ s: String?) -> Date? { s.flatMap { f.date(from: String($0.prefix(16))) } }
    // 12-hour clock (6 Dec 2026): "19:04" -> "7:04 pm"; in Hindi "7:04 अपराह्न"
    static var hindi = false
    /// The calendar date of the moment being shown ("yyyy-MM-dd"), set by Now; an end on another date gets "(9 Dec)".
    static var today = ""
    static func t12(_ hhmm: String) -> String {
        let p = hhmm.split(separator: ":"); guard p.count >= 2, let h = Int(p[0]) else { return hhmm }
        let ap = h < 12 ? (hindi ? "पूर्वाह्न" : "am") : (hindi ? "अपराह्न" : "pm")
        return "\(h % 12 == 0 ? 12 : h % 12):\(p[1]) \(ap)"
    }
    func hm(_ s: String?) -> String { s.map { Clock.t12(String($0.dropFirst(11).prefix(5))) } ?? "–" }
    /// "Wed " when the time falls on a calendar date other than the one shown, else "".
    func dayTag(_ s: String?) -> String {
        guard let s = s, s.count >= 10, !Clock.today.isEmpty, String(s.prefix(10)) != Clock.today, let x = d(s) else { return "" }
        let g = DateFormatter(); g.locale = Locale(identifier: Clock.hindi ? "hi_IN" : "en_GB"); g.timeZone = tz; g.dateFormat = "EEE"
        return g.string(from: x) + " "
    }
    func hm(_ d: Date) -> String { Clock.t12(hmF.string(from: d)) }
    /// "4:02–5:19 pm" (one am/pm when both ends share it), else "11:51 am–12:32 pm"
    func span(_ a: String?, _ b: String?) -> String {
        let x = hm(a), y = hm(b)
        let xs = x.split(separator: " ", maxSplits: 1), ys = y.split(separator: " ", maxSplits: 1)
        if xs.count == 2, ys.count == 2, xs[1] == ys[1] { return "\(xs[0])–\(y)" }
        return "\(x)–\(y)"
    }
    func civil(_ d: Date) -> String {
        var c = Calendar(identifier: .gregorian); c.timeZone = tz
        let x = c.dateComponents([.year, .month, .day], from: d)
        return String(format: "%04d-%02d-%02d", x.year ?? 0, x.month ?? 0, x.day ?? 0)
    }
}

struct Now {
    let data: WData
    let at: Date
    let clock: Clock
    let lang: WLang
    init(_ data: WData, _ at: Date, _ lang: WLang = .en) { self.data = data; self.at = at; self.lang = lang; Clock.hindi = lang == .hi; clock = Clock(data.timezone); Clock.today = clock.civil(at) }
    var locale: Locale { Locale(identifier: lang == .hi ? "hi_IN" : "en_GB") }

    // the Vedic day (sunrise to sunrise) running at this moment
    var dayIndex: Int {
        for (i, x) in data.days.enumerated() {
            if let a = clock.d(x.sunrise), let b = clock.d(x.next_sunrise), at >= a, at < b { return i }
        }
        return min(1, data.days.count - 1)
    }
    var day: WDay { data.days[dayIndex] }
    func running(_ spans: [Span]) -> Span? { spans.first { s in (clock.d(s.end) ?? .distantFuture) > at } ?? spans.last }
    var tithi: Span? { running(day.tithi) }
    var nakshatra: Span? { running(day.nakshatra) }
    var yoga: Span? { running(day.yoga) }
    var karana: Span? { running(day.karana ?? []) }
    var tithiNumber: Int? {
        guard let n = tithi?.name else { return nil }
        let names = lang == .hi
            ? ["प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पंचमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी",
               "द्वादशी", "त्रयोदशी", "चतुर्दशी"]
            : ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami",
               "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"]
        if n.contains("Purnima") || n.contains("Amavasya") || n.contains("पूर्णिमा") || n.contains("अमावस्या") { return 15 }
        for (i, x) in names.enumerated() where n.hasSuffix(x) { return i + 1 }
        return nil
    }
    var tithiShort: String { tithi?.name.components(separatedBy: " ").last ?? "" }
    var pakshaLetter: String {
        let n = tithi?.name ?? ""
        let k = n.hasPrefix("Krishna") || n.contains("Amavasya") || n.hasPrefix("कृष्ण") || n.contains("अमावस्या")
        return lang == .hi ? (k ? "कृ" : "शु") : (k ? "K" : "S")
    }

    private func current<T>(_ h: Halves<T>, _ start: (T) -> String, _ end: (T) -> String, next nh: Halves<T>?) -> (T?, T?) {
        let all = h.day + h.night
        guard let i = all.firstIndex(where: { (clock.d(start($0)) ?? .distantFuture) <= at && at < (clock.d(end($0)) ?? .distantPast) }) else { return (nil, nil) }
        let nxt = i + 1 < all.count ? all[i + 1] : nh?.day.first
        return (all[i], nxt)
    }
    var nextDay: WDay? { dayIndex + 1 < data.days.count ? data.days[dayIndex + 1] : nil }
    var hora: (Hora?, Hora?) { current(day.horas, { $0.start }, { $0.end }, next: nextDay?.horas) }
    var chog: (Chog?, Chog?) { current(day.choghadiya, { $0.start }, { $0.end }, next: nextDay?.choghadiya) }
    /// the sub-hora running now, inside the running hora
    var subHora: SubHora? {
        (hora.0?.sub ?? []).first { (clock.d($0.start) ?? .distantFuture) <= at && at < (clock.d($0.end) ?? .distantPast) }
    }

    /// (main activity, until, sub-period bird, its activity, until) for the chosen bird at this moment
    var pakshi: (String, String, String, String, String)? {
        guard let pk = data.pakshi else { return nil }
        for d in pk.days {
            for y in d.day.yamas + d.night.yamas {
                guard let a = clock.d(y.start), let b = clock.d(y.end), at >= a, at < b else { continue }
                if let s = y.subs.first(where: { (clock.d($0.start) ?? .distantFuture) <= at && at < (clock.d($0.end) ?? .distantPast) }) {
                    return (y.activity, y.end, s.bird, s.activity, s.end)
                }
            }
        }
        return nil
    }

    var todayCivil: String { clock.civil(at) }
    var upcoming: [UpDay] { data.upcoming.filter { $0.date >= todayCivil } }
    var nextMajor: (UpDay, [Fest])? {
        for u in upcoming { let m = u.festivals.filter { $0.major ?? false }; if !m.isEmpty { return (u, m) } }
        return nil
    }
    func daysUntil(_ date: String) -> Int {
        guard let a = clock.d(todayCivil + "T12:00"), let b = clock.d(date + "T12:00") else { return 0 }
        return Int((b.timeIntervalSince(a) / 86400).rounded())
    }
    func when(_ date: String) -> String {
        let n = daysUntil(date)
        if n == 0 { return L("Today", lang) }
        if n == 1 { return L("Tomorrow", lang) }
        guard let d = clock.d(date + "T12:00") else { return date }
        let f = DateFormatter(); f.locale = locale; f.timeZone = clock.tz
        f.dateFormat = n < 7 ? "EEE" : "d MMM"
        return f.string(from: d)
    }
    var dateLine: String {
        let f = DateFormatter(); f.locale = locale; f.timeZone = clock.tz; f.dateFormat = "EEE d MMM"
        return f.string(from: at)
    }
    var longDateLine: String {
        let f = DateFormatter(); f.locale = locale; f.timeZone = clock.tz; f.dateFormat = "EEEE d MMM"
        return f.string(from: at)
    }
}

// ---------------------------------------------------------------- timeline
struct Entry: TimelineEntry {
    let date: Date
    let data: WData?
    let place: PlaceEntity
    var style: BgStyle = .card
    var lang: WLang = .en
    var bird: WBird = .unset
    var page = 0                  // Moon widget: 0 today, 1 tomorrow, 2 the next Purnima or Amavasya (1.3.2)
    var canNotify = true          // Horas Ahead: may NavGraha send notifications (hora alerts, 1.3.2)
    var meName: String? = nil     // Your Day widgets: the name of My Chart, nil when none is chosen in the app
    var now: Now? { data.map { Now($0, date, lang) } }
}

struct Provider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), data: nil, place: .newDelhi) }

    func snapshot(for configuration: PlaceIntent, in context: Context) async -> Entry {
        let p = configuration.place ?? .newDelhi
        return Entry(date: Date(), data: await Feed.load(p, configuration.language), place: p, style: configuration.background,
                     lang: configuration.language)
    }

    func timeline(for configuration: PlaceIntent, in context: Context) async -> Timeline<Entry> {
        let p = configuration.place ?? .newDelhi
        let now = Date()
        guard let data = await Feed.load(p, configuration.language) else {
            return Timeline(entries: [Entry(date: now, data: nil, place: p, style: configuration.background, lang: configuration.language)],
                            policy: .after(now.addingTimeInterval(1800)))
        }
        // a new entry at every change the widgets show: each hora and choghadiya, sunrise, tithi, nakshatra, yoga, karana, midnight
        let c = Clock(data.timezone)
        var marks = Set<Date>()
        for d in data.days {
            for s in [d.sunrise, d.sunset, d.next_sunrise] { if let x = c.d(s) { marks.insert(x) } }
            for s in d.tithi + d.nakshatra + d.yoga + (d.karana ?? []) { if let x = c.d(s.end) { marks.insert(x) } }
            for h in d.horas.day + d.horas.night { if let x = c.d(h.start) { marks.insert(x) }
                for s in h.sub ?? [] { if let x = c.d(s.start) { marks.insert(x) } } }   // and each sub-hora
            for h in d.choghadiya.day + d.choghadiya.night { if let x = c.d(h.start) { marks.insert(x) } }
            if let x = c.d(d.date + "T00:00") { marks.insert(x) }
        }
        let horizon = now.addingTimeInterval(12 * 3600)
        let times = [now] + marks.filter { $0 > now && $0 <= horizon }.sorted()
        let entries = times.prefix(160).map { Entry(date: $0, data: data, place: p, style: configuration.background, lang: configuration.language) }
        return Timeline(entries: entries, policy: .after(min(horizon, now.addingTimeInterval(6 * 3600))))
    }
}

/// Your Day and For You (22 Dec 2026): the Panchang feed with the user's own chart, read from the App Group.
struct MeProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), data: nil, place: .newDelhi) }

    func snapshot(for configuration: PlaceIntent, in context: Context) async -> Entry {
        let p = configuration.place ?? .newDelhi, m = MyChart.read()
        return Entry(date: Date(), data: await Feed.load(p, configuration.language, me: m?.me ?? ""), place: p,
                     style: configuration.background, lang: configuration.language, meName: m?.name)
    }

    func timeline(for configuration: PlaceIntent, in context: Context) async -> Timeline<Entry> {
        let p = configuration.place ?? .newDelhi, m = MyChart.read(), now = Date()
        let mk = { (d: Date, w: WData?) in Entry(date: d, data: w, place: p, style: configuration.background,
                                                lang: configuration.language, meName: m?.name) }
        guard let data = await Feed.load(p, configuration.language, me: m?.me ?? "") else {
            return Timeline(entries: [mk(now, nil)], policy: .after(now.addingTimeInterval(1800)))
        }
        let c = Clock(data.timezone)
        var marks = Set<Date>()
        for d in data.days {
            for s in [d.sunrise, d.next_sunrise] { if let x = c.d(s) { marks.insert(x) } }
            for h in d.horas.day + d.horas.night { if let x = c.d(h.start) { marks.insert(x) } }
            for h in d.choghadiya.day + d.choghadiya.night { if let x = c.d(h.start) { marks.insert(x) } }
        }
        for y in data.yourday ?? [] {          // the best hour starting and ending, and the Tara and Moon changing
            for s in [y.best?.start, y.best?.end] { if let x = c.d(s) { marks.insert(x) } }
            for p in (y.taras ?? []) + (y.moons ?? []) { if let x = c.d(p.start) { marks.insert(x) } }
        }
        let horizon = now.addingTimeInterval(12 * 3600)
        let times = [now] + marks.filter { $0 > now && $0 <= horizon }.sorted()
        return Timeline(entries: times.prefix(80).map { mk($0, data) }, policy: .after(min(horizon, now.addingTimeInterval(6 * 3600))))
    }
}

struct PakshiProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), data: nil, place: .newDelhi) }

    func snapshot(for configuration: PakshiIntent, in context: Context) async -> Entry {
        let p = configuration.place ?? .newDelhi
        let me = configuration.bird == .unset ? (MyChart.read()?.me ?? "") : ""
        return Entry(date: Date(), data: await Feed.load(p, configuration.language, bird: configuration.bird, me: me), place: p,
                     style: configuration.background, lang: configuration.language, bird: configuration.bird)
    }

    func timeline(for configuration: PakshiIntent, in context: Context) async -> Timeline<Entry> {
        let p = configuration.place ?? .newDelhi
        let now = Date()
        let mk = { (d: Date, w: WData?) in Entry(date: d, data: w, place: p, style: configuration.background,
                                                lang: configuration.language, bird: configuration.bird) }
        let me = configuration.bird == .unset ? (MyChart.read()?.me ?? "") : ""     // no bird chosen: My Chart's own bird
        guard configuration.bird != .unset || !me.isEmpty, let data = await Feed.load(p, configuration.language, bird: configuration.bird, me: me) else {
            return Timeline(entries: [mk(now, nil)], policy: .after(now.addingTimeInterval(1800)))
        }
        let c = Clock(data.timezone)
        var marks = Set<Date>()
        for d in data.pakshi?.days ?? [] {
            for y in d.day.yamas + d.night.yamas { for s in y.subs { if let x = c.d(s.start) { marks.insert(x) } } }
        }
        let horizon = now.addingTimeInterval(12 * 3600)
        let times = [now] + marks.filter { $0 > now && $0 <= horizon }.sorted()
        return Timeline(entries: times.prefix(70).map { mk($0, data) }, policy: .after(min(horizon, now.addingTimeInterval(6 * 3600))))
    }
}

// ---------------------------------------------------------------- the widgets' own words
let HINDI: [String: String] = [
    "Today": "आज", "Tomorrow": "कल", "Hora": "होरा", "Choghadiya": "चौघड़िया", "Now": "अभी", "Right now": "अभी",
    "to": "तक", "then": "फिर", "Abhijit": "अभिजित", "Rahu Kaal": "राहुकाल", "Sunrise": "सूर्योदय", "Sunset": "सूर्यास्त",
    "Moonrise": "चंद्रोदय", "Moonset": "चंद्रास्त", "Nakshatra": "नक्षत्र", "Yoga": "योग", "Karana": "करण", "Next": "अगला", "Next Hora": "अगली होरा", "Sub-hora": "उप-होरा", "Coming up": "आगामी",
    "day": "दिन", "days": "दिन", "and": "और", "Festivals": "त्योहार", "HORA": "होरा",
    "Connecting to the Panchang…": "पंचांग से जुड़ रहे हैं…",
    "min": "मिनट", "left": "शेष", "Good for everything": "सभी कार्यों के लिए शुभ", "Auspicious": "शुभ", "Good for travel": "यात्रा के लिए अच्छा", "Better to wait": "प्रतीक्षा करें",
    "No major festival in the next six weeks": "अगले छह सप्ताह में कोई बड़ा त्योहार नहीं",
    "None in the next weeks": "आने वाले सप्ताहों में कोई नहीं", "Rahu Kaal ": "राहुकाल ",
    "Pancha Pakshi": "पंच पक्षी", "Sub-period": "उप-काल", "Vulture": "गिद्ध", "Owl": "उल्लू", "Crow": "कौआ",
    "Cock": "मुर्गा", "Peacock": "मोर", "Ruling": "शासन", "Eating": "भोजन", "Walking": "गमन", "Sleeping": "शयन",
    "Dying": "मरण", "Choose your birth bird in Edit Widget": "विजेट संपादित करें में अपना जन्म पक्षी चुनें",
    "Your Day": "आपका दिन", "For You": "आपके लिए", "Your Best Hour": "आपका सर्वोत्तम समय", "None today": "आज कोई नहीं",
    "My Chart": "मेरी कुंडली", "Right Now": "अभी", "Moon": "चंद्र", "Tara": "तारा", "Dasha": "दशा", "Best": "सर्वोत्तम", "BEST HOUR · NOW": "सर्वोत्तम समय · अभी", "Passed": "बीत गया",
    "Choose your chart in the app: tap the star beside it in Saved": "ऐप में अपनी कुंडली चुनें: सहेजी में उसके पास का तारा दबाएँ",
]
func L(_ s: String, _ lang: WLang) -> String { lang == .hi ? (HINDI[s] ?? s) : s }
