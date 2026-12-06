# Student Budget Check-In
 
**ARIN 121 Final Project: Design and Develop an AI Application**
 
Student Budget Check-In is an AI assistant that helps Canadian college and university students do a monthly budget check-in. The student enters their income and expenses. The app asks about anything missing, converts every amount to a monthly figure, sorts expenses into needs, wants and savings, compares the result with the 50/30/20 guideline, flags up to two problems, and gives three specific tips based on the student's own numbers.
 
- **Published app:** https://student-budget-check-in.ai.studio
- **Built with:** Google AI Studio (Playground for prompt development, Build mode for the app)
- **Model:** Gemini 3.5 Flash Lite, temperature 1.0
- **Group members:** Henrique Silverio Sponchiado, Jackson Teshima
## Who it is for
 
Students who manage their own money for the first time, often with irregular income from a part-time job, OSAP or other student aid, scholarships, or family support.
 
## How to use it
 
1. Enter each income source with its amount and how often it is paid.
2. Enter your expenses the same way.
3. Select **Check my budget** to see your monthly summary, surplus or shortfall, flags, and three tips.
4. Change any amount and check again to see the effect.
The app gives general budgeting guidance, not professional financial advice.
 
## Repository structure
 
| Folder / file | Contents |
| --- | --- |
| `prompts/` | Every saved version of the system prompt developed in Playground |
| `build/build_prompt.md` | The main prompt used to create the app in Build mode |
| `build/` (other files) | Exported application code |
 
## System prompt versions
 
| Version | File | What changed |
| --- | --- | --- |
| v0 | [`prompts/v0_initial.md`](prompts/v0_initial.md) | Starting point: Role and Task only |
| v1 | [`prompts/v1_cycle1_workflow.md`](prompts/v1_cycle1_workflow.md) | Cycle 1: workflow (collect income and expenses first, one question at a time) |
| v2 | [`prompts/v2_cycle2_calculations.md`](prompts/v2_cycle2_calculations.md) | Cycle 2: calculation rules (convert to monthly, per-term lump sums, show conversions) |
| v3 | [`prompts/v3_cycle3_boundaries.md`](prompts/v3_cycle3_boundaries.md)| Cycle 3: boundaries for out-of-scope requests |
| v4 | [`prompts/v4_cycle4_output_format.md`](prompts/v4_cycle4_output_format.md) | Cycle 4: fixed output format and shortfall flag |
 
The full design, testing cycles and build explanation are in our project workbook.


 
