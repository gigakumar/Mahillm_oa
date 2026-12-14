/**
 * Mock Test Series Configuration
 * Defines full-syllabus GATE Mechanical, CAT, and OA mock tests.
 */

export const MOCK_TESTS = [
  {
    id: "cat_full_mock_01",
    name: "CAT Full-Length Mock 01",
    unlockDate: "2026-07-01T00:00:00Z",
    duration: 60,
    count: 45,
    negativeMarking: true,
    description: "Timed CAT simulation balanced across Quantitative Aptitude, DILR sets, and VARC passages (includes TITA).",
    distribution: {
      "CAT Quant": 34,
      "CAT DILR": 33,
      "CAT VARC": 33,
    },
  },
  {
    id: "cat_quant_sectional_01",
    name: "CAT Quant PYQ Sectional",
    unlockDate: "2026-07-01T00:00:00Z",
    duration: 40,
    count: 22,
    negativeMarking: true,
    description: "22 official CAT Quantitative Aptitude questions (Arithmetic, Algebra, Geometry & Number System).",
    distribution: {
      "CAT Quant": 100,
    },
  },
  {
    id: "cat_dilr_sectional_01",
    name: "CAT DILR Set Sectional",
    unlockDate: "2026-07-01T00:00:00Z",
    duration: 40,
    count: 20,
    negativeMarking: true,
    description: "20 CAT Data Interpretation & Logical Reasoning questions with full caselet tables and constraints.",
    distribution: {
      "CAT DILR": 100,
    },
  },
  {
    id: "cat_varc_sectional_01",
    name: "CAT VARC PYQ Sectional",
    unlockDate: "2026-07-01T00:00:00Z",
    duration: 40,
    count: 24,
    negativeMarking: true,
    description: "24 CAT Reading Comprehension, Para Summary, Para Jumbles & Critical Reasoning questions.",
    distribution: {
      "CAT VARC": 100,
    },
  },
  {
    id: "mahi_oa_mock_01",
    name: "GATE + Placement OA Mock 01",
    unlockDate: "2026-07-01T00:00:00Z",
    duration: 60,
    count: 30,
    negativeMarking: true,
    description: "Full syllabus mock covering Core Mechanical Engineering, Quant, Reasoning, and Data Interpretation.",
    distribution: {
      "Mechanical Engineering": 40,
      "Quantitative Aptitude": 30,
      "Logical Reasoning": 20,
      "Data Interpretation": 10,
    },
  },
  {
    id: "mech_core_mock_01",
    name: "GATE Mechanical Core Mock 01",
    unlockDate: "2026-07-01T00:00:00Z",
    duration: 45,
    count: 25,
    negativeMarking: true,
    description: "Focus exam targeting Mechanical Engineering core topics: Thermodynamics, SOM, Heat Transfer, and Fluids.",
    distribution: {
      "Mechanical Engineering": 100,
    },
  },
];
