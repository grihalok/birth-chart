// NavGraha home screen and lock screen widgets: data, place setting and timeline.
// The figures come from the same engine as the app (charts.grihalok.com/api/widget); nothing is worked out here
// except which period is running at a given moment.
import AppIntents
import Foundation
import SwiftUI
import WidgetKit

let API = "https://charts.grihalok.com"

// ---------------------------------------------------------------- data from /api/widget
struct Span: Codable { let name: String; let end: String? }
struct Win: Codable { let start: String; let end: String }
struct Hora: Codable { let lord: String; let start: String; let end: String }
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
    let paksha: String?
    let month_amanta: String?
    let month_purnimanta: String?
    let moon_sign: String?
    let rahu_kaal: Win?
    let abhijit: Win?
    let horas: Halves<Hora>
    let choghadiya: Halves<Chog>
    let festivals: [Fest]?
}

struct WData: Codable {
    let timezone: String
    let days: [WDay]
    let upcoming: [UpDay]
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

struct PlaceIntent: WidgetConfigurationIntent {
    static var title: LocalizedStringResource = "Widget Settings"
    static var description = IntentDescription("The town the Panchang is worked out for, and the widget's background.")
    @Parameter(title: "Place") var place: PlaceEntity?
    @Parameter(title: "Background", default: .card) var background: BgStyle
    init() {}
}

// ---------------------------------------------------------------- fetching, with a saved copy for when the phone is offline
enum Feed {
    static func load(_ p: PlaceEntity) async -> WData? {
        let key = "feed.\(p.id)"
        var c = URLComponents(string: "\(API)/api/widget")!
        c.queryItems = [URLQueryItem(name: "lat", value: String(p.lat)), URLQueryItem(name: "lon", value: String(p.lon)),
                        URLQueryItem(name: "timezone", value: p.timezone)]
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
    func hm(_ s: String?) -> String { s.map { String($0.dropFirst(11).prefix(5)) } ?? "–" }
    func hm(_ d: Date) -> String { hmF.string(from: d) }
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
    init(_ data: WData, _ at: Date) { self.data = data; self.at = at; clock = Clock(data.timezone) }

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
    var tithiNumber: Int? {
        guard let n = tithi?.name else { return nil }
        let names = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami",
                     "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"]
        if n.contains("Purnima") || n.contains("Amavasya") { return 15 }
        for (i, x) in names.enumerated() where n.hasSuffix(x) { return i + 1 }
        return nil
    }
    var tithiShort: String { tithi?.name.components(separatedBy: " ").last ?? "" }
    var pakshaLetter: String { (tithi?.name.hasPrefix("Krishna") ?? false) || (tithi?.name.contains("Amavasya") ?? false) ? "K" : "S" }

    private func current<T>(_ h: Halves<T>, _ start: (T) -> String, _ end: (T) -> String, next nh: Halves<T>?) -> (T?, T?) {
        let all = h.day + h.night
        guard let i = all.firstIndex(where: { (clock.d(start($0)) ?? .distantFuture) <= at && at < (clock.d(end($0)) ?? .distantPast) }) else { return (nil, nil) }
        let nxt = i + 1 < all.count ? all[i + 1] : nh?.day.first
        return (all[i], nxt)
    }
    var nextDay: WDay? { dayIndex + 1 < data.days.count ? data.days[dayIndex + 1] : nil }
    var hora: (Hora?, Hora?) { current(day.horas, { $0.start }, { $0.end }, next: nextDay?.horas) }
    var chog: (Chog?, Chog?) { current(day.choghadiya, { $0.start }, { $0.end }, next: nextDay?.choghadiya) }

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
        if n == 0 { return "Today" }
        if n == 1 { return "Tomorrow" }
        guard let d = clock.d(date + "T12:00") else { return date }
        let f = DateFormatter(); f.locale = Locale(identifier: "en_GB"); f.timeZone = clock.tz
        f.dateFormat = n < 7 ? "EEE" : "d MMM"
        return f.string(from: d)
    }
    var dateLine: String {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_GB"); f.timeZone = clock.tz; f.dateFormat = "EEE d MMM"
        return f.string(from: at)
    }
    var longDateLine: String {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_GB"); f.timeZone = clock.tz; f.dateFormat = "EEEE d MMM"
        return f.string(from: at)
    }
}

// ---------------------------------------------------------------- timeline
struct Entry: TimelineEntry {
    let date: Date
    let data: WData?
    let place: PlaceEntity
    var style: BgStyle = .card
    var now: Now? { data.map { Now($0, date) } }
}

struct Provider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), data: nil, place: .newDelhi) }

    func snapshot(for configuration: PlaceIntent, in context: Context) async -> Entry {
        let p = configuration.place ?? .newDelhi
        return Entry(date: Date(), data: await Feed.load(p), place: p, style: configuration.background)
    }

    func timeline(for configuration: PlaceIntent, in context: Context) async -> Timeline<Entry> {
        let p = configuration.place ?? .newDelhi
        let now = Date()
        guard let data = await Feed.load(p) else {
            return Timeline(entries: [Entry(date: now, data: nil, place: p, style: configuration.background)], policy: .after(now.addingTimeInterval(1800)))
        }
        // a new entry at every change the widgets show: each hora and choghadiya, sunrise, tithi, nakshatra, yoga, midnight
        let c = Clock(data.timezone)
        var marks = Set<Date>()
        for d in data.days {
            for s in [d.sunrise, d.sunset, d.next_sunrise] { if let x = c.d(s) { marks.insert(x) } }
            for s in d.tithi + d.nakshatra + d.yoga { if let x = c.d(s.end) { marks.insert(x) } }
            for h in d.horas.day + d.horas.night { if let x = c.d(h.start) { marks.insert(x) } }
            for h in d.choghadiya.day + d.choghadiya.night { if let x = c.d(h.start) { marks.insert(x) } }
            if let x = c.d(d.date + "T00:00") { marks.insert(x) }
        }
        let horizon = now.addingTimeInterval(12 * 3600)
        let times = [now] + marks.filter { $0 > now && $0 <= horizon }.sorted()
        let entries = times.prefix(70).map { Entry(date: $0, data: data, place: p, style: configuration.background) }
        return Timeline(entries: entries, policy: .after(min(horizon, now.addingTimeInterval(6 * 3600))))
    }
}
