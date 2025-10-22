
## Project: Decentralized Ad Campaign Performance and Verification Ledger

### Overview
A decentralized platform for tracking, verifying, and auditing the performance of digital ad campaigns. Ad impressions, clicks, and conversion events are recorded, attested, and audited on-chain using modular Clarity smart contracts—ensuring transparency, fraud prevention, and trust for advertisers and publishers.

### Problem Statement
Digital advertising is plagued by fraud (fake clicks, bots), unverifiable performance claims, and opaque reporting. Existing solutions rely on intermediaries, are hard to audit, and rarely deliver provable data integrity.

### Goals
- Immutably track campaign performance metrics including impressions, clicks, conversions.
- Allow independent auditors and authorized verifiers to attest campaign results.
- Automate payments and rewards via smart contracts only upon verified milestones/targets.
- Provide real-time, open access to campaign results for all stakeholders.

---

## Contracts

### Contract #1: Ad Campaign Registry

**Purpose:**  
Records all campaign entries—campaign ID, owner, ad creative hash/URL, duration, targeted metrics, budget, and publisher list.

**Data Structure:**
```

(define-map campaigns
((campaign-id uint))
((owner principal)
(ad-creative-hash (buff 32))
(start-date uint)
(end-date uint)
(budget uint)
(target-impressions uint)
(target-clicks uint)
(status (string-ascii 16))      ;; "active", "completed", "audited"
)
)

```

**Justification:**  
Centralizes campaign metadata and forms the root index for all subsequent tracking and audit contracts.

---

### Contract #2: Performance Event Ledger

**Purpose:**  
Tracks impressions, clicks, conversions per campaign, with publisher/source and proof (report hash).

**Data Structure:**
```

(define-map events
((event-id uint))
((campaign-id uint)
(publisher principal)
(event-type (string-ascii 16))    ;; "impression", "click", "conversion"
(timestamp uint)
(proof-hash (buff 32))
)
)

```

**Justification:**  
Enables verifiable performance data, immutable event logs, and statistical analysis for ROI and fraud prevention.

---

### Contract #3: Auditor & Verifier Registry

**Purpose:**  
Registers auditors/verifiers, granting permission to attest campaign performance and approve payout conditions.

**Data Structure:**
```

(define-map verifiers
((principal principal))
((name (string-ascii 64))
(org (string-ascii 64))
(role (string-ascii 16))       ;; "auditor", "verifier", "publisher"
(status (string-ascii 16))
(registered-at uint)
)
)

```

**Justification:**  
Ensures only approved parties can sign off on performance stats and trigger automated payments.

---

### Contract #4: Automated Payment Contract

**Purpose:**  
Handles payments from advertisers to publishers (or users) based on verified campaign performance. Integrates milestone logic (e.g., pay only at 10,000 real clicks).

**Data Structure:**
```

(define-map payments
((payment-id uint))
((campaign-id uint)
(to principal)
(amount uint)
(milestone-type (string-ascii 16))   ;; "impressions", "clicks", "conversion"
(paid-at uint)
(tx-hash (buff 32))
(status (string-ascii 16))           ;; "locked", "released", "disputed"
)
)

```

**Justification:**  
Automates transparent value transfer, prevents manipulation, provides audit trails for every payment.

---

## Modular Design Rationale

- **Isolation:** Each contract tackles one domain: campaign, event tracking, verification, value transfer.
- **Composability:** Upgrades and extensions (new performance metrics, multi-party verification) can be added independently.
- **Security:** Explicit role and event controls, burn-block-height timekeeping, and immutable logs per Stacks/Clarity best practices.

---

## Deployment Order & Importance

| Order | Contract                       | Importance                     |
|-------|------------------------------- |------------------------------- |
| 1     | Ad Campaign Registry           | Foundation, central index      |
| 2     | Verifier/Auditor Registry      | Permission & attestation logic |
| 3     | Performance Event Ledger       | Performance tracking           |
| 4     | Payment Contract               | Automated value transfer       |

---

## User Flow

1. **Campaign Registration**
   - Advertiser creates new campaign, uploads creative, funds budget.
   - Publishers are registered and linked to campaign.

2. **Performance Event Tracking**
   - As ads are served, publishers log on-chain impressions/clicks (attested with proof hashes as needed).
   - Real-time event stats updated for campaign.

3. **Audit & Verification**
   - Auditors or verifiers review logged results.
   - Sign off on milestone achievement (e.g. 10,000 valid clicks), flag suspected fraud or discrepancies.

4. **Automated Payout**
   - Upon verification, smart contract triggers payments to publishers/users (as predefined: per click, per conversion).
   - All payments logged with tx hashes for public review.

5. **Dashboard & Analytics**
   - Advertisers, publishers, auditors, and even users view real-time performance and payment status via dashboard.

---

## Case Studies

### Case Study 1: Global E-Commerce Campaign

*Advertiser X* runs a retargeting campaign targeting 5 global e-commerce sites.

- Campaign goal: 100,000 impressions, $10,000 budget.
- Publishers log impressions and click events with on-chain proofs.
- Third-party auditor verifies results, flags suspicious click spikes due to bot activity; those clicks are excluded by consensus.
- Verified impressions and clicks trigger smart contract payouts to publishers.
- Both advertisers and publishers can audit payment history and event logs, eliminating reporting disputes.

### Case Study 2: User-Incentivized Engagement Ads

*Brand Y* distributes incentivized ads directly to wallet users.

- Campaign is funded; smart contract records user wallet addresses as valid recipients.
- Users log ad views and clickthrough engagement; results are attested by publisher platform and external auditor.
- Payment contract automatically pays users wallets for verified engagement, eliminating delay or fraud risk.
- Both user and brand access transparent, real-time dashboards and immutable proof of engagement.

---

## User Roles

- **Advertiser:** Registers campaign, supplies funds, monitors results.
- **Publisher:** Delivers ads, logs verified performance events, receives payments.
- **Verifier/Auditor:** Validates performance events and signs off for payout.
- **User:** May interact with incentivized ad campaigns; receives direct engagement rewards.
- **Admin:** Oversees registry of authorized actors, can pause contract, etc.

---

## Non-Functional Requirements

- **Security:** Role-based permissions for registry and milestone attestation; secure fund management.
- **Auditability:** All transactions (events, payments) are immutable and time-stamped.
- **Scalability:** Data structures and modular contracts support high-volume campaigns.
- **Transparency:** Real-time on-chain metrics accessible to all authorized parties.

---

## Technology Stack

- **Smart Contracts:** Clarity, following modular pattern, deployed on Stacks blockchain.
- **Frontend/Dashboard:** Stacks JS-powered analytics and campaign management.
- **Off-Chain Storage:** IPFS/Arweave for proof documents.
- **Security Tooling:** Audited contract logic; robust error and fraud detection.

```
