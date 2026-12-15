---
index_order: 6
title: |-
  Shared Parking
  Payments
original_title: "공유주차 예금토큰 지급·결제 설계"
role: Solutions Architect
state: Completed
anchor: [1885, 585]
label_offset: 34
label_side: below
notes:
  - id: why-deposit-tokens
    category: Research
    title: Why Deposit Tokens?
    paragraphs:
      - A cleaning company sends a ₩100,000 invoice for a shared parking lot. The residents agree to pay ₩60,000 from parking revenue. A district grant can cover the remaining ₩40,000. Who can authorize each part of the payment?
      - A bank transfer could pay the cleaner. The harder part was checking the rules every month. Residents approve a vendor and an amount. The district decides which expenses qualify and how much of the grant remains.
      - We chose deposit tokens so a smart contract could check those rules and release payment in the same transaction. Drivers still pay by card. After settlement, the building converts its share of the parking revenue into deposit tokens at a one-to-one rate.
      - I designed two payment paths for that single invoice. The building pays ₩60,000 from its wallet. The grant appears there as a spending limit. Once the checks pass, the district pays the remaining ₩40,000 directly to the cleaner.
  - id: payment-flow
    category: Design
    title: Payment Flow Diagram
    paragraphs:
      - The 40/60 split at the top divides parking revenue between the platform and the building. Below it, only parking revenue is a balance the building holds. The other two entries are spending limits for a district grant and a proposed incentive tied to parking fines.
      - Follow the blue lines to the vendors. Green marks show the checks each payment must pass. Red marks show where a payment stops if a condition fails.
    figure:
      src: images/shared-parking-payments.png
      alt: After a 3% processing fee, the platform retains 40% and the building receives 60%. Residents authorize cleaning payments. The district checks eligibility for repairs and lighting. Each approved payment reaches the vendor’s bank wallet.
      caption: Inha University × Hana Financial TI · Team Hanaro · Final presentation, slide 18 (Korean)
connections:
  - from: subsidy
    reason: The subsidy research informed how municipal grants could pay vendors in the shared parking project.
  - to: hangang
    controls: [[1734, 634], [1625, 747]]
    kind: revisited
    reason: The shared parking design led me back to Project Hangang’s rules for transfers between banks.
---

I designed the conditions for paying vendors from parking revenue or municipal grants in deposit tokens, including how payments settle between banks.
