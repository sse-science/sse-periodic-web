import type { MnemonicRecord } from "./types";

export const SEED_MNEMONICS: Array<Omit<MnemonicRecord, "id" | "updatedAt">> = [
  {
    "slug": "group-1-alkali",
    "title": "Group 1 — Alkali Metals (s-Block)",
    "subtitle": "H, Li, Na, K, Rb, Cs, Fr · Valence: ns¹ · Highly reactive +1 metals",
    "groupTag": "s-block",
    "color": "#ecbe59",
    "hinglishPhrase": "Ha Li Na Ki Rab Se Fariyad",
    "englishPhrase": "Highly Likely Naughty Kids Rub Cats' Fur",
    "tip": "Remember Hydrogen (H) is a nonmetal sitting atop Group 1; Li to Fr are true alkali metals.",
    "sortOrder": 10,
    "parts": [
      {
        "z": 1,
        "symbol": "H",
        "cue": "Ha",
        "englishCue": "Highly"
      },
      {
        "z": 3,
        "symbol": "Li",
        "cue": "Li",
        "englishCue": "Likely"
      },
      {
        "z": 11,
        "symbol": "Na",
        "cue": "Na",
        "englishCue": "Naughty"
      },
      {
        "z": 19,
        "symbol": "K",
        "cue": "Ki",
        "englishCue": "Kids"
      },
      {
        "z": 37,
        "symbol": "Rb",
        "cue": "Rab",
        "englishCue": "Rub"
      },
      {
        "z": 55,
        "symbol": "Cs",
        "cue": "Se",
        "englishCue": "Cats'"
      },
      {
        "z": 87,
        "symbol": "Fr",
        "cue": "Fariyad",
        "englishCue": "Fur"
      }
    ]
  },
  {
    "slug": "group-2-alkaline-earth",
    "title": "Group 2 — Alkaline Earth Metals (s-Block)",
    "subtitle": "Be, Mg, Ca, Sr, Ba, Ra · Valence: ns² · Common oxidation state +2",
    "groupTag": "s-block",
    "color": "#dee955",
    "hinglishPhrase": "Beta Maange Car Scooter Baap Raazi",
    "englishPhrase": "Bearded Muggers Came Straight Back Rapidly",
    "tip": "All Group 2 elements have a completely filled s-subshell (ns²) and are diamagnetic in their ground state.",
    "sortOrder": 20,
    "parts": [
      {
        "z": 4,
        "symbol": "Be",
        "cue": "Beta",
        "englishCue": "Bearded"
      },
      {
        "z": 12,
        "symbol": "Mg",
        "cue": "Maange",
        "englishCue": "Muggers"
      },
      {
        "z": 20,
        "symbol": "Ca",
        "cue": "Car",
        "englishCue": "Came"
      },
      {
        "z": 38,
        "symbol": "Sr",
        "cue": "Scooter",
        "englishCue": "Straight"
      },
      {
        "z": 56,
        "symbol": "Ba",
        "cue": "Baap",
        "englishCue": "Back"
      },
      {
        "z": 88,
        "symbol": "Ra",
        "cue": "Raazi",
        "englishCue": "Rapidly"
      }
    ]
  },
  {
    "slug": "group-13-boron",
    "title": "Group 13 — Boron Family (p-Block)",
    "subtitle": "B, Al, Ga, In, Tl, Nh · Valence: ns² np¹ · +3 (+1 inert pair down group)",
    "groupTag": "p-block",
    "color": "#3aefb6",
    "hinglishPhrase": "Baingan Aloo Gajar In Thaila (Nahi)",
    "englishPhrase": "Bears Always Give In To Naps",
    "tip": "Down the group, the +1 oxidation state becomes increasingly stable due to the Inert Pair Effect (Tl⁺ > Tl³⁺).",
    "sortOrder": 30,
    "parts": [
      {
        "z": 5,
        "symbol": "B",
        "cue": "Baingan",
        "englishCue": "Bears"
      },
      {
        "z": 13,
        "symbol": "Al",
        "cue": "Aloo",
        "englishCue": "Always"
      },
      {
        "z": 31,
        "symbol": "Ga",
        "cue": "Gajar",
        "englishCue": "Give"
      },
      {
        "z": 49,
        "symbol": "In",
        "cue": "In",
        "englishCue": "In"
      },
      {
        "z": 81,
        "symbol": "Tl",
        "cue": "Thaila",
        "englishCue": "To"
      },
      {
        "z": 113,
        "symbol": "Nh",
        "cue": "Nahi",
        "englishCue": "Naps"
      }
    ]
  },
  {
    "slug": "group-14-carbon",
    "title": "Group 14 — Carbon Family (p-Block)",
    "subtitle": "C, Si, Ge, Sn, Pb, Fl · Valence: ns² np² · Nonmetal → Metalloids → Metals",
    "groupTag": "p-block",
    "color": "#4cddf3",
    "hinglishPhrase": "Kahe Sita Ji Suno Prabhu (Flerovium)",
    "englishPhrase": "Can Silly Germans Snatch Public Flags?",
    "tip": "Catenation peaks at Carbon (C >> Si > Ge ≈ Sn) and Pb²⁺ is more stable than Pb⁴⁺ due to the inert pair effect.",
    "sortOrder": 40,
    "parts": [
      {
        "z": 6,
        "symbol": "C",
        "cue": "Kahe",
        "englishCue": "Can"
      },
      {
        "z": 14,
        "symbol": "Si",
        "cue": "Sita",
        "englishCue": "Silly"
      },
      {
        "z": 32,
        "symbol": "Ge",
        "cue": "Ji",
        "englishCue": "Germans"
      },
      {
        "z": 50,
        "symbol": "Sn",
        "cue": "Suno",
        "englishCue": "Snatch"
      },
      {
        "z": 82,
        "symbol": "Pb",
        "cue": "Prabhu",
        "englishCue": "Public"
      },
      {
        "z": 114,
        "symbol": "Fl",
        "cue": "Fl",
        "englishCue": "Flags"
      }
    ]
  },
  {
    "slug": "group-15-pnictogens",
    "title": "Group 15 — Nitrogen Family / Pnictogens (p-Block)",
    "subtitle": "N, P, As, Sb, Bi, Mc · Valence: ns² np³ · Half-filled p³ stability",
    "groupTag": "p-block",
    "color": "#52ee61",
    "hinglishPhrase": "Nana Patekar Aishwarya Sab Bindaas (Mc)",
    "englishPhrase": "New Police Assign Subordinate Big Macs",
    "tip": "Half-filled np³ gives Group 15 unusually high 1st ionization enthalpy — even higher than Group 16 in the same period!",
    "sortOrder": 50,
    "parts": [
      {
        "z": 7,
        "symbol": "N",
        "cue": "Nana",
        "englishCue": "New"
      },
      {
        "z": 15,
        "symbol": "P",
        "cue": "Patekar",
        "englishCue": "Police"
      },
      {
        "z": 33,
        "symbol": "As",
        "cue": "Aishwarya",
        "englishCue": "Assign"
      },
      {
        "z": 51,
        "symbol": "Sb",
        "cue": "Sab",
        "englishCue": "Subordinate"
      },
      {
        "z": 83,
        "symbol": "Bi",
        "cue": "Bindaas",
        "englishCue": "Big"
      },
      {
        "z": 115,
        "symbol": "Mc",
        "cue": "Mc",
        "englishCue": "Macs"
      }
    ]
  },
  {
    "slug": "group-16-chalcogens",
    "title": "Group 16 — Oxygen Family / Chalcogens (p-Block)",
    "subtitle": "O, S, Se, Te, Po, Lv · Valence: ns² np⁴ · Ore-forming elements",
    "groupTag": "p-block",
    "color": "#22c55e",
    "hinglishPhrase": "O Style Se Te Po (Love)",
    "englishPhrase": "Old Style Seems Terribly Polished Lately",
    "tip": "Sulfur has a higher negative electron gain enthalpy than Oxygen because O's compact 2p subshell creates strong e⁻–e⁻ repulsion.",
    "sortOrder": 60,
    "parts": [
      {
        "z": 8,
        "symbol": "O",
        "cue": "O",
        "englishCue": "Old"
      },
      {
        "z": 16,
        "symbol": "S",
        "cue": "Style",
        "englishCue": "Style"
      },
      {
        "z": 34,
        "symbol": "Se",
        "cue": "Se",
        "englishCue": "Seems"
      },
      {
        "z": 52,
        "symbol": "Te",
        "cue": "Te",
        "englishCue": "Terribly"
      },
      {
        "z": 84,
        "symbol": "Po",
        "cue": "Po",
        "englishCue": "Polished"
      },
      {
        "z": 116,
        "symbol": "Lv",
        "cue": "Love",
        "englishCue": "Lately"
      }
    ]
  },
  {
    "slug": "group-17-halogens",
    "title": "Group 17 — Halogens (p-Block)",
    "subtitle": "F, Cl, Br, I, At, Ts · Valence: ns² np⁵ · Salt-forming reactive nonmetals",
    "groupTag": "p-block",
    "color": "#06b6d4",
    "hinglishPhrase": "Fir Kal Bahar Aayi Aunty (Tennis)",
    "englishPhrase": "Fast Clowns Bring Ice At Twilight",
    "tip": "Fluorine is the most electronegative element (3.98), while Chlorine has the highest electron affinity in the entire periodic table.",
    "sortOrder": 70,
    "parts": [
      {
        "z": 9,
        "symbol": "F",
        "cue": "Fir",
        "englishCue": "Fast"
      },
      {
        "z": 17,
        "symbol": "Cl",
        "cue": "Kal",
        "englishCue": "Clowns"
      },
      {
        "z": 35,
        "symbol": "Br",
        "cue": "Bahar",
        "englishCue": "Bring"
      },
      {
        "z": 53,
        "symbol": "I",
        "cue": "Aayi",
        "englishCue": "Ice"
      },
      {
        "z": 85,
        "symbol": "At",
        "cue": "Aunty",
        "englishCue": "At"
      },
      {
        "z": 117,
        "symbol": "Ts",
        "cue": "Tennis",
        "englishCue": "Twilight"
      }
    ]
  },
  {
    "slug": "group-18-noble-gases",
    "title": "Group 18 — Noble Gases (p-Block)",
    "subtitle": "He, Ne, Ar, Kr, Xe, Rn, Og · Valence: ns² np⁶ (1s² for He)",
    "groupTag": "p-block",
    "color": "#759fff",
    "hinglishPhrase": "Heena Neena Aur Kareena Ke X-Ray Rangeen (Og)",
    "englishPhrase": "He Never Argues; Krypton Xenon Radon Organize",
    "tip": "Complete octets give Group 18 the highest ionization energy in each period; Xenon forms fluorides like XeF₂, XeF₄, XeF₆.",
    "sortOrder": 80,
    "parts": [
      {
        "z": 2,
        "symbol": "He",
        "cue": "Heena",
        "englishCue": "He"
      },
      {
        "z": 10,
        "symbol": "Ne",
        "cue": "Neena",
        "englishCue": "Never"
      },
      {
        "z": 18,
        "symbol": "Ar",
        "cue": "Aur",
        "englishCue": "Argues"
      },
      {
        "z": 36,
        "symbol": "Kr",
        "cue": "Kareena",
        "englishCue": "Krypton"
      },
      {
        "z": 54,
        "symbol": "Xe",
        "cue": "X-Ray",
        "englishCue": "Xenon"
      },
      {
        "z": 86,
        "symbol": "Rn",
        "cue": "Rangeen",
        "englishCue": "Radon"
      },
      {
        "z": 118,
        "symbol": "Og",
        "cue": "Og",
        "englishCue": "Organize"
      }
    ]
  },
  {
    "slug": "3d-transition-series",
    "title": "3d Transition Series (Period 4 · Z = 21–30)",
    "subtitle": "Sc, Ti, V, Cr, Mn, Fe, Co, Ni, Cu, Zn · Watch Cr (24) & Cu (29) exceptions!",
    "groupTag": "d-block",
    "color": "#fd8572",
    "hinglishPhrase": "Science Teacher Vineeta Criplani Man FeCo Ni Kyun Jaan Jalati Ho",
    "englishPhrase": "Scary Tiny Vicious Creatures Mean Fear; Cows & Nice Cute Zebras",
    "tip": "JEE High-Yield: Cr = [Ar] 3d⁵ 4s¹ and Cu = [Ar] 3d¹⁰ 4s¹. Zn (3d¹⁰) is not a true transition metal because its d-subshell is full.",
    "sortOrder": 90,
    "parts": [
      {
        "z": 21,
        "symbol": "Sc",
        "cue": "Science",
        "englishCue": "Scary"
      },
      {
        "z": 22,
        "symbol": "Ti",
        "cue": "Teacher",
        "englishCue": "Tiny"
      },
      {
        "z": 23,
        "symbol": "V",
        "cue": "Vineeta",
        "englishCue": "Vicious"
      },
      {
        "z": 24,
        "symbol": "Cr",
        "cue": "Criplani",
        "englishCue": "Creatures"
      },
      {
        "z": 25,
        "symbol": "Mn",
        "cue": "Man",
        "englishCue": "Mean"
      },
      {
        "z": 26,
        "symbol": "Fe",
        "cue": "Fe",
        "englishCue": "Fear"
      },
      {
        "z": 27,
        "symbol": "Co",
        "cue": "Co",
        "englishCue": "Cows"
      },
      {
        "z": 28,
        "symbol": "Ni",
        "cue": "Ni",
        "englishCue": "Nice"
      },
      {
        "z": 29,
        "symbol": "Cu",
        "cue": "Kyun",
        "englishCue": "Cute"
      },
      {
        "z": 30,
        "symbol": "Zn",
        "cue": "Jaan",
        "englishCue": "Zebras"
      }
    ]
  },
  {
    "slug": "4d-transition-series",
    "title": "4d Transition Series (Period 5 · Z = 39–48)",
    "subtitle": "Y, Zr, Nb, Mo, Tc, Ru, Rh, Pd, Ag, Cd · Pd (46) is 4d¹⁰ 5s⁰!",
    "groupTag": "d-block",
    "color": "#fb923c",
    "hinglishPhrase": "Yaari Zara Nibhana Maut Tak Rukaawat Raah Pade Aage Kood Jaana",
    "englishPhrase": "Yes Zebras Never Move Toward Rough Rhinos; Pandas Always Cuddle",
    "tip": "6 of the 10 elements here are Aufbau exceptions (Nb, Mo, Ru, Rh, Pd, Ag). Palladium (46) is the only d-block element with zero 5s electrons!",
    "sortOrder": 100,
    "parts": [
      {
        "z": 39,
        "symbol": "Y",
        "cue": "Yaari",
        "englishCue": "Yes"
      },
      {
        "z": 40,
        "symbol": "Zr",
        "cue": "Zara",
        "englishCue": "Zebras"
      },
      {
        "z": 41,
        "symbol": "Nb",
        "cue": "Nibhana",
        "englishCue": "Never"
      },
      {
        "z": 42,
        "symbol": "Mo",
        "cue": "Maut",
        "englishCue": "Move"
      },
      {
        "z": 43,
        "symbol": "Tc",
        "cue": "Tak",
        "englishCue": "Toward"
      },
      {
        "z": 44,
        "symbol": "Ru",
        "cue": "Rukaawat",
        "englishCue": "Rough"
      },
      {
        "z": 45,
        "symbol": "Rh",
        "cue": "Raah",
        "englishCue": "Rhinos"
      },
      {
        "z": 46,
        "symbol": "Pd",
        "cue": "Pade",
        "englishCue": "Pandas"
      },
      {
        "z": 47,
        "symbol": "Ag",
        "cue": "Aage",
        "englishCue": "Always"
      },
      {
        "z": 48,
        "symbol": "Cd",
        "cue": "Kood",
        "englishCue": "Cuddle"
      }
    ]
  },
  {
    "slug": "5d-transition-series",
    "title": "5d Transition Series (Period 6 · Z = 57, 72–80)",
    "subtitle": "La, Hf, Ta, W, Re, Os, Ir, Pt, Au, Hg · Lanthanide contraction zone",
    "groupTag": "d-block",
    "color": "#f43f5e",
    "hinglishPhrase": "La Hafta Warna Re Usse Idhar Pitai Aur Hogi",
    "englishPhrase": "Large Half-Tamed Wolves Rarely Outrun Irate Platinum Auburn Hogs",
    "tip": "Because of Lanthanide Contraction (4f poor shielding), Zr & Hf have nearly identical atomic radii, and Pt/Au show relativistic Aufbau exceptions.",
    "sortOrder": 110,
    "parts": [
      {
        "z": 57,
        "symbol": "La",
        "cue": "La",
        "englishCue": "Large"
      },
      {
        "z": 72,
        "symbol": "Hf",
        "cue": "Haf-",
        "englishCue": "Half"
      },
      {
        "z": 73,
        "symbol": "Ta",
        "cue": "-ta",
        "englishCue": "Tamed"
      },
      {
        "z": 74,
        "symbol": "W",
        "cue": "Warna",
        "englishCue": "Wolves"
      },
      {
        "z": 75,
        "symbol": "Re",
        "cue": "Re",
        "englishCue": "Rarely"
      },
      {
        "z": 76,
        "symbol": "Os",
        "cue": "Usse",
        "englishCue": "Outrun"
      },
      {
        "z": 77,
        "symbol": "Ir",
        "cue": "Idhar",
        "englishCue": "Irate"
      },
      {
        "z": 78,
        "symbol": "Pt",
        "cue": "Pitai",
        "englishCue": "Platinum"
      },
      {
        "z": 79,
        "symbol": "Au",
        "cue": "Aur",
        "englishCue": "Auburn"
      },
      {
        "z": 80,
        "symbol": "Hg",
        "cue": "Hogi",
        "englishCue": "Hogs"
      }
    ]
  },
  {
    "slug": "lanthanides-4f",
    "title": "Lanthanides — 4f Series (Z = 58–71)",
    "subtitle": "Ce, Pr, Nd, Pm, Sm, Eu, Gd, Tb, Dy, Ho, Er, Tm, Yb, Lu · Common state +3",
    "groupTag": "f-block",
    "color": "#ec77a3",
    "hinglishPhrase": "Seene Par Nadiya Prem Ki Samayi, Yun Gadgad Tab Dil Hua, Are Tum Yabhi Luto",
    "englishPhrase": "Cereal Prunes Need Plenty Smooth European Goods To Digest Honesty Every Time You Lunch",
    "tip": "Only Ce (4f¹ 5d¹ 6s²), Gd (4f⁷ 5d¹ 6s²), and Lu (4f¹⁴ 5d¹ 6s²) have a 5d¹ electron among Ce–Lu.",
    "sortOrder": 120,
    "parts": [
      {
        "z": 58,
        "symbol": "Ce",
        "cue": "Seene",
        "englishCue": "Cereal"
      },
      {
        "z": 59,
        "symbol": "Pr",
        "cue": "Par",
        "englishCue": "Prunes"
      },
      {
        "z": 60,
        "symbol": "Nd",
        "cue": "Nadiya",
        "englishCue": "Need"
      },
      {
        "z": 61,
        "symbol": "Pm",
        "cue": "Prem",
        "englishCue": "Plenty"
      },
      {
        "z": 62,
        "symbol": "Sm",
        "cue": "Samayi",
        "englishCue": "Smooth"
      },
      {
        "z": 63,
        "symbol": "Eu",
        "cue": "Yun",
        "englishCue": "European"
      },
      {
        "z": 64,
        "symbol": "Gd",
        "cue": "Gadgad",
        "englishCue": "Goods"
      },
      {
        "z": 65,
        "symbol": "Tb",
        "cue": "Tab",
        "englishCue": "To"
      },
      {
        "z": 66,
        "symbol": "Dy",
        "cue": "Dil",
        "englishCue": "Digest"
      },
      {
        "z": 67,
        "symbol": "Ho",
        "cue": "Hua",
        "englishCue": "Honesty"
      },
      {
        "z": 68,
        "symbol": "Er",
        "cue": "Are",
        "englishCue": "Every"
      },
      {
        "z": 69,
        "symbol": "Tm",
        "cue": "Tum",
        "englishCue": "Time"
      },
      {
        "z": 70,
        "symbol": "Yb",
        "cue": "Yabhi",
        "englishCue": "You"
      },
      {
        "z": 71,
        "symbol": "Lu",
        "cue": "Luto",
        "englishCue": "Lunch"
      }
    ]
  },
  {
    "slug": "actinides-5f",
    "title": "Actinides — 5f Series (Z = 90–103)",
    "subtitle": "Th, Pa, U, Np, Pu, Am, Cm, Bk, Cf, Es, Fm, Md, No, Lr · All radioactive",
    "groupTag": "f-block",
    "color": "#c686cc",
    "hinglishPhrase": "Thode Paapad Yun Naapo Purane Aam Kam Bikenge, Cafe Mein Aise Farmayo Madam No Lado",
    "englishPhrase": "Thor Protects Uranus, Neptune & Pluto; America Cures Berkeley, California; Einstein's Fermium Made Nobel Laureates",
    "tip": "Actinides show wider oxidation states (+3 to +7) than lanthanides because 5f, 6d, and 7s energies are very close.",
    "sortOrder": 130,
    "parts": [
      {
        "z": 90,
        "symbol": "Th",
        "cue": "Thode",
        "englishCue": "Thor"
      },
      {
        "z": 91,
        "symbol": "Pa",
        "cue": "Paapad",
        "englishCue": "Protects"
      },
      {
        "z": 92,
        "symbol": "U",
        "cue": "Yun",
        "englishCue": "Uranus"
      },
      {
        "z": 93,
        "symbol": "Np",
        "cue": "Naapo",
        "englishCue": "Neptune"
      },
      {
        "z": 94,
        "symbol": "Pu",
        "cue": "Purane",
        "englishCue": "Pluto"
      },
      {
        "z": 95,
        "symbol": "Am",
        "cue": "Aam",
        "englishCue": "America"
      },
      {
        "z": 96,
        "symbol": "Cm",
        "cue": "Kam",
        "englishCue": "Cures"
      },
      {
        "z": 97,
        "symbol": "Bk",
        "cue": "Bikenge",
        "englishCue": "Berkeley"
      },
      {
        "z": 98,
        "symbol": "Cf",
        "cue": "Cafe",
        "englishCue": "California"
      },
      {
        "z": 99,
        "symbol": "Es",
        "cue": "Aise",
        "englishCue": "Einstein's"
      },
      {
        "z": 100,
        "symbol": "Fm",
        "cue": "Farmayo",
        "englishCue": "Fermium"
      },
      {
        "z": 101,
        "symbol": "Md",
        "cue": "Madam",
        "englishCue": "Made"
      },
      {
        "z": 102,
        "symbol": "No",
        "cue": "No",
        "englishCue": "Nobel"
      },
      {
        "z": 103,
        "symbol": "Lr",
        "cue": "Lado",
        "englishCue": "Laureates"
      }
    ]
  },
  {
    "slug": "aufbau-exceptions-dblock",
    "title": "d-Block Aufbau Exceptions Shortcut (JEE Must-Know)",
    "subtitle": "Cr, Cu, Nb, Mo, Ru, Rh, Pd, Ag, Pt, Au · Remember these 10 d-block exceptions!",
    "groupTag": "exceptions",
    "color": "#f59e0b",
    "hinglishPhrase": "Cr Cu — Nb Mo Ru Rh Pd Ag — Pt Au (3d: 24,29 · 4d: 41,42,44,45,46,47 · 5d: 78,79)",
    "englishPhrase": "Crows Cut; Noble Monkeys Run Right Past Angry; Pirates Attack",
    "tip": "All 10 promote 1 outer s-electron into d — EXCEPT Palladium (Pd, Z=46) which promotes BOTH 5s electrons (4d¹⁰ 5s⁰)!",
    "sortOrder": 140,
    "parts": [
      {
        "z": 24,
        "symbol": "Cr",
        "cue": "3d⁵ 4s¹",
        "englishCue": "Crows"
      },
      {
        "z": 29,
        "symbol": "Cu",
        "cue": "3d¹⁰ 4s¹",
        "englishCue": "Cut"
      },
      {
        "z": 41,
        "symbol": "Nb",
        "cue": "4d⁴ 5s¹",
        "englishCue": "Noble"
      },
      {
        "z": 42,
        "symbol": "Mo",
        "cue": "4d⁵ 5s¹",
        "englishCue": "Monkeys"
      },
      {
        "z": 44,
        "symbol": "Ru",
        "cue": "4d⁷ 5s¹",
        "englishCue": "Run"
      },
      {
        "z": 45,
        "symbol": "Rh",
        "cue": "4d⁸ 5s¹",
        "englishCue": "Right"
      },
      {
        "z": 46,
        "symbol": "Pd",
        "cue": "4d¹⁰ 5s⁰",
        "englishCue": "Past"
      },
      {
        "z": 47,
        "symbol": "Ag",
        "cue": "4d¹⁰ 5s¹",
        "englishCue": "Angry"
      },
      {
        "z": 78,
        "symbol": "Pt",
        "cue": "5d⁹ 6s¹",
        "englishCue": "Pirates"
      },
      {
        "z": 79,
        "symbol": "Au",
        "cue": "5d¹⁰ 6s¹",
        "englishCue": "Attack"
      }
    ]
  }
];
