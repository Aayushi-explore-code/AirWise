# AirWise — Urban Air Quality Assistant

> **Tagline:** Your air. Your choices. Our impact.
> **Challenge:** PromptWars Virtual Challenge 6 — Urban Air Quality Assistant
> **Target Territory:** Jaipur, Rajasthan, India

---

## 1. What AirWise Does

AirWise is an evidence-first urban air-quality dashboard and routine decision assistant designed to help citizens make safer daily lifestyle choices during severe urban air pollution and seasonal smog.

Rather than synthesizing speculative AI medical advice or guessing unsupported composite index numbers, AirWise transparently surfaces authenticated government sensor observations from Continuous Ambient Air Quality Monitoring Stations (CAAQMS) and pairs them with a **100% deterministic, rules-based Personal Mode** action plan.

---

## 2. The Problem It Addresses

During severe winter pollution episodes across North Indian cities, residents frequently face three major challenges:
1. **Misleading or Black-Box AQI Numbers:** Generic apps often display single composite numbers or qualitative labels ("Moderate", "Poor") without explaining underlying data age, missing parameters (e.g. absent PM2.5 sensors), or spatial variance between distant monitoring stations.
2. **Unsupported Health & Synthetic AI Claims:** Generative AI tools often hallucinate specific medical instructions, unsupported mask triggers, or ventilation schedules without clinical validation.
3. **Action Paralysis:** Citizens need actionable, grounded routine advice tailored to their daily role (students vs. working professionals) and commute mode (walking, cycling, public transit, private vehicle) while maintaining absolute privacy.

AirWise solves this by enforcing scientific integrity: raw sensor observations are displayed exactly as reported by the government API, telemetry quality is evaluated mathematically, and routine guidance is delivered via pre-approved deterministic templates without third-party AI dependencies.

---

## 3. Main Features

* **Continuous Ambient Station Telemetry:** Real-time monitoring across CAAQMS stations in Jaipur reported via the Rajasthan State Pollution Control Board (RSPCB).
* **Transparent Unit Presentation:** Explicit labeling of all raw observations with `"Unit unverified in API metadata"`, with statutory CPCB NAAQS (2009) units clearly marked as reference benchmarks.
* **Deterministic Data Quality & Confidence Engine:**
  * **Worst-Case Freshness:** Evaluates observation age across the entire city network so a single recent station reading cannot conceal stale stations.
  * **Network Precedence Hierarchy:** Evaluates data into four distinct confidence ratings: **High Data Confidence**, **Moderate Data Confidence**, **Provisional**, or **Unavailable**.
  * **Pollutant Coverage & Multi-Station Spread:** Prioritizes fine particulate ($\text{PM}_{2.5}$), falls back to respirable particulate ($\text{PM}_{10}$) with an automatic Moderate cap, and audits spatial divergence across stations.
* **Personal Mode Action Plans (Session-Only State):**
  * **Role-Based Suggestions:** Distinct preparation guidelines for students and working professionals.
  * **Commute Mode Logistics:** Contextual tips for pedestrians, cyclists, transit riders, and private vehicle drivers without implying sensor-derived safety advantages.
  * **Indoor Living Space Awareness:** Educational guidance on indoor dust and source management without speculative sensor-driven ventilation instructions.
  * **Environmental Stewardship:** A dedicated card highlighting the collective community benefits of active travel and mass transit.
  * **Quarantined Precautionary Health Notice:** Non-pharmacological guidance for respiratory-sensitive individuals, strictly advising consultation of personal physician action plans and keeping rescue medication accessible (zero medication dosage claims).
* **Zero External GenAI Dependency:** Fast, lightweight, 100% offline-capable recommendation engine requiring zero external LLM API calls and incurring zero token costs.

---

## 4. Data Source & Government Integration

AirWise connects directly to the Open Government Data (OGD) platform:
* **Platform:** [data.gov.in](https://data.gov.in)
* **Resource ID:** `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`
* **Publisher:** Central Pollution Control Board (CPCB) / Ministry of Environment, Forest and Climate Change (MoEFCC)
* **Reporting Agency:** Rajasthan State Pollution Control Board (RSPCB)
* **Integration Architecture:** Server-side proxy at `/api/air-quality` with bounded pagination, timeout controls, in-memory caching, and resilient error handling. API keys remain strictly server-side.

---

## 5. How the Deterministic Recommendation Engine Works

The engine (`src/lib/recommendation-engine.ts`) evaluates ambient sensor telemetry mathematically before generating guidance:

1. **Observation Freshness Across Stations:**
   $$\text{effectiveAgeMinutes} = \max_{s \in \text{reportingStations}} \left( \frac{\text{referenceTime} - t_s}{60000} \right)$$
   * Fresh: $\le 120$ minutes across all active stations.
   * Aging: $120 < \text{age} \le 240$ minutes.
   * Stale: $> 240$ minutes (or unparseable/future timestamps), triggering `Provisional`.
2. **Pollutant Selection Hierarchy:**
   * Step 1: Evaluates distinct stations reporting valid numeric $\text{PM}_{2.5}$ within 240 minutes. If $\ge 2$ distinct stations are available, $P = \text{PM}_{2.5}$ (candidate for High Data Confidence).
   * Step 2: If $\text{PM}_{2.5} < 2$ stations, falls back to $\text{PM}_{10}$. If $\text{PM}_{10} \ge 2$ stations, spread is evaluated on $\text{PM}_{10}$ and status is **capped at Moderate Data Confidence** (High status is prohibited due to lack of multi-station fine particulate coverage).
   * Step 3: If neither pollutant has $\ge 2$ distinct stations, High status is prohibited. Stations reporting unrelated gases ($\text{CO}$, $\text{NO}_2$, $\text{SO}_2$) do not contribute to particulate station counts.
3. **Relative Spread Calculation:**
   $$\text{Spread} = \begin{cases} 0, & \text{if } \text{mean} = 0 \\ \frac{\max - \min}{\text{mean}}, & \text{if } \text{mean} > 0 \end{cases}$$
   If $\text{Spread} > 1.0$ (relative variation exceeds 100%), flags `station_divergence = true` and downgrades confidence to Moderate.
4. **Precedence Hierarchy:**
   $$\textbf{Provisional} \succ \textbf{Moderate Data Confidence} \succ \textbf{High Data Confidence}$$

---

## 6. How Personal Mode Works

1. **Session-Only State:** The user selects their operational role (`student` or `professional`), commute mode (`walking`, `cycling`, `public_transit`, or `private_vehicle`), and sensitivity profile (`normal` or `respiratory_sensitive`). Selections are stored strictly in browser memory (React state) and are never written to `localStorage` or transmitted to any third-party server.
2. **Action Card Assembly:** The engine matches selected user attributes to pre-approved deterministic templates, outputting structured action cards alongside Data Confidence explanations and statutory disclaimers.

---

## 7. Important Scientific Limitations

AirWise enforces strict scientific honesty and explicitly communicates the following data constraints:
* **Unverified API Measurement Units:** The upstream `data.gov.in` schema omits unit columns in its payload. While CPCB NAAQS (2009) defines statutory units ($\mu\text{g/m}^3$ and $\text{mg/m}^3$), the API feed does not declare units. All numeric readings are explicitly labeled `"Unit unverified in API metadata"`.
* **Absence of Official Composite AQI:** The official Indian National AQI requires verified 24-hour weighted averages and multi-pollutant sub-index algorithms. Because snapshot station feeds have unknown averaging durations, AirWise **does not guess or fabricate a composite AQI number or qualitative classification** ("Good", "Severe").
* **No Sensor-Derived Ventilation Instructions:** Outdoor ambient station readings do not measure indoor-outdoor air exchange rates or building micro-climates. AirWise never instructs users to open or close windows based on live station readings.
* **No Transit Safety Inferences:** Station readings reflect ambient urban air and do not measure in-cabin or route-level exposure. Modal selections do not imply personal exposure reductions.
* **Non-Pharmacological Health Guidance:** Sensitive profile notices provide non-pharmacological reminders to consult personal physician action plans and carry rescue medication; AirWise never generates medication dosage instructions.

---

## 8. Installation & Local Execution

### Prerequisites
* **Node.js:** v20.x or v24.x LTS
* **npm:** v10.x or higher

### Setup Instructions

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/your-org/airwise.git
   cd airwise
   npm install
   ```

2. **Configure Environment Variables:**
   Create a `.env.local` file in the root directory:
   ```env
   # Open Government Data (data.gov.in) API Key
   DATA_GOV_IN_API_KEY=your_cpcb_api_key_here
   ```
   *(Note: The server route handler strictly requires a valid API key from data.gov.in. If the key is missing or invalid, the API returns a sanitized HTTP 500/502 error without exposing server internals).*

3. **Run Unit Tests:**
   ```bash
   npm test
   ```
   Runs 21 comprehensive test suites covering timestamp validation, station freshness, pollutant selection, spread calculation, zero-mean handling, and template boundary assertions.

4. **Run Typecheck & Linting:**
   ```bash
   npm exec tsc -- --noEmit
   npm run lint
   ```

5. **Run Production Build:**
   ```bash
   npm run build
   ```

6. **Start Production Server:**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 9. License

This project is submitted for PromptWars Virtual Challenge 6 — Urban Air Quality Assistant. All rights reserved.
