import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;
const wallet3 = accounts.get("wallet_3")!;

const CONTRACT_NAME = "ad-verification-ledger";

const ERR_NOT_AUTHORIZED = Cl.error(Cl.uint(300));
const ERR_VALIDATOR_NOT_FOUND = Cl.error(Cl.uint(301));
const ERR_VALIDATION_EXISTS = Cl.error(Cl.uint(302));
const ERR_VALIDATION_NOT_FOUND = Cl.error(Cl.uint(303));
const ERR_INVALID_REPUTATION_SCORE = Cl.error(Cl.uint(305));
const ERR_ALREADY_REGISTERED = Cl.error(Cl.uint(306));

describe("ad-verification-ledger contract", () => {
  describe("Validator Registration", () => {
    it("successfully registers a new validator", () => {
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Trusted Validator Inc")],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("fails when trying to register twice", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator 1")],
        wallet1
      );

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator 1 Again")],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(306)); // ERR-ALREADY-REGISTERED
    });

    it("initializes validator with correct default values", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Test Validator")],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-validator",
        [Cl.principal(wallet1)],
        wallet1
      );

      expect(result).toBeSome(
        Cl.tuple({
          "validator-name": Cl.stringUtf8("Test Validator"),
          "reputation-score": Cl.uint(100),
          "total-verifications": Cl.uint(0),
          "successful-verifications": Cl.uint(0),
          "registration-date": Cl.uint(simnet.blockHeight),
          "is-active": Cl.bool(true),
        })
      );
    });
  });

  describe("Verification Submission", () => {
    it("successfully submits a verification", () => {
      // Register validator
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator 1")],
        wallet1
      );

      // Submit verification
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [
          Cl.uint(1),
          Cl.bool(true),
          Cl.stringUtf8("Campaign verified successfully"),
          Cl.uint(95),
        ],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("fails when validator not registered", () => {
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [
          Cl.uint(1),
          Cl.bool(true),
          Cl.stringUtf8("Details"),
          Cl.uint(80),
        ],
        wallet2
      );

      expect(result).toBeErr(Cl.uint(301)); // ERR-VALIDATOR-NOT-FOUND
    });

    it("fails when submitting duplicate verification", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [
          Cl.uint(1),
          Cl.bool(true),
          Cl.stringUtf8("First verification"),
          Cl.uint(90),
        ],
        wallet1
      );

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [
          Cl.uint(1),
          Cl.bool(true),
          Cl.stringUtf8("Duplicate verification"),
          Cl.uint(85),
        ],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(302)); // ERR-VALIDATION-EXISTS
    });

    it("fails with confidence score over 100", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [
          Cl.uint(1),
          Cl.bool(true),
          Cl.stringUtf8("Details"),
          Cl.uint(150),
        ],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(305)); // ERR-INVALID-REPUTATION-SCORE
    });

    it("updates validator statistics correctly", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(true), Cl.stringUtf8("Ver 1"), Cl.uint(90)],
        wallet1
      );

      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(2), Cl.bool(false), Cl.stringUtf8("Ver 2"), Cl.uint(85)],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-validator",
        [Cl.principal(wallet1)],
        wallet1
      );

      expect(result).toBeSome(
        Cl.tuple({
          "validator-name": Cl.stringUtf8("Validator"),
          "reputation-score": Cl.uint(100),
          "total-verifications": Cl.uint(2),
          "successful-verifications": Cl.uint(1),
          "registration-date": Cl.uint(simnet.blockHeight - 2),
          "is-active": Cl.bool(true),
        })
      );
    });
  });

  describe("Validator Status Management", () => {
    it("validator can update their own status", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-validator-status",
        [Cl.bool(false)],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("inactive validator cannot submit verifications", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      simnet.callPublicFn(
        CONTRACT_NAME,
        "update-validator-status",
        [Cl.bool(false)],
        wallet1
      );

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(true), Cl.stringUtf8("Details"), Cl.uint(80)],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(300)); // ERR-NOT-AUTHORIZED
    });
  });

  describe("Reputation Management", () => {
    it("adjusts reputation successfully", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(true), Cl.stringUtf8("Ver"), Cl.uint(90)],
        wallet1
      );

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "adjust-reputation",
        [Cl.uint(1), Cl.int(10)],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("reputation cannot exceed 200", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(true), Cl.stringUtf8("Ver"), Cl.uint(90)],
        wallet1
      );

      simnet.callPublicFn(
        CONTRACT_NAME,
        "adjust-reputation",
        [Cl.uint(1), Cl.int(150)],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-validator-reputation",
        [Cl.principal(wallet1)],
        wallet1
      );

      expect(result).toBeSome(Cl.uint(200));
    });
  });

  describe("Read-Only Functions", () => {
    it("is-validator-registered returns correct status", () => {
      const result1 = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "is-validator-registered",
        [Cl.principal(wallet1)],
        wallet1
      );
      expect(result1.result).toBeBool(false);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      const result2 = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "is-validator-registered",
        [Cl.principal(wallet1)],
        wallet1
      );
      expect(result2.result).toBeBool(true);
    });

    it("get-validator-success-rate calculates correctly", () => {
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Validator")],
        wallet1
      );

      // Submit 4 successful, 1 unsuccessful
      for (let i = 1; i <= 4; i++) {
        simnet.callPublicFn(
          CONTRACT_NAME,
          "submit-verification",
          [Cl.uint(i), Cl.bool(true), Cl.stringUtf8("Ver"), Cl.uint(90)],
          wallet1
        );
      }
      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(5), Cl.bool(false), Cl.stringUtf8("Ver"), Cl.uint(80)],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-validator-success-rate",
        [Cl.principal(wallet1)],
        wallet1
      );

      // 4/5 = 80%
      expect(result).toBeOk(Cl.uint(80));
    });

    it("is-campaign-verified returns true for majority positive", () => {
      // Register multiple validators
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Val 1")],
        wallet1
      );
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Val 2")],
        wallet2
      );
      simnet.callPublicFn(
        CONTRACT_NAME,
        "register-validator",
        [Cl.stringUtf8("Val 3")],
        wallet3
      );

      // 2 positive, 1 negative
      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(true), Cl.stringUtf8("Good"), Cl.uint(90)],
        wallet1
      );
      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(true), Cl.stringUtf8("Good"), Cl.uint(85)],
        wallet2
      );
      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(false), Cl.stringUtf8("Bad"), Cl.uint(80)],
        wallet3
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "is-campaign-verified",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeBool(true);
    });

    it("get-campaign-verification-summary returns correct stats", () => {
      simnet.callPublicFn(CONTRACT_NAME, "register-validator", [Cl.stringUtf8("V1")], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "register-validator", [Cl.stringUtf8("V2")], wallet2);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(true), Cl.stringUtf8("Ver"), Cl.uint(90)],
        wallet1
      );
      simnet.callPublicFn(
        CONTRACT_NAME,
        "submit-verification",
        [Cl.uint(1), Cl.bool(false), Cl.stringUtf8("Ver"), Cl.uint(70)],
        wallet2
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign-verification-summary",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(
        Cl.tuple({
          "total-verifications": Cl.uint(2),
          "positive-verifications": Cl.uint(1),
          "negative-verifications": Cl.uint(1),
          "average-confidence": Cl.uint(80), // (90 + 70) / 2
        })
      );
    });
  });
});
