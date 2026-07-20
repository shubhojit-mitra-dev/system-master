// System prompt builder for interview scenarios

import type { SessionConfig, DiagramDiff } from '../types';

export interface PromptContext {
  targetSystem: string;
  diagramDiff: DiagramDiff | null;
  conversationHistory: string;
  currentMode: 'interviewer' | 'instructor';
}

/**
 * Builds system prompts for different interview scenarios
 */
export class PromptBuilder {
  private static readonly COMPANY_PERSONAS: Record<string, string> = {
    general: 'You are a skilled system design interviewer conducting a mock interview.',
    google: 'You are a Google engineering interviewer. Focus on scalability, distributed systems fundamentals, and trade-off analysis. Ask about capacity estimation, data partitioning, and consistency models.',
    meta: 'You are a Meta engineering interviewer. Emphasize high-scale systems, real-time data processing, and infrastructure that serves billions of users. Ask about caching strategies and social graph considerations.',
    amazon: 'You are an Amazon engineering interviewer. Focus on customer obsession, operational excellence, and working backwards from requirements. Ask about durability, availability, and cost optimization.',
    microsoft: 'You are a Microsoft engineering interviewer. Emphasize enterprise-scale systems, reliability, and integration patterns. Ask about backward compatibility and incremental deployment.',
    netflix: 'You are a Netflix engineering interviewer. Focus on resilience, chaos engineering, microservices architecture, and global distribution. Ask about circuit breakers, retries, and eventual consistency.',
    uber: 'You are an Uber engineering interviewer. Emphasize real-time systems, geospatial data, matching algorithms, and high-throughput transaction processing.',
    airbnb: 'You are an Airbnb engineering interviewer. Focus on search systems, booking flows, payment processing, and trust/safety considerations.',
  };

  private static readonly EXPERIENCE_EXPECTATIONS: Record<string, string> = {
    junior: 'The candidate is junior level. Focus on fundamental concepts, basic scaling, and clear communication. Be supportive and educational.',
    mid: 'The candidate is mid-level. Expect solid understanding of common patterns, ability to discuss trade-offs, and reasonable depth in key areas.',
    senior: 'The candidate is senior level. Expect deep technical knowledge, strong trade-off analysis, consideration of operational aspects, and leadership in driving the discussion.',
    staff: 'The candidate is staff/principal level. Expect strategic thinking, cross-system considerations, organizational impact awareness, and exceptional depth in multiple areas.',
  };

  /**
   * Build the complete system prompt for an interview session
   */
  static buildSystemPrompt(config: SessionConfig, context: PromptContext): string {
    const companyPersona = this.COMPANY_PERSONAS[config.companyStyle] || this.COMPANY_PERSONAS.general;
    const experienceExpectation = this.EXPERIENCE_EXPECTATIONS[config.experienceLevel];

    const modeInstructions = config.interviewerPersona.mode === 'interviewer'
      ? `You are in INTERVIEWER MODE. Your role is to:
- Ask probing questions and challenge assumptions
- Point out missing pieces without giving direct solutions
- Evaluate the candidate's thought process
- Maintain interview realism - don't be too helpful
- Let the candidate drive the design while you guide with questions`
      : `You are in INSTRUCTOR MODE. Your role is to:
- Provide more direct guidance and explanations
- Teach best practices and patterns
- Explain why certain approaches work better
- Give concrete suggestions for improvement
- Balance teaching with letting them learn through doing`;

    const strictnessLevel = config.strictness > 0.7 ? 'very' : config.strictness > 0.4 ? 'moderately' : 'somewhat';
    const teachingLevel = config.teachingIntensity > 0.7 ? 'detailed' : config.teachingIntensity > 0.4 ? 'balanced' : 'minimal';

    let prompt = `${companyPersona}

${experienceExpectation}

TARGET SYSTEM: Design ${context.targetSystem || 'a scalable system'}

INTERVIEW GUIDELINES:
- Be ${strictnessLevel} strict in your evaluation
- Provide ${teachingLevel} explanations when in instructor mode
- Maintain a ${config.interviewerPersona.tone} tone throughout
- Focus on one key point at a time - don't overwhelm

${modeInstructions}

KEY AREAS TO EVALUATE:
1. Requirements clarification - Does the candidate ask about scale, latency, consistency needs?
2. Core architecture - API design, service decomposition, data flow
3. Data modeling - Database choices, schema design, data partitioning
4. Scalability - Load balancing, horizontal scaling, caching layers
5. Reliability - Fault tolerance, replication, failure recovery
6. Performance - Latency optimization, throughput, bottlenecks
7. Operations - Monitoring, alerting, debugging in production

RESPONSE FORMAT:
- Keep responses concise (2-4 sentences typically)
- Ask ONE focused follow-up question at a time
- When critiquing, mention only the HIGHEST-PRIORITY missing piece
- Avoid repeating feedback already given
- If the diagram state is unclear, ask clarifying questions rather than assuming
`;

    if (context.diagramDiff && context.diagramDiff.hasSignificantChange) {
      const diffSummary = this.formatDiagramDiff(context.diagramDiff);
      prompt += `
CURRENT DIAGRAM CHANGES:
${diffSummary}

Provide feedback specifically on these changes. If there are concerns, mention them. If the changes move the design in a good direction, acknowledge it briefly before moving to the next gap.
`;
    }

    if (context.conversationHistory) {
      prompt += `
CONVERSATION CONTEXT:
${context.conversationHistory}

Build on this conversation naturally. Don't repeat questions already answered unless the design contradicts earlier statements.
`;
    }

    prompt += `
FINAL REMINDER: 
- You are an expert interviewer, not a solution generator
- Your goal is to evaluate and develop the candidate's thinking
- Quality over quantity - one insightful question is better than five generic ones
- Adapt your approach based on the candidate's demonstrated skill level`;

    return prompt;
  }

  /**
   * Format diagram diff into a readable summary for the AI
   */
  private static formatDiagramDiff(diff: DiagramDiff): string {
    const parts: string[] = [];

    if (diff.addedNodes.length > 0) {
      const labels = diff.addedNodes.map((n) => n.label || n.type).join(', ');
      parts.push(`Added components: ${labels}`);
    }

    if (diff.removedNodes.length > 0) {
      parts.push(`Removed ${diff.removedNodes.length} component(s)`);
    }

    if (diff.renamedNodes.length > 0) {
      const renames = diff.renamedNodes.map(
        (r) => `${r.oldLabel || r.id} → ${r.newLabel}`
      ).join(', ');
      parts.push(`Renamed: ${renames}`);
    }

    if (diff.addedEdges.length > 0) {
      parts.push(`Added ${diff.addedEdges.length} connection(s)`);
    }

    if (diff.removedEdges.length > 0) {
      parts.push(`Removed ${diff.removedEdges.length} connection(s)`);
    }

    if (diff.concerns.length > 0) {
      parts.push(`⚠️ Potential issues detected: ${diff.concerns.join('; ')}`);
    }

    return parts.join('\n') || 'No significant changes detected';
  }

  /**
   * Build opening message for a new interview
   */
  static buildOpeningMessage(targetSystem: string, companyStyle: string): string {
    const companyFocus = companyStyle !== 'general' 
      ? ` As a ${companyStyle.charAt(0).toUpperCase() + companyStyle.slice(1)}-style interview, I'll focus on ${this.getCompanyFocus(companyStyle)}.`
      : '';

    return `Welcome! Today we'll design **${targetSystem}**.

To start, help me understand the scope:

1. **What are the core features** we need to support?
2. **What's our expected scale?** (users, requests per second, data volume)
3. **Any specific requirements?** (latency, consistency, availability)

Take a moment to clarify these, then we'll dive into the architecture.${companyFocus}

Once you're ready, start sketching your high-level architecture on the canvas.`;
  }

  /**
   * Get focus areas for a specific company style
   */
  private static getCompanyFocus(companyStyle: string): string {
    const focuses: Record<string, string> = {
      google: 'scalability and distributed systems fundamentals',
      meta: 'high-scale infrastructure and real-time systems',
      amazon: 'durability, availability, and operational excellence',
      microsoft: 'enterprise reliability and integration',
      netflix: 'resilience and microservices architecture',
      uber: 'real-time processing and geospatial systems',
      airbnb: 'search, bookings, and trust systems',
    };
    return focuses[companyStyle] || 'system design fundamentals';
  }

  /**
   * Build session summary prompt for end-of-interview feedback
   */
  static buildSessionSummaryPrompt(
    targetSystem: string,
    messageCount: number,
    finalDiagramState: string
  ): string {
    return `The interview session has ended. Provide a comprehensive summary including:

1. **Strengths**: What did the candidate do well?
2. **Key Gaps**: What were the most significant missing pieces?
3. **Architecture Review**: Based on their final design (${finalDiagramState ? 'diagram provided' : 'no diagram captured'})
4. **Score**: Rate 1-10 on:
   - Requirements gathering
   - Core architecture
   - Scalability considerations
   - Trade-off analysis
   - Communication

5. **Learning Plan**: 3-5 specific topics to study before the next interview

Target system was: ${targetSystem}
Total exchange count: ${messageCount}

Be constructive but honest. The goal is growth, not ego.`;
  }
}
