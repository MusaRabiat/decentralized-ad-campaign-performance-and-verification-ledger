import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;

const CONTRACT_NAME = "ad-performance-tracker";

// Error codes
const ERR_NOT_AUTHORIZED = Cl.error(Cl.uint(200));
const ERR_CAMPAIGN_NOT_FOUND = Cl.error(Cl.uint(201));
const ERR_INVALID_METRIC_VALUE = Cl.error(Cl.uint(202));
const ERR_DIVISION_BY_ZERO = Cl.error(Cl.uint(204));

describe("ad-performance-tracker contract", () => {
  describe("Campaign Metrics Initialization", () => {
    it("successfully initializes metrics for a campaign", () => {
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("fails when trying to initialize metrics twice", () => {
      // Initialize once
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Try again
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(200)); // ERR-NOT-AUTHORIZED
    });
  });

  describe("Impression Recording", () => {
    it("records an impression successfully", () => {
      // Initialize metrics
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Record impression
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "record-impression",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeOk(Cl.uint(1));
    });

    it("increments impression count correctly", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Record first impression
      const result1 = simnet.callPublicFn(
        CONTRACT_NAME,
        "record-impression",
        [Cl.uint(1)],
        wallet1
      );
      expect(result1.result).toBeOk(Cl.uint(1));

      // Record second impression
      const result2 = simnet.callPublicFn(
        CONTRACT_NAME,
        "record-impression",
        [Cl.uint(1)],
        wallet1
      );
      expect(result2.result).toBeOk(Cl.uint(2));
    });

    it("fails when campaign metrics not initialized", () => {
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "record-impression",
        [Cl.uint(999)],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(201)); // ERR-CAMPAIGN-NOT-FOUND
    });
  });

  describe("Click Recording", () => {
    it("records a click successfully", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Record click
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "record-click",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeOk(Cl.uint(1));
    });

    it("increments click count correctly", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Record multiple clicks
      simnet.callPublicFn(CONTRACT_NAME, "record-click", [Cl.uint(1)], wallet1);
      const result = simnet.callPublicFn(CONTRACT_NAME, "record-click", [Cl.uint(1)], wallet1);

      expect(result.result).toBeOk(Cl.uint(2));
    });
  });

  describe("Conversion Recording", () => {
    it("records a conversion with value", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Record conversion
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "record-conversion",
        [Cl.uint(1), Cl.uint(50000)],
        wallet1
      );

      expect(result).toBeOk(Cl.uint(1));
    });

    it("accumulates conversion values correctly", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Record multiple conversions
      simnet.callPublicFn(CONTRACT_NAME, "record-conversion", [Cl.uint(1), Cl.uint(10000)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-conversion", [Cl.uint(1), Cl.uint(20000)], wallet1);

      // Check total value
      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-total-value",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(Cl.uint(30000));
    });
  });

  describe("Engagement Recording", () => {
    it("records engagement with score", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Record engagement
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "record-engagement",
        [Cl.uint(1), Cl.uint(100)],
        wallet1
      );

      expect(result).toBeOk(Cl.uint(100));
    });

    it("accumulates engagement scores", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Record multiple engagements
      simnet.callPublicFn(CONTRACT_NAME, "record-engagement", [Cl.uint(1), Cl.uint(50)], wallet1);
      const result = simnet.callPublicFn(CONTRACT_NAME, "record-engagement", [Cl.uint(1), Cl.uint(75)], wallet1);

      expect(result.result).toBeOk(Cl.uint(125));
    });
  });

  describe("Batch Recording", () => {
    it("records batch impressions successfully", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Batch record
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "batch-record-impressions",
        [Cl.uint(1), Cl.uint(100)],
        wallet1
      );

      expect(result).toBeOk(Cl.uint(100));
    });

    it("fails when count is zero", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Try zero count
      const { result } = simnet.callPublicFn(
        CONTRACT_NAME,
        "batch-record-impressions",
        [Cl.uint(1), Cl.uint(0)],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(202)); // ERR-INVALID-METRIC-VALUE
    });
  });

  describe("Read-Only Functions", () => {
    it("get-campaign-metrics returns all metrics", () => {
      // Initialize
      simnet.callPublicFn(
        CONTRACT_NAME,
        "initialize-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      // Add some data
      simnet.callPublicFn(CONTRACT_NAME, "record-impression", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-click", [Cl.uint(1)], wallet1);

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign-metrics",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(
        Cl.tuple({
          impressions: Cl.uint(1),
          clicks: Cl.uint(1),
          conversions: Cl.uint(0),
          "engagement-score": Cl.uint(0),
          "last-updated": Cl.uint(simnet.blockHeight),
          "total-value": Cl.uint(0),
        })
      );
    });

    it("get-impressions returns correct count", () => {
      simnet.callPublicFn(CONTRACT_NAME, "initialize-campaign-metrics", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-impression", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-impression", [Cl.uint(1)], wallet1);

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-impressions",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(Cl.uint(2));
    });

    it("calculate-ctr returns correct rate", () => {
      simnet.callPublicFn(CONTRACT_NAME, "initialize-campaign-metrics", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "batch-record-impressions", [Cl.uint(1), Cl.uint(100)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-click", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-click", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-click", [Cl.uint(1)], wallet1);

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "calculate-ctr",
        [Cl.uint(1)],
        wallet1
      );

      // 3 clicks / 100 impressions = 0.03 * 10000 = 300 (3%)
      expect(result).toBeOk(Cl.uint(300));
    });

    it("calculate-ctr fails with no impressions", () => {
      simnet.callPublicFn(CONTRACT_NAME, "initialize-campaign-metrics", [Cl.uint(1)], wallet1);

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "calculate-ctr",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeErr(Cl.uint(204)); // ERR-DIVISION-BY-ZERO
    });

    it("calculate-conversion-rate returns correct rate", () => {
      simnet.callPublicFn(CONTRACT_NAME, "initialize-campaign-metrics", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "batch-record-impressions", [Cl.uint(1), Cl.uint(1000)], wallet1);
      // 50 clicks
      for (let i = 0; i < 50; i++) {
        simnet.callPublicFn(CONTRACT_NAME, "record-click", [Cl.uint(1)], wallet1);
      }
      // 5 conversions
      for (let i = 0; i < 5; i++) {
        simnet.callPublicFn(CONTRACT_NAME, "record-conversion", [Cl.uint(1), Cl.uint(1000)], wallet1);
      }

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "calculate-conversion-rate",
        [Cl.uint(1)],
        wallet1
      );

      // 5 conversions / 50 clicks = 0.1 * 10000 = 1000 (10%)
      expect(result).toBeOk(Cl.uint(1000));
    });

    it("get-average-conversion-value calculates correctly", () => {
      simnet.callPublicFn(CONTRACT_NAME, "initialize-campaign-metrics", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-conversion", [Cl.uint(1), Cl.uint(10000)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-conversion", [Cl.uint(1), Cl.uint(20000)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-conversion", [Cl.uint(1), Cl.uint(30000)], wallet1);

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-average-conversion-value",
        [Cl.uint(1)],
        wallet1
      );

      // (10000 + 20000 + 30000) / 3 = 20000
      expect(result).toBeOk(Cl.uint(20000));
    });

    it("get-campaign-activity returns activity data", () => {
      simnet.callPublicFn(CONTRACT_NAME, "initialize-campaign-metrics", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-impression", [Cl.uint(1)], wallet1);
      simnet.callPublicFn(CONTRACT_NAME, "record-click", [Cl.uint(1)], wallet1);

      const { result } = simnet.callReadOnlyFn(
        CONTRACT_NAME,
        "get-campaign-activity",
        [Cl.uint(1)],
        wallet1
      );

      expect(result).toBeSome(
        Cl.tuple({
          "first-activity": Cl.uint(simnet.blockHeight - 2),
          "last-activity": Cl.uint(simnet.blockHeight),
          "activity-count": Cl.uint(2),
        })
      );
    });
  });
});
