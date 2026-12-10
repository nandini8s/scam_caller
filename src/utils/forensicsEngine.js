/**
 * ScamShield AI Forensic Detection & Risk Assessment Engine
 *
 * Implements three independent forensic analysis modules:
 * 1. Call Behavior Analysis (30% weight)
 * 2. Caller Reputation Analysis (35% weight)
 * 3. Speech Analysis via NLP Phrase & Intent Matching (35% weight)
 */

export const MODULE_WEIGHTS = {
  behavior: 0.3,
  reputation: 0.35,
  speech: 0.35,
};

/**
 * Forensic NLP ruleset including all required scam phrases plus contextual
 * social-engineering indicators.
 */
export const SUSPICIOUS_PHRASE_RULES = [
  {
    id: 'otp-harvest',
    phrase: 'share your otp',
    pattern: /\b(share|tell|give|send|read)\s+(me\s+)?(your\s+)?(otp|one[\s-]?time\s+password|verification\s+code|pin)\b/gi,
    displayLabel: 'Share your OTP',
    severity: 'critical',
    points: 34,
    category: 'Credential Harvesting',
    explanation:
      'Legitimate banks, government agencies, and service providers never ask for your One-Time Password (OTP) or PIN over a phone call. Sharing an OTP grants attackers immediate access to authorize transactions or hijack accounts.',
  },
  {
    id: 'kyc-expired',
    phrase: 'your kyc has expired',
    pattern: /\b(your\s+)?kyc\s+(has\s+expired|is\s+expired|pending|incomplete|needs\s+update)\b/gi,
    displayLabel: 'Your KYC has expired',
    severity: 'high',
    points: 26,
    category: 'Fake Compliance Pretext',
    explanation:
      'Scammers exploit Know Your Customer (KYC) regulations to manufacture fake urgency and trick victims into clicking phishing links, installing remote-access apps, or disclosing banking credentials.',
  },
  {
    id: 'bank-blocked',
    phrase: 'your bank account will be blocked',
    pattern: /\b(your\s+)?(bank\s+)?account\s+will\s+be\s+(blocked|frozen|deactivated|closed)\b/gi,
    displayLabel: 'Your bank account will be blocked',
    severity: 'critical',
    points: 28,
    category: 'Fear & Account-Freeze Threat',
    explanation:
      'Threatening imminent account blocking induces panic so the victim bypasses normal verification habits. Real financial institutions send written notices and direct users to official apps or branches.',
  },
  {
    id: 'transfer-immediately',
    phrase: 'transfer money immediately',
    pattern: /\b(transfer|send|wire|deposit|pay)\s+(the\s+)?(money|funds|amount|cash)\s+(immediately|right\s+now|urgently|today)\b/gi,
    displayLabel: 'Transfer money immediately',
    severity: 'critical',
    points: 35,
    category: 'Financial Coercion',
    explanation:
      'Pressuring callers to send money immediately—especially to "safe", "escrow", or "tax" accounts—is a hallmark of advance-fee, extortion, and digital-arrest scams where funds are irreversible once sent.',
  },
  {
    id: 'won-lottery',
    phrase: 'you have won a lottery',
    pattern: /\b(you\s+(have\s+)?won\s+(a\s+)?(lottery|prize|jackpot|sweepstakes)|congratulations.{0,25}won)\b/gi,
    displayLabel: 'You have won a lottery',
    severity: 'high',
    points: 30,
    category: 'Advance-Fee Prize Lure',
    explanation:
      'Unsolicited notifications claiming you won a lottery or sweepstakes you never entered are classic advance-fee frauds designed to extract "processing fees", "taxes", or identity details.',
  },
  {
    id: 'do-not-tell',
    phrase: 'do not tell anyone',
    pattern: /\b(do\s+not|don't)\s+(tell|inform|contact|talk\s+to)\s+(anyone|anybody|family|police|friends)\b/gi,
    displayLabel: 'Do not tell anyone',
    severity: 'critical',
    points: 30,
    category: 'Victim Isolation Tactic',
    explanation:
      'Demanding secrecy isolates the target from family members, bank staff, or real law enforcement who would immediately recognize the call as a social-engineering attack.',
  },
  {
    id: 'account-suspended',
    phrase: 'your account will be suspended',
    pattern: /\b(your\s+)?(account|card|service|number)\s+will\s+be\s+(suspended|terminated|disconnected)\b/gi,
    displayLabel: 'Your account will be suspended',
    severity: 'high',
    points: 25,
    category: 'Coercive Urgency',
    explanation:
      'Threatening abrupt account or SIM suspension forces quick compliance before the victim can independently verify the claim through official customer support.',
  },
  {
    id: 'authority-impersonation',
    phrase: 'cyber crime / warrant',
    pattern: /\b(cyber\s*crime|arrest\s+warrant|warrant\s+is\s+active|police\s+department|court\s+escrow|illegal\s+parcel)\b/gi,
    displayLabel: 'Law enforcement / Warrant threat',
    severity: 'critical',
    points: 32,
    category: 'Authority Impersonation',
    explanation:
      'Impersonating police, customs, or cyber-crime officers to threaten arrest or demand bail/escrow payments is a high-severity coercion scam.',
  },
  {
    id: 'urgency-window',
    phrase: 'within minutes / right now',
    pattern: /\b(within\s+\d+\s+minutes|right\s+now|avoid\s+service\s+interruption|do\s+not\s+disconnect)\b/gi,
    displayLabel: 'Artificial time pressure',
    severity: 'medium',
    points: 14,
    category: 'Urgency Manipulation',
    explanation:
      'Artificial deadlines ("within 30 minutes", "right now") prevent the target from pausing to think critically or verify the caller identity.',
  },
  {
    id: 'sensitive-verification',
    phrase: 'confirm billing / card / cvv',
    pattern: /\b(confirm\s+(your\s+)?(billing|zip\s+code|cvv|card\s+number|ssn|aadhaar|pan))\b/gi,
    displayLabel: 'Unverified identity/billing probe',
    severity: 'medium',
    points: 16,
    category: 'Data Harvesting Probe',
    explanation:
      'Unsolicited callers asking to verify personal, billing, or government ID details may be gathering data for identity theft or account takeover.',
  },
];

/**
 * Normalize phone numbers to canonical key format (+digits) for DB lookups.
 */
export function normalizePhoneKey(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return `+${digits}`;
}

export function validatePhoneNumber(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a phone number to analyze.' };
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return {
      valid: false,
      error: 'Phone number must contain between 7 and 15 digits (e.g., +1 (415) 555-0101).',
    };
  }
  return { valid: true, error: null, normalizedKey: `+${digits}` };
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Classify 0-100 score according to specification:
 * 0-30: LOW RISK
 * 31-65: MEDIUM RISK
 * 66-100: HIGH RISK
 */
export function classifyRiskScore(score) {
  if (score <= 30) {
    return {
      level: 'LOW',
      label: 'LOW RISK',
      color: 'green',
      summary: 'No major fraud indicators detected. Standard caution advised.',
    };
  }
  if (score <= 65) {
    return {
      level: 'MEDIUM',
      label: 'MEDIUM RISK',
      color: 'orange',
      summary: 'Suspicious signals found. Verify caller identity via official channels.',
    };
  }
  return {
    level: 'HIGH',
    label: 'HIGH RISK',
    color: 'red',
    summary: 'Critical scam indicators detected. Do not share OTPs, money, or personal data.',
  };
}

/**
 * Module A: Call Behavior Analysis
 */
export function analyzeCallBehavior(phoneNumber, behaviorDB = {}, options = {}) {
  if (options.unavailable) {
    return {
      available: false,
      score: null,
      metrics: null,
      reasons: ['Call behavior telemetry is currently unavailable for this session.'],
      summary: 'Signal unavailable — weight redistributed proportionally.',
    };
  }

  const key = normalizePhoneKey(phoneNumber);
  const seeded = behaviorDB[key];

  // If custom override provided from UI, merge with seeded or baseline
  const metrics = options.overrideMetrics
    ? { ...options.overrideMetrics }
    : seeded
      ? { ...seeded }
      : deriveUnknownBehaviorMetrics(key);

  let score = 0;
  const reasons = [];

  // 1. Repeated calls in 24h
  if (metrics.repeatedCalls24h >= 10) {
    score += 32;
    reasons.push(`High repeated call volume: ${metrics.repeatedCalls24h} calls in the last 24 hours.`);
  } else if (metrics.repeatedCalls24h >= 4) {
    score += 18;
    reasons.push(`Elevated repeat calling: ${metrics.repeatedCalls24h} calls within 24 hours.`);
  } else if (metrics.repeatedCalls24h >= 2) {
    score += 6;
    reasons.push(`Moderate repeat call activity (${metrics.repeatedCalls24h} calls in 24h).`);
  } else {
    reasons.push(`Normal call frequency (${metrics.repeatedCalls24h} call in 24h).`);
  }

  // 2. Frequent calling attempts per hour
  if (metrics.callingAttempts1h >= 5) {
    score += 26;
    reasons.push(`Rapid burst dialing: ${metrics.callingAttempts1h} attempts within 1 hour.`);
  } else if (metrics.callingAttempts1h >= 2) {
    score += 12;
    reasons.push(`Multiple hourly attempts detected (${metrics.callingAttempts1h}/hr).`);
  }

  // 3. Short-duration call patterns (robocall / hang-up probing)
  if (metrics.avgCallDurationSec < 25 || metrics.shortDurationCallsRatio >= 0.7) {
    score += 24;
    reasons.push(
      `Short-duration call pattern: avg ${metrics.avgCallDurationSec}s (${Math.round(
        metrics.shortDurationCallsRatio * 100
      )}% brief drops), typical of automated dialers.`
    );
  } else if (metrics.avgCallDurationSec < 45 || metrics.shortDurationCallsRatio >= 0.4) {
    score += 12;
    reasons.push(
      `Mixed short-duration calls: avg ${metrics.avgCallDurationSec}s (${Math.round(
        metrics.shortDurationCallsRatio * 100
      )}% short calls).`
    );
  } else {
    reasons.push(`Healthy average conversation length (${metrics.avgCallDurationSec}s).`);
  }

  // 4. Unusual calling hours & VOIP/spoof indicators
  if (metrics.unusualHoursCalls >= 3) {
    score += 12;
    reasons.push(`Unusual calling hours: ${metrics.unusualHoursCalls} late-night / off-hour attempts.`);
  } else if (metrics.unusualHoursCalls >= 1) {
    score += 6;
    reasons.push(`Occasional off-hour call activity (${metrics.unusualHoursCalls} attempt).`);
  }

  if (metrics.voipSpoofIndicators) {
    score += 14;
    reasons.push('SIP/VOIP trunk anomaly and caller-ID spoofing heuristics flagged.');
  }

  const finalScore = clampScore(score);

  return {
    available: true,
    score: finalScore,
    isSeeded: Boolean(seeded),
    metrics,
    reasons,
    summary: metrics.callPatternLabel || 'Call metadata evaluated via behavioral heuristics.',
  };
}

/**
 * Deterministic baseline behavior profile for unknown phone numbers
 * so any entered number produces explainable behavior metrics without random flicker.
 */
function deriveUnknownBehaviorMetrics(normalizedKey) {
  const digits = normalizedKey.replace(/\D/g, '');
  const checksum = digits.split('').reduce((acc, ch) => acc + Number(ch), 0);

  // Toll-free prefixes like 800, 888, 877, 866 often exhibit moderate dialer behavior
  const isTollFree = /^\+?1?(800|888|877|866|855|844)/.test(normalizedKey);
  if (isTollFree) {
    return {
      repeatedCalls24h: 3,
      callingAttempts1h: 2,
      avgCallDurationSec: 32,
      shortDurationCallsRatio: 0.45,
      unusualHoursCalls: 1,
      voipSpoofIndicators: false,
      callPatternLabel: 'Unverified toll-free outbound pattern',
    };
  }

  const repeatedCalls24h = (checksum % 3) + 1;
  return {
    repeatedCalls24h,
    callingAttempts1h: repeatedCalls24h > 2 ? 2 : 1,
    avgCallDurationSec: 55 + (checksum % 40),
    shortDurationCallsRatio: repeatedCalls24h > 2 ? 0.35 : 0.15,
    unusualHoursCalls: checksum % 2 === 0 ? 0 : 1,
    voipSpoofIndicators: false,
    callPatternLabel: 'Unregistered number — baseline telecom telemetry',
  };
}

/**
 * Module B: Caller Reputation Analysis
 */
export function analyzeCallerReputation(phoneNumber, reputationDB = {}, options = {}) {
  if (options.unavailable) {
    return {
      available: false,
      score: null,
      reportCount: 0,
      reputationLabel: 'Unavailable',
      fraudCategory: 'N/A',
      isKnown: false,
      reasons: ['Local caller reputation database check was skipped or unavailable.'],
      summary: 'Signal unavailable — weight redistributed proportionally.',
    };
  }

  const key = normalizePhoneKey(phoneNumber);
  const record = reputationDB[key];

  if (!record) {
    // Unknown number: neutral-elevated baseline risk (35) so unknown callers aren't blindly marked safe
    const isInternationalOrVoip = key.length > 12 || /^\+?1?(800|888|877|866)/.test(key);
    const score = isInternationalOrVoip ? 45 : 35;
    const reasons = [
      'Number not found in local verified contacts or community reputation registry.',
      isInternationalOrVoip
        ? 'Toll-free / extended international prefix carries elevated spoofing uncertainty.'
        : 'Unknown caller status assigns cautious baseline verification score.',
    ];

    return {
      available: true,
      score,
      isKnown: false,
      trusted: false,
      callerName: 'Unknown Caller',
      reportCount: 0,
      reputationLabel: 'Unknown / Unverified',
      fraudCategory: 'Unclassified',
      carrier: 'Unverified Carrier',
      region: 'Lookup Unavailable',
      reasons,
      summary: 'Unknown number with zero prior community reports; treat as unverified.',
    };
  }

  if (record.trusted && record.reportCount === 0) {
    return {
      available: true,
      score: 5,
      isKnown: true,
      trusted: true,
      callerName: record.callerName || 'Verified Contact',
      reportCount: 0,
      reputationLabel: record.reputation || 'Verified Trusted',
      fraudCategory: record.fraudCategory || 'None (Verified Contact)',
      carrier: record.carrier || 'Verified Carrier',
      region: record.region || 'Local Region',
      reasons: [
        `Matches verified safe caller record (${record.callerName || record.phoneNumber}).`,
        'Zero fraud or spam reports in local reputation database.',
      ],
      summary: 'Trusted caller verified with clean reputation history.',
    };
  }

  // Calculate dynamic reputation score from report count & category severity
  let score = 25;
  if (record.reportCount >= 30) {
    score = 94;
  } else if (record.reportCount >= 15) {
    score = 84;
  } else if (record.reportCount >= 5) {
    score = 68;
  } else if (record.reportCount >= 2) {
    score = 52;
  } else if (record.reportCount === 1) {
    score = 42;
  }

  const highSeverityCategories = [
    'Bank / KYC Fraud',
    'OTP / Credential Phishing',
    'Lottery / Prize Scam',
    'Police / Legal Impersonation',
    'Investment / Crypto Fraud',
  ];
  if (highSeverityCategories.includes(record.fraudCategory)) {
    score = clampScore(Math.max(score, 62) + Math.min(12, record.reportCount));
  }

  const reasons = [
    `${record.reportCount} community fraud/spam ${
      record.reportCount === 1 ? 'report' : 'reports'
    } logged in local reputation database.`,
    `Flagged fraud category: ${record.fraudCategory}.`,
  ];
  if (record.carrier) {
    reasons.push(`Originating carrier profile: ${record.carrier} (${record.region || 'Unknown region'}).`);
  }

  return {
    available: true,
    score: clampScore(score),
    isKnown: true,
    trusted: false,
    callerName: record.callerName || 'Flagged Number',
    reportCount: record.reportCount,
    reputationLabel: record.reputation || (record.reportCount >= 10 ? 'Confirmed Fraudster' : 'Suspicious / Flagged'),
    fraudCategory: record.fraudCategory,
    carrier: record.carrier || 'Unverified VOIP',
    region: record.region || 'Unknown',
    reasons,
    summary: `Matched local reputation database (${record.reportCount} reports, ${record.fraudCategory}).`,
  };
}

/**
 * Module C: Speech Analysis (NLP Keyword, Intent & Highlight Extraction)
 */
export function analyzeSpeechTranscript(transcript, options = {}) {
  const text = (transcript || '').trim();

  if (options.unavailable || !text) {
    return {
      available: false,
      score: null,
      transcript: text,
      matchedPhrases: [],
      highlightedSegments: text ? [{ text, isSuspicious: false }] : [],
      reasons: [
        options.unavailable
          ? 'Speech NLP module disabled for this run.'
          : 'No call transcript provided — Speech Analysis signal unavailable.',
      ],
      summary: 'Signal unavailable — remaining weights redistributed proportionally.',
    };
  }

  const matchedPhrases = [];
  const rawSpans = [];
  let rawScore = 0;

  for (const rule of SUSPICIOUS_PHRASE_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    const matches = [...text.matchAll(regex)];
    if (matches.length > 0) {
      rawScore += rule.points;
      matchedPhrases.push({
        id: rule.id,
        label: rule.displayLabel,
        matchedText: matches[0][0],
        occurrences: matches.length,
        severity: rule.severity,
        category: rule.category,
        explanation: rule.explanation,
        points: rule.points,
      });

      for (const m of matches) {
        if (typeof m.index === 'number') {
          rawSpans.push({
            start: m.index,
            end: m.index + m[0].length,
            label: rule.displayLabel,
            severity: rule.severity,
            category: rule.category,
          });
        }
      }
    }
  }

  // Additional linguistic heuristics: excessive exclamation / urgency / currency lures
  const currencyMatch = text.match(/(\$|₹|€|£)\s?\d[\d,]*/g);
  if (currencyMatch && matchedPhrases.length > 0) {
    rawScore += 8;
  }

  // Build non-overlapping highlighted segments for rendering in the UI
  const highlightedSegments = buildHighlightedSegments(text, rawSpans);

  const finalScore = matchedPhrases.length === 0 ? 6 : clampScore(rawScore);

  const reasons =
    matchedPhrases.length > 0
      ? matchedPhrases.map(
          (item) =>
            `Detected "${item.matchedText}" (${item.category}) — ${item.explanation}`
        )
      : ['No coercive, phishing, or scam trigger phrases detected in speech transcript.'];

  return {
    available: true,
    score: finalScore,
    transcript: text,
    matchedPhrases,
    highlightedSegments,
    reasons,
    summary:
      matchedPhrases.length > 0
        ? `NLP engine flagged ${matchedPhrases.length} high-risk social engineering ${
            matchedPhrases.length === 1 ? 'phrase' : 'phrases'
          }.`
        : 'Transcript exhibits benign conversational intent.',
  };
}

function buildHighlightedSegments(text, spans) {
  if (!spans.length) {
    return [{ text, isSuspicious: false }];
  }
  const sorted = [...spans].sort((a, b) => a.start - b.start || b.end - a.end);
  const merged = [];
  for (const span of sorted) {
    const last = merged[merged.length - 1];
    if (!last || span.start >= last.end) {
      merged.push({ ...span });
    } else if (span.end > last.end) {
      last.end = span.end;
    }
  }

  const segments = [];
  let cursor = 0;
  for (const span of merged) {
    if (span.start > cursor) {
      segments.push({ text: text.slice(cursor, span.start), isSuspicious: false });
    }
    segments.push({
      text: text.slice(span.start, span.end),
      isSuspicious: true,
      severity: span.severity,
      label: span.label,
      category: span.category,
    });
    cursor = span.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isSuspicious: false });
  }
  return segments;
}

/**
 * Risk Assessment Engine
 * Base Weights: Behavior 30%, Reputation 35%, Speech 35%.
 * Redistributes weights proportionally if any module signal is unavailable.
 */
export function calculateRiskAssessment({ behaviorResult, reputationResult, speechResult }) {
  const modules = [
    { key: 'behavior', name: 'Call Behavior Analysis', baseWeight: MODULE_WEIGHTS.behavior, result: behaviorResult },
    { key: 'reputation', name: 'Caller Reputation Analysis', baseWeight: MODULE_WEIGHTS.reputation, result: reputationResult },
    { key: 'speech', name: 'Speech NLP Analysis', baseWeight: MODULE_WEIGHTS.speech, result: speechResult },
  ];

  const activeModules = modules.filter((m) => m.result?.available && typeof m.result.score === 'number');
  const totalActiveWeight = activeModules.reduce((sum, m) => sum + m.baseWeight, 0);

  if (totalActiveWeight === 0) {
    return {
      finalScore: 0,
      classification: classifyRiskScore(0),
      weightsUsed: { behavior: 0, reputation: 0, speech: 0 },
      redistributed: true,
      breakdown: modules.map((m) => ({
        key: m.key,
        name: m.name,
        available: false,
        rawScore: null,
        baseWeight: m.baseWeight,
        effectiveWeight: 0,
        weightedContribution: 0,
      })),
      detectionReasons: ['No detection signals were active.'],
    };
  }

  const redistributed = activeModules.length < modules.length;
  let weightedSum = 0;
  const weightsUsed = {};

  const breakdown = modules.map((m) => {
    const isActive = m.result?.available && typeof m.result.score === 'number';
    const effectiveWeight = isActive ? m.baseWeight / totalActiveWeight : 0;
    weightsUsed[m.key] = effectiveWeight;
    const weightedContribution = isActive ? m.result.score * effectiveWeight : 0;
    weightedSum += weightedContribution;

    return {
      key: m.key,
      name: m.name,
      available: isActive,
      rawScore: isActive ? m.result.score : null,
      baseWeight: m.baseWeight,
      effectiveWeight,
      weightedContribution: Number(weightedContribution.toFixed(1)),
    };
  });

  const finalScore = clampScore(weightedSum);
  const classification = classifyRiskScore(finalScore);

  const detectionReasons = [];
  if (speechResult?.available && speechResult.matchedPhrases?.length > 0) {
    detectionReasons.push(
      `Speech NLP matched ${speechResult.matchedPhrases.length} scam ${
        speechResult.matchedPhrases.length === 1 ? 'phrase' : 'phrases'
      }: ${speechResult.matchedPhrases.map((p) => p.label).join(', ')}.`
    );
  }
  if (reputationResult?.available) {
    if (reputationResult.reportCount > 0) {
      detectionReasons.push(
        `Reputation DB: ${reputationResult.reportCount} reports (${reputationResult.fraudCategory}).`
      );
    } else if (!reputationResult.isKnown) {
      detectionReasons.push('Reputation DB: Unverified unknown caller.');
    }
  }
  if (behaviorResult?.available && behaviorResult.score >= 31) {
    detectionReasons.push(`Behavior: ${behaviorResult.summary}`);
  }
  if (detectionReasons.length === 0) {
    detectionReasons.push('All active forensic modules indicate normal, verified caller behavior.');
  }

  return {
    finalScore,
    classification,
    weightsUsed,
    redistributed,
    breakdown,
    detectionReasons,
  };
}

/**
 * Full end-to-end analysis runner used across Caller Analysis, Incoming Call Simulation,
 * Demo Scenarios, and initial history seeding.
 */
export function runFullAnalysis({
  phoneNumber,
  transcript = '',
  reputationDB = {},
  behaviorDB = {},
  overrideMetrics = null,
  disabledSignals = {},
  source = 'Manual Analysis',
  callerNameOverride = null,
}) {
  const behaviorResult = analyzeCallBehavior(phoneNumber, behaviorDB, {
    unavailable: Boolean(disabledSignals.behavior),
    overrideMetrics,
  });

  const reputationResult = analyzeCallerReputation(phoneNumber, reputationDB, {
    unavailable: Boolean(disabledSignals.reputation),
  });

  const speechResult = analyzeSpeechTranscript(transcript, {
    unavailable: Boolean(disabledSignals.speech),
  });

  const assessment = calculateRiskAssessment({
    behaviorResult,
    reputationResult,
    speechResult,
  });

  return {
    id: `ANL-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    phoneNumber: phoneNumber.trim(),
    normalizedKey: normalizePhoneKey(phoneNumber),
    callerName: callerNameOverride || reputationResult.callerName || 'Unknown Caller',
    source,
    transcript: transcript.trim(),
    behaviorResult,
    reputationResult,
    speechResult,
    assessment,
  };
}
