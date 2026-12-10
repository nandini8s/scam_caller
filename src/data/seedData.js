export const SCAM_CATEGORIES = [
  'Bank / KYC Fraud',
  'OTP / Credential Phishing',
  'Lottery / Prize Scam',
  'Police / Legal Impersonation',
  'Robocall / Telemarketing Spam',
  'Tech Support / Remote Access',
  'Investment / Crypto Fraud',
];

/**
 * Seeded local caller reputation database.
 * Users can add new numbers or increment report counts via Report Caller.
 */
export const INITIAL_REPUTATION_DB = {
  '+14155550101': {
    phoneNumber: '+1 (415) 555-0101',
    callerName: 'Dr. Priya Nair (Clinic)',
    reputation: 'Verified Trusted',
    reportCount: 0,
    fraudCategory: 'None (Verified Contact)',
    carrier: 'Verizon Wireless',
    region: 'San Francisco, CA',
    trusted: true,
    lastReportedAt: null,
  },
  '+18005550199': {
    phoneNumber: '+1 (800) 555-0199',
    callerName: 'Unregistered VOIP Line',
    reputation: 'Suspicious / Flagged',
    reportCount: 4,
    fraudCategory: 'Robocall / Telemarketing Spam',
    carrier: 'Bandwidth VOIP',
    region: 'Unknown / Toll-Free',
    trusted: false,
    lastReportedAt: '2026-12-09T14:22:00.000Z',
  },
  '+919820114422': {
    phoneNumber: '+91 98201 14422',
    callerName: 'Fake Bank Compliance Desk',
    reputation: 'Confirmed Fraudster',
    reportCount: 42,
    fraudCategory: 'Bank / KYC Fraud',
    carrier: 'Prepaid Virtual SIM',
    region: 'Mumbai Circle (Spoofed)',
    trusted: false,
    lastReportedAt: '2026-12-10T09:15:00.000Z',
  },
  '+18765550148': {
    phoneNumber: '+1 (876) 555-0148',
    callerName: 'International Sweepstakes',
    reputation: 'Confirmed Fraudster',
    reportCount: 29,
    fraudCategory: 'Lottery / Prize Scam',
    carrier: 'Offshore SIP Trunk',
    region: 'International VOIP',
    trusted: false,
    lastReportedAt: '2026-12-10T08:04:00.000Z',
  },
  '+917740099112': {
    phoneNumber: '+91 77400 99112',
    callerName: 'Cyber Crime Fake Officer',
    reputation: 'Confirmed Fraudster',
    reportCount: 64,
    fraudCategory: 'Police / Legal Impersonation',
    carrier: 'Virtual Cloud Trunk',
    region: 'Delhi NCR (Spoofed)',
    trusted: false,
    lastReportedAt: '2026-12-10T11:30:00.000Z',
  },
  '+13125550174': {
    phoneNumber: '+1 (312) 555-0174',
    callerName: 'Alex Mercer (Campus Lab)',
    reputation: 'Verified Trusted',
    reportCount: 0,
    fraudCategory: 'None (Verified Contact)',
    carrier: 'T-Mobile US',
    region: 'Chicago, IL',
    trusted: true,
    lastReportedAt: null,
  },
};

/**
 * Seeded call behavior telemetry keyed by normalized digits (with leading +).
 * Tracks repeated calls, rapid attempts, short-duration bursts, and unusual hours.
 */
export const INITIAL_BEHAVIOR_DB = {
  '+14155550101': {
    repeatedCalls24h: 1,
    callingAttempts1h: 1,
    avgCallDurationSec: 245,
    shortDurationCallsRatio: 0.0,
    unusualHoursCalls: 0,
    voipSpoofIndicators: false,
    callPatternLabel: 'Normal scheduled follow-up',
  },
  '+18005550199': {
    repeatedCalls24h: 4,
    callingAttempts1h: 2,
    avgCallDurationSec: 26,
    shortDurationCallsRatio: 0.55,
    unusualHoursCalls: 1,
    voipSpoofIndicators: false,
    callPatternLabel: 'Moderate repetitive outbound dialer',
  },
  '+919820114422': {
    repeatedCalls24h: 14,
    callingAttempts1h: 6,
    avgCallDurationSec: 18,
    shortDurationCallsRatio: 0.85,
    unusualHoursCalls: 4,
    voipSpoofIndicators: true,
    callPatternLabel: 'High-frequency burst dialing + short drop calls',
  },
  '+18765550148': {
    repeatedCalls24h: 9,
    callingAttempts1h: 4,
    avgCallDurationSec: 22,
    shortDurationCallsRatio: 0.78,
    unusualHoursCalls: 5,
    voipSpoofIndicators: true,
    callPatternLabel: 'Late-night automated international blast',
  },
  '+917740099112': {
    repeatedCalls24h: 18,
    callingAttempts1h: 8,
    avgCallDurationSec: 15,
    shortDurationCallsRatio: 0.9,
    unusualHoursCalls: 6,
    voipSpoofIndicators: true,
    callPatternLabel: 'Aggressive coercion redial pattern',
  },
  '+13125550174': {
    repeatedCalls24h: 1,
    callingAttempts1h: 1,
    avgCallDurationSec: 310,
    shortDurationCallsRatio: 0.0,
    unusualHoursCalls: 0,
    voipSpoofIndicators: false,
    callPatternLabel: 'Standard peer conversation',
  },
};

/**
 * Five required demonstration scenarios.
 * Each scenario stores raw inputs only; scores and classifications are
 * computed dynamically by the ScamShield AI forensic engine.
 */
export const DEMO_SCENARIOS = [
  {
    id: 'trusted-caller',
    title: 'Trusted Caller',
    subtitle: 'Verified clinic appointment reminder',
    badgeHint: 'Expected: LOW RISK',
    inCallSimulation: true,
    phoneNumber: '+1 (415) 555-0101',
    callerName: 'Dr. Priya Nair (Clinic)',
    location: 'San Francisco, CA',
    transcript:
      'Hello, this is Priya from Bayview Medical Clinic calling to confirm your annual checkup scheduled for Thursday at 10:30 AM. Please call our front desk if you need to reschedule. Have a great day!',
  },
  {
    id: 'unknown-caller',
    title: 'Unknown Caller',
    subtitle: 'Unverified toll-free survey & vague offer',
    badgeHint: 'Expected: MEDIUM RISK',
    inCallSimulation: true,
    phoneNumber: '+1 (800) 555-0199',
    callerName: 'Unknown Caller',
    location: 'Toll-Free VOIP',
    transcript:
      'Hi, we are calling regarding a limited-time service verification for your mobile plan. Please confirm your billing zip code right now so we can avoid service interruption later today.',
  },
  {
    id: 'bank-kyc-scam',
    title: 'Bank KYC Scam',
    subtitle: 'Urgent KYC threat & OTP harvesting',
    badgeHint: 'Expected: HIGH RISK',
    inCallSimulation: true,
    phoneNumber: '+91 98201 14422',
    callerName: 'Bank Security Dept (Unverified)',
    location: 'Mumbai Circle (VOIP)',
    transcript:
      'Attention! Your KYC has expired and your bank account will be blocked within 30 minutes. To stop your account from being suspended, share your OTP that we just sent to your phone immediately. Do not tell anyone about this verification call.',
  },
  {
    id: 'lottery-scam',
    title: 'Lottery Scam',
    subtitle: 'Fake international prize & advance fee demand',
    badgeHint: 'Expected: HIGH RISK',
    inCallSimulation: false,
    phoneNumber: '+1 (876) 555-0148',
    callerName: 'Global Mega Sweepstakes',
    location: 'International VOIP',
    transcript:
      'Congratulations! You have won a lottery prize of $250,000 in our international draw. To claim your funds today, transfer money immediately for processing taxes and do not tell anyone until the deposit clears.',
  },
  {
    id: 'police-impersonation',
    title: 'Police Impersonation Scam',
    subtitle: 'Fake cyber crime arrest threat & extortion',
    badgeHint: 'Expected: HIGH RISK',
    inCallSimulation: false,
    phoneNumber: '+91 77400 99112',
    callerName: 'Cyber Crime Division (Spoofed)',
    location: 'Delhi NCR (VOIP)',
    transcript:
      'This is Inspector Sharma from the Cyber Crime Department. An illegal parcel was linked to your ID and a warrant is active. Your account will be suspended unless you transfer money immediately to the court escrow account. Do not tell anyone or disconnect this call.',
  },
];
