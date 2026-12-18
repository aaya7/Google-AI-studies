import { ComparisonCriterion, DecisionAnalysis, DecisionOption } from '../types/decision';

export interface OptionScoreSummary {
  optionId: string;
  optionName: string;
  weightedAverage: number; // 0.0 - 10.0
  weightedPercent: number; // 0 - 100
  rank: number;
  isTiedForFirst: boolean;
}

export function computeWeightedScores(
  options: DecisionOption[],
  criteria: ComparisonCriterion[],
  weights: Record<string, number>
): OptionScoreSummary[] {
  if (options.length === 0) return [];

  const totals = options.map((opt) => {
    let weightedSum = 0;
    let totalWeight = 0;

    for (const criterion of criteria) {
      const weight = weights[criterion.id] ?? criterion.defaultWeight ?? 3;
      const cell = criterion.cells.find((c) => c.optionId === opt.id);
      const score = cell ? cell.score : 5;
      weightedSum += score * weight;
      totalWeight += weight;
    }

    const avg = totalWeight > 0 ? weightedSum / totalWeight : 0;
    return {
      optionId: opt.id,
      optionName: opt.name,
      weightedAverage: Number(avg.toFixed(1)),
      weightedPercent: Math.round(avg * 10),
    };
  });

  const sortedUniqueScores = Array.from(new Set(totals.map((t) => t.weightedAverage))).sort(
    (a, b) => b - a
  );
  const topScore = sortedUniqueScores[0] ?? 0;
  const firstCount = totals.filter((t) => t.weightedAverage === topScore).length;

  return totals.map((item) => ({
    ...item,
    rank: sortedUniqueScores.indexOf(item.weightedAverage) + 1,
    isTiedForFirst: item.weightedAverage === topScore && firstCount > 1,
  }));
}

export function exportDecisionToMarkdown(decision: DecisionAnalysis): string {
  const scores = computeWeightedScores(decision.options, decision.criteria, decision.weights);
  const lines: string[] = [];

  lines.push(`# ${decision.title}`);
  lines.push('');
  lines.push(`**Decision Prompt:** ${decision.prompt}`);
  if (decision.priorities) {
    lines.push(`**Priorities:** ${decision.priorities}`);
  }
  lines.push('');
  lines.push(`## Synthesis`);
  lines.push(decision.summary);
  lines.push('');
  lines.push(`**Key Tiebreaker Question:** ${decision.tiebreakerQuestion}`);
  lines.push('');

  lines.push(`## Weighted Standing`);
  for (const s of [...scores].sort((a, b) => a.rank - b.rank)) {
    lines.push(`- #${s.rank} ${s.optionName}: ${s.weightedAverage.toFixed(1)} / 10 (${s.weightedPercent}%)`);
  }
  lines.push('');

  lines.push(`## Pros & Cons`);
  for (const opt of decision.options) {
    lines.push(`### ${opt.name}`);
    if (opt.tagline) lines.push(`_${opt.tagline}_`);
    lines.push('');
    lines.push(`**Pros:**`);
    for (const pro of opt.pros.filter((p) => !p.muted)) {
      lines.push(`- [${pro.impact} impact] ${pro.text} — ${pro.rationale}`);
    }
    lines.push('');
    lines.push(`**Cons:**`);
    for (const con of opt.cons.filter((c) => !c.muted)) {
      lines.push(`- [${con.impact} impact] ${con.text} — ${con.rationale}`);
    }
    lines.push('');
  }

  lines.push(`## Comparison Table`);
  const header = ['Criterion', 'Weight', ...decision.options.map((o) => o.name)];
  lines.push(`| ${header.join(' | ')} |`);
  lines.push(`| ${header.map(() => '---').join(' | ')} |`);
  for (const crit of decision.criteria) {
    const w = decision.weights[crit.id] ?? crit.defaultWeight;
    const row = [
      crit.name,
      `${w}x`,
      ...decision.options.map((opt) => {
        const cell = crit.cells.find((c) => c.optionId === opt.id);
        return cell ? `${cell.score}/10 — ${cell.summary}` : '-';
      }),
    ];
    lines.push(`| ${row.join(' | ')} |`);
  }
  lines.push('');

  lines.push(`## SWOT Analysis`);
  for (const opt of decision.options) {
    lines.push(`### ${opt.name}`);
    lines.push(`- **Strengths:** ${opt.swot.strengths.join('; ')}`);
    lines.push(`- **Weaknesses:** ${opt.swot.weaknesses.join('; ')}`);
    lines.push(`- **Opportunities:** ${opt.swot.opportunities.join('; ')}`);
    lines.push(`- **Threats:** ${opt.swot.threats.join('; ')}`);
    lines.push('');
  }

  return lines.join('\n');
}
