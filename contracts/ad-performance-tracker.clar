;; title: ad-performance-tracker
;; version: 1.0.0
;; summary: Performance tracking contract for advertising campaigns
;; description: Records and tracks real-time performance metrics including impressions,
;;              clicks, conversions, and engagement data with analytics capabilities.

;; Constants for error handling
(define-constant ERR-NOT-AUTHORIZED (err u200))
(define-constant ERR-CAMPAIGN-NOT-FOUND (err u201))
(define-constant ERR-INVALID-METRIC-VALUE (err u202))
(define-constant ERR-METRIC-NOT-FOUND (err u203))
(define-constant ERR-DIVISION-BY-ZERO (err u204))

;; Metric type constants
(define-constant METRIC-IMPRESSIONS u1)
(define-constant METRIC-CLICKS u2)
(define-constant METRIC-CONVERSIONS u3)
(define-constant METRIC-ENGAGEMENT u4)

;; Campaign performance data structure
;; Stores real-time metrics for each campaign
(define-map campaign-metrics
  { campaign-id: uint }
  {
    impressions: uint,
    clicks: uint,
    conversions: uint,
    engagement-score: uint,
    last-updated: uint,
    total-value: uint
  }
)

;; Campaign activity tracking
;; Records when campaigns have activity for historical analysis
(define-map campaign-activity
  { campaign-id: uint }
  {
    first-activity: uint,
    last-activity: uint,
    activity-count: uint
  }
)

;; Public function: initialize-campaign-metrics
;; Initializes metric tracking for a new campaign
;; @param campaign-id: ID of the campaign to track
;; @returns: Success boolean or error code
(define-public (initialize-campaign-metrics (campaign-id uint))
  (let
    (
      (existing-metrics (map-get? campaign-metrics { campaign-id: campaign-id }))
    )
    ;; Ensure metrics don't already exist
    (asserts! (is-none existing-metrics) ERR-NOT-AUTHORIZED)
    
    ;; Initialize metrics
    (map-set campaign-metrics
      { campaign-id: campaign-id }
      {
        impressions: u0,
        clicks: u0,
        conversions: u0,
        engagement-score: u0,
        last-updated: stacks-block-height,
        total-value: u0
      }
    )
    
    ;; Initialize activity tracking
    (map-set campaign-activity
      { campaign-id: campaign-id }
      {
        first-activity: stacks-block-height,
        last-activity: stacks-block-height,
        activity-count: u0
      }
    )
    
    (ok true)
  )
)

;; Public function: record-impression
;; Records an impression for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: New impression count or error code
(define-public (record-impression (campaign-id uint))
  (let
    (
      (metrics (unwrap! (map-get? campaign-metrics { campaign-id: campaign-id }) ERR-CAMPAIGN-NOT-FOUND))
      (new-impressions (+ (get impressions metrics) u1))
    )
    ;; Update metrics
    (map-set campaign-metrics
      { campaign-id: campaign-id }
      (merge metrics {
        impressions: new-impressions,
        last-updated: stacks-block-height
      })
    )
    
    ;; Update activity
    (update-activity campaign-id)
    
    (ok new-impressions)
  )
)

;; Public function: record-click
;; Records a click for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: New click count or error code
(define-public (record-click (campaign-id uint))
  (let
    (
      (metrics (unwrap! (map-get? campaign-metrics { campaign-id: campaign-id }) ERR-CAMPAIGN-NOT-FOUND))
      (new-clicks (+ (get clicks metrics) u1))
    )
    ;; Update metrics
    (map-set campaign-metrics
      { campaign-id: campaign-id }
      (merge metrics {
        clicks: new-clicks,
        last-updated: stacks-block-height
      })
    )
    
    ;; Update activity
    (update-activity campaign-id)
    
    (ok new-clicks)
  )
)

;; Public function: record-conversion
;; Records a conversion with associated value
;; @param campaign-id: ID of the campaign
;; @param value: Value of the conversion in micro-STX
;; @returns: New conversion count or error code
(define-public (record-conversion (campaign-id uint) (value uint))
  (let
    (
      (metrics (unwrap! (map-get? campaign-metrics { campaign-id: campaign-id }) ERR-CAMPAIGN-NOT-FOUND))
      (new-conversions (+ (get conversions metrics) u1))
      (new-total-value (+ (get total-value metrics) value))
    )
    ;; Update metrics
    (map-set campaign-metrics
      { campaign-id: campaign-id }
      (merge metrics {
        conversions: new-conversions,
        total-value: new-total-value,
        last-updated: stacks-block-height
      })
    )
    
    ;; Update activity
    (update-activity campaign-id)
    
    (ok new-conversions)
  )
)

;; Public function: record-engagement
;; Records an engagement event with a score
;; @param campaign-id: ID of the campaign
;; @param score: Engagement score to add
;; @returns: New engagement score or error code
(define-public (record-engagement (campaign-id uint) (score uint))
  (let
    (
      (metrics (unwrap! (map-get? campaign-metrics { campaign-id: campaign-id }) ERR-CAMPAIGN-NOT-FOUND))
      (new-engagement (+ (get engagement-score metrics) score))
    )
    ;; Update metrics
    (map-set campaign-metrics
      { campaign-id: campaign-id }
      (merge metrics {
        engagement-score: new-engagement,
        last-updated: stacks-block-height
      })
    )
    
    ;; Update activity
    (update-activity campaign-id)
    
    (ok new-engagement)
  )
)

;; Public function: batch-record-impressions
;; Records multiple impressions at once for gas efficiency
;; @param campaign-id: ID of the campaign
;; @param count: Number of impressions to record
;; @returns: New impression count or error code
(define-public (batch-record-impressions (campaign-id uint) (count uint))
  (let
    (
      (metrics (unwrap! (map-get? campaign-metrics { campaign-id: campaign-id }) ERR-CAMPAIGN-NOT-FOUND))
      (new-impressions (+ (get impressions metrics) count))
    )
    ;; Validate count
    (asserts! (> count u0) ERR-INVALID-METRIC-VALUE)
    
    ;; Update metrics
    (map-set campaign-metrics
      { campaign-id: campaign-id }
      (merge metrics {
        impressions: new-impressions,
        last-updated: stacks-block-height
      })
    )
    
    ;; Update activity
    (update-activity campaign-id)
    
    (ok new-impressions)
  )
)

;; Read-only function: get-campaign-metrics
;; Retrieves all metrics for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Campaign metrics or none if not found
(define-read-only (get-campaign-metrics (campaign-id uint))
  (map-get? campaign-metrics { campaign-id: campaign-id })
)

;; Read-only function: get-impressions
;; Gets the impression count for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Impression count or none
(define-read-only (get-impressions (campaign-id uint))
  (match (map-get? campaign-metrics { campaign-id: campaign-id })
    metrics (some (get impressions metrics))
    none
  )
)

;; Read-only function: get-clicks
;; Gets the click count for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Click count or none
(define-read-only (get-clicks (campaign-id uint))
  (match (map-get? campaign-metrics { campaign-id: campaign-id })
    metrics (some (get clicks metrics))
    none
  )
)

;; Read-only function: get-conversions
;; Gets the conversion count for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Conversion count or none
(define-read-only (get-conversions (campaign-id uint))
  (match (map-get? campaign-metrics { campaign-id: campaign-id })
    metrics (some (get conversions metrics))
    none
  )
)

;; Read-only function: get-engagement-score
;; Gets the engagement score for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Engagement score or none
(define-read-only (get-engagement-score (campaign-id uint))
  (match (map-get? campaign-metrics { campaign-id: campaign-id })
    metrics (some (get engagement-score metrics))
    none
  )
)

;; Read-only function: get-total-value
;; Gets the total conversion value for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Total value or none
(define-read-only (get-total-value (campaign-id uint))
  (match (map-get? campaign-metrics { campaign-id: campaign-id })
    metrics (some (get total-value metrics))
    none
  )
)

;; Read-only function: calculate-ctr
;; Calculates click-through rate as a percentage (multiplied by 100)
;; @param campaign-id: ID of the campaign
;; @returns: CTR percentage or error if no impressions
(define-read-only (calculate-ctr (campaign-id uint))
  (match (map-get? campaign-metrics { campaign-id: campaign-id })
    metrics
      (let
        (
          (impressions (get impressions metrics))
          (clicks (get clicks metrics))
        )
        (if (is-eq impressions u0)
          ERR-DIVISION-BY-ZERO
          (ok (/ (* clicks u10000) impressions))  ;; Returns CTR * 100 (e.g., 250 = 2.5%)
        )
      )
    ERR-CAMPAIGN-NOT-FOUND
  )
)

;; Read-only function: calculate-conversion-rate
;; Calculates conversion rate as a percentage (multiplied by 100)
;; @param campaign-id: ID of the campaign
;; @returns: Conversion rate percentage or error if no clicks
(define-read-only (calculate-conversion-rate (campaign-id uint))
  (match (map-get? campaign-metrics { campaign-id: campaign-id })
    metrics
      (let
        (
          (clicks (get clicks metrics))
          (conversions (get conversions metrics))
        )
        (if (is-eq clicks u0)
          ERR-DIVISION-BY-ZERO
          (ok (/ (* conversions u10000) clicks))  ;; Returns rate * 100
        )
      )
    ERR-CAMPAIGN-NOT-FOUND
  )
)

;; Read-only function: get-average-conversion-value
;; Calculates average value per conversion
;; @param campaign-id: ID of the campaign
;; @returns: Average value or error
(define-read-only (get-average-conversion-value (campaign-id uint))
  (match (map-get? campaign-metrics { campaign-id: campaign-id })
    metrics
      (let
        (
          (conversions (get conversions metrics))
          (total-value (get total-value metrics))
        )
        (if (is-eq conversions u0)
          ERR-DIVISION-BY-ZERO
          (ok (/ total-value conversions))
        )
      )
    ERR-CAMPAIGN-NOT-FOUND
  )
)

;; Read-only function: get-campaign-activity
;; Gets activity tracking data for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Activity data or none
(define-read-only (get-campaign-activity (campaign-id uint))
  (map-get? campaign-activity { campaign-id: campaign-id })
)

;; Private function: update-activity
;; Updates the activity tracking for a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Success boolean
(define-private (update-activity (campaign-id uint))
  (match (map-get? campaign-activity { campaign-id: campaign-id })
    activity
      (begin
        (map-set campaign-activity
          { campaign-id: campaign-id }
          (merge activity {
            last-activity: stacks-block-height,
            activity-count: (+ (get activity-count activity) u1)
          })
        )
        true
      )
    false
  )
)

