;; title: ad-campaign-core
;; version: 1.0.0
;; summary: Core contract for managing advertising campaign lifecycle
;; description: This contract handles the creation, updating, and status management
;;              of advertising campaigns with owner-based access control.

;; Constants for error handling
(define-constant ERR-NOT-AUTHORIZED (err u100))
(define-constant ERR-CAMPAIGN-NOT-FOUND (err u101))
(define-constant ERR-INVALID-CAMPAIGN-DATA (err u102))
(define-constant ERR-CAMPAIGN-ALREADY-EXISTS (err u103))
(define-constant ERR-INVALID-STATUS (err u104))
(define-constant ERR-CAMPAIGN-ENDED (err u105))
(define-constant ERR-INVALID-DURATION (err u106))
(define-constant ERR-INVALID-BUDGET (err u107))

;; Status constants for campaign states
(define-constant STATUS-ACTIVE u1)
(define-constant STATUS-PAUSED u2)
(define-constant STATUS-COMPLETED u3)

;; Data variable to track campaign counter for unique IDs
(define-data-var campaign-counter uint u0)

;; Campaign data structure
;; Stores comprehensive information about each advertising campaign
(define-map campaigns
  { campaign-id: uint }
  {
    campaign-name: (string-utf8 100),
    campaign-description: (string-utf8 500),
    campaign-owner: principal,
    budget: uint,
    start-block: uint,
    end-block: uint,
    status: uint,
    created-at: uint
  }
)

;; Public function: create-campaign
;; Creates a new advertising campaign with specified parameters
;; @param name: Campaign name (max 100 characters)
;; @param description: Campaign description (max 500 characters)
;; @param budget: Campaign budget in micro-STX
;; @param start-block: Block height when campaign starts
;; @param end-block: Block height when campaign ends
;; @returns: Campaign ID on success, error code on failure
(define-public (create-campaign
    (name (string-utf8 100))
    (description (string-utf8 500))
    (budget uint)
    (start-block uint)
    (end-block uint)
  )
  (let
    (
      (new-campaign-id (+ (var-get campaign-counter) u1))
      (caller tx-sender)
    )
    ;; Validate inputs
    (asserts! (> (len name) u0) ERR-INVALID-CAMPAIGN-DATA)
    (asserts! (> budget u0) ERR-INVALID-BUDGET)
    (asserts! (> end-block start-block) ERR-INVALID-DURATION)
    (asserts! (>= start-block stacks-block-height) ERR-INVALID-CAMPAIGN-DATA)
    
    ;; Store campaign data
    (map-set campaigns
      { campaign-id: new-campaign-id }
      {
        campaign-name: name,
        campaign-description: description,
        campaign-owner: caller,
        budget: budget,
        start-block: start-block,
        end-block: end-block,
        status: STATUS-ACTIVE,
        created-at: stacks-block-height
      }
    )
    
    ;; Increment campaign counter
    (var-set campaign-counter new-campaign-id)
    
    ;; Return success with campaign ID
    (ok new-campaign-id)
  )
)

;; Public function: update-campaign-status
;; Updates the status of an existing campaign
;; @param campaign-id: ID of the campaign to update
;; @param new-status: New status value (1=active, 2=paused, 3=completed)
;; @returns: Success boolean or error code
(define-public (update-campaign-status (campaign-id uint) (new-status uint))
  (let
    (
      (campaign (unwrap! (map-get? campaigns { campaign-id: campaign-id }) ERR-CAMPAIGN-NOT-FOUND))
    )
    ;; Verify caller is campaign owner
    (asserts! (is-eq tx-sender (get campaign-owner campaign)) ERR-NOT-AUTHORIZED)
    
    ;; Validate new status
    (asserts! (or (is-eq new-status STATUS-ACTIVE)
                  (is-eq new-status STATUS-PAUSED)
                  (is-eq new-status STATUS-COMPLETED))
              ERR-INVALID-STATUS)
    
    ;; Update campaign status
    (map-set campaigns
      { campaign-id: campaign-id }
      (merge campaign { status: new-status })
    )
    
    (ok true)
  )
)

;; Public function: update-campaign-budget
;; Updates the budget of an existing campaign
;; @param campaign-id: ID of the campaign to update
;; @param new-budget: New budget amount in micro-STX
;; @returns: Success boolean or error code
(define-public (update-campaign-budget (campaign-id uint) (new-budget uint))
  (let
    (
      (campaign (unwrap! (map-get? campaigns { campaign-id: campaign-id }) ERR-CAMPAIGN-NOT-FOUND))
    )
    ;; Verify caller is campaign owner
    (asserts! (is-eq tx-sender (get campaign-owner campaign)) ERR-NOT-AUTHORIZED)
    
    ;; Validate budget
    (asserts! (> new-budget u0) ERR-INVALID-BUDGET)
    
    ;; Check campaign hasn't ended
    (asserts! (< stacks-block-height (get end-block campaign)) ERR-CAMPAIGN-ENDED)
    
    ;; Update campaign budget
    (map-set campaigns
      { campaign-id: campaign-id }
      (merge campaign { budget: new-budget })
    )
    
    (ok true)
  )
)

;; Public function: extend-campaign
;; Extends the end date of an existing campaign
;; @param campaign-id: ID of the campaign to extend
;; @param new-end-block: New end block height
;; @returns: Success boolean or error code
(define-public (extend-campaign (campaign-id uint) (new-end-block uint))
  (let
    (
      (campaign (unwrap! (map-get? campaigns { campaign-id: campaign-id }) ERR-CAMPAIGN-NOT-FOUND))
    )
    ;; Verify caller is campaign owner
    (asserts! (is-eq tx-sender (get campaign-owner campaign)) ERR-NOT-AUTHORIZED)
    
    ;; Validate new end block is after current end block
    (asserts! (> new-end-block (get end-block campaign)) ERR-INVALID-DURATION)
    
    ;; Update campaign end block
    (map-set campaigns
      { campaign-id: campaign-id }
      (merge campaign { end-block: new-end-block })
    )
    
    (ok true)
  )
)

;; Read-only function: get-campaign
;; Retrieves complete information about a specific campaign
;; @param campaign-id: ID of the campaign to retrieve
;; @returns: Campaign data or none if not found
(define-read-only (get-campaign (campaign-id uint))
  (map-get? campaigns { campaign-id: campaign-id })
)

;; Read-only function: get-campaign-status
;; Gets the current status of a campaign
;; @param campaign-id: ID of the campaign
;; @returns: Status value or none if campaign not found
(define-read-only (get-campaign-status (campaign-id uint))
  (match (map-get? campaigns { campaign-id: campaign-id })
    campaign (some (get status campaign))
    none
  )
)

;; Read-only function: get-campaign-owner
;; Gets the owner of a specific campaign
;; @param campaign-id: ID of the campaign
;; @returns: Owner principal or none if campaign not found
(define-read-only (get-campaign-owner (campaign-id uint))
  (match (map-get? campaigns { campaign-id: campaign-id })
    campaign (some (get campaign-owner campaign))
    none
  )
)

;; Read-only function: get-campaign-budget
;; Gets the budget of a specific campaign
;; @param campaign-id: ID of the campaign
;; @returns: Budget amount or none if campaign not found
(define-read-only (get-campaign-budget (campaign-id uint))
  (match (map-get? campaigns { campaign-id: campaign-id })
    campaign (some (get budget campaign))
    none
  )
)

;; Read-only function: is-campaign-active
;; Checks if a campaign is currently active
;; @param campaign-id: ID of the campaign
;; @returns: True if active, false otherwise
(define-read-only (is-campaign-active (campaign-id uint))
  (match (map-get? campaigns { campaign-id: campaign-id })
    campaign (and
               (is-eq (get status campaign) STATUS-ACTIVE)
               (>= stacks-block-height (get start-block campaign))
               (< stacks-block-height (get end-block campaign))
             )
    false
  )
)

;; Read-only function: get-total-campaigns
;; Returns the total number of campaigns created
;; @returns: Total campaign count
(define-read-only (get-total-campaigns)
  (var-get campaign-counter)
)

;; Read-only function: get-campaign-name
;; Gets the name of a specific campaign
;; @param campaign-id: ID of the campaign
;; @returns: Campaign name or none if campaign not found
(define-read-only (get-campaign-name (campaign-id uint))
  (match (map-get? campaigns { campaign-id: campaign-id })
    campaign (some (get campaign-name campaign))
    none
  )
)

