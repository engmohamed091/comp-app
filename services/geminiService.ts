
import { GoogleGenAI, Type } from "@google/genai";
import type { ComparisonResult } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.OBJECT,
      properties: {
        changePercentage: { type: Type.NUMBER },
        addedCount: { type: Type.INTEGER },
        removedCount: { type: Type.INTEGER },
        modifiedCount: { type: Type.INTEGER },
        language: { type: Type.STRING, description: "The detected language of the report, e.g., 'English' or 'Arabic'." },
      },
      required: ["changePercentage", "addedCount", "removedCount", "modifiedCount", "language"],
    },
    details: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          section: { type: Type.STRING, description: "The slide title, sheet name, or a meaningful section header. The model should match sections based on content, not just order (e.g., 'Key Metrics Slide')." },
          changeType: { type: Type.STRING, enum: ['Added', 'Removed', 'Modified', 'Unchanged'] },
          oldContent: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "A list of individual data points from the old version. Each string is a distinct point. Empty array if added."
          },
          newContent: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "A list of individual data points from the new version. Each string is a distinct point. Empty array if removed."
          },
        },
        required: ["section", "changeType", "oldContent", "newContent"],
      },
    },
    recommendations: {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                section: { type: Type.STRING, description: "The section this recommendation applies to." },
                direct: { type: Type.STRING, description: "A direct, actionable instruction." },
                neutral: { type: Type.STRING, description: "A neutral, professional observation." },
            },
            required: ["section", "direct", "neutral"],
        },
    },
    dashboardChecklist: {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                item: { type: Type.STRING, description: "The name of the checklist item, e.g., 'Planned Progress'." },
                status: { type: Type.STRING, enum: ['Changed', 'Unchanged', 'Not Found'] },
                details: { type: Type.STRING, description: "A concise summary of the finding, e.g., 'Changed from 85% to 88%.' or 'No data found'." },
            },
            required: ["item", "status", "details"],
        },
        description: "Only populate for presentation files. A summary of key dashboard metrics.",
    },
  },
  required: ["summary", "details", "recommendations"],
};

export const compareReports = async (
  content1: string,
  content2: string,
  fileName1: string,
  fileName2: string,
  fileType: 'pptx' | 'xlsx'
): Promise<ComparisonResult> => {
  let prompt = `
    You are an expert report analyst. Your task is to compare two versions of a report and provide a detailed analysis.
    The goal is to save a team leader time by highlighting key changes and offering actionable recommendations.

    First, detect the primary language of the content (e.g., English, Arabic). Your entire JSON response, including all text fields, MUST be in that detected language.

    Old Report Version ("${fileName1}"):
    \`\`\`
    ${content1}
    \`\`\`

    New Report Version ("${fileName2}"):
    \`\`\`
    ${content2}
    \`\`\`

    **Analysis Instructions:**
    1.  **Intelligent Section Matching:** Slides or sheets may be reordered between versions. Your primary task is to match sections based on their titles and content, not just their order number. For example, a slide titled 'Hot Issues' in the old report should be compared to a slide titled 'Hot Issues' in the new report, even if their slide numbers are different. Use the slide title or sheet name as the 'section' identifier in your output.
    2.  **Detailed Comparison:** Once sections are matched, analyze their content. For each section, create one or more entries in the 'details' array for each distinct change OR for significant unchanged data points.
        *   **Identify Changes:** For any added, removed, or modified data points within a slide/sheet, create a corresponding entry in the 'details' array.
        *   **Identify Unchanged Data:** Crucially, for important data points that remain the same in both versions within a matched slide/sheet, create a separate entry in the 'details' array with a 'changeType' of 'Unchanged'. For these entries, 'oldContent' and 'newContent' will be identical. For example, if a project's completion is 90% in both reports, create an entry for it. This provides a complete picture of what is stable.
        *   **Focus on Numbers:** Pay close attention to numerical data. Explicitly state the old value and the new value for any changed numbers (e.g., "Revenue changed from $1,200,000 to $1,250,000").
        *   **Structure Content:** The 'oldContent' and 'newContent' fields MUST be arrays of strings. Each string in the array must represent a single, distinct data point, fact, or observation. For example, instead of a single string "Procurement is at 50% and Curbstones are 100% delivered", you MUST break it into two separate strings in the array: ["Procurement work is at 50% completion.", "Curbstones are 100% delivered."]. This granular, point-by-point breakdown is a critical requirement. For 'Unchanged' items, the arrays for old and new content must be identical. The 'section' field in the JSON output MUST correspond to the matched slide title or sheet name (e.g., "Slide 10: Hot Issues", "Sheet: Q3-Sales").
    3.  **Summarize Changes:** Calculate the total number of added, removed, and modified sections based on your analysis of distinct data points. **Do not include 'Unchanged' items in these counts.** Estimate a total percentage of change based on the significance of the edits.
    4.  **Generate Recommendations:** For each **significant change** (Added, Removed, Modified), provide two types of recommendations:
        *   **Direct:** A clear, actionable instruction for the team leader (e.g., "Investigate the $20,000 increase in expenses and update the budget forecast.").
        *   **Neutral:** A professional, objective observation (e.g., "Expenses in Q3 have increased by 2.5% compared to the previous version.").
    5.  **Format Output:** Return your complete analysis as a single, valid JSON object that strictly adheres to the provided schema. Ensure all string values in the JSON are in the detected language.
    `;

    if (fileType === 'pptx') {
        prompt += `
    **Dashboard Checklist Analysis (for Presentations Only):**
    After completing the detailed slide-by-slide comparison, perform a specific check for the following project dashboard items across the entire presentation. For each item, populate the 'dashboardChecklist' array.

    1.  **Planned Progress:** Find and compare the planned progress percentages or milestones.
    2.  **Actual Progress:** Find and compare the actual progress percentages or milestones.
    3.  **Cash Flow:** Look for any changes in cash flow diagrams, charts, or figures (e.g., S-curves).
    4.  **Forecast or expected TCC dates:** Compare any mentioned forecast, completion, or TCC (Temporary Certificate of Completion) dates.
    5.  **EOT Status:** Look for any mention of EOT (Extension of Time) requests or status and note any changes.
    6.  **Engineering status:** Find and compare engineering progress percentages or key deliverables.
    7.  **Procurement status:** Find and compare procurement progress, long-lead items, or delivery dates.
    8.  **Construction status:** Find and compare construction progress, site activities, or completion percentages.
    9.  **Hot issues status:** Review the 'Hot Issues' or 'Key Risks' slides and summarize changes in the issues listed.

    For each checklist item, determine if it has 'Changed', is 'Unchanged', or if the data was 'Not Found' in the reports. Provide a concise summary in the 'details' field (e.g., "Changed from 85% to 88% on Slide 5.").
    `;
    }


  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
        },
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as ComparisonResult;

  } catch (error) {
    console.error("Error during Gemini API call:", error);
    throw new Error("Failed to get a valid comparison from the AI model.");
  }
};
