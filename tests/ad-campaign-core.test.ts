import { describe, expect, it, beforeEach } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;

const CONTRACT_NAME = "ad-campaign-core";

// Error codes
const ERR_NOT_AUTHORIZED = Cl.error(Cl.uint(100));
const ERR_CAMPAIGN_NOT_FOUND = Cl.error(Cl.uint(101));
const ERR_INVALID_CAMPAIGN_DATA = Cl.error(Cl.uint(102));
const ERR_INVALID_STATUS = Cl.error(Cl.uint(104));
const ERR_CAMPAIGN_ENDED = Cl.error(Cl.uint(105));
const ERR_INVALID_DURATION = Cl.error(Cl.uint(106));
const ERR_INVALID_BUDGET = Cl.error(Cl.uint(107));

// Status constants
const STATUS_ACTIVE = Cl.uint(1);
const STATUS_PAUSED = Cl.uint(2);
const STATUS_COMPLETED = Cl.uint(3);

describe("ad-campaign-core contract", () => {
  describe("Campaign Creation", () => {
    it("successfully creates a campaign with valid parameters", () => {
      const name = Cl.stringUtf8("Summer Sale 2024");
      const description = Cl.stringUtf8("Promotional campaign for summer products");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      expect(result).toBeOk(Cl.uint(1));
    });

    it("increments campaign counter on multiple creations", () => {
      const name = Cl.stringUtf8("Campaign 1");
      const description = Cl.stringUtf8("Description 1");
      const budget = Cl.uint(50000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 500);

      // Create first campaign
      const result1 = simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );
      expect(result1.result).toBeOk(Cl.uint(1));

      // Create second campaign
      const name2 = Cl.stringUtf8("Campaign 2");
      const result2 = simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name2, description, budget, startBlock, endBlock],
        wallet1
      );
      expect(result2.result).toBeOk(Cl.uint(2));
    });

    it("fails when name is empty", () => {
      const name = Cl.stringUtf8("");
      const description = Cl.stringUtf8("Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(102)); // ERR-INVALID-CAMPAIGN-DATA
    });

    it("fails when budget is zero", () => {
      const name = Cl.stringUtf8("Campaign");
      const description = Cl.stringUtf8("Description");
      const budget = Cl.uint(0);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(107)); // ERR-INVALID-BUDGET
    });

    it("fails when end block is before start block", () => {
      const name = Cl.stringUtf8("Campaign");
      const description = Cl.stringUtf8("Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 1000);
      const endBlock = Cl.uint(simnet.blockHeight + 100);

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(106)); // ERR-INVALID-DURATION
    });

    it("fails when start block is in the past", () => {
      const name = Cl.stringUtf8("Campaign");
      const description = Cl.stringUtf8("Description");
      const budget = Cl.uint(100000);
      // Use a low block number that's definitely in the past (assuming block height > 10)
      const startBlock = Cl.uint(Math.max(0, simnet.blockHeight - 10));
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(102)); // ERR-INVALID-CAMPAIGN-DATA
    });
  });

  describe("Campaign Status Updates", () => {
    it("owner can update campaign status to paused", () => {
      // Create campaign first
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Update status
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-status",
        [Cl.uint(1), STATUS_PAUSED],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("owner can update campaign status to completed", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Update status
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-status",
        [Cl.uint(1), STATUS_COMPLETED],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("fails when non-owner tries to update status", () => {
      // Create campaign with wallet1
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Try to update with wallet2
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-status",
        [Cl.uint(1), STATUS_PAUSED],
        wallet2
      );

      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });

    it("fails with invalid status value", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Try invalid status
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-status",
        [Cl.uint(1), Cl.uint(99)],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(104)); // ERR-INVALID-STATUS
    });

    it("fails when campaign does not exist", () => {
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-status",
        [Cl.uint(999), STATUS_PAUSED],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(101)); // ERR-CAMPAIGN-NOT-FOUND
    });
  });

  describe("Campaign Budget Updates", () => {
    it("owner can update campaign budget", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Update budget
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-budget",
        [Cl.uint(1), Cl.uint(200000)],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("fails when non-owner tries to update budget", () => {
      // Create campaign with wallet1
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Try to update with wallet2
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-budget",
        [Cl.uint(1), Cl.uint(200000)],
        wallet2
      );

      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });

    it("fails when new budget is zero", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Try zero budget
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-budget",
        [Cl.uint(1), Cl.uint(0)],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(107)); // ERR-INVALID-BUDGET
    });
  });

  describe("Campaign Extension", () => {
    it("owner can extend campaign end block", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Extend campaign
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "extend-campaign",
        [Cl.uint(1), Cl.uint(simnet.blockHeight + 2000)],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("fails when non-owner tries to extend", () => {
      // Create campaign with wallet1
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Try to extend with wallet2
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "extend-campaign",
        [Cl.uint(1), Cl.uint(simnet.blockHeight + 2000)],
        wallet2
      );

      expect(result).toBeErr(Cl.uint(100)); // ERR-NOT-AUTHORIZED
    });

    it("fails when new end block is not after current end block", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Try to set end block to earlier time
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "extend-campaign",
        [Cl.uint(1), Cl.uint(simnet.blockHeight + 500)],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(106)); // ERR-INVALID-DURATION
    });
  });

  describe("Read-Only Functions", () => {
    it("get-campaign retrieves complete campaign data", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Get campaign
      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(
        Cl.tuple({
          "campaign-name": name,
          "campaign-description": description,
          "campaign-owner": Cl.principal(wallet1),
          budget: budget,
          "start-block": startBlock,
          "end-block": endBlock,
          status: STATUS_ACTIVE,
          "created-at": Cl.uint(simnet.blockHeight),
        })
      );
    });

    it("get-campaign returns none for non-existent campaign", () => {
      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign",
        [Cl.uint(999)],
        wallet1
      );

      expect(result).toBeNone();
    });

    it("get-campaign-status returns correct status", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign-status",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(STATUS_ACTIVE);
    });

    it("get-campaign-owner returns correct owner", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign-owner",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(Cl.principal(wallet1));
    });

    it("get-campaign-budget returns correct budget", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign-budget",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(budget);
    });

    it("get-campaign-name returns correct name", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign-name",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(name);
    });

    it("get-total-campaigns returns correct count", () => {
      // Initially zero
      const result1 = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-total-campaigns",
        [],
        wallet1
      );
      expect(result1.result).toBeUint(0);

      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight + 10);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Should be 1
      const result2 = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-total-campaigns",
        [],
        wallet1
      );
      expect(result2.result).toBeUint(1);
    });

    it("is-campaign-active returns false for paused campaign", () => {
      // Create campaign
      const name = Cl.stringUtf8("Test Campaign");
      const description = Cl.stringUtf8("Test Description");
      const budget = Cl.uint(100000);
      const startBlock = Cl.uint(simnet.blockHeight);
      const endBlock = Cl.uint(simnet.blockHeight + 1000);

      simnet.callPublicFn(
        CONTRACT_NAME,
        "create-campaign",
        [name, description, budget, startBlock, endBlock],
        wallet1
      );

      // Pause campaign
      simnet.callPublicFn(
        CONTRACT_NAME,
        "update-campaign-status",
        [Cl.uint(1), STATUS_PAUSED],
        wallet1
      );

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "is-campaign-active",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeBool(false);
    });
  });
});
