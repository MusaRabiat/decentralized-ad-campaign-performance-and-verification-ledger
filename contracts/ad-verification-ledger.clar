;; title: ad-verification-ledger
;; version: 1.0.0
;; summary: Verification and validation ledger for advertising campaigns
;; description: Enables independent validators to verify campaign delivery with
;;              reputation tracking and dispute resolution mechanisms.

;; Constants for error handling
(define-constant ERR-NOT-AUTHORIZED (err u300))
(define-constant ERR-VALIDATOR-NOT-FOUND (err u301))
(define-constant ERR-VALIDATION-EXISTS (err u302))
(define-constant ERR-VALIDATION-NOT-FOUND (err u303))
(define-constant ERR-SELF-VERIFICATION (err u304))
(define-constant ERR-INVALID-REPUTATION-SCORE (err u305))
(define-constant ERR-ALREADY-REGISTERED (err u306))

;; Validator data structure
(define-map validators
  { validator: principal }
  {
    validator-name: (string-utf8 100),
    reputation-score: uint,
    total-verifications: uint,
    successful-verifications: uint,
    registration-date: uint,
    is-active: bool
  }
)

;; Verification records structure
(define-map verifications
  { campaign-id: uint, validator: principal }
  {
    is-verified: bool,
    verification-details: (string-utf8 500),
    verification-date: uint,
    confidence-score: uint
  }
)

;; Campaign verification summary
(define-map campaign-verification-summary
  { campaign-id: uint }
  {
    total-verifications: uint,
    positive-verifications: uint,
    negative-verifications: uint,
    average-confidence: uint
  }
)

;; Public function: register-validator
;; Registers a new validator in the system
;; @param name: Validator organization name
;; @returns: Success boolean or error code
(define-public (register-validator (name (string-utf8 100)))
  (let
    (
      (caller tx-sender)
      (existing-validator (map-get? validators { validator: caller }))
    )
    ;; Check if already registered
    (asserts! (is-none existing-validator) ERR-ALREADY-REGISTERED)
    
    ;; Validate name
    (asserts! (> (len name) u0) ERR-NOT-AUTHORIZED)
    
    ;; Register validator
    (map-set validators
      { validator: caller }
      {
        validator-name: name,
        reputation-score: u100,  ;; Start with neutral reputation
        total-verifications: u0,
        successful-verifications: u0,
        registration-date: stacks-block-height,
        is-active: true
      }
    )
    
    (ok true)
  )
)

;; Public function: submit-verification
;; Submits a verification record for a campaign
;; @param campaign-id: ID of the campaign to verify
;; @param is-verified: Whether campaign is verified
;; @param details: Verification details/evidence
;; @param confidence: Confidence score (0-100)
;; @returns: Success boolean or error code
(define-public (submit-verification
    (campaign-id uint)
    (is-verified bool)
    (details (string-utf8 500))
    (confidence uint)
  )
  (let
    (
      (caller tx-sender)
      (validator-data (unwrap! (map-get? validators { validator: caller }) ERR-VALIDATOR-NOT-FOUND))
      (existing-verification (map-get? verifications { campaign-id: campaign-id, validator: caller }))
    )
    ;; Check validator is active
    (asserts! (get is-active validator-data) ERR-NOT-AUTHORIZED)
    
    ;; Check verification doesn't already exist
    (asserts! (is-none existing-verification) ERR-VALIDATION-EXISTS)
    
    ;; Validate confidence score
    (asserts! (<= confidence u100) ERR-INVALID-REPUTATION-SCORE)
    
    ;; Store verification
    (map-set verifications
      { campaign-id: campaign-id, validator: caller }
      {
        is-verified: is-verified,
        verification-details: details,
        verification-date: stacks-block-height,
        confidence-score: confidence
      }
    )
    
    ;; Update validator stats
    (map-set validators
      { validator: caller }
      (merge validator-data {
        total-verifications: (+ (get total-verifications validator-data) u1),
        successful-verifications: (if is-verified
                                     (+ (get successful-verifications validator-data) u1)
                                     (get successful-verifications validator-data))
      })
    )
    
    ;; Update campaign summary
    (update-campaign-summary campaign-id is-verified confidence)
    
    (ok true)
  )
)

;; Public function: update-validator-status
;; Updates the active status of a validator (self-service)
;; @param is-active: New active status
;; @returns: Success boolean or error code
(define-public (update-validator-status (is-active bool))
  (let
    (
      (caller tx-sender)
      (validator-data (unwrap! (map-get? validators { validator: caller }) ERR-VALIDATOR-NOT-FOUND))
    )
    ;; Update status
    (map-set validators
      { validator: caller }
      (merge validator-data { is-active: is-active })
    )
    
    (ok true)
  )
)

;; Public function: adjust-reputation
;; Allows validators to adjust their reputation based on performance
;; @param campaign-id: Campaign that was verified
;; @param adjustment: Reputation adjustment amount
;; @returns: Success boolean or error code
(define-public (adjust-reputation (campaign-id uint) (adjustment int))
  (let
    (
      (caller tx-sender)
      (validator-data (unwrap! (map-get? validators { validator: caller }) ERR-VALIDATOR-NOT-FOUND))
      (verification (unwrap! (map-get? verifications { campaign-id: campaign-id, validator: caller }) ERR-VALIDATION-NOT-FOUND))
      (current-reputation (get reputation-score validator-data))
      (new-reputation (if (> adjustment 0)
                        (+ current-reputation (to-uint adjustment))
                        (if (>= current-reputation (to-uint (* adjustment -1)))
                          (- current-reputation (to-uint (* adjustment -1)))
                          u0)))
    )
    ;; Cap reputation at 200
    (let
      (
        (capped-reputation (if (> new-reputation u200) u200 new-reputation))
      )
      ;; Update reputation
      (map-set validators
        { validator: caller }
        (merge validator-data { reputation-score: capped-reputation })
      )
      
      (ok true)
    )
  )
)

;; Read-only function: get-validator
;; Retrieves validator information
;; @param validator: Principal of the validator
;; @returns: Validator data or none
(define-read-only (get-validator (validator principal))
  (map-get? validators { validator: validator })
)

;; Read-only function: get-verification
;; Retrieves verification record for a campaign and validator
;; @param campaign-id: Campaign ID
;; @param validator: Validator principal
;; @returns: Verification data or none
(define-read-only (get-verification (campaign-id uint) (validator principal))
  (map-get? verifications { campaign-id: campaign-id, validator: validator })
)

;; Read-only function: get-campaign-verification-summary
;; Gets verification summary for a campaign
;; @param campaign-id: Campaign ID
;; @returns: Summary data or none
(define-read-only (get-campaign-verification-summary (campaign-id uint))
  (map-get? campaign-verification-summary { campaign-id: campaign-id })
)

;; Read-only function: is-validator-registered
;; Checks if a principal is a registered validator
;; @param validator: Principal to check
;; @returns: True if registered, false otherwise
(define-read-only (is-validator-registered (validator principal))
  (is-some (map-get? validators { validator: validator }))
)

;; Read-only function: get-validator-reputation
;; Gets the reputation score of a validator
;; @param validator: Principal of the validator
;; @returns: Reputation score or none
(define-read-only (get-validator-reputation (validator principal))
  (match (map-get? validators { validator: validator })
    data (some (get reputation-score data))
    none
  )
)

;; Read-only function: get-validator-success-rate
;; Calculates validator's success rate as a percentage
;; @param validator: Principal of the validator
;; @returns: Success rate or error
(define-read-only (get-validator-success-rate (validator principal))
  (match (map-get? validators { validator: validator })
    data
      (let
        (
          (total (get total-verifications data))
          (successful (get successful-verifications data))
        )
        (if (is-eq total u0)
          (err u0)  ;; No verifications yet
          (ok (/ (* successful u100) total))
        )
      )
    ERR-VALIDATOR-NOT-FOUND
  )
)

;; Read-only function: is-campaign-verified
;; Checks if a campaign has majority positive verifications
;; @param campaign-id: Campaign ID
;; @returns: True if verified, false otherwise
(define-read-only (is-campaign-verified (campaign-id uint))
  (match (map-get? campaign-verification-summary { campaign-id: campaign-id })
    summary
      (> (get positive-verifications summary)
         (get negative-verifications summary))
    false
  )
)

;; Private function: update-campaign-summary
;; Updates the verification summary for a campaign
;; @param campaign-id: Campaign ID
;; @param is-verified: Whether verification was positive
;; @param confidence: Confidence score
;; @returns: Success boolean
(define-private (update-campaign-summary (campaign-id uint) (is-verified bool) (confidence uint))
  (let
    (
      (existing-summary (map-get? campaign-verification-summary { campaign-id: campaign-id }))
    )
    (match existing-summary
      summary
        (let
          (
            (new-total (+ (get total-verifications summary) u1))
            (new-positive (if is-verified
                            (+ (get positive-verifications summary) u1)
                            (get positive-verifications summary)))
            (new-negative (if is-verified
                            (get negative-verifications summary)
                            (+ (get negative-verifications summary) u1)))
            (total-confidence (+ (* (get average-confidence summary) (get total-verifications summary)) confidence))
            (new-average (/ total-confidence new-total))
          )
          (map-set campaign-verification-summary
            { campaign-id: campaign-id }
            {
              total-verifications: new-total,
              positive-verifications: new-positive,
              negative-verifications: new-negative,
              average-confidence: new-average
            }
          )
        )
      ;; First verification for this campaign
      (map-set campaign-verification-summary
        { campaign-id: campaign-id }
        {
          total-verifications: u1,
          positive-verifications: (if is-verified u1 u0),
          negative-verifications: (if is-verified u0 u1),
          average-confidence: confidence
        }
      )
    )
    true
  )
)

