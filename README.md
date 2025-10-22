# Decentralized Ad Campaign Performance and Verification Ledger

A blockchain-based advertising transparency platform built on the Stacks blockchain using Clarity smart contracts. This system provides immutable, verifiable tracking of advertising campaign performance with independent verification mechanisms.

## Overview

The Decentralized Ad Campaign Performance and Verification Ledger addresses the critical challenges in digital advertising: transparency, accountability, and trust. By leveraging blockchain technology, this platform creates an immutable record of advertising campaign data, performance metrics, and independent verifications, ensuring all stakeholders have access to trustworthy, tamper-proof information.

### Key Features

- **Campaign Management**: Create, update, and manage advertising campaigns with complete lifecycle tracking
- **Performance Tracking**: Record and analyze real-time campaign metrics (impressions, clicks, conversions)
- **Independent Verification**: Third-party validators can verify campaign delivery and performance
- **Immutable Records**: All data stored on the Stacks blockchain, ensuring transparency and auditability
- **Access Control**: Role-based permissions ensuring only authorized parties can modify data
- **Reputation System**: Validator reputation scoring to ensure quality verifications

## Architecture

The platform consists of three independent smart contracts, each handling a specific aspect of the advertising verification ecosystem:

### 1. Ad Campaign Core (`ad-campaign-core.clar`)

**Purpose**: Manages the complete lifecycle of advertising campaigns, including creation, updates, status management, and ownership control.

**Key Functions**:
- Campaign creation with metadata (name, description, budget, duration)
- Campaign status management (active, paused, completed)
- Owner-only modification controls
- Campaign query and retrieval functions

**Data Structures**:
- Campaign registry (map: campaign-id → campaign-data)
- Campaign counter for unique ID generation
- Status enumerations (active/paused/completed)

### 2. Ad Performance Tracker (`ad-performance-tracker.clar`)

**Purpose**: Records and tracks performance metrics for advertising campaigns with support for time-series data and analytics queries.

**Key Functions**:
- Metric recording (impressions, clicks, conversions)
- Atomic increment operations for real-time updates
- Analytics and aggregation queries
- Performance ratio calculations (CTR, conversion rates)

**Data Structures**:
- Performance metrics map (campaign-id → metric-type → value)
- Timestamp tracking for time-series analysis
- Metric validation and bounds checking

### 3. Ad Verification Ledger (`ad-verification-ledger.clar`)

**Purpose**: Enables independent validators to verify campaign delivery and maintain a reputation system to ensure verification quality.

**Key Functions**:
- Validator registration and profile management
- Verification record submission with evidence
- Reputation scoring based on verification accuracy
- Dispute resolution mechanisms
- Query functions for verification history

**Data Structures**:
- Validator registry (principal → validator-profile)
- Verification records (campaign-id + validator → verification-data)
- Reputation scores and historical performance

## Prerequisites

- [Clarinet](https://github.com/hirosystems/clarinet) >= 2.0.0
- [Node.js](https://nodejs.org/) >= 18.0.0
- [Git](https://git-scm.com/)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Decentralized-Ad-Campaign-Performance-and-Verification-Ledger
```

2. Install dependencies:
```bash
npm install
```

3. Verify Clarinet installation:
```bash
clarinet --version
```

## Development

### Project Structure

```
.
├── contracts/
│   ├── ad-campaign-core.clar           # Campaign lifecycle management
│   ├── ad-performance-tracker.clar     # Performance metrics tracking
│   └── ad-verification-ledger.clar     # Verification and reputation system
├── tests/
│   ├── ad-campaign-core.test.ts        # Core contract tests
│   ├── ad-performance-tracker.test.ts  # Performance tracker tests
│   └── ad-verification-ledger.test.ts  # Verification ledger tests
├── settings/
│   └── Devnet.toml                     # Network configuration
├── Clarinet.toml                       # Project configuration
└── README.md                           # This file
```

### Running Tests

Execute all contract tests:
```bash
clarinet test
```

Run tests for a specific contract:
```bash
clarinet test --filter ad-campaign-core
```

### Contract Validation

Validate contract syntax and security:
```bash
clarinet check
```

### Local Development Console

Start an interactive Clarity console:
```bash
clarinet console
```

## Usage Examples

### Creating a Campaign

```clarity
(contract-call? .ad-campaign-core create-campaign
    "Summer Sale 2024"
    "Promotional campaign for summer products"
    u100000
    u1000
    u2000)
```

### Recording Performance Metrics

```clarity
(contract-call? .ad-performance-tracker record-impression u1)
(contract-call? .ad-performance-tracker record-click u1)
(contract-call? .ad-performance-tracker record-conversion u1 u50)
```

### Validator Registration and Verification

```clarity
(contract-call? .ad-verification-ledger register-validator "Trusted Validator Inc")
(contract-call? .ad-verification-ledger submit-verification u1 true "Campaign delivered as specified")
```

## Testing Strategy

Each contract includes comprehensive test coverage:

- **Unit Tests**: Individual function testing with valid and invalid inputs
- **Access Control Tests**: Verification of authorization and permission checks
- **Edge Case Tests**: Boundary conditions, overflow protection, invalid states
- **Integration Scenarios**: Multi-step workflows and contract interactions
- **Error Handling Tests**: Validation of all error codes and failure paths

## Security Considerations

- **Access Control**: All state-modifying functions validate caller authorization
- **Input Validation**: Strict type checking and bounds validation on all inputs
- **Atomic Operations**: State changes are atomic and predictable
- **No Reentrancy**: Clarity's design prevents reentrancy attacks
- **Overflow Protection**: Use of uint types prevents negative values
- **Audit Trail**: All actions are permanently recorded on-chain

## Design Principles

This project adheres to Clarity smart contract best practices:

1. **Decidability**: All functions have predictable execution paths and gas costs
2. **Transparency**: All contract logic is open-source and auditable
3. **Security-First**: Comprehensive error handling and input validation
4. **Gas Efficiency**: Optimized data structures and minimal computational overhead
5. **Modularity**: Independent contracts with clear separation of concerns
6. **Immutability**: Once deployed, contract logic cannot be altered (data integrity)

## Smart Contract Standards

- **Naming Conventions**: kebab-case for functions, SCREAMING_SNAKE_CASE for constants
- **Error Handling**: Descriptive error codes (u100+) with clear meanings
- **Return Types**: All public functions return response types (ok/err)
- **Documentation**: Comprehensive inline comments and function documentation
- **Post-Conditions**: Critical state changes include post-condition checks

## Contributing

This project follows professional development practices:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Write tests for new functionality
4. Ensure all tests pass (`clarinet test`)
5. Validate contracts (`clarinet check`)
6. Commit changes with conventional commit messages
7. Push to your fork and create a pull request

## License

MIT License - see LICENSE file for details

## Support

For questions, issues, or contributions, please open an issue on the project repository.

## Acknowledgments

Built with [Clarinet](https://github.com/hirosystems/clarinet) and the Stacks blockchain ecosystem.
