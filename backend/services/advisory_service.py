"""Dynamic action recommendation and multilingual heat-health advisory engine (English, Marathi, Hindi)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

LanguageCode = Literal["en", "mr", "hi"]


class AdvisoryItem(BaseModel):
    category: str
    target_group: str
    risk_level: str
    advice: str
    icon: str = "shield"


class MultilingualAdvisoryResponse(BaseModel):
    risk_level: str
    risk_score: int
    language: str
    headline: str
    summary: str
    public_guidance: list[str]
    worker_guidance: list[str]
    vulnerable_guidance: list[str]
    items: list[AdvisoryItem]


ADVISORIES_DATA: dict[str, dict[str, dict]] = {
    "EXTREME": {
        "en": {
            "headline": "CRITICAL EMERGENCY HEAT ADVISORY",
            "summary": "Dangerous thermal stress conditions detected across Pune. Immediate emergency protection protocols are active.",
            "public": [
                "Avoid all unnecessary outdoor exposure between 11:00 AM and 4:30 PM.",
                "Drink water regularly with electrolytes or oral rehydration salts (ORS).",
                "Seek immediate medical assistance at Sassoon Hospital if experiencing dizziness, confusion, or cessation of sweating.",
            ],
            "workers": [
                "Mandatory cessation of strenuous outdoor manual and construction labor during peak afternoon hours.",
                "Provide shaded cooling shelters with active ventilation and continuous cold drinking water.",
                "Implement 2-person buddy monitoring for immediate detection of heat exhaustion.",
            ],
            "vulnerable": [
                "Keep elderly citizens, young children, and bedridden individuals in well-ventilated, shaded, or air-cooled rooms.",
                "Never leave children or pets inside closed vehicles even for a minute.",
                "Apply wet towels or cold compresses to maintain comfortable body temperatures.",
            ],
        },
        "mr": {
            "headline": "अतिधोकादायक उष्णतेचा इशारा (आपत्कालीन)",
            "summary": "पुणे शहरात तीव्र उष्णतेचा ताण निर्माण झाला आहे. नागरिकांनी त्वरित खबरदारीचे उपाय योजावेत.",
            "public": [
                "सकाळी ११ ते दुपारी ४:३० दरम्यान घराबाहेर पडणे पूर्णपणे टाळा.",
                "दिवसभरात भरपूर पाणी, ओआरएस (ORS), ताक आणि लिंबू सरबत प्या.",
                "चक्कर येणे, मळमळ किंवा अस्वस्थ वाटल्यास ताबडतोब जवळच्या महापालिका दवाखान्यात किंवा ससून रुग्णालयात संपर्क साधा.",
            ],
            "workers": [
                "दुपारच्या वेळेत कडक उन्हात शारीरिक व बांधकामाचे काम त्वरित थांबवावे.",
                "कामगारांसाठी सावली, पंखे आणि पिण्याच्या पाण्याची व्यवस्था सक्तीने करा.",
                "उष्माघाताची लक्षणे दिसल्यास त्वरित प्रथमोपचार द्या.",
            ],
            "vulnerable": [
                "ज्येष्ठ नागरिक, लहान मुले आणि आजारी व्यक्तींना सावलीत व हवेशीर खोलीत ठेवा.",
                "लहान मुले व पाळीव प्राण्यांना बंद वाहनात अजिबात ठेवू नका.",
                "शरीराचे तापमान नियंत्रणात ठेवण्यासाठी थंड पाण्याच्या पट्ट्या वापरा.",
            ],
        },
        "hi": {
            "headline": "अत्यधिक गंभीर लू एवं हीटवेव चेतावनी",
            "summary": "पुणे में अत्यधिक गंभीर थर्मल तनाव दर्ज किया गया है। तुरंत आपातकालीन सुरक्षा उपायों का पालन करें।",
            "public": [
                "सुबह 11:00 बजे से शाम 4:30 बजे तक धूप में अनावश्यक बाहर निकलने से बचें।",
                "पर्याप्त मात्रा में पानी, ओआरएस (ORS) और नींबू पानी पिएं।",
                "चक्कर आना, उल्टी या अत्यधिक कमजोरी महसूस होने पर तुरंत नजदीकी अस्पताल से संपर्क करें।",
            ],
            "workers": [
                "दोपहर के समय खुले में भारी शारीरिक व निर्माण कार्य तुरंत रोकें।",
                "कार्यस्थलों पर छायादार शेड और ठंडे पेयजल की अनिवार्य व्यवस्था करें।",
                "मजदूरों की सेहत की नियमित निगरानी रखें।",
            ],
            "vulnerable": [
                "बुजुर्गों, बच्चों और बीमार व्यक्तियों को ठंडे और हवादार कमरों में रखें।",
                "बच्चों को बंद गाड़ियों में कभी अकेला न छोड़ें।",
                "शरीर को ठंडा रखने के लिए सूती कपड़े पहनें और गीले तौलिए का उपयोग करें।",
            ],
        },
    },
    "VERY_HIGH": {
        "en": {
            "headline": "SEVERE HEAT HEALTH WARNING",
            "summary": "High thermal stress indices (WBGT & UTCI) pose notable physiological risk. Limit midday outdoor exposure.",
            "public": [
                "Limit prolonged outdoor activities between 12:00 PM and 4:00 PM.",
                "Carry a water bottle and wear a wide-brimmed hat, cap, or umbrella.",
                "Opt for light, loose-fitting, light-colored cotton clothing.",
            ],
            "workers": [
                "Enforce mandatory 15-minute shaded rest breaks every hour.",
                "Ensure accessible ORS and shaded hydration kiosks at work locations.",
                "Reschedule heavy physical tasks to early morning hours.",
            ],
            "vulnerable": [
                "Check on elderly neighbors and family members twice daily.",
                "Ensure infants and toddlers stay adequately hydrated.",
            ],
        },
        "mr": {
            "headline": "तीव्र उष्णता आरोग्य इशारा",
            "summary": "शहरात उष्णतेचा निर्देशांक वाढला असून दुपारच्या वेळेत काळजी घेण्याचे आवाहन करण्यात येत आहे.",
            "public": [
                "दुपारी १२ ते ४ दरम्यान उन्हात जास्त वेळ फिरणे टाळा.",
                "बाहेर पडताना सोबत पाण्याची बाटली ठेवा आणि डोक्यावर टोपी किंवा छत्री वापरा.",
                "हलके आणि सैल सुती कपडे वापरा.",
            ],
            "workers": [
                "प्रत्येक तासाला १५ मिनिटे सावलीत विश्रांतीची सक्ती करा.",
                "कामगारांसाठी ओआरएस व पिण्याच्या पाण्याची मुबलक सोय करा.",
                "जड कामे सकाळी लवकर किंवा संध्याकाळी करा.",
            ],
            "vulnerable": [
                "घरातील ज्येष्ठ नागरिकांची विशेष काळजी घ्या आणि त्यांच्या पाण्याचे प्रमाण तपासा.",
                "लहान मुलांना थेट उन्हात खेळू देऊ नका.",
            ],
        },
        "hi": {
            "headline": "गंभीर गर्मी एवं स्वास्थ्य चेतावनी",
            "summary": "थर्मल स्ट्रेस इंडेक्स बढ़ा हुआ है। दोपहर के समय धूप में निकलने से बचें।",
            "public": [
                "दोपहर 12 से 4 बजे के बीच सीधे धूप में अधिक समय न बिताएं।",
                "पानी की बोतल साथ रखें और छाता या टोपी का प्रयोग करें।",
                "हल्के रंग के ढीले सूती कपड़े पहनें।",
            ],
            "workers": [
                "हर घंटे 15 मिनट की छायादार विश्रांति अनिवार्य करें।",
                "कामकाज की जगह पर ओआरएस और पीने के पानी की व्यवस्था रखें।",
            ],
            "vulnerable": [
                "बुजुर्गों और छोटे बच्चों को पर्याप्त पानी पिलाते रहें।",
            ],
        },
    },
    "HIGH": {
        "en": {
            "headline": "ELEVATED HEAT ADVISORY",
            "summary": "Elevated thermal conditions. Stay hydrated and take sensible sun precautions.",
            "public": [
                "Drink water regularly before feeling thirsty.",
                "Seek shade during peak sunlight hours.",
                "Wear UV-protective sunglasses and light fabrics.",
            ],
            "workers": [
                "Maintain periodic hydration and shaded recovery breaks.",
                "Avoid continuous direct sun exposure.",
            ],
            "vulnerable": [
                "Ensure vulnerable individuals stay in cool, shaded spaces.",
            ],
        },
        "mr": {
            "headline": "उष्णता दक्षता सूचना",
            "summary": "उष्णतेचा ताण वाढला आहे. पुरेसे पाणी प्या आणि सावलीचा आधार घ्या.",
            "public": [
                "तहान लागण्याची वाट न पाहता नियमित पाणी प्या.",
                "दुपारच्या उन्हात सावलीत थांबा.",
                "सुती कपडे आणि डोळ्यांचे संरक्षणासाठी चष्मा वापरा.",
            ],
            "workers": [
                "कामाच्या दरम्यान वेळोवेळी पाणी प्या आणि सावलीत विश्रांती घ्या.",
            ],
            "vulnerable": [
                "ज्येष्ठ आणि लहान मुलांना थेट उन्हापासून दूर ठेवा.",
            ],
        },
        "hi": {
            "headline": "गर्मी सतर्कता सलाह",
            "summary": "गर्मी का स्तर सामान्य से अधिक है। हाइड्रेटेड रहें और धूप से बचें।",
            "public": [
                "नियमित अंतराल पर पानी पीते रहें।",
                "दोपहर में धूप से बचने के लिए छांव का सहारा लें।",
            ],
            "workers": [
                "काम के दौरान पानी पीते रहें और बीच-बीच में आराम करें।",
            ],
            "vulnerable": [
                "बुजुर्गों और बच्चों की सेहत पर ध्यान दें।",
            ],
        },
    },
    "MODERATE": {
        "en": {
            "headline": "MODERATE HEAT CONDITIONS",
            "summary": "Normal seasonal heat conditions. Maintain regular hydration.",
            "public": [
                "Carry a water bottle when travelling across Pune.",
                "Enjoy outdoor activities with normal sun awareness.",
            ],
            "workers": ["Maintain standard hydration intervals."],
            "vulnerable": ["Ensure comfortable hydration for children and elders."],
        },
        "mr": {
            "headline": "मध्यम उष्णता स्थिती",
            "summary": "हवामानातील उष्णता मध्यम स्वरूपाची आहे. नियमित पाणी पीत राहा.",
            "public": ["प्रवासात सोबत पिण्याचे पाणी ठेवा.", "साधारण खबरदारी घेऊन दैनंदिन कामे करा."],
            "workers": ["नियमित पाणी प्या."],
            "vulnerable": ["लहान मुलांचे आणि ज्येष्ठांचे आरोग्य सांभाळा."],
        },
        "hi": {
            "headline": "मध्यम गर्मी स्थिति",
            "summary": "गर्मी का स्तर सामान्य है। नियमित पानी पीते रहें।",
            "public": ["सफर के दौरान पानी साथ रखें।"],
            "workers": ["नियमित पानी पीते रहें।"],
            "vulnerable": ["बच्चों और बुजुर्गों का ख्याल रखें।"],
        },
    },
    "LOW": {
        "en": {
            "headline": "COMFORTABLE THERMAL CONDITIONS",
            "summary": "Low thermal stress. Ideal for routine outdoor activities.",
            "public": ["Normal outdoor activities. Standard precautions."],
            "workers": ["Normal work routine."],
            "vulnerable": ["Comfortable climate."],
        },
        "mr": {
            "headline": "अनुकूल हवामान स्थिती",
            "summary": "उष्णतेचा कोणताही ताण नाही. हवामान आल्हाददायक आहे.",
            "public": ["नेहमीप्रमाणे दैनंदिन कामे करू शकता."],
            "workers": ["सर्व कामे सुरळीत सुरू ठेवा."],
            "vulnerable": ["हवामान उत्तम आहे."],
        },
        "hi": {
            "headline": "सुखद एवं सामान्य मौसम",
            "summary": "गर्मी का कोई विशेष प्रभाव नहीं है। मौसम सामान्य है।",
            "public": ["दैनिक गतिविधियां सामान्य रूप से जारी रखें।"],
            "workers": ["सामान्य कामकाज जारी रखें।"],
            "vulnerable": ["मौसम सुखद है।"],
        },
    },
}


def get_advisories(
    risk_level: str = "HIGH",
    risk_score: int = 55,
    language: LanguageCode = "en",
) -> MultilingualAdvisoryResponse:
    norm_level = risk_level.upper().replace(" ", "_")
    if norm_level not in ADVISORIES_DATA:
        norm_level = "HIGH" if risk_score >= 40 else "MODERATE"

    lang_data = ADVISORIES_DATA.get(norm_level, {}).get(language, ADVISORIES_DATA[norm_level]["en"])

    items = [
        AdvisoryItem(category="General Public", target_group="All Residents", risk_level=norm_level, advice=lang_data["public"][0], icon="users"),
        AdvisoryItem(category="Outdoor Workers", target_group="Laborers & Delivery", risk_level=norm_level, advice=lang_data["workers"][0], icon="hard-hat"),
        AdvisoryItem(category="Vulnerable Groups", target_group="Elderly & Children", risk_level=norm_level, advice=lang_data["vulnerable"][0], icon="heart-pulse"),
    ]

    return MultilingualAdvisoryResponse(
        risk_level=norm_level,
        risk_score=risk_score,
        language=language,
        headline=lang_data["headline"],
        summary=lang_data["summary"],
        public_guidance=lang_data["public"],
        worker_guidance=lang_data["workers"],
        vulnerable_guidance=lang_data["vulnerable"],
        items=items,
    )
