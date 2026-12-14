import { collection, getDocs, query, where, limit } from "firebase/firestore";
import { db } from "../firebase";

const jsonCache = new Map();

async function fetchLocalJson(pathUrl) {
  if (!pathUrl) return [];
  if (jsonCache.has(pathUrl)) {
    return jsonCache.get(pathUrl);
  }
  try {
    const res = await fetch(pathUrl);
    if (!res.ok) return [];
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("json") && !pathUrl.endsWith(".json")) return [];
    const text = await res.text();
    if (text.trimStart().startsWith("<")) return [];
    const data = JSON.parse(text);
    const arr = Array.isArray(data) ? data : [];
    jsonCache.set(pathUrl, arr);
    return arr;
  } catch (err) {
    console.warn(`[Question Loader] Failed reading ${pathUrl}:`, err.message);
    return [];
  }
}

async function fetchQuestionsWithLocalFallback(categoryKey, filterTopic = null, filterDifficulty = null, fallbackPath = null) {
  // Fast local static JSON load first (reliable offline & zero Firestore latency/index failures)
  if (fallbackPath) {
    const localData = await fetchLocalJson(fallbackPath);
    if (localData.length > 0) {
      let filtered = localData;
      if (filterDifficulty && filterDifficulty !== "all") {
        filtered = filtered.filter((q) => (q.difficulty || "").toUpperCase() === filterDifficulty.toUpperCase());
      }
      return { default: filtered };
    }
  }

  // Fallback to Firestore with strict 2-second timeout
  try {
    const qRef = collection(db, "questions");
    const constraints = [where("category", "==", categoryKey)];
    if (filterTopic && filterTopic !== "all") {
      constraints.push(where("topic", "==", filterTopic));
    }
    if (filterDifficulty && filterDifficulty !== "all") {
      constraints.push(where("difficulty", "==", filterDifficulty));
    }
    const q = query(qRef, ...constraints, limit(600));
    const snap = await Promise.race([
      getDocs(q),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore timeout")), 2000)),
    ]);
    const data = [];
    snap.forEach((docSnap) => data.push(docSnap.data()));
    return { default: data };
  } catch (err) {
    console.warn(`[Firestore Loader] Skipped Firestore for ${categoryKey}:`, err.message);
    return { default: [] };
  }
}

async function loadMultipleJSONs(categoryKey, files, filterTopic = null, filterDifficulty = null, customFilterFn = null) {
  const results = await Promise.all(
    files.map((f) => {
      const url = f.startsWith("/") ? f : `/data/mech_topics/${f}`;
      return fetchQuestionsWithLocalFallback(categoryKey, filterTopic, filterDifficulty, url);
    })
  );
  let combined = results.flatMap((r) => r.default || []);
  if (customFilterFn) {
    combined = combined.filter(customFilterFn);
  }
  return { default: combined };
}

// Mech Engineering subtopic groups with real question counts
export const MECH_TOPIC_GROUPS = [
  {
    group: "Thermodynamics",
    emoji: "🔥",
    color: "rgba(239,68,68,0.8)",
    topics: [
      { name: "Thermodynamics", count: 4888 },
      { name: "Laws & Cycles of Thermodynamics", count: 15 },
      { name: "Psychrometrics", count: 5 },
    ],
  },
  {
    group: "Fluid Mechanics",
    emoji: "💧",
    color: "rgba(6,182,212,0.8)",
    topics: [
      { name: "Fluid Mechanics", count: 2825 },
      { name: "Fluid Dynamics & Statics", count: 35 },
      { name: "Hydraulic Machines", count: 12 },
    ],
  },
  {
    group: "Heat Transfer",
    emoji: "♨️",
    color: "rgba(245,158,11,0.8)",
    topics: [
      { name: "Heat Transfer", count: 2266 },
      { name: "Refrigeration & Air Conditioning", count: 22 },
      { name: "Thermal Systems", count: 34 },
    ],
  },
  {
    group: "Manufacturing",
    emoji: "🏭",
    color: "rgba(139,92,246,0.8)",
    topics: [
      { name: "Manufacturing Engineering", count: 2803 },
      { name: "Machining & Machine Tools", count: 30 },
    ],
  },
  {
    group: "Strength of Materials",
    emoji: "🏗️",
    color: "rgba(16,185,129,0.8)",
    topics: [
      { name: "Strength of Materials", count: 1754 },
      { name: "Stress, Strain & Beams", count: 12 },
    ],
  },
  {
    group: "Machine Design",
    emoji: "⚙️",
    color: "rgba(255,107,0,0.8)",
    topics: [
      { name: "Machine Design", count: 1616 },
      { name: "Theory of Machines", count: 1176 },
      { name: "Theory of Machines & Vibrations", count: 60 },
    ],
  },
  {
    group: "Engineering Mechanics",
    emoji: "📐",
    color: "rgba(236,72,153,0.8)",
    topics: [{ name: "Engineering Mechanics", count: 968 }],
  },
  {
    group: "Industrial & Production",
    emoji: "📊",
    color: "rgba(99,102,241,0.8)",
    topics: [
      { name: "Industrial Engineering", count: 59 },
      { name: "CPM, PERT & Inventory Control", count: 38 },
    ],
  },
  {
    group: "IC Engines & Power",
    emoji: "🔧",
    color: "rgba(251,146,60,0.8)",
    topics: [
      { name: "Internal Combustion Engines", count: 107 },
      { name: "Power Plant Engineering", count: 29 },
    ],
  },
  {
    group: "Materials Science",
    emoji: "🔬",
    color: "rgba(20,184,166,0.8)",
    topics: [{ name: "Material Science", count: 43 }],
  },
  {
    group: "Automotive Engineering",
    emoji: "🚗",
    color: "rgba(34,197,94,0.8)",
    topics: [{ name: "Automotive Engineering", count: 95 }],
  },
];

// Explicit mapping of topic / group names -> real files in /data/mech_topics/
const MECH_TOPIC_FILE_MAP = {
  Thermodynamics: ["thermodynamics.json"],
  "Laws & Cycles of Thermodynamics": ["laws_of_thermodynamics.json", "thermodynamic_cycles.json", "thermodynamic_processes.json"],
  Psychrometrics: ["psychrometrics.json"],
  "Fluid Mechanics": ["fluid_mechanics.json"],
  "Fluid Dynamics & Statics": ["fluid_dynamics.json", "fluid_statics.json", "fluid_kinematics.json"],
  "Hydraulic Machines": ["hydraulic_machines.json", "hydraulic_structures.json"],
  "Heat Transfer": ["heat_transfer.json"],
  "Refrigeration & Air Conditioning": ["refrigeration_ac.json"],
  "Thermal Systems": ["power_plant_engineering.json", "reheat_in_steam_turbines.json"],
  Manufacturing: ["manufacturing_engineering.json", "manufacturing_science.json", "machining_machine_tools.json"],
  "Manufacturing Engineering": ["manufacturing_engineering.json"],
  "Machining & Machine Tools": ["machining_machine_tools.json"],
  "Strength of Materials": ["strength_of_materials.json"],
  "Stress, Strain & Beams": ["bending_moment.json", "shear_stress_in_beams.json", "torsion.json", "elastic_constants.json"],
  "Machine Design": ["machine_design.json"],
  "Theory of Machines": ["theory_of_machines.json"],
  "Theory of Machines & Vibrations": ["theory_of_machines.json", "theory_of_machines_vibrations.json"],
  "Engineering Mechanics": ["engineering_mechanics.json"],
  "Industrial & Production": ["industrial_engineering.json", "cpm_and_pert.json", "inventory_control.json", "automation_cim.json"],
  "Industrial Engineering": ["industrial_engineering.json"],
  "CPM, PERT & Inventory Control": ["cpm_and_pert.json", "inventory_control.json"],
  "IC Engines & Power": ["internal_combustion_engines.json", "ic_engines.json", "power_plant_engineering.json"],
  "Internal Combustion Engines": ["internal_combustion_engines.json", "ic_engines.json"],
  "Power Plant Engineering": ["power_plant_engineering.json"],
  "Materials Science": ["material_science.json", "materials_science.json"],
  "Material Science": ["material_science.json", "materials_science.json"],
  "Automotive Engineering": ["automotive_engineering.json", "automotive_braking_systems.json", "automotive_electrical_systems.json"],
};

const CORE_MECH_FILES = [
  "mechanical_engineering.json",
  "thermodynamics.json",
  "fluid_mechanics.json",
  "heat_transfer.json",
  "manufacturing_engineering.json",
  "strength_of_materials.json",
  "machine_design.json",
  "theory_of_machines.json",
  "engineering_mechanics.json",
];

const ALL_MECH_TOPICS = MECH_TOPIC_GROUPS.flatMap((g) => g.topics.map((t) => t.name));

function getTopicFiles(topic) {
  if (!topic || topic === "all") return CORE_MECH_FILES;
  if (MECH_TOPIC_FILE_MAP[topic]) return MECH_TOPIC_FILE_MAP[topic];
  const slug = topic.toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_") + ".json";
  return [slug];
}

export const QuestionBankRegistry = [
  {
    id: "mechanical",
    label: "Mechanical Engineering",
    loader: async (filterTopic = null, filterDifficulty = null) => {
      const files = getTopicFiles(filterTopic);
      return loadMultipleJSONs("Mechanical Engineering", files, filterTopic, filterDifficulty);
    },
    enabled: true,
    estimatedCount: 23489,
    categoryKey: "Mechanical Engineering",
    topics: ALL_MECH_TOPICS,
    topicGroups: MECH_TOPIC_GROUPS,
  },
  {
    id: "cat_quant",
    label: "CAT Quant",
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return fetchQuestionsWithLocalFallback("CAT Quant", null, filterDifficulty, "/data/cat_quant.json");
    },
    enabled: true,
    estimatedCount: 1351,
    categoryKey: "CAT Quant",
    topics: ["Arithmetic", "Algebra", "Geometry", "Number System", "Permutation & Probability"],
  },
  {
    id: "cat_dilr",
    label: "CAT DILR",
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs("CAT DILR", ["/data/cat_dilr.json", "/data/normalized_dilr.json"], null, filterDifficulty);
    },
    enabled: true,
    estimatedCount: 711,
    categoryKey: "CAT DILR",
    topics: ["Data Interpretation", "Logical Reasoning", "Arrangements", "Games & Tournaments"],
  },
  {
    id: "cat_varc",
    label: "CAT VARC",
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return fetchQuestionsWithLocalFallback("CAT VARC", null, filterDifficulty, "/data/cat_varc.json");
    },
    enabled: true,
    estimatedCount: 994,
    categoryKey: "CAT VARC",
    topics: ["Reading Comprehension", "Para Summary", "Para Jumbles", "Critical Reasoning"],
  },
  {
    id: "quantitative",
    label: "Quantitative Aptitude",
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs(
        "Quantitative Aptitude",
        ["/data/mech_topics/quantitative_aptitude.json", "/data/quantsQuestions.json"],
        null,
        filterDifficulty
      );
    },
    enabled: true,
    estimatedCount: 1216,
    categoryKey: "Quantitative Aptitude",
    topics: ["Arithmetic", "Algebra", "Geometry"],
  },
  {
    id: "data-interpretation",
    label: "Data Interpretation",
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs(
        "Data Interpretation",
        ["/data/mech_topics/data_interpretation.json", "/data/dataInterpretationQuestions.json"],
        null,
        filterDifficulty
      );
    },
    enabled: true,
    estimatedCount: 561,
    categoryKey: "Data Interpretation",
    topics: ["Tables", "Charts"],
  },
  {
    id: "logical",
    label: "Logical Reasoning",
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs(
        "Logical Reasoning",
        ["/data/logicalReasoningQuestions.json", "/data/dilrQuestions.json"],
        null,
        filterDifficulty
      );
    },
    enabled: true,
    estimatedCount: 73,
    categoryKey: "Logical Reasoning",
    topics: ["Series", "Arrangements", "Puzzles"],
  },
  {
    id: "dilr",
    label: "DILR Puzzles",
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs("DILR", ["/data/normalized_dilr.json", "/data/cat_dilr.json"], null, filterDifficulty);
    },
    enabled: true,
    estimatedCount: 711,
    categoryKey: "DILR",
    topics: ["Seating Arrangements", "Constraint Satisfaction", "Ordering", "Matrix Arrangement"],
  },

  // SPECIALIZED SUBSETS
  {
    id: "book_thermo_heat",
    label: "Thermodynamics & Heat Transfer",
    isDigitalBook: true,
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs("Mechanical Engineering", ["thermodynamics.json", "heat_transfer.json"], null, filterDifficulty);
    },
    enabled: true,
    estimatedCount: 7154,
    categoryKey: "book_thermo_heat",
    topics: ["Thermodynamics", "Heat Transfer"],
  },
  {
    id: "book_fluids",
    label: "Fluid Mechanics & Hydraulics",
    isDigitalBook: true,
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs(
        "Mechanical Engineering",
        ["fluid_mechanics.json", "hydraulic_machines.json", "hydraulic_structures.json"],
        null,
        filterDifficulty
      );
    },
    enabled: true,
    estimatedCount: 2837,
    categoryKey: "book_fluids",
    topics: ["Fluid Mechanics", "Hydraulics"],
  },
  {
    id: "book_tom_vib",
    label: "Theory of Machines & Vibrations",
    isDigitalBook: true,
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs(
        "Mechanical Engineering",
        ["theory_of_machines.json", "theory_of_machines_vibrations.json"],
        null,
        filterDifficulty
      );
    },
    enabled: true,
    estimatedCount: 1236,
    categoryKey: "book_tom_vib",
    topics: ["Theory of Machines", "Vibrations"],
  },
  {
    id: "book_high_yield_nat",
    label: "GATE Top 1000 Numerical PYQs",
    isDigitalBook: true,
    loader: async (_filterTopic = null, filterDifficulty = null) => {
      return loadMultipleJSONs(
        "Mechanical Engineering",
        ["mechanical_engineering.json", "thermodynamics.json", "fluid_mechanics.json"],
        null,
        filterDifficulty,
        (q) => q.type === "NAT"
      );
    },
    enabled: true,
    estimatedCount: 1000,
    categoryKey: "book_high_yield_nat",
    topics: ["Numerical Answer Type"],
  },
];

const CATEGORY_ALIASES = {
  ME: "Mechanical Engineering",
  QA: "Quantitative Aptitude",
  DI: "Data Interpretation",
  LR: "Logical Reasoning",
  "General Aptitude": "Quantitative Aptitude",
  CAT: "CAT Quant",
  QUANT: "CAT Quant",
  DILR: "CAT DILR",
  VARC: "CAT VARC",
};

export function getBankByCategory(categoryName) {
  const resolved = CATEGORY_ALIASES[categoryName] || categoryName;
  return QuestionBankRegistry.find(
    (b) => b.categoryKey === resolved || b.label === resolved || b.id === resolved
  );
}

export function getBankById(id) {
  return QuestionBankRegistry.find((b) => b.id === id);
}
