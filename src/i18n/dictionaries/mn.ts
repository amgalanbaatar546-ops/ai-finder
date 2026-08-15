/**
 * Mongolian dictionary — the product's native copy.
 *
 * This file is the canonical shape: the `Dictionary` type is derived from it,
 * so any other locale is checked against these keys at compile time and a
 * half-translated locale cannot build.
 *
 * Conventions
 * -----------
 *   • Text only. No JSX, no icons, no business data — those live in the
 *     components and in each feature's `content.ts`, keyed by the same ids
 *     used here, so a translator never has to touch code.
 *   • Interpolation uses `{name}` placeholders resolved by `interpolate()`.
 *     Never assemble a sentence by concatenating fragments: word order differs
 *     between Mongolian and English, and concatenation makes translation
 *     impossible.
 *   • Mongolian Cyrillic throughout. Currency is the tögrög (₮), formatted by
 *     `Intl` with the `mn-MN` tag rather than written into the copy.
 */
export const mn = {
  meta: {
    name: "AI Shopping Finder",
    tagline: "Зураг оруул. Дэлхийн хамгийн хямд үнийг ол.",
    description:
      "Дурын бүтээгдэхүүний зургийг оруулахад хиймэл оюун ухаан түүнийг шууд таньж, дэлхийн худалдааны сайтуудын үнийг харьцуулан, тээвэр, гаалийн зардлыг багтаасан нэг тодорхой үнээр Монгол дахь таны гэрт хүргэнэ.",
    keywords: [
      "хиймэл оюун худалдан авалт",
      "үнийн харьцуулалт Монгол",
      "гадаадаас захиалга Монгол",
      "Монгол руу импорт",
      "зургаар бараа хайх",
      "дэлхийн хамгийн хямд үнэ",
      "Улаанбаатар онлайн худалдан авалт",
      "гаалийн бүрдүүлэлт үйлчилгээ",
    ],
    ogHeadline: "Зураг оруул. Дэлхийн хамгийн хямд үнийг ол.",
    ogSubline:
      "Дэлхийн худалдааны сайтуудын үнийг харьцуулж, тээвэр, гаалийн хамт Монгол руу шууд захиал.",
  },

  common: {
    signIn: "Нэвтрэх",
    getStarted: "Эхлэх",
    getStartedFree: "Үнэгүй эхлэх",
    backToHome: "Нүүр хуудас руу",
    goToDashboard: "Хяналтын самбар руу",
    tryAgain: "Дахин оролдох",
    skipToContent: "Үндсэн хэсэг рүү очих",
    home: "Нүүр",
  },

  nav: {
    howItWorks: "Хэрхэн ажилладаг",
    marketplaces: "Худалдааны сайтууд",
    pricing: "Үнэ тариф",
    faq: "Түгээмэл асуулт",
  },

  header: {
    mainNavLabel: "Үндсэн цэс",
    openMenu: "Цэс нээх",
    closeMenu: "Цэс хаах",
    changeTheme: "Загвар солих",
    themeLight: "Цайвар",
    themeDark: "Бараан",
    themeSystem: "Системийн",
  },

  userMenu: {
    label: "Хэрэглэгчийн цэс",
    dashboard: "Хяналтын самбар",
    orders: "Миний захиалга",
    profile: "Хувийн мэдээлэл",
    settings: "Тохиргоо",
    adminPanel: "Админ самбар",
    signOut: "Гарах",
    signingOut: "Гарч байна…",
  },

  hero: {
    badge: "Хиймэл оюуны бүтээгдэхүүн танилт — Монголд нэвтэрлээ",
    headlineLead: "Зураг оруулаарай.",
    headlineAccent: "Бид дэлхийн хамгийн сайн үнийг олно.",
    subheadline:
      "Дэлхийн үнийг шууд харьцуулж, Монгол руу захиалаарай. Тээвэр, гааль, татвар бүгд нэг тодорхой үнэд багтсан.",
    uploadAriaLabel: "Эхлэх — бүтээгдэхүүний зураг оруулах",
    uploadTitle: "Бүтээгдэхүүний зургаа энд чирж оруулна уу",
    uploadHint: "эсвэл дарж сонгоно уу — JPG, PNG, WebP, HEIC, 8 МБ хүртэл",
    uploadPaste: "Хуулсан зургаа буулгах",
    uploadCamera: "Утсаараа зураг авах",
    primaryCta: "Хамгийн сайн үнийг олох",
    secondaryCta: "Хэрхэн ажилладгийг үзэх",
    reassurance: "Хайлт үнэгүй · Карт шаардлагагүй · Зөвхөн захиалахдаа төлнө",
    marketplacesLabel: "Хайлт хийх сайтууд",
  },

  preview: {
    productLabel: "Утасгүй чихэвч · зургаас таньсан",
    exampleBadge: "Жишээ",
    comparisonTitle: "Дэлхийн үнийн харьцуулалт",
    landedCostTitle: "Монгол дахь нийт өртөг",
    shippingSuffix: "тээвэр",
    noShipping: "Тээвэргүй",
    total: "Гэрт хүрэх нийт дүн",
    savingSuffix: "-аар дотоодоос хямд",
    stores: {
      marketplaceA: "Худалдааны сайт А",
      marketplaceB: "Худалдааны сайт Б",
      local: "Дотоодын дэлгүүр",
    },
    lines: {
      product: "Барааны үнэ",
      shipping: "Олон улсын тээвэр",
      customs: "Гаалийн татвар ба НӨАТ",
      serviceFee: "Үйлчилгээний шимтгэл",
    },
  },

  howItWorks: {
    eyebrow: "Хэрхэн ажилладаг",
    title: "Зургаас гэрийн үүд хүртэл — зургаан алхам",
    description:
      "Гадаад карт, дамжуулагчийн хаяг, гаалийн маягт хэрэггүй. Та бүтээгдэхүүнээ сонго; худалдааны сайтаас таны гэр хүртэлх бүхнийг бид хариуцна.",
    steps: {
      upload: {
        title: "Зургаа оруулна",
        description:
          "Зураг авах, дэлгэцийн зураг буулгах, эсвэл дурын зургийг чирж оруулна. Дэлгүүрийн шилэн доторх, найзын утсан дахь, сурталчилгааны зураг ч болно.",
      },
      identify: {
        title: "Хиймэл оюун бүтээгдэхүүнийг таньна",
        description:
          "Манай загвар брэнд, модель, өнгө, хэмжээг уншиж, худалдааны сайт бүрт үр дүн өгдөг хайлтын түлхүүр үгсийг үүсгэнэ.",
      },
      compare: {
        title: "Дэлхийн үнийг харьцуулна",
        description:
          "Бид олон улсын худалдааны сайтуудад зэрэг хайлт хийж, бүх үр дүнг нэг валют руу хөрвүүлдэг тул хамгийн хямд сонголт шууд харагдана.",
      },
      landedCost: {
        title: "Бодит нийт өртгийг харна",
        description:
          "Барааны үнэ, олон улсын тээвэр, гаалийн татвар, НӨАТ, үйлчилгээний шимтгэл — Монгол дахь таны үүд хүртэлх бүх зардлыг захиалахаас өмнө тооцно.",
      },
      request: {
        title: "Захиалгаа илгээнэ",
        description:
          "Таалагдсан сонголтоо баталгаажуулахад бид таны өмнөөс худалдан авна. Гадаад карт, хүлээн авах хаяг, гаалийн бичиг баримт шаардлагагүй.",
      },
      track: {
        title: "Хүргэлтээ хянана",
        description:
          "Гадаад дахь худалдан авалтаас эхлээд гаалийн бүрдүүлэлт, Улаанбаатар болон орон нутгийн хүргэлт хүртэл алхам бүрийг хянана.",
      },
    },
  },

  benefits: {
    eyebrow: "Давуу тал",
    title: "Гадаадаас худалдан авахад тулгардаг бэрхшээлгүйгээр",
    description:
      "Монголд гадаадаас бараа авахад хамгийн их саад болдог зүйлсийг бид өөрсдөө хариуцна.",
    items: {
      transparentPrice: {
        title: "Нэг үнэ, нуугдмал зардалгүй",
        description:
          "Тээвэр, гаалийн татвар, НӨАТ, манай шимтгэл захиалахаас өмнө харагдана. Таны баталсан дүн бол таны төлөх дүн.",
      },
      noForeignCard: {
        title: "Гадаад карт шаардлагагүй",
        description:
          "Бид таны өмнөөс гадаадад худалдан авч, төгрөгөөр тооцоо хийнэ. Олон улсын төлбөрийн бэрхшээл таны асуудал байхаа болино.",
      },
      customs: {
        title: "Гаалийг бид хариуцна",
        description:
          "Бид барааг ангилж, мэдүүлэг бэлтгэн, гаалийн бүрдүүлэлтийг хийнэ. Та ямар ч маягт бөглөхгүй.",
      },
      aiAccuracy: {
        title: "Бүтээгдэхүүнийг таньдаг хиймэл оюун",
        description:
          "Зургийн шинжилгээ яг тухайн модель, хувилбарыг тодорхойлдог тул та ижил барааг харьцуулна — өөр зарагчийн адилхан харагдах барааг биш.",
      },
    },
  },

  stats: {
    marketplaces: "Хайлт хийх сайт",
    countries: "Худалдан авах улс",
    aimags: "Үйлчилгээ хүрэх аймаг",
    reviewTime: "Захиалга хянах хугацаа",
  },

  marketplaces: {
    eyebrow: "Хамрах хүрээ",
    title: "Нэг хайлтаар дэлхийн худалдааны сайтуудаас",
    description:
      "Бид долоон улсын томоохон худалдааны сайтуудаас ижил бүтээгдэхүүнийг харьцуулж, бүх үнийг төгрөг рүү хөрвүүлдэг тул харьцуулалт үнэхээр адил нөхцөлд хийгдэнэ.",
    note: "Худалдааны сайтуудын холболт зөвшөөрөл авах тутам үе шаттай нэмэгдэж байна. Нээлттэй хайлтын API байхгүй сайтын хувьд манай баг гараар хайж өгнө — та бүтээгдэхүүний холбоосыг шууд илгээж болно.",
    localStores: "Дотоодын дэлгүүр",
  },

  pricing: {
    eyebrow: "Үнэ тариф",
    title: "Зөвхөн захиалахдаа л төлнө",
    description:
      "Хайлт болон үнийн харьцуулалт үнэгүй. Үйлчилгээний шимтгэл нь барааны үнийн хувиар тооцогдох бөгөөд захиалга илгээхээс өмнө бүрэн харагдана — дараа нь нэмэгдэхгүй.",
    serviceFeeLabel: "үйлчилгээний шимтгэл",
    mostPopular: "Хамгийн эрэлттэй",
    note: "Тээвэр, гаалийн татвар, импортын НӨАТ өөрийн өртгөөр тусдаа тооцогдоно. Бид эдгээр дээр нэмэлт ашиг тооцдоггүй.",
    tiers: {
      free: {
        name: "Үнэгүй",
        description: "Хааяа худалдан авалт хийдэг хүмүүст.",
        features: [
          "Хязгааргүй зургаар хайлт",
          "Дэлхийн үнийн харьцуулалт",
          "Нийт өртгийн бүрэн задаргаа",
          "Гэрт хүртэлх захиалгын хяналт",
        ],
      },
      plus: {
        name: "Плюс",
        description: "Байнга худалдан авалт хийдэг хүмүүст.",
        features: [
          "Үнэгүй багцын бүх боломж",
          "Захиалга бүрт бага шимтгэл",
          "Захиалгыг түргэвчилж хянах",
          "Үнэ буурах, дахин нөөцлөгдөх мэдэгдэл",
        ],
      },
      pro: {
        name: "Про",
        description: "Бизнес болон дахин борлуулагчдад.",
        features: [
          "Плюс багцын бүх боломж",
          "Хамгийн бага шимтгэл",
          "Бөөнөөр захиалах",
          "Тусгай хайлтын дэмжлэг",
        ],
      },
    },
  },

  testimonials: {
    eyebrow: "Үйлчлүүлэгчид",
    title: "Монголчуудын худалдан авалтад тохируулан бүтээв",
    description:
      "Улаанбаатарын байрнаас Эрдэнэтийн засварын газар хүртэл — нэг захиалгаар хүргэнэ.",
    placeholderName: "Нэр (жишээ)",
    items: [
      {
        quote:
          "Хүссэн камерын линзээ дотоодын үнээс гуравны нэгээр хямд оллоо. Гаалийн бичиг баримтыг би огт хөндөөгүй.",
        role: "Гэрэл зурагчин, Улаанбаатар",
        initials: "НЖ",
      },
      {
        quote:
          "Сэтгүүл дээрх хүрэмний зургийг авахад хэдхэн секундэд жинхэнэ бүтээгдэхүүн гарч ирэв. Нийт өртгийн тооцоо төгрөг хүртэл таарсан.",
        role: "Жижиг бизнес эрхлэгч, Дархан",
        initials: "НЖ",
      },
      {
        quote:
          "Гурван өөр улсаас сэлбэг захиалахад өмнө нь гурван дамжуулагчтай ажилладаг байсан. Одоо нэг захиалга, нэг хүргэлт болсон.",
        role: "Засварын газрын менежер, Эрдэнэт",
        initials: "НЖ",
      },
    ],
  },

  faq: {
    eyebrow: "Түгээмэл асуулт",
    title: "Асуултын хариу",
    description: "Эхний захиалгаа хийхээс өмнө мэдэх ёстой бүхэн.",
    items: {
      whoWeAre: {
        question: "Та нар эдгээр барааг өөрсдөө зардаг уу?",
        answer:
          "Үгүй. Бид жижиглэн худалдаачин биш, худалдан авалтын туслах үйлчилгээ юм. Бид ямар ч бараа нөөцлөн барьдаггүй. Та захиалгаа баталгаажуулахад бид таны сонгосон худалдааны сайтаас барааг худалдан авч, импортлон, Монголд танд хүргэнэ.",
      },
      finalPrice: {
        question: "Эцсийн үнэ хэрхэн тооцогддог вэ?",
        answer:
          "Барааны үнэ дээр олон улсын тээвэр, гаалийн татвар, импортын НӨАТ болон манай үйлчилгээний шимтгэл нэмэгдэнэ. Захиалга илгээхээс өмнө бүрэлдэхүүн тус бүрийг задлан харуулах бөгөөд таны үнийн саналд бүртгэгдсэн ханшаар төгрөг рүү хөрвүүлнэ — ингэснээр зөвшөөрсний дараа тооцоо өөрчлөгдөхгүй.",
      },
      whatAiDoes: {
        question: "Хиймэл оюун ухаан яг юу хийдэг вэ?",
        answer:
          "Таны зургийг шинжилж бүтээгдэхүүнийг тодорхойлно: брэнд, модель, өнгө, хэмжээ, материал болон итгэлцлийн оноог гаргана. Дараа нь худалдааны сайт бүрт үр дүн өгдөг хайлтын түлхүүр үгсийг үүсгэдэг бөгөөд яг энэ нь тааруулалтыг ойролцоо биш, нарийвчлалтай болгодог.",
      },
      customsAccuracy: {
        question: "Гаалийн тооцоо хэр үнэн зөв бэ?",
        answer:
          "Гаалийн татвар, НӨАТ-ыг барааны HS ангиллын дагуу Монголын гаалийн журмаар, түүнчлэн татвар ногдуулахгүй доод хязгаарыг харгалзан тооцно. Эцсийн дүнг гаалийн байгууллага тогтоодог бөгөөд бодит төлбөр манай тооцооноос зөрвөл бараа гаалиас гарахаас өмнө бид танд мэдэгдэнэ.",
      },
      deliveryTime: {
        question: "Хүргэлт хэр удах вэ?",
        answer:
          "Худалдан авсан улс болон тээврийн хэлбэрээс шалтгаална. Хятадаас агаарын тээвэр ихэвчлэн нэгээс хоёр долоо хоног; далай, төмөр замын тээвэр хямд боловч удаан. Үнийн санал бүрт хүргэлтийн урьдчилсан хугацааг баталгаажуулахаас өмнө харуулна.",
      },
      damaged: {
        question: "Бараа эвдэрсэн эсвэл захиалсанаас өөр ирвэл яах вэ?",
        answer:
          "Зурагтай нь хамт манай дэмжлэгийн багт хандана уу. Худалдан авалт манай нэр дээр хийгдсэн тул бид гадаадын худалдааны сайттай маргааныг таны өмнөөс шийдвэрлэж, буцаалтын бодлогын дагуу мөнгийг буцаах эсвэл дахин захиална.",
      },
      otherMarketplace: {
        question: "Танай жагсаалтад байхгүй сайтаас захиалж болох уу?",
        answer:
          "Холбоосоо илгээгээрэй. Тухайн зарагч манай гадаад дахь агуулах руу хүргэдэг бөгөөд уг барааг Монгол руу импортлох нь хууль зөрчихгүй бол бид ихэвчлэн худалдан авч чадна.",
      },
      membership: {
        question: "Гишүүнчлэлийн төлбөр байдаг уу?",
        answer:
          "Үгүй. Хайлт болон үнийн харьцуулалт үнэгүй. Бид зөвхөн та захиалга илгээх үед үйлчилгээний шимтгэл авдаг бөгөөд төлбөртэй гишүүнчлэл нь байнгын үйлчлүүлэгчдийн шимтгэлийг бууруулдаг.",
      },
    },
  },

  cta: {
    title: "Хүссэн зүйлээ ол. Байх ёстой үнээр нь.",
    description:
      "Эхний зургаа оруулаад дэлхийн үнийг хэдхэн секундэд хараарай. Хайлт үнэгүй — зөвхөн захиалахаар шийдсэн үедээ л төлнө.",
  },

  footer: {
    tagline: "Улаанбаатар болон Монгол Улсын 21 аймагт үйлчилнэ.",
    rightsReserved: "Бүх эрх хуулиар хамгаалагдсан.",
    disclaimer:
      "Бид жижиглэн худалдаачин биш, худалдан авалтын туслах үйлчилгээ юм. Бид таны өмнөөс гуравдагч этгээдийн худалдааны сайтуудаас бараа худалдан авдаг. Үнэ болон бэлэн байдал нь захиалга баталгаажих хүртэл урьдчилсан тооцоо болно.",
    groups: {
      product: {
        title: "Бүтээгдэхүүн",
        howItWorks: "Хэрхэн ажилладаг",
        marketplaces: "Худалдааны сайтууд",
        pricing: "Үнэ тариф",
        trackOrder: "Захиалга хянах",
      },
      company: {
        title: "Компани",
        about: "Бидний тухай",
        contact: "Холбоо барих",
        careers: "Ажлын байр",
      },
      legal: {
        title: "Эрх зүй",
        terms: "Үйлчилгээний нөхцөл",
        privacy: "Нууцлалын бодлого",
        customs: "Гааль ба татвар",
        refunds: "Буцаалтын бодлого",
      },
    },
  },

  auth: {
    panelHeadline: "Зураг оруул. Дэлхийн хамгийн хямд үнийг ол.",
    panelSubline: "Монгол руу шууд захиал — тээвэр, гааль, татвар бүгд нэг тодорхой үнэд багтсан.",
    legalPrefix: "Үргэлжлүүлснээр та манай",
    legalTerms: "Үйлчилгээний нөхцөл",
    legalAnd: "болон",
    legalPrivacy: "Нууцлалын бодлого",
    legalSuffix: "-г зөвшөөрч байна.",

    signIn: {
      metaTitle: "Нэвтрэх",
      metaDescription: "Захиалга болон хадгалсан бүтээгдэхүүнээ хянахын тулд нэвтэрнэ үү.",
      title: "Тавтай морил",
      description: "Захиалга илгээх, хүргэлтээ хянах, бүтээгдэхүүн хадгалахын тулд нэвтэрнэ үү.",
      google: "Google-ээр үргэлжлүүлэх",
      github: "GitHub-ээр үргэлжлүүлэх",
      divider: "эсвэл",
      emailLabel: "И-мэйл хаяг",
      emailPlaceholder: "ta@example.com",
      emailSubmit: "И-мэйлээр үргэлжлүүлэх",
      sentTitle: "И-мэйлээ шалгана уу",
      sentDescription:
        "Бид {email} хаяг руу нэвтрэх холбоос илгээлээ. 10 минутын дараа хүчингүй болно.",
      useAnotherEmail: "Өөр хаяг ашиглах",
    },

    verifyRequest: {
      metaTitle: "И-мэйлээ шалгана уу",
      title: "И-мэйлээ шалгана уу",
      description:
        "Бид танд нэвтрэх холбоос илгээлээ. Энэ төхөөрөмж дээрээ нээж үргэлжлүүлнэ үү — холбоос 10 минутын дараа хүчингүй болох ба зөвхөн нэг удаа ашиглагдана.",
      spamHint: "Ирээгүй юу? Спам хавтсаа шалгах эсвэл шинэ холбоос хүсээрэй.",
      backToSignIn: "Нэвтрэх хуудас руу буцах",
    },

    error: {
      metaTitle: "Нэвтрэхэд алдаа гарлаа",
      configuration: {
        title: "Нэвтрэх үйлчилгээ түр боломжгүй байна",
        description:
          "Манай талд тохиргооны алдаа гарлаа. Багт мэдэгдсэн тул хэсэг хүлээгээд дахин оролдоно уу.",
      },
      accessDenied: {
        title: "Таныг нэвтрүүлж чадахгүй байна",
        description:
          "Энэ бүртгэл одоогоор үйлчилгээнд хандах боломжгүй байна. Алдаа гэж үзвэл дэмжлэгийн багт хандаарай, бид шалгаж өгнө.",
      },
      verification: {
        title: "Холбоосын хугацаа дууссан байна",
        description:
          "Нэвтрэх холбоос 10 минутын дараа хүчингүй болох ба зөвхөн нэг удаа ашиглагдана. Шинэ холбоос хүсэж үргэлжлүүлнэ үү.",
      },
      default: {
        title: "Алдаа гарлаа",
        description: "Таны нэвтрэлтийг гүйцээж чадсангүй. Дахин оролдоно уу.",
      },
    },
  },

  dashboard: {
    metaTitle: "Хяналтын самбар",
    metaDescription: "Захиалга, хайлтын түүх, хадгалсан бүтээгдэхүүнээ нэг дор хянана.",
    greeting: "Сайн байна уу, {name}",
    greetingAnonymous: "Тавтай морил",
    signedInAs: "Та {email} хаягаар нэвтэрсэн байна.",
    accountTitle: "Бүртгэлийн мэдээлэл",
    accountEmail: "И-мэйл",
    accountRole: "Эрх",
    accountTier: "Гишүүнчлэл",
    roles: {
      CUSTOMER: "Худалдан авагч",
      STAFF: "Ажилтан",
      ADMIN: "Админ",
    },
    tiers: {
      FREE: "Үнэгүй",
      PLUS: "Plus",
      PRO: "Pro",
    },
    // The dashboard's real surfaces are Phase 4. Listing them as "not built
    // yet" is the same honesty the marketplace registry applies to adapters —
    // an empty panel that looks broken is worse than one that says why.
    upcomingTitle: "Удахгүй нэмэгдэнэ",
    upcomingDescription: "Эдгээр хэсэг хараахан бэлэн болоогүй байна. Бэлэн болмогц энд гарч ирнэ.",
    upcoming: {
      wishlist: "Хадгалсан бүтээгдэхүүн",
      addresses: "Хүргэлтийн хаяг",
      notifications: "Мэдэгдэл",
    },

    nav: {
      overview: "Тойм",
      search: "Зургаар хайх",
      popular: "Эрэлттэй бараа",
      orders: "Захиалга",
      profile: "Хувийн мэдээлэл",
    },

    quickActions: {
      title: "Юунаас эхлэх вэ",
      searchTitle: "Зургаа оруулаад бараагаа олуул",
      searchDescription:
        "Бүтээгдэхүүний зураг оруулахад хиймэл оюун брэнд, модель, хэмжээг таньж, худалдааны сайтад хайх түлхүүр үг үүсгэнэ.",
      popularTitle: "Эрэлттэй барааг үзэх",
      popularDescription: "Сүүлийн 30 хоногт хамгийн их захиалагдсан бараанууд.",
    },
  },

  photoSearch: {
    metaTitle: "Зургаар хайх",
    metaDescription:
      "Бүтээгдэхүүний зураг оруулахад хиймэл оюун ухаан түүнийг танин, худалдааны сайтад хайх мэдээллийг бэлтгэнэ.",
    title: "Зургаа оруулаарай",
    description:
      "Бүтээгдэхүүн тод харагдсан нэг зураг оруулна уу. Хиймэл оюун брэнд, модель, материал, хэмжээг уншиж, гаалийн ангилал болон тээврийн жинг тооцоолно.",

    dropzoneTitle: "Зургаа энд чирж оруулна уу",
    dropzoneHint: "эсвэл дарж сонгоно уу — JPG, PNG, WebP, HEIC, 8 МБ хүртэл",
    changeImage: "Өөр зураг сонгох",
    removeImage: "Зургийг хасах",
    hintLabel: "Нэмэлт тайлбар",
    hintPlaceholder: "Жишээ: эмэгтэй гутал, 38-р хэмжээ",
    hintDescription: "Заавал биш. Барааны талаар мэдэх зүйлээ бичвэл таних нарийвчлал сайжирна.",
    submit: "Бүтээгдэхүүнийг таних",
    preparing: "Зургийг бэлтгэж байна…",
    analysing: "Хиймэл оюун зургийг уншиж байна…",
    analysingHint: "Ихэвчлэн 3-5 секунд.",
    startOver: "Шинэ зураг оруулах",

    resultTitle: "Таних үр дүн",
    confidenceLabel: "Итгэлцлийн түвшин",
    lowConfidenceTitle: "Итгэлцлийн түвшин бага байна",
    lowConfidenceDescription:
      "Хиймэл оюун энэ бүтээгдэхүүнийг бүрэн итгэлтэй танисангүй. Илүү тод, ойрын зураг оруулбал үр дүн сайжирна.",

    fields: {
      brand: "Брэнд",
      model: "Модель",
      category: "Ангилал",
      color: "Өнгө",
      size: "Хэмжээ",
      material: "Материал",
      condition: "Байдал",
      gtin: "Бар код",
      hsCode: "Гаалийн код",
      estimatedPrice: "Гадаадын жишиг үнэ",
      weight: "Тээврийн жин",
      dimensions: "Хэмжээс",
    },
    specificationsTitle: "Үзүүлэлт",

    marketplacesTitle: "Үнийн харьцуулалт",
    marketplacesDescription:
      "Монголд хүргэгдэх эцсийн үнээр эрэмбэлэв. Бараа, олон улсын тээвэр, гаалийн татвар, НӨАТ, манай шимтгэл бүгд орсон.",
    marketplacesQueryLabel: "Хайх түлхүүр үг",
    comparing: "Худалдааны сайтуудаас үнэ хайж байна…",
    /* Two keys were removed here rather than left unused. `marketplacesPriceNote`
       told the customer prices are not compared automatically, which stopped
       being true when the eBay and Rakuten adapters landed. `compareAction`
       labelled a button that gated the comparison behind a second click, which
       the comparison no longer needs — it runs on its own. Stale copy is worse
       than none, and an unused dictionary key is copy waiting to be revived by
       mistake. */
    compareAgain: "Үнийг шинэчлэх",

    /** Empty is different from broken. This is the "nobody stocks it" case. */
    offersEmptyTitle: "Тохирох бараа олдсонгүй",
    offersEmptyDescription:
      "Холбогдсон сайтуудаас энэ түлхүүр үгээр бараа олдсонгүй. Богино эсвэл өөр үгээр дахин хайж үзнэ үү.",

    /** Shown per card. `{days}` is filled by `interpolate`. */
    offerDeliveryEstimate: "Хүргэлт ойролцоогоор {days}",
    offerFrom: "-с эхлэн",
    offerListPrice: "Сайтын үнэ",
    offerSeller: "Худалдагч",
    offerBreakdownToggle: "Задаргаа",
    offerSelect: "Үүнийг захиалах",
    offerCheapest: "Хамгийн хямд",
    offerVolumetric: "Эзлэхүүнээр тооцов",

    breakdown: {
      item: "Барааны үнэ",
      internationalShipping: "Олон улсын тээвэр",
      customsDuty: "Гаалийн татвар",
      importVat: "Импортын НӨАТ",
      serviceFee: "Үйлчилгээний шимтгэл",
      total: "Нийт",
    },

    /** A card we could not total. Each reason is actionable by somebody — the
     *  customer, or us — and saying which keeps a gap from reading as a bug. */
    offerNoQuote: "Эцсийн үнэ тооцоолох боломжгүй",
    offerGaps: {
      NO_WEIGHT: "Барааны жин тодорхойгүй тул тээврийн үнэ гарахгүй байна.",
      NO_FX_RATE: "Энэ валютын ханш одоогоор алга байна.",
      NO_SHIPPING_LANE: "Энэ улсаас Монгол руу тээврийн тариф тохируулаагүй байна.",
      NO_CUSTOMS_RULE: "Гаалийн татварын дүрэм тохируулаагүй байна.",
      NO_FEE_TIER: "Шимтгэлийн шатлал тохируулаагүй байна.",
    },

    /** `{count}` marketplaces answered with an error rather than with nothing. */
    offersUnavailable: "{names}-с үнэ авч чадсангүй.",
    /** Named rather than omitted: a short list that looks complete is worse. */
    offersNotSearched: "Дараах сайтуудыг шалгаагүй: {names}.",
    /** Disclosed because a tögrög figure is only as fresh as the rate behind it. */
    fxNote: "Ханш: 1 ам.доллар = {rate}₮ ({date}).",
    /** Only on cards whose marketplace did not publish its own shipping cost. */
    offerShippingIncomplete:
      "Тухайн сайтын дотоодын хүргэлтийн үнэ ил болоогүй тул эцсийн дүн нэмэгдэж болно.",

    queriesTitle: "Худалдааны сайтад хайх түлхүүр үг",
    /** The comparison above is automatic now; these are for the marketplaces it
     *  cannot reach — Taobao and Temu publish no API and never will for us. */
    queriesDescription:
      "Дээрх харьцуулалтад ороогүй сайтууд дээр өөрөө хайхыг хүсвэл эдгээр түлхүүр үгийг хуулж ашиглана уу.",
    copy: "Хуулах",
    copied: "Хууллаа",

    conditions: {
      NEW: "Шинэ",
      OPEN_BOX: "Задалсан",
      REFURBISHED: "Сэргээсэн",
      USED: "Хэрэглэсэн",
      UNKNOWN: "Тодорхойгүй",
    },

    disabledTitle: "Зураг таних үйлчилгээ тохируулагдаагүй байна",
    disabledDescription:
      "Хиймэл оюуны түлхүүр тохируулаагүй тул энэ боломж түр идэвхгүй байна. Админтай холбогдоно уу.",
  },

  popular: {
    metaTitle: "Эрэлттэй бараа",
    metaDescription: "Сүүлийн 30 хоногт хамгийн их захиалагдсан бүтээгдэхүүнүүд.",
    title: "Сүүлийн 30 хоногийн эрэлт",
    description:
      "Манай хэрэглэгчид сүүлийн 30 хоногт хамгийн их захиалсан {limit} бараа. Цуцлагдсан, буцаагдсан захиалгыг тооцохгүй.",
    rank: "№",
    product: "Бараа",
    orders: "Захиалга",
    units: "Ширхэг",
    lowestPrice: "Хамгийн бага үнэ",
    emptyTitle: "Одоогоор эрэмбэлэх өгөгдөл алга",
    emptyDescription:
      "Энэ жагсаалт манай платформоор баталгаажсан бодит захиалгаас бүрддэг. Эхний захиалгууд орж ирмэгц энд автоматаар гарч ирнэ.",
    emptyNote:
      "Гадаадын сайтуудын борлуулалтын жагсаалтыг шууд татах нийтийн API байхгүй тул зохиомол тоо харуулахгүй.",
  },

  orders: {
    metaTitle: "Миний захиалга",
    metaDescription: "Илгээсэн захиалгуудаа хянаж, төлөв байдлыг нь харна.",
    title: "Миний захиалга",
    description: "Илгээсэн бүх захиалга, тэдгээрийн одоогийн төлөв.",
    orderNumber: "Захиалгын дугаар",
    itemCount: "{count} бараа",
    total: "Нийт дүн",
    placedAt: "Илгээсэн",
    estimatedDelivery: "Хүргэх хугацаа",
    emptyTitle: "Танд одоогоор захиалга алга",
    emptyDescription:
      "Зургаар бүтээгдэхүүн хайж эхлээрэй. Захиалга илгээх боломж удахгүй нэмэгдэнэ.",
    emptyCta: "Зургаар хайх",

    statuses: {
      PENDING: "Хүлээгдэж буй",
      APPROVED: "Баталгаажсан",
      REJECTED: "Татгалзсан",
      WAITING_PAYMENT: "Төлбөр хүлээж буй",
      PURCHASED: "Худалдан авсан",
      WAREHOUSE: "Агуулахад",
      INTERNATIONAL_SHIPPING: "Олон улсын тээвэрт",
      CUSTOMS_CLEARANCE: "Гаалийн бүрдүүлэлтэд",
      DOMESTIC_DELIVERY: "Дотоодын хүргэлтэд",
      COMPLETED: "Дууссан",
      CANCELLED: "Цуцалсан",
      REFUNDED: "Буцаан олгосон",
    },

    paymentStatuses: {
      UNPAID: "Төлөгдөөгүй",
      PARTIALLY_PAID: "Хэсэгчлэн төлсөн",
      PAID: "Төлсөн",
      REFUNDED: "Буцаасан",
      FAILED: "Амжилтгүй",
    },
  },

  profile: {
    metaTitle: "Хувийн мэдээлэл",
    metaDescription: "Нэр, утас, хэлний тохиргоогоо шинэчилнэ.",
    title: "Хувийн мэдээлэл",
    description: "Захиалгын баталгаажуулалт болон хүргэлтэд ашиглагдах мэдээлэл.",

    detailsTitle: "Үндсэн мэдээлэл",
    nameLabel: "Нэр",
    namePlaceholder: "Таны нэр",
    phoneLabel: "Утасны дугаар",
    phonePlaceholder: "9911 2233",
    phoneDescription: "Хүргэлтийн үед холбогдоход ашиглана.",
    localeLabel: "Хэл",
    emailLabel: "И-мэйл",
    emailLocked: "И-мэйл хаягийг нэвтрэлтэд ашигладаг тул энд өөрчлөх боломжгүй.",
    save: "Хадгалах",
    saved: "Хадгаллаа",

    preferencesTitle: "Мэдэгдэл",
    notifyByEmail: "И-мэйлээр мэдэгдэх",
    notifyByEmailDescription: "Захиалгын төлөв өөрчлөгдөх бүрд и-мэйл илгээнэ.",
    notifyInApp: "Сайт дээр мэдэгдэх",
    notifyInAppDescription: "Хяналтын самбар дээр мэдэгдэл харуулна.",
    marketingOptIn: "Урамшуулал, мэдээ хүлээн авах",
    marketingOptInDescription: "Хямдрал болон шинэ боломжийн талаар хааяа мэдээлнэ.",

    accountTitle: "Бүртгэлийн төлөв",
    memberSince: "Бүртгүүлсэн",
  },

  notFound: {
    title: "Энэ хуудас олдсонгүй",
    description:
      "Холбоос эвдэрсэн эсвэл хуудас шилжсэн байж болзошгүй. Илүү сайн үнэ хайх руугаа буцъя.",
  },

  errorPage: {
    title: "Алдаа гарлаа",
    description:
      "Гэнэтийн алдаа энэ хуудсыг тасаллаа. Алдааг бүртгэсэн бөгөөд дахин оролдоход ихэвчлэн засарна.",
    referenceLabel: "Дугаар:",
  },

  email: {
    layout: {
      footerTagline: "дэлхийн худалдаа, Монголд хүргэнэ.",
      supportPrefix: "Асуулт байна уу? Энэ и-мэйлд хариу бичих эсвэл",
      supportSuffix: "хаягаар холбогдоно уу.",
    },
    magicLink: {
      subject: "Таны нэвтрэх холбоос",
      preview: "Таны нэвтрэх холбоос бэлэн боллоо",
      heading: "Бүртгэлдээ нэвтрэх",
      body: "Доорх товчийг дарж {email} хаягаар нэвтэрнэ үү. Энэ холбоос {minutes} минутын дараа хүчингүй болох ба зөвхөн нэг удаа ашиглагдана.",
      button: "Нэвтрэх",
      fallback: "Товч ажиллахгүй бол доорх хаягийг хөтчийн хаягийн мөрөнд хуулна уу:",
      ignore:
        "Та үүнийг хүсээгүй юу? Энэ и-мэйлийг үл тоомсорлож болно — дээрх холбоосгүйгээр таны бүртгэлд хэн ч нэвтэрч чадахгүй.",
    },
  },

  validation: {
    emailInvalid: "И-мэйл хаягаа зөв оруулна уу.",
    emailTooLong: "И-мэйл хаяг хэт урт байна.",
    invalidRedirect: "Буруу шилжих хаяг.",
    checkFields: "Тэмдэглэсэн талбаруудаа шалгана уу.",
    imageRequired: "Зураг сонгоно уу.",
    imageTooLarge: "Зураг 8 МБ-аас хэтэрч болохгүй.",
    imageInvalid: "Зургийн өгөгдөл гэмтэлтэй байна. Дахин сонгоно уу.",
    imageUnsupportedType: "Зөвхөн JPG, PNG, WebP, HEIC хэлбэрийн зураг дэмжинэ.",
    imageUnreadable: "Энэ файлыг уншиж чадсангүй. Өөр зураг сонгоно уу.",
    hintTooLong: "Тайлбар 200 тэмдэгтээс хэтэрч болохгүй.",
    nameTooLong: "Нэр хэт урт байна.",
    phoneInvalid: "Утасны дугаараа зөв оруулна уу.",
  },

  errors: {
    unauthorized: "Үүнийг хийхийн тулд нэвтэрсэн байх шаардлагатай.",
    forbidden: "Танд үүнийг хийх эрх байхгүй байна.",
    notFound: "Хүсэлт олдсонгүй.",
    conflict: "Энэ үйлдэл одоогийн төлөвтэй зөрчилдөж байна.",
    rateLimited: "Хэт олон хүсэлт илгээлээ. Түр хүлээнэ үү.",
    external: "Гадаад үйлчилгээ түр боломжгүй байна.",
    notImplemented: "Энэ боломж хараахан бэлэн болоогүй байна.",
    emailSendFailed: "Нэвтрэх холбоосыг илгээж чадсангүй. Дахин оролдоно уу.",
    aiUnavailable:
      "Зураг таних үйлчилгээ түр боломжгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.",
    aiUnrecognised:
      "Зурган дээрх бүтээгдэхүүнийг таньж чадсангүй. Бүтээгдэхүүн тод харагдах өөр зураг оруулна уу.",
    aiImageRejected:
      "Энэ зургийг боловсруулах боломжгүй байна. Зөвхөн бүтээгдэхүүн харагдах өөр зураг оруулна уу.",
    aiImageTooLarge: "Зургийн хэмжээ хэтэрсэн байна. 8 МБ-аас бага зураг оруулна уу.",
    aiDailyLimitReached:
      "Өнөөдрийн үнэгүй хайлтын эрх дууслаа. Маргааш дахин оролдох эсвэл багцаа ахиулна уу.",
    /** One marketplace failed, not the search. The comparison still shows the
     *  sites that did answer, so this names a partial gap rather than an error
     *  the customer must act on. */
    marketplaceUnavailable:
      "Зарим худалдааны сайтаас үнэ авч чадсангүй. Үлдсэн үр дүнг доор харууллаа.",
    /** Without a rate there is no tögrög figure, so this blocks the whole
     *  comparison rather than degrading one row of it. */
    fxUnavailable:
      "Валютын ханш түр авах боломжгүй байна. Хэсэг хугацааны дараа дахин оролдоно уу.",
    /** No shipping band, customs rule or fee tier matched. A reference-data gap,
     *  not something the customer did — so it never blames them for it. */
    quoteUnavailable:
      "Энэ бараанд хүргэлтийн үнэ тооцоолох боломжгүй байна. Бид тохиргоог шалгаж байна.",
    /** The request never reached a handler: connection dropped, or the body was
     *  refused before any application code ran. Distinct from `aiUnavailable`,
     *  which means the model itself answered badly. */
    requestFailed: "Хүсэлтийг илгээж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу.",
    generic: "Алдаа гарлаа. Дахин оролдоно уу.",
  },
} as const;

/**
 * The canonical dictionary shape. Every other locale is typed against this, so
 * a missing or misspelled key fails the build rather than rendering blank text.
 */
export type Dictionary = typeof mn;
