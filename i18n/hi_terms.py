# Hindi word list for NavGraha, part 1: Jyotish names (engine output). Used by build_i18n.py.
# Names keep the standard Sanskrit / Hindi forms used in Panchangs.

PLANETS = {
    "Sun": "सूर्य", "Moon": "चंद्र", "Mars": "मंगल", "Mercury": "बुध", "Jupiter": "गुरु", "Venus": "शुक्र",
    "Saturn": "शनि", "Rahu": "राहु", "Ketu": "केतु", "Uranus": "हर्षल", "Neptune": "नेपच्यून", "Pluto": "प्लूटो",
    "Lagna": "लग्न", "Ascendant": "लग्न",
}
PLANET_ABBR = {"Su": "सू", "Mo": "चं", "Ma": "मं", "Me": "बु", "Ju": "गु", "Ve": "शु", "Sa": "श", "Ra": "रा", "Ke": "के",
               "As": "ल", "Asc": "लग्न", "Ur": "हर्ष", "Ne": "नेप", "Pl": "प्लू", "BB": "भृबि", "Md": "मां", "Gk": "गु"}

SIGNS = {
    "Aries": "मेष", "Taurus": "वृषभ", "Gemini": "मिथुन", "Cancer": "कर्क", "Leo": "सिंह", "Virgo": "कन्या",
    "Libra": "तुला", "Scorpio": "वृश्चिक", "Sagittarius": "धनु", "Capricorn": "मकर", "Aquarius": "कुंभ", "Pisces": "मीन",
    # Sanskrit names as the engine prints them (Sankranti, Tamil calendar, varga labels)
    "Mesha": "मेष", "Vrishabha": "वृषभ", "Mithuna": "मिथुन", "Karka": "कर्क", "Simha": "सिंह", "Kanya": "कन्या",
    "Tula": "तुला", "Vrishchika": "वृश्चिक", "Dhanu": "धनु", "Makara": "मकर", "Makar": "मकर", "Kumbha": "कुंभ", "Meena": "मीन",
}
SIGN_ABBR = {"Ar": "मेष", "Ta": "वृष", "Ge": "मिथु", "Cn": "कर्क", "Le": "सिंह", "Vi": "कन्या", "Li": "तुला", "Sc": "वृश्चि",
             "Sg": "धनु", "Cp": "मकर", "Aq": "कुंभ", "Pi": "मीन"}

NAKSHATRAS = {
    "Ashwini": "अश्विनी", "Bharani": "भरणी", "Krittika": "कृत्तिका", "Rohini": "रोहिणी", "Mrigashira": "मृगशिरा",
    "Ardra": "आर्द्रा", "Punarvasu": "पुनर्वसु", "Pushya": "पुष्य", "Ashlesha": "आश्लेषा", "Magha": "मघा",
    "Purva Phalguni": "पूर्वाफाल्गुनी", "Uttara Phalguni": "उत्तराफाल्गुनी", "Hasta": "हस्त", "Chitra": "चित्रा",
    "Swati": "स्वाती", "Vishakha": "विशाखा", "Anuradha": "अनुराधा", "Jyeshtha": "ज्येष्ठा", "Mula": "मूल",
    "Purva Ashadha": "पूर्वाषाढ़ा", "Uttara Ashadha": "उत्तराषाढ़ा", "Shravana": "श्रवण", "Dhanishta": "धनिष्ठा",
    "Shatabhisha": "शतभिषा", "Purva Bhadrapada": "पूर्वाभाद्रपद", "Uttara Bhadrapada": "उत्तराभाद्रपद", "Revati": "रेवती",
    # short forms the app prints in tables and charts
    "P.Phalguni": "पू.फा.", "U.Phalguni": "उ.फा.", "P.Ashadha": "पू.षा.", "U.Ashadha": "उ.षा.",
    "P.Bhadra": "पू.भा.", "U.Bhadra": "उ.भा.", "Shatabhi": "शतभि.", "P. Phalguni": "पू.फा.", "U. Phalguni": "उ.फा.",
    "P. Ashadha": "पू.षा.", "U. Ashadha": "उ.षा.", "P. Bhadrapada": "पू.भा.", "U. Bhadrapada": "उ.भा.",
}
NAK_ABBR = {"Ash": "अश्वि", "Bha": "भर", "Kri": "कृत्ति", "Roh": "रोहि", "Mri": "मृग", "Ard": "आर्द्रा", "Pun": "पुन",
            "Pus": "पुष्य", "Asl": "आश्ले", "Mag": "मघा", "PPh": "पू.फा.", "UPh": "उ.फा.", "Has": "हस्त", "Chi": "चित्रा",
            "Swa": "स्वा", "Vis": "विशा", "Anu": "अनु", "Jye": "ज्ये", "Mul": "मूल", "PSh": "पू.षा.", "USh": "उ.षा.",
            "Shr": "श्रव", "Dha": "धनि", "Sha": "शत", "PBh": "पू.भा.", "UBh": "उ.भा.", "Rev": "रेव"}

TITHIS = {
    "Pratipada": "प्रतिपदा", "Dwitiya": "द्वितीया", "Tritiya": "तृतीया", "Chaturthi": "चतुर्थी", "Panchami": "पंचमी",
    "Shashthi": "षष्ठी", "Saptami": "सप्तमी", "Ashtami": "अष्टमी", "Navami": "नवमी", "Dashami": "दशमी",
    "Ekadashi": "एकादशी", "Dwadashi": "द्वादशी", "Trayodashi": "त्रयोदशी", "Chaturdashi": "चतुर्दशी",
    "Purnima": "पूर्णिमा", "Amavasya": "अमावस्या", "Shukla": "शुक्ल", "Krishna": "कृष्ण", "Sukla": "शुक्ल",
    "Nanda": "नंदा", "Bhadra": "भद्रा", "Jaya": "जया", "Rikta": "रिक्ता", "Purna": "पूर्णा",
}
YOGAS = {
    "Vishkambha": "विष्कम्भ", "Priti": "प्रीति", "Ayushman": "आयुष्मान", "Saubhagya": "सौभाग्य", "Shobhana": "शोभन",
    "Atiganda": "अतिगण्ड", "Sukarma": "सुकर्मा", "Dhriti": "धृति", "Shula": "शूल", "Ganda": "गण्ड", "Vriddhi": "वृद्धि",
    "Dhruva": "ध्रुव", "Vyaghata": "व्याघात", "Harshana": "हर्षण", "Vajra": "वज्र", "Siddhi": "सिद्धि",
    "Vyatipata": "व्यतीपात", "Variyan": "वरीयान", "Parigha": "परिघ", "Shiva": "शिव", "Siddha": "सिद्ध", "Sadhya": "साध्य",
    "Shubha": "शुभ", "Brahma": "ब्रह्म", "Indra": "इन्द्र", "Vaidhriti": "वैधृति",
}
KARANAS = {"Bava": "बव", "Balava": "बालव", "Kaulava": "कौलव", "Taitila": "तैतिल", "Garaja": "गर", "Vanija": "वणिज",
           "Vishti": "विष्टि", "Shakuni": "शकुनि", "Chatushpada": "चतुष्पद", "Naga": "नाग", "Kimstughna": "किंस्तुघ्न"}
# lunar months: used only before (Purnimanta) / (Amanta), after "Adhik" and in festival names, because
# Jyeshtha, Shravana and Magha are also nakshatras
MONTHS = {"Chaitra": "चैत्र", "Vaishakha": "वैशाख", "Jyeshtha": "ज्येष्ठ", "Ashadha": "आषाढ़", "Shravana": "श्रावण",
          "Bhadrapada": "भाद्रपद", "Ashwin": "आश्विन", "Kartika": "कार्तिक", "Margashirsha": "मार्गशीर्ष",
          "Pausha": "पौष", "Magha": "माघ", "Phalguna": "फाल्गुन"}
WEEKDAYS = {"Sunday": "रविवार", "Monday": "सोमवार", "Tuesday": "मंगलवार", "Wednesday": "बुधवार", "Thursday": "गुरुवार",
            "Friday": "शुक्रवार", "Saturday": "शनिवार", "Ravivara": "रविवार", "Somavara": "सोमवार",
            "Mangalavara": "मंगलवार", "Budhavara": "बुधवार", "Guruvara": "गुरुवार", "Shukravara": "शुक्रवार",
            "Shanivara": "शनिवार"}
WEEKDAY_ABBR = {"Sun": "रवि", "Mon": "सोम", "Tue": "मंगल", "Wed": "बुध", "Thu": "गुरु", "Fri": "शुक्र", "Sat": "शनि"}
CIVIL_MONTHS = {"January": "जनवरी", "February": "फ़रवरी", "March": "मार्च", "April": "अप्रैल", "May": "मई", "June": "जून",
                "July": "जुलाई", "August": "अगस्त", "September": "सितंबर", "October": "अक्टूबर", "November": "नवंबर",
                "December": "दिसंबर", "Jan": "जन॰", "Feb": "फ़र॰", "Mar": "मार्च", "Apr": "अप्रै॰", "Jun": "जून",
                "Jul": "जुला॰", "Aug": "अग॰", "Sep": "सित॰", "Oct": "अक्टू॰", "Nov": "नव॰", "Dec": "दिस॰"}
TAMIL = {"Chithirai": "चित्तिरै", "Vaikasi": "वैकासि", "Aani": "आनि", "Aadi": "आडि", "Aavani": "आवणि",
         "Purattasi": "पुरट्टासि", "Aippasi": "ऐप्पसि", "Karthigai": "कार्तिगै", "Margazhi": "मार्गऴि", "Thai": "तै",
         "Maasi": "मासि", "Panguni": "पंगुनि",
         "Thingal-kizhamai": "तिंगळ् किऴमै", "Sevvaai-kizhamai": "सेव्वाय् किऴमै", "Budhan-kizhamai": "बुधन् किऴमै",
         "Vyaazha-kizhamai": "व्याऴ किऴमै", "Velli-kizhamai": "वेळ्ळि किऴमै", "Sani-kizhamai": "शनि किऴमै",
         "Nyaayitru-kizhamai": "ञायिरु किऴमै"}
# the 60 samvatsaras, in the engine's (Tamil-calendar) spellings, in order
SAMVATSARAS = dict(zip(
    ['Prabhava', 'Vibhava', 'Sukla', 'Pramodoota', 'Prajothpatti', 'Aangirasa', 'Srimukha', 'Bhava', 'Yuva', 'Dhaatu',
     'Eswara', 'Vehudhanya', 'Pramaathi', 'Vikrama', 'Vishu', 'Chitrabaanu', 'Subaanu', 'Thaarana', 'Paarthiba', 'Viya',
     'Sarvajith', 'Sarvadhari', 'Virodhi', 'Vikruthi', 'Kara', 'Nandhana', 'Vijaya', 'Jaya', 'Manmatha', 'Dhunmuki',
     'Hevilambi', 'Vilambi', 'Vikari', 'Sarvari', 'Plava', 'Subakruth', 'Sobakruth', 'Krodhi', 'Visuvaasuva', 'Parabaava',
     'Plavanga', 'Keelaka', 'Saumya', 'Sadharana', 'Virodhikruthu', 'Paridhaabi', 'Pramaadhisa', 'Aanandha', 'Rakshasa',
     'Nala', 'Pingala', 'Kalayukthi', 'Siddharthi', 'Raudhri', 'Dunmathi', 'Dhundubhi', 'Rudhrodhgaari', 'Raktakshi',
     'Krodhana', 'Atchaya'],
    ['प्रभव', 'विभव', 'शुक्ल', 'प्रमोद', 'प्रजापति', 'आंगिरस', 'श्रीमुख', 'भाव', 'युवा', 'धाता',
     'ईश्वर', 'बहुधान्य', 'प्रमाथी', 'विक्रम', 'वृष', 'चित्रभानु', 'स्वभानु', 'तारण', 'पार्थिव', 'व्यय',
     'सर्वजित्', 'सर्वधारी', 'विरोधी', 'विकृति', 'खर', 'नंदन', 'विजय', 'जय', 'मन्मथ', 'दुर्मुख',
     'हेमलम्ब', 'विलम्ब', 'विकारी', 'शार्वरी', 'प्लव', 'शुभकृत्', 'शोभकृत्', 'क्रोधी', 'विश्वावसु', 'पराभव',
     'प्लवंग', 'कीलक', 'सौम्य', 'साधारण', 'विरोधकृत्', 'परिधावी', 'प्रमादी', 'आनंद', 'राक्षस',
     'नल', 'पिंगल', 'कालयुक्त', 'सिद्धार्थी', 'रौद्र', 'दुर्मति', 'दुन्दुभि', 'रुधिरोद्गारी', 'रक्ताक्षी',
     'क्रोधन', 'अक्षय']))
RITU = {"Vasanta": "वसंत", "Grishma": "ग्रीष्म", "Sharad": "शरद", "Hemanta": "हेमंत", "Shishira": "शिशिर",
        "Varsha Ritu": "वर्षा ऋतु", "Ritu": "ऋतु", "Uttarayan": "उत्तरायण", "Dakshinayan": "दक्षिणायन",
        "Uttar": "उत्तर", "Dakshin": "दक्षिण"}
CHOGHADIYA = {"Amrit": "अमृत", "Shubh": "शुभ", "Labh": "लाभ", "Char": "चर", "Udveg": "उद्वेग", "Rog": "रोग", "Kaal": "काल"}
YOGINIS = {"Mangala": "मंगला", "Pingala": "पिंगला", "Dhanya": "धान्या", "Bhramari": "भ्रामरी", "Bhadrika": "भद्रिका",
           "Ulka": "उल्का", "Sankata": "संकटा"}
AVAKHADA = {
    "Deva": "देव", "Manushya": "मनुष्य", "Rakshasa": "राक्षस", "Brahmin": "ब्राह्मण", "Kshatriya": "क्षत्रिय",
    "Vaishya": "वैश्य", "Shudra": "शूद्र", "Agni": "अग्नि", "Prithvi": "पृथ्वी", "Vayu": "वायु", "Jala": "जल",
    "Adi": "आदि", "Madhya": "मध्य", "Antya": "अन्त्य", "Gold": "स्वर्ण", "Silver": "रजत", "Copper": "ताम्र", "Iron": "लौह",
    "Chatushpada": "चतुष्पद", "Manava": "मानव", "Jalachara": "जलचर", "Vanachara": "वनचर", "Keeta": "कीट",
    "Ashwa": "अश्व", "Gaja": "गज", "Gau": "गौ", "Mahish": "महिष", "Marjara": "मार्जार", "Mriga": "मृग",
    "Mushak": "मूषक", "Nakul": "नकुल", "Sarpa": "सर्प", "Shwan": "श्वान", "Vanar": "वानर", "Vyaghra": "व्याघ्र",
    "Garuda": "गरुड़",
}
DEITIES = {
    "Ashwini Kumaras": "अश्विनी कुमार", "Yama": "यम", "Rudra": "रुद्र", "Aditi": "अदिति", "Brihaspati": "बृहस्पति",
    "Pitri": "पितृ", "Bhaga": "भग", "Aryaman": "अर्यमा", "Surya": "सूर्य", "Tvashta": "त्वष्टा", "Indragni": "इन्द्राग्नि",
    "Mitra": "मित्र", "Nirriti": "निऋति", "Apah": "आपः", "Vishvedeva": "विश्वेदेव", "Vishnu": "विष्णु", "Vasu": "वसु",
    "Varuna": "वरुण", "Ajaikapada": "अजैकपाद", "Ahirbudhnya": "अहिर्बुध्न्य", "Pushan": "पूषा", "Chandra": "चंद्र",
    "Kubera": "कुबेर", "Ishana": "ईशान", "Ananta": "अनंत",
    "Daya": "दया", "Megha": "मेधा", "Chhinnamasta": "छिन्नमस्ता", "Pishachini": "पिशाचिनी", "Dhumavati": "धूमावती",
    "Matangi": "मातंगी", "Bala": "बाला", "Aruna": "अरुणा", "Anala": "अनला", "Chuchchuka": "चुच्चुका", "Ghora": "घोरा",
    "Varahi": "वाराही", "Vaishnavi": "वैष्णवी", "Sita": "सीता", "Bhuvaneshi": "भुवनेशी", "Bhairavi": "भैरवी",
    "Aparajita": "अपराजिता", "Kali": "काली", "Gauri": "गौरी", "Lakshmi": "लक्ष्मी", "Vijaya": "विजया", "Vimala": "विमला",
    "Sati": "सती", "Tara": "तारा", "Jwalamukhi": "ज्वालामुखी", "Sveta": "श्वेता", "Lalita": "ललिता",
    "Bagalamukhi": "बगलामुखी", "Pratyangira": "प्रत्यंगिरा", "Shachi": "शची", "Raudri": "रौद्री", "Bhavani": "भवानी",
    "Varada": "वरदा", "Tripura": "त्रिपुरा", "Sumukhi": "सुमुखी",
    "Skanda": "स्कंद", "Parashudhara": "परशुधर", "Vishvakarma": "विश्वकर्मा", "Maya": "मय", "Antaka": "अन्तक",
    "Vrishadhvaja": "वृषध्वज", "Govinda": "गोविन्द", "Madana": "मदन", "Bhima": "भीम",
    "Marichi": "मरीचि", "Dhata": "धाता", "Yaksha": "यक्ष", "Gandharva": "गन्धर्व", "Kala": "काल",
    "Kinnara": "किन्नर", "Bhrashta": "भ्रष्ट", "Kulaghna": "कुलघ्न", "Garala": "गरल", "Vahni": "वह्नि",
    "Purishaka": "पुरीषक", "Apampati": "अपाम्पति", "Marutvan": "मरुत्वान्", "Amrita": "अमृत", "Indu": "इन्दु",
    "Mridu": "मृदु", "Komala": "कोमल", "Heramba": "हेरम्ब", "Maheshwara": "महेश्वर", "Kalinasha": "कलिनाश",
    "Kshitisha": "क्षितीश", "Kamalakara": "कमलाकर", "Mrityu": "मृत्यु", "Davagni": "दावाग्नि", "Kantaka": "कंटक",
    "Sudha": "सुधा", "Purnachandra": "पूर्णचंद्र", "Vishadagdha": "विषदग्ध", "Kulanasha": "कुलनाश",
    "Vamshakshaya": "वंशक्षय", "Utpata": "उत्पात", "Saumya": "सौम्य", "Sheetala": "शीतला",
    "Karaladamshtra": "करालदंष्ट्र", "Chandramukhi": "चंद्रमुखी", "Pravina": "प्रवीण", "Kalapavaka": "कालपावक",
    "Dandayudha": "दण्डायुध", "Nirmala": "निर्मल", "Krura": "क्रूर", "Atisheetala": "अतिशीतल", "Payodhi": "पयोधि",
    "Bhramana": "भ्रमण", "Chandrarekha": "चंद्ररेखा",
}
FESTIVALS = {
    'Adhik Jyeshtha Purnima': 'अधिक ज्येष्ठ पूर्णिमा', 'Ahoi Ashtami': 'अहोई अष्टमी', 'Akshaya Tritiya': 'अक्षय तृतीया',
    'Amavasya': 'अमावस्या', 'Anant Chaturdashi': 'अनंत चतुर्दशी',
    'Angaraki Sankashti Chaturthi': 'अंगारकी संकष्टी चतुर्थी', 'Bhai Dooj': 'भाई दूज', 'Bhauma Pradosh': 'भौम प्रदोष',
    'Buddha Purnima': 'बुद्ध पूर्णिमा', 'Chaitra Navratri begins, Gudi Padwa, Ugadi': 'चैत्र नवरात्रि आरंभ, गुड़ी पड़वा, उगादि',
    'Chhath Puja': 'छठ पूजा', 'Dattatreya Jayanti': 'दत्तात्रेय जयंती', 'Dev Deepawali': 'देव दीपावली',
    'Dhanteras': 'धनतेरस', 'Diwali, Lakshmi Puja': 'दीवाली, लक्ष्मी पूजा', 'Durga Ashtami': 'दुर्गा अष्टमी',
    'Dussehra, Vijayadashami': 'दशहरा, विजयादशमी', 'Ganesh Chaturthi': 'गणेश चतुर्थी', 'Ganga Dussehra': 'गंगा दशहरा',
    'Gangaur': 'गणगौर', 'Gita Jayanti': 'गीता जयंती', 'Govardhan Puja': 'गोवर्धन पूजा', 'Guru Purnima': 'गुरु पूर्णिमा',
    'Hanuman Jayanti': 'हनुमान जयंती', 'Hariyali Teej': 'हरियाली तीज', 'Hartalika Teej': 'हरतालिका तीज', 'Holi': 'होली',
    'Holika Dahan': 'होलिका दहन', 'Jagannath Rath Yatra': 'जगन्नाथ रथ यात्रा', 'Kajari Teej': 'कजरी तीज',
    'Kalabhairav Jayanti': 'कालभैरव जयंती', 'Karwa Chauth': 'करवा चौथ', 'Krishna Janmashtami': 'कृष्ण जन्माष्टमी',
    'Maha Navami': 'महा नवमी', 'Maha Shivaratri': 'महाशिवरात्रि', 'Makar Sankranti': 'मकर संक्रांति',
    'Masik Shivaratri': 'मासिक शिवरात्रि', 'Mauni Amavasya': 'मौनी अमावस्या', 'Nag Panchami': 'नाग पंचमी',
    'Narak Chaturdashi, Choti Diwali': 'नरक चतुर्दशी, छोटी दीवाली', 'Narasimha Jayanti': 'नृसिंह जयंती',
    'Pitru Paksha begins': 'पितृ पक्ष आरंभ', 'Pradosh Vrat': 'प्रदोष व्रत', 'Radha Ashtami': 'राधा अष्टमी',
    'Raksha Bandhan': 'रक्षा बंधन', 'Ram Navami': 'राम नवमी', 'Ratha Saptami': 'रथ सप्तमी', 'Rishi Panchami': 'ऋषि पंचमी',
    'Sakat Chauth': 'सकट चौथ', 'Sankashti Chaturthi': 'संकष्टी चतुर्थी', 'Sarva Pitru Amavasya': 'सर्व पितृ अमावस्या',
    'Shani Jayanti': 'शनि जयंती', 'Shani Pradosh': 'शनि प्रदोष', 'Sharad Navratri begins, Ghatasthapana': 'शारदीय नवरात्रि आरंभ, घटस्थापना',
    'Sharad Purnima': 'शरद पूर्णिमा', 'Sheetala Ashtami': 'शीतला अष्टमी', 'Sita Navami': 'सीता नवमी',
    'Soma Pradosh': 'सोम प्रदोष', 'Somavati Amavasya': 'सोमवती अमावस्या', 'Tulasi Vivah': 'तुलसी विवाह',
    'Vasant Panchami': 'वसंत पंचमी', 'Vat Savitri Vrat': 'वट सावित्री व्रत', 'Vinayaka Chaturthi': 'विनायक चतुर्थी',
    'Vivah Panchami': 'विवाह पंचमी', 'Sankranti': 'संक्रांति', 'Navratri': 'नवरात्रि', 'Vrat': 'व्रत', 'Vrats': 'व्रत',
    'Pradosh': 'प्रदोष', 'Gauna': 'गौण', 'Adhik': 'अधिक',
}
EKADASHI_NAMES = {
    'Papmochani': 'पापमोचनी', 'Kamada': 'कामदा', 'Varuthini': 'वरूथिनी', 'Mohini': 'मोहिनी', 'Apara': 'अपरा',
    'Nirjala': 'निर्जला', 'Yogini': 'योगिनी', 'Devshayani': 'देवशयनी', 'Kamika': 'कामिका', 'Shravana Putrada': 'श्रावण पुत्रदा',
    'Aja': 'अजा', 'Parivartini': 'परिवर्तिनी', 'Indira': 'इन्दिरा', 'Papankusha': 'पापांकुशा', 'Rama': 'रमा',
    'Devutthana': 'देवउठनी', 'Utpanna': 'उत्पन्ना', 'Mokshada': 'मोक्षदा', 'Saphala': 'सफला', 'Pausha Putrada': 'पौष पुत्रदा',
    'Shattila': 'षटतिला', 'Vijaya': 'विजया', 'Amalaki': 'आमलकी', 'Parama': 'परमा', 'Padmini': 'पद्मिनी',
}
MUHURTA = {
    "Brahma Muhurta": "ब्रह्म मुहूर्त", "Abhijit Muhurta": "अभिजित मुहूर्त", "Abhijit": "अभिजित",
    "Vijaya Muhurta": "विजय मुहूर्त", "Nishita Muhurta": "निशीथ मुहूर्त", "Nishita": "निशीथ", "Muhurta": "मुहूर्त",
    "Rahu Kaal": "राहुकाल", "Yamaganda": "यमगण्ड", "Gulika Kaal": "गुलिक काल", "Gulika": "गुलिक", "Mandi": "मांदी",
    "Dur Muhurta": "दुर्मुहूर्त", "Varjyam": "वर्ज्यम्", "Amrit Kalam": "अमृत काल", "Disha Shool": "दिशाशूल",
    "Sarvartha Siddhi Yoga": "सर्वार्थ सिद्धि योग", "Sarvartha Siddhi": "सर्वार्थ सिद्धि",
    "Amrit Siddhi Yoga": "अमृत सिद्धि योग", "Amrit Siddhi": "अमृत सिद्धि", "Ravi Yoga": "रवि योग", "Ravi": "रवि",
    "Dwipushkar Yoga": "द्विपुष्कर योग", "Dwipushkar": "द्विपुष्कर", "Tripushkar Yoga": "त्रिपुष्कर योग",
    "Tripushkar": "त्रिपुष्कर", "Choghadiya": "चौघड़िया", "Hora": "होरा", "Horas": "होरा",
    "East": "पूर्व", "West": "पश्चिम", "North": "उत्तर", "South": "दक्षिण",
}
VARGAS = {
    "Rashi": "राशि", "Rasi": "राशि", "Drekkana": "द्रेष्काण", "Chaturthamsa": "चतुर्थांश", "Panchamsa": "पंचमांश",
    "Shashthamsa": "षष्ठांश", "Saptamsa": "सप्तमांश", "Ashtamsa": "अष्टमांश", "Navamsa": "नवमांश",
    "Dasamsa": "दशमांश", "Rudramsa": "रुद्रांश", "Dwadasamsa": "द्वादशांश", "Shodasamsa": "षोडशांश",
    "Vimsamsa": "विंशांश", "Chaturvimsamsa": "चतुर्विंशांश", "Bhamsa": "भांश", "Trimsamsa": "त्रिंशांश",
    "Khavedamsa": "खवेदांश", "Akshavedamsa": "अक्षवेदांश", "Shashtyamsa": "षष्ट्यंश", "Navanavamsa": "नवनवांश",
    "Ashtottaramsa": "अष्टोत्तरांश", "Dwadas-dwadasamsa": "द्वादश-द्वादशांश", "Nadiamsa": "नाड्यंश",
    "Rashi Tulya Navamsa": "राशि तुल्य नवमांश", "Bhava Chalit": "भाव चलित", "Chandra Lagna": "चंद्र लग्न",
    "Shadvarga": "षड्वर्ग", "Saptavarga": "सप्तवर्ग", "Dashavarga": "दशवर्ग", "Shodashavarga": "षोडशवर्ग",
    "Varga": "वर्ग", "Amsa": "अंश", "Karakamsha": "कारकांश", "Vargottama": "वर्गोत्तम",
}
KARAKAS = {
    "Atmakaraka": "आत्मकारक", "Amatyakaraka": "अमात्यकारक", "Bhratrikaraka": "भ्रातृकारक", "Matrikaraka": "मातृकारक",
    "Putrakaraka": "पुत्रकारक", "Gnatikaraka": "ज्ञातिकारक", "Darakaraka": "दारकारक", "Karaka": "कारक", "Karakas": "कारक",
    "Atma": "आत्मा", "Amatya": "अमात्य", "Bhratri": "भ्रातृ", "Matri": "मातृ", "Putra": "पुत्र", "Gnati": "ज्ञाति", "Dara": "दारा",
}
KARAKA_ABBR = {"AK": "आका", "AmK": "अमाका", "BK": "भ्राका", "MK": "माका", "PK": "पुका", "GK": "ज्ञाका", "DK": "दाका"}
DIGNITY = {
    "Exalted": "उच्च", "Exaltation": "उच्च", "Debilitated": "नीच", "Own sign": "स्वराशि", "Own": "स्वगृही",
    "Moolatrikona": "मूलत्रिकोण", "Great friend": "अधिमित्र", "Friend": "मित्र", "Neutral": "सम", "Enemy": "शत्रु",
    "Great enemy": "अधिशत्रु", "Combust": "अस्त", "Retrograde": "वक्री", "retrograde": "वक्री", "Direct": "मार्गी",
    "direct": "मार्गी", "Friendship": "मैत्री",
}
BALA = {
    "Shadbala": "षड्बल", "Sthana Bala": "स्थान बल", "Dig Bala": "दिग्बल", "Kala Bala": "काल बल",
    "Chesta Bala": "चेष्टा बल", "Naisargika Bala": "नैसर्गिक बल", "Drig Bala": "दृग्बल", "Bhava Bala": "भाव बल",
    "Vimshopaka Bala": "विंशोपक बल", "Harsha Bala": "हर्ष बल", "Pancha-vargiya Bala": "पंचवर्गीय बल",
    "Pancha-vargiya": "पंचवर्गीय", "Uccha": "उच्च", "Uchcha": "उच्च", "Saptavargaja": "सप्तवर्गज",
    "Ojayugma": "ओजयुग्म", "Kendradi": "केन्द्रादि", "Natonnata": "नतोन्नत", "Tribhaga": "त्रिभाग", "Masa": "मास",
    "Vara": "वार", "Ayana": "अयन", "Yuddha": "युद्ध", "Chesta": "चेष्टा", "Naisargika": "नैसर्गिक", "Drig": "दृक्",
    "Dig": "दिक्", "Ishta Phala": "इष्ट फल", "Kashta Phala": "कष्ट फल", "Rupas": "रूप", "Virupas": "विरूप",
    "Kshetra": "क्षेत्र", "Hadda": "हद्दा", "Bala": "बल", "Sthana": "स्थान", "Kala": "काल",
}
DASHA = {
    "Vimshottari Dasha": "विंशोत्तरी दशा", "Vimshottari": "विंशोत्तरी", "Mahadasha": "महादशा",
    "Antardasha": "अंतर्दशा", "antardasha": "अंतर्दशा", "antardashas": "अंतर्दशाएँ", "Pratyantar": "प्रत्यंतर",
    "pratyantar": "प्रत्यंतर", "Chara Dasha": "चर दशा", "Yogini Dasha": "योगिनी दशा", "Mudda Dasha": "मुद्दा दशा",
    "Patyayini": "पात्यायिनी", "Dasha": "दशा", "Dashas": "दशाएँ", "dasha": "दशा", "Chara": "चर", "Yogini": "योगिनी",
}
MISC_TERMS = {
    # Pancha Pakshi (to be checked by a Hindi reader)
    "Vulture": "गिद्ध", "Owl": "उल्लू", "Crow": "कौआ", "Cock": "मुर्गा", "Peacock": "मोर",
    "Ruling": "शासन", "Eating": "भोजन", "Walking": "गमन", "Sleeping": "शयन", "Dying": "मरण",
    "Self": "स्वयं", "Friend": "मित्र", "Enemy": "शत्रु",
    "Tithi": "तिथि", "Nakshatra": "नक्षत्र", "Yoga": "योग", "Yogas": "योग", "Karana": "करण", "Paksha": "पक्ष",
    "Pada": "पाद", "pada": "पाद", "Graha": "ग्रह", "Grahas": "ग्रह", "grahas": "ग्रह", "graha": "ग्रह", "Rashis": "राशियाँ",
    "Bhava": "भाव", "Bhavas": "भाव", "bhava": "भाव", "bhavas": "भाव", "Panchang": "पंचांग", "Vedic": "वैदिक",
    "Kundli": "कुंडली", "Ayanamsa": "अयनांश", "ayanamsa": "अयनांश", "Lahiri": "लाहिड़ी", "Chitrapaksha": "चित्रपक्ष",
    "Sripati": "श्रीपति", "Jaimini": "जैमिनी", "Arudha": "आरूढ़", "Arudha Lagna": "आरूढ़ लग्न", "Upapada": "उपपद",
    "Hora Lagna": "होरा लग्न", "Ghati Lagna": "घटी लग्न", "Bhava Lagna": "भाव लग्न", "Varnada Lagna": "वर्णद लग्न",
    "Sree Lagna": "श्री लग्न", "Pranapada": "प्राणपद", "Bhrigu Bindu": "भृगु बिंदु", "Yogi": "योगी",
    "Duplicate Yogi": "सहयोगी", "Avayogi": "अवयोगी", "Dagdha Rashis": "दग्ध राशियाँ", "Dagdha": "दग्ध",
    "Maheshwara": "महेश्वर", "Ashtakavarga": "अष्टकवर्ग", "Sarvashtakavarga": "सर्वाष्टकवर्ग",
    "Bhinnashtakavarga": "भिन्नाष्टकवर्ग", "Bindus": "बिंदु", "bindus": "बिंदु", "Nadi": "नाड़ी",
    "Varshaphala": "वर्षफल", "Varsha Pravesh": "वर्ष प्रवेश", "Varsha Lagna": "वर्ष लग्न", "Varsha": "वर्ष",
    "Muntha": "मुंथा", "Varsheshwara": "वर्षेश्वर", "Tajaka": "ताजिक", "Panchadhikari": "पंचाधिकारी",
    "Panchadhikaris": "पंचाधिकारी", "Tri-rashi pati": "त्रिराशि पति", "Dina-ratri pati": "दिन-रात्रि पति",
    "Samvat": "संवत", "Vikram Samvat": "विक्रम संवत", "Saka Samvat": "शक संवत", "Saka": "शक", "Chaitradi": "चैत्रादि",
    "Kartikadi": "कार्तिकादि", "Purnimanta": "पूर्णिमांत", "Amanta": "अमांत", "Ishtkaal": "इष्टकाल",
    "Bhayat": "भयात", "Bhabhog": "भभोग", "Avakhada Chakra": "अवकहड़ा चक्र", "Naamakshar": "नामाक्षर",
    "Gana": "गण", "Yoni": "योनि", "Varna": "वर्ण", "Vashya": "वश्य", "Tatwa": "तत्व", "Paya": "पाया", "Yunja": "युंजा",
    "Hoda": "होड़ा", "Gandanta": "गंडांत", "Pushkara Amsa": "पुष्कर अंश", "Pushkara": "पुष्कर", "Mrityu bhaga": "मृत्यु भाग",
    "Tithi Shunya": "तिथि शून्य", "Shunya": "शून्य", "KP Lords": "केपी स्वामी", "Drishti": "दृष्टि", "Gola": "गोल",
    "Ghati": "घटी", "ghatis": "घटी", "Tamil": "तमिल", "Hindu": "हिंदू", "Janma": "जन्म", "Janma Nakshatra": "जन्म नक्षत्र",
    "Abhijit": "अभिजित", "Vrat": "व्रत", "Deity": "देवता", "Sidereal": "निरयन", "Gochar": "गोचर",
    "Guru": "गुरु", "Shani": "शनि", "Shukra": "शुक्र", "Budh": "बुध", "Mangal": "मंगल", "Sarva": "सर्व",
}

# Hoda / Naamakshar syllables of each nakshatra pada (Avakahada chakra), in the engine's order
HODA_DEV = [["चू", "चे", "चो", "ला"], ["ली", "लू", "ले", "लो"], ["अ", "इ", "उ", "ए"], ["ओ", "वा", "वी", "वू"],
            ["वे", "वो", "का", "की"], ["कू", "घ", "ङ", "छ"], ["के", "को", "हा", "ही"], ["हू", "हे", "हो", "डा"],
            ["डी", "डू", "डे", "डो"], ["मा", "मी", "मू", "मे"], ["मो", "टा", "टी", "टू"], ["टे", "टो", "पा", "पी"],
            ["पू", "ष", "ण", "ठ"], ["पे", "पो", "रा", "री"], ["रू", "रे", "रो", "ता"], ["ती", "तू", "ते", "तो"],
            ["ना", "नी", "नू", "ने"], ["नो", "या", "यी", "यू"], ["ये", "यो", "भा", "भी"], ["भू", "धा", "फा", "ढा"],
            ["भे", "भो", "जा", "जी"], ["जू", "जे", "जो", "घा"], ["गा", "गी", "गू", "गे"], ["गो", "सा", "सी", "सू"],
            ["से", "सो", "दा", "दी"], ["दू", "थ", "झ", "ञ"], ["दे", "दो", "चा", "ची"]]
