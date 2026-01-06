
import type { ComparisonResult, ParsedReport, ComparisonChange, Recommendation } from "../types";

const normalizeText = (value: string) => value.toLowerCase().replace(/\s+/g, ' ').trim();

const detectLanguage = (reports: ParsedReport[]): string => {
  const combined = reports
    .flatMap(report => report.sections.flatMap(section => section.items))
    .join(' ');
  return /[\u0600-\u06FF]/.test(combined) ? 'Arabic' : 'English';
};

const buildSectionIndex = (report: ParsedReport) => {
  const map = new Map<string, { title: string; items: string[] }>();
  report.sections.forEach(section => {
    map.set(normalizeText(section.title), section);
  });
  return map;
};

const compareSectionItems = (sectionTitle: string, oldItems: string[], newItems: string[]): ComparisonChange[] => {
  const maxItems = Math.max(oldItems.length, newItems.length);
  const changes: ComparisonChange[] = [];

  for (let i = 0; i < maxItems; i += 1) {
    const oldItem = oldItems[i] ?? '';
    const newItem = newItems[i] ?? '';
    if (oldItem && newItem) {
      if (normalizeText(oldItem) === normalizeText(newItem)) {
        changes.push({
          section: sectionTitle,
          changeType: 'Unchanged',
          oldContent: [oldItem],
          newContent: [newItem],
        });
      } else {
        changes.push({
          section: sectionTitle,
          changeType: 'Modified',
          oldContent: [oldItem],
          newContent: [newItem],
        });
      }
    } else if (oldItem) {
      changes.push({
        section: sectionTitle,
        changeType: 'Removed',
        oldContent: [oldItem],
        newContent: [],
      });
    } else if (newItem) {
      changes.push({
        section: sectionTitle,
        changeType: 'Added',
        oldContent: [],
        newContent: [newItem],
      });
    }
  }

  if (maxItems === 0) {
    changes.push({
      section: sectionTitle,
      changeType: 'Unchanged',
      oldContent: [],
      newContent: [],
    });
  }

  return changes;
};

const buildUnchangedRecommendations = (details: ComparisonChange[]): Recommendation[] => {
  return details
    .filter(change => change.changeType === 'Unchanged')
    .slice(0, 15)
    .map(change => ({
      section: change.section,
      direct: 'Confirm this item is still correct and aligned with current objectives.',
      neutral: 'This item did not change between versions.',
    }));
};

export const compareReports = async (
  oldReport: ParsedReport,
  newReport: ParsedReport,
  fileName1: string,
  fileName2: string
): Promise<ComparisonResult> => {
  const oldIndex = buildSectionIndex(oldReport);
  const newIndex = buildSectionIndex(newReport);
  const details: ComparisonChange[] = [];

  const allSectionKeys = new Set([...oldIndex.keys(), ...newIndex.keys()]);

  allSectionKeys.forEach(key => {
    const oldSection = oldIndex.get(key);
    const newSection = newIndex.get(key);

    if (oldSection && newSection) {
      details.push(...compareSectionItems(oldSection.title, oldSection.items, newSection.items));
    } else if (oldSection) {
      details.push({
        section: oldSection.title,
        changeType: 'Removed',
        oldContent: oldSection.items.length ? oldSection.items : [fileName1],
        newContent: [],
      });
    } else if (newSection) {
      details.push({
        section: newSection.title,
        changeType: 'Added',
        oldContent: [],
        newContent: newSection.items.length ? newSection.items : [fileName2],
      });
    }
  });

  const addedCount = details.filter(change => change.changeType === 'Added').length;
  const removedCount = details.filter(change => change.changeType === 'Removed').length;
  const modifiedCount = details.filter(change => change.changeType === 'Modified').length;
  const unchangedCount = details.filter(change => change.changeType === 'Unchanged').length;
  const totalItems = addedCount + removedCount + modifiedCount + unchangedCount;
  const changePercentage = totalItems === 0 ? 0 : ((addedCount + removedCount + modifiedCount) / totalItems) * 100;

  return {
    summary: {
      changePercentage,
      addedCount,
      removedCount,
      modifiedCount,
      language: detectLanguage([oldReport, newReport]),
    },
    details,
    recommendations: buildUnchangedRecommendations(details),
  };
};
