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
      - Drivers still pay by card. After settlement, the building uses deposit tokens to manage its parking revenue and pay vendors.
    sections:
      - heading: Bank deposits in token form
        text: The bank converts the building’s share of parking revenue into deposit tokens at a one-to-one rate. The building can hold the tokens or use them to pay vendors.
      - heading: Programmable payments
        text: Residents approve the vendor and amount for payments from parking revenue. The district sets the permitted uses of public funds. A smart contract releases payment only when the rules for that funding source are met.
      - heading: Interbank settlement on a unified ledger
        text: The building can pay a vendor at another bank. In our testnet demo, the sending bank burned its tokens, the banks settled in simulated wholesale central bank digital currency, and the vendor’s bank issued new tokens. All three steps ran in one transaction.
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
